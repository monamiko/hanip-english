"use client"
import {useState,useEffect,useRef,type ReactNode} from "react"
import {Bookmark,BookOpen,Check,ChevronLeft,ChevronRight,ChevronDown,CircleCheck,Headphones,House,LayoutGrid,ListVideo,LoaderCircle,Play,Plus,RefreshCw,Search,Sun,Volume2,X,RotateCcw,GraduationCap,Eye,EyeOff,FileUp,Link2,CirclePlay,ListChecks} from 'lucide-react'
import {cats,channelPage,watch,feed,parseAtom,added,youtubeId,type Lesson,type Phrase} from '../lib/channel'
import {readUpdates} from '../lib/updates'
import base from '../lib/lessons.json'
import extraLessons from '../lib/bonus.json'
import {MobileInfo,MobileStatus,useMobile} from './mobile'
import {PhraseGuide,type SpokenLine} from './PhraseGuide'
import {ReviewLinks, SentenceReview} from './SentenceReview'
import {mark,type Checks,type ReviewMode} from '../lib/review'
import {Drawing} from './drawings'
type Card=Phrase&{key:string,l:Lesson}
const voiced=new Map([...base,...extraLessons].flatMap(l=>l.phrases.map((p,i)=>[l.id+'-'+i,p.en] as const)))
const dbName='hanip.learning.v1'
const initial={checks:{} as Checks,saved:[] as string[],done:[] as string[],videos:[] as Lesson[],notes:{} as Record<string,Phrase[]>,last:'',start:0,history:[] as string[],viewed:[] as string[]}
type State=typeof initial
const nav=['학습 홈','전체 영상','내 표현장','복습 퀴즈']
const icons=[House,ListVideo,Bookmark,GraduationCap]
const seconds=(n:number)=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const mix=<T,>(list:T[])=>{let a=[...list];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function toggle(a:string[],id:string){return a.includes(id)?a.filter(i=>i!==id):[id,...a]}
function yt(id:string){return 'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg'}
function norm(s:string){return s.normalize('NFKC').toLowerCase().replace(/[\s.'’!?,·-]/g,'').replaceAll('프리젠','프레젠')}
function Tube(){return <svg width="22" height="17" viewBox="0 0 24 18" aria-hidden="true"><rect y="1" width="24" height="16" rx="5" fill="#f53431"/><path d="m10 5.3 6 3.7-6 3.7Z" fill="white"/></svg>}
function Modal({close,title,children}:{close:()=>void,title:string,children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current;el?.showModal();document.body.style.overflow='hidden';return()=>{el?.close();document.body.style.overflow=''}},[])
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="dialogin"><div className="line"><h2>{title}</h2><button className="icon" aria-label="닫기" onClick={close}><X/></button></div>{children}</div></dialog>
}
function Thumb({l}:{l:Lesson}){
 const [fail,setFail]=useState(false),[thumbOn,setThumbOn]=useState(false)
 useEffect(()=>{const toggle=()=>{setThumbOn(/^https?:$/.test(location.protocol)&&navigator.onLine!==false);setFail(false)};toggle();window.addEventListener('online',toggle);window.addEventListener('offline',toggle);return()=>{window.removeEventListener('online',toggle);window.removeEventListener('offline',toggle)}},[])
 return <div className={'thumb c'+l.cat}><Drawing i={l.cat}/>{!fail&&thumbOn&&<img src={yt(l.id)} alt="" loading="lazy" onLoad={e=>{if(e.currentTarget.naturalWidth<=120)setFail(true)}} onError={()=>setFail(true)}/>}<span><Play size={14} fill="white"/></span></div>
}
function Empty({title,desc,click,button}:{title:string,desc:string,click:()=>void,button:string}){return <section className="empty"><img src="/favicon.svg" width="72" height="72" alt=""/><h2>{title}</h2><p>{desc}</p><button className="primary" onClick={click}>{button}</button></section>}
function options(selected:number,onChange:(n:number)=>void,all=true,saved=false){
 return <div className="select"><select aria-label="상황 선택" value={selected} onChange={e=>onChange(Number(e.target.value))}>{all&&<option value={-1}>전체 상황</option>}{saved&&<option value={-2}>내 표현장</option>}{cats.map((c,i)=><option value={i} key={i}>{c}</option>)}</select><ChevronDown size={16}/></div>
}
export default function Home(){
 const mobile=useMobile()
 const noVideo=!mobile.online||mobile.local
 const playerAudio=useRef<HTMLAudioElement|null>(null),speedRef=useRef(0),pushed=useRef(false)

 const [review,setReview]=useState<{cat:number,mode:ReviewMode}|null>(null)
 const beforeReview=useRef(0)
 const [state,setState]=useState<State>(initial),[ready,setReady]=useState(false),[mem,setMem]=useState(false)
 const [page,setPage]=useState(0),[cat,setCat]=useState(-1),[q,setQ]=useState(''),[order,setOrder]=useState('course')
 const [idx,setIdx]=useState(0),[open,setOpen]=useState(''),[focus,setFocus]=useState(''),[player,setPlayer]=useState(-1),[hide,setHide]=useState(false),[shown,setShown]=useState<string[]>([])
 const [modal,setModal]=useState(''),[notice,setNotice]=useState(''),[saying,setSaying]=useState(''),[status,setStatus]=useState(''),[sync,setSync]=useState(false)
 const [newIds,setNewIds]=useState<string[]>([]),[url,setUrl]=useState(''),[name,setName]=useState(''),[customCat,setCustomCat]=useState(-1),[err,setErr]=useState(''),[busy,setBusy]=useState(false)
 const [en,setEn]=useState(''),[ko,setKo]=useState(''),[at,setAt]=useState(0),[quizKey,setQuizKey]=useState(0)
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),scroll=useRef(0),input=useRef<HTMLInputElement>(null),speaker=useRef<SpeechSynthesisUtterance|null>(null)
 const allBase=[...base,...extraLessons.map(l=>({...l,cat:state.videos.find(v=>v.id===l.id)?.cat??l.cat}))]
 const lessons:Lesson[]=[...allBase,...state.videos.filter(v=>!allBase.some(l=>l.id===v.id))].map(l=>({...l,phrases:[...l.phrases,...(state.notes[l.id]||[])]}))

 const lesson=lessons.find(l=>l.id===open)
 const cards:Card[]=lessons.flatMap(l=>l.phrases.map((p,i)=>({...p,key:l.id+'-'+i,l})))
 const favorites=state.saved.map(id=>cards.find(c=>c.key===id)).filter((c):c is Card=>!!c)
 const isDone=(l:Lesson)=>l.phrases.length?l.phrases.every((_,i)=>state.done.includes(l.id+'-'+i)):state.viewed.includes(l.id)
 const forCat=(i:number)=>lessons.filter(l=>l.cat===i)
 const newer=[...lessons].sort((a,b)=>(b.date||'9999').localeCompare(a.date||'9999'))
 const day=Math.floor((Date.now()+32400000)/86400000)
 const starters=['QM9WQQ3sGrM','dZ8go0jaQs8','ubjOt4gIhTs','uKoTQ_r5KvM','HDzv3a-LGpc','g9cszjtlX84','I9J8-JrnwAo','hXHMOIP5hIg','W1LUfp9YVR4','kumnU0bF8F0']
 const heroCards=starters.map(id=>cards.find(c=>c.l.id===id)!)
 const daily=state.start?Math.max(day-state.start,0):0
 const hero=heroCards[(idx+daily)%heroCards.length]
 const filtered=(order==='new'?newer:lessons).filter(l=>(cat===-1||l.cat===cat)&&norm([l.title,l.source,l.note,cats[l.cat],l.cat===0?'발표 피칭 발표영어':'',...l.phrases.flatMap(p=>[p.en,p.ko]),...l.hints?.map(h=>h.text)||[]].join(' ')).includes(norm(q)))
 useEffect(()=>{
  try{const s=JSON.parse(localStorage.getItem(dbName)||'{}');setState({...initial,...s,start:s.start||day})}catch{setMem(true)}
  setReady(true)
  return ()=>{playerAudio.current?.pause();playerAudio.current=null;speaker.current=null;window.speechSynthesis?.cancel();clearTimeout(timer.current)}
 },[])
 useEffect(()=>{if(ready)try{localStorage.setItem(dbName,JSON.stringify(state))}catch{setMem(true)}},[state,ready])
 function update(p:Partial<State>){setState(s=>({...s,...p}))}
 function toast(msg:string){setNotice(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>setNotice(''),2800)}
 function cancel(){
  speaker.current=null
  window.speechSynthesis?.cancel()
  const a=playerAudio.current
  playerAudio.current=null
  if(a){a.pause();a.removeAttribute('src');a.load()}
  setSaying('')
 }
 function synth(c:SpokenLine,speed:number){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
   setSaying('')
   return toast(voiced.get(c.key)===c.en?'음성 파일을 재생하지 못했어요. 저장한 학습 파일을 Chrome으로 열어 주세요.':'예문을 들으려면 영어 음성을 지원하는 브라우저에서 열어 주세요.')
  }
  const u=new SpeechSynthesisUtterance(c.en);u.lang='en-US';u.rate=speed
  const voice=window.speechSynthesis.getVoices().find(v=>v.lang.replace('_','-')==='en-US'&&v.localService)
  if(voice)u.voice=voice
  u.onend=()=>{if(speaker.current===u)setSaying('')}
  u.onerror=()=>{if(speaker.current===u){setSaying('');toast('휴대폰에 영어 음성이 설치되어 있는지 확인해 주세요.')}}
  setSaying(c.key);speaker.current=u;window.speechSynthesis.speak(u)
 }
 function speak(c:SpokenLine,speed=1){
  const already=saying===c.key&&speedRef.current===speed
  cancel();if(already)return
  speedRef.current=speed
  if(voiced.get(c.key)!==c.en){synth(c,speed);return}
  const embedded=mobile.audioURL(c.key)
  if(!embedded){synth(c,speed);return}
  const url=embedded
  const a=new Audio()
  const fail=()=>{
   if(playerAudio.current!==a)return
   playerAudio.current=null
   synth(c,speed)
  }
  a.onended=()=>{if(playerAudio.current===a){playerAudio.current=null;setSaying('')}}
  a.onerror=fail
  playerAudio.current=a
  setSaying(c.key)
  a.src=url
  a.defaultPlaybackRate=speed;a.playbackRate=speed;a.preservesPitch=true
  a.play().catch(fail)
 }
 function openReview(category:number,mode:ReviewMode){
  cancel();setPlayer(-1);setModal('')
  beforeReview.current=window.scrollY
  setReview({cat:category,mode})
  try{window.history.pushState({review:true},'')}catch{}
  window.scrollTo(0,0)
 }
 function exitReview(){
  cancel();setReview(null)
  requestAnimationFrame(()=>window.scrollTo(0,beforeReview.current))
 }
 function reviewLinks(category:number){
  const count=cards.reduce((n,c)=>n+(category===-1||category===c.l.cat?1+(c.guide?.examples.length??0):0),0)
  return <ReviewLinks cat={category} count={count} open={openReview}/>
 }
 function go(p:number,i=-1,sort='course'){
  if(review){
   try{window.history.replaceState({},'')}catch{}
   setReview(null)
  }
  if(open&&pushed.current){try{window.history.replaceState({},'')}catch{}pushed.current=false}
  cancel();setPage(p);setCat(i);setQ('');setOrder(sort);setOpen('');setModal('');setPlayer(-1);setQuizKey(k=>k+1);window.scrollTo(0,0)
 }
 function study(l:Lesson,key=''){
  cancel();if(!open)scroll.current=window.scrollY
  setOpen(l.id);setHide(false);setShown([]);setFocus(key);setPlayer(-1);setModal('')
  setState(s=>({...s,history:[l.id,...s.history.filter(x=>x!==l.id)].slice(0,15)}));window.scrollTo(0,0)
  if(!open)try{window.history.pushState({lesson:true},'');pushed.current=true}catch{pushed.current=false}
 }
 function exitLesson(){
  pushed.current=false
  cancel();setOpen('');setPlayer(-1);setModal('')
  requestAnimationFrame(()=>window.scrollTo(0,scroll.current))
 }
 useEffect(()=>{const pop=()=>{if(review)exitReview();else if(open)exitLesson()};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop)},[open,review])
 function play(at=0){if(noVideo){toast('원본 영상은 온라인 앱에서 재생할 수 있어요.');return}cancel();setPlayer(at);window.scrollTo({top:0,behavior:'smooth'})}
 function save(c:Card){
  update({saved:toggle(state.saved,c.key)})
  toast(state.saved.includes(c.key)?'표현장에서 삭제했어요.':'내 표현장에 저장했어요.')
 }
 function tools(c:Card){
  const saved=state.saved.includes(c.key)
  return <><button title="발음 듣기" aria-label={saying===c.key?'발음 멈추기':'발음 듣기'} className={'round '+(saying===c.key?'speaking':'')} onClick={()=>speak(c)}><Volume2/></button>
   <button className={'round '+(saved?'marked':'')} aria-pressed={saved} title={saved?'저장 취소':'내 표현장에 저장'} aria-label={saved?'저장 취소':'내 표현장에 저장'} onClick={()=>save(c)}><Bookmark fill={saved?'currentColor':'none'}/></button></>
 }
 function videoCard(l:Lesson){
  return <button key={l.id} className="videoCard" onClick={()=>study(l)}><Thumb l={l}/><div className="videoText">
   <div className="meta"><span className={'badge c'+l.cat}>{cats[l.cat]}</span>{isDone(l)?<span className="complete"><CircleCheck size={15}/> 학습 완료</span>:state.history.includes(l.id)?<span>학습 중</span>:l.extra?<span>추가 영상</span>:null}</div><h3>{l.title}</h3>
   <div className="sub">{l.date&&<>{l.date.replaceAll('-','.')}<i/></>}{l.phrases.length?'표현 '+l.phrases.length+'개':'표현 직접 추가'}</div>
  </div></button>
 }
 function explanation(c:Card) {
  return <PhraseGuide key={c.key} card={c} speak={speak} saying={saying} stop={cancel} showVideo={mobile.online}/>
 }
 function showCards(list:Card[],studying:boolean){
  return <div className="expressions">{list.map(c=>{
   const done=state.done.includes(c.key),hidden=studying&&hide&&!shown.includes(c.key)
   return <article key={c.key} className={'phrase '+(studying&&focus===c.key?'focus':'')}>
   {!studying&&<button className="trail" onClick={()=>study(c.l,c.key)}><BookOpen size={16}/>{c.l.title}</button>}
   <div className="pair"><div>
   {hidden?<button className="reveal" onClick={()=>setShown([...shown,c.key])}><Eye size={17}/> 영어 확인하기</button>:<h3 lang="en">{c.en}</h3>}<p>{c.ko}</p></div>
   <div className="actions">{tools(c)}</div></div>
   <div className="cardFoot">
   {studying&&c.at>0&&!noVideo&&<button className="textlink cue" onClick={()=>play(c.at)}><CirclePlay size={16}/>구간 {seconds(c.at)}</button>}<button className="textlink" onClick={()=>speak(c,.76)}><Headphones size={16}/>{saying===c.key&&speedRef.current===.76?'재생 중지':'느리게 듣기'}</button>
   <button className={'learned '+(done?'complete':'')} aria-pressed={done} onClick={()=>update({done:toggle(state.done,c.key)})}><CircleCheck size={18} fill={done?'#20815e':'none'} color={done?'white':'currentColor'}/>{done?'익혔어요':'학습 완료'}</button>
   </div>
   {!hidden&&explanation(c)}
   </article>
  })}</div>
 }
 function addVideos(list:Lesson[],method:'live'|'file'='live',checked=''){
  const extra=list.filter(l=>!lessons.some(old=>old.id===l.id))
  setNewIds(extra.map(l=>l.id));setStatus((checked?new Date(checked).toLocaleDateString('ko-KR')+'에 저장한 채널 목록 기준입니다. ':'')+(extra.length?'새 영상 '+extra.length+'개를 추가했어요.':'이번 목록의 영상이 모두 등록되어 있어요.'))
  update({videos:[...extra,...state.videos],last:method==='live'?new Date().toISOString():state.last})
 }
 async function refresh(){
  if(noVideo){setModal('phone');return}
  setModal('sync');setSync(true);setStatus('');setNewIds([]);setErr('');setUrl('');setName('');setCustomCat(-1)
  try{
   const {videos,checked}=await readUpdates()
   addVideos(videos,'live',checked)
  }catch{setStatus('채널 목록을 가져오지 못했어요. 아래에 영상 링크를 넣거나 채널 피드 파일을 선택해 주세요.')}finally{setSync(false)}
 }
 async function manual(){
  const id=youtubeId(url);setErr('')
  if(!id)return setErr('유튜브 동영상 또는 Shorts 공유 링크를 입력해 주세요.')
  const existing=lessons.find(l=>l.id===id)
  if(existing){study(existing);return toast('이미 등록된 영상을 열었어요.')}
  setBusy(true)
  try{
   const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(watch(id)),{credentials:'omit',signal:AbortSignal.timeout(6000)})
   if(r.ok){
    const v=await r.json() as {title:string,author_url?:string,author_name?:string}
    if(!v.author_url?.endsWith('/@kuseul_ssam')&&v.author_name!=='구슬쌤')return setErr('구슬쌤 채널 동영상만 추가할 수 있어요.')
    if(v.title){saveLink(id,v.title);return}
   }
  }catch{}finally{setBusy(false)}
  setErr('채널과 제목을 자동 확인할 수 없어요. 구슬쌤 영상인지 확인하고 제목을 입력해 주세요.')
 }
 function saveLink(id:string,t:string){
  const v=added(id,t);if(customCat>=0)v.cat=customCat
  update({videos:[v,...state.videos]});setModal('');setErr('');go(1,v.cat,'new');toast('영상을 추가했어요.')
 }
 function addPhrase(){
  if(!lesson||!en.trim()||!ko.trim())return
  if(lesson.phrases.some(p=>norm(p.en)===norm(en)))return setErr('이미 등록된 표현입니다.')
  const id=lesson.id,k=id+'-'+lesson.phrases.length
  update({notes:{...state.notes,[id]:[...state.notes[id]||[],{en:en.trim(),ko:ko.trim(),at}]},saved:[k,...state.saved]})
  setFocus(k);setModal('');toast('표현을 추가하고 내 표현장에도 저장했어요.')
 }
 function editor(text='',pos=0){setEn(text);setKo('');setAt(pos);setErr('');setModal('edit')}
 function searchBox(){return <label className="searchBox"><Search size={19}/><input ref={input} placeholder="영상, 영어 표현, 한국어 뜻 검색" aria-label="검색어" value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button aria-label="검색어 지우기" onClick={()=>setQ('')}><X size={17}/></button>}</label>}
 const ordered=cards.filter(c=>c.l.id===open).sort((a,b)=>Number(b.key===focus)-Number(a.key===focus))
 const series=lesson?forCat(lesson.cat):[]
 const pos=series.findIndex(l=>l.id===open)
 const other=[...series.slice(pos+1),...series.slice(0,pos)].sort((a,b)=>Number(isDone(a))-Number(isDone(b)))[0]
 const favFiltered=favorites.filter(c=>(cat<0||c.l.cat===cat)&&norm(c.en+c.ko+c.l.title).includes(norm(q)))
 const sourceUrl=lesson?watch(lesson.id,Math.max(player,0)):''
 const inCourse=state.history.map(id=>lessons.find(l=>l.id===id)).filter((l):l is Lesson=>!!l&&!isDone(l))
 const newForm=err.startsWith('채널과 제목')
 return <>
 <header><div className="wrap top">
  <button className="brand" onClick={()=>go(0)}><img src="/favicon.svg" alt=""/>한입영어</button>
  <nav>{nav.map((n,i)=>{const Icon=icons[i];return <button key={n} aria-current={page===i?'page':undefined} onClick={()=>go(i)}><Icon size={21}/>{n}</button>})}</nav>
  <div className="right"><button className="icon lookup" aria-label="영상 및 표현 검색" onClick={()=>{go(1);requestAnimationFrame(()=>input.current?.focus())}}><Search size={23}/></button>{noVideo?<button className="update" onClick={()=>setModal('phone')}><BookOpen size={17}/>{mobile.local?'학습 파일':'오프라인'}</button>:<button className="update" disabled={sync} onClick={refresh}><RefreshCw size={17} className={sync?'spin':''}/>{sync?'확인 중':'새 영상 업데이트'}</button>}</div>
 </div></header>
 <main className="wrap">
 {mem&&<p role="alert">브라우저 저장 공간을 사용할 수 없어 이번에 바꾼 내용은 새로고침하면 사라질 수 있어요.</p>}
 {review?<SentenceReview cards={cards} initialCat={review.cat} initialMode={review.mode}
   checks={state.checks} grade={(key,mode,result)=>setState(prev=>({...prev,checks:mark(prev.checks,key,mode,result)}))}
   speak={speak} saying={saying} stop={cancel}
   back={()=>window.history.state?.review?window.history.back():exitReview()}/>
 :lesson?<div className="inner">
  <button className="back" onClick={()=>pushed.current?window.history.back():exitLesson()}><ChevronLeft size={20}/>{nav[page]}</button>
  <div className="lessonTitle"><span className={'badge c'+lesson.cat}>{cats[lesson.cat]}</span><h1>{lesson.title}</h1></div>
  <div className="studyGrid"><aside>
   {noVideo?<div className="offlineVideo"><BookOpen size={21}/><div><b>문장으로 학습하기</b><p>{mobile.local?'이 파일에는 문장과 음성이 들어 있어요.':'동영상은 인터넷에 연결한 뒤 볼 수 있어요.'}</p>{mobile.online&&<a href={sourceUrl} rel="noopener" target="_blank"><Tube/>YouTube에서 보기</a>}</div></div>:<div className="videoPanel">{player>=0?<iframe key={player} src={'https://www.youtube-nocookie.com/embed/'+lesson.id+'?autoplay=1&playsinline=1&start='+player} allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" title={lesson.title}/>:<button className="watch" aria-label="영상 재생" onClick={()=>play()}><Thumb l={lesson}/></button>}
    <div className="vdesc"><a className="sourceLink" href={sourceUrl} target="_blank" rel="noopener"><Tube/>YouTube에서 보기 {player>0?seconds(player):''}</a>
    <p>{lesson.source}</p><span>구슬쌤 · @kuseul_ssam {lesson.date&&' · '+lesson.date}</span></div>
   </div>}
   <div className="guide"><h3><BookOpen size={19}/> 학습 포인트</h3><p>{lesson.note}</p></div>
   {lesson.extra&&!extraLessons.some(v=>v.id===open)&&<div className="group"><span>영상 분류</span>{options(lesson.cat,i=>update({videos:state.videos.map(l=>l.id===open?{...l,cat:i}:l)}),false)}</div>}
   {lesson.hints?.length?<div className="chapters"><h3>영상 설명의 주요 구간</h3>{lesson.hints.map((h,i)=><div className="line" key={i}><button className="textlink" onClick={()=>play(h.at)}>{seconds(h.at)} {h.text}</button><button className="icon" aria-label="이 구간 표현 추가" onClick={()=>editor(h.text,h.at)}><Plus size={17}/></button></div>)}</div>:null}
  </aside>
  <div className="studyArea"><div className="line"><h2>연습 표현 <em>{ordered.filter(c=>state.done.includes(c.key)).length}/{ordered.length}</em></h2>
  {!!ordered.length&&<button className="textlink" onClick={()=>{cancel();setHide(!hide);setShown([])}}>{hide?<Eye size={18}/>:<EyeOff size={18}/>}{hide?'영어 보기':'영어 가리기'}</button>}</div>
  <p className="info">{lesson.extra&&!extraLessons.some(l=>l.id===open)?'직접 추가한 표현은 내 표현장과 복습 퀴즈에도 반영됩니다.':'영상 주제를 바탕으로 한입영어에서 만든 해설과 예문입니다.'}</p>
  {showCards(ordered,true)}
  <button className="addBar" onClick={()=>editor()}><Plus size={19}/>표현 직접 추가</button>
  {!ordered.length&&<button className="bordered" onClick={()=>update({viewed:toggle(state.viewed,open)})}><Check size={18}/>{isDone(lesson)?'영상 학습 완료 취소':'영상 학습 완료'}</button>}
  {reviewLinks(lesson.cat)}
  {other&&<button className="nextLesson" onClick={()=>study(other)}><span>같은 상황의 다른 영상</span><b>{other.title}</b><CirclePlay/></button>}
  </div></div>
 </div>:page===0?<div className="home">
  <section className="hero" aria-label="오늘의 표현">
   <div className="heroCopy"><div className="heroTag"><Sun size={21} strokeWidth={2.5} fill="#ffbc24"/> 오늘의 표현 <i/>{cats[hero.l.cat]}</div>
   <div className="headline" aria-live="polite"><h1 lang="en" className={hero.en.length>32?'long':''}>{hero.en}</h1><p>{hero.ko}</p></div>
   <div className="actions"><button className="primary start" onClick={()=>study(hero.l,hero.key)}><Play size={17} fill="white" strokeWidth={1.7}/>학습하기</button>{tools(hero)}</div></div>
   <img className="friend" src="/friend.svg" alt=""/>
   <div className="counter"><button aria-label="이전 표현" onClick={()=>{cancel();setIdx((idx+starters.length-1)%starters.length)}}><ChevronLeft size={19}/></button><span>{idx+1} <b>/</b> {starters.length}</span><button aria-label="다음 표현" onClick={()=>{cancel();setIdx((idx+1)%starters.length)}}><ChevronRight size={19}/></button></div>
  </section>
  {explanation(hero)}
  <MobileStatus m={mobile} open={()=>setModal('phone')}/>
  <section className="block"><div className="line sectionHead"><h2>상황별 학습</h2><button className="more" onClick={()=>go(1)}><LayoutGrid size={17}/> 전체 영상 보기</button></div>
   <div className="situation">{cats.map((name,i)=>{
    const ls=forCat(i),cs=cards.filter(c=>c.l.cat===i),n=cs.filter(c=>state.done.includes(c.key)).length,pct=cs.length?Math.round(n/cs.length*100):0
    return <div key={name} className={'categoryGroup c'+i}>
     <button className={'category c'+i} onClick={()=>go(1,i)}>
     <h3>{name}</h3><p>영상 {ls.length}개<i/>표현 {cs.length}개</p><div className="progress"><div><span style={{width:pct+'%'}}/></div>{pct}%</div>
     <Drawing i={i}/>
     </button>
     <button className="reviewShortcut" aria-label={name+' 문장 점검'} onClick={()=>openReview(i,'read')}>
      <ListChecks size={17}/>문장 점검<ChevronRight size={15}/>
     </button>
    </div>
   })}</div>
  </section>
  {!!inCourse.length&&<section className="block"><div className="line sectionHead"><h2>이어서 학습하기</h2></div><div className="videos">{inCourse.slice(0,3).map(videoCard)}</div></section>}
  <section className="block"><div className="line sectionHead"><h2>최근 영상</h2><a className="more" href={channelPage} target="_blank" rel="noopener"><Tube/>구슬쌤 채널</a></div>
   <div className="videos">{newer.slice(0,3).map(videoCard)}</div>
  </section>
 </div>:page===1?<div className="inner">
  <div className="line title"><h1>{cat<0?'전체 영상':cats[cat]} <em>{filtered.length}</em></h1>{searchBox()}</div>
  <div className="filters"><div className="chips">{['전체',...cats].map((n,i)=><button key={n} className={cat===i-1?'selected':''} onClick={()=>setCat(i-1)}>{n}</button>)}</div>
  <div className="select"><select aria-label="정렬 기준" value={order} onChange={e=>setOrder(e.target.value)}><option value="course">추천순</option><option value="new">최신순</option></select><ChevronDown size={16}/></div></div>
  {reviewLinks(cat)}
  {filtered.length?<div className="videos">{filtered.map(videoCard)}</div>:<Empty title="검색 결과가 없어요" desc="다른 표현으로 검색하거나 상황을 바꿔 보세요." button="모든 영상 보기" click={()=>go(1)}/>}
 </div>:page===2?<div className="inner">
  <div className="line title"><h1>내 표현장 <em>{favorites.length}</em></h1>{favorites.length>0&&searchBox()}</div>
  {!favorites.length?<Empty title="기억하고 싶은 표현을 모아 보세요" desc="학습 중에 북마크를 누르면 여기에 저장됩니다." click={()=>go(1)} button="영상에서 표현 찾기"/>:<><div className="line filters">{options(cat,setCat)}<button className="primary" onClick={()=>go(3,-2)}><GraduationCap size={19}/>저장한 표현 퀴즈</button></div>
  {favFiltered.length?showCards(favFiltered,false):<Empty title="표현을 찾지 못했어요" desc="검색어 또는 상황을 바꿔 보세요." button="전체 저장 표현 보기" click={()=>go(2)}/>}</>}
 </div>:<Quiz reviewLinks={reviewLinks} explanation={explanation} key={quizKey} cards={cards} favorites={favorites} start={cat} go={go} speak={speak} save={save} stop={cancel} saved={state.saved}/>}
 </main>
 <footer className="wrap"><button className="more" onClick={()=>setModal('phone')}><BookOpen size={16}/>오프라인 학습</button><a href={channelPage} target="_blank" rel="noopener"><Tube/> 구슬쌤 @kuseul_ssam</a><p>개인 학습용 비공식 앱 · 학습 기록은 이 브라우저에 저장됩니다.</p></footer>
 {modal==='phone'&&<Modal title="휴대폰에서 학습하기" close={()=>setModal('')}><MobileInfo m={mobile}/></Modal>}
 {modal==='sync'&&<Modal title="새 영상 업데이트" close={()=>setModal('')}>
  <div className="channel"><a href={channelPage} target="_blank" rel="noopener"><Tube/>구슬쌤 @kuseul_ssam</a>{state.last&&<small>마지막 확인 {new Date(state.last).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'})}</small>}</div>
  {sync?<div className="load"><LoaderCircle className="spin"/>채널의 최근 영상을 확인하고 있어요.</div>:<>
  <div className="result" role="status">{status}{!newIds.length&&<button onClick={refresh} className="textlink"><RefreshCw size={16}/> 다시 확인</button>}</div>
  {newIds.length>0&&<div className="newList">{newIds.map(id=>{const v=lessons.find(l=>l.id===id);return v?<button key={id} onClick={()=>study(v)}><span className={'badge c'+v.cat}>{cats[v.cat]}</span>{v.title}</button>:null})}</div>}
  <p className="info">최근 공개 영상 중 중복을 제외하고 제목과 설명으로 분류합니다. 새 영상의 연습 문장은 직접 추가할 수 있어요.</p>
  <form onSubmit={e=>{e.preventDefault();if(newForm&&name.trim()&&youtubeId(url))saveLink(youtubeId(url),name.trim());else manual()}}>
   <label><Link2 size={18}/> 영상 링크로 추가</label><input required type="url" value={url} onChange={e=>{setUrl(e.target.value);setErr('');setName('')}} placeholder="https://youtu.be/…" aria-label="구슬쌤 영상 링크"/>
   {err&&<p className="error">{err}</p>}
   {newForm&&<input required aria-label="영상 제목" placeholder="영상 제목" value={name} maxLength={180} onChange={e=>setName(e.target.value)}/>}
   <div className="line"><div className="select"><select aria-label="추가 영상 분류" value={customCat} onChange={e=>setCustomCat(Number(e.target.value))}><option value={-1}>자동 분류</option>{cats.map((c,i)=><option value={i} key={i}>{c}</option>)}</select><ChevronDown size={17}/></div><button className="primary" disabled={busy||!url.trim()||(newForm&&!name.trim())}>{busy?<LoaderCircle size={18} className="spin"/>:<Plus size={18}/>}영상 추가</button></div>
  </form>
  <details><summary>채널 피드 파일로 추가</summary><p className="info"><a href={feed} target="_blank" rel="noopener">구슬쌤 공개 피드</a>를 XML 파일로 저장한 뒤 선택해 주세요.</p>
   <label className="bordered"><FileUp size={17}/>XML 파일 선택<input hidden type="file" accept=".xml,.atom,text/xml,application/xml,application/atom+xml" onChange={async e=>{
    const f=e.target.files?.[0];if(!f)return
    try{const list=f.size<2000000?parseAtom(await f.text()):[];if(!list.length)throw Error()
    addVideos(list,'file');setErr('')}catch{setStatus('구슬쌤 채널의 XML 파일인지 확인해 주세요.')}e.target.value=''
   }}/></label></details>
  </>}
 </Modal>}
 {modal==='edit'&&<Modal title="표현 직접 추가" close={()=>setModal('')}><form onSubmit={e=>{e.preventDefault();addPhrase()}}>
  <label htmlFor="english">영어 표현</label><input id="english" value={en} required onChange={e=>setEn(e.target.value)} maxLength={240} placeholder="기억하고 싶은 영어 문장"/>
  <label htmlFor="meaning">한국어 뜻</label><input id="meaning" required value={ko} onChange={e=>setKo(e.target.value)} maxLength={240} placeholder="한국어로 뜻을 적어 주세요."/>
  {err&&<p className="error">{err}</p>}<button className="primary" disabled={!ko.trim()||!en.trim()}><Bookmark size={18}/>표현장에 저장</button></form></Modal>}
 {notice&&<div className="toast" role="status">{notice}</div>}
 </>
}
type Exam={card:Card,choices:string[]}
function Quiz({cards,favorites,start,go,speak,save,stop,saved,explanation,reviewLinks}:{reviewLinks:(category:number)=>ReactNode,explanation:(card:Card)=>ReactNode,cards:Card[],favorites:Card[],start:number,go:(p:number,i?:number)=>void,speak:(c:Card)=>void,save:(c:Card)=>void,stop:()=>void,saved:string[]}){
 const [group,setGroup]=useState(start),[mode,setMode]=useState(0),[list,setList]=useState<Exam[]>([]),[i,setI]=useState(0),[ans,setAns]=useState(''),[mistakes,setMistakes]=useState<Card[]>([])
 const pool=group===-2?favorites:group===-1?cards:cards.filter(c=>c.l.cat===group)
 const current=list[i]
 function begin(source:Card[]){
  stop();setList(mix(source).slice(0,5).map(card=>{
   const more=mix(cards.filter(x=>x.l.cat===card.l.cat&&x.key!==card.key&&x.en!==card.en&&x.ko!==card.ko)).slice(0,3)
   return {card,choices:mix([...more,card]).map(c=>mode?c.en:c.ko)}
  }));setMistakes([]);setI(0);setAns('')
 }
 const answer=current&&(mode?current.card.en:current.card.ko)
 return <div className="inner"><h1>복습 퀴즈</h1>
 {!list.length?<section className="quizIntro"><img src="/favicon.svg" alt="" width={80} height={80}/><h2>어떤 표현을 복습할까요?</h2>
 <p>상황과 문제 유형을 고르면 무작위로 최대 5문제가 나와요.</p>
 {options(group,setGroup,true,true)}
 <div className="switcher"><button className={!mode?'on':''} onClick={()=>setMode(0)}>한국어 뜻 맞히기</button><button className={mode?'on':''} onClick={()=>setMode(1)}>영어 표현 맞히기</button></div>
 <button className="primary" onClick={()=>pool.length?begin(pool):go(1)}>{pool.length?'퀴즈 시작 · '+Math.min(5,pool.length)+'문제':'표현 저장하러 가기'}</button>
 {group!==-2&&reviewLinks(group)}
 {group===-2&&!favorites.length&&<p>아직 내 표현장에 저장한 문장이 없어요.</p>}</section>:!current?<div className="quizIntro"><GraduationCap size={62}/><h2>{list.length}문제 중 {list.length-mistakes.length}문제를 맞혔어요!</h2>
 {mistakes.length>0&&<div className="misses">{mistakes.map(c=><div key={c.key}><b>{c.en}</b><p>{c.ko}</p></div>)}</div>}
 <div className="group">{!!mistakes.length&&<button className="primary" onClick={()=>begin(mistakes)}>틀린 문제 다시 풀기</button>}<button className="bordered" onClick={()=>setList([])}><RotateCcw size={17}/>새 퀴즈</button></div></div>:
 <section className="quiz"><div className="line"><span>{i+1} / {list.length} · {cats[current.card.l.cat]}</span><button className="textlink" onClick={()=>{stop();setList([])}}>퀴즈 나가기</button></div>
 <progress value={i+1} max={list.length}/><p>{mode?'다음 뜻에 맞는 영어 표현을 고르세요.':'다음 표현의 뜻을 고르세요.'}</p>
 <div className="group"><h2>{mode?current.card.ko:current.card.en}</h2>{(!mode||ans)&&<button className="icon" aria-label="발음 듣기" onClick={()=>speak(current.card)}><Volume2/></button>}</div>
 <div className="choices">{current.choices.map((a,j)=><button key={j} disabled={!!ans} className={ans?(answer===a?'correct':ans===a?'wrong':''):''} onClick={()=>{setAns(a);if(a!==answer)setMistakes([...mistakes,current.card])}}><span>{j+1}</span>{a}</button>)}</div>
 {ans&&<><div role="status" className="line"><strong>{ans===answer?'정답이에요!':'정답을 확인해 보세요.'}</strong><button className="textlink" onClick={()=>save(current.card)}><Bookmark size={18} fill={saved.includes(current.card.key)?'currentColor':'none'}/>{saved.includes(current.card.key)?'저장됨':'저장'}</button></div><p>{answer}</p>{explanation(current.card)}<button className="primary" onClick={()=>{stop();setAns('');setI(i+1)}}>{i===list.length-1?'결과 보기':'다음 문제'}</button></>}
 </section>}</div>
}
