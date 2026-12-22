const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const C=require('./diary-core.js');

assert.equal(C.weekStart('2026-12-22'),'2026-12-21');
assert.equal(C.shiftDay('2028-02-28',1),'2028-02-29');
assert.equal(C.shiftDay('2026-12-31',1),'2027-01-01');
assert.equal(C.shiftMonth('2026-12',1),'2027-01');
assert.equal(C.monthCells('2026-12').length,35);
assert.equal(C.monthCells('2026-12')[0],'2026-11-30');
assert.equal(C.monthCells('2026-12').at(-1),'2027-01-03');

// Build a tiny deterministic DOM event harness for the diary module itself.
// No actual localStorage, network, or browser session is required.
const data=C.normalize(),handlers={};
let saved=0;
const progress={textContent:''};
const root={classList:{toggle(){},remove(){}},innerHTML:'',hidden:false,contains(){return false;},addEventListener(name,cb){handlers[name]=cb;},
  querySelectorAll(){return [];},querySelector(sel){return sel==='#di-progress'?progress:null;}};
const window={DUET_DIARY_CORE:C};
const doc={activeElement:null,body:{classList:{toggle(){},remove(){}}}};
vm.runInNewContext(fs.readFileSync(require.resolve('./diary.js'),'utf8'),{window,document:doc,crypto:{randomUUID:()=>'goal-1'},confirm:()=>true,console,Date});
const D=window.DUET_DIARY;
function route(s){D.route(s.split('/').slice(1));}
D.mount({root,getDiary:()=>data,save:()=>saved++,go:route});
const click=(act,other={})=>handlers.click({target:{closest:()=>({dataset:{diAct:act,...other}})}});
const type=(field,value,other={},eventType='input')=>{
 const target={dataset:{diField:field,...other},value,checked:value===true,type:field==='done'?'checkbox':'text',style:{},scrollHeight:420,closest:()=>({classList:{toggle(){}}})};
 handlers[eventType]({type:eventType,target});
};
route('#diary/month/2026-12');
assert.match(root.innerHTML,/<h2>목표<\/h2>/);
assert.match(root.innerHTML,/2026\.12 – 2027\.06/);
assert.equal((root.innerHTML.match(/data-di-act="day"/g)||[]).length,35);
click('day',{date:'2026-12-22'});
assert.match(root.innerHTML,/정신상태 확인표/);
type('schedule','수영 19:00',{i:'0'});
type('health','7시간',{k:'sleep'});
type('task','철학 읽기',{i:'0'});
type('done',true,{i:'0'},'change');
assert.equal(data.days['2026-12-22'].health.sleep,'7시간');
assert.equal(data.days['2026-12-22'].tasks[0].done,true);
assert.equal(progress.textContent,'1/1 완료');
click('page',{page:'2'});
type('journal','오늘의 생각',{i:'0'});
assert.equal(data.days['2026-12-22'].journal[0],'오늘의 생각');
click('week-back');
assert.match(root.innerHTML,/수영 19:00/);
assert.equal((root.innerHTML.match(/data-di-act="day"/g)||[]).length,7);
click('tab',{kind:'month'});
assert.match(root.innerHTML,/수영 19:00/);
handlers.submit({target:{matches:()=>true,elements:{title:{value:'소설 완성'}}},preventDefault(){}});
assert.match(root.innerHTML,/브레인스토밍/);
type('brainstorm','첫 장면의 구도');
click('page',{page:'2'});
type('goal-notes','1장 퇴고',{i:'0'});
assert.equal(data.goals['goal-1'].notes[0],'1장 퇴고');
assert.equal(data.goals['goal-1'].brainstorm,'첫 장면의 구도');
click('month-back');
assert.match(root.innerHTML,/소설 완성/);
// A common half-year pool appears on every month, including earlier legacy goals.
data.goals.legacy=C.normGoal({month:'2027-03',title:'이전 월별 목표',notes:['기존 실행 계획',''],createdAt:'2026-12-01T00:00:00Z'});
route('#diary/month/2027-01');
assert.match(root.innerHTML,/소설 완성/);
assert.match(root.innerHTML,/이전 월별 목표/);
route('#diary/month/2027-06');
assert.match(root.innerHTML,/소설 완성/);
assert.match(root.innerHTML,/이전 월별 목표/);
click('goal',{id:'goal-1'});
assert.match(root.innerHTML,/2026\.12 – 2027\.06/);
click('page',{page:'2'});
assert.match(root.innerHTML,/1장 퇴고/);
click('month-back');
assert.match(root.innerHTML,/2027년 6월/);
click('goal',{id:'legacy'});
click('page',{page:'2'});
assert.match(root.innerHTML,/기존 실행 계획/);
click('month-back');
click('goal',{id:'goal-1'});
click('delete-goal');
assert.equal(data.goals['goal-1'].deleted,true);
assert.doesNotMatch(root.innerHTML,/소설 완성/);
assert(saved>=8);
const remote={days:{'2026-12-21':{...C.blankDay(),updatedAt:'2026-12-21T00:00:00Z'}},goals:{}};
assert.equal(Object.keys(C.merge(data,remote).days).length,2);
assert.equal(C.merge(data,remote).days['2026-12-22'].schedule[0],'수영 19:00');
assert(C.localIsNewer(data,remote));
const g={month:'2026-12',updatedAt:'2026-12-21T00:00:00Z',title:'read'};
assert(C.merge({goals:{a:g}},{goals:{a:{...g,deleted:true,updatedAt:'2026-12-22T00:00:00Z'}}}).goals.a.deleted);
assert.equal(Object.keys(C.normalize({days:{'2026-02-30':{}},goals:{constructor:g}}).days).length,0);
const paint=C.normGoal({...g,strokes:[{color:'blue',points:[[.1,.2],[.5,.8]]}]});
assert.equal(paint.strokes[0].points.length,2);
console.log('PASS: calendar arithmetic, diary navigation and edit/save actions, half-year goals across months, legacy notes, goal pages and deletion, shared schedules, record merge and stroke normalization.');

