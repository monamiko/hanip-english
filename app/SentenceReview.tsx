import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowUp,Check,ChevronDown,ChevronLeft,ChevronRight,CircleCheck,Eye,EyeOff,Headphones,ListChecks,Mic,Play,RotateCcw,Shuffle,Square,Volume2} from 'lucide-react'
import {cats} from '../lib/channel'
import {reviewLines,selectLines,stats,type Checks,type Kind,type Result,type ReviewLine,type ReviewMode,type SourceCard} from '../lib/review'
import {useVoiceMemo} from './useVoiceMemo'
import type {SpokenLine} from './PhraseGuide'

type Actions={
 checks:Checks
 grade:(key:string,mode:ReviewMode,grade:Result|null)=>void
 speak:(line:SpokenLine,speed?:number)=>void
 saying:string
 stop:()=>void
}
type Props=Actions & {
 cards:SourceCard[]
 initialCat:number
 initialMode:ReviewMode
 back:()=>void
}
type Practice=Actions & {lines:ReviewLine[]}
const typeLabel={base:'기본 문장',example:'응용 예문',custom:'직접 추가'}
const statusLabel={all:'전체',new:'미확인',yes:'알아요',again:'아직 몰라요'}
type ReadFilter=keyof typeof statusLabel
const statusKeys=['all','new','yes','again'] as const
function shuffle(lines:ReviewLine[]){
 const order=[...lines]
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order
}

export function ReviewLinks({cat,count,open}:{cat:number,count:number,open:(cat:number,mode:ReviewMode)=>void}){
 if(!count)return null
 return <div className="checkLinks">
  <button onClick={()=>open(cat,'read')}><ListChecks size={19}/>전체 문장 점검 <b>{count}</b></button>
  <button onClick={()=>open(cat,'say')}><Mic size={18}/>영어로 말하기<ChevronRight size={16}/></button>
 </div>
}

export function SentenceReview({cards,initialCat,initialMode,back,...actions}:Props){
 const [cat,setCat]=useState(initialCat)
 const [kind,setKind]=useState<'all'|Kind>('all')
 const [mode,setMode]=useState(initialMode)
 const [source,setSource]=useState<ReadFilter>('all')
 const all=reviewLines(cards)
 const group=all.filter(c=>cat===-1||c.cat===cat)
 const lines=group.filter(c=>kind==='all'||kind===c.kind)
 const kinds=(['base','example','custom'] as const).filter(k=>group.some(c=>c.kind===k))
 const {stop}=actions
 function switchTo(next:ReviewMode){
  stop();setMode(next);if(next==='read')setSource('all')
  window.scrollTo(0,0)
 }
 return <div className="reviewPage inner">
  <div className="reviewHeading">
   <button className="back" onClick={back}><ChevronLeft size={20}/>이전 화면</button>
   <h1>문장 점검</h1>
  </div>
  <div className="reviewSelectors">
   <div className="select"><select aria-label="점검 카테고리" value={cat} onChange={e=>{
    stop();setCat(Number(e.target.value));setKind('all');setSource('all')
   }}>
    <option value={-1}>전체 상황</option>
    {cats.map((name,i)=><option value={i} key={name}>{name}</option>)}
   </select><ChevronDown size={16}/></div>
   <div className="select"><select aria-label="문장 종류" value={kind} onChange={e=>{
    stop();setKind(e.target.value as Kind|'all');setSource('all')
   }}>
    <option value="all">전체 문장 {group.length}</option>
    {kinds.map(k=><option key={k} value={k}>{typeLabel[k]} {group.filter(c=>c.kind===k).length}</option>)}
   </select><ChevronDown size={16}/></div>
  </div>
  <div className="reviewModes" role="group" aria-label="점검 방법">
   <button aria-pressed={mode==='read'} onClick={()=>mode!=='read'&&switchTo('read')}><ListChecks size={19}/>전체 문장 점검</button>
   <button aria-pressed={mode==='say'} onClick={()=>mode!=='say'&&switchTo('say')}><Mic size={18}/>영어로 말하기</button>
  </div>
  <div key={cat+':'+kind}>
   {mode==='read'
    ?<Checklist {...actions} lines={lines} filter={source} setFilter={setSource} practice={()=>switchTo('say')}/>
    :<Speaking {...actions} lines={lines} source={source} list={()=>switchTo('read')}/>}
  </div>
 </div>
}

