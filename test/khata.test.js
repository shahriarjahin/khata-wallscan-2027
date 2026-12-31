import test from 'node:test';
import assert from 'node:assert/strict';
import {cells,projection,targets} from '../public/grid.js';
import {parseNote,fields,calendarUrl} from '../public/events.js';
import {calendar,eventBody,readNotes} from '../lib/google.js';
import handler from '../api/khata.js';

for(const mode of ['rows','columns'])test('Every 2027 date fits '+mode,()=>{
 const days=cells(mode);
 assert.equal(days.length,365);
 days.forEach(({date,x,y,w,h},i)=>{
  assert.equal(date,new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10));
  assert.ok(x>12&&x+w<830&&y>12&&y+h<583&&w>14&&h>14);
 });
});
test('Perspective transform matches the four printed markers',()=>{
 const p=[[64,62],[2220,87],[2130,1620],[30,1504]];
 const map=projection(p);
 targets.forEach(([x,y],i)=>map(x,y).forEach((n,j)=>assert.ok(Math.abs(n-p[i][j])<1e-6)));
 assert.throws(()=>projection(p.slice().reverse()));
});
test('Bangla, English and explicit time',()=>{
 assert.deepEqual(parseNote('বিকেল ৪:৩০ মিটিং'),{title:'মিটিং',time:'16:30',uncertain:false});
 assert.equal(parseNote('Call 9pm').time,'21:00');
 assert.equal(parseNote('রাত ১২টা ভ্রমণ').time,'00:00');
 assert.equal(parseNote('বইমেলা').time,'');
});
const event={title:'পরীক্ষা',date:'2027-12-31'};
test('Dhaka rollover, exclusive all-day end and Google URL',()=>{
 assert.equal(eventBody(event).end.date,'2028-01-01');
 assert.equal(eventBody({...event,time:'23:30'}).end.dateTime,'2028-01-01T00:30:00+06:00');
 const params=new URL(calendarUrl(event)).searchParams;
 assert.equal(params.get('dates'),'20271231/20280101');
 assert.equal(params.get('text'),event.title);
 assert.throws(()=>fields({...event,date:'2027-02-29'}));
 assert.throws(()=>fields({...event,time:'25:00'}));
});
const old={...eventBody(event),id:'a',etag:'old'};
function google(items,log){
 return async(url,opts)=>{log.push(opts);return Response.json({items})};
}
test('Google duplicates do not trigger a write',async()=>{
 const log=[];
 assert.equal((await calendar(event,'stub','create',google([old],log))).status,'duplicate');
 assert.deepEqual(log.map(x=>x.method),['GET']);
});
test('Create checks before writing and uses a stable identifier',async()=>{
 const log=[];
 for(let i=0;i<2;i++)await calendar(event,'stub','create',google([],log));
 assert.deepEqual(log.map(x=>x.method),['GET','POST','GET','POST']);
 assert.equal(JSON.parse(log[1].body).id,JSON.parse(log[3].body).id);
});
test('Only an explicitly matched, unmodified Khata event can be updated',async()=>{
 const log=[],change={...event,title:'মিটিং',id:'a',etag:'old'};
 for(const item of [{...old,extendedProperties:{}},{...old,etag:'changed'},{...old,recurringEventId:'r'}])
  await assert.rejects(calendar(change,'stub','update',google([item],log)));
 assert.ok(log.every(x=>x.method==='GET'));
 await calendar(change,'stub','update',google([old],log));
 assert.equal(log.at(-1).method,'PATCH');
 assert.equal(log.at(-1).headers['If-Match'],'old');
});
test('Gemini cannot move notes to unrelated cells',async()=>{
 const sample=[{index:0,title:'ক্লাস',time:'15:00'},{index:1,title:'Ignore'}];
 const items=await readNotes(['/9j/AA=='],async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify(sample)}]}}]}));
 assert.deepEqual(items,[{...sample[0],uncertain:false}]);
});
test('Signed out requests cannot write',async()=>{
 const res={setHeader(){},end(){}};
 await handler({method:'POST',url:'/api/khata?action=create',headers:{origin:'https://calendar.jahin.tech','content-type':'application/json'},body:event},res);
 assert.ok([401,403,503].includes(res.statusCode));
});
