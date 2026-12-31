import {monthFromSign} from './marks.js';
// Millimetres measured from the top left. Corners are TL, TR, BR, BL.
export const targets=[[11.5,11.5],[829.5,11.5],[829.5,582.5],[11.5,582.5]];
export const a4Targets=[[9,9],[288,9],[288,201],[9,201]];
export const isMonth=m=>Number.isInteger(m)&&m>=1&&m<=12;
export const iso=(m,d)=>'2027-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
export function cells(layout){
 const out=[];
 for(let m=1;m<=12;m++){
  if(isMonth(layout)&&m!==layout)continue;
  const offset=new Date(Date.UTC(2027,m-1,1)).getUTCDay(), n=new Date(Date.UTC(2027,m,0)).getUTCDate();
  for(let d=1;d<=n;d++){
   if(isMonth(layout)){
    const k=offset+d-1,weekHeight=161/Math.ceil((offset+n)/7);
    out.push({date:iso(m,d),x:6.75+(k%7)*40.5+.55,y:34+Math.floor(k/7)*weekHeight+8.1,
     w:39.4,h:weekHeight-8.65,monthly:true});
    continue;
   }
   const i=offset+d-1, row=layout==='rows',w=799/(row?37:12),h=554/(row?12:37);
   const x=36+(row?i:m-1)*w+(row?0:9.25),y=34+(row?m-1:i)*h+(row?7:0);
   out.push({date:iso(m,d),x:16.82+.96*x,y:11.88+.96*y,w:.96*(w-(row?0:9.25)),h:.96*(h-(row?7:0))});
  }
 }
 return out;
}
// Find the connected dark rings, checking the white moat and dark centre.
export function findTargets({data,width:w,height:h}){
 const lum=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
 for(let i=0;i<w*h;i++)lum[i]=(data[i*4]*3+data[i*4+1]*5+data[i*4+2]*2)/10;
 const best=Array(4).fill(null);
 for(const limit of [95,150]){
  seen.fill(0);
  for(let k=0;k<w*h;k++){
   if(seen[k]||lum[k]>=limit)continue;
   const x=k%w,y=Math.floor(k/w);
   if((x>.39*w&&x<.61*w)||(y>.39*h&&y<.61*h))continue;
   let l=x,r=x,t=y,b=y,end=1;queue[0]=k;seen[k]=1;
   for(let i=0;i<end;i++){
    const p=queue[i],px=p%w,py=Math.floor(p/w);l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);
    for(const q of [p-w,p+w,p-1,p+1])if(!seen[q]&&lum[q]<limit){queue[end++]=q;seen[q]=1;}
   }
   const a=r-l+1,c=b-t+1,ratio=end/(a*c);
   if(a<w*.004||c<h*.004||a>w*.047||c>h*.048||a/c<.55||a/c>1.8||ratio<.24||ratio>.77)continue;
   const cx=(l+r)/2,cy=(t+b)/2;
   const sample=(dx,dy)=>lum[Math.round(cy+c*dy)*w+Math.round(cx+a*dx)];
   const mid=sample(0,0),pale=(sample(.245,0)+sample(-.245,0)+sample(0,.245)+sample(0,-.245))/4;
   if(mid>=limit||pale-mid<60)continue;
   const idx=cy<h/2?(cx<w/2?0:1):(cx<w/2?3:2);
   const score=(pale-mid)/255-Math.abs(ratio-.54)*.8-Math.abs(1-a/c)*.4-Math.min(cx,w-cx)/w-Math.min(cy,h-cy)/h;
   if(!best[idx]||score>best[idx].score)best[idx]={score,p:[cx,cy]};
  }
 }
 return best.map(a=>a?.p||null);
}
export function projection(points,layout){
 if(points.length!==4||points.some(v=>!v))throw Error('চারটি চিহ্ন দেখান।');
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=points;
 for(let i=0;i<4;i++){
  const [a,b]=points[i],[c,d]=points[(i+1)%4],[e,f]=points[(i+2)%4];
  if((c-a)*(f-d)-(d-b)*(e-c)<50)throw Error('চিহ্নের ক্রম বা অবস্থান ঠিক করুন।');
 }
 const dx=x0-x1+x2-x3,dy=y0-y1+y2-y3,det=(x1-x2)*(y3-y2)-(x3-x2)*(y1-y2);
 const g=(dx*(y3-y2)-dy*(x3-x2))/det,h=((x1-x2)*dy-(y1-y2)*dx)/det;
 const [[ox,oy],,[ex,ey]]=isMonth(layout)?a4Targets:targets;
 return (x,y)=>{
  const u=(x-ox)/(ex-ox),v=(y-oy)/(ey-oy),k=1+g*u+h*v;
  return [(x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/k,(y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/k];
 };
}
// Read the dark month tab at the foot of the page. The weekday band
// disambiguates orientation and keeps A1 pages out of this path.
export function identify(image,corners){
 const {data,width,height}=image;
 function meter(f,x,y,w,h,nx=15,ny=7){
  let sum=0;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const [a,b]=f(x+w*(i+.5)/nx,y+h*(j+.5)/ny);
   const k=4*(Math.max(0,Math.min(height-1,Math.round(b)))*width+Math.max(0,Math.min(width-1,Math.round(a))));
   sum+=(data[k]*.3+data[k+1]*.5+data[k+2]*.2);
  }
  return sum/(nx*ny);
 }
 const edge=i=>Math.hypot(...corners[i].map((v,j)=>v-corners[(i+1)%4][j]));
 const turns=edge(0)+edge(2)>=edge(1)+edge(3)?[0,2]:[1,3];
 for(const turn of turns){
  const points=corners.map((_,i)=>corners[(i+turn)%4]);
  const month=monthFromSign(meter,projection(points,1));
  if(month)return {layout:month,points,via:'sign'};
 }
 for(const turn of turns){
  const points=corners.map((_,i)=>corners[(i+turn)%4]);
  const f=projection(points,1);
  const paper=meter(f,68,7,23,4);
  const band=meter(f,9,26.8,279,6.4);
  if(band>paper*.78)continue;
  const tabs=Array.from({length:12},(_,i)=>({m:i+1,v:meter(f,17+i*13,198.8,10.5,4.4)})).sort((a,b)=>a.v-b.v);
  if(tabs[1].v-tabs[0].v>paper*.22&&tabs[0].v<paper*.66)return {layout:tabs[0].m,points,via:'index'};
 }
 for(const turn of turns){
  const points=corners.map((_,i)=>corners[(i+turn)%4]);
  const f=projection(points);
  const top=meter(f,57,35,742,8),side=meter(f,25,50,22,510);
  if(Math.abs(top-side)>65)return {layout:top<side?'columns':'rows',points};
 }
 return null;
}
export function extract(image,cell,project){
 const {width:iw,height:ih,data}=image;
 const {x,y,w,h}=cell;
 const scale=cell.monthly?11:7;
 const width=Math.round(w*scale),height=Math.round(h*scale),pixels=new Uint8ClampedArray(width*height*4);
 let count=0,sum=0;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const [px,py]=project(x+w*(i+.5)/width,y+h*(j+.5)/height);
  const a=(Math.max(0,Math.min(ih-1,Math.round(py)))*iw+Math.max(0,Math.min(iw-1,Math.round(px))))*4,b=(j*width+i)*4;
  let r=data[a],g=data[a+1],bl=data[a+2];
  // Strip the light red printed captions while preserving blue or black ink.
  if(r>g*1.22&&r>bl*1.11&&r>110)r=g=bl=255;
  pixels[b]=r;pixels[b+1]=g;pixels[b+2]=bl;pixels[b+3]=255;sum+=(r+g)/2;
 }
 const cutoff=Math.min(164,sum/(width*height)*.70);
 for(let j=8;j<height-8;j++)for(let i=8;i<width-8;i++){
  const k=4*(j*width+i);if((pixels[k]+pixels[k+1])*.5<cutoff)count++;
 }
 return {width,height,pixels,count,date:cell.date};
}

