/* Diary: monthly calendar, goal notebook, weekly overview and two-page daily note. */
(function () {
  "use strict";
  const C=window.PILSA_DIARY_CORE;
  let api,root,nav={kind:"month",date:C.today()},goalPage=1,dayPage=1,pen="ink";
  let stroke=null,canvas=null,ctx=null,canvasObserver=null,lastSignature="";
  const WEEK=["월","화","수","목","금","토","일"];
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const get=()=>api.getDiary();
  const monthOf=d=>d.slice(0,7);
  const monthLabel=m=>Number(m.slice(0,4))+"년 "+Number(m.slice(5,7))+"월";
  const dayLabel=d=>Number(d.slice(5,7))+"월 "+Number(d.slice(8))+"일";
  const today=()=>C.today();
  const dayData=d=>get().days[d]||C.blankDay();
  const goalData=id=>Object.hasOwn(get().goals,id)?get().goals[id]:null;
  const signature=()=>JSON.stringify(get());
  const commit=()=>{api.save();lastSignature=signature();};
  const icon=(path)=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
  const chevron=(direction)=>icon(direction==="prev"?'<path d="m15 18-6-6 6-6"/>':'<path d="m9 18 6-6-6-6"/>');
  const btn=(act,label,cls="",extra="")=>`<button type="button" class="di-btn ${cls}" data-di-act="${act}" ${extra}>${label}</button>`;
  function go(kind,value,page=1) { api.go("#diary/"+kind+"/"+encodeURIComponent(value)+(kind==="day"||kind==="goal"?"/"+page:"")); }
  function route(args=[]) {
    const kind=args[0],v=args[1];
    if(kind==="day"&&C.validDay(v)){nav={kind,date:v};dayPage=args[2]==="2"?2:1;}
    else if(kind==="week"&&C.validDay(v))nav={kind,date:C.weekStart(v)};
    else if(kind==="goal"&&C.validId(v)&&goalData(v)&&!goalData(v).deleted){nav={kind,id:v,date:goalData(v).month+"-01"};goalPage=args[2]==="2"?2:1;}
    else {const m=kind==="month"&&C.validMonth(v)?v:monthOf(today());nav={kind:"month",date:m+"-01"};}
    render();
  }
  function tabs() {
    const d=nav.date,m=monthOf(d);
    const active=nav.kind==="goal"?"month":nav.kind;
    return `<div class="di-top"><div class="di-brand">다이어리</div><nav class="di-tabs" aria-label="다이어리 보기">${[["month","월간"],["week","위클리"],["day","데일리"]].map(([k,label])=>btn("tab",label,active===k?"is-on":"",`data-kind="${k}" ${active===k?'aria-current="page"':''}`)).join("")}</nav><span class="di-save" role="status">자동 저장</span></div>`;
  }
  function dateHeader(title,sub,kind) {
    return `<header class="di-head"><div><p class="di-kicker">${esc(sub)}</p><h1>${esc(title)}</h1></div><div class="di-nav">${btn("prev",chevron("prev"),"di-square",'aria-label="이전 '+kind+'"')}${btn("today","오늘")}${btn("next",chevron("next"),"di-square",'aria-label="다음 '+kind+'"')}</div></header>`;
  }
  function calendarPreview(d) {
    const rec=get().days[d];if(!rec)return "";
    const list=rec.schedule.filter(x=>x.trim());
    return list.slice(0,2).map(s=>`<span class="di-event">${esc(s)}</span>`).join("")+(list.length>2?`<span class="di-more">+${list.length-2}개</span>`:"")+(C.hasNotes(rec)?'<span class="di-mark" title="기록 있음">·</span>':"");
  }
  function renderMonth() {
    const m=monthOf(nav.date), goals=Object.entries(get().goals).filter(([,g])=>g.month===m&&!g.deleted).sort((a,b)=>a[1].createdAt.localeCompare(b[1].createdAt));
    return dateHeader(monthLabel(m),"MONTHLY · 월간 달력","달")+`<div class="di-paper di-month"><div class="di-month-grid di-weekday">${WEEK.map((w,i)=>`<div class="${i===6?"di-sunday":i===5?"di-saturday":""}">${w}</div>`).join("")}</div><div class="di-month-grid">${C.monthCells(m).map(d=>`<button type="button" class="di-date ${monthOf(d)!==m?"di-out":""} ${d===today()?"di-today":""}" data-di-act="day" data-date="${d}" aria-label="${esc(d)} 데일리 노트"><span class="di-num">${Number(d.slice(8))}</span><span class="di-preview">${calendarPreview(d)}</span></button>`).join("")}</div><section class="di-goals"><div class="di-section-head"><h2>월별 목표</h2><span>${goals.length}개</span></div><div class="di-goal-list">${goals.map(([id,g])=>`<button type="button" class="di-goal-card" data-di-act="goal" data-id="${esc(id)}"><span class="di-goal-icon">${icon('<path d="M6 3h12v18H6zM9 7h6M9 11h6M9 15h4"/>')}</span><span>${esc(g.title||"제목 없는 목표")}</span>${chevron("next")}</button>`).join("")}</div><form class="di-add-goal"><input name="title" aria-label="새 월별 목표" placeholder="이번 달의 목표를 적어 보세요" required maxlength="200" autocomplete="off"><button class="di-btn di-primary" type="submit">목표 추가</button></form></section></div>`;
  }
  function renderWeek() {
    const start=C.weekStart(nav.date),end=C.shiftDay(start,6);
    return dateHeader(dayLabel(start)+" – "+dayLabel(end),start.slice(0,4)+" · WEEKLY","주")+`<div class="di-paper di-week-grid">${WEEK.map((w,i)=>{const d=C.shiftDay(start,i),rec=dayData(d),sched=rec.schedule.filter(x=>x.trim());const validTasks=rec.tasks.filter(t=>t.text.trim());return `<button type="button" class="di-week-day ${d===today()?"di-today":""}" data-di-act="day" data-date="${d}"><span class="di-week-head"><span>${w}</span><strong>${Number(d.slice(8))}</strong></span><span class="di-week-events">${sched.length?sched.map(s=>`<span class="di-week-event">${esc(s)}</span>`).join(""):'<span class="di-muted">일정 없음</span>'}</span><span class="di-week-foot">${validTasks.length?`할 일 ${validTasks.filter(t=>t.done).length}/${validTasks.length}`:"데일리 노트"}${C.hasNotes(rec)?" · 기록 있음":""}</span></button>`;}).join("")}</div>`;
  }
  const healthFields=[["sleep","수면","시간 / 수면 상태"],["meal","밥","식사 기록"],["exercise","운동","운동 기록"],["mood","감정","오늘의 감정"],["lowMood","우울감","느낀 정도"]];
  function pageTabs(page,one,two) {return `<div class="di-pages" role="group" aria-label="노트 페이지">${btn("page",one,page===1?"is-on":"",'data-page="1" '+(page===1?'aria-current="page"':""))}${btn("page",two,page===2?"is-on":"",'data-page="2" '+(page===2?'aria-current="page"':""))}</div>`;}
  function lines(values,type,placeholders) {return `<div class="di-lined">${values.map((v,i)=>`<textarea class="di-lines" data-di-field="${type}" data-i="${i}" aria-label="${esc(placeholders[i])}" placeholder="${esc(placeholders[i])}" spellcheck="false">
${esc(v)}</textarea>`).join("")}</div>`;}
  function dailyPage1(rec) {
    const filled=rec.tasks.filter(t=>t.text.trim()),done=filled.filter(t=>t.done).length;
    const split=Math.ceil(rec.tasks.length/2);
    const row=(t,i)=>`<div class="di-task ${t.done?"is-done":""}"><input type="checkbox" data-di-field="done" data-i="${i}" aria-label="할 일 ${i+1} 완료" ${t.done?"checked":""}><input type="text" data-di-field="task" data-i="${i}" placeholder="할 일" aria-label="할 일 ${i+1}" value="${esc(t.text)}"></div>`;
    return `<section class="di-health"><div class="di-section-head"><h2>정신상태 확인표</h2></div><div class="di-health-grid">${healthFields.map(([k,label,ph])=>`<label><span>${label}</span><input data-di-field="health" data-k="${k}" value="${esc(rec.health[k])}" placeholder="${ph}"></label>`).join("")}</div></section><section class="di-schedule"><div class="di-section-head"><h2>오늘의 일정</h2>${btn("add-schedule","+ 일정","di-small")}</div><div class="di-schedule-list">${rec.schedule.map((s,i)=>`<div class="di-schedule-row"><span>${i+1}.</span><input data-di-field="schedule" data-i="${i}" aria-label="일정 ${i+1}" placeholder="일정 입력" value="${esc(s)}">${btn("remove-schedule","×","di-remove",`data-i="${i}" aria-label="일정 ${i+1} 삭제"`)}</div>`).join("")}</div></section><section class="di-checklist"><div class="di-section-head"><h2>오늘 할 것</h2><div class="di-inline"><span id="di-progress">${done}/${filled.length} 완료</span>${btn("add-task","+ 할 일","di-small")}</div></div><div class="di-task-grid"><div>${rec.tasks.slice(0,split).map(row).join("")}</div><div>${rec.tasks.slice(split).map((t,i)=>row(t,i+split)).join("")}</div></div></section>`;
  }
  function renderDay() {
    const d=nav.date,rec=dayData(d),w=WEEK[(C.date(d).getDay()+6)%7];
    return dateHeader(dayLabel(d)+" "+w+"요일",d.slice(0,4)+" · DAILY","날")+`<div class="di-page-tools">${btn("week-back","위클리 보기")}${pageTabs(dayPage,"일정 · 체크리스트","일기")}</div><div class="di-paper di-daily">${dayPage===1?dailyPage1(rec):`<div class="di-section-head"><h2>일기</h2></div>${lines(rec.journal,"journal",["오늘의 기록","이어서 쓰기"])}`}</div>`;
  }
  function renderGoal() {
    const g=goalData(nav.id);
    if(!g||g.deleted)return renderMonth();
    return `<header class="di-head"><div class="di-goal-title"><p class="di-kicker">${esc(monthLabel(g.month))} · 월별 목표</p><input data-di-field="goal-title" aria-label="목표 제목" value="${esc(g.title)}" placeholder="목표 제목"></div><div class="di-nav">${btn("month-back","월간 보기")}${btn("delete-goal","삭제","di-danger")}</div></header><div class="di-page-tools">${pageTabs(goalPage,"브레인스토밍","실행 노트")}</div><div class="di-paper di-goal-paper">${goalPage===1?`<div class="di-section-head"><h2>브레인스토밍</h2><div class="di-penbar" role="group" aria-label="그리기 도구">${["ink","blue","red"].map(c=>`<button type="button" class="di-pen ${pen===c?"is-on":""}" data-di-act="pen" data-color="${c}" aria-label="${({ink:"기본 펜",blue:"파란 펜",red:"빨간 펜"})[c]}" aria-pressed="${pen===c}"><span class="di-ink-${c}"></span></button>`).join("")}${btn("undo","실행 취소","di-small")}${btn("clear","그림 지우기","di-small")}</div></div><div class="di-canvas-wrap"><canvas class="di-canvas" aria-label="브레인스토밍 도화지 — 마우스, 손가락, 펜으로 그리기"></canvas></div><textarea class="di-brain-text" data-di-field="brainstorm" aria-label="브레인스토밍 텍스트" placeholder="텍스트 메모 (선택)">
${esc(g.brainstorm)}</textarea>`:`<div class="di-section-head"><h2>실행을 위한 줄노트</h2></div>${lines(g.notes,"goal-notes",["실행 계획","이어서 쓰기"])}`}</div>`;
  }
  function render() {
    if(!root)return;
    if(canvasObserver){canvasObserver.disconnect();canvasObserver=null;} canvas=null;ctx=null;stroke=null;
    root.innerHTML=tabs()+`<div class="di-content">${nav.kind==="month"?renderMonth():nav.kind==="week"?renderWeek():nav.kind==="day"?renderDay():renderGoal()}</div>`;
    if(nav.kind==="goal"&&goalPage===1)mountCanvas();
    root.querySelectorAll(".di-lines").forEach(grow);
    lastSignature=signature();
  }
  function grow(el){el.style.height="";el.style.height=Math.max(el.scrollHeight+2,420)+"px";}
  function updateDay(fn){const data=get();const rec=data.days[nav.date]||C.blankDay();fn(rec);data.days[nav.date]=C.touch(rec);commit();}
  function updateGoal(fn){const rec=goalData(nav.id);if(!rec||rec.deleted)return;fn(rec);C.touch(rec);commit();}
  function progress(){const rec=dayData(nav.date);const tasks=rec.tasks.filter(t=>t.text.trim());const p=root.querySelector("#di-progress");if(p)p.textContent=tasks.filter(t=>t.done).length+"/"+tasks.length+" 완료";}
  function handleInput(e) {
    const el=e.target,field=el.dataset.diField,i=Number(el.dataset.i);if(!field)return;
    if(nav.kind==="day"){
      if(field==="health")updateDay(r=>r.health[el.dataset.k]=el.value);
      else if(field==="schedule")updateDay(r=>r.schedule[i]=el.value);
      else if(field==="task"){updateDay(r=>{r.tasks[i].text=el.value;if(!el.value.trim())r.tasks[i].done=false;});if(!el.value.trim()){const row=el.closest(".di-task");row.classList.remove("is-done");row.querySelector('[type="checkbox"]').checked=false;}progress();}
      else if(field==="done" && e.type==="change"){updateDay(r=>r.tasks[i].done=el.checked);el.closest(".di-task").classList.toggle("is-done",el.checked);progress();}
      else if(field==="journal"){updateDay(r=>r.journal[i]=el.value);grow(el);}
    } else if(nav.kind==="goal"){
      if(field==="goal-title")updateGoal(r=>r.title=el.value);
      else if(field==="brainstorm")updateGoal(r=>r.brainstorm=el.value);
      else if(field==="goal-notes"){updateGoal(r=>r.notes[i]=el.value);grow(el);}
    }
  }
  function handleClick(e){
    const b=e.target.closest("[data-di-act]");if(!b)return;
    const act=b.dataset.diAct,d=nav.date,m=monthOf(d);
    if(act==="tab"){const kind=b.dataset.kind;const anchor=(nav.kind==="month"||nav.kind==="goal")&&m===monthOf(today())?today():d;go(kind,kind==="month"?m:kind==="week"?C.weekStart(anchor):anchor);}
    else if(act==="today")go(nav.kind,nav.kind==="month"?monthOf(today()):nav.kind==="week"?C.weekStart(today()):today(),nav.kind==="day"?dayPage:1);
    else if(act==="prev"||act==="next"){const n=act==="prev"?-1:1;go(nav.kind,nav.kind==="month"?C.shiftMonth(m,n):C.shiftDay(d,n*(nav.kind==="week"?7:1)),nav.kind==="day"?dayPage:1);}
    else if(act==="day")go("day",b.dataset.date);
    else if(act==="goal")go("goal",b.dataset.id);
    else if(act==="week-back")go("week",C.weekStart(d));
    else if(act==="month-back")go("month",m);
    else if(act==="page")go(nav.kind,nav.kind==="day"?d:nav.id,Number(b.dataset.page));
    else if(act==="add-schedule"){updateDay(r=>r.schedule.push(""));render();root.querySelector('.di-schedule-row:last-child input')?.focus();}
    else if(act==="remove-schedule"){updateDay(r=>{r.schedule.splice(Number(b.dataset.i),1);if(!r.schedule.length)r.schedule.push("");});render();}
    else if(act==="add-task"){updateDay(r=>r.tasks.push({text:"",done:false}));render();root.querySelector('[data-di-field="task"][data-i="'+(dayData(d).tasks.length-1)+'"]')?.focus();}
    else if(act==="delete-goal"){if(confirm("이 목표와 두 페이지의 기록을 삭제할까요?")){updateGoal(r=>{r.deleted=true;r.title="";r.strokes=[];r.notes=["",""];r.brainstorm="";});go("month",m);}}
    else if(act==="pen"){pen=b.dataset.color;root.querySelectorAll(".di-pen").forEach(x=>{const on=x.dataset.color===pen;x.classList.toggle("is-on",on);x.setAttribute("aria-pressed",String(on));});}
    else if(act==="undo"){if(goalData(nav.id).strokes.length){updateGoal(r=>r.strokes.pop());redraw();}}
    else if(act==="clear"){if(goalData(nav.id).strokes.length&&confirm("도화지의 그림을 모두 지울까요?")){updateGoal(r=>r.strokes=[]);redraw();}}
  }
  function handleSubmit(e) {
    if(!e.target.matches(".di-add-goal"))return;e.preventDefault();
    const title=e.target.elements.title.value.trim();if(!title)return;
    const id=typeof crypto.randomUUID==="function"?crypto.randomUUID():("g-"+Date.now()+"-"+Math.random().toString(36).slice(2));
    const now=new Date().toISOString();
    get().goals[id]=C.normGoal({month:monthOf(nav.date),title,createdAt:now,updatedAt:now});commit();go("goal",id);
  }
  function colorFor(c){if(c==="red")return getComputedStyle(root).getPropertyValue("--wd-del-fg").trim()||"#a54343";if(c==="blue")return getComputedStyle(root).getPropertyValue("--color-text-info").trim()||"#315b9a";return getComputedStyle(root).getPropertyValue("--color-text-primary").trim()||"#211f1b";}
  function redraw(){if(!canvas||!ctx)return;const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);const strokes=[...(goalData(nav.id)?.strokes||[]),...(stroke?[stroke]:[])];
    strokes.forEach(s=>{if(!s.points.length)return;ctx.strokeStyle=ctx.fillStyle=colorFor(s.color);ctx.lineWidth=Math.max(2,Math.min(w,h)*.004);ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();const [x,y]=s.points[0];ctx.moveTo(x*w,y*h);for(const p of s.points.slice(1))ctx.lineTo(p[0]*w,p[1]*h);if(s.points.length===1){ctx.arc(x*w,y*h,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();}else ctx.stroke();});
  }
  function mountCanvas(){
    canvas=root.querySelector(".di-canvas");if(!canvas)return;ctx=canvas.getContext("2d");if(!ctx)return;
    const resize=()=>{if(!canvas)return;const b=canvas.getBoundingClientRect();if(b.width&&b.height){canvas.width=Math.round(b.width*devicePixelRatio);canvas.height=Math.round(b.height*devicePixelRatio);redraw();}};
    const point=e=>{const b=canvas.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))];};
    canvas.addEventListener("pointerdown",e=>{if(stroke||e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);stroke={color:pen,points:[point(e)],pointerId:e.pointerId};redraw();});
    canvas.addEventListener("pointermove",e=>{if(!stroke||stroke.pointerId!==e.pointerId)return;e.preventDefault();const src=e.getCoalescedEvents?.()||[e];for(const p of (src.length?src:[e]))stroke.points.push(point(p));redraw();});
    const end=e=>{if(!stroke||stroke.pointerId!==e.pointerId)return;const {color,points}=stroke;stroke=null;updateGoal(r=>r.strokes.push({color,points}));redraw();};
    canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);canvas.addEventListener("lostpointercapture",end);
    if(typeof ResizeObserver!=="undefined"){canvasObserver=new ResizeObserver(resize);canvasObserver.observe(canvas);}resize();
  }
  function mount(config){api=config;root=config.root;root.addEventListener("click",handleClick);root.addEventListener("input",handleInput);root.addEventListener("change",e=>{if(e.target.type==="checkbox")handleInput(e);});root.addEventListener("submit",handleSubmit);}
  window.PILSA_DIARY={mount,route,refreshIfIdle(args){const active=document.activeElement;if(root&&!root.hidden&&!stroke&&!(root.contains(active)&&/^(INPUT|TEXTAREA)$/.test(active.tagName))&&lastSignature!==signature())route(args);},clear(){if(canvasObserver)canvasObserver.disconnect();root.innerHTML="";canvas=null;ctx=null;stroke=null;lastSignature="";}};
})();
