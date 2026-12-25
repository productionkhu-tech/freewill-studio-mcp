# 이미지 프롬프트 쓰는 법 — 나노바나나 (스틸 · 플레이트 · 시트 · 편집)

나노바나나로 만드는 그림의 **사내 기본값**이다 — 사용자가 다른 형식·개인 스킬을 말하면 그쪽이 먼저(지침 0절).
에셋(인물 · 소품 · 탈것 · 배경 시트)의 틀은 `assets.md`, 모순 점검은 `prompt-logic.md`, 모델 말투는 그 모델의 공식 가이드(지침 4단계 표).
이 문서는 그 사이 — 모델 고르기, 레퍼런스 부르기, 스틸 구도, 빛 · 색 · 사실감, 고치는 법 — 를 O-Side Media 의 이미지 실전 기록에서 골라
우리 앱에 맞게 옮긴 것이다(사용자 10/14 "이미지/비디오 퀄리티 올려 주는 규칙은 꼼꼼히 보고 잘 따와라").
근거는 대부분 다른 플랫폼(힉스필드)의 관찰이고 GPT 쪽은 2.0 세대 기록이다 — 2.6 에서는 같은 프롬프트로 A/B 해 보고 고른다(기본 2장).

## 1. 모델 고르기 — 이 PC 앱에 있는 것

**추천은 계열 SOTA** — 그 계열에서 지금 앱에 있는 가장 좋은 모델(사용자 11/5). 실제 이름은 `read-local-apps` 의 "계열 SOTA" 표를 보고, 앱이 꺼져 있으면 `app-rules.md`. 사용자가 모델을 말하면 그것이 먼저.

| 할 일 | 먼저 | 이유 · 주의 |
|---|---|---|
| 실사 인물 시트 | Seedream 계열 SOTA | 피부 · 머리카락이 살아 있다(우리 결과). 시댄스 인물 레퍼런스는 시드림 원본 시트 그대로 |
| 얼굴 맞추기 · 작은 수정 | Nano Banana 계열 SOTA | 넣은 그림을 가장 잘 붙들고 얼굴 일치가 가장 좋다는 보고(Nano Banana 2 기준) |
| 글자 · 라벨 · 버튼 · 화면 UI · 브랜드 옷 | GPT 계열 SOTA | 따옴표 안 글자를 정확히. 4K · max 는 장당 1–2분 |
| 공간 플레이트 | Nano Banana 계열 SOTA | 2장 뽑아 빛으로 고른다 — GPT 는 노랗게, 나노바나나는 너무 깨끗하고 대칭으로 기운다 |
| 상상 속 생물 | Seedream 계열 SOTA | 생물에 가장 강하다는 보고 |
| 빠른 룩 확인 | Nano Banana 계열의 "가장 가벼운 것" (1K) | 초고속 · 저가 |
| 실제 장소 · 건물 · 동식물을 맞게 | FLUX(`grounding`) — 선택지 | 웹에서 찾아보고 그린다(11절). 결과의 사실은 따로 확인 |
| 영어 글자 포스터 · 정해진 색 | Ideogram — 선택지 | JSON 으로 글자 자리와 색을 잡는다(13절). 한글이 핵심이면 GPT |
| SVG 로고 · 아이콘, 그림체 하나로 디자인 여러 장 | Recraft — 선택지 | 벡터는 결과가 늘 SVG(12절). 레퍼런스는 그림체만 |
| 2K 안을 싸게 많이 | Muse — 선택지 | 1K · 2K 값이 같다(14절). 유명인 · 큰 스튜디오 캐릭터는 막힌다 |

"선택지"는 앱 `v2026-12-2501` 부터 있는 새 회사 모델이다 — 기본 추천이 아니라 **사용자가 말했을 때나 그 장점이 필요할 때만**. 앱에서 실제로 만들어지는 것은 확인했지만(12/25) 우리 작업으로 품질을 견준 기록은 아직 없으니 첫 작업은 한 장으로 본다.

- **다시 쓰기 전에 모델부터 바꿔 본다.** GPT 시트가 납작하게(2D 처럼) 나오면 같은 프롬프트를 Nano Banana 계열 SOTA 로 먼저 돌린다. 옷 질감은 모델 2–3개를 같이 비교한다.
- **GPT Image 2.6** — 품질은 일에 맞게: `low` 는 초안, 최종은 high · xhigh · max 를 비교한다(앱 기본 auto = max). 단 low · medium 은 2.5 보다 토큰이 3~4배다(high 이상은 같다) —
  아주 싼 초안을 많이 뽑을 때만 2.5 low. Flare 는 빠른 반복, Sunburst 는 세밀한 작업 · 정밀 편집. `complexity` 는 이 절 끝.
  투명 배경을 고르면 받은 파일에 알파가 실제로 있는지 본다. 품질 · 해상도 · 배경 · 비율 · complexity 는 설정으로 — 본문에 쓰지 않는다.
- **Seedream 5.5** — 같은 그림을 여러 번 이어 고쳐도 인물 · 구도 · 안 고친 곳이 잘 남는다(BytePlus 문서). 바꿀 것과 지킬 것을 매번 분명히 적고, 승인한 결과를 다음 입력으로.
  투명 배경(스티커 · 아이콘 · 제품 컷)은 GPT 처럼 설정을 켜되 공식대로 프롬프트에도 떨어진 대상과 투명 배경을 적는다. 받은 파일에 알파가 있는지 본다.
  **5.5 로 쓸 때는 10절**(바이트댄스 공식 프롬프팅 가이드 요약 — 프롬프트 틀 · 레퍼런스 역할 · 표시한 곳 편집 · bbox 좌표 · 글자 · 투명 네 종류 · 업종별). API 쪽은 `official:seedream-5-5`.
- **Nano Banana Pro** — 생각 단계가 늘 켜져 있다. 여러 요소가 얽힌 장면 · 글자 · 목업 · 일관된 인물 5명까지 강하다. 작은 글자와 잔 세부,
  도표 속 숫자, 복잡한 합성 편집의 흠, 긴 대화로 이어 고칠 때 인물이 흘러가는 것은 약하다(구글 문서).

### GPT Image 2.6 `complexity` — 그리기 전에 얼마나 계획할지 (OpenAI 공식 가이드, 사용자 11/5)

그림 품질(`quality`)과 다른 손잡이다. 값은 `low` · `medium` · `high` 셋뿐(xhigh · max 는 거절), 요금은 같고(단계별 토큰도 같음 — 앱 실측), 2.6 전용이다(2.5 · gpt-image-2 에 적으면 앱이 거절).
**높을수록 좋은 값이 아니다** — 구도 · 관계를 더 계획하는 대신 오래 걸릴 수 있고 **시키지 않은 곳까지 바꿀 수 있다.** 일에 맞게 골라 jobs.json 에 적는다(`defaults` 또는 작업마다).
안 적으면 `high` 로 나간다 — 앱 탭의 값은 쓰지 않는다.

