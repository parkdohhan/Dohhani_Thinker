import test from 'node:test'
import assert from 'node:assert/strict'
import {episodes,plan,philosophy,records,parts} from './curriculum.js'
import {compare,roadmap,sheet,inquiryView,stages,rubric} from './inquiry.js'

test('six four-week parts, one live lesson, separate storage for former work',()=>{
 assert.equal(episodes.length,40)
 assert.equal(philosophy.length,16)
 assert.equal(parts.length,6)
 parts.forEach((_,i)=>assert.equal(plan.filter(x=>x.part===i).length,4))
 assert.equal(new Set(records.map(e=>e.id)).size,29)
 assert.deepEqual(plan.filter(e=>e.published).map(x=>x.id),['T01'])
 assert.ok(records.some(e=>e.id==='M01'))
 assert.equal(plan.at(-1).end,'2027-05-30')
 const html=roadmap({phase:0})
 assert.equal(html.match(/tem-row/g).length,24)
 assert.equal(html.match(/data-open="T01"/g).length,2)
 assert.equal(rubric.reduce((s,[,w])=>s+w,0),100)
})
test('relative order across shared scenes is compatible but not transitive',()=>{
 const a='1234',b='14',c='1324'
 for(const [x,y] of [[a,b],[b,c]])assert.ok(compare(x,y,'shared').same)
 assert.equal(compare(a,c,'shared').same,false)
 assert.equal(compare(a,c,'set').same,true)
 assert.equal(compare(a,c,'exact').same,false)
 assert.equal(compare('12','34','shared').same,true)
})
test('no comparison before independent work, ink pages and locked test',()=>{
 assert.equal(stages.length,8)
 for(let i=0;i<6;i++)assert.ok(sheet('p'+i).length>=5)
 for(let phase=0;phase<=7;phase++){
  const view=inquiryView({phase,inquiry:{}},()=>'',x=>x||'')
  assert.equal(view.includes('2026년 11월 23일'),phase===6)
  if(phase===5)assert.ok(!view.includes('id="notes"'))
 }
})

import {studyContext} from './inquiry.js'
test('all eight steps supply current material and an explanation to the study partner',()=>{
 for(let phase=0;phase<8;phase++){
  const r={phase,inquiry:{rule:'나의 판정 규칙'}}
  const ctx=studyContext(r)
  assert.ok(['ACQUISITION','EXPERIMENT','RESOLUTION'].includes(ctx.phase))
  assert.equal(ctx.step,stages[phase])
  assert.ok(ctx.material&&ctx.plain.length>20)
  assert.doesNotMatch(inquiryView(r,()=>'',v=>v||''),/튜터 잠금|AI 도움 없이/)
 }
 const revisiting=studyContext({phase:7,inquiry:{view:3,page:1}})
 assert.equal(revisiting.material[0],sheet('p1')[0])
 assert.match(revisiting.plain,/U에 있는/)
 const trial=studyContext({phase:5})
 assert.match(trial.material,/공통으로 등장/)
 assert.doesNotMatch(JSON.stringify(trial),/기존 검토|추이성이 깨진다/)
})

test('TEM v2 keeps page six progress and allows rejecting the partition premise',()=>{
 const r={phase:3,inquiry:{page:5,pass5:true,explain:'이전 답안'},ink:{p5:{text:'필기'}}}
 const html=inquiryView(r,()=>'',s=>s||'')
 assert.match(html,/이전 답안/)
 assert.match(html,/거부하거나 판단을 보류/)
 assert.match(studyContext(r).material.join(' '),/같은 번호/)
 assert.equal(r.ink.p5.text,'필기')
})
test('study partner sees only revealed evidence and the model link opens after the trial',()=>{
 const r={phase:4,inquiry:{}}
 assert.equal(studyContext(r).material.revisits.length,1)
 assert.doesNotMatch(inquiryView(r,()=>'',v=>v||''),/기차표의 날짜|TEM-v2-261218/)
 r.inquiry.reveal=2
 assert.equal(studyContext(r).material.revisits.length,3)
 assert.match(inquiryView(r,()=>'',v=>v||''),/기차표의 날짜/)
 r.phase=6
 assert.match(inquiryView(r,()=>'',v=>v||''),/TEM-v2-261218/)
})
