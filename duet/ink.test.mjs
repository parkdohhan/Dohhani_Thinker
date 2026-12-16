import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unpackStroke,hitStroke,makeHistory,packStroke} from './ink.js'
test('legacy notes preserve original coordinates, widths, colors',()=>{
 assert.deepEqual(unpackStroke([1,100,200,140,240]),{kind:'legacy',color:'#154fa3',width:3.8,points:[[100,200,.5],[140,240,.5]]})
 assert.equal(unpackStroke([3,1,2]).width,24)
})
test('eraser detects the space between samples',()=>{
 assert.equal(hitStroke([1,0,0,200,0],100,5),true)
 assert.equal(hitStroke([1,0,0,200,0],100,80),false)
})
test('undo and redo preserve erased middle stroke order',()=>{
 const h=makeHistory(),a=[1,1,2],b=[2,3,4],c=[1,5,6],original=[a,b,c],edited=[a,c]
 h.push(original);assert.deepEqual(h.undo(edited),original);assert.deepEqual(h.redo(original),edited)
 h.undo(edited);h.push(original);assert.equal(h.canRedo,false)
})

test('new strokes store legacy coordinate format for rollback; enhanced pressure and width roundtrip',()=>{
 const styles={},fresh={kind:'pen',color:'#407052',width:6,points:[[100,100,.3],[200,200,.8]]}
 const packed=packStroke(fresh,styles)
 assert.deepEqual(packed,[1,100,100,200,200])
 assert.deepEqual(unpackStroke(packed,styles),fresh)
 assert.equal(unpackStroke(packed).kind,'legacy')
 assert.equal(hitStroke(packed,150,150,3,styles),true)
})
