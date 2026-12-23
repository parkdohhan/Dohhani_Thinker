import {speedChapters,courseSources} from './speedrun-content.js';
import {notebook} from './ink.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=()=>new Date().toISOString();
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const validId=id=>speedChapters.some(c=>c.id===id);
const meta=id=>speedChapters.find(c=>c.id===id);
export function ensureSpeedrun(state){
 const s=state.speedrun??={schemaVersion:1,active:speedChapters[0].id,chapters:{},history:[]};
 s.chapters??={};s.history??=[];if(!validId(s.active))s.active=speedChapters[0].id;
 for(const c of speedChapters){
  const d=s.chapters[c.id]??={revisions:[],questions:[],notes:'',ink:{}};
  d.revisions??=[];d.questions??=[];d.ink??={};d.notes??='';
  if(!d.revisions.length)d.revisions.push({version:1,body:c.body,reason:'최초 연구 설계 교재',at:null});
 }
 return s;
}
export const latest=(s,id)=>s.chapters[id].revisions.at(-1);
export const later=id=>speedChapters.slice(speedChapters.findIndex(c=>c.id===id)).map(c=>c.id);
export function recordQuestion(s,id,text,kind='의문',version){
 if(!validId(id)||!String(text).trim())throw Error('의문 내용을 입력해 주세요.');
 const q={id:uid(),kind,text:String(text).trim().slice(0,4000),version:version??latest(s,id).version,at:stamp(),status:'open',replies:[]};
 s.chapters[id].questions.push(q);return q;
}
export function startRevision(s,id){
 if(!validId(id))throw Error('존재하지 않는 챕터');
 if(s.batch)throw Error('진행 중인 퇴고 작업을 먼저 마무리하세요.');
 const affected=later(id),questions=s.chapters[id].questions.filter(q=>q.status==='open');
 s.batch={id:uid(),root:id,createdAt:stamp(),active:id,selected:questions.map(q=>q.id),instruction:'',drafts:Object.fromEntries(affected.map(k=>[k,{base:latest(s,k).version,body:latest(s,k).body,reason:'',status:'pending'}]))};
 return s.batch;
}
export function parsePatch(raw,body){
 let str=String(raw||'').trim();
 const fence=str.match(/```(?:json)?\s*([\s\S]*?)```/i);if(fence)str=fence[1].trim();
 const parsed=JSON.parse(str);
 if(!parsed||typeof parsed.reason!=='string'||!parsed.reason.trim()||!Array.isArray(parsed.patches)||parsed.patches.length>9)throw Error('퇴고 형식 오류');
 const sections=body.split(/\n(?=## )/).map(s=>s.trimEnd());
 const seen=new Set();
 for(const patch of parsed.patches){
  if(!patch||typeof patch.section!=='string'||typeof patch.text!=='string'||!patch.text.trim()||patch.text.length>2400||/^## /m.test(patch.text)||seen.has(patch.section))throw Error('교체 문단 형식 오류');
  seen.add(patch.section);
  const idx=sections.findIndex(part=>part.split('\n')[0]==='## '+patch.section);
  if(idx<0||sections.filter(part=>part.split('\n')[0]==='## '+patch.section).length!==1)throw Error('기존 문단 제목과 불일치: '+patch.section);
  sections[idx]='## '+patch.section+'\n'+patch.text.trim();
 }
 return {body:sections.join('\n\n'),reason:parsed.reason.trim().slice(0,2500)};
}
export function applyRevision(s){
 const b=s.batch;if(!b)throw Error('퇴고 작업이 없습니다.');
 const ids=later(b.root);
 if(!ids.every(k=>b.drafts[k]&&latest(s,k).version===b.drafts[k].base))throw Error('교재 버전이 변경되었습니다. 다시 검토하세요.');
 if(!ids.every(k=>['proposed','reviewed'].includes(b.drafts[k].status)&&b.drafts[k].body.trim()&&b.drafts[k].reason.trim()))throw Error('영향권에 있는 모든 장의 초안과 수정/유지 사유를 확인하세요.');
 const at=stamp(),changes=[];
 for(const k of ids){
  const d=b.drafts[k],old=latest(s,k),changed=d.body.trim()!==old.body.trim();
  if(changed)s.chapters[k].revisions.push({version:old.version+1,body:d.body.trim(),reason:d.reason.trim(),at,batchId:b.id});
  changes.push({id:k,from:old.version,to:latest(s,k).version,changed,reason:d.reason.trim()});
 }
 const addressed=[];
 for(const q of s.chapters[b.root].questions)if(q.status==='open'&&b.selected.includes(q.id)){q.status='reviewed';q.resolution='일괄 퇴고 검토에 포함됨. 변경 여부와 사유는 퇴고 이력 참조.';q.batchId=b.id;q.closedAt=at;addressed.push(q.id)}
 s.history.push({id:b.id,root:b.root,at,instruction:b.instruction,questions:addressed,changes});
 delete s.batch;s.active=b.root;return changes;
}
export function makeReviewContext(s,id){
 const b=s.batch,root=b.root;
 return {phase:'RESOLUTION',course:'TEM H3 연구 스피드런',task:'교재 초안의 제한적 퇴고. 학생 논문 대필이나 실험 결과 생성 아님. 실제 이본론 v2.0 원문 변경 금지.',root:meta(root).title,
  questions:s.chapters[root].questions.filter(q=>b.selected.includes(q.id)).map(q=>({type:q.kind,text:q.text,version:q.version,replies:q.replies.filter(r=>!r.error).slice(-2).map(r=>r.text)})),
  instruction:b.instruction,chapter:meta(id).title,chapterBody:b.drafts[id].body,
  upstream:later(root).filter(k=>later(root).indexOf(k)<later(root).indexOf(id)).map(k=>({id:k,title:meta(k).title,reason:b.drafts[k].reason,body:b.drafts[k].body})),
  constraints:'원문 문단의 정확한 제목을 section으로 쓰고 필요한 문단만 전체 교체. 변경할 필요 없으면 patches:[]와 이유. 기존 실험 계획과 가설, 정의, 실제 확인 결과의 지위 구분. 의문은 타당성 검토 대상이며 학생 말에 무조건 동의 금지. 사실이나 데이터 만들어내지 않기.'};
}
function revOf(s){const c=s.chapters[s.active],v=s.viewVersion;return c.revisions.find(r=>r.version===v)||c.revisions.at(-1)}
function fmt(at){if(!at)return '초판';try{return new Date(at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}catch{return at}}
function count(s,id){return s.chapters[id].questions.filter(q=>q.status==='open').length}
function readBody(body){return body.split('\n').map(l=>l.startsWith('## ')?'<h3>'+esc(l.slice(3))+'</h3>':l.trim()?'<p>'+esc(l)+'</p>':'').join('')}
function historyView(s){
 return s.history.length?'<div class="sr-history">'+[...s.history].reverse().map(b=>'<details><summary>'+esc(meta(b.root)?.title||b.root)+' · 일괄 퇴고 · '+esc(fmt(b.at))+'</summary><p class="muted">'+esc(b.instruction||'선택된 의문 검토')+'</p>'+b.changes.map(c=>'<div class="sr-history-row"><b>'+esc(meta(c.id).title)+'</b><small>v'+c.from+' → v'+c.to+' · '+(c.changed?'수정':'유지')+'</small><p>'+esc(c.reason)+'</p></div>').join('')+'</details>').join('')+'</div>':'<p class="muted">아직 승인된 퇴고 이력이 없어.</p>';
}
function batchView(s,loggedIn){
 const b=s.batch,ids=later(b.root),d=b.drafts[b.active],all=ids.every(k=>['reviewed','proposed'].includes(b.drafts[k].status)&&b.drafts[k].reason.trim()&&b.drafts[k].body.trim());
 const busy=b.running;const questions=s.chapters[b.root].questions.filter(q=>q.status==='open'||b.selected.includes(q.id));
 return '<section class="sr-workbench panel" id="srWorkbench"><div class="line"><div><div class="eyebrow">BATCH REVISION</div><h2>일괄 퇴고 작업대</h2></div><button id="srDiscard" '+(busy?'disabled':'')+'>초안 폐기</button></div><p>출발 장: <strong>'+esc(meta(b.root).title)+'</strong>. 이 장부터 뒤의 '+(ids.length-1)+'개 장을 검토한다. 초안을 만드는 동안 현재 교재·필기는 변경되지 않는다.</p>'+
 '<details open><summary>검토할 의문 '+b.selected.length+'개</summary><div class="sr-select-questions">'+(questions.length?questions.map(q=>'<label class="sr-check"><input type="checkbox" data-sr-select="'+esc(q.id)+'" '+(b.selected.includes(q.id)?'checked':'')+' '+(busy?'disabled':'')+'><span>'+esc(q.kind+': '+q.text)+'</span></label>').join(''):'<p class="muted">등록한 의문이 없어. 아래 퇴고 방향을 직접 적어도 돼.</p>')+'</div></details>'+
 '<label>검토 결론·퇴고 방향 (직접 정하기)<textarea id="srInstruction" '+(busy?'disabled':'')+' placeholder="예: 장면 ID를 동일성 기준으로 삼지 않고 관측용 참조로 제한한다. 반례와 방법의 영향을 검토한다.">'+esc(b.instruction)+'</textarea></label><div class="sr-actions"><button id="srGenerateAll" class="primary" '+(!loggedIn||busy?'disabled':'')+'>AI로 영향권 전체 퇴고 초안 생성</button><button id="srCopyBatch">퇴고 맥락 복사</button></div><p class="muted">'+(loggedIn?'AI는 장별 수정 후보를 순서대로 만들며, 성공 후에도 승인이 필요하다.':'로그인 없이 직접 퇴고하거나 맥락을 복사해 외부 AI로 검토할 수 있다.')+'</p>'+
 (busy?'<p class="notice">AI 초안을 만드는 중: '+esc(meta(b.running)?.title||b.running)+'. 잠시 기다려 주세요.</p>':'')+
 '<div class="sr-drafts">'+ids.map(k=>{const x=b.drafts[k];return '<button data-sr-draft="'+k+'" class="'+(b.active===k?'active':'')+'"><span>'+esc(meta(k).title)+'</span><small>'+({pending:'검토 필요',proposed:'AI 초안',reviewed:'검토 완료',error:'AI 오류 · 직접 검토'}[x.status]||'검토 필요')+'</small></button>'}).join('')+'</div>'+
 '<div class="sr-edit"><h3>'+esc(meta(b.active).title)+' · 퇴고 초안</h3><details><summary>현재 교재 원문 v'+d.base+'</summary><div class="sr-reading">'+readBody(latest(s,b.active).body)+'</div></details><label>새 교재 본문 (원문을 불러왔으니 필요한 부분만 수정)<textarea id="srDraftBody" class="sr-edit-body" '+(busy?'disabled':'')+'>'+esc(d.body)+'</textarea></label><label>변경 또는 유지 사유<textarea id="srReason" '+(busy?'disabled':'')+' placeholder="어떤 전제가 바뀌었고 이 장에는 왜 영향이 있는지/없는지.">'+esc(d.reason)+'</textarea></label>'+
 (d.aiRaw?'<details><summary>AI 응답 원문 '+(d.status==='error'?'(형식 검증 실패, 본문 미변경)':'')+'</summary><pre class="sr-raw">'+esc(d.aiRaw)+'</pre></details>':'')+
 '<div class="sr-actions"><button id="srGenerateOne" '+(!loggedIn||busy?'disabled':'')+'>이 장 AI 초안</button><button id="srMarkReviewed" '+(busy?'disabled':'')+'>이 장 검토 완료</button><button id="srRestoreDraft" '+(busy?'disabled':'')+'>이 장 원문으로 되돌리기</button></div></div>'+
 '<div class="sr-approve"><p>수정하지 않는 장도 유지 사유를 기록해 검토 완료로 표시할 수 있다. AI 초안 포함 전 장을 직접 확인한 뒤 한 번에 적용한다.</p><button class="primary" id="srApply" '+(!all||busy?'disabled':'')+'>전체 검토 내용 일괄 승인 · 새 버전 저장</button><small>이전 교재, 필기, 의문 원문은 버전 이력에 보존된다.</small></div></section>';
}
export function speedrunView(s,loggedIn){
 const c=meta(s.active),d=s.chapters[s.active],r=revOf(s),current=latest(s,s.active);
 const totals=speedChapters.reduce((n,k)=>n+count(s,k.id),0);
 const old=r.version!==current.version;
 return '<div class="sr-root"><header class="sr-header"><div class="eyebrow">TEM · H3 / RESEARCH SPEEDRUN</div><h1>연구 스피드런.</h1><p>이본론 전체가 아니라 이번 논문 하나를 이해하기 위한 집중 교재. 모든 장은 처음부터 열려 있다.</p><div class="sr-meta"><span>7개 챕터</span><span>미해결 의문 '+totals+'개</span><span>일괄 퇴고 '+s.history.length+'회</span></div></header><nav class="sr-chapters" aria-label="연구 챕터">'+speedChapters.map((k,i)=>'<button data-sr-chapter="'+k.id+'" class="'+(s.active===k.id?'active':'')+'"><small>'+String(i+1).padStart(2,'0')+'</small><span>'+esc(k.title.slice(5))+'</span>'+(count(s,k.id)?'<i>'+count(s,k.id)+'</i>':'')+'</button>').join('')+'</nav>'+
 (s.batch?batchView(s,loggedIn):'')+
 '<section class="sr-lesson"><div class="sr-lesson-heading"><div><h2>'+esc(c.title)+'</h2><p>'+esc(c.goal)+'</p></div><label class="sr-version">교재 버전<select id="srVersion">'+[...d.revisions].reverse().map(v=>'<option value="'+v.version+'" '+(v.version===r.version?'selected':'')+'>v'+v.version+(v.version===current.version?' · 최신':' · 보존')+'</option>').join('')+'</select></label></div>'+
 (old?'<div class="notice">이전 버전 보존본과 당시 손글씨를 보고 있어. 현재 교재는 v'+current.version+'이다.</div>':'')+
 '<div class="sr-actions"><button id="srPaper" class="'+(s.viewMode==='text'?'':'active')+'">긴 교재 · 손글씨</button><button id="srText" class="'+(s.viewMode==='text'?'active':'')+'">텍스트 읽기</button><button id="srStart" '+(s.batch?'disabled':'')+'>이 장에서 일괄 퇴고 시작</button></div>'+
 (s.viewMode==='text'?'<article class="sr-reading">'+readBody(r.body)+'</article>':'<div class="sr-sheet"><div id="srNotebook"></div></div><p class="muted">스크롤해서 한 장 전체를 읽고 펜슬로 바로 필기해. 기존 필기 도구(펜, 연필, 형광펜, 지우개, 전체화면)를 그대로 쓸 수 있어.</p>')+
 '<label>장별 연구 메모<textarea id="srNotes" placeholder="내가 이해한 것, 반례, 퇴고할 근거…">'+esc(d.notes)+'</textarea></label>'+
 '<div class="sr-bottom"><button id="srPrev" '+(s.active===speedChapters[0].id?'disabled':'')+'>← 이전 장</button><button id="srNext" '+(s.active===speedChapters.at(-1).id?'disabled':'')+'>다음 장 →</button></div></section>'+
 '<section class="panel sr-hist"><h2>퇴고 이력</h2>'+historyView(s)+'<div class="sr-actions"><button id="srExport">연구 기록 JSON 내보내기</button></div></section><section class="panel sr-sources"><h2>참고 자료</h2>'+courseSources.map(([t,u])=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+' ↗</a>').join('')+'<p class="muted">이 교재는 H3 연구 계획 초안. 기존 이본론 v2.0이나 확정 사전등록 문서를 자동 수정하지 않는다.</p></section></div>';
}
export function speedrunTutor(s,loggedIn,mobileOpen){
 const d=s.chapters[s.active],r=revOf(s),qs=d.questions;
 return '<aside id="sideTutor" class="tutor sr-tutor '+(mobileOpen?'tutor-open':'')+'"><button class="mobile tutor-close" id="closeTutor">닫기 ×</button><div class="tutorhead"><div class="eyebrow">Research study helper</div><button type="button" id="hideTutor" class="panel-hide" aria-label="오른쪽 DUET 접기" aria-controls="sideTutor">›</button></div><h2>스터디 헬퍼</h2><p class="muted">'+esc(meta(s.active).title)+' · v'+r.version+'</p><div class="notice">질문과 반론은 답변과 별도로 기록한다. 바로 교재를 고치지 않고, 학습이 끝나면 모아서 일괄 퇴고할 수 있어.</div><form id="srQuestionForm" class="form"><label>기록 종류<select id="srKind"><option>의문</option><option>반론 / 반례</option><option>수정 제안</option><option>검증 요청</option></select></label><textarea id="srQuestion" maxlength="4000" placeholder="이 전제 왜 필요한데? 이 정의가 틀린 것 같아…">'+esc(d.questionDraft||'')+'</textarea><button class="primary">'+(loggedIn?'의문 저장 · 질문 보내기':'의문 저장')+'</button></form><button id="srTutorCopy">현재 장 + 의문 맥락 복사</button><button id="srTutorBatch" '+(s.batch?'disabled':'')+'>이 장 의문 모아 일괄 퇴고</button><div class="line"><h3>의문 기록</h3><small>열림 '+count(s,s.active)+' / 전체 '+qs.length+'</small></div><div class="sr-questions">'+(qs.length?[...qs].reverse().map(q=>'<article class="sr-question"><div class="line"><small>'+esc(q.kind)+' · v'+q.version+'</small><small class="'+(q.status==='open'?'sr-open':'')+'">'+(q.status==='open'?'미해결':'검토됨')+'</small></div><p>'+esc(q.text)+'</p><small>'+esc(fmt(q.at))+'</small>'+(q.replies||[]).map(a=>'<div class="sr-reply '+(a.error?'sr-err':'')+'"><small>'+(a.error?'연결 오류':'DUET 답변')+'</small><p>'+esc(a.text)+'</p></div>').join('')+(q.pending?'<p class="muted">답변 대기 중…</p>':'')+(q.resolution?'<p class="sr-resolution">'+esc(q.resolution)+'</p>':'')+'<div class="sr-actions">'+(loggedIn&&!q.pending?'<button data-sr-retry="'+esc(q.id)+'">AI에게 다시 묻기</button>':'')+(q.status==='open'?'<button data-sr-resolve="'+esc(q.id)+'">변경 없이 해결</button>':'<button data-sr-reopen="'+esc(q.id)+'">다시 검토</button>')+'</div></article>').join(''):'<p class="muted">아직 기록된 의문이 없어. 무엇이든 물어봐.</p>')+'</div><small>AI 답변은 판단의 자료이며 자동으로 이론을 바꾸지 않는다.</small></aside>';
}
function tutorContext(s,id,q){
 const d=s.chapters[id],r=d.revisions.find(v=>v.version===q.version)||latest(s,id);
 return {phase:'ACQUISITION',course:'TEM H3 실증 연구 설계',chapter:meta(id).title,version:r.version,reading:r.body,questionType:q.kind,priorQuestions:d.questions.filter(x=>x.id!==q.id).slice(-5).map(x=>({kind:x.kind,text:x.text,answer:x.replies?.filter(a=>!a.error).at(-1)?.text})),rules:'한국어로 이해하기 쉽게 개념과 반례를 자세히 설명. 학생의 반론을 진지하게 비판적으로 검토하고 정의/가설/관측 결과 구분. 아직 실측하지 않았으며 교재만 수정 후보임.'};
}
async function copyText(text){
 try{await navigator.clipboard.writeText(text)}catch{const a=document.createElement('textarea');a.value=text;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();if(!ok){prompt('복사할 텍스트',text);return}}
}
const runtime=new WeakMap();
export function bindSpeedrun(s,{save,render,request,read,alive,visible,download,openTutor}){
 // A full render must not detach ongoing requests or duplicate their callbacks.
 const cfg=runtime.get(s)||{busy:new Set(),generating:false};runtime.set(s,cfg);
 const $=id=>document.getElementById(id),on=(id,t,fn)=>$(id)?.addEventListener(t,fn);
 const repaint=(top=false)=>{if(alive()&&visible()){
  const y=window.scrollY,sc=document.querySelector('#srNotebook .ink-canvas-scroll'),sy=sc?.scrollTop||0,sx=sc?.scrollLeft||0;
  const same=id===s.active&&r.version===revOf(s).version;
  render();if(top)window.scrollTo(0,0);else requestAnimationFrame(()=>{window.scrollTo(0,y);if(same){const next=document.querySelector('#srNotebook .ink-canvas-scroll');if(next){next.scrollTop=sy;next.scrollLeft=sx}}})
 }};
 const touch=()=>{save()};
 // Remove stale pending indicators after a reload, not during a live request.
 for(const d of Object.values(s.chapters))for(const q of d.questions)if(q.pending&&!cfg.busy.has(q.id)){q.pending=false;touch()}
 if(s.batch?.running&&!cfg.generating){delete s.batch.running;touch()}
 const id=s.active,d=s.chapters[id],r=revOf(s);
 const mount=$('srNotebook');if(mount){const book='sheet-v'+r.version;notebook(mount,d,book,meta(id).title+' · v'+r.version,meta(id).title+'\n\n'+r.body.replace(/^## /gm,'◆ '),()=>{if(alive())touch()},read);mount.firstElementChild?.classList.add('sr-ink')}
 document.querySelector('.sr-chapters button.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
 const changeChapter=k=>{if(!validId(k))return;s.active=k;delete s.viewVersion;touch();repaint(true)};
 document.querySelectorAll('[data-sr-chapter]').forEach(b=>b.onclick=()=>changeChapter(b.dataset.srChapter));
 on('srPrev','click',()=>changeChapter(speedChapters[speedChapters.findIndex(c=>c.id===id)-1]?.id));
 on('srNext','click',()=>changeChapter(speedChapters[speedChapters.findIndex(c=>c.id===id)+1]?.id));
 on('srVersion','change',e=>{s.viewVersion=Number(e.target.value);touch();repaint()});
 on('srPaper','click',()=>{s.viewMode='paper';touch();repaint()});on('srText','click',()=>{s.viewMode='text';touch();repaint()});
 on('srNotes','input',e=>{d.notes=e.target.value;touch()});on('srQuestion','input',e=>{d.questionDraft=e.target.value;touch()});
 async function askQ(q){
  if(!request||cfg.busy.has(q.id))return;
  cfg.busy.add(q.id);q.pending=true;touch();repaint();
  try{const answer=await request({mode:'tutor',hint:3,question:q.text,context:tutorContext(s,id,q),messages:[]});q.replies.push({at:stamp(),text:answer})}
  catch(e){q.replies.push({at:stamp(),text:e.message||String(e),error:true})}
  finally{cfg.busy.delete(q.id);q.pending=false;if(alive()){touch();repaint()}}
 }
 on('srQuestionForm','submit',async ev=>{ev.preventDefault();const text=$('srQuestion').value.trim();if(!text)return;const q=recordQuestion(s,id,text,$('srKind').value,r.version);d.questionDraft='';touch();repaint();if(request)await askQ(q)});
 document.querySelectorAll('[data-sr-retry]').forEach(b=>b.onclick=()=>{const q=d.questions.find(q=>q.id===b.dataset.srRetry);if(q)askQ(q)});
 document.querySelectorAll('[data-sr-resolve]').forEach(b=>b.onclick=()=>{const q=d.questions.find(q=>q.id===b.dataset.srResolve);if(!q)return;const t=prompt('이 의문이 교재 수정 없이 해결된 이유를 남겨 줘.');if(!t?.trim())return;q.status='reviewed';q.resolution=t.trim();q.closedAt=stamp();touch();repaint()});
 document.querySelectorAll('[data-sr-reopen]').forEach(b=>b.onclick=()=>{const q=d.questions.find(q=>q.id===b.dataset.srReopen);if(q){q.status='open';touch();repaint()}});
 on('srTutorCopy','click',()=>copyText(JSON.stringify({chapter:meta(id).title,version:r.version,body:r.body,questions:d.questions},null,2)).then(()=>{$('srTutorCopy')&&( $('srTutorCopy').textContent='복사 완료')}));
 function begin(){try{startRevision(s,id);touch();repaint();requestAnimationFrame(()=>$('srWorkbench')?.scrollIntoView({block:'start'}))}catch(e){alert(e.message)}}
 on('srStart','click',begin);on('srTutorBatch','click',()=>{begin();if(matchMedia('(max-width:680px)').matches)openTutor?.(false)});
 on('srExport','click',()=>download('DUET-H3-research.json',JSON.stringify(s,null,2)));
 if(!s.batch)return;
 const b=s.batch,active=()=>b.drafts[b.active];
 const updateApprove=()=>{const btn=$('srApply');if(btn)btn.disabled=!!b.running||!later(b.root).every(k=>['reviewed','proposed'].includes(b.drafts[k].status)&&b.drafts[k].reason.trim()&&b.drafts[k].body.trim())};
 function invalidateFrom(k){for(const key of later(b.root).slice(later(b.root).indexOf(k))){b.drafts[key].status='pending';const label=document.querySelector('[data-sr-draft="'+key+'"] small');if(label)label.textContent='검토 필요'}}
 document.querySelectorAll('[data-sr-select]').forEach(el=>el.onchange=()=>{b.selected=el.checked?[...new Set([...b.selected,el.dataset.srSelect])]:b.selected.filter(k=>k!==el.dataset.srSelect);invalidateFrom(b.root);touch();repaint()});
 on('srInstruction','input',e=>{b.instruction=e.target.value;invalidateFrom(b.root);touch();updateApprove()});
 document.querySelectorAll('[data-sr-draft]').forEach(el=>el.onclick=()=>{b.active=el.dataset.srDraft;touch();repaint()});
 on('srDraftBody','input',e=>{active().body=e.target.value;invalidateFrom(b.active);touch();updateApprove()});
 on('srReason','input',e=>{active().reason=e.target.value;invalidateFrom(b.active);touch();updateApprove()});
 on('srMarkReviewed','click',()=>{if(!active().body.trim()||!active().reason.trim()){alert('본문과 수정/유지 사유를 먼저 입력해 줘.');return}active().status='reviewed';touch();repaint()});
 on('srRestoreDraft','click',()=>{if(b.running)return;if(!confirm('이 장의 수정 초안을 초기화할까요?'))return;active().body=latest(s,b.active).body;active().reason='';invalidateFrom(b.active);touch();repaint()});
 on('srCopyBatch','click',()=>copyText(JSON.stringify({root:meta(b.root).title,instruction:b.instruction,selected:s.chapters[b.root].questions.filter(q=>b.selected.includes(q.id)),drafts:b.drafts,task:'각 장의 영향을 검토하고 수정/유지 이유와 제안 본문을 작성한다. 원문은 보존.'},null,2)).then(()=>{$('srCopyBatch')&&($('srCopyBatch').textContent='복사 완료')}));
 on('srDiscard','click',()=>{if(cfg.generating)return;if(confirm('퇴고 초안만 삭제할까요? 교재와 의문은 보존됩니다.')){delete s.batch;touch();repaint()}});
 async function generate(ids){
  if(!request||cfg.generating||s.batch!==b)return;
  cfg.generating=true;
  // Changing a dependency invalidates previously examined downstream chapters.
  invalidateFrom(ids[0]);
  try{
   for(const k of ids){
    if(!alive()||s.batch!==b)break;
    b.running=k;touch();repaint();
    const draft=b.drafts[k];
    try{
     const context=makeReviewContext(s,k);if(JSON.stringify(context).length>82000)throw Error('퇴고 맥락이 너무 큽니다. 의문을 여러 묶음으로 나누거나 직접 검토하세요.');
     const raw=await request({mode:'tutor',hint:4,question:'교재의 수정 제안을 JSON 한 객체로만 출력해. {"reason":"수정 또는 유지 근거","patches":[{"section":"현재 본문의 ## 뒤 정확한 제목","text":"교체할 완결된 문단"}]}. 필요한 문단만 최대 세 개, 다른 문단은 보존. 영향 없으면 patches:[]; 근거 필수. 학생이 검증할 초안일 뿐 확정 논문이 아니다.',context,messages:[]});
     draft.aiRaw=raw;const next=parsePatch(raw,draft.body);draft.body=next.body;draft.reason=next.reason;draft.status='proposed';
    }catch(e){draft.aiRaw=(draft.aiRaw?draft.aiRaw+'\n\n':'')+'오류: '+(e.message||String(e));draft.status='error';break}
    if(alive())touch();
   }
  }finally{cfg.generating=false;delete b.running;if(alive()){touch();repaint()}}
 }
 on('srGenerateAll','click',()=>{if(confirm('선택한 의문을 검토하며 영향권 전체의 AI 초안을 순서대로 만들까요? 교재는 승인 전까지 바뀌지 않습니다.'))generate(later(b.root))});
 on('srGenerateOne','click',()=>generate([b.active]));
 on('srApply','click',()=>{if(cfg.generating)return;if(!confirm('영향권 전체의 초안과 유지 사유를 확인했나요? 승인하면 변경된 장만 새 버전이 되며 이전 필기는 보존됩니다.'))return;try{applyRevision(s);delete s.viewVersion;touch();repaint(true)}catch(e){alert(e.message)}});
}
