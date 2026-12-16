import {test} from 'node:test'
import assert from 'node:assert/strict'
import {math,philosophy,chapter,paper,correct,lab} from './foundations.js'
import {reader} from './reader.js'
test('26 chapters have distinct pages, complete exercises and numeric keys',()=>{
 let plots=0
 for(const [id,rows,count] of [['M01',math,16],['P01',philosophy,10]]){
  assert.equal(rows.length,count)
  rows.forEach((row,i)=>{
   const c=chapter(id,i)
   assert.equal(c.tasks.length,c.m?5:3)
   for(const [q,h,n] of c.tasks){assert.ok(q.length>5&&h.length>4);if(n!=null){assert.ok(correct(n.toFixed(3),n));assert.ok(!correct('',n))}}
   for(const part of ['a','b','q'])assert.equal(paper(id,'book_'+i+'_'+part)[0],c.title)
   if(c.m&&lab(i,1))plots++
   const r={course:{i,work:{}},initial:{raw:'test'},ink:{core:{text:'old'}}}
   assert.ok(reader(id,r,k=>k,v=>v||'').includes(c.title))
   assert.equal(r.ink.core.text,'old');assert.equal(r.initial.raw,'test')
  })
 }
 assert.equal(plots,10)
})
test('unrelated episodes untouched',()=>assert.equal(reader('M02',{}),''))