| 할 일 | complexity | 볼 것 |
|---|---|---|
| **한 곳만 고치는 편집**(배경 · 간판처럼 한 가지) | **`low` 부터** | 안 고친 곳이 그대로인지 원본과 비교. 안 되면 한 단계 올린다 |
| 글자가 많다 · 복잡한 레이아웃 · 물건끼리 관계(라벨 · 연결선 · 도표 · 포스터) | `high`(기본) | 글자 · 라벨 자리와 연결이 맞는지 |
| 구도 · 소품을 모델에게 맡긴 짧은 프롬프트 | `high`, 다른 안이 필요하면 `low` · `medium` 도 | 단계마다 **디자인 결정이 달라진다**(공식 예: 같은 프롬프트에서 트로피 장식 · 유니폼 색 · 글자 자리가 바뀜) — 좋고 나쁨이 아니라 다른 안 |
| 구도 · 글자 · 스타일을 다 정한 프롬프트(우리 시트 · 장면 대부분) | `high`(기본) | 단계 차이가 작다 — 여기서 시간을 쓰지 않는다 |

- **문제마다 손잡이가 다르다** — 자리 · 구도 · 관계가 틀렸다 → 프롬프트 또는 complexity. 구도는 맞는데 작은 글자 · 잔 세부가 안 읽힌다 → 같은 complexity 에서 `quality` 를 올린다.
- **비교는 하나만 바꿔서** — complexity 를 볼 땐 quality · 프롬프트 · 레퍼런스 · 크기를 고정한다. 단계마다 여러 번 돌려 기준을 맞춘 횟수와 걸린 시간을 본다(한 장씩으로 판단하지 않는다 — 생성 수가 늘어나니 카드에 적어 묻는다).
- **2.5 에서 옮길 때** — 첫 비교는 같은 프롬프트 · 설정에 complexity 기본(high) 그대로. 그 뒤에 하나씩 바꾼다.

## 2. 레퍼런스 부르는 법 — 모델마다 다르다

| 모델 | 부르는 법 |
|---|---|
| Nano Banana (Gemini) | 순서와 내용으로 — `the first image (her portrait)`, `image 2` (구글 공식 가이드의 말투) |
| Seedream | `Image 1`, `Image 2` — 넣은 순서 그대로, 그림마다 역할을 적는다(10절) |
| GPT Image | 말로만 — `the first reference image, the woman's portrait` (`[Image N]` 태그가 안 먹는다) |
| FLUX | `image 1`, `image 2` — 바탕이 되는 그림을 첫 번째로, 장마다 역할(11절) |
| Recraft | 부르지 않는다 — 넣은 그림 전체가 그림체 하나가 된다(12절) |
| Ideogram | `image 1` 이 고칠 그림, 나머지는 참고(13절) |
| Muse | `[Image 1]` — 앱이 Meta 표기 `@Image1` 로 바꿔 보낸다(14절) |

- **넣을 때마다 따져 본다 — 생각 없이 넣지 않는다**(사용자 10/20 "레퍼런스 넣을 때 고민하라는 것 — 생각 없이 넣지 말고", "방해되는 건 넣으면 안 됨").
  개수를 줄이라는 게 아니라 한 장마다 ① 가져올 것(얼굴 · 옷 · 공간 · 소품 · 구도) ② 같이 끌려올 것(다른 인물 · 글자 · 구도 · 그림체 · 조명 · 생성물의 뭉개짐)과
  막는 법 ③ 글로 되는지를 따진다. 필요한데 빠진 것은 넣는다. 첫 생성은 깨끗한 원본 한 장에서(생성물을 되먹이면 쌓일수록 더러워진다), 재질 · 빛 · 배경은 글로.
  시드림은 그림체 참고 그림도 얼굴 검열에 걸린다.
  jobs.json refs 는 `{"path", "why"}` — why 에 가져올 것과 끌려올 것의 대처를 한 줄로(없으면 보내기 스크립트가 멈춤). 보내기 전에 작업 페이지
  '보낼 것'에 그림과 why 가 같이 뜬다(`work-folder.md` 4절).
- **그림마다 역할 하나, 범위까지** — `Use the first image for her face and hair only, the second for the jacket only, the third for the room's layout and light.`
  로고는 따로 한 장(`the third image is the strict logo identity and placement reference`).
- **고정된 대상은 장면 프롬프트에서 다시 묘사하지 않는다** — 다시 쓰면 매번 새로 해석한다("모든 컷이 제품을 다시 그리는" 가장 흔한 원인). 이름과 역할만.
- **제품 · 소품을 사진에서 옮길 때** — `the EXACT SAME [object] shown in the first image — a studio photograph of that real object, not a redesign or a reinterpretation`.
  상표는 사진 속 실제 부품 그대로, 사진에 안 보이는 면은 `plain and simple, nothing added`, 실제 비대칭과 마모를 남긴다.
  사진이 여러 장이면 먼저 그 제품에 맞게 틀을 고쳐 쓴 뒤(무엇이 어느 사진에 보이는지) 보낸다.
- **도시 · 거리 그림을 레퍼런스로 넣으면 실내 인물이 밖으로 나간다**(Nano Banana Pro) — 장소는 글로 쓴다. 한 프롬프트에 그림을 아주 많이 넣으면
  (폴라로이드 12장 벽) 흔들린다 — 요소를 따로 만들어 합친다.

## 3. 스틸 구도 — 크기 · 앵글 · 자리

- **꼴**: `[샷 크기] + [앵글] + 대상과 자세 + 공간 + 빛(시간 · 광원 · 성질) + 질감(필름 · 그레이드)` —
  `An overhead extreme wide photograph looking straight down: Mina is a tiny figure crossing an empty concrete car park …`
- **크기**: EWS(풍경 속 작은 대상) · WS(공간 속 전신) · FS(머리~신발이 화면을 채움) · MLS(무릎 위) · 카우보이(허벅지 중간 위) · MS(허리 위) ·
  MCU(가슴 위) · CU(얼굴) · ECU(세부 하나) · 매크로(질감). 들어오는 것과 모순은 `prompt-logic.md` 1절.
- **앵글이 읽히는 것**: 낮게 = 힘 · 높게 = 약함 · 기울임 = 불안 · 어깨 너머 = 대화 · 시점 = 몰입.
- **화각 · 거리 · 높이를 시댄스와 같은 말로** — `29° field of view from 2.5 m at eye level`(값은 `seedance-prompting.md` 4절 표).
  첫 프레임으로 쓸 그림이면 영상 OPTICS 와 같은 값이어야 이어진다. 스틸은 한 순간이다 — 크래시 줌 · 휩 팬 · 돌리 같은 카메라 무빙 말은 그림이 되지 않는다.
  움직임 흐림은 빠른 대상에 일부러 줄 때만, 어디에 얼마나(`the gull big and soft with motion blur, the car sharp`).
- **화면을 구역으로** — 삼분할 · 앞중뒤 층마다 무엇이 있는지, 자리는 x/y % 와 화면을 차지하는 %
  (`right third, x 70%, y 50%, filling about 25% of the frame`). 빈 구역도 긍정형으로(`the left third is plain dark wall`).
