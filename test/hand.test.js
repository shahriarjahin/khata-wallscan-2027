import test from 'node:test';
import assert from 'node:assert/strict';
import {lines} from '../public/ink.js';
import {remember,entries,suggestions} from '../public/dictionary.js';
test('split ink lines and add white margins, ignore empty cells',()=>{
 const width=150,height=80,data=new Uint8ClampedArray(width*height*4).fill(190);
 const img={width,height,data};
 assert.deepEqual(lines(img),[]);
 for(const start of [0,50])for(let y=start;y<start+12;y++)data.fill(35,y*width*4,(y*width+80)*4);
 const parts=lines(img);
 assert.equal(parts.length,2);
 assert.equal(parts[0].width,100);
 assert.equal(parts[0].pixels[0],255);
 assert.equal(parts[0].pixels[(600+10)*3],0);
});
test('local corrections suggest whole titles without replacing OCR',()=>{
 const list=[['grauic conference','GAUIC Conference']];
 assert.deepEqual(suggestions('grauic conference',list),['GAUIC Conference']);
 assert.deepEqual(suggestions('eraure conference',list),['GAUIC Conference']);
 assert.deepEqual(suggestions('other meeting',list),[]);
 assert.deepEqual(suggestions('DhaKaA tour',[['Dhaka','Dhaka']]),['Dhaka tour']);
 assert.deepEqual(suggestions('good',[]),[]);
});
test('deduplicate local entries and handle unavailable storage',()=>{
 let value;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>value,setItem:(_,v)=>{value=v}}});
 try{
  assert.ok(remember('old','A'));
  assert.ok(remember('OLD','B'));
  assert.deepEqual(entries(),[['OLD','B']]);
  assert.equal(remember('','C'),false);
  value='broken';assert.deepEqual(entries(),[]);
  localStorage.setItem=()=>{throw Error()};
  assert.equal(remember('word','Word'),false);
 }finally{delete globalThis.localStorage}
});
