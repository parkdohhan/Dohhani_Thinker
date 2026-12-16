import {math,philosophy,chapter,correct,lab} from './foundations.js'
const links=[
[['Boyd & Vandenberghe · VMLS 1–5장','https://web.stanford.edu/~boyd/vmls/vmls.pdf'],['MIT 18.06SC · 기저와 정사영','https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/']],
[['러셀 · The Problems of Philosophy XV','https://www.gutenberg.org/cache/epub/5827/pg5827-images.html'],['IEP · Argument','https://iep.utm.edu/argument/'],['SEP · 소크라테스 이전 철학','https://plato.stanford.edu/entries/presocratics/']]]
export function reader(id,r,folio,esc){
 if(!['M01','P01'].includes(id))return ''
 const rows=id==='M01'?math:philosophy
 const d=r.course??={i:0,work:{}},i=d.i,c=chapter(id,i),w=d.work[i]??={a:[],checked:[]}
 const completed=Object.values(d.work).filter(v=>v.done).length
 const para=t=>'<p>'+esc(t)+'</p>'
 const ink=p=>folio('book_'+i+'_'+p)
 return '<section class="reader" id="reader"><div class="line"><div class="eyebrow">FOUNDATIONS · '+id+'</div><small>자가 검토 '+completed+' / '+rows.length+'</small></div>'+
 '<label>강의 목차<select id="contents">'+rows.map((row,j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+(d.work[j]?.done?'✓ ':'')+(j+1)+' · '+row[0]+'</option>').join('')+'</select></label>'+
 '<header><small>'+c.term+'</small><h2>'+c.title+'</h2></header><div class="opening">'+para(c.lead)+'</div>'+para(c.body)+ink('a')+
 '<h3>'+(c.m?'직접 따라 풀기':'논증을 따라 읽기')+'</h3>'+para(c.worked)+'<div class="sidecase">'+para(c.caseStudy)+'</div>'+ink('b')+
 (c.m&&lab(i,1)?'<section class="play"><label>'+lab(i,1)[0]+' <output id="factor"></output><input type="range" id="dial" min="'+(i===14?.5:-4)+'" max="4" step="0.5" value="'+(w.k??1)+'"></label><canvas width="640" height="380" aria-label="좌표 실험"></canvas><output id="measure"></output><small>파랑 A · 빨강 B · 점선은 두 끝점을 잇는 선</small></section>':'')+
 '<details><summary>함께 읽을 자료</summary>'+links[c.m?0:1].map(([n,url])=>'<p><a target="_blank" rel="noopener noreferrer" href="'+url+'">'+n+' ↗</a></p>').join('')+'<small>본 강의는 직접 작성한 해설과 연습 문제입니다. 철학 5절의 첫 문장은 러셀 원문입니다.</small></details>'+
 '<h3>혼자 풀어보기</h3>'+ink('q')+(c.m?'<small>수치 답은 소수 셋째 자리까지 · 서술은 해설과 직접 대조</small>':'')+
 c.tasks.map(([q,h,n],j)=>'<section class="exercise"><label>'+['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][j]+'　'+esc(q)+(n==null?'<textarea data-task="'+j+'" placeholder="내 논증 또는 필기한 풀이의 핵심">'+esc(w.a[j])+'</textarea>':'<input data-task="'+j+'" value="'+esc(w.a[j])+'">')+'</label><button data-review="'+j+'">'+(n==null?'내 답과 해설 비교':'검산')+'</button><output class="solution">'+(w.checked[j]?esc(h):'')+'</output></section>').join('')+
 '<div role="status" id="reviewStatus">'+(w.done?'자가 검토 완료':'')+'</div><button id="reviewed">이 절 검토 완료 표시</button><div class="line"><button id="prevChapter" '+(!i?'disabled':'')+'>← 이전</button><button class="primary" id="nextChapter">'+(i===rows.length-1?'종합 과제로 ↓':'다음 절 →')+'</button></div></section><hr><h2>종합 과제</h2>'
}
export function wire(id,r,save,render){
 const host=document.querySelector('#reader')
 if(!host)return
 const $=s=>host.querySelector(s),d=r.course,i=d.i,w=d.work[i],c=chapter(id,i)
 const go=j=>{if(j===(c.m?math:philosophy).length){document.querySelector('.seminar').scrollIntoView();return}
 d.i=j;save();render();const target=document.querySelector('#reader');const parent=target.closest('details');if(parent)parent.open=true;target.scrollIntoView()}
 $('#contents').onchange=e=>go(+e.target.value)
 $('#prevChapter').onclick=()=>go(i-1)
 $('#nextChapter').onclick=()=>go(i+1)
 const status=$('#reviewStatus')
 c.tasks.forEach(([q,h,n],j)=>{
  const a=$('[data-task="'+j+'"]'),b=$('[data-review="'+j+'"]'),out=b.nextElementSibling
  a.oninput=()=>{w.a[j]=a.value;w.checked[j]=false;w.done=false;out.textContent='';status.textContent='';save()}
  b.onclick=()=>{
   if(!a.value.trim()){out.textContent='먼저 네 답을 적어보자.';return}
   if(n!=null&&!correct(a.value,n)){out.textContent='다시 계산해 보자. '+h;return}
   w.checked[j]=true;out.textContent=(n==null?'비교 기준 · ':'수치 일치 · ')+h;save()
  }
 })
 $('#reviewed').onclick=()=>{
  const left=c.tasks.flatMap((_,j)=>w.checked[j]?[]:[j+1])
  if(left.length){status.textContent='검산 또는 해설 대조가 남은 문항 · '+left.join(', ');return}
  w.done=true;save();go(i);document.querySelector('#reviewStatus').scrollIntoView({block:'center'})
 }
 const slider=$('#dial')
 if(!slider)return
 function draw(){
  const k=Number(slider.value),[,a,b,desc]=lab(i,k),ctx=$('canvas').getContext('2d')
  $('#measure').textContent=desc;$('#factor').textContent=k
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,320,190)
  const s=Math.min(142/Math.max(5,Math.abs(a[0]),Math.abs(b[0])),79/Math.max(4,Math.abs(a[1]),Math.abs(b[1])))
  const xy=([x,y])=>[160+x*s,95-y*s]
  function line(p,q,color,width=1){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(...xy(p));ctx.lineTo(...xy(q));ctx.stroke()}
  for(let j=-16;j<=16;j++){line([j,-16],[j,16],j?'#e1e4dd':'#969e98');line([-16,j],[16,j],j?'#e1e4dd':'#969e98')}
  ctx.setLineDash([4,4]);line(a,b,'#505d56');ctx.setLineDash([])
  ;[a,b].forEach((p,j)=>{const color=j?'#b44330':'#245891';if(i!==0)line([0,0],p,color,2.4)
   const [x,y]=xy(p);ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill();ctx.fillText((j?'B':'A')+' ('+p.join(', ')+')',Math.min(248,x+6),y+(j?12:-7))})
 }
 slider.oninput=draw;slider.onchange=()=>{w.k=+slider.value;save()};draw()
}
