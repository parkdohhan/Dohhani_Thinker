import {stages} from './inquiry.js'

// Each page holds the reading, a check, a worked explanation and a plain-language hint.
export const courses={
 T02:{
 title:'네 장의 사진',story:'탁자에 네 장의 사진이 있다. A는 열쇠를 맡기는 손, B는 빈 서랍, C는 계단의 발자국, D는 잠긴 문이다. 사진을 정리하던 사람은 두 가지 사실만 안다. A는 B보다 먼저 찍혔고 B는 D보다 먼저 찍혔다. C의 시각은 알 수 없다. 사진을 발견한 순서는 D → B → C → A다.',
 question:'이 네 장으로 만든 이야기에서 어떤 연결을 네가 직접 보탰을까?',
 hypothesis:'확실한 순서와 추측한 순서를 구별하는 규칙을 세워 봐. 네 규칙을 뒤집을 단서는 무엇일까?',
 pages:[
 ['목록에서 사라지는 것','사진 이름을 모으면 {A, B, C, D}다. 집합은 어느 사진이 있는지 알려 준다. 발견한 순서를 남기려면 (D, B, C, A)처럼 자리마다 의미를 부여해야 한다.','두 자리만 쓰는 (A, B)를 순서쌍이라고 한다. 첫 칸을 이른 사진, 둘째 칸을 늦은 사진으로 약속하면 (B, A)는 반대 주장이 된다. 순서쌍 자체가 시간의 방향을 정해 주지는 않는다.','두 사진이 다르다면 (A, B)와 (B, A)는 같은 순서쌍일까?',['같다','다르다'],1,'순서쌍은 첫 칸끼리, 둘째 칸끼리 모두 같아야 같다.','두 개의 빈칸에 무엇을 쓸지부터 정해 봐.'],
 ['가능한 쌍과 확인된 쌍','X = {A, B, C, D}에서 두 칸을 각각 고르는 모든 방법을 곱집합 X × X라고 부른다. 첫 칸이 A일 때 AA, AB, AC, AD 네 가지다. 첫 칸도 네 가지이므로 총 16개다.','“먼저 찍혔다”는 조건을 만족하는 쌍만 골라 R이라는 관계를 만든다. R ⊆ X × X는 R에 든 모든 쌍이 후보 목록 안에 있다는 뜻이다. 후보라고 해서 사실로 확인된 것은 아니다.','자기 자신과의 쌍 네 개를 제외하면 후보가 몇 개 남을까?',['12개','6개'],0,'16 − 4 = 12다. AB와 BA가 별도의 후보이므로 아직 2로 나누지 않는다.','행과 열이 각각 네 개인 표를 그려 대각선을 지워 봐.'],
 ['기록하지 않아도 따라오는 관계','A ≺ B를 “A가 B보다 먼저”라고 읽자. 어떤 사진도 자신보다 먼저 찍힐 수 없다. 이를 비반사성이라고 한다. A ≺ B이고 B ≺ D이면 A ≺ D도 성립한다. 이것이 추이성이다.','이 두 조건을 갖춘 관계가 엄격한 부분순서다. 확인된 화살표에 추이성으로 따라오는 화살표를 빠짐없이 더하는 일을 추이적 폐쇄라고 부른다. A → B → D를 그릴 때 A → D를 생략해도 그 관계는 남는다.','이 조건에서 D ≺ A까지 넣으면?',['순서가 더 정확해진다','조건이 충돌한다'],1,'A ≺ D와 D ≺ A에서 A ≺ A가 따라와 비반사성이 깨진다.','한 바퀴 돌아 출발점으로 갈 수 있는지 봐.'],
 ['모른다는 사실을 보존하기','C와 B 가운데 누가 먼저인지 자료가 알려 주지 않는다. 이때 현재의 확정 관계에서 둘은 비교 불가능하다. 동시에 촬영됐다는 뜻도 아니다.','모든 서로 다른 쌍을 비교할 수 있으면 전순서다. 확정된 순서를 지키면서 전부 한 줄로 세운 후보를 선형 확장이라 한다. A → B → D의 앞과 사이, 끝에 C를 끼우면 가능한 줄을 찾을 수 있다.','A, C, B, D가 가능한 배열이라면 C가 실제로 B보다 빨랐다는 결론도 나올까?',['아직 모른다','그렇다'],0,'반대 순서를 허용하는 다른 배열이 하나라도 남으면 확정할 수 없다.','가능한 이야기 한 편과 모든 이야기에서 참인 사실을 구별해 봐.'],
 ['한 장면에 세 가지 순서','촬영 순서, 발견 순서, 회상하며 말한 순서를 각각 다른 표에 기록하자. “잠긴 문을 보고 나서 열쇠가 떠올랐다”는 진술은 회상의 방향을 알려 준다. 촬영 시점은 사진의 시계나 증언 등으로 따로 확인해야 한다.','TEM의 경로에는 발견 순서가 남는다. 이를 그대로 원인과 결과로 읽으면 관객이 모르는 연결까지 연구자가 채워 넣게 된다. 세 표를 섞어 생긴 고리를 기억의 모순으로 해석해도 되는지 의심해 보자.','B를 보고 A를 떠올렸다는 이유만으로 B가 A의 원인이라고 할 수 있을까?',['그렇다','근거가 부족하다'],1,'연상의 방향과 사건의 인과관계는 각각 다른 근거가 필요하다.','화살표 위에 “먼저 봄”, “떠올림”, “일으킴” 중 무엇을 쓸지 정해 봐.']
 ],
 lab:'사진 네 장의 가능한 배열을 전부 검사해 보자. 서로 다른 사진을 하나씩 놓는 방법은 4 × 3 × 2 × 1 = 24개다. 먼저 추가 단서가 없을 때와 있을 때의 후보 수를 예상한 뒤 단서를 바꿔 봐.',
 options:['추가 단서 없음','C ≺ B','B ≺ C','D ≺ A','C ≺ A'],
 observe:'후보가 여러 개인 경우와 0개인 경우는 각각 무엇을 뜻해? 실험에서 확인한 두 조건을 인용해 봐.',
 test:'새 자료에서는 P ≺ R, Q ≺ R만 알려져 있다. 가능한 전순서를 모두 써 봐. 관객이 R, P, Q 순으로 이야기했다면 이 증언이 촬영 순서와 모순되는지도 판단해 봐.',
 answer:'촬영 순서는 PQR과 QPR 두 가지다. R은 두 장 뒤에 있어야 하고 P와 Q는 서로 바꿀 수 있다. 말한 순서만으로는 모순을 확정할 수 없다. 반대로 “촬영 순서가 RPQ였다”라는 증언이면 두 조건 모두와 충돌한다.',
 bridge:'TEM의 장면 이동 기록이 완벽해도 그 기록만으로는 관객이 구성한 사건의 선후를 복원하기 어렵다. 시간 관계 하나를 더 관측한다면 어느 쌍을 물어볼까?',
 help:'먼저 왼쪽이 오른쪽보다 앞에 와야 하는 쌍만 적어 봐. 가능한 배열을 하나씩 지워도 돼.'
 },
 T03:{
 title:'한 줄의 답장',story:'한 사람이 “오지 마”라는 답장을 받았다. 앞서 읽은 메시지가 “여기는 위험해”였을 때와 “다시는 보고 싶지 않아”였을 때, 이 문장을 각각 어떻게 읽게 될까? 두 해석이 우연히 같을 가능성도 열어 두자.',
 question:'답장의 뜻을 결정하려면 어떤 정보를 기록해야 할까? 빠뜨려도 될 정보가 있을까?',
 hypothesis:'같은 문장이 다른 사건이 되는 조건을 네 말로 적어 봐. 그 조건이 있어도 같은 해석이 가능한 경우를 생각해 봐.',
 pages:[
 ['함수는 어떤 약속인가','맥락을 위험, 결별, 미상 세 경우로 정하자. 입력으로 허용한 이 목록이 정의역이다. 해석 후보 {보호, 거절, 보류}는 공역이다. 함수 f는 정의역의 각 입력에 공역의 값 하나씩을 정해 주는 규칙이다.','f(위험) = 보호라고 쓰면 위험이라는 입력에서 보호라는 해석을 택했다는 뜻이다. 어떤 입력을 아예 비워 두면 이 정의역 전체에 대한 함수가 완성되지 않는다. 보류를 명시적인 값으로 두는 것과 빈칸은 다르다.','두 입력이 모두 보호로 이어지면 함수일 수 있을까?',['가능하다','불가능하다'],0,'서로 다른 입력이 같은 값으로 갈 수 있다. 한 입력이 어디로 가는지가 하나로 정해져야 한다.','입력마다 화살표가 몇 개 나가는지 세어 봐.'],
 ['문장만으로 충분한가','같은 “오지 마”에 관객 두 명이 보호와 거절로 답했다. 문장만을 입력으로 삼고 두 답을 그대로 보존하는 단일값 함수는 만들 수 없다.','문장 s와 맥락 c를 한 쌍 (s, c)으로 넣는 f(s, c)를 시험하자. 여전히 같은 쌍에 여러 답이 나올 수 있다. 그때는 관객이나 시점을 더 기록하거나, 결과를 확률분포로 표현하는 방법도 있다. 변수를 추가하면 새 사례에서도 예측이 나아지는지 따져야 한다.','같은 입력에 다른 답이 나오면 맥락 누락이 유일한 원인일까?',['그렇다','아니다'],1,'답변의 변동이나 분류 오류도 가능하다. 입력을 바꾸는 선택은 검증해야 한다.','같은 사람이 두 번 답할 때 달라질 수 있는 것도 생각해 봐.'],
 ['나올 수 있는 값과 실제 나온 값','f가 위험과 미상을 보호로, 결별을 거절로 보낸다고 하자. 실제 도달한 값의 모임인 치역은 {보호, 거절}이다. 공역에 있는 보류는 쓰이지 않았다.','서로 다른 입력이 항상 다른 출력으로 가면 단사다. 공역의 모든 값에 도달하면 전사다. 둘 다 성립하면 전단사다. 이 예에서는 보호에 두 입력이 모이고 보류에는 아무것도 도달하지 않는다.','공역을 {보호, 거절}로 좁히면 무엇이 바뀔까?',['단사가 된다','전사가 된다'],1,'도달하지 못한 공역 원소가 사라졌다. 보호에 두 입력이 모이는 문제는 그대로다.','목적지의 목록과 실제 도착한 곳을 따로 써 봐.'],
 ['역상으로 돌아가기','보호라는 결과를 봤다고 하자. 이 결과와 양립하는 모든 입력을 모으면 f⁻¹({보호}) = {위험, 미상}이다. 이 집합을 역상이라고 한다.','역상은 원인을 한 개로 복원해 주지 않아도 정의된다. 역함수가 없어도 역상을 구할 수 있다. 보류로 가는 입력이 하나도 없다면 그 역상은 빈집합 ∅이다.','관객이 보호라고 답했다. 반드시 위험 문맥을 봤을까?',['단정할 수 없다','반드시 그렇다'],0,'미상에서도 보호라는 답이 나온다. 출력 하나로 입력을 특정할 수 없다.','화살표를 거꾸로 따라가며 출발점을 모두 모아 봐.'],
 ['뜻을 점수로 바꾸면','맥락에서 해석으로 가는 함수를 f, 해석에서 감정 표지로 가는 함수를 g라고 쓰자. (g ∘ f)(c)는 먼저 f를 적용하고 그 결과에 g를 적용하라는 뜻이다.','보호와 거절 모두를 불안으로 기록하는 분류기를 가정하자. 해석이 바뀌어도 관측한 표지는 같다. 서로 다른 해석이 한 표지에 모이면 맥락을 복원할 수 있는 범위도 좁아진다.','g가 두 해석에 같은 표지를 주면, 표지가 같다는 사실로 해석의 일치를 보장할까?',['보장한다','보장하지 못한다'],1,'어느 단계에서 정보가 사라지는지 확인하려면 분류 전 발화와 분류 결과를 함께 남겨야 한다.','서로 다른 두 문장을 한 단어로 요약하면 무엇이 지워질까?']
 ],
 lab:'같은 문장에 대한 가상 해석표를 바꿔 보자. 해석을 그대로 남길 때와 감정 표지 하나로 줄일 때, 관찰값에서 되짚을 수 있는 맥락이 몇 개인지 예상해 봐.',
 options:['해석을 그대로 관찰','보호와 거절을 모두 불안으로 기록'],
 observe:'분류 방식만 바꿨을 때 역상이 어떻게 달라졌어? 실제 관객에게 추가로 묻고 싶은 질문을 하나 설계해 봐.',
 test:'맥락 A, B, C에서 f의 출력은 각각 애정, 후회, 경계다. g는 애정과 후회를 슬픔으로, 경계를 긴장으로 보낸다. 합성함수에서 슬픔의 역상을 구해 봐. 슬픔이 두 번 관측된 경우 해석이 변했을 가능성을 예시로 설명해 봐.',
 answer:'A와 B 모두 슬픔에 도달하므로 역상은 {A, B}다. A에서 B로 바뀌면 애정이 후회로 변해도 표지는 슬픔이다. A가 계속 반복된 경우와 관측 결과가 같으므로 표지만 보고 변화가 있었다고 단정할 수도 없다.',
 bridge:'TEM의 분류기는 발화에 표지를 붙인다. 해석에서 발화로 옮길 때도 정보가 사라질 수 있다. 두 과정 중 어디에서 차이가 지워졌는지 구별할 관측을 제안해 봐.',
 help:'입력 → 해석 → 기록된 표지를 한 줄씩 써 봐. 같은 표지로 끝나는 모든 줄의 첫 칸이 역상이야.'
 }
}

