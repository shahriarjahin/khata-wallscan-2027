import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {crc32} from 'node:zlib';
// Render the existing scanner mark at launcher resolutions without a native build dependency.
function icon(size){
 const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
 function chunk(type,bytes){
  const body=Buffer.concat([Buffer.from(type),bytes]);
  return Buffer.concat([u32(bytes.length),body,u32(crc32(body))]);
 }
 const pixels=Buffer.alloc((size*3+1)*size);
 const green=[0,105,92],white=[255,255,255],yellow=[255,211,96];
 function stroke(x,y,a,b,c,d){
  const s=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)));
  return Math.hypot(x-a-s*(c-a),y-b-s*(d-b))<2.5;
 }
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(i+.5)*88/size,y=(j+.5)*88/size,u=Math.min(x,88-x),v=Math.min(y,88-y);
  const color=stroke(u,v,18,34,18,20)||stroke(u,v,18,20,32,20)?white:
   stroke(x,y,37,44,42,49)||stroke(x,y,42,49,51,39)?green:Math.hypot(x-44,y-44)<15?yellow:green;
  pixels.set(color,j*(size*3+1)+1+i*3);
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(size),u32(size),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
for(const n of [192,512])await writeFile('public/calendar-'+n+'.png',icon(n));
const files={},hash=createHash('sha256');
for(const path of (await readdir('public',{recursive:true})).sort()){
 const name='/'+path.replaceAll('\\','/');
 if(!/\.(js|css|html|webmanifest|svg|png|jpg|pdf|gz|mjs|wasm|json|onnx)$/.test(name)||['/river.png','/sw.js','/offline-list.js'].includes(name))continue;
 const bytes=await readFile('public/'+path);
 const digest=createHash('sha256').update(bytes).digest('base64');
 const group=name.startsWith('/ort/')?'both':name.startsWith('/trocr/')?'hand':name.startsWith('/ocr/')?'local':'shell';
 files[name]={group,digest,size:bytes.length};
 if(group==='shell')hash.update(name).update(digest);
}
await writeFile('public/offline-list.js','self.offlineFiles='+JSON.stringify(files)+';self.shellVersion="'+hash.digest('hex').slice(0,16)+'";\n');
