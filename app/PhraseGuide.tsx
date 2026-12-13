import {useId, useState} from 'react'
import {ArrowUpRight, ChevronDown, Lightbulb, Square, Volume2} from 'lucide-react'
import {watch, type Phrase} from '../lib/channel'

export type SpokenLine = {key:string, en:string}
type Props = {
  card:Phrase & SpokenLine & {l:{id:string}}
  speak:(line:SpokenLine)=>void
  stop:()=>void
  saying:string
  showVideo:boolean
}

function highlight(text:string, cue:string) {
  const start = text.toLowerCase().indexOf(cue.toLowerCase())
  if (start < 0) return text
  const end = start + cue.length
  return <>{text.slice(0, start)}<mark>{text.slice(start, end)}</mark>{text.slice(end)}</>
}

export function PhraseGuide({card,speak,stop,saying,showVideo}:Props) {
  const [expanded,setExpanded] = useState(false)
  const panelId = useId()
  const {guide,at} = card
  if (!guide) return null
  const {cue,why,examples,source} = guide
  const prefix = card.key + ':example:'
  function toggle() {
    if (expanded && saying.startsWith(prefix)) stop()
    setExpanded(!expanded)
  }
  return <section className="explain">
    <button type="button" className="explainToggle" aria-expanded={expanded} aria-controls={panelId} onClick={toggle}>
      <Lightbulb size={19} aria-hidden="true"/>
      <span>왜 이런 뜻일까?</span>
      <small>응용 예문 {examples.length}개</small>
      <ChevronDown size={18} aria-hidden="true"/>
    </button>
    <div className="explainContent" id={panelId} hidden={!expanded}>
      {expanded && <>
        <div className="explainIntro">
          <div className="explainCue"><strong lang="en">{cue}</strong><small>한입영어 해설</small></div>
          <p>{why}</p>
          {(source || showVideo) && <div className="explainLinks">
            {source && <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}<ArrowUpRight size={14}/></a>}
            {showVideo && <a href={watch(card.l.id,at)} target="_blank" rel="noopener noreferrer">
              관련 영상{at>0 && ' '+Math.floor(at/60)+':'+String(at%60).padStart(2,'0')}<ArrowUpRight size={14}/>
            </a>}
          </div>}
        </div>
        <div className="examples">
          <div className="examplesTitle">이렇게도 말해요</div>
          {examples.map(({en,ko,cue:exampleCue},i)=>{
            const key = prefix+i
            const playing = saying===key
            return <div className="exampleLine" key={key}>
              <span className="exampleNum" aria-hidden="true">{i+1}</span>
              <div><strong lang="en">{highlight(en,exampleCue??cue)}</strong><p>{ko}</p></div>
              <button type="button" className={'round'+(playing?' speaking':'')}
                aria-label={'응용 예문 '+(i+1)+(playing?' 재생 멈추기':' 발음 듣기')}
                onClick={()=>speak({en,key})}>
                {playing?<Square size={15} fill="currentColor"/>:<Volume2 size={18}/>}
              </button>
            </div>
          })}
        </div>
      </>}
    </div>
  </section>
}