- 장면 한 장을 원하는데 인물 요청이 여러 방향 시트로 나오면(Nano Banana Pro 의 버릇) 첫 문장을 `One single photograph, a single composition:` 으로.

## 4. 빛 · 색 · 사실감

- **빛을 박는다** — 방향 · 높이 · 성질 · 색온도. 바깥은 해의 자리(`low sun from camera-right, about 15° above the horizon, long shadows toward camera-left`).
  **플레이트는 빛으로 고른다** — 스틸의 나쁜 빛이 나쁜 영상의 가장 흔한 원인이다.
- **프로젝트 룩(Visual DNA)** — 룩이 정해진 작업이면 헥스 5–7개(색은 말 대신 헥스로), 빛의 원칙, 재질, 익숙한 것과 새것의 짝 하나,
  피할 것을 긍정형으로(`shadows stay deep indigo #1B1F3B, never pure black`) 한 덩어리로 정해 그 작업의 모든 프롬프트에 같은 글로 붙인다.
- **강조색 하나를 아끼고 60 · 30 · 10.** 색은 재질 + 빛 + 역할로(`the crimson scarf catching the cold corridor spill`).
- **사실감은 질감과 결함으로** — 실제 재질 이름, 실제 비대칭과 마모, 접사면 렌즈 성격(`a 100 mm macro look at f/8, every fibre resolving`).
  얼굴에 `photorealistic` 을 쓰면 GPT 에서 플라스틱처럼 나온다는 보고와 그 반대 보고가 같이 있다 — 필름 말(`a 35 mm photograph, natural grain`)과 A/B.
  나노바나나 피부가 플라스틱처럼 나오면 끝에 `fine film grain, deep shadow detail, real skin texture` (공간 플레이트에는 천장 연무를 넣지 않는다 — 사내 취향).
  아나모픽 · 필름 룩은 8절 — 렌즈 이름 대신 초점 · 흐림 · 타원 보케 · 가로 줄 플레어 · 필름을 증거로 쓴다.
- **크기는 기준으로** — `tiny compared to the creature` 는 매번 다르게 나온다. 몸의 기준(`its eye is level with her knee`)이나 사람 키 비교,
  확실하지 않으면 작은 쪽을 더 작게.
- **옷은 실루엣 + 알아볼 것 하나** — 단추 · 끈 · 장신구 · 무늬마다 그리는 힘을 쓴다.
- `masterpiece` · `best quality` · `award-winning` · `stunning` 같은 빈 수식어는 효과가 없다 — 지운다. 디테일을 말하려면 그 디테일이 어디서 보이는지를
  바로 붙인다(`8K capture detail — pores, wool weave, crisp paint reflections`).

## 5. 시트 · 플레이트 — assets.md 틀에 더하는 것

- **작업마다 회색 하나를 정해 모든 시트에 같은 값으로** — 헥스로(`one flat solid neutral grey background (#8A8A8A), seamless, no gradient`).
  따뜻한 회색 · 흰색 · 검정은 피한다(가장자리 오류가 커진다). 제품은 `shadowless, no gradient, no reflections` 까지.
- **보는 면은 샷 리스트에서** — 카메라가 돌아가는 소품은 앞 · 옆 · 뒤, 뒤집히거나 구르면 **바닥면**(본 적 없는 밑면은 지어낸다),
  정밀해야 하면 접사(로고 · 재질 · 이음새) 칸을 더한다.
- **생물** — 전신 + 입 다문 머리 + 입 벌린 머리(같은 각도). 입을 벌리면 머리 모양이 바뀐다.
- **상태는 따로 만든다** — 젖은 · 다친 · 땀 흘리는 · 다른 옷은 영상 프롬프트의 글로 시키지 말고 그 상태의 시트를 따로(엘리먼트도 따로).
  글로 시키면 얼굴이 흘러내린다.
- **가족 · 닮은 사람은 한 얼굴에서** —
  `take the exact face from the man in the first image and translate it onto her: the same eyes, brows, nose and lips, the same moles and freckles in matching positions`.
- **군중은 다양성 시트** — 서로 다른 4–5명이 선 한 장을 `a variety reference` 로. 한 사람 그림 + '모두 다르게' 글은 복제 인간이 된다.
- **공간 플레이트** — 3/4, 사람 없음, 해 자리 박기, 블로킹이 지나갈 **빈 통로**(어수선한 건 양옆으로 — 가운데 깊이의 잡동사니는 영상에서 뭉개진다),
  모든 장면으로 번질 색조는 피한다, 기준물 하나. 공간은 메인 플레이트 한 장이 기본이고, 역방향 컷(숏 / 리버스)이 실제로 있을 때만
  그 방향 플레이트를 더 만든다(엘리먼트는 따로 — 180° 축, `seedance-quality.md` 5절). 그때는 메인과 노출을 맞춘다:
  `Match the exposure of this plate to the master plate (the second image, the same room), keeping everything else identical. CHANGE: exposure and light level only.`
- 소품은 움직임 시험이 필요 없다. 연기할 인물은 굳히기 전에 짧은 시댄스 초안(480p)으로 움직여 본다 — 그림이 좋을수록 영상이 선명하다.
- (시험할 것) 출처는 "한 시트에 읽히는 얼굴은 하나 — 전신 칸의 머리는 지운다"고 한다(전신 칸의 작은 얼굴로 생김새가 평균으로 흐려진다는 이유).
  우리는 시드림 원본 3칸 그대로가 기본이다 — 영상에서 얼굴이 흐려지는 게 보일 때만 따로 시험한다.

## 6. 고칠 때

- **다시 만들지 말고 고친다** — 로고 하나 · 색 하나는 한 줄 편집. 다시 뽑으면 맞았던 것까지 다시 굴린다. 편집 구조는 `assets.md` "고칠 때"
  (CHANGE / PRESERVE EXACTLY).
- 편집은 `Keep everything else exactly the same.` 로 끝낸다 — 없으면 GPT 가 주변까지 다시 그린다. GPT 2.6 은 `complexity` 도 `low` 부터(1절) — 기본 high 는 주변까지 바꿀 수 있다.
- **GPT 편집은 할 때마다 피부가 뭉개진다** — 인물 원본을 여러 번 고칠 거면 Nano Banana 로 고치거나, 바뀐 부분만 원본 위에 합성한다.
- **옷은 돌려 가며 고른다** — `Take the shirt from the second image, make it pink, keep the jeans from the first. Keep the face, skin and background unchanged.`
- 버튼처럼 정확한 자리가 필요하면 그림 사본에 빨간 화살표를 그려 넣고 프롬프트가 그 화살표를 읽게 한다
  (`the red arrow points to the channel-up key directly above the "CH" label`). 화살표 없는 원본은 따로 둔다.
- 결과 하나가 이상하면 — 같은 결함이 두 장 다면 프롬프트를, 한 장만이면 다시 뽑기를.

## 7. 출처와 다르게 쓰는 곳

