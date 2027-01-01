import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,raster} from '../public/line-ink.js';
import {decode} from '../public/recognizer.js';
test('blank paper, faint blue ink and two lines',()=>{
 const width=180,height=100,data=new Uint8ClampedArray(width*height*4).fill(255);
 assert.deepEqual(prepare({width,height,data}).lines,[]);
 for(const y of [12,56])for(let i=0;i<18;i++)for(let j=20;j<90;j++){
  if(i<3||j%10<3)data.set([167,180,240],4*((y+i)*width+j));
 }
 const note=prepare({width,height,data});
 assert.equal(note.lines.length,2);
 const {pixels,width:w}=raster(note,note.lines[0]);
 assert.equal(pixels.length,96*w);
 assert.ok(pixels.some(x=>x>.5));
});
test('CTC blank separates repeated letters',()=>{
 const data=new Float32Array(212*4);
 [66,66,0,66].forEach((id,i)=>data[i*212+id]=20);
 assert.equal(decode({dims:[1,4,212],data},4).text,'aa');
});