function Checklist({lines,checks,grade,saying,speak,stop,practice,filter,setFilter}:Practice & {
 filter:ReadFilter,setFilter:(filter:ReadFilter)=>void,practice:()=>void
}){
 const [showAll,setShowAll]=useState(false)
 const [exceptions,setExceptions]=useState<Set<string>>(new Set())
 const summary=stats(lines,checks,'read')
 const filtered=selectLines(lines,checks,'read',filter)
 const percent=(n:number)=>100*n/Math.max(1,summary.all)+'%'
 return <>
  <div className="checkSummary">
   <div className="reviewBetween"><h2>뜻을 알고 있나요?</h2><span aria-live="polite">{summary.all-summary.new} / {summary.all} 확인</span></div>
   <div className="checkBar" aria-hidden="true"><i style={{width:percent(summary.yes)}}/><i style={{width:percent(summary.again)}}/></div>
   <div className="checkFilters" role="group" aria-label="문장 점검 결과">
    {statusKeys.map(key=><button key={key} aria-pressed={filter===key} onClick={()=>{stop();setFilter(key)}}>
     {statusLabel[key]} <b>{summary[key]}</b>
    </button>)}
   </div>
  </div>
  <p className="reviewHint">영어를 읽고 뜻을 떠올린 뒤 체크하세요. 같은 버튼을 다시 누르면 체크가 풀려요.</p>
  <div className="listTools">
   <button onClick={()=>{setShowAll(!showAll);setExceptions(new Set())}} aria-pressed={showAll}>
    {showAll?<EyeOff size={17}/>:<Eye size={17}/>}{showAll?'뜻 모두 가리기':'뜻 모두 보기'}
   </button>
   <button disabled={!filtered.length} onClick={practice}><Mic size={16}/>이 {filtered.length}문장 말하기</button>
  </div>
  <ol className="reviewList">
   {filtered.map((line,i)=>{
    const {key,en,ko}=line
    const visible=showAll!==exceptions.has(key)
    const value=checks[key]?.read
    function choose(result:Result){
     if(filter!=='all')stop()
     grade(key,'read',value===result?null:result)
    }
    return <li key={key} className="reviewItem">
     <div className="reviewText">
      <div className="lineMeta"><span>{String(i+1).padStart(2,'0')}</span>{typeLabel[line.kind]}
       {checks[key]?.say&&<small>{checks[key].say==='yes'?'말하기 성공':'말하기 복습'}</small>}
      </div>
      <strong lang="en">{en}</strong>
      <button className={'round checkListen'+(saying===key?' speaking':'')} aria-label={saying===key?'발음 멈추기':'발음 듣기'} onClick={()=>speak(line)}><Volume2 size={19}/></button>
      <button className="revealMeaning" aria-expanded={visible} onClick={()=>{
       const next=new Set(exceptions)
       if(next.has(key))next.delete(key);else next.add(key)
       setExceptions(next)
      }}>{visible?<><EyeOff size={15}/><span>{ko}</span></>:<><Eye size={15}/>뜻 보기</>}</button>
     </div>
     <div className="gradeButtons" role="group" aria-label={en+' 뜻 점검'}>
      <button className="again" aria-pressed={value==='again'} onClick={()=>choose('again')}><RotateCcw size={16}/>아직 몰라요</button>
      <button className="yes" aria-pressed={value==='yes'} onClick={()=>choose('yes')}><Check size={18}/>알아요</button>
     </div>
    </li>
   })}
  </ol>
  {!filtered.length&&<div className="noChecks">
   <CircleCheck size={30}/><p>{filter==='new'?'모든 문장을 확인했어요.':'이 조건에 맞는 문장이 없어요.'}</p>
   <button className="bordered" onClick={()=>setFilter('all')}>전체 문장 보기</button>
  </div>}
  {filtered.length>3&&<button className="toStart" onClick={()=>window.scrollTo(0,0)}><ArrowUp size={17}/>맨 위로</button>}
 </>
}

