import {plan,parts} from './curriculum.js'

export const stages=['사건','나의 의문','최초 가설','수학 학습','실험','독립 검증','기존 연구와 대조','판정']
export const rubric=[['개념과 계산',20],['숨은 전제 발견',20],['독립적인 질문',20],['반례와 논증',15],['대안 모델',15],['검증 설계와 한계',10]]
export function switcher(active){
 return '<nav class="tem-pages" aria-label="강의 선택"><button data-nav="M">수학 24주</button>'+plan.filter(e=>e.published).map(e=>'<button data-open="'+e.id+'" title="'+e.title+'" class="'+(e.id===active?'active':'')+'">'+e.week+'강 · '+['동일성','순서','함수'][e.week-1]+'</button>').join('')+'</nav>'
}
export function roadmap(states={}){
 const state=e=>states[e.id]||{phase:0}

 return `<div class="inquiry"><header class="hero">
 <div class="eyebrow">TEM v2.0 · 24 weeks · 12–15 h per week</div>
 <h1>TEM Foundations<br>&amp; Critical Inquiry</h1>
 <p>이본론 v2.0 초안의 가정을 찾아 직접 시험합니다. 매 4주마다 남은 의문을 기준으로 다음 연구 방향을 다시 정합니다.</p>
 <p>1–3강의 모든 단계와 교재를 자유롭게 열람할 수 있습니다. 제출과 진도는 별도입니다. 4–24강은 상세 교재 준비 중이며 학습 범위를 미리 확인할 수 있습니다.</p>
 <details><summary>연구 방식과 평가 기준</summary><p>${stages.join(' → ')}</p><p>매주 12–15시간, 총 288–360시간을 계획합니다. 각 단계에서 스터디 파트너에게 질문할 수 있습니다. 해설도 자유롭게 열람합니다. 독립 검증을 원하면 해설을 보기 전에 답을 제출하세요.</p>
 <p>${rubric.map(([k,w])=>k+' '+w+'%').join(' · ')}</p></details></header>
 ${parts.map(([part,q,out],i)=>`<section class="tem-group"><div class="eyebrow">Part 0${i+1} / ${part}</div><h2>${q}</h2>
 <div class="list">${plan.filter(e=>e.part===i).map(e=>`<${e.published?'button data-open="'+e.id+'"':'div'} class="episode tem-row ${e.published?'live':''}"><span>${String(e.week).padStart(2,'0')}</span><div><strong>${e.title}</strong><small>${e.scope}</small></div><small>${e.published?state(e).finished?'완료 ✓':stages[state(e).phase]+' →':'준비 중'}</small></${e.published?'button':'div'}>`).join('')}</div>
 <p class="muted">연구 기록 · ${out}</p></section>`).join('')}</div>`
}

