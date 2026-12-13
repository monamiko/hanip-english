import {useEffect,useRef,useState} from 'react'
import {CloudCheck,CloudOff,Download,LoaderCircle,Smartphone,WifiOff,RefreshCw,Check,BookOpen} from 'lucide-react'
const file='./index.html'
const packId='hanip-audio'
type Mode='preparing'|'ready'|'limited'|'copy'
type AudioBook=Record<string,string>
type PromptEvent=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
const asVoices=(s:string)=>{
 const data=JSON.parse(s) as AudioBook
 if(!data['QM9WQQ3sGrM-0'] || Object.keys(data).length<137)throw Error('incomplete')
 return data
}
function waitForActivation(worker:ServiceWorker){
 return new Promise<void>((resolve,reject)=>{
  function finish(ok:boolean){
   clearTimeout(timer)
   worker.removeEventListener('statechange',changed)
   if(ok)resolve()
   else reject(Error('course update failed'))
  }
  function changed(){
   if(worker.state==='activated')finish(true)
   else if(worker.state==='redundant')finish(false)
  }
  const timer=setTimeout(()=>finish(false),30000)
  worker.addEventListener('statechange',changed)
  changed()
 })
}
function check(worker:ServiceWorker,build:string){
 return new Promise<string>((resolve,reject)=>{
  const ch=new MessageChannel()
  const deadline=setTimeout(()=>{ch.port1.close();reject(Error('timeout'))},25000)
  ch.port1.onmessage=e=>{clearTimeout(deadline);ch.port1.close();if(e.data.ok&&e.data.build===build)resolve(e.data.cache);else reject(Error('missing'))}
  worker.postMessage('HANIP_CHECK',[ch.port2])
 })
}
export function useMobile(){
 const [mode,setMode]=useState<Mode>('preparing')
 const [online,setOnline]=useState(true),[local,setLocal]=useState(false)
 const [prompt,setPrompt]=useState<PromptEvent|null>(null),[installed,setInstalled]=useState(false)
 const [attempt,retry]=useState(0)
 const book=useRef<AudioBook>({})
 useEffect(()=>{
  const up=()=>setOnline(navigator.onLine!==false),downloaded=()=>{setPrompt(null);setInstalled(true)}
  const prepare=(e:Event)=>{e.preventDefault();setPrompt(e as PromptEvent)}
  setInstalled(!!window.matchMedia?.('(display-mode: standalone)').matches||!!(navigator as Navigator & {standalone?:boolean}).standalone)
  const packed=!/^https?:$/.test(location.protocol)
  setLocal(packed)
  up();window.addEventListener('online',up);window.addEventListener('offline',up)
  window.addEventListener('beforeinstallprompt',prepare);window.addEventListener('appinstalled',downloaded)
  return()=>{window.removeEventListener('online',up);window.removeEventListener('offline',up);window.removeEventListener('beforeinstallprompt',prepare);window.removeEventListener('appinstalled',downloaded)}
 },[])
 useEffect(()=>{
  let active=true
  async function prepare(){
   const inline=document.getElementById(packId)
   if(inline?.textContent){
    book.current=asVoices(inline.textContent)
    if(!/^https?:$/.test(location.protocol)){setMode('copy');return}
   }
   setMode('preparing')
   try{
    if(!('serviceWorker' in navigator)||!('caches' in window))throw Error('not supported')
    const build=document.querySelector<HTMLMetaElement>('meta[name="hanip-build"]')?.content
    if(!build)throw Error('missing build')
    const script=new URL('./sw.js?build='+build, location.href).href
    const reg=await navigator.serviceWorker.register(script,{scope:'./',updateViaCache:'none'})
    if(attempt)await reg.update()
    // The previous worker can still be serving the page while the new one downloads.
    const worker=[reg.installing,reg.waiting,reg.active].find(w=>w?.scriptURL===script)
    if(!worker)throw Error('missing worker')
    await waitForActivation(worker)
    const name=await check(worker,build)
    if(!name.startsWith('hanip.course.'))throw Error('wrong cache')
    const response=await(await caches.open(name)).match(file)
    if(!response)throw Error('missing data')
    if(active)setMode('ready')
   }catch{
    if(active)setMode('limited')
   }
  }
  prepare().catch(()=>{if(active)setMode('limited')})
  return()=>{active=false}
 },[attempt])
 async function install(){
  if(!prompt)return
  try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')setInstalled(true)}
  catch{}finally{setPrompt(null)}
 }
 function audioURL(key:string){
  const clip=book.current[key]
  if(clip)return 'data:audio/mpeg;base64,'+clip
  return ''
 }
 return {online,mode,local,canInstall:!!prompt&&!installed,installed,install,audioURL,retry:()=>retry(v=>v+1)}
}
type Mobile=ReturnType<typeof useMobile>
export function MobileStatus({m,open}:{m:Mobile,open:()=>void}){
 const downloaded=m.mode==='copy'
 const status=!m.online?'오프라인 학습 중':downloaded?'저장한 학습 파일':m.mode==='ready'?'오프라인 준비 완료':m.mode==='limited'?'학습 파일로 저장하기':'오프라인 학습 준비 중'
 const Icon=!m.online?WifiOff:downloaded?BookOpen:m.mode==='ready'?CloudCheck:m.mode==='preparing'?LoaderCircle:CloudOff
 return <button onClick={open} className="mobileStatus"><span role="status"><Icon size={18} className={m.mode==='preparing'?'spin':''}/>{status}</span>
 <b>{m.installed||downloaded||!m.online?'이용 안내':<><Smartphone size={16}/>휴대폰에 설치</>}</b></button>
}
export function MobileInfo({m}:{m:Mobile}){
 return <div className="mobileInfo">
 <div className="packInfo"><div><CloudCheck size={21}/>오프라인 학습</div>
 <p>기본 문장 137개의 뜻과 발음, 문장별 해설과 응용 예문 274개, 내 표현장과 복습 퀴즈를 사용할 수 있어요. 카테고리별 문장 점검과 영어로 말하기도 가능해요.</p>
 <small>유튜브 재생과 새 영상 확인에는 인터넷이 필요해요. 응용 예문과 직접 입력한 문장은 기기의 영어 음성으로 읽어요. 오프라인에서는 기기에 설치된 영어 음성이 필요해요.</small></div>
 {m.local?<><h3>저장한 파일로 공부하고 있어요</h3><p>다음에도 같은 파일을 열어 주세요. 학습 기록은 웹 앱과 자동으로 동기화되지 않아요.</p></>:<>
 {m.mode==='preparing'?<p className="group"><LoaderCircle size={18} className="spin"/>문장과 음성을 이 기기에 저장하고 있어요.</p>:m.mode==='ready'?<p className="group complete"><Check size={19}/>이 브라우저에 학습 자료를 저장했어요.</p>:<><p>이 화면에서는 오프라인 저장이 확인되지 않았어요. 아래 학습 파일을 내려받거나 Chrome으로 열어 주세요.</p><button className="textlink" onClick={m.retry}><RefreshCw size={16}/>다시 확인</button></>}
 {!m.installed&&<><h3>홈 화면에서 바로 열기</h3>{m.canInstall?<button className="primary" onClick={m.install}><Smartphone size={18}/>휴대폰에 설치</button>:<p>갤럭시에서는 이 앱을 Chrome에서 열고 오른쪽 위 ⋮ 메뉴에서 ‘홈 화면에 추가’ 또는 ‘설치’를 선택하세요. iPhone은 Safari 공유 메뉴에서 ‘홈 화면에 추가’를 누르세요.</p>}</>}
 <a className="bordered" href={file} download="Hanip-English.html"><Download size={18}/>오프라인 학습 파일 받기</a>
 <small>파일은 휴대폰의 다운로드 폴더에서 열 수 있어요. 별도 파일에는 기존의 개인 학습 기록이 포함되지 않습니다.</small></>}
 </div>
}
