const key='khata.words.v1';
const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
export function entries(){
 try{
  const a=JSON.parse(localStorage.getItem(key));
  return Array.isArray(a)?a.filter(v=>Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='string'&&x.trim()&&x.length<=180)).slice(0,200):[];
 }catch{return []}
}
export function remember(raw,correct){
 const from=raw.trim(),to=correct.trim();
 if(!clean(from)||!clean(to)||from.length>180||to.length>180)return false;
 const list=entries().filter(([a])=>clean(a)!==clean(from));
 try{localStorage.setItem(key,JSON.stringify([[from,to],...list].slice(0,200)));return true}
 catch{return false}
}
function close(x,y){
 if(x.length<4||Math.abs(x.length-y.length)>1)return false;
 if(x.length>y.length)return close(y,x);
 let i=0;while(i<x.length&&x[i]===y[i])i++;
 return x.slice(i+Number(x.length===y.length))===y.slice(i+1);
}
export function suggestions(raw,list=entries()){
 const result=new Set(),name=clean(raw);
 if(!name)return [];
 for(const [from,to] of list)if(clean(from)===name&&raw!==to)result.add(to);
 if(result.size)return [...result];
 const words=raw.split(/(\s+)/);
 for(const [from,to] of list){
  const a=from.split(/\s+/),b=to.split(/\s+/);
  if(b.length>=2&&b.length===name.split(' ').length&&clean(to)!==name&&clean(to).split(' ').slice(1).join(' ')===name.split(' ').slice(1).join(' ')&&clean(b.at(-1)).length>=5)result.add(to);
  if(a.length!==b.length)continue;
  for(const [i,w] of words.entries()){
   const x=clean(w);if(!x)continue;
   for(const [j,y] of a.entries()){
    if((x===clean(y)||close(x,clean(b[j])))&&x!==clean(b[j])){
     const copy=words.slice();copy[i]=b[j];result.add(copy.join(''));
    }
   }
  }
 }
 return [...result].filter(s=>s.length<=180).slice(0,3);
}
export function setupDictionary(notify){
 const field=document.getElementById('word'),box=document.getElementById('words');
 function render(){
  box.replaceChildren();
  for(const [from,to] of entries()){
   const row=document.createElement('div'),del=document.createElement('button');
   row.textContent=from===to?to:from+' → '+to;
   del.className='quiet';del.textContent='মুছুন';
   del.onclick=()=>{
    try{localStorage.setItem(key,JSON.stringify(entries().filter(([s])=>s!==from)));render()}
    catch{notify('মুছতে পারিনি।')}
   };
   row.append(del);box.append(row);
  }
 }
 document.getElementById('addword').onclick=()=>{
  if(!remember(field.value,field.value))return notify('শব্দ লিখুন এবং ব্রাউজারের স্টোরেজ পরীক্ষা করুন।');
  field.value='';render();notify('');
 };
 document.getElementById('dictionary').ontoggle=render;
}
export function attachSuggestions(input){
 const original=input.value,box=document.createElement('div');
 input.closest('label').after(box);
 const button=(label,action)=>{
  const b=document.createElement('button');b.className='quiet';b.textContent=label;b.onclick=action;box.append(b);
 };
 function update(){
  box.replaceChildren();
  if(input.value===original){
   for(const match of suggestions(original))button('প্রস্তাব · '+match,()=>{
    input.value=match;input.dispatchEvent(new Event('input',{bubbles:true}));
   });
  }else if(original&&input.value.trim()){
   button('সংশোধন মনে রাখুন',()=>{
    box.textContent=remember(original,input.value)?'এই ডিভাইসে রাখা হয়েছে।':'সেভ করা যায়নি।';
   });
   button('আগের লেখা',()=>{input.value=original;input.dispatchEvent(new Event('input',{bubbles:true}))});
  }
 }
 input.addEventListener('input',update);update();
}