const incident='한 작품에서 작가는 네 장면을 만들었다. 1은 떠나는 기차, 2는 뒤늦게 발견한 편지, 3은 받지 못한 전화, 4는 빈 승강장이다. 세 관객은 같은 작품을 각자 한 번씩 걸었다. 아래는 각 회차에서 관객이 실제로 본 순서다.'
const original=['1234','14','1324']
const researchQuestion='기억의 동일성은 정말 동치관계여야 할까? 동일성, 유사성, 계보적 연속성을 구별하고, 사건의 의미가 맥락에 의존한다는 반례에서 시작한다.'
const intro='<div class="notice"><strong>T01 개정 · 연구 질문</strong><p>'+researchQuestion+'</p><p>사건의 독립성을 가정하지 않는다. 동치관계는 겹치지 않는 분류를 위한 조건이지 모든 기억 관계에 필수인 것은 아니다. 비교 대상과 연구 목적부터 정하자.</p></div>'
const pages=[
 ['어떤 것을 하나로 셀까?',
 '승강장이 두 번 등장한다고 하자. 같은 장소를 두 번 본 걸까, 떠나기 전과 후라는 두 사건을 본 걸까? 수학을 시작할 때 제일 먼저 할 일은 무엇을 한 개로 셀지 정하는 일이다. 이번에는 작가가 나눈 장면에 번호를 붙인다. 이 선택 자체도 나중에 바꿔 볼 수 있다.',
 '집합은 서로 구별되는 것들의 모임이다. 그 안의 항목을 원소라고 한다. S = {1, 2, 3, 4}라고 쓰면 2 ∈ S는 “2번 장면이 S에 속한다”, 5 ∉ S는 “5번이 없다”로 읽는다. |S|는 서로 다른 원소의 수이므로 4다.',
 '집합 {1, 3}과 {3, 1, 3}은 같다. 나열 순서와 중복이 집합의 내용에 영향을 주지 않기 때문이다. 반면 실은 한 회차의 방문 기록이다. (1, 3)과 (3, 1)은 서로 다른 실이다. 무엇을 하나로 묶느냐에 따라 되찾을 수 없는 정보가 생긴다.',
 '실 (2, 4, 2, 1)을 방문한 장면의 집합으로 바꾸면 원소는 몇 개인가?', ['4개','3개','2개'],1,'2번은 두 번 등장하지만 원소는 1, 2, 4 세 개다. 이 집합에서 2번의 재방문을 읽어낼 수 없다.'],
 ['같다는 말을 판정 규칙으로 바꾸기',
 '이번에는 장면 대신 실을 한 개씩 센다. X = {A, B, C}에서 A는 한 회차 전체다. A와 B를 비교하는 규칙을 R이라고 부르자. A R B는 “A와 B가 규칙 R을 만족한다”라는 한 문장이다. 곱셈 기호가 아니다.',
 '비교 가능한 모든 순서쌍을 모으면 X × X가 된다. 첫 칸 세 가지와 둘째 칸 세 가지를 조합하면 자기 자신을 포함해 아홉 쌍이다. 이 중 조건을 통과한 쌍들만 모은 집합이 관계 R이다. 기호로는 R ⊆ X × X라고 쓴다.',
 '예컨대 “앞 실이 뒤 실보다 짧다”를 고르면 (B, A)는 들어가고 (A, B)는 빠진다. “길이가 같다”를 고르면 (A, C)와 (C, A)가 모두 들어간다. 같은 자료 위에서도 관계는 여러 개를 만들 수 있다.',
 '“앞 실의 모든 장면이 뒤 실에도 있다”라는 규칙에서 U = (1, 4), V = (4, 2, 1)이라면?', ['U R V만 성립','V R U만 성립','양쪽 다 성립'],0,'U의 1과 4는 모두 V에 있다. V의 2는 U에 없다. 순서는 이 규칙에 들어 있지 않다.'],
 ['분류표에 필요한 세 조건',
 '기록마다 한 묶음씩 배정하고 같은 묶음에 속한다는 뜻으로 R을 쓰고 싶다고 하자. 그러면 세 가지를 요구할 이유가 생긴다. 먼저 어떤 실 x도 자기 자신과 같은 묶음이어야 한다. 이것이 반사성이다. 모든 x에 대해 x R x라고 쓴다.',
 '둘째, x가 y와 같은 묶음이면 y도 x와 같은 묶음이다. 이것이 대칭성이다. 셋째, x와 y가 한 묶음이고 y와 z가 한 묶음이면 x와 z도 한 묶음이어야 한다. 이것이 추이성이다. 세 조건을 모두 만족하는 관계를 동치관계라 한다.',
 '예를 들어 실의 첫 장면이 같은지 비교하자. 각 실은 자신의 첫 장면을 공유하고, 비교 순서를 바꿔도 같음은 유지된다. x와 y가 2로 시작하고 y와 z가 같은 장면으로 시작한다면 z도 2로 시작한다. 이 논리는 첫 장면이 무엇이든 통한다. 여기서는 빈 실을 제외했다.',
 '세 조건 중 “비교 방향을 뒤집어도 판정이 유지된다”에 해당하는 것은?', ['추이성','대칭성','반사성'],1,'x R y이면 y R x라는 대칭성이다. 세 번째 실을 끌어들일 필요가 없다.'],
 ['하나의 반례로 충분한 이유',
 '“모든 기록에서 성립한다”는 문장을 반박하려면 조건을 지키면서 결론이 깨지는 사례 하나면 된다. 반면 백 번 성공했다고 모든 경우를 증명한 것은 아니다. 범위를 먼저 확인하자. 실 세 개만 있는 표와 앞으로 생길 모든 실은 다른 범위다.',
 '예를 들어 “두 실의 길이 차이가 1 이하다”라는 규칙을 보자. 길이가 2, 3, 4인 실을 차례로 놓으면 이웃한 두 쌍의 차이는 각각 1이지만 양 끝의 차이는 2다. 앞의 두 비교가 성립해도 끝의 비교가 깨진다.',
 '이런 규칙도 비슷한 길이의 이본을 추천하는 데는 쓸 수 있다. 겹치지 않는 묶음으로 분류하려면 문제가 생긴다. 하나의 반례가 반박하는 문장의 범위를 정확하게 써야 한다.',
 '추이성을 깨뜨리려면 어떤 세 판정이 필요한가? 순서는 XY, YZ, XZ다.', ['참 · 거짓 · 거짓','참 · 참 · 참','참 · 참 · 거짓'],2,'앞의 두 조건이 전부 성립한 상태에서 끝의 결론만 거짓이어야 한다.'],
 ['묶고 나서 지워지는 것',
 '동치관계를 고르면 한 실 x와 같은 것으로 판정된 모든 실을 [x]라고 쓴다. 이를 동치류라고 한다. 두 동치류에 공통 원소 y가 있으면 대칭성과 추이성을 이용해 양쪽 원소가 전부 같은 묶음에 들어감을 보일 수 있다. 따라서 각 묶음은 완전히 같거나 겹치지 않는다.',
 '예를 들어 실 (1, 2), (2, 1), (1, 3)을 방문 장면의 집합으로 분류해 보자. 첫 두 실은 {1, 2}에, 마지막 실은 {1, 3}에 속한다. 각 묶음에 이름표 하나만 남겨 놓으면 첫 두 실의 순서 차이는 사라진다.',
 '이제 편지가 전화보다 먼저 나오는지에 따라 독자가 사건의 책임을 다르게 해석한다는 가설을 세웠다고 하자. 조사 전에 순서를 버리면 그 가설을 시험할 수 없다. 수학적으로 깔끔한 분류도 연구 질문에 따라 부적절해진다.',
 '“같은 장면 집합”으로 묶고 이름표만 남겼을 때 항상 복원할 수 있는 것은?', ['각 장면의 등장 여부','최초 장면의 번호','각 장면의 방문 횟수'],0,'집합의 이름표는 등장 여부를 보존한다. 순서와 중복은 따로 기록해야 한다.'],
 ['무엇을 비교했는지 끝까지 추적하기',
 'TEM의 한 회차에는 적어도 세 가지를 구분할 수 있다. 방문한 장면, 지나간 순서, 각 장면에서 남긴 말이다. 같은 순서로 읽은 두 사람이 편지를 각각 위로와 협박으로 받아들였다고 해 보자. 경로 기록만 놓고 보면 이 차이는 보이지 않는다.',
 '첫 번째 질문은 정한 규칙이 의도한 수학적 성질을 갖는가다. 두 번째 질문은 그 성질로 관객이 느끼는 같음까지 설명할 수 있는가다. 첫 질문에는 증명이나 반례가, 두 번째에는 관객의 판단과 대안 설명을 비교할 자료가 필요하다.',
 '실험에서는 한 쌍의 실에서 양쪽에 모두 등장한 장면만 남긴 뒤 상대적 순서를 비교한다. 예를 들어 (1, 3, 2)와 (3, 4, 2)의 공통 장면은 {2, 3}이다. 양쪽에 남는 순서는 모두 (3, 2)다. 공통 장면이 하나 이하이면 순서가 뒤집힌 쌍 자체가 없다. 이때 어떤 판정을 내릴지도 연구자의 선택이다.',
 '두 실의 전체 장면 번호와 순서가 일치한다는 사실만으로 얻을 수 있는 결론은?', ['두 관객의 해석이 같다','두 실의 순서 기록이 같다','두 관객의 감정 강도가 같다'],1,'말과 해석을 별도로 관찰하지 않았다면 순서에 관한 결론까지만 지지된다.'],
 ['동일성·유사성·계보적 연속성',
 'A와 B가 닮고 B와 C가 닮아도 A와 C는 크게 다를 수 있다. 두 기록이 완전히 일치하는 관계와 얼마나 닮았는지 비교하는 관계는 다르다. 유사성을 기준값으로 잘라도 추이성이 자동으로 성립하지 않는다.',
 'M₀ → M₁ → M₂에서 기억이 조금씩 변해 첫 기억과 마지막 기억이 크게 달라져도 같은 기원에서 파생됐을 수 있다. 직접 파생 관계는 보통 대칭적이지 않으며 조상 관계는 시간 방향을 가진다.',
 '기록의 완전 일치 R=, 유사성 점수 s(A,B), 파생 관계 A→B를 따로 정의하자. 동일한 기원은 내용이 닮았다는 사실만으로 증명할 수 없다.',
 '내용이 변했지만 같은 원본에서 파생되었다는 근거를 확인했다면?', ['내용이 완전히 동일하다','계보적 연속성이 있다','유사성은 100%다'],1,'계보의 연속성이 내용의 동일성이나 유사성까지 보장하지는 않는다.'],
 ['사건은 독립적인 원소인가?',
 '포옹, 선물, 약속이라는 장면 번호를 유지해도 나중에 기만 사실을 알면 앞선 장면의 의미가 달라질 수 있다. 원본의 장면 번호와 경험된 사건을 구분한다.',
 'aᵢ는 관측용 장면 ID, eᵢ(t)는 시점 t에 경험된 사건이다. e₁(t₀)=친밀함, e₁(t₁)=기만 의심이라면 같은 번호에도 경험의 의미가 다르다. 같은 ID만으로 경험의 동일성을 선언하지 않는다.',
 '외부 폭로 없이 스스로 모순을 발견해 의미를 바꾸는 경우도 생각할 수 있다. 외부 입력과 내생적 재편집의 구분은 연구 가설이며 실제 발생 여부는 검증해야 한다.',
 '번호와 순서가 일치하고 의미는 다르다면 확실히 같다 할 수 있는 것은?', ['해석','기억의 기원','관측된 장면 번호와 순서'],2,'해석과 원소의 계보를 확인하려면 추가 근거가 필요하다.'],
 ['해석의 의존 관계',
 '포옹과 선물은 “상대가 나를 아낀다”라는 해석의 근거이고 그 해석은 “약속을 믿어도 된다”라는 판단의 근거라고 하자. 사건의 인과관계와 해석 사이의 근거 관계를 구별한다.',
 '해석을 노드로 두고 i→j를 해석 j가 해석 i에 의존한다는 뜻으로 정의한다. 예를 들어 Dᵢⱼ=1은 직접 의존, 0은 기록된 직접 의존 없음이다. 이 방향을 시간 순서나 물리적 인과와 혼동하지 않는다.',
 'i의 근거가 흔들리면 j도 재검토할 수 있으나 독립적인 근거가 남아 있으면 반드시 무효가 되는 것은 아니다. TEM H3의 관계 거리 전파와 해석 의존 전파를 경쟁 가설로 비교해 보자.',
 '해석 j의 근거가 i와 k이며 i만 무너지면?', ['j는 반드시 거짓이다','j의 다른 근거도 검토해야 한다','k도 반드시 무너진다'],1,'한 근거의 붕괴는 결론의 무효를 자동으로 보장하지 않는다.'],
 ['같은 폭로, 서로 다른 재구성',
 '모순된 새 정보를 만나면 주체는 과거 의미 수정, 시간적 동일성 분리, 관계 재해석, 새 정보 거부, 자기상 수정, 모순 수용 등 서로 다른 재구성을 선택할 수 있다.',
 '“그때는 진심이었지만 지금은 아니다”와 “그때부터 거짓이었다”는 서로 다른 이본이다. 무엇을 보존하고 무엇을 변경하는지 원소·순서·관계·의미·계보로 나누어 보자.',
 '기록을 직접 편집하게 하면 수정·분리·통합·화살표 변경의 대응을 관측할 수 있다. 기존 기록을 보여주는 행위 자체가 기억을 바꿀 수도 있어, 기록을 보여주지 않는 조건과 비교해야 한다. 이는 검증할 연구 설계다.',
 '기록을 보여준 조건과 보여주지 않은 조건을 비교하는 이유는?', ['원기록이 정답이어서','관측 자체의 영향을 구별하려고','두 조건은 반드시 같아서'],1,'기록 열람이 현재 해석을 바꾸는 효과를 분리하려는 것이다.']
]
const pageOrder=[3,2,6,0,1,5,7,8,4,9]
const currentPage=d=>Number.isInteger(d.page)&&pages[d.page]?d.page:pageOrder[0]
const saved=(r,p)=>r.inquiry?.completedStages!=null?r.inquiry.completedStages.includes(p):p<r.phase||!!r.finished
export function sheet(key){
 if(key==='case')return ['세 관객의 실',researchQuestion,incident,...original.map((x,i)=>'ABC'[i]+'   '+[...x].join(' → '))]
 if(key==='lab')return ['나만의 반례','실 세 개를 직접 만들고 AB, BC, AC를 비교한다. 규칙을 바꾸어 다시 시험한다.']
 const [title,...rest]=pages[Number(key.slice(1))]
 return [title,...rest.slice(0,4)]
}