- 본문에 `[ASPECT RATIO]`, `high-resolution`, `4K` → 설정으로.
- 금지 목록(`no redesign, no stylization …`, `NO neon`) → 원하는 상태를 긍정으로. GPT 가 실제로 붙이는 것(광고 그림의 별점 · 버튼)을 봤을 때만 짧은 제외 한 줄.
- 회색: 출처는 사람 밝은 회색 · 제품 `#DCDCDC` · 사람 시트 `#8A8A8A` 등 제각각 — 우리는 작업마다 하나.
- 연무: 출처는 사람 그림 끝에 `light atmospheric haze` — 공간 플레이트에는 넣지 않는다.
- 나이 단어: 출처는 피한다(힉스필드 필터) — 우리 인물 틀은 나이를 쓴다.
- 카메라 · 렌즈 제품명(`Canon EOS R5 …`) → 렌즈 성격을 말로.

출처: O-Side Media [higgsfield-ai-prompt-skill](https://github.com/OSideMedia/higgsfield-ai-prompt-skill)(MIT, © 2026 O-Side Media) —
`official:higgsfield-gpt-image-2`(+ `/reference-sheet-workflow`) · `official:higgsfield-image-shots` · `official:higgsfield-character-design` ·
`official:higgsfield-cinema/reference-sheet-types` · `official:higgsfield/image-models` · `official:higgsfield/templates/ad-asset-prep` 를 우리 말로 옮겼다(원문은 매일 동기화). 원작자가 2026-11 에 GPT 2.0 프롬프트 형식 · 광고 재현 · 레퍼런스 시트 예시를 제3자 자료라 회수해, 그 부분은 원문에 더 없고 이 문서의 정리가 우리 기준이다.

## 8. 아나모픽 룩 — 렌즈 이름이 아니라 증거를 쓴다

모델은 `anamorphic` 이라는 이름을 따르지 않고 그 렌즈의 **보이는 증거** — 초점 하나와 녹는 앞뒤, 세로 타원 보케, 가로 줄 플레어, 필름 — 를 따른다.
증거를 다 적는다. 렌즈 · 카메라 · 필름 제조사 이름은 쓰지 않는다(7절). 사용자 로컬 스킬(아나모픽 룩, 10/26)에서 옮겼다.

- **화각은 할 일에서 고른다** — 스틸은 mm 를 써도 된다. 영상 첫 프레임으로 쓸 그림이면 영상 OPTICS 와 같은 °(`seedance-prompting.md` 4절 표의 값)로.

  | 할 일 | 렌즈 | 화각 | 이유 |
  |---|---|---|---|
  | 공간 · 설정 · 지리 | 24 mm | 약 84° | 공간이 읽히고 깊이가 쌓인다 — 장소의 기본 |
  | 주인공 물체 · 깊이 층이 있는 공간 | 35 mm | 약 63° | 흐림을 쓸 수 있고 가장자리가 덜 늘어난다 |
  | 좁은 실내 · 골목 · 차 안 | 40 mm | 약 57° | 24 mm 면 벽에 부딪힐 때(영상 화각표엔 없어 첫 프레임이면 63°) |
  | 미디엄 · 연기 | 50 mm | 약 47° | 얼굴이 읽힌다 |
  | 얼굴 · 인서트 | 85 mm | 약 29° | 얼굴을 24 mm 로 잡으면 늘어난다 |

  인물 시트는 85 mm(얼굴) · 50 mm(전신) · 35 mm(여럿).
- **흐림은 물리로 박는다** — 광각에 `strong blur` 만 쓰면 다 선명하게 나온다. 넷을 다 쓴다: ① 초점 물체 하나(`focus locked on the edge of the first column`)
  ② 거리와 높이(`the camera 1–3 m from it, the lens at knee height`) ③ `the aperture wide open` ④ 무엇이 녹는지 층마다
  (`the foreground railing melts into creamy blur, the far wall dissolves softly`). 초점 물체가 없으면 모델은 전부 선명하게 둔다.
- **보케와 플레어는 물건으로 — 맺히는 자리와 광원까지.**
  `anamorphic bokeh: tall vertical oval highlights on the wet floor and the lamp bulbs, and one long horizontal blue streak flare off the brightest light in frame`.
  보케는 **세로로 긴** 타원, 플레어는 **가로** 줄. 광원이 텅스텐 · 불이면 `warm amber streak flare` — 따뜻한 램프의 파란 줄은 가짜로 읽힌다.
  화면에 밝은 광원이 없으면 플레어도 없다 — 이유가 될 빛 하나(램프 · 수평선 띠 · 젖은 반사)를 둔다.
- **필름은 빛에 맞추고, 제조사 대신 균형과 감도로** — 밤 · 실내 · 해 질 녘 · 텅스텐은 `tungsten-balanced 500-speed colour negative, visible grain`,
  낮 · 흐린 날 · 파스텔은 `daylight-balanced 250-speed colour negative, fine grain`.
- **카메라 앵커는 한쪽에서 대각선으로, 높이 하나** — `Three-quarter angle from one side of the room, looking diagonally into its depth, the lens at waist height.`
  나노바나나 3 Pro 는 이 문장을 맨 앞에 둬야 따른다(5절 공간 플레이트 · 사내 취향).
- **공간 플레이트 순서** — ① 카메라 앵커 ② `A film still:` + 장소 한 줄 + 분위기 ③ 화면 속 앞 → 뒤 ④ 색 60 · 30 · 10 ⑤ 빛(광원 · 색온도 · 방향 · 대비)
  ⑥ 초점 · 조리개 · 녹는 것 · 보케 · 플레어 ⑦ 끝 문단 — 필름 · 렌즈 mm · 물리 세 자리를 장면에 맞게 바꿔 붙인다:
  `Photographed on real 35 mm film with tungsten-balanced 500-speed colour negative grain; a 24 mm anamorphic lens with a subtle horizontal flare and gentle highlight bloom; natural true-to-life colour; real environmental physics — rain falling in streaks backlit by the street lamp; gritty documentary realism, indistinguishable from a photograph taken on location. Every element in the frame is unique. A clean environment plate, empty of people; every sign face is a plain blank surface.`
  비는 램프 · 네온에 **역광**으로 줄이 보일 때만 비로 읽힌다 — 그렇게 적는다.
- **비율** — 2.39:1 이 이 룩의 기본이지만 본문에 쓰지 않고 설정으로: 앱의 `21:9`, 정확히 2.39:1 이 필요하면 GPT · 시드림 custom 픽셀(예: GPT 3824×1600).
- **고치기**

  | 증상 | 고치기 |
  |---|---|
  | 다 선명하다 | 초점 물체 이름 · 1–3 m · `wide open` |
  | 보케가 둥글다 | `tall vertical oval highlights` + 맺히는 자리 |
  | 플레어가 없다 | 화면에 밝은 광원 하나, 거기서 나오는 줄 |
  | 어안처럼 휜다 | `rectilinear`, 35 mm 로 |
  | 얼굴이 늘어났다 | 사람을 24 mm 로 잡음 — 85 · 50 mm 로 |
  | 3D 렌더 같다 | 끝 문단을 통째로 — 실제 35 mm 필름 · 그레인 · 물리 줄 |
  | 따뜻한 램프에 파란 플레어 | 줄 색을 광원에 맞춰 주황으로 |
  | 로고 · 상표가 생긴다 | 어딘가 제품 이름을 썼다 — 생김새 묘사로 |

  영상에서는 mm 대신 ° 로 같은 증거를 쓴다(`seedance-quality.md` 4절 아나모픽 룩).

## 9. GIF · SVG — GPT 2.6 이상, **시켰을 때만** (앱 `v2026-11-0502`~, 사용자 11/5)

먼저 권하지 않는다. 사용자가 GIF · 움직이는 그림 · 루프, SVG · 벡터 · 아이콘 파일 · 경로를 고칠 수 있는 로고를 시키면 이대로 한다. 모델은 GPT 계열 SOTA(빠른 반복이면 "빠른 것").
jobs.json 에 `"output_format": "gif"` 또는 `"svg"` 를 적는다(`defaults` 또는 작업마다). 안 적으면 PNG 다(앱 탭의 형식은 안 따른다). 앱이 옛 버전이면 스크립트가 멈추고 업데이트를 안내한다.

| | GIF | SVG |
|---|---|---|
| 설정 | `gif_size` · `gif_frames` · `gif_frame_ms`(비우면 `512x512` · 9 · 200) — 길이 = 프레임 수 × 프레임 시간 | 없음. `quality` · 해상도는 벡터로 옮기기 전의 참조 그림에 쓰인다 |
| 한도 | `288x288` · `384x384` · `512x288` · `288x512` · `512x512` 16프레임, `768x768` 12프레임까지(공식의 64프레임 · 1024² 는 실제로 안 된다). 2프레임 이상, 프레임당 20~2000ms | 그림 없이 글로만 |
| 레퍼런스 | 된다 | **못 넣는다** — 넣으면 스크립트가 멈춘다. 글로 쓴다 |
| 배경 | 투명은 `openai_bg_transparent` | 늘 투명 |
| 비율 · 해상도 | 안 쓴다 — 프레임 크기가 곧 크기 | 비율은 평소대로 |
| 시간(앱 실측) | max 16장 80초 | 4K max 3분 24초(가장 비싸다). 사용자가 말하지 않으면 1K 부터 |

- **GIF 프롬프트** — 무엇이 어떻게 움직이고 어떻게 돌아오는지를 쓴다. 매끄러운 루프는 시작 자세로 돌아오게 하고(`… then lowers it back to its starting pose`), 카메라가 움직이는지 말한다(`keep the camera still`, 공식 가이드). 스틸과 달리 움직임 말을 써도 된다.
- **SVG 프롬프트** — 아이콘 · 로고 · 일러스트처럼 면과 선이 뚜렷한 그림에 쓴다. 사진 같은 질감은 맞지 않는다. 결과는 정적 벡터(움직임 · 스크립트 · 박힌 그림 없음)로, 경로와 색을 나중에 고칠 수 있다.
- **확인 카드** — dry-run 이 보여 주는 형식 · 프레임 · 길이를 그대로 옮긴다. 사용자가 말하지 않은 값(크기 · 프레임 · 길이)은 앱 기본값이라고 밝힌다.
- **검수** — 파일은 `.gif` · `.svg` 그대로 앱 갤러리와 작업 폴더에 놓인다. GIF 는 프레임을 시트로 펴서 움직임과 첫 · 끝이 이어지는지 본다(`ffmpeg -v error -y -i <파일> -vf "scale=240:-1,tile=6x3" -frames:v 1 <시트.png>`). SVG 는 PNG 로 그려서 본다(브라우저 등). 열어 보지 않고 잘 나왔다고 하지 않는다.

## 10. Seedream 5.5 — 바이트댄스 공식 프롬프팅 가이드에서 (11/19)

바이트댄스가 고객용으로 낸 「Dola Seedream 5.5: Image Generation & Editing Prompting Guide」(2026-11-19, 고객 공유용 Lark 문서 · 로그인 필요라 자동 동기화가 안 된다)를
우리 말로 줄였다(사용자 11/20 "시드림 5.5 전용 프롬프트 가이드 나왔음"). 원문 예시를 옮기지 않고 규칙만 — 아래 영어는 우리 말투의 짧은 꼴이다.
시드림 5.5 로 그릴 때는 위 1~6절에 이 절을 더한다. 위 절과 다르면 이 절을 따른다 — 위는 다른 플랫폼의 관찰, 이 절은 그 모델 회사의 공식이다(앱 규칙 · 사용자 지시는 그래도 먼저).

**틀** — `작업 → 대상 · 장면 → 구도 → 스타일 · 세부 → 제약`, 필요한 칸만.
- **작업을 먼저 밝힌다** — 새 그림인지 · 변형인지 · 한 곳 편집인지 · 다시 쓸 투명 에셋인지, 어디에 쓰는지(`a website banner for a product launch`).
  비율 · 크기 · 파일 형식은 앱 설정이 정한다(공식도 "출력 설정으로") — 본문에 쓰려면 설정과 같은 값만(다르면 모순, `prompt-logic.md`).
- **"고급스럽게" 대신 보이는 말로** — 빛 방향 · 팔레트 · 여백 · 배경을 적는다. 모양 · 재질 · 색 · 빛 · 자리 관계를 구체적으로.
- **큰 구조에서 세부로** — 대상 · 장면 · 구도를 먼저 세우고 질감 · 분위기 · 장식은 뒤에. 한 번에 다 넣지 않고 단계로(배치 → 재질 · 빛 → 글자 · 잔 세부).
- **바꿀 것과 지킬 것을 이름으로** — 편집 꼴: `In Image 1, change [대상] from [지금] to [원하는 것]. Preserve [정체 · 제품 세부 · 배치 · 문구 · 빛]. Blend it with the existing perspective, light direction and texture.`

**레퍼런스 역할** — 그림마다 무엇을 주는지(대상의 생김새 · 배치 · 재질 · 빛 · 색 · 그림체)와 무엇은 바뀌어도 되는지.
- 번호는 넣은 순서 그대로 `Image 1` · `Image 2`. 한 장에 역할 하나 + 범위(`Image 2 for the fabric texture only, not its objects or layout`).
- **부딪히면 우선순위를 적는다** — `Keep the sofa shape from Image 1; use Image 2 only for the fabric.`
- 여러 장 합치기는 무엇을 어디서 가져오는지 + 크기 · 원근 · 빛을 어떻게 맞출지. 결과는 비율 · 재질 크기 · 접지 그림자 · 빛 방향을 본다.
- 우리 규칙(2절 "넣을 때마다 따져 본다" · 깨끗한 원본 한 장) 그대로 — 공식도 많이 넣으면 지시끼리 부딪힌다고 본다.

**표시한 곳 편집 · bbox**
- **번호 표시** — 그림 사본에 번호 상자(또는 화살표)를 그려 넣고 번호마다 한 줄씩: 옮기기는 출발 · 도착 번호 둘, 바꿀 물건은 크기 · 재질 · 색 · 방향,
  한 곳에 여러 편집이면 순서. 표시가 결과에서 지워져야 하는지 적고, 끝에 표시 안 한 곳(방 구조 · 빛 · 카메라)을 지킨다고 쓴다. 6절 빨간 화살표와 같은 식.
- **bbox 좌표** — 정확한 자리가 필요하면 `bbox=[xmin, ymin, xmax, ymax]`, 0~1000 정규화(왼쪽 위 0,0 · 오른쪽 아래 1000,1000 — 해상도와 무관).
  예: `[500, 200, 900, 800]` = 가로 50~90% · 세로 20~80%. 상자마다 새로 넣는지 / 있는 것을 고치는지 · 방향 · 빛 · 재질 · 글자 처리, 상자 밖에서 지킬 것.
  간단한 배치는 "왼쪽 3분의 1" 같은 말로 충분하다(3절 구역 표기와 같이 써도 된다).

**여러 번 이어 고치기**(5.5 의 강점)
- 한 번에 큰 것 하나. **승인한 결과만** 다음 입력으로 — 매번 받아들일지 먼저 정한다. 지킬 것이 바뀌었으면 마지막 승인본으로 돌아간다.
- 이어 고칠 때는 투명 설정을 끄고 넣는 그림도 알파 없는 것으로(BytePlus 문서 · `app-rules.md`) — 투명 에셋은 마지막에 따로 뽑는다.
- **프롬프트는 매번 혼자 읽혀야 한다** — "앞에서 바꾼 것" 같은 말 대신 지킬 것(정체 · 얼굴 · 머리 · 장신구 · 옷 · 자세 · 배경 · 구도)을 다시 적는다.
- 판마다 그림 · 프롬프트 · 레퍼런스 순서 · 모델 · 설정을 남긴다(작업 페이지 · 목록이 하는 일).
- 우리 "생성물 되먹이지 말 것"은 레퍼런스를 쌓는 것을 막는 말이다 — 5.5 이어 고치기는 승인한 한 장을 입력 하나로 쓰는 것이라 부딪히지 않는다.

**빛 · 재질 · 사실감** — 카메라 자리와 샷 크기, 앞 · 뒤 관계, 광원과 방향 + 그림자를 채우는 빛, 재질의 반사 · 거칠기 · 굴절.
재질 이름(무광 · 유광 · 금속 · 직물 · 유리 · 아크릴 · 반투명)이 하이라이트와 가장자리를 바꾼다. 합성은 오린 그림처럼 두지 말고 접지 그림자와 주 광원 방향을 맞춘다(4절과 같음).

**글자** — 정확한 문구는 따옴표에, 줄바꿈 · 정렬 · 굵기 · 색 · 자간 · 안전 여백을 적고 제목 · 본문 · 라벨 · 버튼 글을 나눈다.
나온 뒤 한 글자씩 교정한다. 틀리면 안 되거나 자주 바뀌는 문구는 디자인 툴에서 마무리한다(공식도 그렇게 권한다 — 작은 글자는 여전히 틀린다는 보고).
여러 글자 덩어리는 bbox 로 자리를 나눈다. 다국어 날짜는 월 이름을 글자로(`October 18–December 17`), 시장마다 승인된 문구 · 통화 · 단위.

**일관성 · 색 바꾸기**
- 승인한 그림을 기준으로 정체를 정하는 특징(모양 · 비율 · 로고 · 라벨 · 재질 · 색 · 얼굴)을 이름으로 지키고, 바꿀 것만 적는다. 시리즈는 같은 레퍼런스에서 한 가지만 바꾼다.
- 색 바꾸기는 색 이름(또는 팔레트 그림을 `Image 2` 로)과 **어느 물건에 어느 색인지**, 그리고 배치 · 형태 · 카메라 · 재질 · 빛 방향은 그대로. 브랜드 색은 디자인 툴에서 확인.

**투명 · RGBA — 네 가지를 구분해 적는다**(투명이 필요할 때만 — 앱의 투명 설정 `openai_bg_transparent` 를 켜고 본문에도, `app-rules.md`)
- 투명 캔버스 — `fully transparent background` · 불투명 대상 오려내기 — `isolate the complete subject, remove the background` ·
  반투명 재질(아크릴 · 젤 · 유리 · 연기) — 재질과 굴절을 · 도형 · 글자 안 구멍 — `keep the hollow centre and letter counters truly transparent`.
- **미리보기가 아니라 알파를 본다** — 체커보드 무늬가 그림에 그려져 나오기도 한다. 받은 PNG 를 밝은 · 어두운 바탕에 얹어 본다.
- 한 투명 캔버스에 여러 요소를 놓아도 **한 장**이다 — 따로 쓸 파일 · 레이어가 아니다(레이어 분리는 앱에 없다 — 따로 뽑는다).
- 오려내기는 남길 것 전부 · 지울 것(배경 · 잡은 손 등) · 가는 가장자리와 반투명 부분을 지킨다고 적는다.

**다른 비율 · 채널로 옮기기** — 승인한 그림을 소스로, 늘리지 말고 **다시 배치**한다: 대상 · 문구를 새 캔버스에 맞게 옮기고 제품 · 로고 · 문구 · 팔레트 · 스타일은 그대로,
배경은 자연스럽게 넓히고 안전 여백. 실제 보이는 크기로 검토한다(정사각에서 되던 줄바꿈 · 위계가 16:9 에서는 다를 수 있다). 비율은 앱 설정으로.

**업종별 꼴**(필요한 칸만 골라 쓴다)
- **제품 장면** — 새 장소 · 빛만 바꾸고 제품의 모양 · 색 · 재질 · 비율 · 서로의 자리, 카메라 · 프레이밍은 고정. 빛과 접지 그림자를 새 장소에 맞춘다.
  포장 · 내용물은 나눠 말한다(내용물만 바꾸면 그렇다고). 모델 착용은 제품 디자인 · 크기 · 색 · 마감 + 몸 비율 · 닿는 곳 · 빛을 둘 다 지킨다.
- **캠페인 키비주얼** — 레퍼런스마다 역할(배치 · 그림체 · 배경 · 팔레트), 정확한 제목 · 문구 · 날짜, 로고 · 브랜드 색 · 위계 그대로, 글자 · 로고 둘레 여백.
- **건축 · 인테리어** — 스케치를 구조 기준으로(실루엣 · 개구부 · 지붕 · 비율 지킴, 스케치 선은 지움). 재질보다 **구조가 맞는지 먼저** 본다.
  소재 · 가구 교체는 바뀔 것과 지킬 구조(배치 · 창 위치 · 카메라 · 가구 자리)를 나눠 적고, 변형은 한 번에 한 변수.
- **영화 · 게임 컨셉** — 세계 · 분위기 · 카메라 · 빛 · 실루엣 · 깊이를, 넓은 스타일 이름 하나에 기대지 않고 풀어 쓴다. 글자 · 워터마크 · 로고 없음을 적는다.
  캐릭터 · 장면 편집은 정체 · 의상 · 비율 · 자세 · 그림체를 지키고 효과(불 · 연기 등)만, 기존 빛 방향에 맞춘다.
- **에셋 뽑기** — 위 오려내기 꼴. 레이어가 필요하면 무엇을 따로 · 묶어서 · 바탕에 둘지 먼저 정하고(인물 · 소품 / 글자 · 로고 / 바탕) 요소마다 따로 뽑는다 — 앱에 레이어 분리는 없다.
- **인포그래픽 · 발표 그림** — 사실 · 라벨 · 단위 · 값과 읽는 순서를 준다. 정확한 수치가 필요한 차트는 차트 도구로, 그림은 개념 · 배경으로만.
  발표 배경은 글자 칸을 비우고(예: 왼쪽 절반) 숫자 · 라벨 없는 그래픽 — 글과 차트는 발표 도구에서 얹어 고칠 수 있게.

## 11. FLUX 3.1 Image 로 쓸 때 — Black Forest Labs 공식 프롬프트 가이드 요약

근거: `official:flux-image`(틀) · `official:flux-image-text`(색 · 글자) · `official:flux-image-edit`(편집). 앱 모델 `flux-3.1-image`. 자세한 예시는 원문에서.

**언제** — 실제 장소 · 건물 · 동식물을 맞게 그릴 때, 큰 그림(4K), 넣은 사진과 같은 크기로 편집할 때, 레퍼런스 여러 장(10장까지)을 합칠 때.

**틀** — 완전한 문장으로. 순서는 습관일 뿐이고 **가장 중요한 것을 맨 앞에** 둔다.
1. 종류와 매체(`High-angle black-and-white street photograph`) 2. 대상과 동작 3. 장소 4. 빛 — 광원 · 방향 · 성질 · 색 5. 샷 크기 · 앵글 · 렌즈 · 심도와 잔 세부
- 여러 대상이면 관계를 문장으로 — 누가 누구를 보는지, 누구에게 초점이 있는지.
- 길이보다 구조. 짧게 시작해 결과를 보고 디테일을 더한다. `masterpiece` 같은 품질 말은 뺀다.
- **부정 프롬프트 칸이 없다** — 빼고 싶은 것 대신 보이길 바라는 상태를 쓴다(`an empty street`).

**색 · 글자**
- 색은 헥스를 **물건 하나에 묶어서**(`the car is painted #1B4D3E`). 색만 따로 늘어놓으면 어디에 칠할지 모른다.
- 글자는 따옴표 + 자리 + 서체 느낌(굵기 · 대소문자 · 색). 여러 줄이면 줄마다 적는다. 본문은 영어라도 넣을 글자는 그 언어 그대로.
- 정확한 자리가 필요하면 화면 구역으로(`lower left third`). 공식의 상자 좌표와 마스크는 앱에 칸이 없다.

**편집** — 세 가지를 순서대로: ① 하나만 맞는 이름으로 대상을 집는다(자리 · 크기 · 색 · 옆에 있는 것) ② 무엇을 무엇으로 바꾸는지 ③ 지킬 것을 이름으로.
- 한 번에 여러 곳이면 첫 문장에 몇 가지를 바꾸는지, 자리마다 한 문장씩, 끝에 지킬 것 목록. "나머지 그대로"만 쓰지 말고 주요 요소의 이름을 적는다.

**레퍼런스 역할** — 장마다 하나 이상을 이름으로: 대상(`the woman in image 2`) · 제품(`the bottle from image 3, label facing the camera`) · 장소(`the kitchen in image 1`) · 그림체(`in the style of image 4`).
자리와 관계까지 적는다. **비율 auto 는 첫 장의 비율을 따른다** — 고칠 사진이나 배경을 첫 번째로 넣는다. 한 장은 256×256 이상 · 1600만 화소 이하.

**앱 칸**

| 칸 | 값 | 쓰는 때 |
|---|---|---|
| `quality` | `quality`(비우면 이것) · `fast` | `fast` 는 값이 약 절반~3분의 2 — 안을 많이 볼 때. 글자 · 잔 세부 · 여러 레퍼런스 · 4K 는 `quality` |
| `grounding` | `off`(기본) · `auto` · `force` | 실제 장소 · 건물 · 제품 · 동식물 이름이 있을 때. `auto` 는 모델이 정하고 `force` 는 꼭 찾아본다. 값은 같고 10초쯤 더 걸린다(실제 시험). 상상한 장면이면 끈다 |
| `resolution` | `1K` · `2K` · `4K` · `source` | 비우면 2K. `source` 는 첫 레퍼런스와 같은 크기 — 레퍼런스가 있을 때만, 비율은 비운다 |

`{"name": "gyeongbokgung_dawn", "model": "flux-3.1-image", "resolution": "2K", "aspect": "16:9", "quality": "quality", "grounding": "auto", "prompt": "Wide architectural photograph of …"}`

## 12. Recraft V4.1 로 쓸 때 — 디자인 · 일러스트 · SVG

근거: `official:recraft`. 앱 모델 `recraftv4_1`(1K) · `recraftv4_1_pro`(2K) · `recraftv4_1_vector` · `recraftv4_1_pro_vector`(결과가 늘 SVG).

**언제** — 로고 · 아이콘 · 평면 일러스트(벡터), 포스터 · 패키지 같은 디자인, 그림체 하나로 여러 장. 먼저 V4.1 로 방향을 보고, 인쇄 · 큰 화면용만 Pro(값이 약 6배).

**틀** — 짧은 프롬프트는 찾아보기용(모델이 디자인을 정한다), 통제하려면 차례대로: 핵심 개념 → 배경 → 구도 · 포즈 → 생김새 → 보조 대상과 공간 → 빛 → 카메라 · 심도 → 분위기. **앞에 쓴 것이 이긴다.**

**벡터 · 로고** — 여섯 가지를 적는다: 그래픽 종류(`flat icon`, `geometric logo mark`) · 도형 논리(원 · 격자 · 대칭) · 쓸 색 수 · 선(굵기 하나, 끝 모양) · 배치와 여백 · 평평하게 둘 것(면은 단색).
질감 · 재질 · 사진 말(`leather`, `bokeh`)은 벡터에 쓰지 않는다. 받은 SVG 는 작은 크기로 줄여 읽히는지, 편집 툴에서 경로가 너무 잘게 쪼개지지 않았는지 본다.

**글자가 있는 디자인** — 형식(포스터 · 라벨) → 큰 제목의 크기와 자리 → 아래 글의 위계 → 색 면 → 인쇄면 · 재질 → 자리 → 읽기 쉬움 → 정확한 문구는 따옴표.

**레퍼런스는 그림체만** — 넣은 그림(10장까지) 전체가 그림체 하나가 된다. 특정 장을 부르거나 인물 · 제품을 옮기는 일은 안 된다 — 무엇을 그릴지는 글로 다 적고, 그대로 옮겨야 하면 다른 모델로.
같은 그림체끼리만 넣는다(섞으면 평균이 된다). 짧은 변 256px 이상.

**앱 칸** — 이 모델 작업에만 적는다. 품질 칸은 없다.

| 칸 | 값 | 쓰는 때 |
|---|---|---|
| `colors` | `["#0B3D91", "#F5C46B"]`(10개까지) | 쓸 색을 정할 때. 어느 색을 어디에 쓸지는 프롬프트에도. **비슷한 색으로만 나온다**(실제 시험 `#F5C542` → `#FFF705`) — 정확한 브랜드 색은 받은 뒤 맞춘다 |
| `background_color` | `"#FFFFFF"` | 배경색을 정할 때 |
| `style_match` | `flexible`(기본) · `precise` | 레퍼런스가 있을 때만. `precise` 는 그림체를 더 가깝게 |

비율에 21:9 · custom 이 없다. 프롬프트는 1만 자까지. 부정 프롬프트 칸은 앱에 없다.

`{"name": "cafe_logo", "model": "recraftv4_1_vector", "aspect": "1:1", "colors": ["#1F3A2E", "#F2E8D5"], "prompt": "Geometric logo mark of a coffee bean formed by two mirrored arcs …"}`

## 13. Ideogram 4.6 으로 쓸 때 — 글자 · 포스터

근거: `official:ideogram`(틀) · `official:ideogram-text`(글자) · `official:ideogram-json`(JSON). 앱 모델 `ideogram-4-6`.

**언제** — 영어 글자가 주인공인 포스터 · 간판 · 라벨 · 로고, 색을 정해 둔 그래픽, 같은 배치로 여러 장. **한글은 틀리거나 빠질 수 있다**(공식 — 영어가 가장 정확). 실제 시험에서 짧은 한글 제목은 오타 없이 나왔다 — 제목 한 줄이면 해 볼 만하고 받은 뒤 한 글자씩 본다. 한글이 많거나 핵심이면 GPT 계열로, 또는 글자 자리를 비워 뽑고 디자인 툴에서 얹는다.

**문장으로 쓸 때** — `[한 줄 요약]. [주제]. [동작 · 포즈]. [보조 대상]. [배경]. [빛]. [구도]. [마감]` 순서로 이어 쓴다.

**글자** — 따옴표로, **앞쪽에**, 자리와 함께. 짧을수록 정확하고 장면이 단순할수록 잘 읽힌다. 서체 이름 대신 굵기 · 모양 · 느낌(`bold condensed sans-serif`). 여러 덩어리는 위에서 아래로 차례대로.

**JSON 으로 쓸 때** — 포스터 · 라벨처럼 자리와 색이 중요하면. `prompt` 에 아래 꼴을 글자열로 넣는다.

| 칸 | 꼭? | 내용 |
|---|---|---|
| `high_level_description` | 꼭 | 그림 전체를 한두 문장으로 |
| `style_description` | 선택 | `aesthetics` · `lighting` · `medium` · `photo`(사진) 또는 `art_style`(그 밖) **중 하나만** · `color_palette`(16색까지) |
| `compositional_deconstruction` | 꼭 | `background`(글) + `elements`(목록) — 요소마다 `type`(`obj` · `text`) · `bbox` · `text`(넣을 글자) · `desc` · `color_palette`(5색까지) |

- `bbox` 는 **`[y_min, x_min, y_max, x_max]`**, 0~1000 — 세로가 먼저다. Seedream(10절)은 가로가 먼저라 그대로 옮기면 뒤집힌다. 글자마다 자리를 넉넉히, 겹치지 않게. 빼면 모델이 놓는다.
- 꼭 있어야 하는 칸이 빠지면 일반 글로 읽는다. 긴 JSON 은 끝 요소가 빠질 수 있어 **중요한 요소를 먼저**. 1만 자까지.
- 문구를 그대로 지키려면 `magic_prompt` 를 켜지 않는다 — 켜면 JSON 도 고쳐 쓴다.

**앱 칸**

| 칸 | 값 | 쓰는 때 |
|---|---|---|
| `quality` | `high`(비우면 이것) · `medium` · `low` | 시안은 `low` · `medium` 을 적는다. **레퍼런스가 있으면 `high` 값이 두 배 넘게 오른다** — 카드의 예상 값을 볼 것 |
| `magic_prompt` | `false`(기본) · `true` | 짧은 아이디어를 모델이 늘려 쓰게 할 때만 `true` |
| `resolution` | `1K` · `2K` · `4K` · `source` | 비우면 2K. `source` 는 첫 레퍼런스와 같은 크기 — 레퍼런스가 있을 때만, 비율은 비운다 |
| `openai_bg_transparent` | `true` | 투명 배경 — 시켰을 때만. 불투명해야 할 곳도 알파가 240~255 로 온다(실제 시험) — 합성하면 살짝 비칠 수 있으니 확인한다 |

**레퍼런스** 5장까지 — 첫 장이 고칠 그림, 나머지는 참고. 바꿀 것과 지킬 것을 나눠 적는다.

`{"name": "jazz_poster", "model": "ideogram-4-6", "aspect": "2:3", "quality": "medium", "prompt": "A vintage jazz poster. The headline \"BLUE HOUR\" in bold condensed sans-serif across the top …"}`

## 14. Muse Image 2 로 쓸 때 — 싸게 많이

근거: `official:muse-image`. 앱 모델 `muse-image-2.0`. 전용 칸도 품질 칸도 없다. 1K · 2K 값이 같으니 2K 로 둔다.

**언제** — 2K 안을 여러 장 싸게 볼 때, 실사 느낌의 장면, 영상 첫 프레임 후보.

- **인터넷을 찾아보지 않는다** — 날짜 · 사실 · 제품 이름은 먼저 확인해 프롬프트에 적는다. 생김새가 중요하면 그림으로 넣는다.
- **실사는 이어지는 문단으로** — 어떤 샷인지 → 장면 → 눈에 보이는 물리적 증거(구김 · 물기 · 먼지) → 주변 맥락 → 마감. 카메라 기종보다 **보이는 결과**를 쓴다.
  노출이 사실감을 만든다 — 어디가 하얗게 날아가고 어디가 어둠에 묻히는지를 볼 · 손 · 옷에 적는다. `make it realistic`, 그레인 · 흐림만 더하는 말은 효과가 없다.
- **필름 룩** — 35mm 를 살짝 어둡게 찍은 느낌, 밝은 가장자리의 붉은 번짐(halation)처럼 보이는 것으로.
- **레퍼런스** 10장까지 — `[Image 1]` 로 부른다. 그림체를 가져올 때는 **가져올 특징을 이름으로**(색 · 선 · 빛), 인물은 필요한 특징이 잘 보이는 컷으로.
  같은 그림을 여러 번 부르지 않는다 — 부른 횟수와 장수를 합쳐 10까지만 표기로 가고, 넘으면 글로 바뀐다.
- **막히는 것** — 유명인 · 정치인 · 큰 스튜디오의 캐릭터. 거절되면 고쳐 우회하지 말고 사용자에게 알린다.
- 비율과 레퍼런스를 둘 다 비우면 크기를 모델이 정한다 — 비율을 적는다.

`{"name": "market_morning", "model": "muse-image-2.0", "resolution": "2K", "aspect": "3:2", "count": 4, "prompt": "A candid street-level photograph …"}`
