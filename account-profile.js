// Google identity is presentation-only: do not copy it into diary backups or coach payloads.
export function googleProfilePhoto(value){
 if(typeof value!=='string'||value.length>2048)return '';
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port||
   !/(^|\.)googleusercontent\.com$/i.test(url.hostname))return '';
  return url.href;
 }catch{return '';}
}
export function profileIdentity(profile={},session=null){
 const googleName=typeof session?.name==='string'?session.name.trim().slice(0,150):'';
 const name=googleName||(typeof profile.name==='string'?profile.name.trim():'');
 const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase()||'F';
 return {name,initials,photo:googleProfilePhoto(session?.picture),googleName,signedIn:!!session};
}