export function compare(x,y,method){
 const a=[...x].filter(c=>y.includes(c)).join(''),b=[...y].filter(c=>x.includes(c)).join('')
 const same=method==='exact'?x===y:method==='set'?[...x].sort().join('')===[...y].sort().join(''):a===b
 return {a,b,same}
}
const methods={shared:'공통 장면의 상대 순서가 같다',set:'방문한 장면 집합이 같다',exact:'실 전체가 순서까지 같다'}
const pathLine=s=>[...s].join(' → ')||'∅'
const tracks=paths=>`<div class="tem-paths">${paths.map((x,i)=>`<div><b>${'ABC'[i]}</b>${[...x].map(s=>`<span>${s}</span>`).join('<i>→</i>')}</div>`).join('')}</div>`
function experiment(d){
 const paths=original.map((x,i)=>d['route'+i]??x)
 if(!paths.every(x=>/^[1-6]{1,6}$/.test(x)&&new Set(x).size===x.length))return '<p>한 실에 1부터 6까지의 숫자를 중복 없이 붙여 써 주세요. 한 장면 이상이 필요합니다.</p>'
 const method=d.method||'shared'
 const pairs=[[0,1],[1,2],[0,2]].map(([i,j])=>compare(paths[i],paths[j],method))
 const broken=pairs.filter(p=>p.same).length===2
 return tracks(paths)+pairs.map(({a,b,same},i)=>`<div class="line"><b>${['AB','BC','AC'][i]}</b><span>${method==='shared'?pathLine(a)+' / '+pathLine(b):''}</span><strong>${same?'성립':'불성립'}</strong></div>`).join('')+
 `<p class="notice">${broken?'세 쌍 중 두 쌍만 성립합니다. 성립한 두 쌍에 공통으로 등장한 실을 가운데 놓고 추이성을 검사하세요.':'지금 세 실에서는 추이성이 깨지지 않습니다. 이 결과를 모든 실에 적용하려면 일반적인 근거가 필요합니다.'}</p>`
}
const prompts=[
 [],[['question','기록을 보면서 처음 생긴 의문을 네 말로 써 봐.']],
 [['rule','무엇을 비교하려는가: 기록의 동일성, 유사성, 계보적 연속성? 장면의 맥락 의존성까지 고려하여 기준을 제안하거나 하나로 묶기 어려운 이유를 적어 봐.'],['predict','AB, BC, AC에서 확인 가능한 것과 판단을 보류할 것을 구분해 봐.'],['risk','어떤 사례가 나오면 네 기준을 바꾸겠어?']],
 [['explain','장면 번호와 경험된 사건 중 무엇을 비교할지 정해 봐. 그 목적에 반사성·대칭성·추이성이 각각 필요할까? 채택하거나 거부할 근거를 사례로 설명해 봐. 세 조건을 모두 거부하거나 판단을 보류해도 돼.']],
 [['prediction','두 기준의 판정이 어디서 갈릴지 먼저 예상해 봐.'],['finding','직접 만든 세 실과 두 규칙의 결과를 근거로 최초 가설을 검토해 봐.'],['alternative','순서, 유사성, 계보, 해석 의존 관계 중 대안 기준을 제안하고 그 기준이 놓치는 정보를 적어 봐.']],
 [['proof','세 조건을 하나씩 판단해 봐. 성립하면 일반적인 이유를, 깨지면 구체적인 반례를 적어 봐.'],['limit','이 규칙을 어떤 용도로 쓸 수 있을까? 판단에 필요한 추가 자료도 적어 봐.']],
 [['delta','네가 먼저 발견한 것과 대조 후 새로 발견한 것을 구분해 적어 봐.']],
 [['verdict','판정의 근거와 이 결론이 적용되는 범위를 적어 봐.'],['next','다음에 검증할 질문과 네 판단을 바꿀 관찰 결과를 적어 봐.']]
]
const contextLesson='두 관객에게 제시된 2번 편지의 문장은 글자 하나까지 같다. 전화의 내용을 알기 전과 후에도 그 편지를 하나의 사건으로 세어야 할까? a₂는 원문을 다시 찾는 번호다. e₂(t)는 시점 t에 그 편지가 관객에게 어떤 사건으로 성립했는지를 가리킨다. 같은 번호를 붙였다는 사실만으로 두 경험의 같음이나 다름이 결정되지는 않는다.'
const contextQuestion='동치관계는 대상을 서로 겹치지 않는 묶음으로 나누려는 경우에 적합하다. 지금 원하는 게 분류인지, 한 해석이 다른 해석으로 이어진 과정을 추적하는 것인지 먼저 정해 보자. 예를 들어 “앞 해석에서 다음 해석이 파생됐다”는 관계는 거꾸로 읽어도 될까?'
const revisits=[
 ['처음 읽은 날','편지에 “그날은 역에 오지 마”라고 적혀 있다.'],
 ['전화 내용을 안 뒤','녹음된 전화에서 “그날 역에서 널 기다리는 사람이 있어. 위험해”라는 말을 듣는다.'],
 ['사흘 뒤','새 장면을 보지 않았다. 문득 편지의 날짜가 기차표의 날짜와 달랐다는 걸 스스로 알아챈다.']
]
const revisionPrompt=['revisionNote','같은 편지를 세 번 해석했을 때 어떤 변화가 있었어? 달라지지 않은 경우까지 포함해, ① 장면 번호 ② 경험의 의미 ③ 둘 사이의 대응 근거를 구별해 봐.']
const decisions=['유지','수정','기각','판단 보류']
const testText='새 자료에서 모든 실은 비어 있지 않다. 두 실에 공통으로 등장하는 장면이 하나 이상이면 같은 묶음으로 분류하자는 제안이 나왔다. 장면은 1–6 중에서 고른다.'
// The tutor API has three teaching modes. Keep the exact eight-step
// workflow and the page being read separate from the type of help.
export function studyContext(r){
 const d=r.inquiry||{},p=d.view??r.phase,j=currentPage(d)
 const phase=p===4?'EXPERIMENT':p>=6?'RESOLUTION':'ACQUISITION'
 const focus=prompts[p].map(([,label])=>label)
 let material,plain
 if(p<=2){
  material=sheet('case')
  plain=[
   '한 사람이 본 장면을 차례대로 늘어놓은 줄이 실이야. A, B, C 세 줄을 보고 어떤 기록끼리 한 묶음으로 놓고 싶은지 생각해 봐.',
   '세 줄 중 눈에 걸리는 차이 하나를 골라서 그게 왜 중요한지 질문으로 써 봐. 아직 답을 정할 필요는 없어.',
   '어떤 기준을 쓸지, 또는 분류가 왜 어려운지 생각해 봐. AB는 A와 B 두 줄을 비교하라는 뜻이야. BC와 AC까지 봤을 때 추가로 필요한 정보가 있다면 적어도 돼.'
  ][p]
 }else if(p===3){
  material=[...sheet('p'+j),...pages[j][5]];if(j===5)material.push(contextLesson,contextQuestion)
  plain=[
   '방문 횟수와 서로 다른 장면의 수를 구분하는 문제야. 한 번호가 두 번 적혀 있을 때 집합에서는 그 번호를 몇 번 세는지 생각해 봐.',
   'U에 있는 번호가 V에도 전부 있는지 살핀 다음, 출발점을 V로 바꿔서 다시 확인해 봐. 여기서는 나열 순서를 따지지 않아.',
   'x에서 y로 비교한 결과를 y에서 x로 바꿔도 되는지 묻고 있어. 세 조건 중 어느 조건이 이 이야기를 하는지 찾아 봐.',
   'XY, YZ, XZ는 각각 두 기록을 비교한 결과야. “만약 ~라면 ~다”의 앞부분은 맞고 뒷부분은 틀리는 경우를 골라 봐.',
   '원래 기록을 지우고 장면 번호의 집합만 남겼다고 상상해 봐. 추측 없이 알아낼 수 있는 정보가 무엇인지 고르는 문제야.',
   '확인한 자료는 이동 순서뿐이야. 보기 중에서 추가로 관객에게 물어보지 않아도 확인할 수 있는 문장을 찾아 봐. 마지막 서술은 동치관계에 동의하는지 시험하는 게 아니야. 먼저 무엇을 비교하는지 정해 봐. 그런 다음 세 조건 중 하나를 빼면 네 연구에서 어떤 문제가 생길지, 혹은 문제가 없을지 생각해 봐.'
  ][j]||pages[j][2]
 }else if(p===4){
  material={researchQuestion,revisits:revisits.slice(0,1+(d.reveal||0)),reflection:revisionPrompt[1],original,method:methods[d.method||'shared'],paths:original.map((x,i)=>d['route'+i]??x),results:d.log}
  plain='편지 실험에서는 각 시점에서 문장의 의미를 적어 봐. 해석이 그대로여도 괜찮아. 경로 실험에서는 어떤 두 실의 판정이 달라질지 예상해 봐. 실험을 열면 같은 세 줄을 두고 비교 규칙만 바꾸면서 결과를 각각 기록해. 그 차이가 네 첫 기준에 어떤 의미가 있는지 적는 거야.'
 }else if(p===5){
  material=testText
  plain='실은 한 사람이 지나간 장면의 목록이야. 두 목록에 같은 번호가 하나라도 있으면 두 실을 같은 묶음으로 보자는 규칙을 검사해. 자기 자신과 비교하기, 두 실의 비교 방향 바꾸기, 세 실을 이어서 비교하기를 하나씩 따져 봐. 항상 맞는다면 이유를, 깨진다면 네가 만든 사례를 적어 봐.'
 }else{
  material=p===6?[testText,researchQuestion]:d.rule||researchQuestion
  plain=p===6?'처음에 스스로 알아낸 점과 해설을 보고 나서 새로 알게 된 점을 나눠 적으면 돼.':'처음 정한 기준을 지금도 쓸지 결정해 봐. 그 이유와 어떤 증거가 있으면 다시 생각할지도 적어 봐.'
 }
 return {phase,step:stages[p],material,focus,plain,
  rules:'한국어로 현재 질문의 뜻과 용어를 쉽게 풀고 요청한 힌트 수준을 따른다. 학생이 직접 판단하도록 돕고 제출 답안을 대필하지 않는다.'}
}

