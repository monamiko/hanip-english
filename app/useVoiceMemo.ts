import {useEffect,useRef,useState} from 'react'

// The recording exists only for this mounted prompt. Do not put it in
// learning history or send it to a speech recognition service.
export function useVoiceMemo(stopModel:()=>void){
 const [phase,setPhase]=useState<'idle'|'asking'|'recording'|'processing'|'playing'>('idle')
 const [error,setError]=useState('')
 const [ready,setReady]=useState(false)
 const recorder=useRef<MediaRecorder|null>(null)
 const playback=useRef<HTMLAudioElement|null>(null)
 const guard=useRef(0)
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const available=!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder!=='undefined'
 function discardClip(){
  const a=playback.current
  if(a){
   a.onended=a.onerror=null
   a.pause()
   URL.revokeObjectURL(a.src)
   playback.current=null
  }
 }
 function stopPlaying(){
  playback.current?.pause()
  setPhase(p=>p==='playing'?'idle':p)
 }
 function finish(){
  clearTimeout(timer.current)
  const r=recorder.current
  if(!r){
   guard.current++
   setPhase('idle')
   return
  }
  if(r.state==='recording'){
   setPhase('processing')
   r.stop()
  }
  r.stream.getTracks().forEach(t=>t.stop())
 }
 useEffect(()=>{
  function onHide(){
   if(document.hidden){stopPlaying();finish()}
  }
  document.addEventListener('visibilitychange',onHide)
  window.addEventListener('pagehide',onHide)
  return ()=>{
   guard.current++
   document.removeEventListener('visibilitychange',onHide)
   window.removeEventListener('pagehide',onHide)
   clearTimeout(timer.current)
   const r=recorder.current
   if(r){
    r.onstop=r.ondataavailable=r.onerror=null
    if(r.state!=='inactive')r.stop()
    r.stream.getTracks().forEach(t=>t.stop())
    recorder.current=null
   }
   discardClip()
  }
 },[])
 async function begin(){
  stopModel()
  stopPlaying()
  setError('')
  const request=++guard.current
  setPhase('asking')
  let stream:MediaStream|undefined
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(request!==guard.current){stream.getTracks().forEach(t=>t.stop());return}
   const r=new MediaRecorder(stream)
   const chunks:Blob[]=[]
   recorder.current=r
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   r.onerror=()=>{
    clearTimeout(timer.current)
    r.onstop=null
    r.stream.getTracks().forEach(t=>t.stop())
    recorder.current=null
    setPhase('idle')
    setError('녹음하지 못했어요. 소리 내어 말한 뒤 예시 답안을 확인해 보세요.')
   }
   r.onstop=()=>{
    clearTimeout(timer.current)
    r.stream.getTracks().forEach(t=>t.stop())
    recorder.current=null
    setPhase('idle')
    if(request!==guard.current)return
    if(!chunks.length){
     setError('녹음이 너무 짧아요. 한 번 더 시도해 보세요.')
     return
    }
    const clip=new Blob(chunks,{type:r.mimeType||chunks[0].type})
    const audio=new Audio(URL.createObjectURL(clip))
    audio.onended=()=>setPhase('idle')
    audio.onerror=()=>{setPhase('idle');setError('녹음한 소리를 재생할 수 없어요. 예시 답안과 직접 비교해 보세요.')}
    playback.current=audio
    setReady(true)
   }
   r.start()
   discardClip()
   setReady(false)
   setPhase('recording')
   timer.current=setTimeout(finish,30000)
  }catch{
   stream?.getTracks().forEach(t=>t.stop())
   if(request!==guard.current)return
   recorder.current=null
   setPhase('idle')
   setError('마이크를 사용할 수 없어요. 녹음 없이도 말한 뒤 답안을 확인할 수 있어요.')
  }
 }
 function listen(){
  const a=playback.current
  if(!a)return
  stopModel()
  if(phase==='playing'){stopPlaying();return}
  a.currentTime=0
  setPhase('playing')
  a.play().catch(()=>{
   if(playback.current!==a)return
   setPhase('idle')
   setError('내 목소리를 재생할 수 없어요. 다시 녹음해 보세요.')
  })
 }
 return {available,phase,ready,error,begin,finish,listen,stopPlaying}
}
