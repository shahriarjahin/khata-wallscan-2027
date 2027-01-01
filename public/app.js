import {stored,refreshOffline} from './offline.js';
import {setupDictionary,attachSuggestions} from './dictionary.js';
import {handwriting} from './hand.js';
import {smoothCrop,cells,findTargets,extract,projection,identify,isMonth} from './grid.js';
import {parseNote,fields,calendarUrl} from './events.js';
import {saveReviewed} from './save.js';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
let saving=false,demo=false;
let state={},source,points=[],sample,chosen=new Map(),worker,layout=null,mode='sheet',step='home',busy=false;
const msg=t=>{$('message').textContent=t;if(t)$('message').scrollIntoView({block:'nearest'})};
setupDictionary(msg);
const fmt=d=>new Date(d+'T12:00:00+06:00').toLocaleDateString('bn-BD',{day:'numeric',month:'long',weekday:'short',timeZone:'Asia/Dhaka'});
function show(name){
 document.body.classList.toggle('on-home',name==='home');
 for(const id of ['home','loading','align','pick','review','complete'])$(id).hidden=id!==name;
 document.body.classList.toggle('finished',name==='complete');
 $('restart').hidden=['home','loading','complete'].includes(name);step=name;msg('');window.scrollTo(0,0);
}
async function api(op,data){
 const req=data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{};
 const res=await fetch('/api/khata?action='+op,{cache:'no-store',...req});
 if(!res.headers.get('content-type')?.includes('json'))throw Error('সার্ভার সাড়া দেয়নি।');
 const json=await res.json();if(!res.ok)throw Object.assign(Error(json.error||'সার্ভারে সমস্যা হয়েছে।'),{status:res.status});return json;
}
const months='জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর'.split(' ');
const pageName=()=>!layout?'পুরো পাতা':isMonth(layout)?months[layout-1]+' ২০২৭':layout==='rows'?'A1 · মাস বাঁয়ে':'A1 · মাস ওপরে';
for(const [i,label] of months.entries())$('monthList').append(new Option('A4 · '+label,i+1));
const initial=isMonth(+params.get('month'))?+params.get('month'):['rows','columns'].includes(params.get('layout'))?params.get('layout'):null;
function setLayout(value){
 layout=value;
 $('layout').value=layout===null?'':String(layout);
 const dates=cells(layout||'columns');
 $('extra').min=dates[0].date;$('extra').max=dates.at(-1).date;
 if($('extra').value<$('extra').min||$('extra').value>$('extra').max)$('extra').value='';
}
setLayout(initial);
const demoLayout=initial||1;
$('example').src=isMonth(demoLayout)?'/months/'+demoLayout+'.png':'/'+demoLayout+'.png';
$('example').alt=initial?pageName():'মাসিক ক্যালেন্ডারের নমুনা';
if(initial&&!isMonth(initial)){
 $('pdf').href='/Khata-2027-'+initial+'.pdf';$('pdf').querySelector('span').textContent='A1 · প্রিন্ট PDF';
}
$('layout').onchange=()=>{
 const val=$('layout').value;setLayout(isMonth(+val)?+val:val||null);draw();
};
$('one').onclick=()=>{
 mode=mode==='sheet'?'one':'sheet';
 const single=mode==='one';
 $('oneDate').hidden=!single;$('demo').hidden=single;msg('');
 $('one').setAttribute('aria-pressed',String(single));
 $('one').querySelector('span').textContent=single?'পুরো পাতা':'একটি ঘর';
 $('tip').textContent=single?'তারিখ বেছে লেখার ছবি তুলুন।':'চার কোণা যেন ছবিতে থাকে।';
};
function help(){
 $('linkstatus').textContent=state.connected?'Google Calendar সংযুক্ত':state.configured?'Google Calendar-এ সেভ করতে সাইন ইন করুন।':'Google Calendar খুললে Save চাপুন।';
 $('signin').hidden=!state.configured||!navigator.onLine;$('signin').textContent=state.connected?'সাইন আউট':'Google-এ সাইন ইন';
 $('info').showModal();
}
$('tips').onclick=help;
$('account').onclick=()=>state.configured&&!state.connected?connect():help();
function accountLabel(){
 const btn=$('account'),badge=btn.querySelector('b'),span=btn.querySelector('span');
 const linked=state.connected&&navigator.onLine;
 const label=!navigator.onLine?'অফলাইন':linked?'Google অ্যাকাউন্ট সংযুক্ত':state.configured?'সাইন ইন':'Google সেটআপ';
 btn.title=label;btn.setAttribute('aria-label',label);
 btn.classList.toggle('linked',!!linked);
 span.textContent=linked?'':label;
 badge.textContent=linked?state.initial||'G':'G';
 if(linked&&state.picture){
  const img=new Image();
  img.alt='';img.referrerPolicy='no-referrer';
  img.onerror=()=>img.remove();
  img.src=state.picture;badge.append(img);
 }
}
$('signin').onclick=async()=>{
 if(saving)return;
 if(state.connected){
  if(step!=='home'&&!confirm('এই স্ক্যানটি বন্ধ করে এগোবেন?'))return;
  await api('logout',{});location.reload();
 }else connect();
};
const pending=()=>[...$('cards').children].filter(el=>!el.dataset.done);
function connect(){
 if(saving||!navigator.onLine)return;
 if(step==='review'&&!demo){
  try{
   sessionStorage.setItem('khata-resume',JSON.stringify({at:Date.now(),items:pending().map(el=>el.draft())}));
  }catch{msg('ব্রাউজারে খসড়া রাখা যাচ্ছে না। আগে সাইন ইন করুন।');return}
 }else if(step!=='home'&&!confirm('এই স্ক্যানটি বন্ধ করে এগোবেন?'))return;
 location.assign('/api/khata?action=login&layout='+(layout||'auto'));
}
function updateBatch(){
 const n=pending().length;
 $('batch').hidden=!state.configured||demo||!$('cards').children.length;
 $('saveAll').hidden=!n;
 $('saveAll').disabled=!navigator.onLine||saving||!!$('cards').querySelector('[data-busy=yes]');
 $('saveAll').textContent=state.connected?(n===1?'সেভ করুন':'সব সেভ করুন ('+n.toLocaleString('bn')+')'):'সাইন ইন করে সেভ করুন';
}
function restore(){
 if(!params.has('auth'))return;
 history.replaceState(null,'',initial?(isMonth(initial)?'/?month='+initial:'/?layout='+initial):'/');
 try{
  const data=JSON.parse(sessionStorage.getItem('khata-resume'));
  sessionStorage.removeItem('khata-resume');
  if(data?.at>Date.now()-600000&&data.items?.length){
   data.items.forEach(addEvent);$('reviewTitle').textContent='ইভেন্ট মিলিয়ে নিন';
   $('repick').hidden=true;show('review');
  }
 }catch{}
 if(!state.connected)msg('Google সংযোগ হয়নি। মালিকের অ্যাকাউন্ট বেছে Calendar-এর অনুমতি দিন।');
}
function network(){
 const off=!navigator.onLine;
 $('connection').hidden=!off;
 $('account').disabled=off||saving;
 $('signin').disabled=off||saving;
 $('saveAll').disabled=off||saving||!!$('cards').querySelector('[data-busy=yes]');
 $('method').querySelector('[value=cloud]').hidden=off||!state.vision;
 if(off&&$('method').value==='cloud')$('method').value='both';
 accountLabel();
 for(const b of document.querySelectorAll('.sync'))if(!saving&&!b.closest('article').dataset.busy){
  b.disabled=off||demo;
  if(!demo)b.textContent=off?'সেভ করতে ইন্টারনেট প্রয়োজন':state.connected?'আগের ইভেন্ট দেখুন':'Google Calendar-এ খুলুন';
 }
 privacy();
}
function getStatus(){return api('status').then(data=>{
 state=data;
 $('method').querySelector('[value=cloud]').hidden=!state.vision;
 updateBatch();
}).catch(()=>{}).finally(network)}
const ready=navigator.onLine?getStatus().then(restore):Promise.resolve().then(network);
addEventListener('online',()=>getStatus());
addEventListener('offline',network);
document.addEventListener('ocrstorage',privacy);
const newCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function resize(img,max){
 const factor=Math.min(1,max/Math.max(img.width,img.height));
 const c=newCanvas(Math.round(img.width*factor),Math.round(img.height*factor));
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return c;
}
function startPhoto(id){
 if(mode==='one'&&!validDate($('chosen')))return;
 $(id).value='';$(id).click();
}
function validDate(el){
 if(el.value&&el.checkValidity())return true;
 msg('২০২৭ সালের একটি তারিখ বাছুন।');el.focus();return false;
}
$('snap').onclick=()=>startPhoto('camera');$('browse').onclick=()=>startPhoto('file');
$('file').onchange=$('camera').onchange=e=>{const f=e.target.files[0];if(f)load(URL.createObjectURL(f))};
$('demo').onclick=()=>load(isMonth(demoLayout)?'/months/demo'+demoLayout+'.jpg':'/sample-'+demoLayout+'.jpg');
const autoKey='calendar.quickOCR';
function pickOrRead(){
 let method;
 try{method=localStorage.getItem(autoKey)}catch{}
 const quick=!demo&&['both','hand','local'].includes(method);
 $('autoRead').checked=quick;
 if(quick){
  $('method').value=method;
  if(chosen.size&&chosen.size<=8)return readSelected();
 }
 openPick();
}
async function load(url){
 try{
  demo=url.startsWith('/');$('summary').textContent='';show('loading');sample=null;chosen.clear();$('method').value='both';const img=new Image();
  img.src=url;await img.decode();source=resize(img,mode==='one'?1300:3800);
  if(mode==='one'){addCrop($('chosen').value,source);pickOrRead();return}
  detect(true);
 }catch(err){show('home');msg('ছবি পড়া যায়নি। JPG বা PNG দিয়ে চেষ্টা করুন।')}
 finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}
}
function rotate(auto=false){
 const c=newCanvas(source.height,source.width),ctx=c.getContext('2d');
 ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(source,0,0);
 source=c;detect(auto);
}
$('rotate').onclick=()=>rotate();
function detect(auto=false){
 const mini=resize(source,1750),ctx=mini.getContext('2d');
 const frame=ctx.getImageData(0,0,mini.width,mini.height);
 let found=findTargets(frame),known=null;
 if(auto&&found.every(Boolean)){
  try{known=identify(frame,found)}catch{}
  if(known){setLayout(known.layout);found=known.points}
 }
 points=found.map(p=>p&&[p[0]*source.width/mini.width,p[1]*source.height/mini.height]);
 if(known){scanPage();return}
 show('align');draw();
}
function draw(){
 const cvs=$('photo'),c=cvs.getContext('2d'),s=Math.min(1,1700/source.width);
 cvs.width=source.width*s;cvs.height=source.height*s;c.drawImage(source,0,0,cvs.width,cvs.height);
 const i=points.findIndex(p=>!p);$('cut').disabled=i!==-1||!layout;
 $('layout').hidden=!layout&&i!==-1;
 $('hint').textContent=i!==-1?pageName()+' · '+['ওপরের বাঁ','ওপরের ডান','নিচের ডান','নিচের বাঁ'][i]+' চিহ্নের মাঝে চাপুন।':pageName()+' · সবুজ দাগ ঘরের সঙ্গে মেলান।';
 if(i===-1&&!layout)$('hint').textContent='পাতা চেনা যায়নি। সঠিক মাস বা লেআউট বাছুন।';
 if(i===-1&&layout){
  try{
   const f=projection(points,layout);c.lineWidth=1.3;c.strokeStyle='#008264af';
   for(const {x,y,w,h} of cells(layout)){
    c.beginPath();for(const [a,b] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]){const [u,v]=f(a,b);c.lineTo(u*s,v*s)}c.closePath();c.stroke();
   }
  }catch{ $('cut').disabled=true;$('hint').textContent='চিহ্নের ক্রম ভুল। আবার চিহ্ন দিন।'}
 }
 for(const p of points)if(p){c.strokeStyle='#00b875';c.lineWidth=4;c.beginPath();c.arc(p[0]*s,p[1]*s,17,0,2*Math.PI);c.stroke()}
}
$('photo').onclick=e=>{
 const rect=e.currentTarget.getBoundingClientRect();
 const p=[(e.clientX-rect.left)*source.width/rect.width,(e.clientY-rect.top)*source.height/rect.height];
 let i=points.findIndex(a=>!a);
 if(i<0){const dist=points.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1]));i=dist.indexOf(Math.min(...dist))}
 points[i]=p;
 if(!layout&&points.every(Boolean)){
  const mini=resize(source,1500);
  const scaled=points.map(([x,y])=>[x*mini.width/source.width,y*mini.height/source.height]);
  try{
   const id=identify(mini.getContext('2d').getImageData(0,0,mini.width,mini.height),scaled);
   if(id){setLayout(id.layout);points=id.points.map(p=>points[scaled.indexOf(p)])}
  }catch{}
 }
 draw();
};
$('reset').onclick=()=>{points=[null,null,null,null];draw()};
function crop(date,force=false){
 if(chosen.has(date))return;
 const cell=cells(layout).find(v=>v.date===date);if(!cell)return;
 const a=extract(sample,cell,projection(points,layout));
 if(!force&&a.count<42)return;
 const c=newCanvas(a.width,a.height);c.getContext('2d').putImageData(new ImageData(a.pixels,a.width,a.height),0,0);
 addCrop(date,c,force||chosen.size<8);
}
function addCrop(date,c,selected=true){
 chosen.set(date,{date,src:c.toDataURL('image/jpeg',.92),selected});
}
$('cut').onclick=()=>scanPage();
function scanPage(){
 if(!layout){show('align');draw();return}
 try{
  chosen.clear();sample=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,source.width,source.height);
  for(const {date} of cells(layout))crop(date);
  pickOrRead();
 }catch(e){show('align');draw();msg(e.message)}
}
$('addcrop').onclick=()=>{if(validDate($('extra'))){crop($('extra').value,true);chosen.get($('extra').value).selected=true;renderCrops()}};
function openPick(){
 show('pick');$('back').textContent=mode==='one'?'ফিরুন':'কোণা মেলান';$('forgot').hidden=mode==='one';renderCrops();privacy();
 if(!chosen.size)msg('স্পষ্ট লেখা পাওয়া যায়নি। নিচে তারিখ বেছে ঘর যোগ করুন।');
 if(chosen.size>8)msg('প্রথম ৮টি ঘর বাছা হয়েছে। একবারে সর্বোচ্চ ৮টি পড়া যাবে।');
}
function thumb(src){
 const img=new Image();img.src=src;img.alt='কাগজের নোট';return img;
}
function renderCrops(){
 $('crops').replaceChildren();
 for(const a of chosen.values()){
  const l=document.createElement('label');l.className='crop';
  const cb=document.createElement('input');cb.type='checkbox';cb.checked=a.selected;
  cb.onchange=()=>{a.selected=cb.checked;msg('')};
  l.append(cb,fmt(a.date),thumb(a.src));$('crops').append(l);
 }
}
$('back').onclick=()=>{show(mode==='one'?'home':'align');if(mode!=='one')draw()};
function privacy(){
 $('quick').hidden=!['both','hand','local'].includes($('method').value)||demo;
 $('privacy').textContent=$('method').value==='both'?(stored('both')?'ফোনেই পড়া হবে।':'প্রথমবার প্রায় ১৬ MB। ছবি ফোনেই থাকবে।'):$('method').value==='cloud'?'বাছা ঘরের ছবি Gemini-তে যাবে।':$('method').value==='hand'?(stored('hand')?'TrOCR এই ডিভাইসে প্রস্তুত।':'প্রথমবার প্রায় ৯০ MB ডাউনলোড হবে। ছবি এই ডিভাইসেই থাকবে।'):'';
 $('read').disabled=busy||($('method').value==='cloud'&&!state.vision);
}
$('method').onchange=privacy;ready.then(privacy);
async function localOCR(src){
 let timer;
 try{
  return await Promise.race([recognize(src),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error('লেখা পড়তে বেশি সময় লাগছে। ইন্টারনেট পরীক্ষা করুন।')),60000);
  })]);
 }catch(e){
  if(worker){worker.terminate();worker=null}
  throw e;
 }finally{clearTimeout(timer)}
}
async function recognize(src){
 if(!worker){
  if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/ocr/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const path=location.origin+'/ocr/';
  worker=await Tesseract.createWorker(['ben','eng'],1,{workerPath:path+'worker.min.js',workerBlobURL:false,corePath:path+'tesseract-core-lstm.wasm.js',langPath:path.slice(0,-1)});
  await worker.setParameters({tessedit_pageseg_mode:'6'});
 }
 const img=thumb(src);await img.decode();const z=Math.min(3,1500/Math.max(img.width,img.height)),c=newCanvas(img.width*z,img.height*z);
 const ctx=c.getContext('2d');ctx.filter='grayscale(1) contrast(170%)';ctx.drawImage(img,0,0,c.width,c.height);
 const {data}=await worker.recognize(c);return {...parseNote(data.text),uncertain:true};
}
$('read').onclick=readSelected;
async function readSelected(){
 if(busy)return;
 const picks=[...chosen.values()].filter(x=>x.selected),method=$('method').value;
 if(!picks.length||picks.length>8)return msg('১ থেকে ৮টি ঘর বাছুন।');
 show('loading');busy=true;privacy();$('back').disabled=true;$('method').disabled=true;
 try{
  let results=[];
  if(method==='cloud')results=(await api('scan',{images:picks.map(x=>x.src.split(',')[1])})).items;
  if(method==='both'||method==='hand')for(const [index,pick] of picks.entries()){
   const status=t=>msg((index+1)+' / '+picks.length+' · '+t);status(method==='both'?'Orus':'TrOCR');
   const input=sample?smoothCrop(sample,cells(layout).find(c=>c.date===pick.date),projection(points,layout)):pick.src;
   if(method==='both'){
    let reading;
    try{reading=await handwriting(input,status,true)}catch{}
    let note=parseNote(reading?.text||'');
    const uncertain=!note.title||reading.score<.8;
    if(!note.title){
     status('আরেকবার পড়ছি…');
     try{
      const alt=await localOCR(pick.src);
      if(alt.title)note={...alt,time:note.time||alt.time};
     }catch{}
    }
    results.push({index,...note,hand:true,check:uncertain});continue;
   }
   const raw=await handwriting(input,status);
   results.push({index,...parseNote(raw),hand:true});
  }
  if(method==='local')for(let i=0;i<picks.length;i++){
   msg((i+1).toLocaleString('bn')+' / '+picks.length.toLocaleString('bn'));results.push({index:i,...await localOCR(picks[i].src)});
  }
  refreshOffline();
  $('cards').replaceChildren();
  picks.forEach((p,i)=>{
   let rows=results.filter(r=>r.index===i);
   if(!rows.length)rows=[{title:'',time:'',uncertain:true}];
   for(const r of rows)addEvent({...p,...r});
  });
  if(!demo)try{
   if($('autoRead').checked&&['both','hand','local'].includes(method))localStorage.setItem(autoKey,method);
   else localStorage.removeItem(autoKey);
  }catch{}
  $('reviewTitle').textContent=mode==='sheet'?pageName():'ইভেন্ট';$('repick').hidden=false;show('review');
 }catch(e){openPick();msg((e.message||'ছবি পড়া যায়নি।')+' প্রয়োজনে “দেখে নিজে লিখুন” বাছুন।')}
 finally{busy=false;$('back').disabled=false;$('method').disabled=false;privacy()}
};
$('manual').onclick=()=>{demo=false;$('summary').textContent='';chosen.clear();$('reviewTitle').textContent='নতুন ইভেন্ট';$('cards').replaceChildren();addEvent({date:mode==='one'?$('chosen').value:''});$('repick').hidden=true;show('review')};
$('another').onclick=()=>{const prev=$('cards').lastElementChild;addEvent({date:prev?.querySelector('.date').value});$('cards').lastElementChild.scrollIntoView()};
$('repick').onclick=openPick;
$('restart').onclick=()=>{if(!busy&&confirm('বর্তমান স্ক্যান ও অসংরক্ষিত লেখা সরাবেন?'))location.reload()};
function addEvent(item){
 const el=$('card').content.firstElementChild.cloneNode(true),q=s=>el.querySelector(s),sync=q('.sync'),out=q('.result');
 q('strong').textContent=item.date?fmt(item.date):'ইভেন্ট';
 q('.date').onchange=()=>{if(q('.date').value)q('strong').textContent=fmt(q('.date').value)};
 if(item.src)q('.snippet').append(thumb(item.src));
 q('.minutes').value=String(item.minutes||60);
 q('.title').value=item.title||'';q('.date').value=item.date||'';q('.time').value=item.time||'';
 if(item.check){
  const hint=document.createElement('small');
  hint.textContent=item.title?'ছবির সঙ্গে মিলিয়ে নিন।':'লেখা স্পষ্ট নয়। ছবিটি দেখে নাম লিখুন।';
  q('.snippet').append(hint);
 }
 if(item.hand)attachSuggestions(q('.title'));
 el.draft=()=>({title:q('.title').value,date:q('.date').value,time:q('.time').value,minutes:q('.minutes').value});
 const read=()=>fields(el.draft());
 q('.remove').onclick=()=>{el.remove();updateBatch()};
 function reset(){delete el.dataset.done;$('summary').textContent='';out.replaceChildren();q('.duration').hidden=q('.minutes').disabled=!q('.time').value;sync.hidden=false;sync.textContent=demo?'নমুনা · সেভ বন্ধ':state.connected?'আগের ইভেন্ট দেখুন':'Google Calendar-এ খুলুন';sync.disabled=demo||!navigator.onLine;if(!navigator.onLine)sync.textContent='সেভ করতে ইন্টারনেট প্রয়োজন';updateBatch()}
 el.oninput=reset;reset();
 async function act(op,prior={}){
  if(!navigator.onLine||saving||demo||el.dataset.busy==='yes')return;
  try{
   const e=read();
   if(!state.connected){window.open(calendarUrl(e),'_blank','noopener,noreferrer');out.textContent='Google Calendar-এ Save চাপুন।';return}
   el.dataset.busy='yes';updateBatch();el.querySelectorAll('button,input,select').forEach(b=>b.disabled=true);out.textContent='অপেক্ষা করুন…';
   const result=await api(op,{...e,id:prior.id,etag:prior.etag});sync.hidden=true;
   if(result.status==='review'){
    out.textContent='সেভ হবে • '+e.title+' · '+e.date+' · '+(e.time||'সারাদিন');
    const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;out.append(b)};
    for(const i of result.matches)button('পরিবর্তন করুন — '+i.title+' ('+i.when+')',()=>act('update',i));
    button('নতুন ইভেন্ট সেভ করুন',()=>act('create'));
   }else {el.dataset.done=result.status;out.textContent=({created:'সেভ হয়েছে।',updated:'পরিবর্তন হয়েছে।',duplicate:'একই ইভেন্ট আগে থেকেই আছে।'})[result.status]}
  }catch(e){if(e.status===401)expired();reset();out.textContent=e.message}
  finally{el.dataset.busy='';el.querySelectorAll('button,input,select').forEach(b=>b.disabled=false);q('.minutes').disabled=!q('.time').value;updateBatch();if(el.dataset.done)finish()}
 }
 sync.onclick=()=>act('check');$('cards').append(el);updateBatch();
}
function expired(){
 state.connected=state.vision=false;
 state.picture=state.initial=null;accountLabel();
 $('method').querySelector('[value=cloud]').hidden=true;
 updateBatch();
}
$('saveAll').onclick=async()=>{
 if(!navigator.onLine||saving||demo||!state.configured||$('cards').querySelector('[data-busy=yes]'))return;
 if(!state.connected)return connect();
 const rows=pending();
 if(!rows.length)return;
 const report=$('summary'),bn=n=>n.toLocaleString('bn');
 const lock=[...document.querySelectorAll('#review button,#cards input,#cards select,#restart,#account,#tips')].filter(el=>!el.disabled);
 saving=true;lock.forEach(el=>el.disabled=true);
 report.textContent='সেভ হচ্ছে…';
 try{
  const outcomes=await saveReviewed(rows.map(el=>el.draft()),note=>api('create',note),(i,result,total)=>{
   const el=rows[i],output=el.querySelector('.result');
   output.replaceChildren();
   if(result.status==='failed'){
    output.textContent=result.message||'সেভ হয়নি। আবার চেষ্টা করুন।';
    if(result.expired)expired();
   }else{
    el.dataset.done=result.status;
    output.textContent=result.status==='created'?'সেভ হয়েছে।':'আগেই আছে।';
   }
   report.textContent=bn(i+1)+' / '+bn(total);
  });
  const saved=outcomes.filter(r=>r.status==='created').length;
  const duplicates=outcomes.filter(r=>r.status==='duplicate').length;
  const left=pending().length;
  report.textContent=[saved&&bn(saved)+'টি সেভ হয়েছে।',duplicates&&bn(duplicates)+'টি আগেই আছে।',left&&bn(left)+'টি বাকি।'].filter(Boolean).join(' ');
  if(!left)finish();
 }catch(e){
  report.textContent=e.message;
  const el=rows[e.index];
  if(el){el.querySelector('.result').textContent=e.message;el.querySelector('.title').focus()}
 }finally{
  saving=false;lock.forEach(el=>el.disabled=false);updateBatch();network();
 }
};

function finish(){
 const rows=[...$('cards').children];
 if(step!=='review'||!rows.length||rows.some(el=>!['created','updated','duplicate'].includes(el.dataset.done)))return;
 const count=status=>rows.filter(el=>el.dataset.done===status).length;
 const saved=count('created'),updated=count('updated'),existing=count('duplicate');
 $('doneTitle').textContent=saved?'সেভ হয়েছে!':updated?'আপডেট হয়েছে!':'আগেই সেভ করা আছে';
 $('doneCount').textContent=[[saved,'টি নতুন'],[updated,'টি আপডেট'],[existing,'টি আগেই ছিল']].filter(([n])=>n).map(([n,t])=>n.toLocaleString('bn')+t).join(' · ')+' · Google Calendar';
 show('complete');$('doneTitle').focus({preventScroll:true});
}
function home(){
 if(mode==='one')$('one').click();
 chosen.clear();source=sample=null;points=[];demo=false;
 $('cards').replaceChildren();$('crops').replaceChildren();$('summary').textContent='';
 $('photo').width=0;setLayout(initial);show('home');$('snap').focus({preventScroll:true});
}
$('homeButton').onclick=home;
$('again').onclick=()=>{home();startPhoto('camera')};
