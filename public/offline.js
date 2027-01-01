const button=document.getElementById('prepare'),status=document.getElementById('availability');
let installing=false,active,ready={};
export const stored=method=>ready.shell&&ready[method];
function message(action){
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel();
  let timer;
  const stop=()=>{clearTimeout(timer);channel.port1.close()};
  function wait(){
   clearTimeout(timer);
   timer=setTimeout(()=>{stop();reject(Error('timeout'))},180000);
  }
  channel.port1.onmessage=({data})=>{
   if('progress' in data){status.textContent=data.progress+'%';wait();return}
   stop();
   if(data.error)reject(Error('storage'));
   else resolve(data);
  };
  wait();active.postMessage({action},[channel.port2]);
 });
}
function paint(){
 const complete=ready.both&&ready.shell&&ready.hand&&ready.local;
 button.classList.toggle('ready',!!complete);
 button.disabled=!!complete||installing||!navigator.onLine;
 button.textContent=complete?'অফলাইন স্ক্যান প্রস্তুত':installing?'ডাউনলোড হচ্ছে…':ready.hand?'বাংলা OCR ডাউনলোড':'অফলাইন স্ক্যান ডাউনলোড';
 if(!installing)status.textContent=complete?'':ready.hand?'TrOCR প্রস্তুত':navigator.onLine?'প্রায় ১১৫ MB':'ইন্টারনেট প্রয়োজন';
 document.dispatchEvent(new Event('ocrstorage'));
}
export async function refreshOffline(){
 if(!active||installing)return;
 try{const result=await message('status');if(!installing){ready=result;paint()}}catch{}
}
button.onclick=async()=>{
 if(!active||installing)return;
 installing=true;paint();status.textContent='০%';
 try{
  navigator.storage?.persist?.().catch(()=>{});
  ready=await message('prepare');
  if(!ready.both||!ready.hand||!ready.local||!ready.shell)throw Error('incomplete');
  installing=false;paint();
 }catch{
  installing=false;paint();status.textContent='সংযোগ ও স্টোরেজ দেখে আবার চেষ্টা করুন।';
 }
};
async function boot(){
 try{
  if(!navigator.serviceWorker||!window.caches)throw Error();
  await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
  active=(await navigator.serviceWorker.ready).active;
  await refreshOffline();
 }catch{
  active=navigator.serviceWorker?.controller;
  if(active)await refreshOffline();
  else status.textContent='অফলাইন সুবিধা পাওয়া যায়নি।';
 }
}
addEventListener('online',()=>active?refreshOffline():boot());
addEventListener('offline',paint);
addEventListener('pageshow',refreshOffline);
navigator.serviceWorker?.addEventListener('controllerchange',()=>{
 active=navigator.serviceWorker.controller;refreshOffline();
});
boot();
