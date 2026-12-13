import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {channel,parseAtom,watch,youtubeId,classify} from "../lib/channel.ts"
const videos = JSON.parse(readFileSync("lib/lessons.json"))
const bonus = JSON.parse(readFileSync("lib/bonus.json"))
assert.equal(videos.length,40)
assert.equal(videos.flatMap(v=>v.phrases).length,125)
assert.equal(videos.flatMap(v=>v.phrases).filter(p=>p.at>0).length,53)
const all=[...videos,...bonus]
assert.equal(new Set(all.map(v=>v.id)).size,all.length)
for(const v of all){
 assert.equal(youtubeId(watch(v.id)),v.id)
 assert.equal(youtubeId('https://youtu.be/'+v.id+'?si=x'),v.id)
 assert.equal(youtubeId('https://youtube.com/shorts/'+v.id),v.id)
 assert.ok(v.phrases.length&&v.note&&v.title&&v.date&&v.source)
 assert.ok(v.phrases.every(p=>p.en&&p.ko&&Number.isSafeInteger(p.at)&&p.at>=0))
}
assert.equal(youtubeId('https://notyoutube.com/watch?v=hXHMOIP5hIg'),'')
const item='<entry><yt:videoId>hXHMOIP5hIg</yt:videoId><yt:channelId>'+channel+'</yt:channelId><title type="text">발표 &amp; 회의</title><published>2020-02-22T01:01:01Z</published><media:group><media:description>0:00 intro\n1:23 general overview</media:description></media:group></entry>'
const xml='<feed xmlns="http://www.w3.org/2005/Atom"><yt:channelId>'+channel.slice(2)+'</yt:channelId>'+item+item+'</feed>'
const parsed=parseAtom(xml)
assert.equal(parsed.length,1)
assert.equal(parsed[0].title,'발표 & 회의')
assert.equal(parsed[0].cat,0)
assert.equal(parsed[0].hints[0].at,83)
assert.equal(parsed[0].date,'2020-02-22')
assert.equal(parseAtom(xml.replaceAll(channel,'anotherChannel')).length,0)
assert.equal(parseAtom('invalid').length,0)
;['프리젠테이션 피칭','회의 진행 영어','비즈니스 이메일','전화 일정 조율','스몰토크','호텔 체크인'].forEach((s,i)=>assert.equal(classify(s),i))
console.log('Catalog, timestamps, URLs, channel filtering, unique IDs, feed parsing and 6 categories passed.')
