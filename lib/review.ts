import type {Lesson, Phrase} from './channel'

export type ReviewMode = 'read' | 'say'
export type Result = 'yes' | 'again'
export type Checks = Record<string, Partial<Record<ReviewMode,Result>>>
export type Kind = 'base' | 'example' | 'custom'
export type ReviewLine = {
 key:string
 cat:number
 kind:Kind
 en:string
 ko:string
 cue?:string
 why?:string
}
export type SourceCard = Phrase & {key:string,l:Lesson}

// Use the same stable IDs as bookmarks and playback. Example keys are local
// to their parent, so changing the display order never moves a check.
export function reviewLines(cards:SourceCard[]):ReviewLine[] {
 return cards.flatMap(({key,l,en,ko,guide})=>{
  const cat=l.cat
  const main:ReviewLine={key,cat,en,ko,kind:guide?'base':'custom',cue:guide?.cue,why:guide?.why}
  return [main,...(guide?.examples||[]).map((e,i):ReviewLine=>({
   key:key+':example:'+i,cat,en:e.en,ko:e.ko,kind:'example',cue:e.cue??guide?.cue
  }))]
 })
}

export function mark(checks:Checks,key:string,mode:ReviewMode,grade:Result|null):Checks {
 const next={...checks},row={...checks[key]}
 if(grade) row[mode]=grade
 else delete row[mode]
 if(row.read||row.say) next[key]=row
 else delete next[key]
 return next
}

export function stats(lines:ReviewLine[],checks:Checks,mode:ReviewMode){
 let yes=0,again=0
 for(const line of lines){
  const value=checks[line.key]?.[mode]
  if(value==='yes') yes++
  if(value==='again') again++
 }
 return {all:lines.length,yes,again,new:lines.length-yes-again}
}

export type Filter='all'|'new'|'yes'|'again'|'unknown'
export function selectLines(lines:ReviewLine[],checks:Checks,mode:ReviewMode,filter:Filter){
 return lines.filter(({key})=>{
  if(filter==='all')return true
  if(filter==='unknown')return checks[key]?.read==='again'
  return (checks[key]?.[mode]??'new')===filter
 })
}
