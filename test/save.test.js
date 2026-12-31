import test from 'node:test';
import assert from 'node:assert/strict';
import {saveReviewed} from '../public/save.js';
const a={title:'সভা',date:'2027-01-13',time:'12:30',src:'PRIVATE IMAGE'};
const b={...a,title:'মিটিং'};
test('A bad row fails before any insert',async()=>{
 let writes=0;
 await assert.rejects(saveReviewed([a,{...b,date:'2027-02-29'}],async()=>writes++),e=>e.index===1);
 assert.equal(writes,0);
});
test('One click sends event fields only and avoids repeated notes',async()=>{
 const log=[];
 const rows=await saveReviewed([a,b,a],async e=>{log.push(e);return {status:e.title===a.title?'created':'duplicate'}});
 assert.deepEqual(rows.map(r=>r.status),['created','duplicate','duplicate']);
 assert.equal(log.length,2);
 assert.ok(log.every(r=>!('src' in r)));
});
test('Network errors preserve successes and expiry stops the queue',async()=>{
 let n=0;
 const rows=await saveReviewed([a,b,{...a,time:'09:00'},b],async()=>{
  n++;
  if(n===1)throw Error('not saved');
  if(n===3)throw Object.assign(Error('expired'),{status:401});
  return {status:'created'};
 });
 assert.deepEqual(rows.map(r=>r.status),['failed','created','failed']);
 assert.equal(rows[2].expired,true);
 assert.equal(n,3);
});
