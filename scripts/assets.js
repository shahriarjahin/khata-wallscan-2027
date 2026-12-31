import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
const runtime='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/';
const model='https://huggingface.co/Xenova/trocr-small-handwritten/resolve/02bea33ca09a70e2e2d91140a7e6e1a729606a5b/';
const digest=b=>createHash('sha256').update(b).digest('hex');
const entries=(await readFile('scripts/trocr.sha256','utf8')).trim().split(/\r?\n/);
for(const entry of entries){
 const [hash,file]=entry.split(/\s+/),dest='public/trocr/'+file;
 const old=await readFile(dest).catch(()=>null);
 if(old&&digest(old)===hash)continue;
 const url=file.startsWith('small/')?model+file.slice(6):runtime+(file==='LICENSE'?'':'dist/')+file;
 console.log('Preparing',file);
 let data;
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(120000)});
  if(!response.ok)throw Error(String(response.status));
  data=Buffer.from(await response.arrayBuffer());
 }catch{
  data=execFileSync('curl',['-fsSL','--max-time','150','--retry','2',url],{maxBuffer:50000000});
 }
 if(digest(data)!==hash)throw Error('Unexpected content for '+file);
 await mkdir(dirname(dest),{recursive:true});
 await writeFile(dest+'.tmp',data);await rename(dest+'.tmp',dest);
}

// Keep app releases independent of the large OCR assets.
await import('./offline.js');
