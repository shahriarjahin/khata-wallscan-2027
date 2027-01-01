import * as ort from './ort/ort.wasm.min.mjs';
import {prepare} from './line-ink.js';
import {transcribe} from './recognizer.js';
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths=location.origin+'/ort/';
let session;
self.onmessage=async({data:{input,sheet}})=>{
 try{
  const note=prepare(input,sheet);
  if(!note.lines.length)return postMessage({text:'',score:0});
  session??=await ort.InferenceSession.create('/ort/orus_rec.onnx',{executionProviders:['wasm']});
  postMessage(await transcribe(ort,session,note));
 }catch{postMessage({failed:true})}
};