assert(C.canDraw('pen'));assert(!C.canDraw('touch',true));assert(!C.canDraw('mouse'));assert(C.canDraw('mouse',true));assert.equal(C.paperHeight(undefined),1.7);assert.equal(C.paperHeight(99),5.3);assert.equal(C.normStroke({space:'paper',tool:'pencil',size:3,points:[[.2,2.2,.8]]}).points[0][1],2.2);assert.equal(C.normStroke({space:'paper',tool:'pencil',points:[[.2,2.2,.8]]}).points[0][2],.8);console.log('PASS: pen-only input, bounded expansion, pressure preservation');

// iPad callout hardening: the paper cancels native touch/selection gestures
// without interfering with the Pointer Events used by ink and finger scroll.
{
 const model=C.normalize({goals:{paint:{month:'2026-12',title:'paint'}}});
 const events={},native={},opts={}; let scroll=0,cleared=0,blurred=0;
 const composites=[],stack=[];
 const brush={globalCompositeOperation:'source-over',save(){stack.push(this.globalCompositeOperation)},restore(){this.globalCompositeOperation=stack.pop()},beginPath(){},moveTo(){},lineTo(){},stroke(){composites.push(this.globalCompositeOperation)},fillRect(){},clearRect(){},setTransform(){}};
 const paper={addEventListener(n,fn,o){native[n]=fn;opts[n]=o}};
 const sheet={parentElement:paper,width:0,height:0,isConnected:true,getContext:()=>brush,
  getBoundingClientRect:()=>({left:0,top:0,width:720,height:1224}),setPointerCapture(){},
  addEventListener(n,fn){events[n]=fn}};
 const writingRoot={...root,querySelector:s=>s==='.di-canvas'?sheet:null};
 const testWindow={DUET_DIARY_CORE:C,getSelection:()=>({rangeCount:1,removeAllRanges(){cleared++}}),scrollBy(x,y){scroll+=y}};
 const testDoc={...doc,activeElement:{matches:()=>true,blur(){blurred++}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('./diary.js'),'utf8'),{window:testWindow,document:testDoc,console,Date,devicePixelRatio:1});
 const module=testWindow.DUET_DIARY;module.mount({root:writingRoot,getDiary:()=>model,save:()=>true,go:()=>{}});module.route(['goal','paint','1','2026-12']);
 for(const n of ['touchstart','touchmove','touchend','touchcancel','gesturestart','gesturechange','gestureend','contextmenu','selectstart','dragstart','dblclick']){
  assert.equal(opts[n].passive,false,n);
  let prevented=false;native[n]({cancelable:true,preventDefault(){prevented=true}});assert(prevented,n);
 }
 const fire=(n,extra)=>{let prevented=false;events[n]({cancelable:true,preventDefault(){prevented=true},button:0,pointerId:5,clientX:120,clientY:120,pressure:.6,...extra});return prevented};
 assert(fire('pointerdown',{pointerType:'touch'}));fire('pointermove',{pointerType:'touch',clientY:180});fire('pointerup',{pointerType:'touch'});assert.equal(scroll,-60);assert.equal(model.goals.paint.strokes.length,0);
 assert(fire('pointerdown',{pointerType:'mouse'}));fire('pointerup',{pointerType:'mouse'});assert.equal(model.goals.paint.strokes.length,0);
 assert(fire('pointerdown',{pointerType:'pen'}));fire('pointermove',{pointerType:'pen',clientX:150,clientY:160,pressure:.8});fire('pointerup',{pointerType:'pen'});
 assert.equal(model.goals.paint.strokes.length,1);assert.equal(model.goals.paint.strokes[0].points.length,2);assert.equal(model.goals.paint.strokes[0].points[1][2],.8);assert(cleared>0);assert(blurred>0);
 console.log('PASS: native iPad callouts suppressed, finger scrolling and Pencil strokes remain independent');
 assert.match(writingRoot.innerHTML,/지우개/);
 click('tool',{tool:'eraser'});type('size','42');
 fire('pointerdown',{pointerType:'pen',clientX:125,clientY:125});
 fire('pointermove',{pointerType:'pen',clientX:140,clientY:140});
 fire('pointerup',{pointerType:'pen'});
 assert.equal(model.goals.paint.strokes.length,2);
 const eraser=model.goals.paint.strokes[1];
 assert.equal(eraser.tool,'eraser');assert.equal(eraser.size,42);
 assert(composites.includes('destination-out'));
 assert.equal(brush.globalCompositeOperation,'source-over');
 const restored=C.normalize(JSON.parse(JSON.stringify(model)));
 assert.equal(restored.goals.paint.strokes[1].tool,'eraser');assert.equal(restored.goals.paint.strokes[1].size,42);
 composites.length=0;module.route(['goal','paint','1','2026-12']);
 assert(composites.includes('destination-out'),'eraser is replayed after reopening');
 composites.length=0;click('undo');
 assert.equal(model.goals.paint.strokes.length,1);
 assert(!composites.includes('destination-out'),'undo restores original un-erased stroke');
 click('tool',{tool:'pencil'});fire('pointerdown',{pointerType:'pen'});fire('pointerup',{pointerType:'pen'});
 assert.equal(model.goals.paint.strokes[1].size,3,'eraser size does not change pencil width');
 console.log('PASS: partial eraser composition, saved eraser replay, undo, distinct widths');
}
