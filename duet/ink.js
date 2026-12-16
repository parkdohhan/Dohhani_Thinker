export function notebook(host,r,key,title,text,save,read){
 const notes=r.ink??={}
 const note=notes[key]??={title,text,pages:[[]]}
 let page=note.page||0,mode=0,active=null,redo=[]
 const colors=['','#154fa3','#c13226','rgba(255,192,0,.38)']
 host.innerHTML='<div class="inkbar"></div><canvas aria-label="교재와 손글씨"></canvas><div class="inkpages"></div><small>이동 모드로 스크롤 · 획마다 자동 저장</small><div class="inkactions"></div><output aria-live="polite"></output><label>필기 판독문 · 수정 가능<textarea placeholder="직접 입력하거나 AI로 읽기"></textarea></label><details><summary>AI 판독 이력</summary><div class="history"></div></details>'
 const $=s=>host.querySelector(s),canvas=$('canvas'),area=$('textarea'),status=$('output')
 const btn=(where,name,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;$(where).append(b);return b}
 const lines=[]
 for(const p of note.text.split('\n')){
  let line=''
  for(const c of p){const ctx=canvas.getContext('2d');ctx.font='17px sans-serif'
   if(ctx.measureText(line+c).width>316){lines.push(line);line=''}line+=c}
  lines.push(line,'')
 }
 note.lines??=lines
 const strokes=()=>note.pages[page]
 function stroke(ctx,[color,...pts]){
  ctx.strokeStyle=colors[color];ctx.lineWidth=color===3?12:1.9;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath()
  ctx.moveTo(pts[0]/2,pts[1]/2);ctx.lineTo(pts[0]/2+.01,pts[1]/2)
  for(let j=2;j<pts.length;j+=2)ctx.lineTo(pts[j]/2,pts[j+1]/2)
  ctx.stroke()
 }
 function draw(target=canvas,plain=false){
  const ctx=target.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#fffefa';ctx.fillRect(0,0,360,target.height/2)
  if(!plain){ctx.fillStyle='#253539';ctx.font='17px sans-serif'
   if(!page)note.lines.forEach((l,i)=>ctx.fillText(l,20,32+30*i,320))
   ctx.fillStyle='#d9dedc';for(let y=page?28:48+30*note.lines.length;y<target.height/2;y+=26)ctx.fillRect(16,y,328,.6)}
  strokes().forEach(s=>stroke(ctx,s));if(active)stroke(ctx,active)
 }
 function refresh(){
  note.page=page;canvas.width=720;canvas.height=page?1040:2*(320+30*note.lines.length);draw()
  $('.inkpages').replaceChildren()
  note.pages.forEach((p,i)=>btn('.inkpages',i?'풀이 '+i:'교재',()=>{page=i;redo=[];refresh()}).classList.toggle('active',i===page))
  btn('.inkpages','＋ 새 장',()=>{page=note.pages.push([])-1;redo=[];refresh();save()})
  area.value=note.transcripts?.[page]||'';status.textContent=''
  $('.history').replaceChildren()
  for(const item of note.history||[])if(item.page===page){const p=document.createElement('p');p.textContent=item.at+'\n'+item.text;$('.history').append(p)}
 }
 function tool(i){mode=i;canvas.style.touchAction=i?'none':'pan-y';canvas.style.cursor=i?'crosshair':'auto';[...$('.inkbar').children].forEach((b,j)=>b.classList.toggle('active',i===j))}
 ;['이동','펜','빨강','형광펜','획 지우기'].forEach((n,i)=>btn('.inkbar',n,()=>tool(i)))
 btn('.inkbar','↶ 취소',()=>{if(strokes().length){redo.push(strokes().pop());draw();save()}})
 btn('.inkbar','↷ 복구',()=>{if(redo.length){strokes().push(redo.pop());draw();save()}})
 let pointer
 function point(ev){
  const rect=canvas.getBoundingClientRect(),x=Math.round((ev.clientX-rect.left)*720/rect.width),y=Math.round((ev.clientY-rect.top)*canvas.height/rect.height)
  if(mode===4){const list=strokes(),i=list.findLastIndex(s=>s.some((v,j)=>j%2&&Math.hypot(v-x,s[j+1]-y)<20))
   if(i>=0){redo.push(list.splice(i,1)[0]);draw()}return}
  if(active.length===1||Math.hypot(x-active.at(-2),y-active.at(-1))>=2)active.push(x,y)
 }
 canvas.onpointerdown=ev=>{if(!mode||pointer!=null)return;ev.preventDefault();pointer=ev.pointerId;canvas.setPointerCapture(pointer);if(mode!==4){active=[mode];redo=[]}point(ev);draw()}
 canvas.onpointermove=ev=>{if(pointer!==ev.pointerId)return;point(ev);draw()}
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=ev=>{if(pointer!==ev.pointerId)return;pointer=null;if(active)strokes().push(active);active=null;draw();save()}
 area.oninput=()=>{(note.transcripts??={})[page]=area.value;save()}
 btn('.inkactions','PNG 저장',()=>{let a=document.createElement('a');a.href=canvas.toDataURL();a.download=title+'-'+page+'.png';a.click()})
 const ai=btn('.inkactions','필기 읽기 · Claude',async()=>{
  if(!strokes().length){status.textContent='먼저 필기를 남겨주세요.';return}
  if(!read){status.textContent='AI 판독은 로그인 후 사용할 수 있어요.';return}
  const img=canvas.cloneNode();draw(img,true);const i=page
  ai.disabled=true;status.textContent='이 장의 손글씨를 읽는 중…'
  try{const text=await read(img.toDataURL().split(',')[1])
   ;(note.history??=[]).unshift({at:new Date().toLocaleString('ko-KR'),page:i,text})
   const prior=note.transcripts?.[i]
   if(!prior)(note.transcripts??={})[i]=text
   save();refresh();status.textContent=prior?'수정본 보존 · 새 결과는 AI 판독 이력에 저장됨':'판독 완료 · 수식과 [?]를 확인하세요.'
   if(prior)$('details').open=true
  }catch{status.textContent='판독 실패 · 원본은 유지됩니다. 연결과 로그인을 확인하세요.'}finally{ai.disabled=false}
 })
 refresh();tool(0)
}
