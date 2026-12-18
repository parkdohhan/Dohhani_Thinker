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
