import {raster} from './line-ink.js';

// Vocabulary order from the pinned Orus-OCR-V0 model metadata. ID 0 is CTC blank.
const alphabet=Array.from({length:95},(_,i)=>String.fromCharCode(i+32)).join('')+
'ঀঁংঃঅআইঈউঊঋঌএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ়ঽািীুূৃৄেৈোৌ্ৎৗড়ঢ়য়ৠৡৢৣ০১২৩৪৫৬৭৮৯ৰৱ৲৳৴৵৶৷৸৹৺৻ৼ৽৾‘’“”–—•…°×÷±©®£€₹¢।॥';
export function decode(logits,steps){
 const stride=alphabet.length+1;
 if(stride!==logits.dims[2])throw Error('Unexpected Orus vocabulary');
 const v=logits.data;
 let text='',prev=0,sum=0,n=0;
 for(let t=0;t<steps;t++){
  const k=t*stride;
  let id=0;
  for(let j=1;j<stride;j++)if(v[k+j]>v[k+id])id=j;
  if(id&&id!==prev){
   let denom=0;
   for(let j=0;j<stride;j++)denom+=Math.exp(v[k+j]-v[k+id]);
   sum+=1/denom;n++;text+=alphabet[id-1];
  }
  prev=id;
 }
 text=text.normalize('NFC').trim().replace(/\s+([।,?!])/g,'$1');
 return {text,score:n&&/[\p{L}\p{N}]/u.test(text)?sum/n:0};
}

export async function transcribe(ort,session,note){
 const readings=[];
 for(const line of note.lines){
  const options=[];
  for(const [height,stretch] of [[23,1],[26,1.14],[21,1.35]]){
   const {pixels,width}=raster(note,line,height,stretch);
   const {logits,lengths}=await session.run({
    x:new ort.Tensor('float32',pixels,[1,1,96,width]),
    widths:new ort.Tensor('int64',BigInt64Array.of(BigInt(width)),[1])
   });
   const result=decode(logits,Number(lengths.data[0]));
   if(result.score)options.push(result);
   if(result.score>.965)break;
  }
  const rank=r=>r.score+.055*options.filter(x=>x.text===r.text).length;
  readings.push(options.sort((a,b)=>rank(b)-rank(a))[0]||{text:'',score:0});
 }
 return {text:readings.map(a=>a.text).join(' ').trim(),score:readings.length?Math.min(...readings.map(a=>a.score)):0};
}
