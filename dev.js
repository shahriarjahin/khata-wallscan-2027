import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import handler from './api/khata.js';
const root=resolve('public'),port=Number(process.env.PORT||4174);
const policy=JSON.parse(await readFile('vercel.json')).headers[0].headers;
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  for(const {key,value} of policy)res.setHeader(key,value);
  if(path==='/api/khata'){
   const data=[];let n=0;
   for await(const c of req){n+=c.length;if(n>4000000){res.writeHead(413);return res.end()}data.push(c)}
   req.body=Buffer.concat(data).toString();return await handler(req,res);
  }
  const f=resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path)));
  if(!f.startsWith(root+sep)||f.endsWith('.map'))throw Error();
  const buf=await readFile(f);res.setHeader('Content-Type',({'.webmanifest':'application/manifest+json','.mjs':'text/javascript','.wasm':'application/wasm','.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.pdf':'application/pdf'})[extname(f)]||'application/octet-stream');res.end(buf);
 }catch{res.writeHead(404);res.end()}
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
