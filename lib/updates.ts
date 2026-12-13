import {feed,parseAtom,added,type Lesson} from './channel'
// Direct requests depend on YouTube CORS. An optional same-site snapshot is the fallback.
export async function readUpdates():Promise<{videos:Lesson[],checked:string}>{
 try{
  const res=await fetch(feed,{signal:AbortSignal.timeout(5600),credentials:'omit',cache:'no-store'})
  if(res.ok){
   const videos=parseAtom(await res.text())
   if(videos.length)return {videos,checked:''}
  }
 }catch{}
 const res=await fetch('./recent.json',{cache:'no-store',signal:AbortSignal.timeout(6000)})
 if(!res.ok)throw Error('missing feed')
 const {checked,videos}=await res.json() as {checked:string,videos:Lesson[]}
 if(!Array.isArray(videos)||!videos.length||!checked||!Number.isFinite(Date.parse(checked)))throw Error('snapshot unavailable')
 const valid=videos.filter(v=>/^[\w-]{11}$/.test(v.id)&&typeof v.title==='string'&&Number.isInteger(v.cat)&&v.cat>=0&&v.cat<6)
 if(!valid.length)throw Error('empty snapshot')
 return {checked,videos:valid.map(v=>({...added(v.id,v.title,v.date),cat:v.cat,hints:v.hints}))}
}
