// Run explicitly, then commit docs/recent.json. Only public channel data is kept here.
import {feed,channel,parseAtom} from '../lib/channel.ts'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const destination='docs/recent.json'
const previous=existsSync(destination)?JSON.parse(readFileSync(destination,'utf8')).videos:[]
let videos=[]
for(const url of [feed,'https://www.youtube.com/feeds/videos.xml?playlist_id=UU'+channel.slice(2)]){
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{Accept:'application/atom+xml,application/xml,text/xml'}})
  if(response.ok)videos=parseAtom(await response.text())
  if(videos.length)break
 }catch{}
}
if(!videos.length)throw Error('채널에 연결할 수 없어 기존 목록을 유지했습니다.')
const found=new Map([...previous,...videos].map(({id,title,date,cat,hints})=>[id,{id,title,date,cat,hints}]))
const entries=[...found.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,300)
writeFileSync(destination,JSON.stringify({checked:new Date().toISOString(),videos:entries},null,2)+'\n')
console.log('Channel feed saved:',entries.length)
