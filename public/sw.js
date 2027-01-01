importScripts('/offline-list.js');
const files=self.offlineFiles, paths=Object.keys(files);
const shell='calendar-shell-'+self.shellVersion, models='calendar-ocr-v1';
const key=path=>files[path].group==='shell'?path:path+'?sha='+encodeURIComponent(files[path].digest);
const pending=new Map();
async function ensure(path){
 const {group,digest}=files[path],id=key(path);
 const cache=await caches.open(group==='shell'?shell:models);
 if((await cache.keys(id)).length)return;
 if(!pending.has(id)){
  const job=(async()=>{
   const response=await fetch(path,{cache:'no-store',integrity:'sha256-'+digest});
   if(!response.ok||response.redirected)throw Error(path);
   await cache.put(id,response);
  })();
  pending.set(id,job.finally(()=>pending.delete(id)));
 }
 return pending.get(id);
}
const app=paths.filter(p=>files[p].group==='shell');
self.addEventListener('install',event=>event.waitUntil((async()=>{
 for(let i=0;i<app.length;i+=6)await Promise.all(app.slice(i,i+6).map(ensure));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('calendar-shell-')&&name!==shell)await caches.delete(name);
 const cache=await caches.open(models);
 const keep=new Set(paths.map(p=>new URL(key(p),location.origin).href));
 for(const request of await cache.keys())if(!keep.has(request.url))await cache.delete(request);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin||req.headers.has('range'))return;
 const path=url.pathname==='/'?'/index.html':url.pathname;
 // Only immutable public files are eligible. OAuth, API and calendar traffic bypass storage.
 if(!Object.hasOwn(files,path))return;
 event.respondWith((async()=>{
  try{
   await ensure(path);
   const cache=await caches.open(files[path].group==='shell'?shell:models);
   const hit=await cache.match(key(path));
   if(hit)return hit;
  }catch{}
  return fetch(req);
 })());
});
self.addEventListener('message',event=>{
 const port=event.ports[0],action=event.data?.action;
 if(!port||!['status','prepare'].includes(action))return;
 event.waitUntil((async()=>{
  try{
   const all=paths.filter(p=>files[p].group!=='shell');
   if(action==='prepare'){
    for(const path of app)await ensure(path);
    const total=all.reduce((sum,p)=>sum+files[p].size,0);
    let done=0;
    for(const path of all){
     await ensure(path);
     done+=files[path].size;
     port.postMessage({progress:Math.floor(100*done/total)});
    }
   }
   const cache=await caches.open(models);
   const stored=new Set((await cache.keys()).map(r=>r.url));
   const ready=group=>all.filter(p=>files[p].group===group).every(p=>stored.has(new URL(key(p),location.origin).href));
   const core=await caches.open(shell);
   const cached=new Set((await core.keys()).map(r=>new URL(r.url).pathname));
   port.postMessage({both:ready('both'),hand:ready('hand'),local:ready('local'),shell:app.every(p=>cached.has(p))});
  }catch{port.postMessage({error:true})}
 })());
});
