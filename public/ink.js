// Split rows of dark ink, keep nearby dots and stems together, and pad each line.
export function lines({width:w,height:h,data}){
 const gray=new Uint8Array(w*h),hist=new Uint32Array(256);
 for(let i=0;i<gray.length;i++){
  const k=i*4;
  gray[i]=(77*data[k]+150*data[k+1]+29*data[k+2])>>8;
  hist[gray[i]]++;
 }
 let paper=0,n=0;
 while(paper<255&&(n+=hist[paper])<gray.length*.75)paper++;
 const threshold=Math.min(120,Math.round(paper*.55));
 const rows=[],gap=Math.max(2,Math.round(h*.035));
 for(let y=0;y<h;y++){
  let left=w,right=-1,count=0;
  for(let x=0;x<w;x++)if(gray[y*w+x]<threshold){
   left=Math.min(left,x);right=x;count++;
  }
  if(count<Math.max(2,w*.005)||count>w*.9)continue;
  let line=rows.at(-1);
  if(!line||y-line.bottom>gap){
   line={top:y,left,right,bottom:y};rows.push(line);
  }
  line.bottom=y;line.left=Math.min(left,line.left);line.right=Math.max(right,line.right);
 }
 const valid=rows.filter(r=>r.bottom-r.top>=Math.max(3,h*.025)&&r.right-r.left>=4);
 if(valid.length>8)throw Error('অনেক লাইন পাওয়া গেছে। ছোট করে একটি ঘর বাছুন।');
 return valid.map(({left,right,top,bottom})=>{
  const width=right-left+21,height=bottom-top+13;
  const pixels=new Uint8ClampedArray(width*height*3).fill(255);
  const gain=220/Math.max(65,Math.min(110,paper-85));
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const i=((y-top+6)*width+x-left+10)*3;
   pixels[i]=pixels[i+1]=pixels[i+2]=(gray[y*w+x]-35)*gain;
  }
  return {pixels,width,height};
 });
}