type RoundFilter='all'|'new'|'again'|'unknown'|'known'|'unread'
const roundFilters:Record<RoundFilter,string>={
 all:'전체 문장',new:'말하기 미확인',again:'말하기 다시 연습',unknown:'뜻을 모르는 문장',known:'뜻을 아는 문장',unread:'뜻 미확인'
}
function roundLines(lines:ReviewLine[],checks:Checks,filter:RoundFilter){
 if(filter==='known'||filter==='unread')return selectLines(lines,checks,'read',filter==='known'?'yes':'new')
 return selectLines(lines,checks,'say',filter)
}

function Speaking({lines,checks,grade,source,list,...audio}:Practice & {source:ReadFilter,list:()=>void}){
 // Freeze membership for the round so grading cannot remove the next prompt.
 type Round={filter:RoundFilter|'retry',rows:ReviewLine[]}
 function create(filter:RoundFilter):Round{
  return {filter,rows:roundLines(lines,checks,filter)}
 }
 const [round,setRound]=useState(()=>create(source==='again'?'unknown':source==='yes'?'known':source==='new'?'unread':'all'))
 const [index,setIndex]=useState(0)
 const [session,setSession]=useState(0)
 const [grades,setGrades]=useState<Record<string,Result>>({})
 const card=round.rows[index]
 const counts=stats(lines,checks,'say')
 const total=round.rows.length
 const head=useRef<HTMLDivElement>(null)
 function scrollBack(){
  if(head.current&&head.current.getBoundingClientRect().top<74)head.current.scrollIntoView({block:'start'})
 }
 function restart(next:Round){
  audio.stop();setSession(n=>n+1);setRound(next);setIndex(0);setGrades({});scrollBack()
 }
 function move(n:number){
  audio.stop();setIndex(n);scrollBack()
 }
 const successes=Object.values(grades).filter(x=>x==='yes').length
 const retry=Object.values(grades).filter(x=>x==='again').length
 return <div className="speaking" ref={head}>
  <div className="roundTools">
   <div className="select"><select aria-label="말하기 연습 범위" value={round.filter} onChange={e=>restart(create(e.target.value as RoundFilter))}>
    {round.filter==='retry'&&<option value="retry" disabled>이번 복습 {total}</option>}
    {(Object.keys(roundFilters) as RoundFilter[]).map(f=><option key={f} value={f}>
     {roundFilters[f]} {f===round.filter?total:roundLines(lines,checks,f).length}
    </option>)}
   </select><ChevronDown size={16}/></div>
   <button disabled={total<2} onClick={()=>restart({...round,rows:shuffle(round.rows)})}><Shuffle size={16}/>섞어 시작</button>
  </div>
  {card?<div className="roundCard">
   <div className="roundMeta"><b>{index+1} / {total}</b><span>{cats[card.cat]} · {typeLabel[card.kind]}</span></div>
   <progress value={index+1} max={total} aria-label="현재 문장"/>
   <Prompt key={session+':'+card.key} line={card} previous={checks[card.key]?.say} {...audio}
    assess={result=>{
     grade(card.key,'say',result)
     setGrades(prev=>({...prev,[card.key]:result}))
     move(index+1)
    }}/>
   <div className="roundNav">
    <button disabled={index===0} onClick={()=>move(index-1)}><ChevronLeft size={17}/>이전</button>
    <button onClick={()=>move(index+1)}>{index===total-1?'결과 보기':'건너뛰기'}<ChevronRight size={17}/></button>
   </div>
  </div>:<div className="roundCard roundResult" aria-live="polite">
   <CircleCheck size={38}/>
   <h2>{total?'이번 말하기 결과':'이 조건에 맞는 문장이 없어요.'}</h2>
   {total>0&&<p>말했어요 {successes} · 다시 연습 {retry} · 건너뜀 {total-successes-retry}</p>}
   {total>0&&<button className="primary" onClick={()=>{
    restart({filter:'retry',rows:round.rows.filter(r=>grades[r.key]!=='yes')})
   }} disabled={successes===total}>{successes===total?'모두 말했어요!':'다시 연습할 문장과 건너뛴 문장만 보기'}</button>}
   <button className="bordered" onClick={()=>restart(create('all'))}>전체 문장으로 시작</button>
   <button className="textlink" onClick={list}>점검 목록으로 돌아가기</button>
  </div>}
  <div className="spokenStats" aria-label="말하기 누적 기록">
   <b>말하기 기록</b><span>말했어요 {counts.yes}</span><span>다시 연습 {counts.again}</span><span>미확인 {counts.new}</span>
  </div>
 </div>
}

