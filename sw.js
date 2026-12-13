// Keep the public course in storage. Never cache a login page, an API reply,
// an authenticated document, or a user's personal learning records.
const ROOT=new URL('./',self.registration.scope)
const CACHE_PREFIX='hanip.course.'+ROOT.pathname+'.'
const CACHE=CACHE_PREFIX+'892d21b7b6a384feb99462de7e63f0350ed0c63f8ac0e6e492af88dab94d7af0'
const PACK=new URL('index.html',ROOT).href
async function savedPack(){
 const cache=await caches.open(CACHE)
 return cache.match(PACK)
}
async function download(){
 const response=await fetch(PACK,{cache:'reload',credentials:'same-origin'})
 if(!response.ok)throw Error('course unavailable')
 const bytes=await response.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
 if(hash!=='892d21b7b6a384feb99462de7e63f0350ed0c63f8ac0e6e492af88dab94d7af0')throw Error('course verification failed')
 const cache=await caches.open(CACHE)
 await cache.put(PACK,new Response(bytes,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}))
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 if(!await savedPack())await download()
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 if(!await savedPack())return
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(e.data!=='HANIP_CHECK'||!e.ports[0])return
 e.waitUntil((async()=>{
  try{if(!await savedPack())await download(); e.ports[0].postMessage({ok:true,cache:CACHE,build:'16c30b054c929048fb91'})}
  catch{e.ports[0].postMessage({ok:false})}
 })())
})
async function page(req){
 const abort=new AbortController()
 const timer=setTimeout(()=>abort.abort(),4200)
 try{
  const res=await fetch(req,{signal:abort.signal})
  if(res.status>=500)return (await savedPack())||res
  return res
 }catch{ return (await savedPack())||Response.error() }
 finally{clearTimeout(timer)}
}
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==self.location.origin)return
 if(r.mode==='navigate' && (u.pathname===ROOT.pathname||u.href===PACK) && !u.search)event.respondWith(page(r))
})
