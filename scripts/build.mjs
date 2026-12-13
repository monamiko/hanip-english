import {build} from 'vite'
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=(p)=>readFileSync(p,'utf8')
const load=(p)=>JSON.parse(read(p))
const encode=(p)=>readFileSync(p).toString('base64')
const esc=(s)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const rows=[...load('lib/lessons.json'),...load('lib/bonus.json')]
const voices=load('assets/audio.json')
for(const v of rows) v.phrases.forEach((p,i)=>{
 const key=v.id+'-'+i
 const track=voices[key]
 if(!track||track.length<5000)throw Error(key)

})
const r=await build({configFile:false,publicDir:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},build:{
 target:'es2020',lib:{entry:'app/start.tsx',formats:['iife'],name:'HanipMobile'},write:false,minify:true
}})
const chunks=(Array.isArray(r)?r:[r]).flatMap(b=>b.output).filter(x=>x.type==='chunk')
if(chunks.length!==1)throw Error('mobile chunk count')
let js=chunks[0].code.replace(/<\/script/gi,'<\\/script')
for(const f of ['favicon.svg','friend.svg'])js=js.replaceAll('/'+f,'data:image/svg+xml;base64,'+encode('assets/'+f))
const css=read('app/globals.css')+'\n'+read('app/review.css')
const cats=['프레젠테이션','회의·협상','비즈니스 이메일','전화·일정','스몰토크','여행·일상']
function entry(p) {
 const {cue,why,examples,source}=p.guide
 const link=source?'<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.label)+'</a>':''
 return '<p><b lang="en">'+esc(p.en)+'</b><br>'+esc(p.ko)+'</p>'+
  '<details><summary>왜 이런 뜻일까? · 응용 예문 '+examples.length+'개</summary>'+
  '<p><b lang="en">'+esc(cue)+'</b> · 한입영어 해설<br>'+esc(why)+'</p>'+link+
  examples.map(e=>'<p class="wordExample"><b lang="en">'+esc(e.en)+'</b><br>'+esc(e.ko)+'</p>').join('')+'</details>'
}
const book=cats.map((c,i)=>'<h2>'+c+'</h2>'+rows.filter(v=>v.cat===i).map(v=>'<h3>'+esc(v.title)+'</h3>'+v.phrases.map(entry).join('')).join('')).join('')
const head='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#fff0b8"><title>한입영어 · 상황별 영어 학습</title><link rel="manifest" href="./hanip.webmanifest"><link rel="apple-touch-icon" href="./hanip-192.png"><link rel="icon" href="data:image/png;base64,'+encode('assets/hanip-192.png')+'"><style>'+css+'#wordbook{max-width:680px;margin:auto;padding:20px}#wordbook h2{margin-top:22px;padding:10px;background:#fff0b8;border-radius:10px}#wordbook h3{margin:22px 0 8px}#wordbook details{margin:0;padding:10px;border:0;background:#fff9eb}#wordbook .wordExample{white-space:pre-line}#wordbook p{padding:14px 0;border-bottom:1px solid #eee}</style></head><body>'
const fallback='<div id="hanip-app"><article id="wordbook"><h1>한입영어</h1><p>상황별 영어 문장과 한국어 뜻을 읽어 보세요. 음성 듣기와 퀴즈는 Chrome에서 이용할 수 있어요.</p>'+book+'</article></div>'
const template=head+fallback+'<script id="hanip-audio" type="application/json">'+JSON.stringify(voices)+'</script><script>'+js+'</script></body></html>'
// Request a new worker as soon as the app or its caching logic changes.
const sw=read('scripts/sw.source.js')
const revision=createHash('sha256').update(template).update(sw).digest('hex').slice(0,20)
const html=template.replace('</head>','<meta name="hanip-build" content="'+revision+'"></head>')
const sha=createHash('sha256').update(html).digest('hex')
mkdirSync('docs',{recursive:true})
for(const name of ['hanip-192.png','hanip-512.png','hanip-mask.png','hanip.webmanifest'])copyFileSync('assets/'+name,'docs/'+name)
writeFileSync('docs/.nojekyll','')
writeFileSync('docs/index.html',html)
writeFileSync('docs/sw.js',sw.replaceAll('__REVISION__',sha).replaceAll('__BUILD__',revision))
console.log('Offline mobile package:',rows.length,'lessons',Object.keys(voices).length,'MP3s',Buffer.byteLength(html),'bytes',sha.slice(0,12))
