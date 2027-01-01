let worker,idle,current;
function release(){worker?.terminate();worker=null;clearTimeout(idle)}
export async function handwriting(src,status,bilingual=false){
 if(current!==bilingual)release();
 current=bilingual;
 clearTimeout(idle);
 let input=src;
 if(typeof src==='string'){
 const img=new Image();img.src=src;await img.decode();
 const canvas=document.createElement('canvas');
 canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
 const ctx=canvas.getContext('2d');
 ctx.drawImage(img,0,0);
 input=ctx.getImageData(0,0,canvas.width,canvas.height);
 }
 return new Promise((resolve,reject)=>{
  let timer;
  const fail=()=>{
   clearTimeout(timer);release();
   reject(Error('TrOCR চালানো যায়নি। সংযোগ ও মেমোরি পরীক্ষা করুন অথবা বাংলা ও ইংরেজি পদ্ধতি বাছুন।'));
  };
  const renew=()=>{clearTimeout(timer);timer=setTimeout(fail,120000)};
  try{
   worker??=new Worker(new URL(bilingual?'./bilingual-worker.js':'./hand-worker.js',import.meta.url),{type:'module'});
   worker.onerror=worker.onmessageerror=fail;
   worker.onmessage=({data})=>{
    if(data.failed)return fail();
    if(data.progress){status(data.progress);renew();return}
    clearTimeout(timer);idle=setTimeout(release,60000);resolve(bilingual?data:data.text);
   };
   renew();worker.postMessage(bilingual?{input,sheet:typeof src!=='string'}:input,[input.data.buffer]);
  }catch{fail()}
 });
}
