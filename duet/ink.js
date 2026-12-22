const LEGACY=['','#154fa3','#c13226','rgba(255,192,0,.38)']
const WIDTH=720
const palette=[['#202a2d','검정'],['#154fa3','파랑'],['#c13226','빨강'],['#407052','초록'],['#7855a1','보라']]
const highlights=[['#ffd34d','노랑'],['#a9e39b','연두'],['#f5a9c2','분홍'],['#9ad8ee','하늘']]
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function strokeKey(s){
 let a=2166136261,b=0x9e3779b9
 for(const v of s){a=Math.imul(a^v,16777619);b=Math.imul(b+v,0x85ebca6b)}
 return s.length+':'+(a>>>0).toString(36)+':'+(b>>>0).toString(36)
}
export function packStroke(s,styles){
 const c=s.kind==='highlight'?3:s.color===LEGACY[2]?2:1
 const legacy=[c,...s.points.flatMap(p=>p.slice(0,2))]
 styles[strokeKey(legacy)]={kind:s.kind,color:s.color,width:s.width,pressure:(s.kind==='pen'||s.kind==='pencil')?s.points.map(p=>Math.round((p[2]??.5)*100)):undefined}
 return legacy
}
export function unpackStroke(s,styles){
 if(!Array.isArray(s))return s
 const [c,...p]=s,points=[]
 for(let i=0;i+1<p.length;i+=2)points.push([p[i],p[i+1],.5])
 const meta=styles?.[strokeKey(s)]
 if(meta){points.forEach((p,i)=>p[2]=(meta.pressure?.[i]??50)/100);return {color:meta.color,width:meta.width,kind:meta.kind,points}}
 return {color:LEGACY[c]||LEGACY[1],width:c===3?24:3.8,kind:c===3?'highlight':'legacy',points}
}
// The same graphite grain as the diary, seeded by geometry so incremental
// painting, redraws, PNG exports, and saved notes have the same appearance.
export function graphiteSegment(c,color,width,a,b,index){
 const x=a[0],y=a[1],X=b[0],Y=b[1],pressure=((a[2]??.5)+(b[2]??.5))/2
 const w=width*(.38+1.24*pressure)
 let seed=(Math.round(x*991)^Math.round(y*613)^Math.round(X*173)^Math.round(Y*257)^Math.imul(index+1,0x9e3779b9))||1
 const rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
 const n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)/.9))
 c.save();c.strokeStyle=c.fillStyle=color;c.lineCap=c.lineJoin='round'
 c.globalAlpha=.16+.28*pressure;c.lineWidth=w*.48;c.beginPath();c.moveTo(x,y);c.lineTo(X+.001,Y);c.stroke()
 for(let i=0;i<=n;i++){const t=i/n,cx=x+(X-x)*t,cy=y+(Y-y)*t
  for(let k=0;k<Math.max(3,Math.ceil(w*2.8));k++){
   const angle=rand()*Math.PI*2,rad=Math.sqrt(rand())*w*.66
   c.globalAlpha=(.08+.40*pressure)*(.25+.75*rand());const d=.32+rand()*.68
   c.fillRect(cx+Math.cos(angle)*rad,cy+Math.sin(angle)*rad,d,d)
  }
 }
 c.restore()
}
function gap(x,y,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy
 const t=d?clamp(((x-a[0])*dx+(y-a[1])*dy)/d,0,1):0
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
}
export function hitStroke(s,x,y,r=16,styles){
 const {points:p,width}=unpackStroke(s,styles)
 return p.some((a,i)=>gap(x,y,a,p[Math.max(i-1,0)])<=r+width/2)
}
export function makeHistory(limit=60){
 let past=[],future=[]
 return {
  push(value){past.push(value.slice());if(past.length>limit)past.shift();future=[]},
  undo(value){if(!past.length)return null;future.push(value.slice());return past.pop()},
  redo(value){if(!future.length)return null;past.push(value.slice());return future.pop()},
  reset(){past=[];future=[]},
  get canUndo(){return !!past.length},get canRedo(){return !!future.length}
 }
}
const css=`
.duet-ink{font-family:inherit;color:var(--ink,#222b2c);min-width:0;display:flex;flex-direction:column;gap:0;background:var(--paper,#fdfcf9);border:1px solid var(--line,#dbddd6);border-radius:12px;overflow:clip}
.duet-ink button{font:inherit;cursor:pointer;background:transparent;color:inherit;border:1px solid transparent;border-radius:8px;min-height:44px;min-width:44px;padding:5px 9px;white-space:nowrap}
.duet-ink button:hover{background:#e9ebe5}.duet-ink button[aria-pressed=true],.duet-ink button.active{background:#e2eaf1;color:#214c70;border-color:#b3c7d9}.duet-ink button:disabled{opacity:.35;cursor:default}
.duet-ink .ink-head{padding:8px 10px;border-bottom:1px solid #dfe1dc;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.duet-ink .ink-title{flex:1;min-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:600}
.duet-ink .ink-status{font-size:11px;color:#64746b;white-space:nowrap}
.duet-ink .ink-tools{display:flex;align-items:center;gap:3px;overflow-x:auto;overscroll-behavior-inline:contain;padding:5px 8px;border-bottom:1px solid #dfe1dc;scrollbar-width:thin}
.duet-ink .ink-tools button{flex:none;display:inline-flex;gap:5px;align-items:center;justify-content:center;font-size:13px}
.duet-ink svg{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.duet-ink .ink-sep{height:26px;border-left:1px solid #d5d9d1;margin:0 4px;flex:none}
.duet-ink .ink-options{display:flex;gap:5px;align-items:center;padding:4px 8px;overflow-x:auto;scrollbar-width:thin}
.duet-ink .ink-options button{min-width:32px;min-height:36px;font-size:12px;padding:5px 7px;flex:none}
.duet-ink .swatch{display:block;width:19px;height:19px;border:1px solid #0002;border-radius:50%}
.duet-ink .ink-canvas-scroll{background:#e7e9e4;padding:16px 12px;overflow:auto;overscroll-behavior:contain;min-height:160px;scrollbar-width:thin;position:relative}
.duet-ink .ink-sheet{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;position:relative;margin:auto;box-shadow:0 3px 14px #182a2925;background:#fffefa;flex:none}
.duet-ink .ink-sheet canvas{display:block;width:100%;height:100%;max-width:none;box-shadow:none;margin:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.duet-ink .ink-sheet canvas+canvas{position:absolute;inset:0}
.duet-ink .ink-footer{background:var(--paper,#fdfcf9);display:flex;gap:3px;align-items:center;flex-wrap:wrap;padding:5px 8px;border-top:1px solid #dfe1dc}
.duet-ink .ink-footer button{font-size:12px}.duet-ink .ink-footer .ink-page-label{font-size:12px;margin:0 4px;white-space:nowrap}
.duet-ink .ink-footer .push{flex:1}
.duet-ink .ink-note-panel{padding:10px;border-top:1px solid #dfe1dc;max-height:45vh;overflow:auto}
.duet-ink .ink-note-panel[hidden]{display:none}
.duet-ink .ink-note-panel textarea{width:100%;display:block;min-height:105px;resize:vertical}
.duet-ink .ink-note-panel output{font-size:12px;display:block;white-space:pre-wrap; margin:5px 0}
.duet-ink-dialog{position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#e7e9e4;overscroll-behavior:contain;overflow:hidden}
.duet-ink-dialog::backdrop{background:#e7e9e4}
.duet-ink-dialog .duet-ink{width:100%;height:100%;border:0;border-radius:0;min-height:0;overflow:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
.duet-ink-dialog .ink-canvas-scroll{flex:1;min-height:0}
.duet-ink-dialog .ink-head,.duet-ink-dialog .ink-tools,.duet-ink-dialog .ink-options,.duet-ink-dialog .ink-footer{flex:none}
.duet-ink-dialog .ink-note-panel{flex:none}
@media(max-width:500px){.duet-ink .ink-tools .tool-label{display:none}.duet-ink .ink-head{gap:3px}.duet-ink .ink-status{font-size:10px}.duet-ink .ink-canvas-scroll{padding:9px 6px}}
`
const icons={
 hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6c0 5-3 8-7 8-3 0-5-2-7-5l-3-5c-1-2 1-3 3-1l2 2z"/>',
 pencil:'<path d="m4 16 12-12 4 4L8 20l-5 1zM14 6l4 4M4 16l4 4"/>',
 pen:'<path d="m15 4 5 5M3 21l5-1L21 7l-5-5L4 15z"/>',
 highlight:'<path d="m9 18-5-5L16 1l6 6-12 12-4 1-3 3H1l3-6zM12 6l6 6"/>',
 erase:'<path d="m3 13 9-10a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-9 9H9l-6-6a2 2 0 0 1 0-2zM8 8l9 9M12 21h10"/>',
 undo:'<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12"/>',
 redo:'<path d="m16 5 5 5-5 5M21 10H10a6 6 0 0 0 0 12"/>',
 full:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>'
}
const symbol=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>'
function installStyle(){if(document.getElementById('duet-ink-v2-style'))return;const s=document.createElement('style');s.id='duet-ink-v2-style';s.textContent=css;document.head.append(s)}
export function notebook(host,r,key,title,text,save,read){
 installStyle()
 const notes=r.ink??={},note=notes[key]??={title,text,pages:[[]],layoutVersion:2}
 note.pages??=[[]];if(!note.pages.length)note.pages.push([])
 let pencil=/iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 try{pencil=JSON.parse(localStorage.getItem('duet:pencil')??String(pencil))}catch{}
 let page=clamp(note.page||0,0,note.pages.length-1),mode=pencil?'pencil':'hand',penColor=1,pencilColor=0,markColor=0,penWidth=3.8,pencilWidth=3,markWidth=24,zoom=1,active=null,pointer=null,rect,changed=false,full=false
 const history=makeHistory()
 host.innerHTML='<div class="duet-ink"><div class="ink-head"><div class="ink-title"></div><span class="ink-status" role="status">자동 저장</span></div><div class="ink-tools"></div><div class="ink-options"></div><div class="ink-canvas-scroll"><div class="ink-sheet"><canvas aria-hidden="true"></canvas><canvas aria-label="교재와 손글씨 필기 영역"></canvas></div></div><div class="ink-footer"></div><div class="ink-note-panel" hidden><div class="inkactions"></div><output aria-live="polite"></output><label>필기 판독문 · 수정 가능<textarea placeholder="직접 입력하거나 AI로 읽기"></textarea></label><details><summary>AI 판독 이력</summary><div class="history"></div></details></div></div>'
 const $=s=>host.querySelector(s)||workspace?.querySelector(s)
 const workspace=host.firstElementChild
 const scroller=$('.ink-canvas-scroll'),sheet=$('.ink-sheet'),[paper,canvas]=sheet.querySelectorAll('canvas'),area=$('textarea'),status=$('output'),indicator=$('.ink-status')
 $('.ink-title').textContent=title
 const btn=(where,name,fn,icon)=>{const b=document.createElement('button');b.type='button';b.title=name;b.setAttribute('aria-label',name);b.innerHTML=icon?symbol(icon)+'<span class="tool-label"></span>':'';if(icon)b.lastElementChild.textContent=name;else b.textContent=name;b.onclick=fn;$(where).append(b);return b}
 const sep=where=>{const d=document.createElement('span');d.className='ink-sep';d.setAttribute('aria-hidden','true');$(where).append(d)}
 const lines=[]
 if(!note.lines){
  const ctx=paper.getContext('2d');ctx.font=note.layoutVersion===2?'24px sans-serif':'17px sans-serif'
  for(const p of note.text.split('\n')){let line='';for(const c of p){if(ctx.measureText(line+c).width>(note.layoutVersion===2?540:316)){lines.push(line);line=''}line+=c}lines.push(line,'')}
  note.lines=lines
 }
 const strokes=()=>note.pages[page]
 const height=()=>page?1040:note.layoutVersion===2?Math.max(1040,360+38*note.lines.length):2*(320+30*note.lines.length)
 const ctx=canvas.getContext('2d'),base=paper.getContext('2d')
 function renderStroke(c,s){
  const {kind,color,width,points:p}=unpackStroke(s,note.strokeStyles)
  if(!p?.length)return
  if(kind==='pencil'){graphiteSegment(c,color,width,p[0],p[0],0);for(let j=1;j<p.length;j++)graphiteSegment(c,color,width,p[j-1],p[j],j);return}
  c.save();c.strokeStyle=color;c.fillStyle=color;c.lineCap=c.lineJoin='round'
  if(kind==='highlight'||kind==='legacy'){
   if(kind==='highlight'&&!color.startsWith('rgba'))c.globalAlpha=.36
   c.lineWidth=width;c.beginPath();c.moveTo(p[0][0],p[0][1]);if(p.length===1)c.lineTo(p[0][0]+.01,p[0][1]);else for(let j=1;j<p.length;j++)c.lineTo(p[j][0],p[j][1]);c.stroke()
  }else{
   const w=v=>width*(.55+.9*(v[2]??.5));c.beginPath();c.arc(p[0][0],p[0][1],w(p[0])/2,0,2*Math.PI);c.fill()
   for(let j=1;j<p.length;j++){c.lineWidth=(w(p[j-1])+w(p[j]))/2;c.beginPath();c.moveTo(p[j-1][0],p[j-1][1]);c.lineTo(p[j][0],p[j][1]);c.stroke()}
  }
  c.restore()
 }
 function draw(target=paper,plain=false){
  const c=target.getContext('2d');c.setTransform(1,0,0,1,0,0);c.fillStyle='#fffefa';c.fillRect(0,0,WIDTH,target.height)
  if(!plain){
   const v2=note.layoutVersion===2,style=note.paperStyle?.[page]||'줄'
   c.fillStyle='#253539'
   if(!page){
    c.font=v2?'24px sans-serif':'34px sans-serif'
    note.lines.forEach((l,i)=>c.fillText(l,v2?44:40,(v2?57:64)+(v2?38:60)*i,v2?540:640))
    if(v2){c.fillStyle='#e3e3db';c.fillRect(606,26,1,target.height-52)}
   }
   c.fillStyle='#d9dedc'
   if(page&&style==='모눈'){
    for(let y=24;y<target.height;y+=32)c.fillRect(16,y,688,1)
    for(let x=16;x<WIDTH-12;x+=32)c.fillRect(x,24,1,target.height-48)
   }else if(!page||style==='줄'){
    for(let y=page?56:v2?88+38*note.lines.length:96+60*note.lines.length;y<target.height;y+=52)c.fillRect(32,y,656,1.2)
   }
  }
  strokes().forEach(s=>renderStroke(c,s))
 }
 function drawOverlay(){ctx.clearRect(0,0,WIDTH,canvas.height);if(active)renderStroke(ctx,active)}
 function fit(){
  const width=Math.max(100,scroller.clientWidth-(full?24:24)),fitWidth=Math.min(width,note.layoutVersion===2?(full?760:680):(full?600:540))
  const w=Math.round(fitWidth*zoom);sheet.style.width=w+'px';sheet.style.height=Math.round(w*height()/WIDTH)+'px'
 }
 const safeSave=()=>{save();indicator.textContent='자동 저장됨'}
 const fullscreenBtn=btn('.ink-head','전체화면',()=>toggleFull(), 'full')
 const dialog=document.createElement('dialog');dialog.className='duet-ink-dialog';dialog.setAttribute('aria-label','전체화면 필기')
 function toggleFull(){
  finish()
  if(full){dialog.close();return}
  const pos=scroller.scrollTop/Math.max(1,scroller.scrollHeight);document.body.append(dialog);dialog.append(workspace);full=true;fullscreenBtn.innerHTML=symbol('close')+'<span class="tool-label">닫기</span>';fullscreenBtn.setAttribute('aria-label','전체화면 닫기');fullscreenBtn.title='전체화면 닫기';dialog.showModal();watchDialog();fit();scroller.scrollTop=pos*scroller.scrollHeight
 }
 let dialogObserver
 function watchDialog(){
  dialogObserver=new MutationObserver(()=>{if(!host.isConnected){dialogObserver.disconnect();dialog.close()}})
  dialogObserver.observe(document.getElementById('app')||document.body,{childList:true,subtree:true})
 }
 dialog.addEventListener('close',()=>{dialogObserver?.disconnect();finish();const pos=scroller.scrollTop/Math.max(1,scroller.scrollHeight);full=false;if(host.isConnected)host.append(workspace);dialog.remove();fullscreenBtn.innerHTML=symbol('full')+'<span class="tool-label">전체화면</span>';fullscreenBtn.setAttribute('aria-label','전체화면');fullscreenBtn.title='전체화면';fit();scroller.scrollTop=pos*scroller.scrollHeight})
 const toolButtons={}
 for(const [n,label] of [['hand','이동'],['pencil','연필'],['pen','펜'],['highlight','형광펜'],['erase','지우개']])toolButtons[n]=btn('.ink-tools',label,()=>tool(n),n)
 sep('.ink-tools')
 const undoBtn=btn('.ink-tools','취소',()=>restore('undo'),'undo'),redoBtn=btn('.ink-tools','복구',()=>restore('redo'),'redo')
 sep('.ink-tools')
 const modeBtn=btn('.ink-tools','',()=>{finish();pencil=!pencil;try{localStorage.setItem('duet:pencil',JSON.stringify(pencil))}catch{}tool(mode==='hand'?'pencil':mode)})
 const zoomBtn=btn('.ink-footer','−',()=>setZoom(zoom-.25))
 const zoomLabel=btn('.ink-footer','100%',()=>setZoom(1));zoomLabel.title='화면에 맞추기';zoomLabel.setAttribute('aria-label','확대 100% · 화면 맞춤')
 btn('.ink-footer','＋',()=>setZoom(zoom+.25))
 sep('.ink-footer')
 const prev=btn('.ink-footer','‹ 이전',()=>go(page-1))
 const counter=document.createElement('span');counter.className='ink-page-label';$('.ink-footer').append(counter)
 const next=btn('.ink-footer','다음 ›',()=>go(page+1))
 btn('.ink-footer','＋ 새 장',()=>{finish();page=note.pages.push([])-1;history.reset();refresh();safeSave()})
 const paperType=btn('.ink-footer','줄',()=>{finish();const options=['줄','모눈','무지'],current=note.paperStyle?.[page]||'줄';(note.paperStyle??={})[page]=options[(options.indexOf(current)+1)%3];paperType.textContent=note.paperStyle[page];paperType.setAttribute('aria-label','용지: '+paperType.textContent+' · 변경');draw();safeSave()})
 paperType.title='용지 변경: 줄 → 모눈 → 무지'
 const push=document.createElement('span');push.className='push';$('.ink-footer').append(push)
 const noteBtn=btn('.ink-footer','AI · 내보내기',()=>{$('.ink-note-panel').hidden=!$('.ink-note-panel').hidden;noteBtn.setAttribute('aria-expanded',String(!$('.ink-note-panel').hidden))})
 noteBtn.setAttribute('aria-expanded','false')
 function setZoom(n){finish();zoom=clamp(n,.75,2.5);zoomLabel.textContent=Math.round(zoom*100)+'%';zoomLabel.setAttribute('aria-label','확대 '+zoomLabel.textContent+' · 화면 맞춤');fit()}
 function go(i){if(i<0||i>=note.pages.length)return;finish();page=i;history.reset();refresh();safeSave()}
 function updateHistory(){undoBtn.disabled=!history.canUndo;redoBtn.disabled=!history.canRedo}
 function restore(n){finish();const restored=history[n](strokes());if(restored){note.pages[page]=restored;draw();safeSave()}updateHistory()}
 function tool(n){
  finish();mode=n;canvas.style.touchAction=n==='hand'||pencil?'pan-x pan-y':'none';canvas.style.cursor=n==='hand'?'grab':'crosshair'
  for(const [k,b] of Object.entries(toolButtons))b.setAttribute('aria-pressed',String(n===k))
  modeBtn.textContent=pencil?'펜슬 전용':'손가락 허용';modeBtn.setAttribute('aria-label',modeBtn.textContent);modeBtn.setAttribute('aria-pressed',String(pencil))
  $('.ink-options').replaceChildren()
  if(n==='pen'||n==='pencil'||n==='highlight'){
   const mark=n==='highlight',graphite=n==='pencil',list=mark?highlights:graphite?[['#343534','흑연'],...palette.slice(1)]:palette
   list.forEach(([color,label],i)=>{const b=btn('.ink-options',label,()=>{if(mark)markColor=i;else if(graphite)pencilColor=i;else penColor=i;tool(n)});b.innerHTML='<span class="swatch" style="background:'+color+'"></span>';b.setAttribute('aria-pressed',String(i===(mark?markColor:graphite?pencilColor:penColor)))})
   sep('.ink-options')
   const widths=mark?[16,24,38]:graphite?[1.5,3,5,8]:[2.2,3.8,6,10]
   for(const w of widths){const b=btn('.ink-options',mark?(w===16?'얇게':w===24?'보통':'굵게'):graphite?String(w):w===2.2?'0.4':w===3.8?'0.7':w===6?'1.0':'1.7',()=>{if(mark)markWidth=w;else if(graphite)pencilWidth=w;else penWidth=w;tool(n)});b.setAttribute('aria-pressed',String(w===(mark?markWidth:graphite?pencilWidth:penWidth)))}
  }else{const span=document.createElement('small');span.textContent=n==='erase'?'획 전체를 지웁니다 · 취소로 복원':'손가락으로 페이지 이동';$('.ink-options').append(span)}
 }
 function refresh(){
  note.page=page;paper.width=canvas.width=WIDTH;paper.height=canvas.height=height();draw();drawOverlay();fit();scroller.scrollTop=0;scroller.scrollLeft=0
  counter.textContent=(page?'풀이 '+page:'교재')+' · '+(page+1)+'/'+note.pages.length;prev.disabled=page===0;next.disabled=page>=note.pages.length-1;paperType.hidden=!page;paperType.style.display=page?'':'none';paperType.textContent=note.paperStyle?.[page]||'줄';paperType.setAttribute('aria-label','용지: '+paperType.textContent+' · 변경');updateHistory()
  area.value=note.transcripts?.[page]||'';status.textContent='';$('.history').replaceChildren()
  for(const item of note.history||[])if(item.page===page){const p=document.createElement('p');p.textContent=item.at+'\n'+item.text;$('.history').append(p)}
 }
 function point(ev){
  const x=clamp(Math.round((ev.clientX-rect.left)*WIDTH/rect.width),0,WIDTH),y=clamp(Math.round((ev.clientY-rect.top)*canvas.height/rect.height),0,canvas.height)
  if(mode==='erase'){
   const list=strokes(),i=list.findLastIndex(s=>hitStroke(s,x,y,16/zoom,note.strokeStyles))
   if(i>=0){if(!changed)history.push(list);list.splice(i,1);changed=true;draw();updateHistory()}return
  }
  if(!active)return
  const pressure=ev.pointerType==='pen'&&ev.pressure>0?ev.pressure:ev.force>0&&ev.touchType==='stylus'?ev.force:.5
  const p=active.points,last=p.at(-1)
  if(last&&last[0]===x&&last[1]===y)return
  p.push([x,y,Math.round(clamp(pressure,0,1)*100)/100]);indicator.textContent='필기 중'
  if(active.kind==='highlight')drawOverlay()
  else if(active.kind==='pencil')graphiteSegment(ctx,active.color,active.width,p[Math.max(0,p.length-2)],p.at(-1),p.length-1)
  else if(p.length===1)renderStroke(ctx,active)
  else renderStroke(ctx,{...active,points:p.slice(-2)})
 }
 function start(id,ev){
  pointer=id;rect=canvas.getBoundingClientRect();changed=false
  if(mode!=='erase')active={kind:mode,color:mode==='pencil'?(pencilColor===0?'#343534':palette[pencilColor][0]):mode==='pen'?palette[penColor][0]:highlights[markColor][0],width:mode==='pencil'?pencilWidth:mode==='pen'?penWidth:markWidth,points:[]}
  point(ev)
 }
 function finish(){
  if(pointer===null)return;pointer=null
  if(active?.points.length){history.push(strokes());strokes().push(packStroke(active,note.strokeStyles??={}));changed=true}
  active=null;drawOverlay();if(changed){draw();safeSave()}updateHistory();changed=false
 }
 for(const type of ['touchstart','touchmove','touchend','touchcancel']){
  canvas.addEventListener(type,ev=>{
   if(mode==='hand')return
   for(const t of Array.from(ev.changedTouches)){
    if(t.touchType!=='stylus')continue
    if(ev.cancelable)ev.preventDefault()
    const id='stylus'+t.identifier
    if(type==='touchstart'&&pointer===null)start(id,t)
    else if(pointer===id){if(type==='touchmove')point(t);else finish()}
   }
  },{passive:false})
 }
 const cancelCallout=ev=>{if(ev.cancelable)ev.preventDefault();const s=window.getSelection?.();if(s?.rangeCount)s.removeAllRanges()}
 for(const name of ['contextmenu','selectstart','dragstart','dblclick'])sheet.addEventListener(name,cancelCallout,{passive:false,capture:true})
 canvas.oncontextmenu=cancelCallout
 canvas.onpointerdown=ev=>{
  if(mode==='hand'||pointer!==null||(pencil&&ev.pointerType==='touch')||ev.button!==0)return
  ev.preventDefault();try{canvas.setPointerCapture(ev.pointerId)}catch{}start(ev.pointerId,ev)
 }
 canvas.onpointermove=ev=>{if(pointer!==ev.pointerId)return;const samples=ev.getCoalescedEvents?.();if(samples?.length)for(const e of samples)point(e);else point(ev)}
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=ev=>{if(pointer!==ev.pointerId)return;if(ev.type==='pointerup')point(ev);finish()}
 area.oninput=()=>{(note.transcripts??={})[page]=area.value;safeSave()}
 btn('.inkactions','PNG 저장',()=>{finish();const a=document.createElement('a');a.href=paper.toDataURL();a.download=title+'-'+page+'.png';a.click()})
 const ai=btn('.inkactions','필기 읽기 · AI',async()=>{
  finish();if(!strokes().length){status.textContent='먼저 필기를 남겨주세요.';return}
  if(!read){status.textContent='AI 판독은 로그인 후 사용할 수 있어요.';return}
  const img=paper.cloneNode();draw(img,true);const i=page;ai.disabled=true;status.textContent='이 장의 손글씨를 읽는 중…'
  try{const text=await read(img.toDataURL().split(',')[1]);(note.history??=[]).unshift({at:new Date().toLocaleString('ko-KR'),page:i,text});const prior=note.transcripts?.[i];if(!prior)(note.transcripts??={})[i]=text;safeSave();if(page===i){area.value=note.transcripts[i]||'';const p=document.createElement('p');p.textContent=note.history[0].at+'\n'+text;$('.history').prepend(p);status.textContent=prior?'수정본 보존 · 새 결과는 판독 이력에 저장됨':'판독 완료 · 수식과 [?]를 확인하세요.';if(prior)$('details').open=true}}catch{status.textContent='판독 실패 · 원본은 유지됩니다.'}finally{ai.disabled=false}
 })
 if('ResizeObserver'in window){const observer=new ResizeObserver(()=>{if(!host.isConnected&&!dialog.isConnected){observer.disconnect();return}if(!pointer)fit()});observer.observe(scroller)}
 refresh();tool(mode)
}
