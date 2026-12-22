/* Diary: monthly calendar, goal notebook, weekly overview and two-page daily note. */
(function () {
  "use strict";
  const C=window.DUET_DIARY_CORE;
  let api,root,nav={kind:"month",date:C.today()},goalPage=1,dayPage=1,pen="ink",tool="pencil",size=3,eraserSize=24,mouse=false,focus=false;
  let stroke=null,canvas=null,ctx=null,canvasObserver=null,lastSignature="";
  const WEEK=["월","화","수","목","금","토","일"];
  const GOAL_START="2026-12", GOAL_PERIOD="2026.12 – 2027.06";
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const get=()=>api.getDiary();
  const monthOf=d=>d.slice(0,7);
  const monthLabel=m=>Number(m.slice(0,4))+"년 "+Number(m.slice(5,7))+"월";
  const dayLabel=d=>Number(d.slice(5,7))+"월 "+Number(d.slice(8))+"일";
  const today=()=>C.today();
  const dayData=d=>get().days[d]||C.blankDay();
  const goalData=id=>Object.hasOwn(get().goals,id)?get().goals[id]:null;
  const signature=()=>get();
  const commit=()=>{const ok=api.save();lastSignature=signature();const status=root.querySelector(".di-save");if(status)status.textContent=ok===false?"저장 실패 · 백업 필요":"기기에 저장됨";};
  const icon=(path)=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
  const chevron=(direction)=>icon(direction==="prev"?'<path d="m15 18-6-6 6-6"/>':'<path d="m9 18 6-6-6-6"/>');
  const btn=(act,label,cls="",extra="")=>`<button type="button" class="di-btn ${cls}" data-di-act="${act}" ${extra}>${label}</button>`;
  function go(kind,value,page=1) { api.go("#diary/"+kind+"/"+encodeURIComponent(value)+(kind==="day"||kind==="goal"?"/"+page:"")+(kind==="goal"?"/"+monthOf(nav.date):"")); }
  function route(args=[]) {
    const kind=args[0],v=args[1];
    if(kind==="day"&&C.validDay(v)){nav={kind,date:v};dayPage=args[2]==="2"?2:1;}
    else if(kind==="week"&&C.validDay(v))nav={kind,date:C.weekStart(v)};
    else if(kind==="goal"&&C.validId(v)&&goalData(v)&&!goalData(v).deleted){nav={kind,id:v,date:(C.validMonth(args[3])?args[3]:goalData(v).month)+"-01"};goalPage=args[2]==="2"?2:1;}
    else {const m=kind==="month"&&C.validMonth(v)?v:monthOf(today());nav={kind:"month",date:m+"-01"};}
    render();
  }
  function tabs() {
    const d=nav.date,m=monthOf(d);
    const active=nav.kind==="goal"?"month":nav.kind;
    return `<div class="di-top"><div class="di-brand">다이어리</div><nav class="di-tabs" aria-label="다이어리 보기">${[["month","월간"],["week","위클리"],["day","데일리"]].map(([k,label])=>btn("tab",label,active===k?"is-on":"",`data-kind="${k}" ${active===k?'aria-current="page"':''}`)).join("")}</nav><div class="di-backup"><span class="di-save" role="status">${api.getSaveStatus?.()===false?"저장 실패 · 백업 필요":"기기에 자동 저장 · 계정 동기화"}</span>${btn("export","백업","di-small")}${btn("import","가져오기","di-small")}<input type="file" accept="application/json,.json" hidden class="di-import-file"></div></div>`;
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
    const m=monthOf(nav.date), goals=Object.entries(get().goals).filter(([,g])=>!g.deleted).sort((a,b)=>a[1].createdAt.localeCompare(b[1].createdAt));
    return dateHeader(monthLabel(m),"MONTHLY · 월간 달력","달")+`<div class="di-paper di-month"><div class="di-month-grid di-weekday">${WEEK.map((w,i)=>`<div class="${i===6?"di-sunday":i===5?"di-saturday":""}">${w}</div>`).join("")}</div><div class="di-month-grid">${C.monthCells(m).map(d=>`<button type="button" class="di-date ${monthOf(d)!==m?"di-out":""} ${d===today()?"di-today":""}" data-di-act="day" data-date="${d}" aria-label="${esc(d)} 데일리 노트"><span class="di-num">${Number(d.slice(8))}</span><span class="di-preview">${calendarPreview(d)}</span></button>`).join("")}</div><section class="di-goals"><div class="di-section-head"><h2>목표</h2><span>상반기 · ${GOAL_PERIOD} · ${goals.length}개</span></div><div class="di-goal-list">${goals.map(([id,g])=>`<button type="button" class="di-goal-card" data-di-act="goal" data-id="${esc(id)}"><span class="di-goal-icon">${icon('<path d="M6 3h12v18H6zM9 7h6M9 11h6M9 15h4"/>')}</span><span>${esc(g.title||"제목 없는 목표")}</span>${chevron("next")}</button>`).join("")}</div><form class="di-add-goal"><input name="title" aria-label="새 목표" placeholder="상반기에 이루고 싶은 목표를 적어 보세요" required maxlength="200" autocomplete="off"><button class="di-btn di-primary" type="submit">목표 추가</button></form></section></div>`;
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
    const drawOptions=`<div class="di-drawing-bar"><div class="di-drawing-row"><div class="di-penbar" role="group" aria-label="그리기 도구">${btn("tool","연필",tool==="pencil"?"is-on":"","data-tool=pencil aria-pressed="+(tool==="pencil"))}${btn("tool","펜",tool==="pen"?"is-on":"","data-tool=pen aria-pressed="+(tool==="pen"))}${btn("tool","지우개",tool==="eraser"?"is-on":"","data-tool=eraser aria-pressed="+(tool==="eraser"))}${["ink","blue","red"].map(c=>`<button type="button" class="di-pen ${pen===c?"is-on":""}" data-di-act="pen" data-color="${c}" aria-label="${({ink:"흑연",blue:"파랑",red:"빨강"})[c]}" aria-pressed="${pen===c}"><span class="di-ink-${c}"></span></button>`).join("")}<label class="di-size"><span class="di-size-label">${tool==="eraser"?"지우개 크기":"굵기"}</span> <input type="range" min="${tool==="eraser"?8:1}" max="${tool==="eraser"?64:9}" step="1" value="${tool==="eraser"?eraserSize:size}" data-di-field="size" aria-label="${tool==="eraser"?"지우개 크기":"필기 굵기"}"></label></div><div class="di-penbar">${btn("undo","실행 취소","di-small")}${btn("clear","모두 지우기","di-small")}${btn("focus",focus?"전체화면 닫기":"전체화면","di-small")}</div></div><div class="di-drawing-row"><small>Apple Pencil 전용 · 손가락은 스크롤</small><label class="di-mouse"><input type="checkbox" data-di-field="mouse" ${mouse?"checked":""}> 마우스 허용</label>${btn("extend","＋ 도화지 늘리기","di-small",C.paperHeight(g.paperHeight)>=C.PAPER_MAX?"disabled":"")}</div></div>`;
    return `<header class="di-head"><div class="di-goal-title"><p class="di-kicker">상반기 목표 · ${GOAL_PERIOD}</p><input data-di-field="goal-title" aria-label="목표 제목" value="${esc(g.title)}" placeholder="목표 제목"></div><div class="di-nav">${btn("month-back","월간 보기")}${btn("delete-goal","삭제","di-danger")}</div></header><div class="di-page-tools">${pageTabs(goalPage,"브레인스토밍","실행 노트")}</div><div class="di-paper di-goal-paper ${goalPage===1?"di-drawing-paper":""}">${goalPage===1?drawOptions+`<div class="di-canvas-wrap" style="aspect-ratio:1 / ${C.paperHeight(g.paperHeight)}"><canvas class="di-canvas" draggable="false" aria-label="Apple Pencil 브레인스토밍 도화지"></canvas></div><textarea class="di-brain-text" data-di-field="brainstorm" aria-label="브레인스토밍 텍스트" placeholder="텍스트 메모 (선택)">
${esc(g.brainstorm)}</textarea>`:`<div class="di-section-head"><h2>실행을 위한 줄노트</h2></div>${lines(g.notes,"goal-notes",["실행 계획","이어서 쓰기"]) }`}</div>`;
  }
  function render() {
    if(!root)return;
    if(nav.kind!=="goal"||goalPage!==1)focus=false;
    root.classList.toggle("di-focus",focus);root.classList.toggle("di-writing",nav.kind==="goal"&&goalPage===1);document.body.classList.toggle("di-focus-open",focus);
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
    const el=e.target,field=el.dataset.diField,i=Number(el.dataset.i);if(!field)return;if(field==="size"){if(tool==="eraser")eraserSize=Number(el.value);else size=Number(el.value);return;}if(field==="mouse"){mouse=el.checked;return;}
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
    else if(act==="export")api.exportFile?.();
    else if(act==="import")root.querySelector(".di-import-file")?.click();
    else if(act==="day")go("day",b.dataset.date);
    else if(act==="goal")go("goal",b.dataset.id);
    else if(act==="week-back")go("week",C.weekStart(d));
    else if(act==="month-back")go("month",m);
    else if(act==="page")go(nav.kind,nav.kind==="day"?d:nav.id,Number(b.dataset.page));
    else if(act==="add-schedule"){updateDay(r=>r.schedule.push(""));render();root.querySelector('.di-schedule-row:last-child input')?.focus();}
    else if(act==="remove-schedule"){updateDay(r=>{r.schedule.splice(Number(b.dataset.i),1);if(!r.schedule.length)r.schedule.push("");});render();}
    else if(act==="add-task"){updateDay(r=>r.tasks.push({text:"",done:false}));render();root.querySelector('[data-di-field="task"][data-i="'+(dayData(d).tasks.length-1)+'"]')?.focus();}
    else if(act==="delete-goal"){if(confirm("이 목표와 두 페이지의 기록을 삭제할까요?")){updateGoal(r=>{r.deleted=true;r.title="";r.strokes=[];r.notes=["",""];r.brainstorm="";});go("month",m);}}
    else if(act==="tool"){tool=b.dataset.tool;root.querySelectorAll("[data-tool]").forEach(x=>{const on=x.dataset.tool===tool;x.classList.toggle("is-on",on);x.setAttribute("aria-pressed",String(on));});const slider=root.querySelector('[data-di-field="size"]'),label=root.querySelector(".di-size-label");if(slider){slider.min=tool==="eraser"?8:1;slider.max=tool==="eraser"?64:9;slider.value=tool==="eraser"?eraserSize:size;slider.setAttribute("aria-label",tool==="eraser"?"지우개 크기":"필기 굵기");}if(label)label.textContent=tool==="eraser"?"지우개 크기":"굵기";}
    else if(act==="focus"){focus=!focus;root.classList.toggle("di-focus",focus);document.body.classList.toggle("di-focus-open",focus);b.textContent=focus?"전체화면 닫기":"전체화면";}
    else if(act==="extend"){updateGoal(r=>r.paperHeight=C.paperHeight(C.paperHeight(r.paperHeight)+1.2));const wrap=root.querySelector(".di-canvas-wrap");wrap.style.aspectRatio="1 / "+goalData(nav.id).paperHeight;b.disabled=goalData(nav.id).paperHeight>=C.PAPER_MAX;}
    else if(act==="pen"){if(tool==="eraser"){root.querySelector("[data-tool=pencil]")?.click();}pen=b.dataset.color;root.querySelectorAll(".di-pen").forEach(x=>{const on=x.dataset.color===pen;x.classList.toggle("is-on",on);x.setAttribute("aria-pressed",String(on));});}
    else if(act==="undo"){if(goalData(nav.id).strokes.length){updateGoal(r=>r.strokes.pop());redraw();}}
    else if(act==="clear"){if(goalData(nav.id).strokes.length&&confirm("도화지의 그림을 모두 지울까요?")){updateGoal(r=>r.strokes=[]);redraw();}}
  }
  function handleSubmit(e) {
    if(!e.target.matches(".di-add-goal"))return;e.preventDefault();
    const title=e.target.elements.title.value.trim();if(!title)return;
    const id=typeof crypto.randomUUID==="function"?crypto.randomUUID():("g-"+Date.now()+"-"+Math.random().toString(36).slice(2));
    const now=new Date().toISOString();
    get().goals[id]=C.normGoal({month:GOAL_START,title,createdAt:now,updatedAt:now});commit();go("goal",id);
  }
  const colors={ink:"#343534",blue:"#335a79",red:"#9a4140"};
  const WIDTH=720;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function rand(seed){let x=seed|0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
  // Seeded graphite marks: the same points re-render identically after resize/reload.
  function segment(s,a,b,index){
    const x=a[0]*WIDTH,y=a[1]*WIDTH,X=b[0]*WIDTH,Y=b[1]*WIDTH,p=(a[2]+b[2])/2;
    const w=s.size*(.38+1.24*p);
    ctx.save();ctx.strokeStyle=ctx.fillStyle=colors[s.color]||colors.ink;ctx.lineCap="round";ctx.lineJoin="round";
    if(s.tool==="eraser"){
      // Erase ink only (paper remains underneath). Store the eraser gesture so
      // reopening, resizing, or undo can replay the original strokes exactly.
      ctx.globalCompositeOperation="destination-out";ctx.globalAlpha=1;
      ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X+.001,Y);ctx.stroke();
    }else if(s.tool==="pen"){
      ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X+.001,Y);ctx.stroke();
    }else{
      const r=rand((Math.round(x*991)^Math.round(y*613)^Math.round(X*173)^Math.round(Y*257)^Math.imul(index+1,0x9e3779b9))||1);
      const len=Math.hypot(X-x,Y-y),n=Math.max(1,Math.ceil(len/.9));
      ctx.globalAlpha=.16+.28*p;ctx.lineWidth=w*.48;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X+.001,Y);ctx.stroke();
      for(let i=0;i<=n;i++){const t=i/n,cx=x+(X-x)*t,cy=y+(Y-y)*t;for(let k=0;k<Math.max(3,Math.ceil(w*2.8));k++){
        const angle=r()*Math.PI*2,rad=Math.sqrt(r())*w*.66;
        ctx.globalAlpha=(.08+.40*p)*(.25+.75*r());const d=.32+r()*.68;
        ctx.fillRect(cx+Math.cos(angle)*rad,cy+Math.sin(angle)*rad,d,d);
      }}
    }
    ctx.restore();
  }
  function redraw(){if(!canvas||!ctx)return;const scale=canvas.width/WIDTH;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(scale,0,0,scale,0,0);for(const s of [...(goalData(nav.id)?.strokes||[]),...(stroke?[stroke]:[])]){if(!s.points.length)continue;segment(s,s.points[0],s.points[0],0);for(let i=1;i<s.points.length;i++)segment(s,s.points[i-1],s.points[i],i);}}
  function mountCanvas(){
    canvas=root.querySelector(".di-canvas");if(!canvas)return;ctx=canvas.getContext("2d");if(!ctx)return;
    const resize=()=>{if(!canvas||!canvas.isConnected)return;const b=canvas.getBoundingClientRect();if(b.width&&b.height){const dpr=Math.min(devicePixelRatio||1,Math.sqrt(7800000/(b.width*b.height)),4096/b.height,4096/b.width);const w=Math.max(1,Math.round(b.width*dpr)),h=Math.max(1,Math.round(b.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;redraw();}}};
    const point=e=>{const b=canvas.getBoundingClientRect();return [Math.round(clamp((e.clientX-b.left)/b.width,0,1)*10000)/10000,Math.round(clamp((e.clientY-b.top)/b.width,0,C.paperHeight(goalData(nav.id).paperHeight))*10000)/10000,Math.round(clamp(e.pointerType==="pen"?e.pressure||.08:.5,0,1)*100)/100];};
    // Safari on iPad can open its edit menu from native touch/long-press
    // even when pointerdown alone was cancelled. Suppress native gestures
    // only on the paper; the explicit pointer handlers still own ink/scroll.
    const cancelNative=e=>{if(e.cancelable)e.preventDefault();};
    const clearSelection=()=>{const selection=window.getSelection?.();if(selection&&selection.rangeCount)selection.removeAllRanges();};
    const cancelSelection=e=>{cancelNative(e);clearSelection();};
    const paper=canvas.parentElement;
    for(const name of ["touchstart","touchmove","touchend","touchcancel","gesturestart","gesturechange","gestureend","contextmenu","selectstart","dragstart","dblclick"])paper.addEventListener(name,cancelSelection,{passive:false,capture:true});
    let finger=null;
    canvas.addEventListener("pointerdown",e=>{cancelSelection(e);const active=document.activeElement;if(active?.matches?.("input,textarea,[contenteditable=true]"))active.blur();if(e.pointerType==="touch"){if(!stroke&&!finger){finger={id:e.pointerId,y:e.clientY};canvas.setPointerCapture(e.pointerId);}return;}if(stroke||e.button!==0||!C.canDraw(e.pointerType,mouse))return;finger=null;canvas.setPointerCapture(e.pointerId);stroke={space:"paper",tool,size:tool==="eraser"?eraserSize:size,color:pen,points:[point(e)],pointerId:e.pointerId};segment(stroke,stroke.points[0],stroke.points[0],0);});
    canvas.addEventListener("pointermove",e=>{cancelNative(e);if(e.pointerType==="touch"){if(!stroke&&finger?.id===e.pointerId){const dy=finger.y-e.clientY;finger.y=e.clientY;(focus?root:window).scrollBy(0,dy);}return;}if(!stroke||stroke.pointerId!==e.pointerId)return;const src=e.getCoalescedEvents?.()||[e];for(const p of (src.length?src:[e])){const a=stroke.points.at(-1),b=point(p);if(a[0]===b[0]&&a[1]===b[1])continue;stroke.points.push(b);segment(stroke,a,b,stroke.points.length-1);}});
    const end=e=>{cancelNative(e);if(finger?.id===e.pointerId)finger=null;if(!stroke||stroke.pointerId!==e.pointerId)return;const {pointerId,...record}=stroke;stroke=null;updateGoal(r=>r.strokes.push(record));};
    canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);canvas.addEventListener("lostpointercapture",end);
    if(typeof ResizeObserver!=="undefined"){canvasObserver=new ResizeObserver(resize);canvasObserver.observe(canvas);}resize();redraw();
  }
  function mount(config){api=config;root=config.root;root.addEventListener("click",handleClick);root.addEventListener("input",handleInput);root.addEventListener("change",e=>{if(e.target.type==="checkbox")handleInput(e);else if(e.target.matches(".di-import-file")&&e.target.files?.[0]){api.importFile?.(e.target.files[0]);e.target.value="";}});root.addEventListener("submit",handleSubmit);}
  window.DUET_DIARY={mount,route,refreshIfIdle(args){const active=document.activeElement;if(root&&!root.hidden&&!stroke&&!(root.contains(active)&&/^(INPUT|TEXTAREA)$/.test(active.tagName))&&lastSignature!==signature())route(args);},clear(){if(canvasObserver)canvasObserver.disconnect();if(root){root.innerHTML="";root.classList.remove("di-focus","di-writing");}document.body.classList.remove("di-focus-open");focus=false;root=null;canvas=null;ctx=null;stroke=null;lastSignature="";}};
})();