const permutations=s=>s?[...s].flatMap(c=>permutations(s.replace(c,'')).map(rest=>c+rest)):['']
const orders=permutations('ABCD')
export function runLab(id,d){
 const mode=Number(d.mode||0)
 if(id==='T02'){
  const pairs=['AB','BD', ['', 'CB','BC','DA','CA'][mode]].filter(Boolean)
  const valid=orders.filter(s=>pairs.every(([a,b])=>s.indexOf(a)<s.indexOf(b)))
  return [pairs.map(x=>[...x].join(' ≺ ')).join(', '),valid.length+' / 24개',...valid.map(x=>[...x].join(' → ')),...(!valid.length?['모든 조건을 만족하는 배열이 없어. 서로 충돌하는 단서를 찾아 봐.']:[])]
 }
 const inputs=['위험','결별','미상'],values=['보호','거절','보류']
 const meanings=inputs.map((_,i)=>values[Number(d['f'+i]??i)])
 const outputs=meanings.map(x=>mode&&x!=='보류'?'불안':x)
 const targets=mode?['불안','보류']:values
 return [...inputs.map((s,i)=>s+' → '+meanings[i]+(mode?' → '+outputs[i]:'')), ...targets.map(y=>y+'의 역상 = '+(outputs.includes(y)?'{'+inputs.filter((_,i)=>outputs[i]===y).join(', ')+'}':'∅'))]
}
const labAsk='결과를 보기 전에 예상과 근거를 적어 봐.'
const contrast='해설과 네 판단이 갈린 지점이나 해설에서 빠진 전제를 적어 봐.'
const verdict='최초 가설을 유지·수정·기각·보류 중 어떻게 판정할까? 그 이유와 다음에 필요한 증거를 적어 봐.'
const prompts=c=>[[],[['question',c.question]],[['rule',c.hypothesis]],[['explain','네 사례에서 가장 중요한 수학적 조건 하나를 설명해 봐.']],[['prediction',labAsk],['finding',c.observe]],[['proof',c.test]],[['delta',contrast]],[['verdict',verdict]]]
export function labSheet(id,key){
 const c=courses[id]
 if(key==='case')return [c.title,c.story,c.question]
 if(key==='lab')return ['실험 기록',c.lab,...c.options,c.observe]
 return c.pages[Number(key.slice(1))].slice(0,4)
}
export function labContext(id,r){
 const c=courses[id],d=r.inquiry||{},p=r.phase,j=d.page||0
 const material=[c.story,c.story,c.story,[...labSheet(id,'p'+j),...c.pages[j][4]],d.show?[c.lab,...runLab(id,d)]:c.lab,c.test,[c.answer,c.bridge],d.rule][p]
 return {phase:p===4?'EXPERIMENT':p>=6?'RESOLUTION':'ACQUISITION',step:stages[p],material,focus:prompts(c)[p].map(x=>x[1]),plain:[c.question,'무엇을 직접 확인했고 무엇을 네가 추측했는지 나눠 봐.',c.hypothesis,c.pages[j][7],c.help,c.help,contrast,verdict][p],rules:'현재 문제의 뜻부터 설명하고 독립 답안을 대신 쓰지 않는다.'}
}
export function labView(e,r,folio,esc){
 const c=courses[e.id],d=r.inquiry??={},p=r.phase,j=d.page||0
 const [title,a,b,q,opts,answer,why]=c.pages[j]
 const field=([k,label])=>`<label>${label}<textarea data-write="${k}" ${d['saved'+p]?'readonly':''}>${esc(d[k])}</textarea></label>`
 const fields=prompts(c)[p],form=fields.map(field).join('')
 const select=(k,label,items,i=0)=>`<label>${label}<select data-setting="${k}">${items.map((x,n)=>`<option value="${n}" ${Number(d[k]??i)===n?'selected':''}>${x}</option>`).join('')}</select></label>`
 let body=''
 if(p<=2)body=`<h2>${c.title}</h2><p>${c.story}</p>${p===0?'<small>가상 사례 · 먼저 떠오른 생각을 적거나 교재를 바로 열어도 돼.</small>'+folio('case'):p===2?'<blockquote>'+esc(d.question)+'</blockquote>':''}${form}`
 if(p===3)body=`<div class="eyebrow">교재 · ${j+1} / ${c.pages.length}</div><div class="tem-pages">${c.pages.map((x,i)=>`<button class="${i===j?'active':''}" data-read="${i}">${i+1}${d['pass'+i]?' ✓':''}</button>`).join('')}</div>
 <details><summary>사건 다시 읽기</summary><p>${c.story}</p></details>
 <article><h2>${title}</h2><p>${a}</p><p>${b}</p></article>${folio('p'+j)}
 <div class="tem-quiz stack"><h3>${q}</h3>${opts.map((o,i)=>`<button data-answer-lab="${i}">${d['pass'+j]&&answer===i?'✓ ':''}${o}</button>`).join('')}<output aria-live="polite" id="response">${d['pass'+j]?why:''}</output></div>
 ${j<c.pages.length-1?'<button data-read="'+(j+1)+'">다음 쪽 →</button>':form}`
 if(p===4)body=`<h2>${e.id==='T02'?'단서 하나로 좁혀지는 순서':'해석이 같아 보이는 순간'}</h2><p>${c.story}</p><p>${c.lab}</p>${field(fields[0])}
 ${d.show?`<div class="stack">${select('mode','비교 조건',c.options)}${e.id==='T03'?['위험','결별','미상'].map((x,i)=>select('f'+i,x+' 문맥의 해석',['보호','거절','보류'],i)).join(''):''}
 <div class="tem-log" id="calculated" aria-live="polite">${esc(runLab(e.id,d).join('\n'))}</div>
 <button id="keepResult">현재 결과 기록</button><div class="tem-log" id="runs">${esc((d.log||[]).join('\n\n'))}</div>${folio('lab')}${field(fields[1])}</div>`:'<button id="showLab">실험 열기</button>'}`
 if(p===5)body='<h2>새 사례로 검증하기</h2>'+form+'<small>제출하면 원문이 보존돼. 해설은 언제든 열 수 있어. 서술은 자동 채점하지 않아.</small>'
 if(p===6)body=`<h2>내 풀이와 대조하기</h2><p>${c.test}</p><blockquote>${esc(d.proof)}</blockquote><p>${c.answer}</p><h3>TEM v2.0에 적용하기</h3><p>${c.bridge}</p>${form}`
 if(p===7)body=`<h2>처음 생각과 비교하기</h2><blockquote>${esc(d.rule||'최초 가설 기록 없음')}</blockquote><p>${esc(d.finding)}</p>${form}${r.finished?'<div class="notice">판정 저장 완료 · 1일, 7일, 28일 뒤 복습</div><button id="review">복습 기록 남기기</button>':''}`
 return `<div class="inquiry"><header class="hero"><div class="eyebrow">TEM / 0${e.week} · 정의와 존재론</div><h1>${e.title}</h1><p>${e.scope}</p><small>${r.finished?'판정 완료':'원하는 단계부터 시작 · 해설도 자유 열람'}</small></header>
 <nav class="tem-pages">${stages.map((s,i)=>`<button data-step="${i}" class="${p===i?'active':''}" >${s}${d['saved'+i]?' ✓':''}</button>`).join('')}</nav>
 <section class="panel stack">${body}<output role="alert" id="labWarning"></output>
 ${p===7&&r.finished?'':p===3&&j<c.pages.length-1||p===4&&!d.show?'':'<button class="primary" id="continueLab">'+(p===7?'최종 판정 저장':p===0||d['saved'+p]?'다음 단계 →':'기록 제출 후 다음 단계 →')+'</button>'}${p<7?'<button data-step="'+(p+1)+'">기록 없이 다음 단계 →</button>':'<button data-nav="M">24주 계획으로 →</button>'}</section>
 <section class="panel stack"><label>개인 연구 노트 · 자동 저장<textarea id="notes">${esc(r.notes)}</textarea></label><label>학습 시간 (분)<input id="mins" type="number" min="0" value="${esc(r.minutes)}"></label></section></div>`
}
export function bindLab(r,{id,save,render,append,finish}){
 const d=r.inquiry,c=courses[id],p=r.phase,j=d.page||0
 const click=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b))
 const refresh=()=>{save();render();document.querySelector('.inquiry .panel')?.scrollIntoView({block:'start'})}
 const warn=t=>document.getElementById('labWarning').textContent=t
 click('[data-step]',b=>{r.phase=+b.dataset.step;if(r.phase===6&&!d.saved5)d.solutionViewedBeforeTrial=true;refresh()})
 click('[data-read]',b=>{d.page=+b.dataset.read;refresh()})
 click('[data-answer-lab]',b=>{
  if(+b.dataset.answerLab===c.pages[j][5]){d['pass'+j]=true;save();render()}
  else document.getElementById('response').textContent=c.pages[j][7]
 })
 document.querySelectorAll('[data-write]').forEach(el=>el.oninput=()=>{d[el.dataset.write]=el.value;warn('');save()})
 click('#showLab',()=>{d.show=true;refresh()})
 document.querySelectorAll('[data-setting]').forEach(el=>el.onchange=()=>{d[el.dataset.setting]=+el.value;document.getElementById('calculated').textContent=runLab(id,d).join('\n');save()})
 click('#keepResult',()=>{
  const line=runLab(id,d).join(' · ')
  d.log=[...new Set([...(d.log||[]),line])]
  document.getElementById('runs').textContent=d.log.join('\n\n');save()
 })
 click('#continueLab',()=>{
  if(!d['saved'+p]){
   const fields=prompts(c)[p]
   if(fields.some(([k])=>!d[k]?.trim()))return warn('제출할 글을 채워 줘. 위 메뉴로 다른 단계부터 살펴봐도 돼.')
   if(p===4&&!d.log?.length)return warn('비교할 결과를 먼저 기록해 줘.')
   if(p===7&&!d.saved5)return warn('완료로 표시하려면 독립 검증에서 풀이를 먼저 제출해 줘.')
   const text=[...(p===4?d.log:[]),...fields.map(([k,label])=>label+'\n'+d[k])].join('\n\n')
   if(p===2)r.initial={raw:text,at:new Date().toISOString()}
   if(p)append(r,stages[p],text,p===5?{independent:!d.solutionViewedBeforeTrial}:{})
   d['saved'+p]=true
   if(p===7){r.final=text;r.finished=true;finish()}
  }
  r.phase=Math.min(7,p+1);refresh()
 })
}
