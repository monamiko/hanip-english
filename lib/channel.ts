export const channel='UC7k5xDVLrRNQMrdlNHx8IQQ'
export const channelPage='https://www.youtube.com/@kuseul_ssam/videos'
export const feed='https://www.youtube.com/feeds/videos.xml?channel_id='+channel
export const cats=['프레젠테이션','회의·협상','비즈니스 이메일','전화·일정','스몰토크','여행·일상']
export type Guide={
 cue:string
 why:string
 examples:{en:string,ko:string,cue?:string}[]
 source?:{label:string,url:string}
}
export type Phrase={en:string,ko:string,at:number,guide?:Guide}
export type Lesson={id:string,cat:number,title:string,source:string,note:string,date:string,phrases:Phrase[],extra?:boolean,hints?:{text:string,at:number}[]}
export const watch=(id:string,at=0)=>'https://www.youtube.com/watch?v='+id+(at?'&t='+at+'s':'')
export function youtubeId(s:string){
 try{
  const u=new URL(s.trim()),h=u.hostname.toLowerCase().replace(/^(www|m|music)\./,'')
  if(!['http:','https:'].includes(u.protocol))return ''
  const id=h==='youtu.be'?u.pathname.slice(1).split('/')[0]:h==='youtube.com'?(u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]):''
  return id&&/^[a-zA-Z0-9_-]{11}$/.test(id)?id:''
 }catch{return ''}
}
export function classify(t:string,d=''){
 const keywords=[
 /프레젠테이션|프리젠테이션|발표|피칭|발표자|슬라이드|세미나|presentation|walk .{1,10} through|high.level|takeaway|keynote|pitch|slides?|recap|elaborate/gi,
 /회의|미팅|협상|거래처|동료|회사|상사|보고서|비즈니스|비지니스|업무|직장|제안|meeting|boss|colleague|business|negotiat|workplace|derail|proposal|at work/gi,
 /이메일|메일|회신|첨부|답장|견적|e-?mail|attachment|follow.up|inbox|quote\b|reply/gi,
 /전화|통화|약속|일정|시간 잡|스케줄|예약 변경|phone|call\b|schedule|availability|appointment|have a window|reschedul/gi,
 /스몰|잡담|말문|인사|날씨|리액션|첫인상|small.talk|conversation|weather|greeting|networking/gi,
 /여행|숙소|택시|식당|레스토랑|주문|호텔|항공|비행|공항|쇼핑|카페|여권|여행지|관광|출장|restaurant|travel|hotel|flight|airport|shopping|order\b/gi]
 const scores=keywords.map(re=>[...new Set(t.toLowerCase().match(re))].length*6+Math.min(4,new Set(d.slice(0,1200).toLowerCase().match(re)).size))
 const order=[0,2,3,4,5,1]
 return Math.max(...scores)?order.sort((a,b)=>scores[b]-scores[a])[0]:5
}
function decode(s:string){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(amp|quot|apos|lt|gt|#x[\da-fA-F]+|#\d+);/g,(m,k:string)=>{
 const e:Record<string,string>={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'}
 if(k in e)return e[k]
 const n=k[1]==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n<=1114111?String.fromCodePoint(n):m
}).trim()}
function tag(xml:string,key:string){return decode(xml.match(new RegExp('<'+key+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+key+'>','i'))?.[1]||'')}
export function added(id:string,title:string,date='',desc=''):Lesson{
 const hints:{text:string,at:number}[]=[]
 for(const line of desc.slice(0,5000).split('\n')){
  const m=line.match(/^\s*(\d{1,2}):([0-5]\d)\s+(.{2,100})$/);if(!m||!/[a-z가-힣]/i.test(m[3])||/^(?:intro|outro|인트로|광고|오프닝)/i.test(m[3]))continue
  hints.push({text:m[3],at:Number(m[1])*60+Number(m[2])})
  if(hints.length===15)break
 }
 return {id,title:title.slice(0,210),date,cat:classify(title,desc),source:title.slice(0,210),note:'영상에서 기억하고 싶은 문장을 골라 직접 표현을 추가해 보세요.',phrases:[],hints,extra:true}
}
export function parseAtom(xml:string){
 const out:Lesson[]=[],seen=new Set<string>()
 if(xml.length>2000000||!/<feed[\s>]/.test(xml))return out
 const header=xml.split(/<entry[\s>]/)[0]
 const valid=(s:string)=>s===channel||s===channel.slice(2)
 if(tag(header,'yt:channelId')&&!valid(tag(header,'yt:channelId')))return out
 for(const e of xml.split(/<entry(?:\s[^>]*)?>/).slice(1,101)){
  const id=tag(e,'yt:videoId'),title=tag(e,'title'),published=tag(e,'published')
  if(!valid(tag(e,'yt:channelId')||tag(header,'yt:channelId'))||!title||!/^[\w-]{11}$/.test(id)||seen.has(id))continue
  seen.add(id)
  out.push(added(id,title,/^\d{4}-\d\d-\d\d/.test(published)?published.slice(0,10):'',tag(e,'media:description')))
 }
 return out
}
