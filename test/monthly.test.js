import test from 'node:test';
import assert from 'node:assert/strict';
import {cells,projection,a4Targets,identify} from '../public/grid.js';
import {readFile} from 'node:fs/promises';
import {marks} from '../public/marks.js';

test('Each month sign works alone, with no QR, text or footer, even with three damaged cells',()=>{
 assert.equal(new Set(marks).size,12);
 const width=1188,height=840;
 const points=a4Targets.map(([x,y])=>[4*x,4*y]);
 marks.forEach((bits,index)=>{
  assert.equal(bits.length,49);
  const data=new Uint8ClampedArray(width*height*4).fill(202);
  for(let j=0;j<49;j++){
   if((bits[j]==='1')===[0,7,23].includes(j))continue;
   const x=408+(j%7)*8,y=32+Math.floor(j/7)*8;
   for(let k=y;k<y+8;k++)data.fill(28,(k*width+x)*4,(k*width+x+8)*4);
  }
  const result=identify({data,width,height},points);
  assert.equal(result?.via,'sign');
  assert.equal(result.layout,index+1);
 });
});

test('Twelve A4 grids cover 365 unique days under the correct weekday',async()=>{
 const dates=[];
 for(let m=1;m<=12;m++){
  const days=cells(m);
  assert.equal(days.length,new Date(Date.UTC(2027,m,0)).getUTCDate());
  for(const day of days){
   const dt=new Date(day.date);
   assert.equal(dt.getUTCMonth()+1,m);
   assert.equal(Math.round((day.x-7.3)/40.5),dt.getUTCDay());
   assert.ok(day.y>42&&day.y+day.h<195&&day.w>39&&day.h>18);
   dates.push(day.date);
  }
  for(const file of [m+'.png','demo'+m+'.jpg'])assert.ok((await readFile(new URL('../public/months/'+file,import.meta.url))).length>5000);
 }
 assert.deepEqual(dates,cells('rows').map(c=>c.date));
});
test('A4 corner mapping holds for keystone distortion',()=>{
 const p=[[32,48],[1400,61],[1332,870],[42,810]];
 const f=projection(p,3);
 a4Targets.forEach(([x,y],i)=>f(x,y).forEach((v,j)=>assert.ok(Math.abs(v-p[i][j])<1e-6)));
});
test('Only a distinct month tab plus the weekday band identifies A4',()=>{
 const width=594,height=420;
 const data=new Uint8ClampedArray(width*height*4).fill(230);
 const box=(x,y,w,h,v)=>{for(let j=y*2;j<(y+h)*2;j++)data.fill(v,(j*width+x*2)*4,(j*width+(x+w)*2)*4)};
 const points=a4Targets.map(([x,y])=>[x*2,y*2]);
 const frame={width,height,data};
 assert.equal(identify(frame,points),null);
 box(7,26,283,8,90);
 assert.equal(identify(frame,points),null);
 for(let m=1;m<=12;m++){
  const x=16+(m-1)*13;
  box(x,198,13,6,50);
  assert.equal(identify(frame,points).layout,m);
  box(x,198,13,6,230);
 }
});
