import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unpackStroke,hitStroke,makeHistory,packStroke,graphiteSegment} from './ink.js'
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

test('pencil keeps its pressure, width, and graphite style on saved notes',()=>{
 const styles={},pencil={kind:'pencil',color:'#343534',width:3,points:[[100,100,.2],[150,180,.95]]}
 const packed=packStroke(pencil,styles)
 assert.deepEqual(packed,[1,100,100,150,180])
 assert.deepEqual(unpackStroke(packed,JSON.parse(JSON.stringify(styles))),pencil)
 assert.equal(unpackStroke(packed).kind,'legacy')
 assert(hitStroke(packed,125,140,3,styles))
})
test('graphite rendering is deterministic and increases pressure width and opacity',()=>{
 const sample=pressure=>{
  const marks=[],ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){marks.push(['line',this.lineWidth,this.globalAlpha])},fillRect(...args){marks.push(['grain',this.globalAlpha,...args])}}
  graphiteSegment(ctx,'#343534',3,[10,10,pressure],[30,40,pressure],2)
  return marks
 }
 assert.deepEqual(sample(.4),sample(.4))
 const light=sample(.15),dark=sample(.85)
 assert(dark[0][1]>light[0][1])
 assert(dark[0][2]>light[0][2])
 assert(dark.length>light.length)
})