// Resample only selected handwriting crops. Keep the original detector unchanged.
export function smoothCrop({width:iw,height:ih,data},cell,project){
 const scale=cell.monthly?11:7;
 const width=Math.round(cell.w*scale),height=Math.round(cell.h*scale);
 const out=new ImageData(width,height);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const [u,v]=project(cell.x+cell.w*(i+.5)/width,cell.y+cell.h*(j+.5)/height);
  const x=Math.max(0,Math.min(iw-1,u)),y=Math.max(0,Math.min(ih-1,v));
  const l=Math.floor(x),t=Math.floor(y),fx=x-l,fy=y-t;
  const p=(t*iw+l)*4,dx=l<iw-1?4:0,dy=t<ih-1?4*iw:0;
  const q=(j*width+i)*4;
  for(let k=0;k<3;k++){
   const a=p+k;
   out.data[q+k]=(1-fy)*((1-fx)*data[a]+fx*data[a+dx])+fy*((1-fx)*data[a+dy]+fx*data[a+dy+dx]);
  }
  const [r,g,b]=[out.data[q],out.data[q+1],out.data[q+2]];
  if(r>g*1.22&&r>b*1.11&&r>110)out.data.fill(255,q,q+3);
  out.data[q+3]=255;
 }
 return out;
}
