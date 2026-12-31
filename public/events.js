export function parseNote(input){
 const raw=input.trim().replace(/\s+/g,' ');
 const ascii=raw.replace(/[০-৯]/g,v=>String('০১২৩৪৫৬৭৮৯'.indexOf(v)));
 const m=ascii.match(/(?:^|\s)(?:(সকাল(?:ে)?|ভোর(?:ে)?|দুপুর(?:ে)?|বিকাল(?:ে)?|বিকেল(?:ে)?|সন্ধ্যা(?:য়|য়)?|রাত(?:ে)?)\s*)?([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\s*(টা(?:য়|য়)?|am|pm)?(?=\s|$)/i);
 if(!m||!(m[1]||m[3]||m[4]))return {title:raw,time:''};
 let h=Number(m[2]);const period=m[1]||m[4]||'';
 if(h<12&&/^(দুপুর|বিকা|বিকে|সন্ধ|রাত|pm)/i.test(period))h+=12;
 if(h===12&&/^(রাত|am)/i.test(period))h=0;
 const title=(raw.slice(0,m.index)+' '+raw.slice(m.index+m[0].length)).trim();
 return {title,time:String(h).padStart(2,'0')+':'+(m[3]||'00'),uncertain:!m[1]&&!/am|pm/i.test(period)&&h<=12};
}
export function fields(e){
 const title=String(e.title||'').trim(),date=e.date,time=e.time||'',minutes=Number(e.minutes||60);
 if(!title||title.length>180||!/^2027-\d{2}-\d{2}$/.test(date)||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('২০২৭ সালের সঠিক তারিখ ও শিরোনাম দিন।');
 if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isInteger(minutes)||minutes<1||minutes>1440)throw Error('সময় ঠিক করুন।');
 const start=date+'T'+(time||'00:00')+':00';
 const end=new Date(Date.parse(start+'Z')+(time?minutes:1440)*60000).toISOString().slice(0,19);
 return {title,date,time,start,end,minutes};
}
export function calendarUrl(e){
 const {title,start,end,time}=fields(e);
 const fmt=v=>(time?v:v.slice(0,10)).replace(/[-:]/g,'');
 return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:title,dates:fmt(start)+'/'+fmt(end),ctz:'Asia/Dhaka'});
}
