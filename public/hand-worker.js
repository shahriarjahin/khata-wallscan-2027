import {lines} from './ink.js';
import {pipeline,env,RawImage} from './trocr/transformers.min.js';
env.allowLocalModels=true;
env.useBrowserCache=false;
env.allowRemoteModels=false;
env.localModelPath='/trocr/';
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.wasmPaths=location.origin+'/trocr/';
let reader;
self.onmessage=async({data})=>{
 try{
  const parts=lines(data),text=[];
  if(parts.length&&!reader){
   reader=await pipeline('image-to-text','small',{
    device:'wasm',dtype:'q8',
    progress_callback:p=>{
     if(p.status==='progress'&&p.total)postMessage({progress:p.file+' '+Math.round(p.progress)+'%'});
    }
   });
  }
  for(const {pixels,width,height} of parts){
   postMessage({progress:'লাইন '+(text.length+1)+' / '+parts.length});
   const output=await reader(new RawImage(pixels,width,height,3),{max_new_tokens:48,num_beams:1,do_sample:false});
   text.push(output[0].generated_text.trim());
  }
  postMessage({text:text.join(' ')});
 }catch(e){console.error(e);postMessage({failed:true})}
};
