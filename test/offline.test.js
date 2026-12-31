import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('PWA launches at the scanner',()=>{
 const m=JSON.parse(readFileSync('public/manifest.webmanifest'));
 assert.equal(m.start_url,'/');
 assert.equal(m.display,'standalone');
 assert.ok(m.icons.some(i=>i.sizes==='512x512'));
});
test('only listed assets are cached, and OCR survives a shell update',async()=>{
 const stores=new Map(),requests=[];
 const caches={
  open:async name=>{
   if(!stores.has(name))stores.set(name,new Map());
   const store=stores.get(name),url=k=>new URL(k,'https://scanner.test').href;
   return {
    match:async k=>store.get(url(k)),
    put:async(k,v)=>store.set(url(k),v),
    keys:async k=>[...store.keys()].filter(u=>!k||u===url(k)).map(u=>new Request(u)),
    delete:async r=>store.delete(r.url)
   };
  },keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k)
 };
 function start(shellVersion){
  const h={};
  const self={shellVersion,offlineFiles:{'/index.html':{digest:'ui',group:'shell'},'/trocr/model':{digest:'weights',group:'hand'}},
   addEventListener:(n,f)=>{h[n]=f},clients:{claim(){}}};
  runInNewContext(readFileSync('public/sw.js','utf8'),{caches,self,URL,location:{origin:'https://scanner.test'},importScripts(){},
   fetch:async path=>{requests.push(path);return new Response('asset')}});
  return h;
 }
 async function lifecycle(h){
  for(const op of ['install','activate']){let job;h[op]({waitUntil:p=>job=p});await job}
 }
 function load(h,path,method='GET'){
  let response;
  h.fetch({request:new Request('https://scanner.test'+path,{method}),respondWith:p=>response=p});
  return response;
 }
 const h=start('1');await lifecycle(h);
 assert.equal(load(h,'/api/khata?action=status'),undefined);
 assert.equal(load(h,'/api/khata?action=create','POST'),undefined);
 assert.equal(load(h,'/api/khata?code=example'),undefined);
 await load(h,'/?month=2');
 await Promise.all([load(h,'/trocr/model'),load(h,'/trocr/model')]);
 const next=start('2');await lifecycle(next);await load(next,'/trocr/model');
 assert.equal(requests.filter(p=>p==='/trocr/model').length,1);
 assert.equal(stores.has('calendar-shell-1'),false);
});
