# 시댄스 품질 규칙 — 자주 나는 실패와 그걸 막는 문장

`seedance-prompting.md` 가 **형식**(블록 순서·밀도·레퍼런스 쓰는 법)이면, 이 문서는 그 블록 안에 **무엇을 써야 실패가 안 나는지**다.
커뮤니티 스킬 — O-Side Media `higgsfield-ai-prompt-skill`(시댄스 2.0·2.5 실전 기록)과 Rylai `cinematic-video-prompt-skill`(어휘) — 을
처음부터 끝까지 읽고 품질에 직접 듣는 규칙만 골라 우리 앱(BytePlus)에 맞게 옮겼다(사용자 10/14 "퀄리티 올려 주는 프롬프트·규칙은 꼼꼼히 보고 잘 따와라").
10/26 에는 사용자 로컬 스킬(시댄스 2.5 프롬프트 빌더)에서 긍정형만 쓰기 · 괄호 소리 채널과 무음 문장 · 연기의 원인 사슬과 프레임 테스트 ·
DECISIVE RULES · 특수 촬영 기법 · 극단 화각 렌즈 잠금 · 충격 없이 깨지기를 더 옮겼다.
11/8 에는 사용자 세미나 자료(Tig's Acting Task — 대사 장면 연출법)에서 연기 과제 순서 · 장면을 깨려는 압력 · 말이 깨지는 한 곳 · 눈의 안전 한 줄을
우리 말로 옮겼다. 연기 쪽 커뮤니티 원본(`higgsfield-acting`)은 원작자가 2026-11 에 회수해(제3자 자료) 이 문서의 2절이 우리 기준이다.
12/1 에는 사용자가 지정한 연기 자료(세미나 ACTING SKILL)를 기준으로 나쁜 연기 표 · 척도를 2절에, 인물 프로필 · 장면마다 고쳐 쓰기 · 목소리 고정을
`seedance-prompting.md` 11절에 우리 말로 더 옮겼다.
대부분 현장 관찰이라 BytePlus 에서 잰 값은 아니다. 사용자 지시와 앱 규칙(정수 초·설정은 본문에 안 씀·`[Image N]`·`@{이름}`)이 먼저고,
출처와 다르게 쓰는 곳은 11절에 모았다.

**읽을 곳** — 프리윌 도구가 있으면 `freewill_models(model, guide="quality")` 가 그 모델에 맞는 절만 준다. 없으면 이 표대로

| 쓸 모델 | 읽을 절 | 옮기지 않을 것 |
|---|---|---|
| 시댄스 | 1~4절 · 6절(부분 1) | — |
| 해피완 · MiniMax · 클링 · FLUX · Muse · Omni | 1절 1~5 · 7~10, 2절, 4절, 6절(부분 1) | 1절 6 '부정문은 쓰지 않는다' · 정수 초(해피완 · 클링) · 3절의 표시 `{ }` `< >` `( )` `【】` 와 무음 문장. 대사 · 소리 · '빼 달라' 쓰는 법은 그 모델 절(sd 13~19절)대로 |

**이럴 때만 더** — 5절(컷 잇기 — 180° · 30° · 컨티뉴이티)과 7절: 컷이 둘 이상 · 이어지는 클립 · 인물 여럿 / 8절: 걷기 · 싸움 · 깨지기 · 변신 · 춤 · 거울이나 물 반사 · 크기 비교 · 아이 · 블록아웃 영상 · 거절됐을 때 /
9절: 장르 틀(제품 · 음식 · 패션 · 추격 · 공포 · 동물 · 차 안 · 드론 · 타임랩스 · 세로 숏폼 · 광고) / 10절: 결과가 이상할 때. 도구로는 `guide="quality 5 7"` 처럼 한 번에.

- **쓰기 전에** — 2절(연기)·3절(대사·소리)·4절(카메라)·6절(빛·색)과 위에서 맞는 절에서 이 컷에 해당하는 것을 고른다
- **다 쓰고 나서** — 1절 열 가지와 `prompt-logic.md` 로 대조한다. 보내기 스크립트 dry-run 이 일부를 "확인할 것"으로 짚는다
- **결과가 이상하면** — 10절 증상표에서 원인을 찾아 **한 곳만** 고친다(1절 10)

## 1. 기본 열 가지 — 모든 시댄스 프롬프트

1. **컷은 정한 곳에서만.** FORMAT MODE 에 컷 규칙을 쓴다. 여러 컷이면 `Cuts only at the stated points; the camera does not cut on its own.`,
   원테이크면 `One continuous shot; the timed beats below all happen inside it; the camera does not cut on its own.` — 원테이크 안의 타임코드가
   컷 지시로 읽히기도 한다(출처 안에서도 엇갈리는 관찰이라 문장으로 못 박는다).
   컷이 바뀌면 **샷 크기와 카메라 성격을 둘 다** 바꾼다(MS 핸드헬드 → ECU 고정). 컷 종류는 이름으로 — HARD · SMASH · MATCH · INSERT · REVERSE.
   디졸브·페이드는 요청할 때만. 컷이 둘 이상이면 축(180°)과 화면 방향을 컷마다 적고, 같은 대상을 다시 잡으면 30° 넘게 옮긴다(5절).
2. **움직임은 한 방향으로 채우고, 끝에 닿는다.** 한 컷의 행동은 같은 방향으로 이어지는 2–3 동작(다가가 → 손을 뻗어 → 집는다)이다.
   갔다가 돌아오는 움직임은 컷 둘이다 — 한 컷에 넣으면 남는 시간을 되돌아가는 동작으로 채운다(처음과 끝이 같은 반복 영상만 예외 — `seedance-prompting.md` 8-3). 끝은 눈에 보이는 사실로 쓴다
   (`the cup is in her hand, lifted clear of the saucer`). 카메라 움직임도 **끝에 화면이 무엇을 보여 주는지**까지 —
   `slow dolly-in, ending on her hands wrapped around the cup`. 그 움직임과 시간으로 FINAL FRAME 에 실제로 닿는지 계산한다
   (5초 느린 푸시로 와이드가 ECU 가 되지 않는다).
3. **물건은 원인이 있어야 움직인다.** 손으로 다루는 장면은 사슬로 쓴다 — 처음 상태 → 손이 닿는 곳 → 힘의 방향 → 재질의 반응 → 끝 상태.
   `Her thumb presses the red key: 2–3 mm of travel, a click, the key springs back; the screen lights only after the click.`
   과정을 다 못 보여 주면 두 상태 + 소리(닫힌 상자 → 딸깍 → 열린 상자). 한 번만 일어나야 하는 동작(버튼 한 번, 한 걸음)은 블로킹 · ACTION ·
   POSITIVE LOCKS 세 곳에 같은 말로 적고, 다른 손가락이 어디 있는지도 긍정형으로(`her other fingers stay curled under the phone`).
4. **개수·주인·키를 잠근다.** SCENE CONTEXT 첫 줄에 인물 수(`Exactly three people are in this scene: Mina, Jun and the guard.`).
   세는 소품은 `exactly one … throughout`, 소품마다 주인 한 명(`the parcel belongs only to the courier`). 군중은 덩어리 하나로 대략의 수를 적고
   (`a crowd of about twenty`) 따라가는 인물은 셋까지. 손 클로즈업은 손이 몇 개고 화면 어느 쪽에서 들어오는지, 손 연기를 하는 사람은 둘까지.
   두 사람 이상이면 실제 키(`Mina is 165 cm, Jun is 182 cm`), 와이드에는 사람 크기 기준을 하나 둔다. 복제는 모델의 기본 실패라
   개수와 자리를 끝까지 긍정형으로 — `exactly one phone throughout, the one in her right hand`.
5. **세트는 레퍼런스가 보여 준 것만.** `The set contains only what the location reference shows.`
   역방향 컷에서는 그 자리에 실제로 있는 것을 이름으로 적는다(`the wall behind the bed is one unbroken run of solid panelling`). 레퍼런스에 없는 방·문·길을
   지어내는 게 가장 흔한 표류다.
6. **금지 대신 배분 — 부정문은 쓰지 않는다.** 번지는 색은 자리와 양을 정해 준다 — `Yellow exists only inside the lamp bulb and a palm-sized halo beneath it.`
   막고 싶은 실패는 그 자리에 있어야 할 상태로 쓴다 — 금지문도 그 말을 부른다(사용자 로컬 스킬 기준, 10/26):

   | 금지문 | 긍정형 |
   |---|---|
   | `no handheld float, no zoom, no cut` | `smooth and motorised on one steady path, one field of view, one continuous shot` |
   | `does not travel along the ground` | `dips once on its springs and stays on the same spot` |
   | `does not fall backward` | `stays upright, feet planted` |
   | `no slow motion` | `real-time speed from the first frame to the last` |
   | `never a second phone` | `exactly one phone throughout, the one in her right hand` |
   | `do not use the people in it` | `use only its empty architecture` |
   | `no music` · `NO BGM` | 3절 무음 문장 |

   정해진 문구 넷만 그대로 둔다 — 대사 없음 줄(공식, 3절), 무음 문장(3절), 프레임 테스트(2절), 연장의 '같은 대상 하나'(seedance-prompting 8-7). 보내기 스크립트는 금지문을 짚지 않는다
   (예전 프롬프트를 막지 않으려고) — 쓰는 사람이 바꾼다.
   맨말 품질어 — `film grain`, `blurry background`, `hazy`, `imperfect focus` — 는 화면 전체를 뭉갠다. 어느 면이 언제 어떻게
   (`a brief focus hunt on the fence at 2s; her face stays sharp`), 안개는 % 와 거리(m)로 쓴다.
7. **잴 수 있는 말.** `fast` 대신 km/h·보폭·접촉(`fast` 가 복잡한 움직임에서 화면을 가장 많이 흔드는 말이라는 관찰), 무게는 kg
   (`a 75 kg man — the drop lands hard`), 안개는 `40% density, visible to about 15 m`, 화이트밸런스는 장면마다 Kelvin 하나, 큰 것은 사람 키에
   빗대어, 좌우는 카메라 기준. "더 자연스럽게"는 몸의 어디서 어디로 무엇이 전해지는지로(`the push travels from her heel up through the hip`).
8. **동사 하나에 뜻 하나, 문장은 짧게.** 두 가지로 읽히는 동사(tear, shoot, duck, bolt, draw, wave, fire, strike, break, snap)는 바꾼다 —
   `wind tearing at her coat` → `wind whipping hard at her coat`. 현재 시제, 박자마다 세 문장까지, 중요한 건 한 번만.
   인물은 요청이 없으면 렌즈를 보지 않는다. `beautiful` · `stunning` · `epic` · `dynamic` · `cinematic` · `masterpiece` 는 지우고 보이는 것으로.
   디테일을 말하려면 그 디테일이 어디서 보이는지를 바로 붙인다(`8K capture detail — pores, wool weave, the grain of the dashboard plastic`).
9. **프롬프트마다 처음부터.** 다른 프롬프트를 가리키지 않는다 — `as above`, `same as shot 10`, 장면 번호, 앞 컷 요약을 쓰지 않는다.
   컷끼리 맞춰야 하는 값은 **같은 절댓값을 양쪽에 다 쓴다**(같은 km/h, 같은 K, 같은 화면 %). 한 시퀀스의 렌즈 성격 · 조명 원칙 · 색 · STYLE ·
   소리 원칙은 한 곳에서 고쳐 모든 컷에 같은 글로 붙인다 — 어느 컷이 그중 하나를 바꾸면 바꾼다고 적는다.
10. **고칠 때는 한 줄만.** `Keep … / Change only … / Do not alter anything else.` 문장을 덧붙이지 말고 그 자리에서 바꾼다(덧붙이면 앞 문장과 싸운다).
    다시 뽑을 때 바꾸는 건 하나씩. 두 테이크에 **같은** 결함이면 프롬프트 탓이니 고쳐 쓰고 그 한 가지를 맨 위 DECISIVE RULES 로 올린다
    (번호 붙인 다섯 줄까지, POSITIVE LOCKS 에도 같은 말 — `seedance-prompting.md` 3절). 테이크마다 **다른** 결함이면 운이니 프롬프트를
    그대로 두고 다시 뽑아 고른다. 고칠수록 나빠지면 대상 + 행동 + 카메라만 남기고 다시 쌓는다. 열 번 가까이 고쳐도 안 되면 컷이 잘못된 것 —
    나누고, 행동 하나를 빼고, 앵글을 바꾼다. 한 컷의 주 임무가 둘이면(액션과 대사, 물리와 연기) 컷 둘이다.

## 2. 연기 — 감정 이름 대신 몸이 하는 일

연기는 감정을 보여 주는 게 아니라 압력 속의 행동이다. 인물 연기 프로필 · 장면마다 고쳐 쓰기 · 목소리 고정 · 큰 동작은 상태로 · 여럿은 `seedance-prompting.md` 11절.

- **감정은 근육·숨·눈·피부로 푼다.** 겹친 감정은 얼굴에 위의 감정, 숨·자세·손에 아래 감정, 눈에 새는 것 하나 —
  `Anxious resolve: jaw set, gaze locked on him, shallow chest breathing, her free hand opening and closing at her side.`
  어떤 감정인지 풀 수 없으면 사용자에게 고르게 한다.
  단 근육 · 얼굴 묘사는 **과제(상대에게 하는 일)를 쓴 다음 그 결과로만** — 과제 없이 얼굴 안무(`brows lift`, `mouth trembles`)만 쓰면
  결과를 연기해 얼굴이 죽는다. 감정 부사(`sadly`, `nervously`)는 지시로 쓰지 않고 그 감정을 낳는 과제로 바꾼다.
- **연기는 박자 목록이 아니라 원인 사슬로.** `0–3s blank stare. 3–6s recognition. 6–9s a tired smile.` 처럼 늘어놓으면 얼굴이 박자를 차례로
  지나가며 사이마다 원점으로 돌아간다 — 그게 무대 같은 AI 연기의 정체다. 컷마다 **동력 하나**(숨 · 무게 · 시선 중 그 장면이 정말 다루는 것)를
  정하고, 나머지 변화를 거기에 건다 — 앞 변화가 다음 변화를 부른다:
  `Her breath drives everything: each exhale runs a little longer, her gaze settles on his hands, her brow lets go, and only then do her lips part on the first word.`
  손과 대사도 같은 사슬로 — `her fingers stay still through every pause and move only on the word that costs her most to say.` 동력이 둘이면 서로 지운다.
  타임코드는 써도 되지만 그 안의 연기는 사슬로 잇는다.
- **얼굴이나 손이 박자를 나르는 컷은 PERFORMANCE 를 프레임 테스트로 닫는다** — 행동을 다 쓴 뒤 따로 한 문장(정해진 문구라 그대로, 동력이 숨이
  아니면 끝말만 `carried by the weight` · `carried by the eye-line` 으로):
  `Cut any single frame out of this shot and it should not be possible to label it as a stage — every transition is continuous and carried by the breath.`
  행동 하나를 더하는 게 아니라 블록 전체의 합격 기준으로 읽힌다.
- **원하는 것과 전술.** 인물마다 지금 원하는 것을 동사로(press, charm, shame, plead, provoke, bargain, threaten, stall) — 막히면 전술이 바뀐다.
  한 컷에 2–4번의 변화가 멈춤 · 자세 · 빠르기 · 시선 중 하나로 보인다. 손에는 할 일을 준다 — 손이 멈추는 순간이 강세다
  (`she keeps folding the cloth until his question; her hands stop mid-fold`).
- **듣는 사람도 연기한다.** 말이 끝나기 전에 반응하고, 어려운 질문 앞에서 잠깐 멈추고, 말없이 있는 사람에게는 할 일(그가 거짓말하는지 살핀다)을 준다.
  대사 차례를 기다리는 빈 얼굴이 가장 AI 같다.
- **눈에 일을 준다.** 상대의 두 눈을 번갈아 보기, 말이 먹혔는지 확인하기, 훔쳐보고 돌아오기. 깜박임은 상태대로(긴장하면 연달아, 여유로우면 느리게),
  고개보다 눈이 먼저 간다. 가만히 있는 컷이면 느린 깜박임 한 번 · 빠른 두 번 · 힘준 한 번처럼 깜박임으로 박자를 만든다.
  굳은 눈은 조명(캐치라이트)으로 고쳐지지 않는다 — 눈에 일을 줘야 고쳐진다. 눈의 움직임이 곧 그 인물이 하는 일이다.
  화면에 있는 인물마다 그 과제로 **안전 한 줄**을 긍정형으로 붙인다 —
  `His gaze stays engaged in this task the whole time — focused, moving between her eyes, with a natural blink now and then.`
- **클로즈업일수록 덜 움직인다.** 반대되는 두 진실을 같이 — `the smile stays on her mouth while her eyes tighten, and she swallows once`.
  감정 변화마다 몸의 신호 2–4개(넘으면 흐려진다). 분노: 턱 근육이 뛰고, 힘준 단어에서 콧방울이 벌어지고, 절정에서 눈을 깜박이지 않는다.
  눈물 없는 슬픔: 눈이 젖지만 흐르지 않고, 입술이 가늘게 떨리고, 고개가 조금 내려간다. 절정 뒤의 여운(늦게 돌아오는 숨)도 쓴다.
- **1–2초마다 작은 사건 하나.** 정지는 '아무도 안 움직인다'가 아니라 '참고 있다'로 쓴다(`he holds still, only his breathing visible`).
- **거리와 서열.** 0.5 m 안은 친밀, 0.5–1.2 m 개인, 1.2–3.5 m 사회, 3.5 m 넘으면 공적 — 거리가 바뀌면 박자가 바뀐 것이다
  (`he closes from 3 m to 0.4 m and drops to a whisper`). 서열이 높은 사람은 머리가 고정되고 움직임이 느리고 시선이 길다. 낮은 사람은 만지작거리고 제 몸을 만진다.
- **대사 있는 장면 · 여러 명은 이 순서로 정한다 — 연기 과제.** 인물마다 따로 정하면 저마다 좋은 연기인데 한 장면에 있지 않다.
  1. **대사를 끝까지 다 읽는다.** 과제는 한 줄이 아니라 주고받는 전체에 걸려 있다 — 어디서 버티고 어디서 깨지는지. 모든 인물의 모든 줄을 본 뒤에 누구든 정한다.
  2. **장면 방향 하나.** 모두가 말없이 같이 미는 한 방향 — 이 시간을 어떻게 보낼지에 대한 말 없는 합의(`part without pain, stay positive`).
     작품의 주제나 반전이 아니다 — 인물은 그걸 모르고, 주제는 그들을 통해 저절로 이뤄진다.
  3. **사건은 끝에서 이름 짓는다.** 마지막 줄 · 마지막 박자로 장면을 거꾸로 읽는다 — 한 가지를 두고 하면서 실은 다른 것을 가리키는 끝줄을 찾는다.
     말 없는 사람 · 의식 없는 사람까지 모두가 그 사건 안에 있어야 한다. 밖에 서 있는 인물이 있으면 이름이 틀린 것이다.
  4. **겉 행동이 통로다.** 장면의 겉 행동(짐 싸기 · 회진)은 그대로 두고, 인물마다 그걸 통해 사건을 미는 **자기만의, 카메라에 보이는 행동** 하나 —
     한 사람은 기억으로, 한 사람은 절차를 정확히 지키는 것으로, 한 사람은 체크리스트 밖의 돌봄으로. 보이지 않는 과제는 보이는 통로가 있어야 모델이 그린다.
  5. **동기는 사람마다 다르게** — 같은 방향, 다른 연료(아들은 엄마를 위해, 엄마는 떠나기 전 눈물은 불길하다는 미신 때문에).
     연료가 연기를 갈라 주고 장면은 하나로 읽힌다. 주어진 상황과 맞아야 한다 — 이미 발을 담근 사람은 결백을 연기할 수 없다.
  6. **목표는 그 사람의 싸움** — 동기에서 나온 평범하고 개인적인 것. 장면 방향과 같은 말이면 안 되고, 주제여도 안 된다.
  7. **장애물은 방향을 깨려는 압력** — 올라오려는 진짜 감정, 일상으로 두기엔 너무 무거운 일. 한 번 금이 가면 장면 방향이 무너진다.
     **아무도 그 감정을 연기하지 않고, 모두가 그걸 막는 쪽을 연기한다** — 그래서 관객이 그 압력을 느낀다(화면에서 아무도 울지 않아서 관객이 운다).
  8. **전술은 상대에게 하는 일, 대사 단어에 맞춰.** 줄마다 `{대사 단어}` → 상대에게 하는 동사 + 눈이 확인하는 것
     (`midway through her line she keeps packing, stealing a look at his face and snapping back to the socks before he catches it`).
     계획에는 낱말로 적되, 프롬프트에는 대사 낱말을 되풀이하지 않고 자리(첫머리 · 중간 · 끝)로 옮긴다(3절).
     대본이 요구하면 연료가 바닥나 말이 깨지는 **한 곳**을 정한다(숨 죽인 혼잣말 한마디) — 그 깨짐이 장면이 전하는 것이다. 깨짐은 한 장면에 한 번.
  인물마다 이 작업지(방향 · 동기 · 목표 · 장애물 · 전술 · 줄마다의 눈)를 계획이나 프롬프트 북에 남기고, PERFORMANCE 에는 위 원인 사슬처럼 산문으로 접어 넣는다
  (라벨 붙은 작업지를 프롬프트에 그대로 넣는 출처 방식은 우리 앱에서 견줘 보지 않았다). 듣기만 하는 사람에게도 과제가 있다(위 '듣는 사람').
  둘이 나오는 장면은 **대비 짝**으로 — 서로 뒤집힌 장점 하나 · 약점 하나와 관객이 읽는 핵심 축 하나, 보이는 성격은 흔히 그 반대의 흉터다.
  반응은 동시에 말고 차례로, 위협 앞에서는 모두 멈춘다.
- **미세 표정 비트(클로즈업 한 컷).** 한 번에 표정 3–4개까지. 비트는 컷이 아니라 한 클로즈업 안의 표정 변화이고, 비트 구간을 합하면 길이(정수 초)다.
  근육을 **말로** 쓴다:

  | 읽히는 것 | 쓰는 말 |
  |---|---|
  | 진짜 웃음 | cheeks lift and crow's feet crease while the lip corners rise |
  | 예의상 웃음 | the mouth smiles, the eyes stay flat |
  | 경멸 | a one-sided smirk, one lip corner pulled up and tight |
  | 슬픔 | inner brows raised and drawn together, mouth corners pulled down |
  | 두려움 | upper lids raised, brows lifted and drawn together, nostrils flaring, lips stretched sideways |
  | 분노 | brows lowered, a hard stare with tightened lids, lips pressed thin |
  | 혐오 | the nose wrinkles, the upper lip lifts, the lower lip pulls down |
  | 웃는데 눈이 배신 | the mouth keeps smiling while the lower lids tighten |
  | 무너지는 침착 | brows lowered, lips pressed together, the chin starting to tremble |
  | 웃으며 떨리는 턱 | eyes smiling while the chin trembles |

  출처는 FACS 번호(AU6+AU12 …)를 쓰지만 BytePlus 에서 번호가 먹는지는 확인되지 않았다 — 말로 쓴다(번호 표는 `official:higgsfield-facs`).
- **보내기 전에 한 번** — 이 문단에 끊이지 않는 행동, 바뀌는 전술, 대사와 다른 속마음, 몸에 드러난 서열이 있는가. `she looks sad` 처럼 읽히면 다시 쓴다.
  대사 장면이면 더 — 한 줄만 보고 과제를 정하지 않았는가 · 작품의 주제를 인물의 과제로 주지 않았는가 · 장면 방향과 인물 목표가 같은 말이 아닌가 ·
  동기가 주어진 상황과 맞는가 · 사건 밖에 선 인물이 없는가 · 화면의 모든 인물(듣는 사람 포함)의 눈에 과제와 안전 한 줄이 있는가.
- **나쁜 연기 → 프롬프트에서 고치기**

  | 보이는 것 | 고치기 |
  |---|---|
  | 얼굴이 감정을 그린다(치켜뜬 눈썹 · 찡그림) | 얼굴을 과제에서 빼고 원하는 것을 쓰고, 손에 할 일 |
  | 첫 초부터 장면의 결말을 연기 | 인물이 지금 아는 것만 쓴다 |
  | 상대가 말하는 동안 빈 얼굴 | 상대 말 중간에 시작하는 반응을 쓴다 |
  | 장면 내내 한 가지 색(내내 소리침 · 내내 칭얼댐) | 박자를 나누고 박자마다 새 전술 동사 |
  | 손짓이 말을 따라 한다("크다" — 팔을 벌림) | 손짓은 생각보다 먼저, 말과 어긋나게, 또는 없이 |
  | 쌓임도 계기도 없는 눈물 · 분노 | 참음 → 깨짐의 사다리, 감정에는 값이 있다 |
  | 몸이 이력과 안 맞음 | 무게중심 · 빠르기 · 닳음을 정한다(11절 ①) |
  | 거리 인물이 문어체로 또박또박 | 전달에 끊김 · 되풀이 · 흐린 끝(대사 글자는 그대로) |
  | 폭력 전 '위협하는' 뜸 · 실눈 · 느린 돌아봄 | 위협은 평범하게, 폭력은 예고 없이 |
  | 여럿이 똑같이 동시에 반응 | 물결처럼 차례로, 세기를 다르게 |
  | 아무 일도 없는 멈춤 | 판단이나 손의 일로 채우거나 자른다 |
  | 큰 일 뒤 곧바로 원래대로 | 상태엔 관성 — 다음 박자까지 끌고 간다 |
  | 관객에게 윙크하는 연기 | 상황을 끝까지 믿는다 — 코미디도 진지하게 |
  | 클로즈업에서 얼굴이 바쁨 | 가까울수록 덜 — 눈과 생각만 |
  | 죽은 눈(굳은 시선 · 깜박임 없음) | 위 '눈에 일을 준다'를 빠짐없이 |

- **척도 — 넣기 전에 매긴다.** 0 마네킹(행동 없음) · 1 낭독(그리는 감정 · 말 따라 하는 몸) · 2 성실(원하는 건 짐작되나 전술 하나 · 늦은 반응 · 빈 멈춤) ·
  3 장인(원하는 것 · 박자 · 듣기 · 말 되는 몸) · 4 살아 있음(끊이지 않는 행동 · 대비되는 전술 · 대사와 다른 속마음 · 몸의 서열 · 말보다 먼저 반응 ·
  뜻밖이지만 맞는 선택 하나) · 5 끌림(4 + **두 진실을 함께** — 돕지만 싫어하고, 사과하지만 버틴다). 주인공 컷은 4 이상, 2 이하로 읽히면 다시 쓴다.

## 3. 대사와 소리

- **대사는 AUDIO 에, 한 줄씩** — 누가 · 목소리와 감정 · `{정확한 대사}` · 하는 동작 · 얼굴 반응. 그리고 한 번만 말한다고 잠근다:
  `Mina says this line once and nothing else; everyone without a line keeps their mouth closed and relaxed.`
  입만 웃는 반응은 소리 없는 표정이라고 적는다(`a silent half-smile, lips together`).
- **입 맞추기(립싱크)는 한 컷에 한 얼굴.** 3–8초, MCU 이상으로 가깝게, 카메라는 고정이나 느린 푸시, 대사 중엔 고개를 끄덕이거나 돌리지 않는다.
  두 사람이 주고받으면 컷을 나눈다(숏 / 리버스). 말이 겹치게 쓰지 않는다.
- **대사 길이를 컷에 맞춘다.** 영어 기준 15초에 25–30단어쯤. **짧은 대사를 긴 컷에 두면 남는 시간을 지어낸 웅얼거림으로 채운다**
  (시댄스 2.0 영어 4초 컷에서 6단어 이하 대사가 그랬다는 작은 측정)
  — 컷을 줄이거나, 말 뒤의 침묵을 행동으로(사용자가 준 대사는 늘리지 않는다. 대사를 우리가 쓰는 작업이면 4초에 8단어 넘게 써도 된다)
  적는다(`after the line she holds his gaze in silence; only the rain is heard`).
- **말 앞 · 중 · 뒤.** 앞에 숨·침 삼키기, 중간에 힘줄 단어와 그걸 나르는 몸(콧방울·눈동자), 뒤에 잠깐 붙든 시선 → 풀림.
  `A short breath in, one swallow. Mina's line, in English — tired, the middle pressed hardest: {I already told you.} Her gaze stays on him a beat, then drops.`
  **대사에 나온 낱말을 `{ }` 밖에서 다시 부르지 않는다**(`the weight on "told"`) — 시댄스 2.5 공식이 꼽은 자막이 저절로 생기는 원인이다. 말투는 대사 앞에, 힘줄 자리는 `the middle` · `the last word` 처럼 자리로.
  표정은 이마·눈·볼이 맡고, 입술과 턱은 소리가 맞춘다.
- **사용자가 준 말만 말한다.** 대사 조각 · 한 단어만 줬으면 그 말만 `{ }` 에 넣고, 앞뒤 문장을 지어 붙이지 않는다. 그 말의 뜻 · 관계 설명은 대사가 아니라 전달과 몸으로 쓴다.
  "지위로 누른다" "계속 다툰다" 처럼 **뜻만 있고 대사가 없으면** 대사를 지어내지 않는다 — 멈춤 · 다문 입술 · 자세 · 상대의 반응으로:
  `She stops, lips pressed together, holds his gaze and turns the ring on her finger; he looks down first.` 대사가 꼭 필요해 보이면 사용자에게 묻는다.
- **언어와 목소리.** 대사마다 언어를 적는다 — **영어도 적는다**(안 적으면 중국어로 말하기도 한다). 순서는 화자 · 언어 · 말투 · 대사: `Mina, in English, low and even: {I told you already.}` · `She whispers {괜찮아} in Korean.`
  맨 앞에 한 번만 몰아 적지 않고 화자마다 적는다. 영어 대사면 `Use English.` 를 한 번 더. 지역 억양은 사용자가 말했을 때만 — 영어 대사라고 미국식 · 영국식을, 중국어 · 한국어라고 표준어나 사투리를 마음대로 붙이지 않는다.
  (대사·화면 글자만 그 언어로, 본문은 영어). 낯선 이름은 읽는 법을 적는다. 인물마다 목소리 묘사(음역 · 빠르기 · 억양 · 말버릇)를 정해 모든 컷에 같은 글로.
  말투 지시(`says warmly`, `whispers urgently`)가 없으면 평평하게 읽는다. 가장 무서운 대사는 가장 조용하다. 멈춤은 그 안에서 무언가 일어날 때만 멈춤이다.
- **유명 영화 대사와 노래는 나온 소리에서 걸린다**(현장 관찰). 유명 영화 대사를 그대로 쓴 컷은 목소리를 바꾸고 원작을 떠올리는 말을 다 빼도
  12번 중 9번 거절됐고, 뜻만 살린 새 문장으로 바꾸자 2/2 통과했다 — 대본에 유명 대사가 있으면 쓰기 전에 사용자에게 바꿀지 묻는다.
  군중 소리가 노래 · 구호처럼 나온 컷도 음성 저작권으로 실패했다 — 군중은 말과 가락 없는 소리로 쓴다(`a wordless roar and applause`).
- **노래하는 장면** — 곡이 이미 있으면 HappyWan 에 곡과 인물 그림을 넣고 입을 맞춘다(`seedance-prompting.md` 13절 ④, 45초까지 — 후렴 · 절로 나눠). 마지막에 원곡을 후반에서 다시 깐다.
  새로 부르게 할 때는 다섯을 적는다 — 누가(화면 속인지 배경 노래인지) · 목소리 · 창법 · 언어 · 우리가 지은 가사: `Mina sings on screen, in Korean, a light breathy pop voice: {천천히 걸어도 돼}` 있는 노래의 가사 · 가수 이름은 쓰지 않는다.
  입이 보이는 컷은 한 얼굴 · 가깝게 · 3–8초, 나머지는 입이 안 보이는 컷(뒷모습 · 손 · 넓은 샷)으로 — 싱크 부담이 준다.
- **배경 소리는 층으로.** 주변음 2–3개 + 그 공간의 울림(`a reverberant concrete stairwell`, `the tight hush of a car interior`) + 구체적인 효과음.
  효과음은 행동마다 하나, 그 순간에 맞춰(`as the cup meets the saucer`). 대사가 중요한 컷은 AUDIO 를 가볍게 — 소리를 많이 쌓으면 대사를 덮는다.
  침묵도 사건이다(`two seconds of nothing, then one footstep`).
- **괄호는 소리 채널이다 — 둥근 괄호는 음악.** 공식 표기대로 효과음 `< >`(사건 하나에 한 쌍), 대사 `{ }`, 음악 `( )`.
  그래서 **AUDIO 의 음악 한 줄 말고는 둥근 괄호를 쓰지 않는다** — `(Macro)` · `(strictly enforced)` · `(segment 3)` 같은 곁말도 어느 블록에 있든
  음악 신호로 읽혀, 무음을 청한 영상에 음악이 깔리는 흔한 원인이다. 그 뒤에 "음악 없음"을 아무리 써도 이기지 못한다. 곁말은 줄표(—)나 쉼표로.
  `【 】` 는 자막 채널이라 우리 형식(블록 이름은 대문자 줄)에서는 화면 자막이 필요할 때만 — 공식 구조형 틀을 그대로 쓸 때의 `【제목】` 은 그 틀이니 둔다.
  **화면 글자 · 자막은 넷을 다 적는다** — 내용 · 언제 · 어디 · 어떻게 나오는지: `【Chapter One】 fades in at the lower centre at 1s and holds to 3s.` 대사 자막이면 `the subtitle appears at the bottom of the frame in time with the line`.
  글자가 있으면 '대사 없음' 줄의 끝을 `The only on-screen text is 【Chapter One】.` 로 바꾼다(그대로 두면 서로 부딪힌다). 짧은 글자 하나까지다 — 긴 문장 · 숫자표 · 수식 · 간판 글자 · 제품 수치는 틀릴 수 있으니
  후반에서 얹는 걸 권하고 카드에 한 줄로 알린다.
  보내기 스크립트가 음악 줄이 아닌 둥근 괄호를 짚는다.
- **음악이 없으면 무음 문장으로 닫는다.** 효과음 목록 다음에 이 문장을 그대로 — 금지하는 장르를 늘어놓으면 오히려 부르고, 소리가 **무엇인지**
  말하는 긍정 한 문장이 버틴다:
  `Environmental sound effects only — the soundtrack is these sounds and silence between them; generate only environmental sounds and action sounds, no BGM. No dialogue, no subtitles.`
  대사가 있는데 음악만 없으면 대사 줄 다음에 `The soundtrack is these sounds, the spoken lines and silence between them; generate only environmental sounds, action sounds and the spoken lines, no BGM. No subtitles.`
  무음을 꼭 보장해야 하면 설정에서 소리 생성을 끈다.
- **음악이 있으면** 악기 · 빠르기 · 분위기 · 들어오고 나가는 때를 음악 괄호 하나에(`(a solo piano enters at 3s and builds to the end)`), 곡·가수 이름은
  쓰지 않는다. 너무 크게 나오면 짧게, 맨 뒤에, `subtle`.
- **곡의 박자에 컷을 맞출 때** — 곡은 후반에 깔고, 영상에는 컷 시각만 준다. 한 마디 길이 = 240 ÷ BPM 초(120 이면 2초, 4/4). 정수로 떨어지면 `Cuts only at 2s, 4s, 6s and 8s, each on a downbeat.`
  정수가 아니면 두 길 — 컷을 조금 길게 뽑아 편집에서 박자에 맞춰 자르거나(가장 확실하다), 소수 초를 받는 HappyWan 에 컷 시각을 적는다. 모델이 만든 음악의 박자는 약속하지 않는다.
- **내레이션** — `Offscreen narrator, in Korean, a warm man in his sixties, slow and even: {첫눈이 오던 날이었다.} The narrator is never seen; everyone on screen keeps their lips closed and goes on with what they are doing.`
  **속마음**은 화면 속 인물의 목소리로 — `Mina's inner voice, in Korean, close and dry, her lips closed: {말하지 말걸.}` 긴 내레이션(광고 · 다큐 한 편)은 영상마다 목소리가 달라지니 후반에서 한 번에 녹음해 얹는 걸 권한다.
- 화면 속 화면(TV · 폰 · 모니터)이 있으면 거기 무엇이 나오는지 적는다. 화면 밖 목소리는 `offscreen` 으로, 목소리만 나오는 인물도 이름을 적는다.
- **소리 레퍼런스** — 무엇으로 쓸지 하나로 정한다: 목소리 / 말까지 / 주변음 / 효과음 / 음악. 한 줄에 하나.
  - 목소리만 — `[Audio 1] is Mina's voice: take its tone, accent, pace and feeling; the words come only from her line below.` 대사 글과 녹음의 말이 다르면 **글이 이긴다** — 녹음의 말을 쓰라고 한 때만 예외.
  - 말까지 — `Mina speaks exactly the words heard in [Audio 1], once, on screen; Jun listens with his lips together.` 무슨 말인지 못 들었으면 들은 척 받아 적지 않는다.
  - 음악 · 소리 — `take the melody from [Audio 1]; the voice is Mina's own.` 주변음 · 효과음 · 음악의 출처를 나눠 적는다.
  - 여러 사람이 말하면 컷마다 누가 어느 소리인지 다시 묶고, 나머지는 입을 다문다.
  - **시댄스는 넣은 소리를 그대로 붙이지 않고 닮게 다시 만든다**(앱 10/28 실측 — 편집 · 연장). `[Audio 1] plays unchanged from start to end.` 를 써도 녹음 그대로라고 약속하지 않는다. 녹음 그대로가 꼭 필요하면
    후반에서 얹거나 해피완(`seedance-prompting.md` 13절 — 녹음 립싱크)을 권한다. 더 깊게는 `official:higgsfield-audio`.

## 4. 카메라 — 감정을 닮은 질감, 무빙은 하나

- **카메라 질감은 주인공의 감정을 닮는다.** 무빙을 하나 더 넣는 게 아니라 그 무빙의 결이다.

  | 감정 | 카메라 |
  |---|---|
  | 분노 | 손에 든 채 잘게 떨린다 — 흔들림이 불규칙하고 작다 |
  | 침착 · 통제 | 부드럽게 숨 쉬는 핸드헬드, 또는 고정 |
  | 슬픔 · 약함 | 느리고 낮게, 조금씩 아래로 흘러내린다 |
  | 충격 · 깨달음 | 고정했다가 아주 느린 푸시, 드러나는 순간 멈춘다 |
  | 무너짐 | 천천히 물러나 넓게 — 혼자 남은 공간 |

  감정이 컷 안에서 바뀌면 처음 · 바뀔 때 · 끝 세 구간으로 흔들림 · 흐름 · 푸시 속도만 바꾼다
  (`while he argues the frame twitches; over the last two seconds the sway settles as he goes quiet`).
- **두 사람 장면은 꼴부터.** 쫓기 — 쫓기는 사람이 화면 앞쪽 / 대결 — 우세한 쪽 낮은 자리에서, 한쪽이 연달아 이기지 않게 / 충돌 — 느린 준비, 빠른 타격,
  느린 여파 / 맞섬 — 어깨 너머 타이트하게, 힘이 넘어가는 순간에만 축을 넘는다 / 심문 — 묻는 사람을 낮은 앵글로 / 협상 — 대칭, 같은 크기.
  정하는 순서는 사용자 지시 > 장면의 꼴 > 감정. 눈에 띄는 선택이면 카드에 한 줄로 알린다.
- **무빙은 물리로.** 받침(고정 · 돌리 · 핸드헬드 · 크레인 · 짐벌) + 움직임 **하나** + 총 거리와 시간 + 속도(율이나 비유 — `about 6° per second`,
  `a 10% change in scale over the whole shot`, `like a leaf settling in still air`). 카메라가 실제로 움직이면 push in · pull back · track · crane 이다.
  `zoom` 은 화각이 바뀌는 것이라 OPTICS 의 화각 고정과 부딪힌다 — 정말 줌이면 OPTICS 에 시작·끝 화각을 쓴다. 팬(제자리에서 돈다)과
  글라이드(옮겨 간다)를 구별한다. 움직임 둘은 구간을 나눠 차례로, 아니면 컷.
- **컷의 문법.** 컷 다음 첫 문장에 누가 어디서 어느 쪽을 보는지, 카메라가 앞 컷에서 어디로 옮겼는지. 화면 밖으로 나간 사람은 그 컷에서 다시 나오지 않는다.
  인서트는 고정, 누구의 무엇인지(`static insert: HER thumb on the latch`). 따로 만든 클립은 같은 손짓 하나로 잇고(매치 컷), 180° 선을 지킨다 —
  축 · 30° · 컨티뉴이티는 5절.
- **샷 길이(정수 초, 한 컷 2초 이상).** 설정 · 인서트 2초, 대사 한 줄 3–7초, 말없는 반응 5–10초, 감정이 크게 움직이는 클로즈업 8–15초.
  반응을 짧은 칸에 밀어 넣으면 서두른다.
- **렌즈와 심도.** 감정 클로즈업 29°·18° 얕은 심도, 대화 · 투샷 47° 중간, 공간 63° 깊게, 인서트는 아주 얕게. 인서트 · 타이트 클로즈업은 처음부터 끝까지
  초점을 고정하고, 초점이 옮겨 가면 계기 → 옮김 → 상태로(`as he sets the bottle down, focus moves from the bottle to her face and holds there`).
- **아나모픽 룩** — 렌즈 이름이 아니라 그 증거를 쓴다. OPTICS 에 `84° field of view, anamorphic rectilinear character; the lens holds for the whole shot`,
  초점 물체 하나 · 거리 1–3 m · 조리개 개방 · 무엇이 녹는지, 세로로 긴 타원 보케가 맺히는 자리, 화면 속 가장 밝은 광원에서 나오는 가로 줄 플레어
  (텅스텐이면 주황). 얼굴은 84° 로 잡지 않는다. 자세히는 `image-prompting.md` 8절(같은 말을 첫 프레임 그림과 영상에).
- **자주 쓰는 무빙** — 숫자는 자리표, 장면에 맞게:

  | 무빙 | 쓸 때 | 쓰는 말 |
  |---|---|---|
  | 푸시인 | 가까워짐 · 깨달음 · 긴장 | `slow push from a medium shot into a tight close-up over 8 seconds, eye level` |
  | 풀백 | 고립 · 떠남 · 무너지는 사람에게 공간 | `draws back 1.5 m over 6 seconds, from a medium close-up to a wide; she stays still` |
  | 옆 트래킹 | 옆으로 가는 행동 | `tracks left beside the runner, 2 m off, at his pace` |
  | 제자리 팬 | 시선을 끌고 가기 | `the camera holds its position and pans with him across the room` |
  | 크레인 | 규모 드러내기 · 손에서 거리로 | `rises from her hands to the whole street over 8 seconds` |
  | 바로 위 | 약함 · 감시 · 판결 | `locked directly overhead, looking straight down` |
  | 반원 돌기 | 전환점 · (한 바퀴면) 고립 | `a gentle half-circle around her at eye level, constant radius, over 10 seconds` |
  | 핸드헬드 | 사실감 · 가까움 · 혼란 | `handheld follow with a light, restrained shake` |
  | 고정 | 분위기 · 무표정 코미디 · 제품 · 대화 | `tripod-locked frame; nothing in the camera moves` |
  | 휩 팬 | 전환 · 빠른 행동(1초 이상 잡는다) | `whip pan from the thief across to the officer` |
  | 크래시 줌 | 충격 · 세부(드라마 · 일상물에는 쓰지 않음) | `a sudden crash zoom from wide into an extreme close-up as the blow lands` |
  | 낮은 추격 | 추격 · 속도 | `low behind him, matching his sprint` |
  | 초점 옮기기 | 앞뒤 면 사이로 관심 이동 | 위 렌즈 줄의 문장 |
  | 기울인 앵글 | 불안 · (핸드헬드와) 공포 | `the horizon slightly canted, held` |
  | 시점 숏 | 몰입 · 공포 | `POV: her hands shove the heavy door open` |
  | 긴 원테이크 | 공간을 꿰어 보여 주기 | 지나가는 대상 · 공간 · 사건을 순서대로: `one unbroken take: past the coat rack, through the kitchen steam, out of the back door to the parked van, where it settles` |
  | 돌리 줌 | 깨달음 · 현기증 | `the camera pushes in while the view widens; her face keeps its size and the corridor stretches away behind her` (이 컷은 OPTICS 의 화각 고정 문장을 빼고 시작 · 끝 화각을 적는다) |
  | 항공 | 규모 · 자리 알려 주기 | 어디서 시작해 무엇에 닿는지: `from high above the rooftops, down to the one lit window` |
  | FPV | 속도 · 몰입 | 지나는 장애물 순서로: `a first-person flight skims the fence, dips under the bridge and comes out level over the river` |
  | 불릿 타임 | 결정적 순간 하나 | 멈춘 것 · 카메라가 도는 만큼 · 풀리는 때: `the splash hangs in the air while the camera travels a quarter circle around her, then real speed returns as the drops land` |
  | 속도 램프 | 액션의 강약 | 빨라지는 박자 · 느려지는 박자 · 끝 상태: `real speed to the take-off, slowed as she clears the bar, real speed again on the landing, ending on her still back` |

  **용어는 보이는 결과까지 푼다** — 이름만 쓰면 뜻이 갈린다. 얕은 심도 = 무엇이 또렷하고 뒤가 어떻게 흐려지는지(`she stays sharp; the street lamps behind her melt into soft round discs`) · 트래킹 = 대상과 같은 빠르기 + 배경이 흐르는 쪽
  (`the camera matches the cyclist's pace; he stays sharp while the shop fronts streak past from right to left`) · 비네트 = `the four corners fall darker while the centre keeps its brightness`. 초점거리 · 조리개 · 셔터 숫자는 거드는 말이지 결과를 대신하지 못한다.
  무빙마다 **누구를 따라 · 어디서 시작해 · 어디에 닿는지**를 붙인다.
  더 많은 이름과 쓰임은 `official:higgsfield-camera` · `official:cinematic-video-prompt/01-camera-angles-and-movement` — 프리셋 이름 대신 움직임을 말로 쓴다.
- **특수 촬영 기법** — 장면이 그 시점을 원할 때(화각은 `seedance-prompting.md` 4절 표의 값):

  | 기법 | 쓸 때 | 쓰는 말 |
  |---|---|---|
  | 관찰 시점(숨은 카메라) | 감시 · 엿보기 · 스릴러 | 세 가지를 한꺼번에 — 앞을 가리는 흐린 물체가 화면의 20–30%(벽 · 기둥 · 가지 · 아치), 카메라와 대상 사이의 연무 · 먼지 · 아지랑이, 멀리 박힌 8°–12° 망원(`the operator anchored far away`). 박자마다 가리는 물체는 바꾸고 카메라 자리는 하나로 |
  | 중계 화면 | 스포츠 · 사건 현장 | `8° super-telephoto, handheld with a 1–2 cm tremor, anchored at a distance and finding the action` |
  | 스네이크 캠(세부 위 와이드) | 작은 물체를 크게, 공간은 깊게 | `84° wide, the lens low and right up against the small object; it looms large in the foreground while the room recedes into depth` |
  | 친밀한 와이드 | 얼굴과 둘레를 함께 | `63° wide on a close face, centred; the room around her stays readable and sharp` (84° 까지) |
  | 망원 공기 기둥 | 거리 · 열기 · 고립 | 8°–12° — `dust suspended in the long compressed air column between camera and subject`, `heat shimmer compressed into a wall of haze in front of the figure` |

## 5. 컷 잇기 — 180° 축 · 30° · 컨티뉴이티

연출로 일부러 깨는 게 아니면 컷이 바뀌어도 관객이 공간을 잃지 않게 잇는다(사용자 10/14 "180도 · 30도 법칙은 기본으로 — 일부러 깨는 게 아니면
컨티뉴이티는 맞춰야지"). 모델은 컷마다 카메라를 새로 놓기 때문에 글로 못 박지 않으면 좌우가 자주 뒤집힌다.

- **180° — 장면마다 축을 먼저 정한다.** 두 사람이면 둘을 잇는 선(시선의 선), 움직이는 장면이면 움직이는 방향이 축이다. LOCATION MAP 에 축과
  카메라가 서는 쪽을 쓰고, 그 장면의 모든 컷 프롬프트에 같은 글로 넣는다:
  `The axis runs between Mina (screen-left) and Jun (screen-right); every shot in this scene stays on the window side of that line.`
  - 화면 방향이 고정된다 — Mina 는 늘 화면 왼쪽에서 오른쪽을 보고, Jun 은 오른쪽에서 왼쪽을 본다. 컷마다 다시 적는다
    (`CUT 2 — over Jun's shoulder, still on the window side; Mina, screen-left, faces screen-right`).
  - 움직임도 같다 — 왼쪽에서 오른쪽으로 달리던 사람은 다음 컷에서도 왼쪽 → 오른쪽. 쫓는 쪽과 쫓기는 쪽은 같은 방향으로 간다.
  - 시선을 맞춘다 — 둘의 클로즈업을 이을 때 A 는 렌즈의 화면 오른쪽 옆을, B 는 화면 왼쪽 옆을 같은 높이로 본다. 둘 다 같은 쪽을 보면 서로 안 보는 것처럼 읽힌다.
- **한 줄 선언으로는 부족하다 — 컷마다 경계물이 화면 어느 끝에 걸리는지까지 적는다.** "A 편은 늘 화면 왼쪽" 을 한 번 적어도 컷마다 무너진다
  (특히 한쪽만 보이는 컷 · 빠른 연속 컷). 두 편을 가르는 경계물(네트 · 중앙선 · 테이블 · 문 · 길)이 그 컷 화면의 어느 끝에 걸리는지,
  보이는 편이 어느 쪽인지 컷마다 쓴다. 이렇게 적자 비로소 맞게 나왔다는 현장 기록이 있다:
  `CUT 4 — only the home half is visible; the net runs down the right edge of the frame; the home side fills screen-left.`
- **넘을 때는 일부러, 넘는 방법까지 쓴다.** ① 한 컷 안에서 카메라가 선을 건너는 모습을 보여 준다(`the camera arcs across the line in view`)
  ② 축 위 정면 컷(뉴트럴 — 렌즈를 향해 오거나 멀어지는)을 사이에 둔다 ③ 인서트로 한 번 끊는다 ④ 인물이 화면 안에서 방향을 바꾼다
  ⑤ 혼란 · 힘의 역전을 노리고 그냥 넘는다 — 그때는 의도를 한 줄로 적는다(`The camera jumps the line here on purpose: the power has shifted to Jun.`).
- **30° — 같은 대상을 다시 잡으면 각도를 30° 넘게 옮기거나 크기를 한 단계 넘게 바꾼다.** 같은 크기 · 비슷한 각도로 이어 붙이면 점프 컷처럼 튄다
  (일부러 튀게 하는 점프 컷이 아니면). 컷마다 카메라가 앞 컷에서 어느 쪽으로 몇 도, 어느 크기로 옮겼는지 적는다
  (`CUT 2 — the camera swings about 45° to screen-right of CUT 1 and closes from a medium shot to a medium close-up`).
  1절 1의 '크기와 카메라 성격을 둘 다 바꾼다'와 같이 쓴다. 숏 / 리버스(다른 사람을 잡는 컷)는 대상이 바뀌니 30° 와 상관없다.
- **컨티뉴이티 — 컷 사이에 같아야 하는 것을 같은 값으로.** 인물 수와 자리, 화면 방향, 시선, 손에 든 것과 그 손(왼손 · 오른손), 소품 상태(열림 · 켜짐 · 젖음),
  옷, 빛의 방향과 색온도, 시간대 · 날씨, 움직임의 속도. 컷마다 다시 적는다 — 앞 컷을 가리키지 말고 같은 값을 그대로(1절 9). 동작 중간에 자르면 다음 컷은
  그 동작의 같은 자리에서 시작한다(매치 온 액션 — `CUT 2 opens with her hand already on the handle, halfway through the turn`).
- **따로 만든 클립을 이을 때도** 축 · 화면 방향 · 빛을 프롬프트마다 같은 글로 쓴다. 역방향 컷(숏 / 리버스)이 정말 필요하면 공간은 그 방향의 플레이트를
  따로 만들어 엘리먼트를 따로 둔다(`loc_motel_room` · `loc_motel_room_reverse`) — 그 컷에서 카메라가 보는 쪽 플레이트만 부른다.
  화면 방향은 글보다 플레이트가 더 잘 잡는다는 현장 기록이 있다. 역방향 컷이 없으면 공간은 메인 플레이트 한 장이면 된다.
- **보내기 전에** — 컷 줄만 읽으며 ① 축 문장이 있나 ② 컷마다 인물의 화면 왼쪽 · 오른쪽과 보는 방향이 같은가 ③ 같은 대상을 다시 잡는 컷이 30° 넘게 옮겼거나
  크기가 바뀌었나 ④ 넘는 곳이 있으면 의도와 넘는 방법이 적혔나 ⑤ 손 · 소품 · 빛이 컷마다 같은 값인가.

## 6. 빛과 색

- **빛은 물리 사건으로.** 광원의 자리 · 반사 · 그림자 모양 · 공기의 밀도 — `moody` 대신
  `the key comes from screen-left about 30° above her eyeline; a warm bounce off the floorboards softens the shadow under her jaw`.
- **밤은 화면 속 광원으로.** 그냥 `night` 이라고 쓰면 낮 화면을 파랗게 칠한 '밝은 밤'이 나온다. 바깥 밤은 장면 안의 불빛(헤드라이트 · 브레이크등 ·
  간판 · 계기판)만으로 밝히고 하늘은 거의 검다고 적는다. 실내 밤은 실내등 · 화면이 색을 정한다.
- **강조색 하나를 아껴 둔다.** 차분한 그레이드에서 이야기에 중요한 물건 하나만 채도 높은 색(시간으로도 아낀다 — 반전 장면에만 노을빛).
  화면의 색은 주색 60 · 보조색 30 · 강조 10. 장면마다 세 색을 이름으로, 룩이 정해졌으면 헥스로.
- **STYLE 은 짧게, 자세한 건 제 블록에.** STYLE 은 기준 하나 + 보조 1–2개(`Photoreal, 1970s film texture with fine grain, real-time speed.`).
  세부 룩은 OPTICS · LIGHTING · COLOR GRADE 에. 시대는 연도보다 재질과 빛으로(1980년대 사무실 = 깜박이는 형광등 · 베이지 플라스틱 · 브라운관 빛).
- **분위기 말은 재질 + 빛 + 역할로 바꾼다.** 차가운 스릴러 = 채도 낮춘 청록과 주황, 따뜻한 회상 = 호박색 · 낮은 대비, 공포 = 병든 녹황 · 눌린 검정 —
  각각 무엇이 그 색이고 빛이 어디서 오는지로 쓴다. 조명 패턴: 렘브란트(초상 드라마) · 스플릿(이중성) · 림(분리) · 키아로스쿠로(강한 드라마).
  어휘는 `official:higgsfield-style` · `official:cinematic-video-prompt/02-lighting` · `/05-style-color-mood`.

## 7. 여러 컷 · 이어지는 클립

- **찍기 전에 장면 점검**(이야기 작업) — 목표 · 장애물 · 전술 · 반전 · 가치 변화(관객의 판단이 무엇에서 무엇으로)를 한 줄씩. 가치 변화를 말할 수 없는
  장면은 깨끗하게 나와도 편집에서 죽는다. 계획에만 두고 프롬프트에는 쓰지 않는다(`official:higgsfield-scene-engine`).
- **서술형이 기본, 타임코드는 필요할 때.** 하나로 이어지는 사건은 흐르는 문장으로, 따로 떨어진 행동의 정확한 때가 중요하면(변신 · 여러 단계 액션 · 박자)
  정수 초 타임코드로. 2.5 긴 원테이크는 단계 = 처음 상태 → 주 사건 하나 → 끝 상태이고, 다음 단계는 그대로인 것부터 다시 적는다
  (`Stage 2: the same clothes, the parcel still in her left hand.`).
- **한 생성에 묶는 기준 — 우리는 '한 호흡은 한 덩어리'가 먼저다.** 같은 인물 · 같은 장소 · 감정 한 덩어리면, 엘리먼트를 여럿 부르는 장면일수록
  그 장면을 한 번에 뽑고 그 안에서 CUT 으로 나눈다. 따로 만든 클립끼리는 인물(더블) · 옷 · 빛이 미세하게 달라 이어지지 않는다
  (사용자 10/20 "20초 호흡 영상을 4초 5초씩 따로따로 하지 말 것"). 나누는 건 장소가 바뀔 때, 장면이 30초를 넘을 때, 사용자가 컷별로 고치겠다고 할 때.
  **길이는 장면 내용으로 정하고 30초는 상한일 뿐이다**(사용자 10/20 "묻고 따지지 않고 30초 — 아니지. 씬의 길이를 보고 판단"). CUT 마다 실제 동작 시간을
  더해 잡는다. 내용보다 길게 잡으면 남는 초가 슬로로 채워진다. 확인 카드에 길이 근거를 한 줄로 쓴다(`seedance-prompting.md` 5절).
  출처(O-Side)의 "강한 행동 2개 · 카메라 무빙 2개를 넘으면 나눈다"는 한 생성을 나누라는 뜻이 아니라 **한 CUT 안**에 넣을 양으로 읽는다 —
  CUT 하나에 4–8초 행동 하나, 8–12초 행동 + 드러남. 이어지는 감정 붕괴 하나는 CUT 으로도 쪼개지 않는다.
- **단조로움 점검.** 샷 크기 + 무빙 줄만 읽어 같은 게 세 번 연달아 나오지 않게.
- **극단 화각(8° · 107°)을 여러 컷에 걸쳐 쓰면 네 가지를 다 넣는다** — 하나라도 빠지면 2–3컷 뒤에 화각과 공간이 평범하게 돌아온다는 현장 기록.
  ① 시퀀스 전체가 장소 레퍼런스 하나(같은 엘리먼트)를 부른다 ② 컷(박자)마다 **첫 문장**을 렌즈 잠금으로 —
  `LENS LOCK: 8° super-telephoto, the camera 60 m back at 1.6 m height.` ③ 컷마다 **끝 문장**을 렌즈 확인으로 —
  `LENS CHECK: still 8°, the street still compressed flat behind her.` ④ 색은 목록이 아니라 재질 + 빛 + 역할로(6절).
- **여러 인물 고정.** 인물마다 이름 + 눈에 띄는 특징 · 화면 자리(삼분할 + x/y % + 화면을 차지하는 %) · 앞뒤 층 · 몸 방향 · 시선 · 닿는 곳 · 지금 상태,
  그다음 서로의 거리 · 시선 · 엇갈리는 규칙 · 빈 공간. 컷마다 다시 적는다. 위에서 본 지도로 계획하고 프롬프트에는 블로킹 문장만 넣는다
  (`official:higgsfield/templates/seedance/multi-character-anchor` · `top-down-map`).
- **장면 지리.** 사람 없는 평면 — 기준물 · 화면 왼쪽과 오른쪽 · 카메라가 서는 쪽 · 넘지 않는 선 — 을 LOCATION MAP 에 쓰고 그 장면의 모든 컷에 같은 글로.
  문 · 복도는 카메라 자리와 화면 진행 방향까지 적는다(`she travels screen-left to screen-right, locked`).
- **앞 클립에서 이어 갈 때.** 계획이 아니라 **실제로 받은 끝 프레임**에서 시작한다. 끝난 박자는 끝났다고 적고, 한 클립은 박자 하나만. 속도 · 카메라 단계
  (`opens mid-dolly`) · 소품 상태 · 소리 단계 · 화면 방향을 글로 넘긴다 — 그림 한 장은 속도를 못 나른다. 생김새는 흘러간 끝 프레임이 아니라
  **원래 레퍼런스(엘리먼트)**로 다시 잡는다. 연장은 두 번까지, 그다음은 원래 레퍼런스에서 새로 시작한다.
  연장 모드로 이을 때 쓰는 문장은 `seedance-prompting.md` 8-7(뒤) · 8-8(앞).
- 나간 인물은 나간 쪽과 마지막 모습을 적어 두었다가, 다시 들어올 때 맞춘다.

## 8. 상황별

- **걷기** — `heel lands first, strict left-right alternation, one foot always on the ground`. 나란히 걸으면
  `shoulder to shoulder on one depth line, both heads the same size`. 컷 사이 속도는 양쪽 프롬프트에 같은 km/h.
- **싸움** — 실제 속도(`real-time speed from the first frame to the last`), 동작마다 이름과 방향, 손 · 발 인서트, 주요 동작은 한 타임라인에,
  이미 진행 중인 동작에서 시작한다. 빠른 동작이 녹아내리면 슬로모션으로 뽑아 편집에서 빠르게 돌리는 방법도 있다.
  격투 안무(용어 대신 몸 모양 · 긍정 잠금 · 방향 맞는 반응 · 끊긴 리듬 · 스타일 잠금 · 동작 표)는 `references/fight-choreography.md`.
- **충격 없이 깨지기**(군중이 미는 유리 · 압력에 갈라지는 얼음이나 벽) — 그냥 쓰면 한 점에서 별 모양으로 퍼지는 타격 금이 나온다.
  힘과 금의 길을 긍정형으로, 시간 순서까지: `the crowd presses against the glass with its whole weight`, `the fracture starts at the stressed edge of the pane`,
  `a pressure crack runs from the edge toward the centre in stages, one segment at a time`.
- **크기** — 화면 안에 사람 + 계산이 맞는 기준물(`its wingspan is as wide as twenty people lying head to toe`). 확실하지 않으면 큰 것을 더 작게.
- **변신 · 전환** — 중간 지점에 무엇이 보이는지 적는다. 없으면 툭 끊기거나 뭉개진다. 처음 → 계기 → 중간 → 끝.
- **춤** — 동작을 박자마다 쉬운 말로(발 · 방향 · 손), 춤 용어는 안 먹는다. 박자에 맞춘다는 문장 하나, 한 클립에 둘까지.
- **반사** — 거울 · 물웅덩이 · 칼날의 반사는 자주 틀린다. 반사가 이야기의 핵심이면 반사만 따로 한 컷.
- **첫 · 끝 프레임 모드** — 첫 그림에 없는 것은 처음 상태와 들어오는 길로 적는다(`the fridge door starts bare; the photo rises into frame in her hand from below`).
  그대로인 것은 이름으로 잠근다(`the magnet stays on the fridge door throughout; only the photo moves`). 본문은 움직임과 카메라만.
- **블록아웃 영상 레퍼런스**(블록아웃 스튜디오의 회색 MP4 를 `[Video 1]` 로) — 거칠면
  `[Video 1] is a coarse blockout reference. It provides only the motion paths, subject blocking, camera movement and cuts; every material, shape and surface comes from the text and the other references.`
  그리고 블록아웃의 덩어리마다 누구 · 무엇인지 짝지어 적고 인물 · 장소 · 스타일은 따로 정한다. 정교하면 구조 · 동작 · 카메라 · 컷을 지키되
  `its grey surfaces are placeholders; every material comes from the text`. 경로 선 · 축 · 카메라 표시는 지우고 넣는다. 일부만 쓰면 몇 초부터 몇 초인지(정수).
  넣는 모드는 편집이 아니라 레퍼런스→영상이다. 거칠어도 빛이 바뀌는 때 · 소리의 박자는 가져올 수 있다 — 가져올 것 목록에 이름으로 적는다. 정교한 블록아웃의 문장은 `seedance-prompting.md` 8-4 ⑤.
- **영상 → 영상(편집)** — 원본의 생김새 · 연기 · 구도 · 렌즈 · 카메라를 그대로, 바꿀 것 하나만. 새로 넣은 것은 원본과 섞이게(빛 번짐 · 닿는 그림자 · 시차).
  첫 문장 · 물려받기 · 닫는 문장 · 소리만 편집은 `seedance-prompting.md` 8-5 · 8-6.
- **필터 거절** — 실존 인물 이름은 체형 · 특징으로, 브랜드는 생김새로, 폭력은 결과 · 긴장 · 물리로, 선정성 오탐이면 신체 세부와 관능적 형용사를 뺀다.
  지어낸 생물은 `an original design`. 나이 단어(boy · girl · child · teen …)를 피하라는 건 힉스필드 필터 대책이다 — BytePlus 에선 확인되지 않았으니,
  걸리면 역할 · 옷 · 체형으로 바꿔 다시 보낸다.
- **아이** — 시댄스로 만들고, 평범한 옷 · 일상의 행동 · 보호자나 또래와 함께인 장면으로 쓴다. 실제 아이의 사진은 보호자 동의가 있다고 한 것만 넣고 FLUX 에는 넣지 않는다(18세 미만 금지 약관). 아이를 위험 · 폭력 · 노출과 묶지 않는다. 그래도 걸리면 역할 · 키 · 옷으로 바꿔 다시 쓴다.

## 9. 장르별 시작 틀 — 한 줄 꼴

| 장르 | 꼴 |
|---|---|
| 액션 추격 | 대상과 옷 + 젖은 네온 공간 → 카메라 관계 하나(뒤에서 낮게, 같은 속도) → 장애물 하나와 대응 하나 → 절정, 그레이드는 두 색 |
| 제품 | 재질 · 색 · 형태(브랜드 없이) → 이름 있는 표면 + 광원 하나 → 처음부터 끝까지 적은 카메라 경로 하나 → 접사 순간(따르기 · 김) → 사람 손길 → 소리 하나 |
| 제품 사용 · 과정 | '똑똑한' '효율적인' '믿을 수 있는' 을 **처음 상태 → 조작 하나 → 보이는 결과**로 바꾼다. 단계마다 기능 하나: `Stage 1: the grinder stands open and empty; one hand tips in a scoop of beans. Stage 2: the lid is on; the handle makes one full turn. Stage 3: fine grounds settle in the glass drawer; the counter around it stays clean.` 제품 모양 · 부품 자리 · 쓰는 사람은 단계마다 그대로, 끝에 손이 어디 있는지까지 |
| 공포 | 일상 동작으로 거짓 평온 → 틀린 것 하나 → 그쪽으로 느린 푸시 → 알아차림. 피보다 불길함 |
| 패션 | 얼굴 · 체형 + 머리부터 발끝까지 재질별 옷 + 소품 하나 → 느린 걸음 · 돌기 · 멈춤 → 대상과 반대로 가는 카메라 → 이름 있는 단단한 빛 하나 |
| SF VFX | 낡은 세트(그 빛이 팔레트를 정한다) → 물리가 분명한 행동(무중력 손잡이) → 위험 물체 → 행동 하나가 VFX 하나로 터짐. VFX 하나, 물리 세계 하나 |
| 인물 소개 | 보이는 특징 + 알아볼 표식 하나 → 성격이 드러나는 작은 행동 → 미디엄 와이드에서 MCU 로 느린 돌리 → 방향 있는 빛. 감정 하나 |
| 풍경 설정 | 시간 + 장소 + 잴 수 있는 규모 → 다가오거나 바뀌는 것 → 그 변화에 묶인 카메라 → 보상 순간. 가만한 묘사만 있으면 사진이 된다 |
| 코미디 | 평범한 설정 → 무표정 박자(마시고 · 깜박이고 · 내려놓기) → 한 줄 펀치 → 앞은 태연, 뒤는 난장. 고정 미디엄, 밝은 키, 개그 하나 |
| 로맨스 | 공간이 일한다 → 함께한 시간을 암시하는 디테일 둘 → 멈춤 → 다정한 몸짓 하나, 카메라는 천천히 돈다. 눈빛 말고 몸의 행동 |
| 댄스 | 대비되는 옷 + 빈 공간 + 빛 하나 → 강약(느린 팔 · 폭발하는 회전 · 바닥) → 강도에 따라 조여 오는 카메라 → 절정에서 카메라 전환. 동작은 쉬운 말로, 둘까지 |
| 음식 · 음료 | 접사 한 자리 + 옆이나 뒤에서 오는 빛 → 손이 하는 일 하나(가르기 · 따르기 · 얹기) → 그 결과가 보이는 순간(`steam lifts as the crust breaks`) → 바삭 · 지글 소리 하나. 먹는 입은 컷을 나눈다 |
| 동물 | 종 · 털 · 크기 기준물 → 그 동물이 실제로 하는 행동 하나(`ears turn first, then the head`) → 걸음은 네 발의 차례와 느린 속도. 사람 같은 표정 · 말은 부탁할 때만 |
| 물 · 불 · 연기 | 어디서 시작해 어디로 · 무엇에 막히는지 → 빛을 받는 쪽 → 사람과 닿는 곳 하나. 크기는 기준물로. 물소리 낱말은 소리 줄에 적게(10절) |
| 차 안 | 카메라 자리 하나(보닛 · 조수석 · 뒷자리) → 창밖이 흐르는 방향과 빠르기 → 얼굴을 지나가는 빛의 간격 → 운전자는 앞을 보고, 말은 짧게 |
| 1인칭 · 드론 | 1인칭: `POV` + 눈높이 + 보이는 손과 든 것 → 보는 곳이 바뀌는 까닭. 드론: 시작 높이 → 지나는 기준물 둘 → 끝나는 자리, 속도 하나 |
| 타임랩스 | 고정 카메라 + 바뀌는 것 하나(그림자 · 구름 · 쌓이는 눈) → 시작 때와 끝 때. 전 · 후 그림이 있으면 첫·끝 모드. 사람은 흐르는 자국으로 |
| 화면 속 화면 | 어느 화면에 무엇이 나오는지 + 그 빛이 얼굴에 닿는 것. 화면 내용이 정확해야 하면 화면을 초록으로 비워 두고 후반에서 넣는다 |
| 분할 화면 | 칸마다 따로 만들어 편집에서 나누는 게 먼저다. 한 번에 뽑으면 `a fixed vertical split down the centre: on the left …; on the right …` — 칸끼리 사람 · 빛이 섞일 수 있다고 알린다 |
| 옛 테이프 · 필름 | 무엇으로 찍었는지 + 그 기계의 흠 셋 + 밝은 곳의 번짐: `The whole picture is a 1990s home videotape: soft and low in detail, reds smearing to the right, a strip of static trembling along the bottom edge, the window behind the cake blooming white.` 화면 전체가 그래야 하는 룩이라 1절 6 '맨말 품질어'의 예외다. `videotape` · `Super 8` 처럼 종류만 쓰고 회사 · 기종 이름은 쓰지 않는다. 4:3 은 본문이 아니라 비율 설정으로. 한 편에 한 가지만. 실측 전 — 초안 하나로 먼저 본다 |

**세로 숏폼 · 광고 틀** — 어느 모델에나 쓴다. 하나를 골라 그 순서로 쓰고, 표기만 그 모델 것으로 한다.
- **세로(9:16)** — 첫 1초에 눈을 끄는 것, 사람 · 제품은 위쪽 가운데, 아래는 자막 자리: `She stays in the upper half of the frame; the lower third is plain tabletop.` 옆으로 크게 움직이지 않는다.
- **언박싱** — 닫힌 상자 → 손이 연다 → 안의 것이 보인다 → 들어 올린다. 손과 상자가 끝까지 화면에: `Two hands lift the lid; tissue paper folds back; the right hand raises the green bottle into the window light and holds it there.`
- **UGC(후기 느낌)** — 휴대폰 높이, 살짝 흔들림, 한 사람이 렌즈를 보고 짧게 말함, 집 안의 빛. 말은 사용자가 준 것만 — 후기 · 숫자를 지어내지 않는다.
- **공개** — 어두운 윤곽 → 빛이 모서리를 훑음 → 정면에서 멈춤. **기능** — 손이 쓰기 시작 → 일하는 접사 → 달라진 결과. **생활** — 쓰는 사람 → 쓰는 동작 하나 → 반응.
- 슬로건 · 가격 · 끝 카드는 영상에 넣지 않고 편집에서 얹는다.

드라마 = 공간 → 상태가 드러남 → 감정 박자 / 다큐 = 공간 → 맥락 속 대상 → 지켜본 행동 / 변신 = 전 → 계기 → 중간 → 후.
예시 원문은 `official:higgsfield-recipes` · `official:higgsfield/templates/<01~10 이름>` · `official:higgsfield/prompt-examples` — 꼴만 가져오고 형식은 우리 블록으로 쓴다.

## 10. 결과가 이상할 때 — 증상 → 원인 → 고치기

**먼저 내가 쓴 문장을 의심한다** — 그 구간에 해당하는 동사 · 모든 컷에 붙인 공통 문구 · 효과 말부터 본다. 단어 하나가 그림을 바꾼다.

- **다시 만들기 전에** 이상한 구간에 해당하는 문장을 먼저 찾아 고치고, 무엇을 바꿨는지 한 줄로 알린다. 공통 문구는 모든 컷에 맞는 말만 두고 나머지는 그 컷에 쓴다. 빼 달라고 한 효과는 부정문으로도 쓰지 말고 말 자체를 지운다.
- **검수는 시간 구간으로 짚는다** — 0.5초 간격 접촉 시트(`make-review.mjs "<작업 폴더>" --sheets` 가 찍는 ffmpeg 명령 — 앱 주소에서 바로, 시트는 임시 폴더에만. 보려고 영상을 받지 않는다)로 보고 "7~8.5초 물건이 공중에 뜸"처럼 적는다. 피드백과 다음 판 수정이 바로 이어진다.
- **작업마다 매번 따로 볼 것**(고증 체크리스트 — 예: 번호 · 의상 · 화면 방향 · 인원 수 · 로고)을 정해 두고 판마다 같은 순서로 본다.
- **의도를 과하게 해석하지 않는다** — "움직임이 없다"를 "끝까지 크게 움직인다"로 받지 않는다. 한 단계씩 옮기고, 얼마나 바꿨는지 카드에 적는다. 두 바람이 부딪히면("웅장하게" ↔ "자연스럽게") 어느 쪽에 더 무게를 둘지 묻거나, 중간값으로 한 판 내서 비교하게 한다.

| 증상 | 흔한 원인 | 고치기 |
|---|---|---|
| 흐리고 떨리고 녹아내린다 | 5초에 행동 박자가 셋 이상, 한 문장에 여러 축 | 박자를 컷으로 나누고 문장 하나에 축 하나 — 줄이지 말고 정리 |
| 카메라가 어지럽다 | 무빙이 둘 이상 | 주 무빙 하나, 나머지는 컷 |
| 시키지 않은 컷이 생긴다 | 컷 규칙 없음, 원테이크에 타임코드 | 1절 1의 컷 문장 |
| 레퍼런스와 다른 사람 | 글이 그림과 다르게 묘사, 컷마다 묘사가 다름 | 그림과 부딪히는 글부터 지운다 — 이름 + 특징 하나만 |
| 첫 프레임에서 거의 안 움직인다 | 글이 그림을 다시 묘사 | 바뀌는 것만 — 무빙 하나, 움직임 종류, 공기의 움직임 |
| 동작이 뻣뻣하다 | 의도 · 물리가 없음 | 정도 부사 + 물리 결과, 모으기 → 터짐 → 여파 |
| 손은 움직이는데 물건이 그대로 | 다루는 과정이 빠짐 | 1절 3의 원인 사슬, 아니면 두 상태 + 소리 |
| 갔다가 되돌아온다 | 남는 시간을 채움 | 같은 방향 2–3 동작, 이름 붙은 끝 |
| 결과가 나오기 전에 끝난다 | 끝 상태가 없음 | 눈에 보이는 완료 사실, 다음 컷은 결과에서 시작 |
| 사람 · 손 · 소품이 늘어난다 | 개수 · 손 주인이 없음 | 인물 수를 첫 줄에, 손 개수와 들어오는 쪽, `exactly one … throughout` |
| 세트에 없는 방 · 문이 생긴다 | 세트 잠금 없음 | 1절 5, 역방향은 없는 것을 이름으로 |
| 웅얼거리거나 대사를 또 한다 | 짧은 대사에 긴 컷, 한 번 잠금 없음 | 3절 — 한 번만, 다른 입은 다문다, 길이를 맞춘다 |
| 대사 입이 안 맞는다 | 고개 움직임, 긴 컷, 얼굴 여럿 | 한 얼굴, MCU, 고정, 3–8초 |
| 넣은 소리가 바뀐다 | 주변음 · 음악 말 | 그 말을 지우고 `[Audio 1] plays unchanged from start to end` · 그래도 닮게 다시 만든 소리다(3절) — 그대로가 필요하면 후반 |
| 클립이 처음부터 다시 하거나 뒷 박자를 당겨 온다 | 계획에서 씀, 끝난 박자 표시 없음 | 받은 끝 프레임에서, 끝난 것은 끝났다고, 뒷 박자는 지운다 |
| 이을수록 얼굴이 변한다 | 연장을 거듭함 | 원래 레퍼런스로 다시, 연장은 두 번까지 |
| 잇는 곳에서 멈추거나 방향이 뒤집힌다 | 그림은 속도 · 방향을 못 나른다 | 속도 · 방향 · 카메라 단계 · 화면 방향을 글로 |
| 컷이 바뀌면 인물 좌우가 뒤집힌다 · 서로 안 보는 것 같다 | 축 문장 없음, 컷마다 화면 방향을 안 적음 | 5절 — 축과 카메라 쪽을 LOCATION MAP 에, 컷마다 누가 screen-left · right 이고 어느 쪽을 보는지 |
| 같은 대상을 다시 잡는 컷이 튄다(점프 컷) | 같은 크기 · 비슷한 각도 | 30° 넘게 옮기거나 크기를 한 단계 넘게(5절) |
| 그림이 엉뚱한 역할로 샌다 | 역할 · 제외 줄 없음 | 레퍼런스마다 쓸 것과 뺄 것을 한 줄에 |
| 군중이 복제 인간 | 한 사람 그림 + '모두 다르게' 글 | 서로 다른 4–5명이 선 다양성 시트를 레퍼런스로(`a variety reference: four different people`) |
| 엉뚱한 버튼을 누른다 | 동작이 몸에 고정 안 됨 | 빨간 화살표를 그린 소품 그림 사본, 한 번 잠금 ×3 |
| 색이 화면 전체로 번진다 | 색 이름만 씀 | 1절 6의 배분 + 자기 점검 문장(`if the frame turns yellow, the frame is wrong`) |
| 화면 전체가 뭉개진다 | 맨말 품질어(grain · hazy · blurry) | 어느 면이 언제, 안개는 % · m |
| 밤인데 낮처럼 밝다 | `night` 한 단어 | 화면 속 광원만, 하늘은 거의 검게(6절) |
| 들고 있어야 할 물건이 손을 떠나 공중에 뜬다 | 던지는 뜻의 동사(hurl · fling · toss · throw) | 쥔 채 하는 동사로(`raises it overhead`, `holds it aloft`) + `it stays gripped in both hands throughout` |
| 동작 중간에 멈춘다(물건 · 손이 정지) | 모든 컷에 붙인 공통 문구의 정지 · 홀드 규칙 | 공통 문구는 모든 컷에 맞는 말만 — 정지는 정한 한 곳에만, 그 컷에 |
| 사람이 과하게 날뛰어 옷 · 소품이 날아간다 | 몸 전체를 크게 쓰는 동사(jumping · leaping · flailing) | 실제 한 동작을 크기까지(`bounces once on her toes`) |
| 빼 달라고 한 효과가 생긴다 | 효과 말이 남아 있음(부정문이어도) | 효과 말 자체를 지운다 — 부정문도 그 말을 부른다 |
| 컷마다 편 · 진영의 좌우가 바뀐다 | "늘 왼쪽" 한 줄 선언뿐 | 5절 — 컷마다 경계물이 화면 어느 끝에 걸리는지 · 보이는 편이 어느 쪽인지 |
| 무음이라 했는데 음악이 깔린다 | 본문 어딘가의 둥근 괄호 곁말, `no music` 금지 목록 | 괄호를 줄표로, 3절 무음 문장 — 꼭 무음이면 소리 생성 설정을 끈다 |
| 연기가 박자마다 바뀌고 사이에서 원점으로 돌아간다(무대 같은 연기) | 박자를 목록으로 씀 | 2절 원인 사슬 — 동력 하나에 변화를 걸고, 프레임 테스트로 닫는다 |
| 고쳐도 같은 실패가 또 난다 | 잠금이 맨 끝 POSITIVE LOCKS 에만 있음 | 그 한 가지를 맨 위 DECISIVE RULES(번호, 다섯 줄까지)로 올린다 |
| 8° · 107° 여러 컷이 2–3컷 뒤 평범한 화각으로 돌아온다 | 렌즈 잠금이 처음 한 번뿐 | 7절 네 가지 — 컷마다 LENS LOCK 으로 열고 LENS CHECK 로 닫는다 |
| 미는 장면인데 한 점에서 별 모양으로 깨진다 | 타격처럼 씀 | 8절 충격 없이 깨지기 — 가장자리에서 가운데로, 차례로 |
| 부탁 안 한 자막이 생긴다 | 대사 낱말을 밖에서 또 부름, 낱말마다 말투 지시, 레퍼런스 영상에 박힌 자막 | 대사는 `{ }` 에 한 번만, 말투는 그 앞에(3절) · 레퍼런스 영상은 자막 없는 구간으로 |
| 눈에서 빛이 난다 | 눈을 센 감정 말로 씀(`fanatical` · `eyes blazing`) | 감정을 누그러뜨리고(`amazed`) 몸으로 — `her eyes stay natural, lit only by the lamp` |
| 풀 · 나뭇잎에 지문 같은 무늬 | 결과보다 훨씬 큰 AI 그림을 넣음 | 그 그림을 결과 해상도 안쪽으로 줄여 다시 넣는다(원본은 그대로 둔다) |
| 인물의 얼굴 · 목소리가 서로 바뀐다 | 그림 번호와 나오는 순서가 어긋남 | 처음 나오는 순서대로 refs 를 놓고, 컷마다 그 컷의 사람만 다시 묶는다 |
| 화면 글자가 틀린다 | 글자를 글로만 줌(낱말을 뜻으로 읽어 비슷한 모양으로 바꾼다) | 맞는 글자를 그림으로 넣어 짝짓는다(`【첫눈】 matches the lettering in [Image 3]`) · 한 글자씩 차례로 나오게 · 그래도 틀리면 후반 |
| 물방울 · 울림 · 휘파람 같은 잡음 | 소리 줄의 물 · 파도 · 메아리 낱말 | 그 낱말을 소리 줄에서 빼고 화면에만 쓴다 · 물소리는 후반 |
| JPG 가 거절된다(400) | 표준이 아닌 JPG | PNG 로 바꿔 넣는다 |
| 편집 결과가 원본보다 0.3초쯤 짧다 | 원본 프레임 수가 8의 배수 + 1 이 아님 | `seedance-prompting.md` 8-5 '길이' |

위 표의 끝 여덟 줄(자막 · 눈 · 무늬 · 얼굴 바뀜 · 글자 · 잡음 · JPG · 길이)은 BytePlus 2.5 가이드의 '자주 겪는 문제'다 — 줄어든다는 공식 설명이고 우리 실측은 아직 없다.

더 자세한 표는 `official:higgsfield-troubleshoot` · `official:higgsfield-seedance/FAILURE-MODES` · `official:higgsfield/skills/shared/house-rulings`.

## 11. 출처와 다르게 쓰는 곳

| 출처 | 우리 |
|---|---|
| 0.3–0.5초 인서트, `1.5s`, `0.8s whip` | 정수 초, 한 컷 2초 이상(박자 편집만 예외) — 짧은 인서트는 2초로 잡거나 무빙 안에 넣는다 |
| 본문에 `16:9`, `24 fps`, `4K`, `Duration: 10s` | 비율 · 길이 · 해상도는 설정으로 — 본문의 숫자는 설정을 바꾸지 못하고, 설정과 다르면 모순이 된다(보내기 스크립트가 짚는다). 디테일을 말하는 룩 문장(`8K capture detail — pores …`)은 둔다 |
| `@Image1` · `@loc_cave` | `[Image N]` · `@{name}`(`seedance-prompting.md` 0절) |
| 전신 칸의 머리를 지운 시트, 패널을 잘라 낸 그림 | 시드림 원본 시트 그대로 |
| 렌즈 말은 플레이트에 굽고 다시 쓰지 말라 | OPTICS 블록을 매 프롬프트에(화각 · 거리 · 높이). 렌즈 성격 말은 프로젝트마다 정한다 |
| 30–100단어, 512자 | 우리 블록 형식으로 자세하게(5초 한 컷도 2,500자 넘게) |
| 부정어 꼬리를 줄줄이(`NO CGI. NO BGM.`), 긍정 뒤 짧은 부정 허용 | 긍정형만(1절 6) — 정해진 문구 넷(대사 없음 줄 · 무음 문장 · 프레임 테스트 · 연장의 '같은 대상 하나')만 그대로 |
| 무음은 `No music.` 한 줄 | 3절 무음 문장(사용자 로컬 스킬의 문구) |
| 음악 없음 — BytePlus 2.5 가이드는 음악 낱말을 다 늘어놓고 앞뒤에 되풀이하라고 한다 | 3절 무음 문장 하나를 쓰고, 꼭 무음이면 소리 설정을 끈다 |
| '시네마틱' 대신 감독 이름 | 감독 · 작품 · 장비 이름은 쓰지 않는다 — 빛과 렌즈를 말로 |
| 나이 단어 금지 | 힉스필드 필터 대책 — BytePlus 에선 확인 안 됨, 걸리면 바꾼다 |
| 180° — 개념 · 컷 뒤 재고정 · 축 문장 · 역방향 플레이트를 따로(출처에 있음) | 그대로 쓴다(5절). 역방향 플레이트는 역방향 컷이 있을 때만 — 공간은 기본 메인 한 장 |
| 30° 규칙 — 출처에 없다(가장 가까운 건 '컷마다 크기와 카메라 성격을 둘 다 바꾸기') | 기본으로 지킨다(5절) |
| 원테이크의 초 단위 박자가 컷을 부른다 / 안 부른다(출처 안에서 엇갈림) | 타임코드는 쓰되 1절 1의 원테이크 문장을 같이 |

출처: O-Side Media [higgsfield-ai-prompt-skill](https://github.com/OSideMedia/higgsfield-ai-prompt-skill)(MIT, © 2026 O-Side Media) ·
Rylai [cinematic-video-prompt-skill](https://github.com/Rylaispirit/cinematic-video-prompt-skill)(MIT) — 규칙만 골라 우리 말로 옮겼다.
사용자 로컬 스킬(시댄스 2.5 프롬프트 빌더) — 규칙을 옮기고, 무음 문장 · 프레임 테스트 두 문장만 그대로 가져왔다(10/26).
원문은 `official:higgsfield-*` · `official:higgsfield/…` · `official:cinematic-video-prompt/…`(매일 동기화, 목록은 `freewill_guide("versions")` 의 커뮤니티 표).
