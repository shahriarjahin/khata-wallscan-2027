// Local paper estimate removes shadows. Weight red and green to keep blue ink dark.
export function prepare({width:w,height:h,data},sheet=false){
 const n=w*h,gray=new Uint8Array(n),s=w+1,integral=new Uint32Array(s*(h+1));
 for(let y=0;y<h;y++){
  let sum=0;
  for(let i=y*w;i<(y+1)*w;i++){
   const k=4*i;
   gray[i]=(data[k]*5+data[k+1]*4+data[k+2])/10;
   sum+=gray[i];integral[i+y+s+1]=sum+integral[i+y+1];
  }
 }
 const rad=Math.max(9,Math.round(Math.min(w,h)*.12)),edge=sheet?5:0;
 const ink=new Uint8Array(n),hist=new Uint32Array(256);
 let count=0;
 for(let y=edge;y<h-edge;y++){
  const t=Math.max(y-rad,0),b=Math.min(y+rad+1,h);
  for(let x=edge;x<w-edge;x++){
   const l=Math.max(x-rad,0),r=Math.min(x+rad+1,w),i=y*w+x;
   const bg=(integral[b*s+r]-integral[b*s+l]-integral[t*s+r]+integral[t*s+l])/((r-l)*(b-t));
   const d=Math.max(0,Math.round(bg-gray[i]-10));
   if(d>0){ink[i]=d;hist[d]++;count++}
  }
 }
 let peak=255,left=Math.max(10,count*.08);
 while(peak>30&&(left-=hist[peak])>0)peak--;
 // Discard isolated noise and rule fragments without removing vowel marks.
 const mask=new Uint8Array(n),queue=new Int32Array(n),rows=new Uint32Array(h);
 const threshold=Math.max(14,peak*.32),minSize=Math.max(4,Math.round(n/55000));
 for(let i=0;i<n;i++){
  if(mask[i]||ink[i]<threshold)continue;
  let end=1,lo=w,hi=-1,top=h,bottom=-1;
  queue[0]=i;mask[i]=1;
  for(let j=0;j<end;j++){
   const k=queue[j],x=k%w,y=(k-x)/w;
   lo=Math.min(lo,x);hi=Math.max(hi,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const a=k+dy*w+dx;
    if(x+dx>=0&&x+dx<w&&ink[a]>=threshold&&!mask[a]){mask[a]=1;queue[end++]=a}
   }
  }
  if(end<minSize||hi-lo>Math.max(w*.5,(bottom-top+1)*22)||bottom-top>Math.max(h*.75,(hi-lo+1)*25))continue;
  for(let j=0;j<end;j++){mask[queue[j]]=2;rows[Math.floor(queue[j]/w)]++}
 }
 // Retain anti-aliased stroke edges, including thin ballpoint strokes.
 for(let i=0;i<n;i++){
  if(!ink[i])continue;
  if(mask[i]!==2&&mask[i-1]!==2&&mask[i+1]!==2&&mask[i-w]!==2&&mask[i+w]!==2)ink[i]=0;
  else ink[i]=Math.min(255,Math.round(ink[i]*255/peak));
 }
 // Find valleys between lines even if a few strokes bridge the gap.
 const high=rows.reduce((a,b)=>Math.max(a,b),0);
 const cut=Math.max(1,high*.055);
 const bands=[];
 let band;
 for(let y=0;y<h;y++){
  if(rows[y]<cut)continue;
  if(!band||y-band.bottom>Math.max(2,Math.round(Math.min(h,w)*.017))){
   band={top:y,bottom:y,pixels:0};bands.push(band);
  }
  band.bottom=y;band.pixels+=rows[y];
 }
 // Merge detached dots/accents into their nearest body line.
 for(let j=bands.length-1;j>=0;j--){
  const a=bands[j],p=bands[j-1],q=bands[j+1];
  const near=(!q||p&&a.top-p.bottom<=q.top-a.bottom)?p:q;
  if(!near)continue;
  const gap=Math.max(a.top-near.bottom,near.top-a.bottom)-1;
  if(a.pixels<near.pixels*.24&&gap<=(near.bottom-near.top+1)*.38){
   near.top=Math.min(near.top,a.top);near.bottom=Math.max(near.bottom,a.bottom);near.pixels+=a.pixels;bands.splice(j,1);
  }
 }
 const lines=bands.filter(a=>a.pixels>=minSize*3&&a.bottom-a.top>=3&&a.pixels>=high*.45).sort((a,b)=>b.pixels-a.pixels).slice(0,6).sort((a,b)=>a.top-b.top);
 for(const a of lines){
  const pad=Math.max(1,Math.round((a.bottom-a.top+1)*.12));
  for(let d=0;d<pad&&rows[a.top-1];d++)a.top--;
  for(let d=0;d<pad&&rows[a.bottom+1];d++)a.bottom++;
  a.left=w;a.right=-1;
  for(let y=a.top;y<=a.bottom;y++)for(let x=0;x<w;x++){
   if(mask[y*w+x]===2){a.left=Math.min(a.left,x);a.right=Math.max(a.right,x)}
  }
 }
 return {ink,w,h,lines};
}

// Orus recognizer accepts 96 rows, with the text centred in the middle 32.
// Area sampling avoids dropping fine pen strokes when reducing a phone photo.
export function raster({ink,w},line,size=23,stretch=1){
 const {left,right,top,bottom}=line,H=bottom-top+1,W=right-left+1;
 const sy=size/H,sx=Math.min(1500/W,sy*stretch),tw=Math.ceil(W*sx);
 const width=Math.max(32,Math.ceil((tw+16)/8)*8),x0=Math.floor((width-tw)/2),y0=Math.floor((96-size)/2);
 const pixels=new Float32Array(width*96);
 for(let y=0;y<size;y++)for(let x=0;x<tw;x++){
  const l=x/sx,t=y/sy,r=(x+1)/sx,b=(y+1)/sy;
  let v=0;
  for(let j=Math.floor(t);j<Math.min(H,b);j++)for(let i=Math.floor(l);i<Math.min(W,r);i++){
   v+=ink[(top+j)*w+left+i]*(Math.min(r,i+1)-Math.max(l,i))*(Math.min(b,j+1)-Math.max(t,j));
  }
  pixels[(y+y0)*width+x+x0]=v*sx*sy/255;
 }
 return {pixels,width};
}