export function inquiryView(r,folio,esc){
 const d=r.inquiry??={},p=d.view??r.phase,j=currentPage(d),done=saved(r,p)
 const field=([key,label])=>`<label>${label}<textarea data-tem="${key}" ${done?'readonly':''}>${esc(d[key])}</textarea></label>`
 const form=prompts[p].map(field).join('')
 const paths=()=>tracks(original)
 const pick=(key,items)=>`<select data-tem="${key}" ${done?'disabled':''}>${Object.entries(items).map(([k,v])=>`<option value="${k}" ${k===d[key]?'selected':''}>${v}</option>`).join('')}</select>`
 const paper=k=>p===5?'':folio(k)
 let body=''
 if(p===0)body=`${intro}<h2>빈 승강장</h2><p>${incident}</p>${paths()}<small>연습용 가상 기록 · 숫자는 장면 번호, 화살표는 이동 순서입니다.</small><p>이본은 이야기가 다르게 전해진 한 판본이다. TEM에서는 한 회차의 장면 경로를 ‘실’이라고 부른다. 번호가 같으면 같은 사건일까? 세 실을 한 기준으로 묶을 수 있는지부터 의심해 보자.</p>${paper('case')}`
 if(p===1||p===2)body=`<p>${incident}</p>${paths()}${p===2?'<blockquote>'+esc(d.question)+'</blockquote>':''}${form}<small>제출한 원문은 남겨 두고, 생각이 달라지면 최종 판정에 기록합니다.</small>`
 if(p===3){
  const [title,a,b,c,q,opts,correct,why]=pages[j],hit=d['pass'+j]
  body=`<div class="line"><div class="eyebrow">교재 · ${pageOrder.indexOf(j)+1} / ${pages.length}</div><small>반례 → 관계 → 맥락과 계보</small></div>
  <div class="tem-pages">${pageOrder.map((i,n)=>`<button data-page="${i}" aria-label="${pages[i][0]}" class="${j===i?'active':''}">${n+1} · ${pages[i][0]}${d['pass'+i]?' ✓':''}</button>`).join('')}</div>
  <article><h2>${title}</h2><p>${a}</p><p>${b}</p><p>${c}</p></article>${paper('p'+j)}
  ${j===5?'<div class="stack notice"><h3>TEM v2.0 · 같은 번호가 같은 사건일까?</h3><p>'+contextLesson+'</p><p>'+contextQuestion+'</p></div>':''}
  <div class="tem-quiz stack"><h3>${q}</h3>${opts.map((opt,i)=>`<button data-choice="${i}" ${hit?'disabled':''}>${hit&&i===correct?'✓ ':''}${opt}</button>`).join('')}
  <output id="reason" aria-live="polite">${hit?why:''}</output></div>
  ${pageOrder.indexOf(j)<pageOrder.length-1?`<button class="primary" data-page="${pageOrder[pageOrder.indexOf(j)+1]}">다음 쪽 →</button>`:''}${form}`
 }
 if(p===4){
  body=`<div class="eyebrow">TEM v2.0 · 소급적 재구성</div><h2>같은 편지를 세 번 읽는다면</h2>
  <p>가상 사례 · 한 관객의 해석을 시점별로 기록해 봐. 경로가 같아도 의미가 달라지는지 확인하는 선택 실험이야. 이미 작성한 실험 기록도 그대로 이어갈 수 있어.</p>
  ${revisits.slice(0,1+(d.reveal||0)).map(([when,line],i)=>'<div class="notice"><h3>'+when+'</h3><p>'+line+'</p></div>'+field(['meaning'+i,'지금 이 편지는 어떤 뜻일까?'])).join('')}
  ${(d.reveal||0)<2?'<button id="revealContext">다음 시점 열기 →</button>':field(revisionPrompt)}
  <h2>해석 의존 구조</h2><p>포옹과 선물 → 신뢰 → 약속의 해석. 폭로 이후 어떤 해석을 재검토해야 할까? 사건 간 거리와 해석의 근거 관계가 다른 결과를 예측하는 경우를 생각해 봐.</p>${field(['dependencyNote','선택: 어떤 해석이 어떤 근거에 의존하는가? 별도의 근거가 있다면?'])}<h2>세 실로 규칙 시험하기</h2><p>원한다면 예상부터 기록해 봐. 공통 장면의 순서와 전체 순서를 비교해 보자. 그런 다음 1–6의 숫자를 한 실 안에서 중복 없이 입력해 새로운 사례를 만들어 봐. 판정 규칙을 바꿔 가며 두 종류 이상의 결과를 각각 기록해 두자.</p>${paths()}${field(prompts[4][0])}
  <div class="stack" id="sandbox">
  <label>판정 규칙${pick('method',methods)}</label>
  <div class="tem-inputs">${original.map((x,i)=>`<label>실 ${'ABC'[i]}<input inputmode="numeric" maxlength="6" data-tem="route${i}" value="${esc(d['route'+i]??x)}" ${done?'readonly':''}></label>`).join('')}</div>
  <small>공통 장면의 순서만 비교할 때는 뒤집힌 쌍이 없으면 성립으로 정합니다. 공통 장면이 0개나 1개인 경우도 포함합니다.</small>
  <div class="stack" id="labResult" aria-live="polite">${experiment(d)}</div>
  ${done?'':'<div class="line"><button id="capture">현재 결과 기록</button><button id="restoreCase">처음 세 실로</button></div>'}
  <div class="tem-log">${esc((d.log||[]).join('\n'))}</div>${paper('lab')}${prompts[4].slice(1).map(field).join('')}</div>
  `
 }
 if(p===5)body=`<h2>다른 규칙을 심사해 봐</h2>${d.solutionViewedBeforeTrial?'<p class="notice">이미 해설을 열람했습니다. 이후 제출은 자기 검토로 기록합니다.</p>':''}<p>${testText}</p><div class="notice">문제의 뜻이나 낯선 용어는 스터디 파트너에게 물어봐. 해설은 언제든 열 수 있어. 독립 검증을 원하면 해설을 보기 전에 먼저 답안을 제출해.</div>${form}`
 if(p===6)body=`<h2>독립 답안 대조</h2><p>${testText}</p><blockquote>${esc(d.proof)}<br>${esc(d.limit)}</blockquote><p>비어 있지 않은 실은 자기 자신과 한 장면 이상 겹친다. 공유하는 장면은 비교 방향을 뒤집어도 그대로다. 따라서 반사성과 대칭성이 성립한다. 하지만 (1), (1, 2), (2)를 보자. 이웃한 두 쌍은 겹치고 양 끝은 겹치지 않는다. 추이성이 깨진다.</p>
 <h2>TEM의 기존 검토와 비교</h2>${paths()}<p>공통 장면만 남기면 AB와 BC는 모두 1 → 4로 일치한다. AC에서는 2와 3의 순서가 뒤집힌다. 중간 실 B가 결정적인 장면들을 건너뛴 덕분에 서로 충돌하는 두 실이 각각 B와 양립한다.</p>
 <p>TEM의 2026년 11월 23일 검토에서도 이 문제를 다뤘다. 공통 부분에서 충돌하지 않는다는 ‘양립’과 이본을 한 묶음으로 분류하는 ‘동치’를 구분하자는 제안이다. 이 반례가 관객의 기억까지 서로 다르다고 증명해 주지는 않는다.</p>
 <p>대안으로 전체 순서가 완전히 일치하는 실끼리 묶을 수 있다. 이 기준은 동치관계지만 한 장면만 생략해도 다른 묶음이 된다. 이 비용을 감수할지는 연구 목적에 달려 있다.</p>
 <h2>v2.0이 바꾼 질문</h2>
 <p>경로 기록은 관객이 무엇을 보았는지 알려 준다. 그 관객이 나중에 앞 장면을 어떻게 이해하는지는 별도로 확인해야 한다. 폭로가 재해석할 기회를 주어도 실제 해석은 그대로일 수 있다. 새 장면 없이 해석이 바뀌어도 그 원인이 무엇인지는 더 조사해야 한다.</p>
 <p>같은 번호를 유지한 이유가 관측을 위한 것인지, 같은 사건이라고 가정한 것인지 네 판정을 다시 읽어 봐. 어느 쪽이든 반대 사례를 하나 만들어 보자.</p>
 <a href="https://github.com/parkdohhan/The-Etched-Mutation/blob/main/docs/TEM-v2-261218.md" target="_blank" rel="noopener noreferrer">이본론 v2.0 초안 · 2절과 4절 ↗</a>
 <a href="https://github.com/parkdohhan/The-Etched-Mutation/blob/main/docs/THEORY-261107.md" target="_blank" rel="noopener noreferrer">TEM 이론 문서 · 6절과 13절 ↗</a><blockquote>${esc(d.question)}<br>${esc(d.rule)}<br>${esc(d.finding)}</blockquote>${form}`
 if(p===7)body=`<h2>최초 가설을 다시 읽어 봐</h2><blockquote>${esc(d.rule)}<br>${esc(d.predict)}<br>${esc(d.risk)}</blockquote>
 <p>판정할 대상은 네가 제안한 관계와 그 목적이다. 동일성·유사성·계보 중 무엇을 비교하고 어떤 맥락이 달라지는지 구별하자. 기준을 유지해도 좋다. 원래 의문에 답하려면 어떤 정보가 더 필요한지도 남겨 둬. 판정과 독립 답안을 모두 제출했을 때 복습이 예약되지만 제출 없이 다른 강의로 이동할 수 있다.</p>
 <label>나의 판정${pick('decision',{'':'선택해 주세요',...Object.fromEntries(decisions.map(x=>[x,x]))})}</label>${form}
 <details><summary>연구 기록 자기 점검</summary><p>${rubric.map(([k,w])=>k+' '+w+'%').join(' · ')}</p><p>교재 퀴즈는 개념 확인용입니다. 논증의 타당성은 자동 채점하지 않습니다.</p></details>
 ${r.finished?'<div class="notice">1강 기록 완료 · 복습은 1일, 7일, 28일 뒤에 표시됩니다.</div><button id="review">자료 없이 설명한 복습 기록 남기기</button><button data-nav="M">24주 계획으로</button>':''}`
 return `<div class="inquiry"><header class="hero"><div class="line"><div class="eyebrow">TEM / 01 · 정의와 존재론</div></div><h1>기억의 동일성은<br>동치관계여야 할까?</h1><p>모든 단계와 교재를 바로 열 수 있어. 실험과 답안은 선택이며 제출 기록은 따로 남아.</p>
 <div class="line"><strong>${p+1} / 8 · ${stages[p]}</strong><small>${done?'이전 제출 기록':p===6?'해설 열람 · 선택':'미제출 · 자유 열람'}</small></div><div class="progress"><i style="width:${(stages.filter((_,i)=>saved(r,i)).length)*12.5}%"></i></div></header>
 <nav class="tem-pages" aria-label="1강 단계">${stages.map((s,i)=>`<button data-stage="${i}"  class="${i===p?'active':''}">${s}${saved(r,i)?' ✓':''}</button>`).join('')}</nav>
 <section class="panel stack">${body}<output role="alert" id="temAlert"></output>
 ${!done&&p>0?'<button class="primary" id="temNext">이 단계 기록 제출</button>':''}${p<7?'<button data-stage="'+(p+1)+'">기록 없이 다음 단계 →</button>':'<button data-nav="M">24주 계획으로 →</button>'}</section>
 ${'<section class="panel stack"><label>개인 연구 노트 · 자동 저장<textarea id="notes">'+esc(r.notes)+'</textarea></label><label>학습 시간 (분)<input id="mins" type="number" min="0" value="'+esc(r.minutes)+'"></label></section>'}</div>`
}
export function bindInquiry(r,{save,render,append,finish}){
 const d=r.inquiry??={},p=d.view??r.phase,j=currentPage(d)
 const click=(selector,fn)=>document.querySelectorAll(selector).forEach(el=>el.onclick=()=>fn(el))
 const refresh=()=>{save();render();document.querySelector('.inquiry .panel')?.scrollIntoView({block:'start'})}
 const warn=msg=>{document.getElementById('temAlert').textContent=msg}
 click('[data-stage]',b=>{d.view=+b.dataset.stage;if(d.view===6&&!saved(r,5))d.solutionViewedBeforeTrial=true;refresh()})
 click('[data-page]',b=>{d.page=+b.dataset.page;refresh()})
 click('[data-choice]',b=>{
   if(+b.dataset.choice===pages[j][6]){d['pass'+j]=true;save();render()}
   else document.getElementById('reason').textContent='다시 생각해 봐. 위의 예시에 이 조건을 직접 적용한 뒤 다시 골라 봐.'
 })
 document.querySelectorAll('[data-tem]').forEach(el=>el.oninput=()=>{
   d[el.dataset.tem]=el.value
   if(p===4)document.getElementById('labResult').innerHTML=experiment(d)
   warn('');save()
 })
 click('#revealContext',()=>{d.reveal=Math.min(2,(d.reveal||0)+1);refresh()})
 click('#restoreCase',()=>{original.forEach((s,i)=>d['route'+i]=s);refresh()})
 click('#capture',()=>{
   const paths=original.map((x,i)=>d['route'+i]??x)
   if(!document.querySelector('#labResult .tem-paths'))return warn('실의 입력을 확인해 주세요.')
   const method=d.method||'shared'
   const line=methods[method]+' · '+paths.join(' / ')+' · '+[[0,1],[1,2],[0,2]].map(([a,b],i)=>['AB','BC','AC'][i]+(compare(paths[a],paths[b],method).same?' ✓':' ×')).join('  ')
   d.log=[...new Set([...(d.log||[]),line])]
   document.querySelector('.tem-log').textContent=d.log.join('\n')
   warn('');save()
 })
 click('#temNext',()=>{
   if(saved(r,p))return
   if(p===4&&new Set((d.log||[]).map(x=>x.split(' · ')[0])).size<2)return warn('두 가지 이상의 판정 규칙을 선택해 각각 현재 결과를 기록하세요.')
   if(p===7&&!decisions.includes(d.decision))return warn('판정을 선택해 주세요.')
   const missing=prompts[p].find(([k])=>!d[k]?.trim())
   if(missing){warn('빠진 기록이 있어요. '+missing[1]);document.querySelector('[data-tem="'+missing[0]+'"]')?.focus();return}
   const extra=p===4?[...revisits.map(([when],i)=>d['meaning'+i]?.trim()?when+' · '+d['meaning'+i]:''),d.revisionNote,d.dependencyNote].filter(Boolean):[]
   const text=[...extra,p===4?d.log.join('\n'):p===7?d.decision:'',...prompts[p].map(([k,label])=>label+'\n'+d[k])].filter(Boolean).join('\n\n')
   if(p===2&&!r.initial)r.initial={raw:text,at:new Date().toISOString()}
   if(p>0)append(r,stages[p],text,p===5?{independent:!d.solutionViewedBeforeTrial}:{})
   if(p===7)r.final=text
   d.completedStages??=stages.map((_,i)=>i).filter(i=>i<r.phase)
   d.completedStages=[...new Set([...d.completedStages,0,p])]
   r.phase=stages.findIndex((_,i)=>i>0&&!d.completedStages.includes(i))
   if(r.phase<0)r.phase=7
   if(d.completedStages.includes(5)&&d.completedStages.includes(7)&&!r.finished){r.finished=true;finish()}
   d.view=Math.min(7,p+1);if(d.view===6&&!saved(r,5))d.solutionViewedBeforeTrial=true;refresh()
 })
}
