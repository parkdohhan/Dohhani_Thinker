import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unit,check} from './seminar.js'
import {legacyEpisodes as episodes} from './curriculum.js'
test('28 case studies and transfer prompts',()=>{
 for(const e of episodes){
 const u=unit(e.id)
 for(const key of ['title','caseText','lecture','example','task','hint','transfer','criteria']) assert.ok(u[key]?.length>4,e.id+key)
 if(u.m){
 assert.equal(u.labels.length,u.values.length)
 assert.ok(check(u,u.values.map(n=>n.toFixed(3))).every(Boolean))
 assert.ok(!check(u,[]).some(Boolean))
 }else assert.ok(u.bridge)
 }
})
test('M01 distinguishes rankings and rejects junk',()=>{
 assert.deepEqual(check(unit('M01'),['3','4','3','2.828','1']),Array(5).fill(true))
 assert.equal(check(unit('M01'),['3abc'])[0],false)
})
