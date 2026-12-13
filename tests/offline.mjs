import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {runInNewContext,Script} from 'node:vm'
import {createHash} from 'node:crypto'
const read=p=>readFileSync(p,'utf8')
const page=read('docs/index.html')
const audio=JSON.parse(page.match(/id="hanip-audio" type="application\/json">([^<]+)<\/script>/)[1])
const inline=page.split('</script><script>').at(-1).split('</script>')[0]
new Script(inline)
assert.deepEqual(audio,JSON.parse(read('assets/audio.json')))
const rows=['lessons','bonus'].flatMap(n=>JSON.parse(read('lib/'+n+'.json')))
let count=0
for(const r of rows)r.phrases.forEach((p,i)=>{
 const id=r.id+'-'+i
 assert.ok(page.includes(p.ko)&&page.includes(p.en))
 assert.ok(Buffer.from(audio[id],'base64').length>3000)
 count++
})
assert.equal(Object.keys(audio).length,count)
assert.equal(count,137)
for(const forbidden of ['<script src=','"/friend.svg"','"/favicon.svg"','/api/feed','chatgpt.site','/workspace/'])assert.ok(!page.includes(forbidden),forbidden)
const manifest=JSON.parse(read('docs/hanip.webmanifest'))
for(const icon of manifest.icons)assert.ok(icon.src.startsWith('./')&&existsSync('docs/'+icon.src))
assert.equal(manifest.display,'standalone')
assert.equal(manifest.start_url,'./')
assert.equal(manifest.scope,'./')
const sw=read('docs/sw.js')
assert.ok(sw.includes(createHash('sha256').update(page).digest('hex')))
const origin='https://monamiko.github.io'
for(const path of ['/hanip-english/','/another-project/']){
 const scope=origin+path
 const events={},db=new Map(),deletions=[]
 let net='available'
 const cache={match:async k=>db.get(k)?.clone(),put:async (k,r)=>db.set(k,r)}
 const mocks={
  self:{registration:{scope},addEventListener:(k,v)=>events[k]=v,location:{origin},clients:{claim:async()=>{}},skipWaiting:async()=>{}},
  crypto,Response,Request,URL,clearTimeout,setTimeout,AbortController,
  caches:{open:async()=>cache,keys:async()=>['hanip.course.'+path+'.old','tonemi','hanip.course./other/.old'],delete:async k=>deletions.push(k)},
  fetch:async url=>{
   if(net==='offline')throw Error('simulated no connection')
   if(net==='auth')return new Response('Sign in')
   return new Response(url===scope+'index.html'?page:'server page')
  }
 }
 runInNewContext(sw,mocks)
 const lifecycle=(event,opts={})=>new Promise((resolve,reject)=>events[event]({...opts,waitUntil:p=>p.then(resolve,reject)}))
 const get=(url,mode='navigate')=>{let result;events.fetch({request:{method:'GET',url,mode},respondWith:p=>result=p});return result}
 net='auth'
 await assert.rejects(lifecycle('install'),/verification/)
 assert.equal(db.size,0)
 net='available'
 await lifecycle('install')
 await lifecycle('activate')
 assert.deepEqual(deletions,['hanip.course.'+path+'.old'])
 assert.equal(await(await get(scope)).text(),'server page')
 net='offline'
 assert.equal(await(await get(scope)).text(),page)
 assert.equal(await(await get(scope+'index.html')).text(),page)
 for(const url of [origin+'/tonemi/',origin+'/',scope+'recent.json','https://www.youtube.com/',scope+'?token=123'])assert.equal(get(url),undefined)
 let ready
 await lifecycle('message',{data:'HANIP_CHECK',ports:[{postMessage:r=>{ready=r.ok}}]})
 assert.equal(ready,true)
}
console.log('137 bilingual examples and voices verified. Offline navigation and isolated project caches passed.')