type PromptProps=Pick<Actions,'speak'|'saying'|'stop'> & {line:ReviewLine,previous?:Result,assess:(result:Result)=>void}
function Prompt({line,previous,assess,speak,saying,stop}:PromptProps){
 const [revealed,reveal]=useState(false)
 const endOfAnswer=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  if(revealed) endOfAnswer.current?.scrollIntoView({block:'nearest'})
 },[revealed])
 const memo=useVoiceMemo(stop)
 const busy=memo.phase==='recording'||memo.phase==='asking'
 function show(){
  if(busy)memo.finish()
  reveal(true)
 }
 function hear(speed:number){
  memo.stopPlaying()
  speak(line,speed)
 }
 return <>
  <p className="promptTip">한국어 뜻만 보고 영어로 소리 내어 말해 보세요.</p>
  <h2 className="promptKo" aria-live="polite">{line.ko}</h2>
  <div className="recordTools">
   {memo.available&&<button className={busy?'recording':''} disabled={memo.phase==='processing'} onClick={busy?memo.finish:memo.begin}>
    {busy?<Square fill="currentColor" size={13}/>:<Mic size={16}/>}
    {memo.phase==='asking'?'권한 요청 취소':busy?'녹음 마치기':memo.ready?'다시 녹음':'내 목소리 녹음'}
   </button>}
   {memo.ready&&!busy&&<button onClick={memo.listen}>{memo.phase==='playing'?<><Square size={14}/>멈추기</>:<><Play size={14}/>내 녹음 듣기</>}</button>}
  </div>
  <p className="voiceInfo" role="status">{memo.error||(!memo.available?'이 기기에서는 녹음 없이 직접 말하고 답을 비교해 보세요.':busy?'녹음은 최대 30초예요.':'녹음은 선택이에요. 문장을 넘기면 녹음이 지워져요.')}</p>
  {!revealed?<button className="primary revealAnswer" onClick={show}><Eye size={18}/>영어 답안 보기</button>:<>
   <div className="answerModel" aria-live="polite">
    <small>예시 답안</small>
    <strong lang="en">{line.en}</strong>
    <div className="modelButtons">
     <button disabled={busy} onClick={()=>hear(1)}><Volume2 size={17}/>{saying===line.key?'재생 중':'발음 듣기'}</button>
     <button disabled={busy} onClick={()=>hear(.76)}><Headphones size={17}/>느리게 듣기</button>
    </div>
    {line.why&&<details><summary>왜 이런 뜻일까?</summary><p>{line.why}</p></details>}
   </div>
   <p className="assessTip">예시와 표현이 달라도 혼자서 같은 뜻을 전했다면 <b>말했어요</b>를 눌러요. 막혔거나 답을 보고 말했다면 <b>다시 연습</b>을 선택하세요.</p>
   <div className="gradeButtons">
    <button className="again" onClick={()=>assess('again')}><RotateCcw size={17}/>다시 연습</button>
    <button className="yes" onClick={()=>assess('yes')}><Check size={18}/>말했어요</button>
   </div>
   <div className="lastAssessment" ref={endOfAnswer}>{previous&&'지난 기록 · '+(previous==='yes'?'말했어요':'다시 연습')+'  /  '}선택하면 다음으로 넘어가요.</div>
  </>}
 </>
}
