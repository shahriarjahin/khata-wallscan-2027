import {fields} from './events.js';

// Complete validation before the first write. Only transmit Calendar fields.
export async function saveReviewed(notes,create,report=()=>{}){
 const jobs=notes.map((note,index)=>{
  try{
   const {title,date,time,minutes}=fields(note);
   return {title,date,time,minutes};
  }catch(e){e.index=index;throw e}
 });
 const results=[];
 const completed=new Set();
 for(const [index,job] of jobs.entries()){
  const key=JSON.stringify([job.title.toLowerCase(),job.date,job.time,job.time?job.minutes:0]);
  let result;
  try{
   result=completed.has(key)?{status:'duplicate'}:await create(job);
   if(!['created','duplicate'].includes(result?.status))throw Error('সেভ নিশ্চিত হয়নি।');
   completed.add(key);
  }catch(e){
   result={status:'failed',message:e.message,expired:e.status===401};
  }
  results.push(result);
  report(index,result,jobs.length);
  if(result.expired)break;
 }
 return results;
}
