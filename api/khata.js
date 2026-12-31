import {randomBytes,createCipheriv,createDecipheriv,createHash} from 'node:crypto';
import {calendar,readNotes} from '../lib/google.js';
const key=()=>createHash('sha256').update(process.env.SESSION_SECRET).digest();
function seal(payload){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv);
 const enc=Buffer.concat([cipher.update(JSON.stringify(payload)),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),enc]).toString('base64url');
}
function open(str){
 try{
  const b=Buffer.from(str,'base64url'),cipher=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));cipher.setAuthTag(b.subarray(12,28));
  const obj=JSON.parse(Buffer.concat([cipher.update(b.subarray(28)),cipher.final()]).toString());
  if(obj.exp>Date.now())return obj;
 }catch{}
 return {};
}
function googlePhoto(value){
 if(typeof value!=='string'||value.length>512)return null;
 try{
  const u=new URL(value);
  if(u.protocol==='https:'&&/^lh[0-9]+\.googleusercontent\.com$/.test(u.hostname)&&!u.port&&!u.username&&!u.password)return u.href;
 }catch{}
 return null;
}
export default async function handler(req,res){
 const env=process.env,origin=(env.APP_ORIGIN||'https://calendar.jahin.tech').replace(/\/$/,'');
 const url=new URL(req.url,origin),q=url.searchParams,op=q.get('action'),redirect_uri=origin+'/api/khata';
 const reply=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))};
 const redirect=address=>{res.statusCode=302;res.setHeader('Location',address);res.end()};
 res.setHeader('Cache-Control','private, no-store');
 const configured=!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET&&env.OWNER_EMAIL&&env.SESSION_SECRET?.length>=32);
 const c=open(req.headers.cookie?.match(/(?:^|; *)khata=([^;]+)/)?.[1]);
 const set=(v,secs)=>res.setHeader('Set-Cookie','khata='+(secs?seal({...v,exp:Date.now()+secs*1000}):'')+'; HttpOnly; Path=/api; SameSite=Lax; Max-Age='+secs+(origin.startsWith('https:')?'; Secure':''));
 const valid=configured&&!!c.token&&c.email===env.OWNER_EMAIL.toLowerCase().trim();
 if(req.method==='GET'&&op==='status')return reply(200,{configured,connected:valid,picture:valid?googlePhoto(c.picture):null,initial:valid?c.initial||"G":null,vision:!!(valid&&env.GEMINI_API_KEY)});
 if(!configured)return reply(503,{error:'সার্ভারে Google সেটআপ বাকি।'});
 if(req.method==='GET'&&op==='login'){
  const layout=/^(rows|columns|[1-9]|1[012])$/.test(q.get('layout'))?q.get('layout'):'auto';
  if(req.headers.host!==new URL(origin).host)return redirect(origin+'/api/khata?action=login&layout='+layout);
  const state=randomBytes(24).toString('hex');set({state,layout},600);
  return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri,response_type:'code',scope:'openid email profile https://www.googleapis.com/auth/calendar.events.owned',state,prompt:'select_account'}));
 }
 if(req.method==='GET'&&!op){
  const back='/?'+(c.layout==='auto'||!c.layout?'':(Number(c.layout)?'month=':'layout=')+c.layout+'&');
  if(!c.state||c.state!==q.get('state')||!q.get('code'))return redirect(back+'auth=failed');
  set({},0);
  try{
   const result=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,code:q.get('code'),grant_type:'authorization_code',redirect_uri})});
   const tok=await result.json();
   if(!tok.access_token||!tok.scope?.split(' ').includes('https://www.googleapis.com/auth/calendar.events.owned'))throw Error();
   const user=await (await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+tok.access_token}})).json();
   if(!user.email_verified||user.email.toLowerCase()!==env.OWNER_EMAIL.trim().toLowerCase())throw Error();
   set({token:tok.access_token,email:user.email.toLowerCase(),picture:googlePhoto(user.picture),initial:[...String(user.given_name||user.name||"G").trim()][0]?.toUpperCase()},Math.min(3500,tok.expires_in-30));return redirect(back+'auth=ok');
  }catch{return redirect(back+'auth=failed')}
 }
 if(req.method!=='POST'||req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return reply(403,{error:'অনুমতি নেই।'});
 if(op==='logout'){set({},0);return reply(200,{ok:true})}
 if(!valid)return reply(401,{error:'আবার Google-এ সাইন ইন করুন।'});
 try{
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(op==='scan'&&env.GEMINI_API_KEY)return reply(200,{items:await readNotes(body.images)});
  if(['check','create','update'].includes(op))return reply(200,await calendar(body,c.token,op));
  return reply(400,{error:'সুবিধাটি চালু নেই।'});
 }catch(e){return reply(400,{error:/^[\u0980-\u09ff]|^(Gemini|Calendar)/.test(e.message)?e.message:'কাজটি নিশ্চিত হয়নি। আবার চেষ্টা করার আগে যাচাই করুন।'})}
}
