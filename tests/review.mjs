import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mark,reviewLines,selectLines,stats} from '../lib/review.ts'

const lessons=['lessons','bonus'].flatMap(file=>JSON.parse(readFileSync('lib/'+file+'.json','utf8')))
const cards=lessons.flatMap(l=>l.phrases.map((p,i)=>({...p,key:l.id+'-'+i,l})))
const lines=reviewLines(cards)
assert.equal(lines.length,411)
assert.equal(new Set(lines.map(r=>r.key)).size,lines.length)
assert.ok(lines.every(r=>r.en.trim()&&r.ko.trim()))
for(const [i,n] of [25,28,20,21,25,18].entries()){
 const group=lines.filter(r=>r.cat===i)
 assert.equal(group.filter(r=>r.kind==='base').length,n)
 assert.equal(group.filter(r=>r.kind==='example').length,2*n)
}
const custom={key:'my-0',l:{cat:3},en:'Does noon work?',ko:'정오에 괜찮으세요?'}
const expanded=reviewLines([custom,...cards])
assert.equal(expanded[0].kind,'custom')
assert.equal(expanded[0].cat,3)
assert.deepEqual(expanded.slice(1),lines)
const [a,b,c]=lines
let checks=mark({},a.key,'read','again')
checks=mark(checks,b.key,'read','yes')
const old=checks
checks=mark(checks,a.key,'say','yes')
checks=mark(checks,c.key,'say','again')
checks=JSON.parse(JSON.stringify(checks))
assert.equal(old[a.key].say,undefined)
assert.deepEqual(stats(lines,checks,'read'),{all:411,yes:1,again:1,new:409})
assert.deepEqual(selectLines(lines,checks,'say','unknown'),[a])
assert.deepEqual(selectLines(lines,checks,'say','again'),[c])
assert.deepEqual(selectLines(lines,checks,'read','yes'),[b])
assert.equal(selectLines(lines,checks,'say','new').length,409)
assert.deepEqual(selectLines(reviewLines([...cards].reverse()),checks,'say','yes'),[a])
checks=mark(checks,a.key,'read',null)
assert.deepEqual(checks[a.key],{say:'yes'})
checks=mark(checks,c.key,'say','yes')
assert.deepEqual(stats(lines,checks,'say'),{all:411,yes:2,again:0,new:409})
checks=mark(checks,c.key,'say',null)
assert.ok(!(c.key in checks))
console.log('Review lists, independent scores, filters and persistence passed')
