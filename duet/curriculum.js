export const episodes = [
  {
    "id": "M01",
    "title": "The Geometry of Emotion",
    "incident": "가상의 기억 연구소는 슬픔·분노·두려움을 0~10으로 기록했다. A=(8,2,4)는 이별, B=(4,8,2)는 배신, C=(4,1,2)는 오래전 이별이다. 연구원들의 유사성 판단이 서로 다르다. 누가 틀렸는가?",
    "scope": "벡터 조작, 거리·내적·코사인, 척도 반례, 해설서 7.2·9.3·2.8",
    "date": "12/14~12/20",
    "topic": "기호와 벡터",
    "tasks": [
      "배울 것: Σ 다루기, 로그와 집합, 벡터, 유클리드 노름, L1 거리, 내적, 코사인 유사도.",
      "손으로 다시 유도할 절: 7.2의 감정 변화량 0.649 계산, 9.3의 코사인 공식, 2.8의 여러 감정 노름.",
      "확인 과제: 코사인이 왜 내적을 두 길이의 곱으로 나눈 값인지 그림 한 장으로 3분 안에 설명한다.",
      "자료: VMLS 1~3장, MIT 18.06SC 1강, 3Blue1Brown 선형대수 1~3편(선택).",
      "ASU MAT 265: 3.1 다시 풀기만 한다. 약 1.5시간."
    ],
    "start": "2026-12-14",
    "end": "2026-12-20"
  },
  {
    "id": "M02",
    "title": "The Architecture of Relations",
    "incident": "지도가 사라진 방의 연결을 숫자에서 복원",
    "scope": "그래프↔결합행렬, Bx 차이, 전치 공식 성분 증명",
    "date": "12/21~12/27",
    "topic": "행렬과 결합행렬 B",
    "tasks": [
      "배울 것: 행렬·벡터 곱, 행렬 곱, 전치, (AB)ᵀ=BᵀAᵀ, 대각·단위·대칭 행렬.",
      "손으로 다시 유도할 절: 2.3의 B 구성, 2.4의 y, 16.3의 2×2 변환 예시를 직접 곱하기, 16.4의 합성.",
      "확인 과제: 삼각형 그래프 하나로 B를 직접 쓰고, Bx의 각 칸이 왜 \"간선 양 끝 값의 차이\"인지 설명한다. (AB)ᵀ=BᵀAᵀ를 성분으로 증명한다.",
      "자료: MIT 18.06SC 3·5강, VMLS 5~8장과 10장, 3Blue1Brown 선형대수 4편(선택).",
      "ASU MAT 265: 3.2~3.3(미분 규칙). 약 3시간."
    ],
    "start": "2026-12-21",
    "end": "2026-12-27"
  },
  {
    "id": "M03",
    "title": "The Best Possible Lie",
    "incident": "A→B +3, B→C +4, C→A −5의 모순된 관측을 가장 잘 설명하는 상태",
    "scope": "최소제곱·잔차·가중 노름, 8/33 및 10/112, 척도 반례",
    "date": "12/28~1/3",
    "topic": "최소제곱과 ρ, 미분 없이",
    "tasks": [
      "배울 것: 잔차 제곱합, 1변수 이차식을 완전제곱으로 바꿔 최소점 찾기, 가중 노름.",
      "손으로 다시 유도할 절: 2.5, 2.6(ρ=8/33 예제), 2.7(가중치 예제 10/112).",
      "확인 과제: 8/33과 10/112를 계산기 없이 다시 구한다. 모든 x에 같은 상수를 더해도 ρ가 그대로인 이유를 증명한다. 축 하나의 단위만 바꿨을 때 ρ가 바뀌는 예를 직접 만든다.",
      "자료: VMLS 12장(최소제곱), MIT 18.06SC 15~16강(사영과 최소제곱).",
      "ASU MAT 265: 3단원 나머지와 4.1. 약 3~4시간."
    ],
    "start": "2026-12-28",
    "end": "2027-01-03"
  },
  {
    "id": "M04",
    "title": "The Mathematics of Being Less Wrong",
    "incident": "변수가 많아 모든 후보를 대입할 수 없는 세계",
    "scope": "미분·편미분·그래디언트·볼록성, 정규방정식 유도",
    "date": "1/4~1/10",
    "topic": "미분, 그래디언트, 정규방정식",
    "tasks": [
      "배울 것: 극한으로서의 미분, 편미분, 그래디언트, 이차형식의 그래디언트, 볼록성.",
      "손으로 다시 유도할 절: 18.4 전체.",
      "확인 과제: 빈 종이에 ‖Bx−y‖²_W를 전개하고, 그래디언트를 0으로 놓고, Lx=BᵀWy까지 막힘 없이 쓴다. 이 최소점이 왜 최대점이 아닌지 볼록성으로 설명한다.",
      "자료: ASU MAT 265 4단원, VMLS 부록의 미분과 최적화(편미분, 그래디언트).",
      "ASU MAT 265: 4단원(선형근사, 최적화). 이 주의 미분 공부를 이 단원이 대신한다. MAT 265는 1변수라 편미분과 그래디언트는 VMLS 부록으로 채운다."
    ],
    "start": "2027-01-04",
    "end": "2027-01-10"
  },
  {
    "id": "M05",
    "title": "The Invisible Dimension",
    "incident": "차이만 관측되는 세계에서 절대 상태가 식별되지 않는 이유",
    "scope": "영공간·고유분해·의사역행렬·사영, 3노드 계산",
    "date": "1/11~1/17",
    "topic": "영공간, 고유분해, 의사역행렬, 사영",
    "tasks": [
      "배울 것: 역행렬, 선형독립, 계수, 영공간, 대칭행렬의 고유분해, 무어–펜로즈 의사역행렬, 사영 행렬, 양의 준정부호.",
      "손으로 다시 유도할 절: 18.5 전체, 2.6의 ρ가 \"사영하고 남은 부분의 비율\"이라는 해석.",
      "확인 과제: 꼭짓점 3개짜리 일렬 그래프의 L을 직접 계산하고, 고유분해 후 고윳값 0을 빼서 L⁺를 만든다. vᵀLv=(Bv)ᵀW(Bv)≥0을 증명한다.",
      "자료: MIT 18.06SC 9·10강(독립, 네 부분공간), 21·22강(고유값, 대각화), 25강(대칭행렬), 33강(의사역행렬). 강의 번호는 18.06 기준이다.",
      "ASU MAT 265: 5단원 앞부분(누적, 역도함수)만. 의사역행렬 때문에 가장 무거운 주라 MAT 265를 최소로 둔다."
    ],
    "start": "2027-01-11",
    "end": "2027-01-17"
  },
  {
    "id": "M06",
    "title": "The Topology of Memory",
    "incident": "기억 미로에서 독립 고리와 다리 발견",
    "scope": "그래프 편집, β₀·β₁, 고리합 증명",
    "date": "1/18~1/24",
    "topic": "그래프 기초",
    "tasks": [
      "배울 것: 그래프, 나무, 연결성분 β₀, 독립 고리 수 β₁=E−V+β₀, 다리, 고리합이 0이 되는 흐름.",
      "손으로 다시 유도할 절: 14.2, 14.3, 4.5, 6.3의 고리 부분.",
      "확인 과제: 아무 그래프 3개를 그려 β₁을 세고 독립 고리를 직접 고른다. Bx 꼴의 흐름은 어떤 고리를 돌아도 합이 0이라는 것을 증명한다.",
      "자료: Spielman 「Spectral and Algebraic Graph Theory」 앞부분 (PDF).",
      "ASU MAT 265: 5단원 나머지와 6단원 앞부분(정적분). 그래프 기초 주가 가벼운 편이라 여기서 따라잡는다."
    ],
    "start": "2027-01-18",
    "end": "2027-01-24"
  },
  {
    "id": "M07",
    "title": "The Fragility of Structure",
    "incident": "같은 크기의 두 그래프에서 통로 제거 영향 비교",
    "scope": "유효저항·레버리지·간선 제외 잔차, 다리의 예외",
    "date": "1/25~1/31",
    "topic": "유효저항, 레버리지, 통로 제외 잔차",
    "tasks": [
      "배울 것: 직렬·병렬 연결, 유효저항, 레버리지, 계수 1 갱신(셔먼–모리슨 공식).",
      "손으로 다시 유도할 절: 18.3, 18.6~18.10. 이 주의 핵심은 18.8 전체 유도다.",
      "확인 과제: 18.9 표에서 h=0.99일 때 잔차가 10배가 되는 것을 다시 계산한다. 다리에서 h=1이 되어 공식이 깨지는 이유를 설명한다.",
      "자료: MIT 18.065 14강(낮은 계수 변화와 역행렬), Doyle–Snell 「Random Walks and Electric Networks」 1부(선택).",
      "ASU MAT 265: 6단원 나머지(미적분학의 기본정리)."
    ],
    "start": "2027-01-25",
    "end": "2027-01-31"
  },
  {
    "id": "M08",
    "title": "The Anatomy of Inconsistency",
    "incident": "잔차 총량이 같아도 모순의 분포가 다른 두 세계",
    "scope": "가중 호지 분해, 직교성, 집중/분산 반례",
    "date": "2/1~2/7",
    "topic": "그래프 호지 분해",
    "tasks": [
      "배울 것: y=Bx+r, 기울기 공간과 고리 공간이 W 내적으로 직교한다는 것, 고리 측정 W_c, HodgeRank.",
      "손으로 다시 유도할 절: 6.3의 집중형·분산형 반례, 16.1, 2.6을 호지 분해 언어로 다시 쓰기.",
      "확인 과제: 직교성 때문에 ‖y‖²=‖Bx‖²+‖r‖²가 피타고라스 정리라는 것을 증명한다. 면(삼각형)이 없는 그래프에서 고리 성분을 더 쪼갤 수 없는 이유를 한 문단으로 쓴다.",
      "자료: Jiang–Lim–Yao–Ye 「Statistical ranking and combinatorial Hodge theory」 앞부분, Lim 「Hodge Laplacians on Graphs」 앞부분(선택).",
      "ASU MAT 265: 7.1~7.3. 2/7까지 끝내야 9주차 18.05의 확률밀도와 기댓값을 따라갈 수 있다."
    ],
    "start": "2027-02-01",
    "end": "2027-02-07"
  },
  {
    "id": "M09",
    "title": "The Illusion of Significance",
    "incident": "우연히 천재처럼 보이는 동전 던지기 참가자",
    "scope": "표본·분산·신뢰구간·효과크기·이항검정",
    "date": "2/8~2/14",
    "topic": "확률과 통계 기초",
    "tasks": [
      "배울 것: 평균, 분산, 기댓값, n−1 보정, 표준편차, 표준오차, 정규·t 분포, 신뢰구간, Cohen's d_z, 이항분포.",
      "손으로 다시 유도할 절: 4.3의 에너지 분해, 7.4의 A~E 전부.",
      "확인 과제: 7.4의 n−1 기댓값 유도를 빈 종이에 다시 쓴다. 부호검정 p≈0.00739를 이항분포로 직접 계산한다. 2.145가 어디서 오는지 설명한다.",
      "자료: MIT 18.05 앞쪽 클래스(확률, 기댓값, 분산, 정규분포, t 분포, 신뢰구간). 확률이 막히면 Blitzstein–Hwang 교재 해당 장."
    ],
    "start": "2027-02-08",
    "end": "2027-02-14"
  },
  {
    "id": "M10",
    "title": "The Trial of Evidence",
    "incident": "구조가 있는 데이터와 우연히 그럴듯한 데이터를 구분",
    "scope": "생성 과정이 숨겨진 가상 데이터, 재표집·검정·모형 비교·판정 유보",
    "date": "2/15~2/21",
    "topic": "재표집과 검정, 모형 비교",
    "tasks": [
      "배울 것: 몬테카를로 p=(k+1)/(N+1), 잔차·모수 부트스트랩, 셔플 영가설, KS 검정과 경험분포, 켄달 거리, 백분위, H0~H5 모형.",
      "손으로 다시 유도할 절: 3.1, 5.1~5.5, 8.1~8.4, 9.4.",
      "확인 과제: 5.5에서 \"p=0\" 표기가 왜 틀렸는지 설명한다. 9.4에서 모수를 같은 자료로 맞춘 뒤 일반 KS 검정을 쓰면 왜 p값이 틀리는지 설명한다. 길이 5 순열 두 개의 켄달 거리를 손으로 센다.",
      "자료: MIT 18.05 뒤쪽 클래스(부트스트랩 포함)."
    ],
    "start": "2027-02-15",
    "end": "2027-02-21"
  },
  {
    "id": "M11",
    "title": "The Geometry of Information",
    "incident": "예측 가능한 경로, 의미 유사성, 경험 순서의 차이",
    "scope": "엔트로피·텍스트·거리 공리·비가환성·식별 가능성",
    "date": "2/22~2/28",
    "topic": "정보이론, 텍스트, 거리, 합성",
    "tasks": [
      "배울 것: 놀람도와 엔트로피, 오목성, TF-IDF, 자카드, 거리 함수의 조건과 삼각부등식, 비가환성, 이력 현상, 아핀 사상의 합성, 식별 가능성 계산.",
      "손으로 다시 유도할 절: 6.3의 엔트로피, 9.2, 13.3, 14.4, 12.4~12.6, 10.1, 11.3, 16.3~16.5.",
      "확인 과제: 엔트로피가 균등분포에서 최대인 이유를 오목성으로 설명한다. 1−cos가 삼각부등식을 깨는 벡터 3개를 직접 찾는다. 19n≥361과 380개가 어디서 나오는지 설명한다.",
      "자료: 해설서 자체로 충분하다. 엔트로피가 막히면 MIT 18.05의 해당 부분을 본다."
    ],
    "start": "2027-02-22",
    "end": "2027-02-28"
  },
  {
    "id": "M12",
    "title": "The Last Reconstruction",
    "incident": "자료가 봉인된 상태에서 처음 보는 그래프로 이론의 수학을 재발명",
    "scope": "독립 종합 시험, 해설서 지정 유도, 영어 설명",
    "date": "3/1~3/7",
    "topic": "통합과 최종 시험",
    "tasks": [
      "배울 것: 새 개념 없음. 17장 분광기, 19.1, PART 8 질문을 지금까지의 수식 언어로 다시 읽는다.",
      "손으로 다시 유도할 절: 2.6과 18.8을 처음부터 끝까지 아무것도 보지 않고 쓴다.",
      "확인 과제: 해설서 91쪽 표의 각 행에 대해 정의, 유도, \"이것이 의미하지 않는 것\" 한 문장을 녹음하며 설명한다. 막힌 지점을 목록으로 만들고 해당 주차로 돌아간다.",
      "자료: 없음. 자기 노트만 쓴다."
    ],
    "start": "2027-03-01",
    "end": "2027-03-07"
  },
  {
    "id": "P01",
    "title": "The Privilege of Ignorance",
    "incident": "검은 봉투에는 너 자신에 관한 완전히 참인 명제가 적혀 있다. 열면 수명, 타인, 경제적 이익이나 향후 선택의 합리성에 영향은 없지만 지금까지 행복했던 삶을 같은 방식으로 바라볼 수 없다. 열지 않으면 행복을 유지한다. 진실을 아는 기회는 단 한 번이다. 봉투를 열겠는가?",
    "scope": "Russell Problems of Philosophy 15장",
    "history": "1부 01~02, 2부 01 탈레스·아낙시만드로스·아낙시메네스",
    "tasks": [
      "원전: Russell Problems of Philosophy 15장",
      "철학사: 1부 01~02, 2부 01 탈레스·아낙시만드로스·아낙시메네스"
    ],
    "start": "2027-01-04",
    "end": "2027-01-10"
  },
  {
    "id": "P02",
    "title": "The Perfect Sophist",
    "incident": "참 결론의 부당한 논증, 거짓 전제의 타당한 논증. P01 자신의 논증을 해체",
    "scope": "forall x: Calgary 타당성·건전성·진리함수 논리 기호화",
    "history": "2부 02 피타고라스, 03 헤라클레이토스",
    "tasks": [
      "원전: forall x: Calgary 타당성·건전성·진리함수 논리 기호화",
      "철학사: 2부 02 피타고라스, 03 헤라클레이토스"
    ],
    "start": "2027-01-11",
    "end": "2027-01-17"
  },
  {
    "id": "P03",
    "title": "The Epistemic Prison",
    "incident": "모든 믿음을 정당화해주는 AI는 지적 성장인가 퇴화인가?",
    "scope": "Russell 1·5장, Rebus Epistemology 4장 Skepticism",
    "history": "2부 04 파르메니데스·제논",
    "tasks": [
      "원전: Russell 1·5장, Rebus Epistemology 4장 Skepticism",
      "철학사: 2부 04 파르메니데스·제논"
    ],
    "start": "2027-01-18",
    "end": "2027-01-24"
  },
  {
    "id": "P04",
    "title": "일어나지 않은 과거",
    "incident": "피험자 A의 이식된 기억이 우연히 사실과 일치한다. 기억인가?",
    "scope": "SEP Memory 1~5절(5.2 포함)",
    "history": "2부 05 엠페도클레스·아낙사고라스·데모크리토스",
    "tasks": [
      "원전: SEP Memory 1~5절(5.2 포함)",
      "철학사: 2부 05 엠페도클레스·아낙사고라스·데모크리토스"
    ],
    "start": "2027-01-25",
    "end": "2027-01-31"
  },
  {
    "id": "P05",
    "title": "기억보다 정확한 거짓말",
    "incident": "정확한 기억은 과거의 의미를 왜곡하고 부정확한 기억은 의미를 포착한다. 무엇이 성공인가?",
    "scope": "SEP Memory 6·8·9절",
    "history": "3부 01 소피스트",
    "tasks": [
      "원전: SEP Memory 6·8·9절",
      "철학사: 3부 01 소피스트"
    ],
    "start": "2027-02-01",
    "end": "2027-02-07"
  },
  {
    "id": "P06",
    "title": "살해하지 않고 사람을 없애는 법",
    "incident": "A의 성격·욕망·기억을 점진적으로 바꾼다. 동일 인격인가?",
    "scope": "Locke Essay II.27 §9~26, SEP Personal Identity 1~4절",
    "history": "3부 02 소크라테스",
    "tasks": [
      "원전: Locke Essay II.27 §9~26, SEP Personal Identity 1~4절",
      "철학사: 3부 02 소크라테스"
    ],
    "start": "2027-02-08",
    "end": "2027-02-14"
  },
  {
    "id": "P07",
    "title": "두 번 살아남은 인간",
    "incident": "이전 A를 완벽히 계승하는 B,C가 분기. 동일성과 생존을 구분할 수 있는가?",
    "scope": "SEP Personal Identity 5~7절, Memory 7절",
    "history": "3부 03 플라톤 전반",
    "tasks": [
      "원전: SEP Personal Identity 5~7절, Memory 7절",
      "철학사: 3부 03 플라톤 전반"
    ],
    "start": "2027-02-15",
    "end": "2027-02-21"
  },
  {
    "id": "P08",
    "title": "자신에 대한 배신",
    "incident": "A가 과거의 맹세를 깨고 고통스러운 기억 삭제를 선택. 미래 자아의 변화에 대한 권리는?",
    "scope": "SEP Memory 10절, Rebus Ethics 1장",
    "history": "3부 03 플라톤 후반",
    "tasks": [
      "원전: SEP Memory 10절, Rebus Ethics 1장",
      "철학사: 3부 03 플라톤 후반"
    ],
    "start": "2027-02-22",
    "end": "2027-02-28"
  },
  {
    "id": "P09",
    "title": "The Missing Experience",
    "incident": "고통의 완전한 물리적 지식을 가진 사람이 처음 고통을 경험하면 새 지식을 얻는가?",
    "scope": "Rebus Philosophy of Mind 1~2장, Smart Sensations and Brain Processes, Nagel What Is It Like to Be a Bat?",
    "history": "3부 04 아리스토텔레스 전반",
    "tasks": [
      "원전: Rebus Philosophy of Mind 1~2장, Smart Sensations and Brain Processes, Nagel What Is It Like to Be a Bat?",
      "철학사: 3부 04 아리스토텔레스 전반"
    ],
    "start": "2027-03-01",
    "end": "2027-03-07"
  },
  {
    "id": "P10",
    "title": "The Boundary of Self",
    "incident": "뇌→수첩→스마트폰→AI→뇌 연결 AI: 도구가 정신의 일부로 바뀌는 경계는?",
    "scope": "Clark & Chalmers The Extended Mind, Turing Computing Machinery and Intelligence",
    "history": "3부 04 아리스토텔레스 후반",
    "tasks": [
      "원전: Clark & Chalmers The Extended Mind, Turing Computing Machinery and Intelligence",
      "철학사: 3부 04 아리스토텔레스 후반"
    ],
    "start": "2027-03-08",
    "end": "2027-03-14"
  },
  {
    "id": "P11",
    "title": "목적 없는 목적",
    "incident": "생물학적 기능은 자연의 목적을 뜻하는가?",
    "scope": "SEP Philosophy of Biology 2·3·6절",
    "history": "4부 01 스토아학파",
    "tasks": [
      "원전: SEP Philosophy of Biology 2·3·6절",
      "철학사: 4부 01 스토아학파"
    ],
    "start": "2027-03-15",
    "end": "2027-03-21"
  },
  {
    "id": "P12",
    "title": "독자 없는 우주의 도서관",
    "incident": "해석자가 모두 사라진 우주에 정보와 의미가 남는가?",
    "scope": "SEP Biological Information 1~2절(2.1 비판), Semantic Conceptions of Information 1·4절",
    "history": "4부 02 에피쿠로스·루크레티우스",
    "tasks": [
      "원전: SEP Biological Information 1~2절(2.1 비판), Semantic Conceptions of Information 1·4절",
      "철학사: 4부 02 에피쿠로스·루크레티우스"
    ],
    "start": "2027-03-22",
    "end": "2027-03-28"
  },
  {
    "id": "P13",
    "title": "성공한 거짓 이론",
    "incident": "관측을 동일하게 예측하는 서로 모순된 모델 중 어느 것이 실제 구조인가?",
    "scope": "SEP Scientific Realism 1~4절",
    "history": "4부 03 퓌론·아카데미아학파·신퓌론주의",
    "tasks": [
      "원전: SEP Scientific Realism 1~4절",
      "철학사: 4부 03 퓌론·아카데미아학파·신퓌론주의"
    ],
    "start": "2027-03-29",
    "end": "2027-04-04"
  },
  {
    "id": "P14",
    "title": "Against The Etched Mutation",
    "incident": "이본론은 발견인가 수학화된 은유인가? 어떤 증거에 의해 철회할 것인가?",
    "scope": "SEP Analogy 1~3절(3.4 구조 사상 포함)·5절, Models in Science 3절, 비판 글 1쪽",
    "history": "없음",
    "tasks": [
      "원전: SEP Analogy 1~3절(3.4 구조 사상 포함)·5절, Models in Science 3절, 비판 글 1쪽",
      "철학사: 없음"
    ],
    "start": "2027-04-05",
    "end": "2027-04-11"
  },
  {
    "id": "P15",
    "title": "The Impossible Present",
    "incident": "기억이 없는 존재에게 현재의 지속과 변화가 경험될 수 있는가?",
    "scope": "Bergson Matter and Memory 2장, SEP Henri Bergson 4절",
    "history": "없음",
    "tasks": [
      "원전: Bergson Matter and Memory 2장, SEP Henri Bergson 4절",
      "철학사: 없음"
    ],
    "start": "2027-04-12",
    "end": "2027-04-18"
  },
  {
    "id": "P16",
    "title": "The Death of the Creator",
    "incident": "동일 텍스트의 두 소설, 한 편은 인간 작가가 쓰고 다른 편은 인간 창작 의도 없이 생성. 예술적 가치가 같은가?",
    "scope": "Benjamin Work of Art in the Age of Mechanical Reproduction 전문, SEP Philosophy of Digital Art 4절",
    "history": "없음",
    "tasks": [
      "원전: Benjamin Work of Art in the Age of Mechanical Reproduction 전문, SEP Philosophy of Digital Art 4절",
      "철학사: 없음"
    ],
    "start": "2027-04-19",
    "end": "2027-04-25"
  }
];
