import {cells,findTargets,extract,projection,targets} from './grid.js';
import {parseNote,fields,calendarUrl} from './events.js';
const $=id=>document.getElementById(id), radio=name=>document.querySelector('input[name='+name+']:checked').value;
const params=new URLSearchParams(location.search);
let state={},source,points=[],sample,chosen=new Map(),worker,layout='columns',mode='sheet',step='home',busy=false;
const msg=t=>{$('message').textContent=t;if(t)$('message').scrollIntoView({block:'nearest'})};
const fmt=d=>new Date(d+'T12:00:00+06:00').toLocaleDateString('bn-BD',{day:'numeric',month:'long',weekday:'short',timeZone:'Asia/Dhaka'});
function show(name){
 for(const id of ['home','align','pick','review'])$(id).hidden=id!==name;
 $('restart').hidden=name==='home';step=name;msg('');window.scrollTo(0,0);
}
async function api(op,data){
 const req=data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{};
 const res=await fetch('/api/khata?action='+op,{cache:'no-store',...req});
 if(!res.headers.get('content-type')?.includes('json'))throw Error('সার্ভার সাড়া দেয়নি।');
 const json=await res.json();if(!res.ok)throw Error(json.error||'সার্ভারে সমস্যা হয়েছে।');return json;
}
function setup(){
 layout=radio('layout');mode=radio('mode');
 $('example').src='/'+layout+'.png';$('example').alt=layout==='rows'?'মাস বাঁ পাশে':'মাস ওপরে';
 $('pdf').href='/Khata-2027-'+layout+'.pdf';
 $('oneDate').hidden=mode!=='one';
 $('tip').textContent=mode==='one'?'শুধু ওই ঘরের লেখার ছবি তুলুন।':'ফোন আড়াআড়ি ধরুন। চারটি কালো চিহ্ন ও পুরো পাতাটি ফ্রেমে রাখুন।';
 history.replaceState(null,'','/?layout='+layout);
}
if(params.get('layout')==='rows')document.querySelector('[value=rows]').checked=true;
document.querySelectorAll('input[type=radio]').forEach(i=>i.onchange=setup);
setup();
function help(){
 $('linkstatus').textContent=state.connected?'Google Calendar সংযুক্ত। মূল ক্যালেন্ডারে সেভ হবে।':state.configured?'সরাসরি সেভ করতে আগে মালিকের Google অ্যাকাউন্টে সাইন ইন করুন।':'সরাসরি সেভের জন্য Google OAuth সেটআপ বাকি। আপাতত ইভেন্ট খুলে Google Calendar-এ Save চাপুন।';
 $('signin').hidden=!state.configured;$('signin').textContent=state.connected?'সাইন আউট':'Google-এ সাইন ইন';
 $('info').showModal();
}
$('account').onclick=document.querySelector('.help').onclick=help;
$('signin').onclick=async()=>{
 if(step!=='home'&&!confirm('এই স্ক্যানটি বন্ধ করে এগোবেন?'))return;
 if(state.connected){await api('logout',{});location.reload()}else location.assign('/api/khata?action=login&layout='+layout);
};
const ready=api('status').then(data=>{
 state=data;$('account').textContent=state.connected?'Google সংযুক্ত':state.configured?'Google-এ সাইন ইন':'Google Calendar';
}).catch(()=>{});
if(params.get('auth')==='failed')msg('Google সংযোগ হয়নি। অনুমোদিত অ্যাকাউন্ট দিয়ে চেষ্টা করুন।');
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
$('demo').onclick=()=>{document.querySelector('input[value=sheet]').checked=true;setup();load('/sample-'+layout+'.jpg')};
async function load(url){
 try{
  msg('ছবি প্রস্তুত হচ্ছে…');chosen.clear();const img=new Image();
  img.src=url;await img.decode();source=resize(img,mode==='one'?1300:3800);
  if(mode==='one'){addCrop($('chosen').value,source);openPick();return}
  if(source.height>source.width)rotate();else detect();
 }catch(err){msg('ছবি পড়া যায়নি। JPG বা PNG দিয়ে চেষ্টা করুন।')}
 finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}
}
function rotate(){
 const c=newCanvas(source.height,source.width),ctx=c.getContext('2d');
 ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(source,0,0);
 source=c;detect();
}
$('rotate').onclick=rotate;
function detect(){
 show('align');
 const mini=resize(source,1750),ctx=mini.getContext('2d');
 points=findTargets(ctx.getImageData(0,0,mini.width,mini.height)).map(p=>p&&[p[0]*source.width/mini.width,p[1]*source.height/mini.height]);
 draw();
}
function draw(){
 const cvs=$('photo'),c=cvs.getContext('2d'),s=Math.min(1,1700/source.width);
 cvs.width=source.width*s;cvs.height=source.height*s;c.drawImage(source,0,0,cvs.width,cvs.height);
 const i=points.findIndex(p=>!p);$('cut').disabled=i!==-1;
 $('hint').textContent=i!==-1?['ওপরের বাঁ','ওপরের ডান','নিচের ডান','নিচের বাঁ'][i]+' কোণার কালো চিহ্নের মাঝখানে চাপুন।':'বছরটি ওপরের বাঁ দিকে আছে কি না দেখুন। সবুজ দাগ তারিখের ঘরের সঙ্গে না মিললে কালো চিহ্নের কেন্দ্রে চাপুন।';
 if(i===-1){
  try{
   const f=projection(points);c.lineWidth=1.3;c.strokeStyle='#008264af';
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
 points[i]=p;draw();
};
$('reset').onclick=()=>{points=[null,null,null,null];draw()};
function crop(date,force=false){
 if(chosen.has(date))return;
 const cell=cells(layout).find(v=>v.date===date);if(!cell)return;
 const a=extract(sample,cell,projection(points));
 if(!force&&a.count<42)return;
 const c=newCanvas(a.width,a.height);c.getContext('2d').putImageData(new ImageData(a.pixels,a.width,a.height),0,0);
 addCrop(date,c,force||chosen.size<8);
}
function addCrop(date,c,selected=true){
 chosen.set(date,{date,src:c.toDataURL('image/jpeg',.92),selected});
}
$('cut').onclick=()=>{
 try{
  chosen.clear();sample=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,source.width,source.height);
  for(const {date} of cells(layout))crop(date);
  openPick();
 }catch(e){msg(e.message)}
};
$('addcrop').onclick=()=>{if(validDate($('extra'))){crop($('extra').value,true);chosen.get($('extra').value).selected=true;renderCrops()}};
function openPick(){
 show('pick');$('forgot').hidden=mode==='one';renderCrops();privacy();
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
$('back').onclick=()=>show(mode==='one'?'home':'align');
function privacy(){
 $('privacy').textContent={local:'ছবি ফোনেই থাকবে। প্রথমবার ভাষার ফাইল ডাউনলোড হবে। জটিল হাতের লেখায় ভুল হতে পারে।',cloud:state.vision?'শুধু বাছা ঘরের ছবি Gemini-তে পাঠানো হবে।':state.configured?'সাইন ইন ও Gemini API কী দরকার। আপাতত ফোনের OCR ব্যবহার করুন।':'Gemini চালাতে সার্ভার সেটআপ দরকার। আপাতত ফোনেই পড়ুন।',type:'ছবির নিচে নিজেই লিখতে পারবেন।'}[$('method').value];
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
$('read').onclick=async()=>{
 if(busy)return;
 const picks=[...chosen.values()].filter(x=>x.selected),method=$('method').value;
 if(!picks.length||picks.length>8)return msg('১ থেকে ৮টি ঘর বাছুন।');
 busy=true;privacy();$('back').disabled=true;$('method').disabled=true;
 try{
  let results=[];msg('লেখা পড়া হচ্ছে…');
  if(method==='cloud')results=(await api('scan',{images:picks.map(x=>x.src.split(',')[1])})).items;
  if(method==='local')for(let i=0;i<picks.length;i++){
   msg('লেখা পড়ছি • '+(i+1)+' / '+picks.length);results.push({index:i,...await localOCR(picks[i].src)});
  }
  $('cards').replaceChildren();
  picks.forEach((p,i)=>{
   let rows=results.filter(r=>r.index===i);
   if(!rows.length)rows=[{title:'',time:'',uncertain:true}];
   for(const r of rows)addEvent({...p,...r});
  });
  $('repick').hidden=false;show('review');
 }catch(e){msg((e.message||'ছবি পড়া যায়নি।')+' প্রয়োজনে “দেখে নিজে লিখুন” বাছুন।')}
 finally{busy=false;$('back').disabled=false;$('method').disabled=false;privacy()}
};
$('manual').onclick=()=>{chosen.clear();$('cards').replaceChildren();addEvent({});$('repick').hidden=true;show('review')};
$('another').onclick=()=>{const prev=$('cards').lastElementChild;addEvent({date:prev?.querySelector('.date').value});$('cards').lastElementChild.scrollIntoView()};
$('repick').onclick=openPick;
$('restart').onclick=()=>{if(!busy&&confirm('বর্তমান স্ক্যান ও অসংরক্ষিত লেখা সরাবেন?'))location.reload()};
function addEvent(item){
 const el=$('card').content.firstElementChild.cloneNode(true),q=s=>el.querySelector(s),sync=q('.sync'),out=q('.result');
 q('strong').textContent=item.uncertain?'লেখাটি যাচাই করুন':item.date?fmt(item.date):'নতুন ইভেন্ট';
 if(item.src)q('.snippet').append(thumb(item.src));
 q('.title').value=item.title||'';q('.date').value=item.date||'';q('.time').value=item.time||'';
 const read=()=>fields({title:q('.title').value,date:q('.date').value,time:q('.time').value,minutes:q('.minutes').value});
 q('.remove').onclick=()=>el.remove();
 function reset(){out.replaceChildren();q('.minutes').disabled=!q('.time').value;sync.hidden=false;sync.textContent=state.connected?'Calendar-এর সঙ্গে মিলিয়ে নিন':'Google Calendar-এ খুলুন'}
 el.oninput=reset;reset();
 async function act(op,prior={}){
  if(el.dataset.busy==='yes')return;
  try{
   const e=read();
   if(!state.connected){window.open(calendarUrl(e),'_blank','noopener,noreferrer');out.textContent='Google Calendar-এ তারিখ মিলিয়ে Save চাপুন।';return}
   el.dataset.busy='yes';el.querySelectorAll('button,input,select').forEach(b=>b.disabled=true);out.textContent='অপেক্ষা করুন…';
   const result=await api(op,{...e,id:prior.id,etag:prior.etag});sync.hidden=true;
   if(result.status==='review'){
    out.textContent='সেভ হবে • '+e.title+' · '+e.date+' · '+(e.time||'সারাদিন');
    const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;out.append(b)};
    for(const i of result.matches)button('পরিবর্তন করুন — '+i.title+' ('+i.when+')',()=>act('update',i));
    button('নতুন ইভেন্ট সেভ করুন',()=>act('create'));
   }else out.textContent=({created:'সেভ হয়েছে।',updated:'পরিবর্তন হয়েছে।',duplicate:'একই ইভেন্ট আগে থেকেই আছে।'})[result.status];
  }catch(e){reset();out.textContent=e.message}
  finally{el.dataset.busy='';el.querySelectorAll('button,input,select').forEach(b=>b.disabled=false);q('.minutes').disabled=!q('.time').value}
 }
 sync.onclick=()=>act('check');$('cards').append(el);
}
