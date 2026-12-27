# 이미지 프롬프트 쓰는 법 — 나노바나나 (스틸 · 플레이트 · 시트 · 편집)

나노바나나로 만드는 그림의 **사내 기본값**이다 — 사용자가 다른 형식·개인 스킬을 말하면 그쪽이 먼저(`house-rules.md` 6).
에셋(인물 · 소품 · 탈것 · 배경 시트)의 틀은 `assets.md`, 모순 점검은 `prompt-logic.md`, 모델 말투는 이 문서의 그 모델 절(10~16절).
이 문서는 그 사이 — 모델 고르기, 레퍼런스 부르기, 스틸 구도, 빛 · 색 · 사실감, 고치는 법 — 를 O-Side Media 의 이미지 실전 기록에서 골라
우리 앱에 맞게 옮긴 것이다(사용자 10/14 "이미지/비디오 퀄리티 올려 주는 규칙은 꼼꼼히 보고 잘 따와라").
근거는 대부분 다른 플랫폼(힉스필드)의 관찰이고 GPT 쪽은 2.0 세대 기록이다 — 2.6 에서는 같은 프롬프트로 A/B 해 보고 고른다(기본 2장).

**늘 지키는 것**
- **본문은 영어** — 그림 속 글자만 그 언어 그대로 따옴표 안에. 사용자가 한국어 프롬프트를 원할 때만 작업에 `"prompt_language": "ko"`. 비율 · 해상도 · 장수 · 품질은 설정으로 넘기고 본문에 쓰지 않는다.
- **자세하고 정성스럽게** — 짧게 줄이지 않는다. 장식 형용사가 아니라 위치 · 수치 · 재질 · 빛으로 늘린다. 여러 장도 한 장씩 그 장면 내용으로 — 코드 틀로 찍어내면 장면마다의 목표가 빠진다.
- **확정 에셋부터 찾는다** — 프로젝트 폴더 `01_assets` 의 OK(보류 · 탈락 말고) · 작업 페이지 기록을 먼저 본다. 옛 판 · 기억 · 추측으로 쓰지 않고, 없으면 에셋부터 만들지 묻는다.
- **여러 장이 이어지는 작업(콘티 · 화보)은 연출 기준을 한 줄 먼저** — 샷 크기의 비율 · 표정 · 렌즈 응시. 사용자가 정한 게 없으면 확인 카드에 제안해 정한다.
- 공식 문서와 부딪히면 이 문서가, 앱이 받는 값(해상도 · 레퍼런스 수 · 칸)은 앱 사양이 먼저다.

**읽을 곳 — 1~4절은 늘, 5~9절은 이번 일이 아래 '이럴 때만'에 맞을 때, 그다음은 쓸 모델의 절만.** **프리윌 도구가 있으면 이 표 대신 `freewill_models(model, guide="need")`** — 필요한 절만, 이미 준 절은 빼고 온다. 없을 때는 `freewill_guide` 로 받으면 '부분'(part) 번호로(글 맨 위에 부분마다 든 절이 적혀 있으면 그 번호가 표보다 먼저), 파일로 읽으면 절 제목을 찾아 그 절만. 받은 글 끝의 "끝까지 읽는다"보다 이 표가 먼저다.

| 쓸 모델 | 절 | 부분(part) |
|---|---|---|
| Seedream | 10절 | 1 · 2 |
| FLUX | 11절 | 2 |
| Recraft | 12절 | 2 |
| Ideogram | 13절 | 2 |
| Muse | 14절 | 2 |
| GPT Image | 15절 | 2 · 3 |
| Nano Banana | 16절 | 3 |

**이럴 때만** — 5절: 인물 · 소품 시트 · 공간 플레이트 · 콘티 · 영상에 쓸 첫/끝 프레임 · 간판이나 화면 속 글자 · 투명 요소 · 음식 · 흑백 · 손이 하는 일 · 사람이 많은 장면 / 6절: 있는 그림 고치기 · 다시 만들기 · 거절됐을 때 · 유명인이나 상표나 아이가 나올 때 / 8절: 아나모픽 룩 / 9절: GIF · SVG. 7절은 출처와 다르게 쓰는 곳을 적은 기록이다 — 읽지 않아도 된다.

찾아보기의 "(11 표)"는 11절의 '할 일' 표다 — FLUX 것이 아니라 어느 모델에나 쓰니 그 표만 더 본다(도구로는 `guide="11"`, 커넥터로는 부분 2).

## 1. 모델 고르기 — 이 PC 앱에 있는 것

**추천은 계열 SOTA** — 그 계열에서 지금 앱에 있는 가장 좋은 모델(사용자 11/5). 실제 이름은 `read-local-apps` 의 "계열 SOTA" 표를 보고, 앱이 꺼져 있으면 `app-rules.md`. 단 Nano Banana 는 별표가 아니라 아래 '일로 가른다'를 따른다. 사용자가 모델을 말하면 그것이 먼저.

| 할 일 | 먼저 | 이유 · 주의 |
|---|---|---|
| 실사 인물 시트 | Seedream 계열 SOTA | 피부 · 머리카락이 살아 있다(우리 결과). 시댄스 인물 레퍼런스는 시드림 원본 시트 그대로 |
| 얼굴 맞추기 · 작은 수정 | `gemini-nano-banana-3` | 넣은 그림을 가장 잘 붙들고 얼굴 일치가 가장 좋다는 보고(Nano Banana 2 기준) |
| 글자 · 라벨 · 버튼 · 화면 UI · 브랜드 옷 | GPT 계열 SOTA | 따옴표 안 글자를 정확히. 4K · max 는 장당 1–2분 |
| 공간 플레이트 | Nano Banana 계열 SOTA | 2장 뽑아 빛으로 고른다 — GPT 는 노랗게, 나노바나나는 너무 깨끗하고 대칭으로 기운다 |
| 상상 속 생물 | Seedream 계열 SOTA | 생물에 가장 강하다는 보고 |
| 빠른 룩 확인 | Nano Banana 계열의 "가장 가벼운 것" (1K) | 초고속 · 저가 |
| 실제 장소 · 건물 · 동식물을 맞게 | FLUX(`grounding`) — 선택지 | 웹에서 찾아보고 그린다(11절). 결과의 사실은 따로 확인 |
| 영어 글자 포스터 · 정해진 색 | Ideogram — 선택지 | JSON 으로 글자 자리와 색을 잡는다(13절). 한글이 핵심이면 GPT |
| SVG 로고 · 아이콘, 그림체 하나로 디자인 여러 장 | Recraft — 선택지 | 벡터는 결과가 늘 SVG(12절). 레퍼런스는 그림체만 |
| 2K 안을 싸게 많이 | Muse — 선택지 | 1K · 2K 값이 같다(14절). 유명인 · 큰 스튜디오 캐릭터는 막힌다 |

"선택지"는 앱 `v2026-12-2501` 부터 있는 새 회사 모델이다 — 기본 추천이 아니라 **사용자가 말했을 때나 그 장점이 필요할 때만**. 앱에서 실제로 만들어지는 것은 확인했지만(12/25) 우리 작업으로 품질을 견준 기록은 아직 없으니 첫 작업은 한 장으로 본다.

**Nano Banana 는 일로 가른다**(사용자 12/9) — 있는 그림 고치기 · 얼굴 맞춰 고치기 · 누끼 · 요소 나누기는 `gemini-nano-banana-3`, 새로 그리기 · 공간 플레이트 · 글자 · 얽힌 지시 · 인물 5명은 `gemini-3-pro-image`(이 문서의 "Nano Banana 계열 SOTA"). `app-rules.md` 표의 별표는 앱 목록의 맨 앞이라는 뜻이라 이 가르기보다 뒤다.

### 찾아보기 — 하려는 일 → 모델 · 넣을 것 · 첫 문장

계열 이름만 있으면 그 계열 SOTA, `NB 3` · `NB Pro` · `NB 2` 는 16절 표의 모델. 부르는 말은 모델에 맞게 바꾼다(2절). 괄호 숫자는 볼 절.
고치는 줄은 끝에 지킬 것을 이름으로 적고 `Keep everything else exactly the same.` 로 닫는다(6절).

| 하려는 일 | 모델 | 넣을 것 | 첫 문장 |
|---|---|---|---|
| 실사 장면 · 스타일 프레임 | Seedream · GPT | 없음 | `A wide photograph at eye level: [who] [does what] in [place].` (3 · 4) |
| 인물 시트 | Seedream | 없음, 또는 정면 사진 1 | `Three studio photographs of the same [woman] side by side …` (assets) |
| 표정 · 다친 · 다른 옷 시트 | Seedream | 승인한 시트 | `The same man from the first image, now [soaked by rain].` (assets) |
| 소품 · 제품 시트 | GPT | 실제 사진 있으면 넣는다 | `A straight-on product photograph of one [object] shown twice …` (assets) |
| 장소 플레이트 | NB Pro | 없음 | `A three-quarter wide interior view …` (assets) |
| 실제 장소 · 건물 · 동식물 | FLUX `grounding` | 없음 | `Wide architectural photograph of [real name], [season, hour].` (11) |
| 만화 · 일러스트 새 그림 | NB Pro | 없음, 또는 인물 시트 | `A flat-coloured comic illustration with bold even outlines: [who] [does what] on [place].` (16) |
| 배경이 투명한 새 그림(이모티콘 · 스티커) | GPT · Seedream, 투명 켬 | 없음 | `One ginger cat curled in a teacup, bold even outlines, isolated on a transparent background.` (15 · 10) |
| 움짤(GIF) | GPT 2.6 | 없음, 또는 원본 | `A small paper boat turns once and comes back to its starting pose; the camera stays still.` (9) |
| 상상 속 생물 | Seedream | 없음 | `Three views of one creature: full body, head mouth closed, head mouth open.` (5) |
| 합성용 불 · 연기 · 먼지 | GPT · Seedream, 투명 | 없음 | `A single plume of grey smoke, isolated on a fully transparent background.` (5) |
| 얼굴이 있는 사진 한 곳 고치기 | NB 3 | 원본 | `Change only [the scarf] to [plain navy wool].` (16) |
| 물건 · 글자 고치기 | GPT, `complexity` low | 원본 | `Edit the first reference image. Change only [the sign].` (15) |
| 지우기(사람 · 와이어 · 마이크) | 얼굴 있으면 NB 3, 없으면 GPT | 원본 | `Remove [the boom mic at the top edge] and show [the plain wall] behind it.` (11 표) |
| 배경 · 시간 · 날씨 바꾸기 | NB 3 · Seedream | 원본 | `Replace the background with [a harbour at dusk] and relight her to match.` (11 표) |
| 옷 입히기 | NB 3(얼굴을 지킬 때 — 기본) · GPT(옷의 글자 · 로고가 중요할 때) | 사람 1 + 옷 1 | `Dress the woman in the first image in the coat from the second.` (15 · 16) |
| 자세 · 시선 · 표정 | NB 3 | 원본(+ 자세 그림) | `Turn his head to the camera, eyes open, mouth closed.` (11 표) |
| 카메라 자리 바꾸기 | NB 3 · GPT | 원본 | `Show the same scene from [a low angle on her left].` (6) |
| 얼굴 바꾸기(동의받은 배우만) | NB 3 | 장면 1 + 정면 얼굴 1 | `Give the man in the first image the face of the man in the second.` (6) |
| 누끼 | NB 3 · GPT, 투명 켬 | 원본 | `Cut out [the bottle], clean edges, on a transparent background.` (15 · 16) |
| 다른 비율 · 바깥 넓히기 | GPT · FLUX | 원본, 새 비율을 적는다 | `Extend the scene to the left and right; the original stays centred.` (6) |
| 아주 긴 띠 그림(배너) | 3:1 까지 GPT · 4:1 · 8:1 은 `gemini-3.1-flash-image` · 그 사이는 Seedream `custom`(6:1 이면 `custom_w` 6144 · `custom_h` 1024) | 없음 | `One very wide strip: the left fifth holds [the bottle], the rest is quiet [sand-coloured wall].` |
| 현수막 · 큰 인쇄물 | 인쇄소가 받는 픽셀 수부터 묻는다. 4K 로 되면 GPT · Seedream, 모자라면 NB 3 8K 로 할지 묻는다(비싸고 몇 분) | 없음 | 일에 맞는 줄의 첫 문장. 글자는 편집 툴에서 얹는다 |
| 상품 사진 여러 장을 같은 배경으로 | NB 3, 투명 켬 → ffmpeg 로 흰 바탕 | 사진 한 장 = 작업 하나 | `Cut out the product, clean edges, on a transparent background.` 모든 작업에 같은 글. 먼저 3장만 보고 나머지를 보낸다 |
| 사진에 그려 준 표시대로 고치기 | 얼굴 있으면 NB 3, 없으면 GPT | 깨끗한 원본 1 + 표시한 사본 2 | `Remove the cable circled in the second image from the first image; the red circle is only a note.` 원본이 없으면 먼저 달라고 한다. 끝내 없으면 `Remove the circled cable and the red circle itself.` |
| 흐린 · 오래된 사진 되살리기 | NB 3 | 스캔 원본 | `Restore this photograph: remove scratches and dust, nothing redrawn.` (6) |
| 화질만 키우기 | **안 된다** — 앱에 업스케일 없음 | — | 편집 툴 · ffmpeg 로 확대. 다시 그리면 얼굴이 바뀐다 (6) |
| 여러 장 색감 맞추기 | NB 3 | 고칠 것 1 + 기준 1 | `Match the colour and contrast of the first image to the second.` (6) |
| 그림체 바꾸기 | NB 3 · Seedream | 원본(+ 그림체 1) | `Redraw the first image as [flat gouache]; same poses and layout.` (11 표) |
| 스케치 · 3D 블록아웃 → 실사 | GPT · Seedream | 스케치 · 렌더 | `Turn this grey 3D render into a real photograph; same camera.` (6 · 10) |
| 비슷한 것 중 하나 집기 | Seedream 좌표 · NB 3 표시 | 원본(+ 표시한 사본) | `Replace the object at Image 1 <point>640 310</point> with …` (10) |
| 마스크로 칠한 곳만 | **안 된다** — 칸 없음 | — | 위 좌표 · 표시로 고친 뒤 원본 위에 합성 (2) |
| 인물 + 옷 + 장소 합치기 | NB Pro · Seedream | 바탕 1 + 역할마다 1 | `Place the man from the first image in the café from the second.` (2) |
| 로고 · 라벨 얹기 | GPT | 물건 1 + 로고 1 | `Print the logo from the second image on the bag, following its folds.` (15) |
| 자세만 · 배치만 · 그림체만 | FLUX · NB Pro | 바탕 1 + 참고 1 | `Use only the pose of the second image.` (11) |
| 콘티 한 장(격자) | NB Pro · NB 2 | 인물 시트 | `A storyboard page, 3 by 3 equal panels, pencil sketch.` (5) |
| 콘티 컷마다 한 장 | NB 2 → 최종 Seedream | 컷마다 같은 시트 | `Single storyboard frame, medium shot: [one visible event].` (5) |
| 격자에서 한 칸 키우기 | NB 3 | 잘라 낸 그 칸 + 시트 | `Redraw this small frame as one full photograph; same framing.` (5) |
| 영상 첫 프레임 | Seedream · NB Pro | 시트 + 플레이트 | `One single photograph, the instant before [she stands up].` (5) |
| 영상 끝 프레임 | NB 3 | **승인한 첫 프레임** | `The same shot four seconds later: [the door is now open].` (5) |
| 한글 포스터 · 간판 · 타이틀 | GPT | 없음 | `A shop sign that reads "[문구]" exactly once.` (15) |
| 영어 포스터 · 정해진 색 | Ideogram | 없음 | JSON 으로 자리 · 색 (13) |
| 로고 · 아이콘 SVG | Recraft 벡터 | 없음 | `Flat vector icon of [a kettle], two colours, even strokes.` (12) |
| 폰 화면 · 신문 · 영수증 소품 | GPT | 없음 | `A straight-on phone screenshot of a chat; bubbles in order: …` (5) |
| 크로마 화면에 내용 넣기 | GPT | 장면 1 + 화면 1 | `Put the second image on the phone screen in the first.` (5) |
| QR · 바코드 · 정확한 차트 · 지도 | **안 된다** — 틀린다 | — | 도구로 만들어 편집 툴에서 얹는다 |
| 360 · HDRI · 이음매 없는 무늬 · 레이어 PSD | **안 된다** | — | 방향마다 플레이트 / 요소마다 누끼 (assets · 16) |
| 같은 시드 · 부정 프롬프트 | **안 된다** — 칸 없음 | 승인본 1 | 승인본을 넣어 고친다 · 바라는 상태를 쓴다 (2) |
| 유명인 · 남의 캐릭터 · 워터마크 지우기 | **안 한다** | — | 특징으로 새 인물을 만든다 · 원본을 구한다 (6) |

### 모델마다 한 줄 더

- **다시 쓰기 전에 모델부터 바꿔 본다.** GPT 시트가 납작하게(2D 처럼) 나오면 같은 프롬프트를 Nano Banana 계열 SOTA 로 먼저 돌린다. 옷 질감은 모델 2–3개를 같이 비교한다.
- **GPT Image 2.6** — 품질은 일에 맞게: `low` 는 초안, 최종은 high · xhigh · max 를 비교한다(앱 기본 auto = max). 단 low · medium 은 2.5 보다 토큰이 3~4배다(high 이상은 같다) —
  아주 싼 초안을 많이 뽑을 때만 2.5 low. Flare 는 빠른 반복, Sunburst 는 세밀한 작업 · 정밀 편집. `complexity` 는 이 절 끝.
  투명 배경을 고르면 받은 파일에 알파가 실제로 있는지 본다. 품질 · 해상도 · 비율 · complexity 는 설정으로 — 본문에 쓰지 않는다. **투명 배경은 설정과 본문 둘 다**. 쓰는 법 전체는 15절.
- **Seedream 5.5** — 같은 그림을 여러 번 이어 고쳐도 인물 · 구도 · 안 고친 곳이 잘 남는다(BytePlus 문서). 바꿀 것과 지킬 것을 매번 분명히 적고, 승인한 결과를 다음 입력으로.
  투명 배경(스티커 · 아이콘 · 제품 컷)은 GPT 처럼 설정을 켜되 공식대로 프롬프트에도 떨어진 대상과 투명 배경을 적는다. 받은 파일에 알파가 있는지 본다.
  **5.5 로 쓸 때는 10절**(바이트댄스 공식 프롬프팅 가이드 요약 — 프롬프트 틀 · 레퍼런스 역할 · 표시한 곳 편집 · bbox 좌표 · 글자 · 투명 네 종류 · 업종별). API 쪽은 `official:seedream-5-5`.
  4.5 · 5.0 Pro · 5.0 Flash 는 10절 끝 "전 세대 공통 — 할 일별".
- **Nano Banana Pro** — 생각 단계가 늘 켜져 있다. 여러 요소가 얽힌 장면 · 글자 · 목업 · 일관된 인물 5명까지 강하다. 작은 글자와 잔 세부,
  도표 속 숫자, 복잡한 합성 편집의 흠, 긴 대화로 이어 고칠 때 인물이 흘러가는 것은 약하다(구글 문서). 모델마다 쓰는 때와 쓰는 법 전체는 16절.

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
| Nano Banana (Gemini) | 순서와 내용으로 — `the first image (her portrait)`, `image 2` (구글 공식 가이드의 말투 — 16절). `[Image N]` 은 쓰지 않는다 — 쓴 자리마다 그림이 끼어 들어가, 되풀이하면 같은 그림이 여러 번 간다 |
| Seedream | `Image 1`, `Image 2` — 넣은 순서 그대로, 그림마다 역할을 적는다(10절) |
| GPT Image | 말로만 — `the first reference image, the woman's portrait` (`[Image N]` 태그가 안 먹는다 — 15절) |
| FLUX | `image 1`, `image 2` — 바탕이 되는 그림을 첫 번째로, 장마다 역할(11절) |
| Recraft | 부르지 않는다 — 넣은 그림 전체가 그림체 하나가 된다(12절) |
| Ideogram | `image 1` 이 고칠 그림, 나머지는 참고(13절) |
| Muse | `[Image 1]` — 앱이 Meta 표기 `@Image1` 로 바꿔 보낸다(14절) |

- **넣을 때마다 따져 본다 — 생각 없이 넣지 않는다**(사용자 10/20 "레퍼런스 넣을 때 고민하라는 것 — 생각 없이 넣지 말고", "방해되는 건 넣으면 안 됨").
  개수를 줄이라는 게 아니라 한 장마다 ① 가져올 것(얼굴 · 옷 · 공간 · 소품 · 구도) ② 같이 끌려올 것(다른 인물 · 글자 · 구도 · 그림체 · 조명 · 생성물의 뭉개짐)과
  막는 법 ③ 글로 되는지를 따진다. 필요한데 빠진 것은 넣는다. 첫 생성은 깨끗한 원본 한 장에서(생성물을 되먹이면 쌓일수록 더러워진다 — 고칠 때 승인한 결과 **한 장**을 입력으로 쓰는 것은 괜찮다, 10 · 15 · 16절), 재질 · 빛 · 배경은 글로.
  시드림은 그림체 참고 그림도 얼굴 검열에 걸린다.
  jobs.json refs 는 `{"path", "why"}` — why 에 가져올 것과 끌려올 것의 대처를 한 줄로(없으면 보내기 스크립트가 멈춤). 보내기 전에 작업 페이지
  '보낼 것'에 그림과 why 가 같이 뜬다(`work-folder.md` 4절).
- **실제 사람 사진을 넣으면** 본인이 이 작업에 쓰도록 동의한 사진인지 확인 카드에서 한 번 확인한다(아이는 보호자 동의까지). 유명인은 안 된다(6절).
- **그림마다 역할 하나, 범위까지** — `Use the first image for her face and hair only, the second for the jacket only, the third for the room's layout and light.`
  로고는 따로 한 장(`the third image is the strict logo identity and placement reference`).
- **고정된 대상은 장면 프롬프트에서 다시 묘사하지 않는다** — 다시 쓰면 매번 새로 해석한다("모든 컷이 제품을 다시 그리는" 가장 흔한 원인). 이름과 역할만.
  새 형용사로 고쳐 쓰지 말라는 뜻이다 — 같은 옷 · 같은 얼굴이라고 짧게 잠그는 목록은 매번 같은 말로 되풀이한다(15 · 16절).
- **제품 · 소품을 사진에서 옮길 때** — `the EXACT SAME [object] shown in the first image — a studio photograph of that real object, not a redesign or a reinterpretation`.
  상표는 사진 속 실제 부품 그대로, 사진에 안 보이는 면은 `plain and simple, nothing added`, 실제 비대칭과 마모를 남긴다.
  사진이 여러 장이면 먼저 그 제품에 맞게 틀을 고쳐 쓴 뒤(무엇이 어느 사진에 보이는지) 보낸다.
- **도시 · 거리 그림을 레퍼런스로 넣으면 실내 인물이 밖으로 나간다**(Nano Banana Pro) — 장소는 글로 쓴다. 한 프롬프트에 그림을 아주 많이 넣으면
  (폴라로이드 12장 벽) 흔들린다 — 요소를 따로 만들어 합친다.

### 넣는 파일 — 형식부터 본다

앱은 넣은 파일을 열어 PNG 로 다시 저장해 보낸다. 그대로 되는 것은 **PNG · JPG · WEBP · BMP · 8비트 TIFF**(AVIF 는 앱 판에 따라). 앱 창에 끌어 넣을 때는 PNG · JPG · WEBP · BMP 만 받는다.
보내기 스크립트가 못 읽는 파일 · 누운 사진 · 16비트 흑백은 멈추고, CMYK · 움직이는 그림 · 너무 큰 사진은 알려 준다. ffmpeg 가 PATH 에 없으면 프리윌 도구가 받아 둔 `~/.freewill-studio/runtime/ffmpeg` 것을 쓴다.

| 이런 파일 | 그대로 넣으면 | 이렇게 |
|---|---|---|
| 휴대폰 세로 사진(JPG) | 방향 정보를 안 읽어 **누운 채로** 나간다 | `ffmpeg -i in.jpg -frames:v 1 -pix_fmt rgb24 out.png` — 바로 선다 |
| 영상의 한 장면 | 영상은 못 넣는다 | 3.2초 자리: `ffmpeg -ss 3.2 -i in.mp4 -frames:v 1 out.png` |
| HEIC(아이폰) | 못 읽는다 | 휴대폰이나 사진 앱에서 JPG 로 내보내 달라고 한다. 맥은 `sips -s format jpeg in.heic --out out.jpg` |
| PDF · AI · SVG | 못 읽는다 | 쓸 쪽이나 판을 PNG(긴 변 2000px 넘게)로 내보낸다 |
| RAW · EXR | 색과 톤이 정해지지 않은 파일이다 | 현상 · 톤을 정해 PNG 로 받는다 |
| 깊이맵 · 16비트 흑백 | 새하얗거나 새까맣게 나간다 | `ffmpeg -i in.tif -frames:v 1 -pix_fmt rgb24 out.png` |
| CMYK 인쇄 원고 | 색이 달라진다 | 편집 툴에서 sRGB PNG 로 내보낸다(ffmpeg 는 색을 못 맞춘다) |
| PSD | 합쳐진 한 장만 | 층이 필요하면 층마다 PNG |
| 투명 PNG | 투명한 채로 나간다 | 그대로 |
| GIF · 여러 쪽 TIFF | 첫 장만 | 쓸 장을 PNG 로 뽑는다 |
| 3천만 화소 넘는 사진 | GPT · Nano Banana 로는 줄이지 않고 나가 막힐 수 있다 | 긴 변 4000px 안팎으로 줄인다(`-vf "scale=4000:-2"`). 다른 모델은 회사 한도를 넘으면 앱이 말없이 줄이거나 JPEG 로 바꾼다 — 작은 글자가 중요하면 그 부분만 잘라 한 장 더 |
| 짧은 변 256px 아래 | FLUX · Recraft 가 안 받는다 | 더 큰 원본을 찾는다 |
| 웹 주소 | 경로가 아니라 못 넣는다 | 써도 되는 그림인지 묻고 파일로 받는다 |

- **바꾼 파일은 작업 폴더에 새 이름으로 둔다** — 원본은 덮어쓰지 않는다. 바꾼 뒤 열어서 위아래와 색을 눈으로 본다.
- 받는 파일은 늘 PNG 다(GPT 2.6 은 GIF · SVG, Recraft 벡터는 SVG). JPG · TIFF · PSD 가 필요하면 받은 뒤 바꾼다(`send-nanobanana.md` 5번 — PNG 안에 프롬프트가 남아 있으니 밖으로 줄 때는 꼭).
- 같은 그림 두 장은 앱이 거절한다.
- 인쇄 크기는 **긴 변 픽셀 ÷ 118 = 300dpi 로 찍을 수 있는 cm**(3840px 이면 약 32cm). 더 크면 벡터(12절)나 NB 3 8K(말했을 때만).

### 앱에 없는 것 — 대신 하는 법

회사 문서에 있어도 앱에 칸이 없으면 jobs.json 에 적지 않는다 — 보내기 스크립트가 멈춘다(`seed` · `mask` · `negative_prompt` · `upscale` …). `aspect_ratio` · `image_size` · `background` · `n` 같은 회사 이름도 앱 이름(`aspect` · `resolution` · `openai_bg_transparent` · `count`)으로 적는다.

| 부탁 | 대신 하는 법 |
|---|---|
| 화질만 키우기(업스케일) | 6절 '자주 하는 고치기' — 다시 그리면 얼굴 · 글자가 조금씩 바뀐다 |
| 칠한 곳만 고치기(마스크) | 사본에 표시를 그려 넣거나(6절) 상자 좌표(10 · 11절). 나머지가 한 화소도 바뀌면 안 되면 받은 뒤 그 부분만 원본에 합성 |
| 시드 고정 · 같은 그림 다시 | 마음에 든 결과를 첫 레퍼런스로 넣어 하나만 고친다 |
| 네거티브 프롬프트 | 없을 때 보일 것을 쓴다(`an empty street`) |
| 레이어 나누기 | 물건을 지운 배경 한 장 + 물건마다 누끼 한 장(16절) |
| jpg · webp 로 받기 | PNG 로 받아 바꾼다(`send-nanobanana.md` 5번) |
| 대화로 이어 고치기 | 앱은 앞 그림을 기억하지 않는다. 승인한 한 장을 다시 넣는다 |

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
  얼굴에 `photorealistic` 을 쓰면 GPT 에서 플라스틱처럼 나온다는 보고와 그 반대 보고가 같이 있다 — 필름 말(`a 35 mm photograph, natural grain`)과 A/B. OpenAI 공식은 실사면 실사라고 분명히 적으라고 한다 — 적고, 플라스틱 같으면 필름 말로 바꿔 본다(15절).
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

### 화면 · 소품 · 합성 요소 — 자주 찾는 것

- **한글 간판 · 타이틀** — GPT. 넣을 글만 따옴표로, 나머지 간판은 비운다: `A narrow night street. One lit sign reads "달빛 세탁소" exactly once; every other sign is a plain blank panel.`
- **투명 타이틀 · 자막** — GPT + 투명 설정: `Only the words "첫눈", thick brush lettering in warm white, centred on a fully transparent background, clean edges.` 긴 자막은 편집 툴에서 얹는다.
- **메신저 대화 화면** — GPT. 정면 화면 한 장으로, 말풍선을 위에서 아래로 누가 · 무슨 말인지 하나씩: `A straight-on phone screenshot of a chat. 1, left, grey: "어디야?" 2, right, yellow: "거의 다 왔어"` 실제 앱 이름 · 로고는 넣지 않는다. 대사가 바뀔 수 있으면 화면은 크로마로 두고 나중에 합성한다.
- **화면에 내용 넣기** — 장면을 첫째, 화면 그림을 둘째로: `Put the second image on the phone screen in the first image, following its angle; keep the reflections and the fingers in front.`
- **신문 · 편지 · 영수증** — GPT, 정면 스캔처럼: `A flat scan of a folded local newspaper. Headline "[문구]"; the body text is too small to read.` 읽혀야 하는 글만 따옴표로. 회사 · 사람 이름은 가상으로.
- **합성용 불 · 연기 · 먼지** — 요소 하나만, 화면 안에 다 들어오게, 투명 설정: `A single plume of grey smoke rising from the bottom centre, complete edges, semi-transparent, on a fully transparent background.` 불꽃처럼 스스로 빛나는 것은 검은 바탕으로 뽑아 편집 툴에서 스크린으로 얹는 쪽이 낫다. **움직여야 하면 스틸이 아니라 영상으로.**
- **크로마 배경 인물** — `[인물] full length before one flat, evenly lit chroma-green wall, no green spill on the skin, soft shadow only under the feet.` 옷 · 소품에 초록이 있으면 파랑으로.
- **음식** — 눈에 보이는 신선함으로: `steam curling off the broth, a glossy yolk just broken, sesame on the rim`, 옆이나 뒤에서 오는 빛 하나, 45° 또는 정면 낮게.
- **흑백** — 첫머리에 못 박고 명암으로 쓴다: `A black-and-white 35 mm photograph, deep blacks, bright window light on one cheek, visible grain.` 색 이름은 쓰지 않는다 — 색이 돌아온다.
- **재질 한 장** — `A flat, evenly lit photograph of rough lime plaster, shot square-on, no objects.` 이음매 없이 이어지는 무늬는 안 된다 — 편집 툴에서 잇는다.
- **점토 · 인형 · 3D** — 만든 흔적으로 쓴다: `a hand-made clay puppet, fingerprints in the clay, felt coat, tabletop set, shallow focus`.
- **손** — 손마다 하는 일을 따로: `her left hand holds the cup by the rim, her right hand presses the lid down with the thumb`.
- **닿는 두 사람** — 누구의 어느 팔이 어디에, 얼굴이 어느 쪽인지: `Mina's right arm goes around his shoulders; both faces turn to the camera.` 어려우면 자세 그림을 한 장 더.
- **무드보드 · 콜라주 한 장을 분위기로** — `Use the board only for its palette, light and texture; none of its photographs or layout appear.` 그래도 칸이 나오면 한 장만 잘라 넣는다.
- **사람이 많거나 레퍼런스가 상한을 넘을 때** — 두세 명씩 같은 배경 · 같은 빛으로 만들어 합친다. 뒤쪽 사람은 군중 시트 한 장으로.
- **그림을 SVG 로 바꾸기는 안 된다** — Recraft 벡터에 그 그림을 넣으면 그림체만 따라간다. 모양은 글로 다시 적거나 편집 툴의 이미지 추적을 쓴다.

### 콘티 — 격자 한 장 · 컷마다 한 장

**먼저 고른다** — 흐름만 볼 거면 격자 한 장, 컷을 하나씩 고르거나 영상에 이을 거면 컷마다 한 장.

- **격자 한 장** — `gemini-3-pro-image` 나 `gemini-3.1-flash-image`, 9칸까지. 칸 수 → 그림체 → 칸마다 샷 크기 + 보이는 일 하나 → 같은 인물:
  `A storyboard page, 3 by 3 equal panels with thin white gaps, loose graphite sketch. Panel 1: wide, an empty bus stop in the rain. Panel 2: medium, she shakes out a red umbrella. … The same woman in every panel, short hair, long grey coat. No text.`
- **컷마다 한 장** — 컷 하나가 작업 하나. 모든 작업에 **같은 시트를 같은 순서로** 넣고, 인물 · 장소 · 그림체 문장을 글자까지 같게 둔 채 컷 문장만 바꾼다. `count` 는 같은 컷의 다른 안이다.
  - 모델 — 안 보기 `gemini-3.1-flash-image`, 최종 Seedream 계열 SOTA. **Lite 는 인물 시트를 넣는 콘티에 쓰지 않는다**(16절).
  - 순서 — 기준 컷 하나를 먼저 승인받고 나머지를 보낸다(계획 카드로 한 번에 승인받았으면 그 계획대로). 앞 컷 결과를 뒤 컷에 이어 넣지 않는다 — 매번 시트에서.
- **그림체** — 연필 `loose graphite sketch, construction lines left in` · 마커 `black ink outline, two grey marker tones` · 색 콘티 `flat colour keys, simple shapes` · 실사 `film still`. 한 작업에서 하나만.
- **감독 손그림** — 정리만: `Redraw this rough storyboard cleanly in ink; same framing, positions and arrows of movement left out.` 실사로: `Turn the sketch in the first image into a film still, same framing; the woman is the one in the second image.`
- **카메라 배치도** — `A top-down floor diagram of a kitchen, thin black lines on white: table in the centre, door at the bottom. Camera A at the lower left, pointing at the table. Labels: "A", "B", "Mina".` 치수가 맞아야 하면 3D 블록아웃 도구로.
- **한 칸 키우기** — 칸을 잘라(`ffmpeg -i page.png -vf "crop=iw/3:ih/3:0:0" p1.png` — 끝 두 숫자가 왼쪽 · 위 자리) 첫째로, 인물 시트를 둘째로: `Redraw this small frame as one full-size photograph; same framing and pose.` 비율은 영상 비율로 적는다.
- **화살표 · 컷 번호 · 대사는 그림에 넣지 않는다** — 고칠 때마다 다시 그려진다. 문서나 편집 툴에서 얹는다.

### 영상으로 이어질 그림 — 첫 프레임 · 끝 프레임 · 뽑은 프레임

- **끝 프레임은 승인한 첫 프레임에서 만든다** — 따로 만들면 얼굴 · 방 · 렌즈가 어긋난다. 첫 프레임을 첫째로 넣고 바뀐 것만:
  `The same shot four seconds later: the door is open and she stands in the doorway. Camera, lens, room, light and clothes are unchanged.` 비율 · 해상도 칸은 첫 프레임과 같게.
  그 시간 안에 닿을 수 있는 변화만 — 장소가 바뀌면 끝 프레임이 아니라 다음 컷이다.
- **중간 키프레임** — 첫 · 끝 두 장을 넣고 `The moment halfway between the first and the second image: her hand is on the handle, the door a third open.` 받는 영상 모델은 `seedance-prompting.md` 에서 본다.
- **영상에서 프레임 뽑기** — 캡처하지 말고 원본에서: 3.5초 자리 `ffmpeg -ss 3.5 -i clip.mp4 -frames:v 1 f.png` · 마지막 `ffmpeg -sseof -0.2 -i clip.mp4 -update 1 last.png`.
- **뽑은 프레임 고치기** — `Change only the cup to a glass. Same framing, grain, focus and motion blur.` 너무 깨끗해지면 앞뒤 프레임과 튄다. 받은 뒤 원래 픽셀 크기로 맞춘다.
- **다음 컷으로 잇기** — 흠이 없으면 뽑은 프레임을 고치지 않고 그대로 첫 프레임으로 쓴다.

## 6. 고칠 때

- **다시 만들지 말고 고친다** — 로고 하나 · 색 하나는 한 줄 편집. 마음에 든 그림의 일부만 바꾸는 부탁("이거 좋은데 비만 더")이면 그 그림을 넣어 고치고, 구도 · 장면까지 새로 뽑아도 될 때만 프롬프트를 고쳐 다시 뽑는다 — 애매하면 카드에 어느 쪽인지 적는다. 다시 뽑으면 맞았던 것까지 다시 굴린다. 편집 구조는 `assets.md` "고칠 때"
  (CHANGE / PRESERVE EXACTLY).
- 편집은 `Keep everything else exactly the same.` 로 끝낸다 — 없으면 GPT 가 주변까지 다시 그린다. GPT 2.6 은 `complexity` 도 `low` 부터(1절) — 기본 high 는 주변까지 바꿀 수 있다.
- **GPT 편집은 할 때마다 피부가 뭉개진다** — 인물 원본을 여러 번 고칠 거면 Nano Banana 로 고치거나, 바뀐 부분만 원본 위에 합성한다.
- **옷은 돌려 가며 고른다** — `Take the shirt from the second image, make it pink, keep the jeans from the first. Keep the face, skin and background unchanged.`
- 버튼처럼 정확한 자리가 필요하면 그림 사본에 빨간 화살표를 그려 넣고 프롬프트가 그 화살표를 읽게 한다
  (`the red arrow points to the channel-up key directly above the "CH" label`). 화살표 없는 원본은 따로 둔다.
- 결과 하나가 이상하면 — 같은 결함이 두 장 다면 프롬프트를, 한 장만이면 다시 뽑기를. **내가 쓴 문장부터 의심한다**: 뜻이 센 동사, 모든 장에 붙인 공통 문구, 빼 달라고 한 것의 이름(부정문도 그것을 부른다 — 말 자체를 지운다). 무엇을 바꿨는지 한 줄로 알린다.
- **의도를 과하게 해석하지 않는다** — "조금 어둡게"를 밤으로 바꾸지 않는다. 한 단계씩 옮기고 얼마나 바꿨는지 카드에 적는다. 두 바람이 부딪히면("웅장하게" ↔ "자연스럽게") 어느 쪽에 더 무게를 둘지 묻거나 중간값으로 한 판 내서 비교하게 한다.
- **작업마다 매번 따로 볼 것**(고증 체크리스트 — 예: 번호 · 의상 · 화면 방향 · 인원 수 · 로고)을 정해 두고 판마다 같은 순서로 본다.

### 자주 하는 고치기 — 어느 모델이든

이 글의 `NB 3` 은 `gemini-nano-banana-3`. 고칠 원본이 첫 레퍼런스, 비율은 `auto`(넓히기만 새 비율).

| 할 일 | 첫 문장 | 꼭 적을 것 · 볼 것 |
|---|---|---|
| **바깥 넓히기** | `Extend the scene to the left and right into a wide frame; the original picture stays centred at its present scale.` | **비율 칸에 새 비율**을 적는다. 양옆에 무엇이 이어지는지(`the same brick wall, one closed shutter`). 가운데도 다시 그려지니, 원본이 그대로여야 하면 받은 그림 위에 원본을 얹는다 |
| **카메라 자리 바꾸기** | `Show the same scene from a low angle on her left, camera at knee height.` | 새 자리에서 **새로 보이는 면**을 적는다. 그 면이 든 시트를 같이 넣는다 — 없으면 지어낸다. 한 작업에 각도 하나 |
| **빛만 다시** | `Relight the scene: one low warm sun from camera-right, long shadows to the left.` | 광원 하나 · 방향 · 그림자 방향. 얼굴 · 옷 · 배치는 이름으로 지킨다 |
| **표정** | `Change only his expression: brows drawn together, eyes wide, lips pressed shut.` | 감정 이름 대신 눈썹 · 눈 · 입. 이가 보이면 이가 보인다고 적는다. 고개 각도는 그대로 |
| **머리 · 수염 · 나이** | `Age the same man by twenty years: grey temples, deeper lines beside the mouth, thinner hair.` | 눈 사이 · 코 · 턱 모양과 점 자리는 그대로라고 적는다. 고른 것으로 시트를 새로 만든다 |
| **얼굴 바꾸기** | `Give the man in the first image the face of the man in the second image, matching the head angle and light.` | **본인이 동의한 배우만.** 얼굴 사진은 정면 · 고른 빛. 머리 모양을 어느 쪽으로 할지 적는다 |
| **피부 손보기** | `Soften only the two red marks on her left cheek; keep pores, moles and fine lines.` | 부위를 짚는다. `beautify`, `smooth skin` 은 얼굴을 바꾼다 |
| **흐린 사진** | `Bring her face into focus with natural skin texture; same features, expression and framing.` | 없던 세부는 **지어낸 것**이다. 같은 사람의 또렷한 사진을 둘째로 넣으면 낫다. 증거 · 기록용으로는 쓰지 않는다 |
| **오래된 사진 복원** | `Restore this photograph: remove scratches, dust and the fold line. Faces, clothes and background stay as they are.` | 상처부터, 색은 다음 작업에서. 얼굴은 확대해 원본과 나란히 본다 |
| **흑백에 색** | `Colourise this black-and-white photograph: navy uniform, brass buttons, pale winter light.` | 아는 색은 다 적는다(제복 · 간판). 나머지는 짐작이라고 알린다 |
| **색감 맞추기** | `Match the colour balance, contrast and black level of the first image to the second image. Nothing else changes.` | 기준 그림은 한 장. 컷마다 같은 기준. 수치로 맞춰야 하면 편집 툴의 LUT |
| **회색 3D · 블록아웃 → 실사** | `Turn this grey 3D render into a real photograph. Keep the camera, layout and proportions exactly.` | 덩어리마다 무엇인지(`the tall box on the left is a steel locker`), 재질 · 빛. 인물이 있으면 시트를 둘째로 |

- **화질만 키우기는 안 된다** — 앱에 업스케일이 없고, 4K 로 다시 뽑으면 얼굴 · 글자가 바뀐 새 그림이다. 먼저 이렇게 묻는다: 크기만 필요하면 편집 툴이나
  `ffmpeg -i in.png -vf "scale=3840:-2:flags=lanczos" out.png`(세부가 늘지는 않는다), 다시 그려도 되면 원본을 넣고 4K 로(값이 든다).
- **자르기 · 돌리기 · 밝기는 만들지 않는다** — 돈을 쓰지 말고 편집 툴이나 ffmpeg 로(`-vf "crop=가로:세로:x:y"`).
- **원본을 가운데에 다시 얹기** — `ffmpeg -i wide.png -i orig.png -filter_complex "[1]scale=-2:1080[c];[0][c]overlay=(W-w)/2:(H-h)/2" out.png`(1080 은 새 그림의 세로). 이음매는 편집 툴에서 부드럽게.
- **투명 그림을 흰 바탕에 앉히기** — `ffmpeg -i cut.png -filter_complex "[0]format=rgba,split[a][b];[a]drawbox=c=white:t=fill:replace=1,format=rgb24[bg];[bg][b]overlay=format=rgb,format=rgb24" -frames:v 1 out.png`. 다른 색이면 `white` 를 `0xF2EEE6` 처럼 바꾼다.

### 거절됐을 때 · 만들지 않는 것

**거절됐을 때** — 같은 글로 되풀이하지 않는다. 앱이 준 까닭을 사용자에게 그대로 알리고, 무엇이 걸렸는지 하나씩 본다.
1. **넣은 그림인지 글인지 가른다** — 눈으로 먼저 본다: 실제 사람 사진 · 상표 · 피 · 노출. `--dry-run` 은 값만 보고 검수는 안 하니 통과해도 막힐 수 있다.
2. **뜻은 두고 묘사만 구체적으로** — 다치는 순간 대신 뒤의 모습(`a torn sleeve, dust in the air, she leans on the wall`). 우회하려고 낱말을 바꿔 치지 않는다.
3. 그래도 막히면 멈추고 묻는다 — 장면을 바꿀지, 다른 모델로 해 볼지(모델마다 기준이 다르다).

| 모델 | 거절되면 |
|---|---|
| Nano Banana | 그림 없이 답이 오면 앱이 몇 번 스스로 다시 해 본다 — **그때마다 값이 나갈 수 있다**. 그래도 안 되면 다시 보내지 말고 글을 고친다 |
| Ideogram | 만들기 전에 막히면 값이 안 나가고, 다 만든 뒤 막히면 나간다 |
| Muse | 유명인 · 큰 스튜디오 캐릭터(14절). 값은 안 나간다 |
| FLUX | 값이 나갔는지 문서에 없다 — 앱 사용량을 본다 |

**만들지 않는 것 → 대신**
- 유명인 얼굴 · 닮은꼴 → 나이 · 생김새 · 옷을 특징으로 풀어 새 사람을 만든다.
- 남의 캐릭터 · 상표 → 새 디자인, 엠블럼 자리는 빈 면. 의뢰인 상표는 받은 파일을 넣는다.
- 남의 워터마크 지우기 → 원본을 사거나 받는다.
- 실제와 같은 신분증 · 여권 · 지폐 · 공문서 → 가상 기관 이름의 소품(`a staff pass for the fictional Harin Institute`).
- **출연 배우 · 의뢰인 얼굴은 된다** — 본인이 이 작업에 쓰도록 동의한 사진인지 확인 카드에서 한 번 확인하고, 정면 사진을 넣는다. 아이 사진은 보호자 동의까지.
- **아이 인물** — 나이에 맞는 평범한 옷과 일상 행동으로 쓴다. 몸을 드러내거나 다치는 장면은 만들지 않는다.
- **AI 표시** — 구글 결과에는 SynthID, FLUX · Muse 파일에는 출처 정보가 남을 수 있다. 지우지 않고, 납품처가 물으면 있다고 답한다.

## 7. 출처와 다르게 쓰는 곳

- 본문에 `[ASPECT RATIO]`, `high-resolution`, `4K` → 설정으로.
- 금지 목록(`no redesign, no stylization …`, `NO neon`) → 원하는 상태를 긍정으로. GPT 는 글자 · 로고 · 워터마크 제외 한 줄을 처음부터 적는다(공식 — 15절), 그 밖의 것(광고 그림의 별점 · 버튼)은 실제로 붙는 것을 봤을 때만.
- 회색: 출처는 사람 밝은 회색 · 제품 `#DCDCDC` · 사람 시트 `#8A8A8A` 등 제각각 — 우리는 작업마다 하나.
- 연무: 출처는 사람 그림 끝에 `light atmospheric haze` — 공간 플레이트에는 넣지 않는다.
- 나이 단어: 출처는 피한다(힉스필드 필터) — 우리 인물 틀은 나이를 쓴다.
- 카메라 · 렌즈 제품명(`Canon EOS R5 …`) → 렌즈 성격을 말로.

출처: O-Side Media [higgsfield-ai-prompt-skill](https://github.com/OSideMedia/higgsfield-ai-prompt-skill)(MIT, © 2026 O-Side Media) —
`official:higgsfield-gpt-image-2`(+ `/reference-sheet-workflow`) · `official:higgsfield-image-shots` · `official:higgsfield-character-design` ·
`official:higgsfield-cinema/reference-sheet-types` · `official:higgsfield/image-models` · `official:higgsfield/templates/ad-asset-prep` 를 우리 말로 옮겼다(원문은 매일 동기화). 원작자가 2026-11 에 GPT 2.0 프롬프트 형식 · 광고 재현 · 레퍼런스 시트 예시를 제3자 자료라 회수해, 그 부분은 원문에 더 없고 이 문서의 정리가 우리 기준이다.

## 8. 아나모픽 룩 — 렌즈 이름이 아니라 증거를 쓴다

모델은 `anamorphic` 이라는 이름을 따르지 않고 그 렌즈의 **보이는 증거** — 초점 하나와 녹는 앞뒤, 세로 타원 보케, 가로 줄 플레어, 필름 — 를 따른다.
증거를 다 적는다. 렌즈 · 카메라 · 필름 제조사 이름은 쓰지 않는다. 사용자 로컬 스킬(아나모픽 룩, 10/26)에서 옮겼다.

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

먼저 권하지 않는다. 사용자가 GIF · 움직이는 그림 · 루프, SVG · 벡터 · 아이콘 파일 · 경로를 고칠 수 있는 로고를 시키면 이대로 한다. **GIF 는 GPT 계열 SOTA**(빠른 반복이면 "빠른 것"). **SVG 는 Recraft 벡터가 먼저**(12절)이고, 앱에 Recraft 가 없거나 사용자가 GPT 를 말했으면 이 절대로 한다. 받은 SVG 는 일러스트레이터 · 피그마에서 열어 선과 색을 고칠 수 있다.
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

## 10. Seedream — 5.5 공식 프롬프팅 가이드(11/19) + 4.5 · 5.0 쓰는 법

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
- **좌표 표시로 고치기 — 5.0 Pro · 5.0 Flash · 5.5 모두 된다**(BytePlus 공식 편집 안내서 `official:seedream-edit`). 넣은 그림의 한 자리를 숫자로 집는다.
  - 점 `<point>x y</point>` — 그 자리의 물건을 모델이 알아서 잡는다. 상자 `<bbox>x1 y1 x2 y2</bbox>` — 왼쪽 위 · 오른쪽 아래, 고칠 크기까지 정한다. 숫자는 띄어쓰기로, **0~999**, **가로가 먼저**(왼쪽 위 0 0).
    재는 법: 그림에서 잰 픽셀 ÷ 그림의 가로(세로) × 1000 을 반올림. 1000 이 나오면 999 로. 비율은 `auto` 로 둔다 — 좌표는 넣은 그림 기준이다.
  - 늘 어느 그림인지 앞에 붙인다. 점: `Replace the object at Image 1 <point>640 310</point> with a small potted cactus.` · 상자: `Replace the area of Image 1 <bbox>90 540 420 880</bbox> with a low wooden bench.`
  - 그림에서 그림으로: `Place the subject from Image 2 <bbox>200 150 760 980</bbox> at the position of Image 1 <bbox>560 300 840 900</bbox>.`
  - 상자 안에 여럿이면 누구인지 말로도(`the woman on the left in Image 1 <bbox>…</bbox>`). 바뀌면 안 되는 것도 상자로 묶는다: `…, and keep the area Image 1 <bbox>40 610 310 930</bbox> unchanged.`
  - 손으로 그린 표시로 고칠 때는 표시 자리마다 넣을 것 + `Remove all sketch lines.` + `Keep the composition unchanged.`(아래 '그림에 표시해서 고치기')

**여러 번 이어 고치기**(5.5 의 강점)
- 한 번에 큰 것 하나. **승인한 결과만** 다음 입력으로 — 매번 받아들일지 먼저 정한다. 지킬 것이 바뀌었으면 마지막 승인본으로 돌아간다.
- 이어 고칠 때는 투명 설정을 끄고 넣는 그림도 알파 없는 것으로(BytePlus 문서 · `app-rules.md`) — 투명 에셋은 마지막에 따로 뽑는다. 앱은 끄면 `auto` 로 보내니 배경을 본문에 적는다.
- **프롬프트는 매번 혼자 읽혀야 한다** — "앞에서 바꾼 것" 같은 말 대신 지킬 것(정체 · 얼굴 · 머리 · 시선 · 장신구 · 옷 · 자세 · 배경 · 구도)을 다시 적는다.
- 판마다 그림 · 프롬프트 · 레퍼런스 순서 · 모델 · 설정을 남긴다(작업 페이지 · 목록이 하는 일).
- 우리 "생성물 되먹이지 말 것"은 레퍼런스를 쌓는 것을 막는 말이다 — 5.5 이어 고치기는 승인한 한 장을 입력 하나로 쓰는 것이라 부딪히지 않는다.

**빛 · 재질 · 사실감** — 카메라 자리와 샷 크기, 앞 · 뒤 관계, 광원과 방향 + 그림자를 채우는 빛, 재질의 반사 · 거칠기 · 굴절.
재질 이름(무광 · 유광 · 금속 · 직물 · 유리 · 아크릴 · 반투명)이 하이라이트와 가장자리를 바꾼다. 합성은 오린 그림처럼 두지 말고 접지 그림자와 주 광원 방향을 맞춘다(4절과 같음).

**글자** — 정확한 문구는 따옴표에, 줄바꿈 · 정렬 · 굵기 · 색 · 자간 · 안전 여백을 적고 제목 · 본문 · 라벨 · 버튼 글을 나눈다.
예: `Tall café poster. Headline "새벽 네 시" in a heavy rounded Korean serif, cream on dark teal, centred in the upper third on one line. Below it, one small line of text reads "매일 갓 구운 빵" in the same typeface, light weight. Wide empty margins; these two lines are the only writing in the picture.`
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
- 여러 그림에서 요소를 뽑아 한 판에 놓을 때 — 그림마다 뽑을 것을 이름으로, 서로 겹치지 않게 띄우고, 글자 · 색 · 모양은 그대로, 가장자리는 잘리지 않게:
  `Take the badge from Image 1 and the ribbon from Image 2, set them side by side with clear space between them, keep their lettering and colours, complete clean edges.`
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

**4.5 · 5.0 Pro · 5.0 Flash — 5.5 와 다른 점**

| | 5.5 | 5.0 Pro · Flash | 4.5 |
|---|---|---|---|
| 크기 · 파일 | 1K~4K · png | 1K~2K · png | 2K · 4K · jpeg(앱이 PNG 로 저장) |
| 레퍼런스 | 10장 | 10장 | 14장 |
| 투명 배경 | 글로도, 참고 그림에서도 | 이미 투명한 PNG **한 장**을 고칠 때만(`app-rules.md`) — 새로 만들거나 오려 내려면 5.5 | 안 된다 — 5.5 |
| 좌표 표시로 고치기 | 된다 | 된다 — 공식 편집 안내서가 이 두 모델 것이다 | 공식 문서에 없다 — 그림에 그려 넣는다 |
| 그림 속 글자 | 위 '글자' 대로. 14개 말은 5.0 문서에만 적혀 있다 — 한글은 받은 뒤 한 글자씩 | 중국어 · 영어 말고도 한국어 · 일본어 등 14개 말을 바로 쓴다(공식) | 짧은 글자만, 받은 뒤 한 글자씩 본다 |
| 고르는 법 | 새 작업의 기본 | Pro 는 화질, Flash 는 빠르고 싸게 — 여러 안 볼 때 | 4K · 레퍼런스 14장이 필요할 때 |
| 여러 번 이어 고치기 | 가장 잘 버틴다 | 되지만 5.5 보다 흔들린다(5.5 공식 소개) — 매번 지킬 것을 다 적는다 | 위와 같음 |
| 프롬프트 길이 | 위 틀대로 | 위 틀대로 | 짧은 글도 잘 알아듣는다 — 꾸미지 말고 짧고 정확하게 |

위 틀 · 레퍼런스 역할 · 표시한 곳 편집 · 글자 규칙은 5.0 도 똑같이 쓴다(5.5 문서가 쓰는 순서가 같다고 적음). `bbox=[…]` 꼴은 5.5 고객용 가이드의 새 그림 배치용이고, 넣은 그림을 고칠 때는 위 `<point>` · `<bbox>` 가 5.0 · 5.5 공통이다.

**전 세대 공통 — 할 일별**(근거 `official:seedream`. 원문은 4.5 · 4.0 기준)

- **새로 그리기** — 누가 · 무엇을 하고 · 어디인지를 이어지는 문장으로 먼저 쓰고, 필요할 때 색 · 빛 · 구도를 붙인다. 낱말을 쉼표로 늘어놓지 않는다.
  그림의 쓰임도 적는다(`a shop-window poster for a tea brand`).
- **스타일** — `artistic` 대신 정확한 이름 + 눈에 보이는 특징(`gouache picture-book illustration, visible brush edges, chalky pastel colours`). 이름이 떠오르지 않으면 그 그림체의 그림을 넣고 `Image 2 for its brushwork and palette only`.
- **고치기 — 넷 중 무엇인지 동사로 시작한다.**
  - 더하기 `Add a thin silver chain around her neck.` · 빼기 `Remove the hat; show her natural hair underneath.`
  - 바꾸기 `Replace the largest basket with a wooden crate of the same size.` · 손보기 `Make both chairs brushed steel; paint only the left one matte black.`
  - 대상은 하나만 맞는 특징으로 집는다(`the tallest boy in the back row`). `that one` · `it` 처럼 가리키기만 하는 말은 쓰지 않는다. 끝에 지킬 것(자세 · 표정 · 배경 · 빛).
- **그림에 표시해서 고치기** — 말로 집기 어려우면 원본 사본에 그려 넣는다.
  - 구역을 색으로 칠하고 **색 하나에 넣을 것 하나**: `Green patch: a tall fern in a clay pot. Yellow patch: a low bookcase in the same oak as the table.`
  - 글자를 키울 크기만큼 상자를 그리고: `Scale the headline up until it fills the drawn box.`
  - 늘 붙인다: `Remove all the drawn marks from the final image.`
- **참고 그림에서 새 그림** — 두 가지를 다 쓴다: ① 그림에서 가져올 것(얼굴 · 옷 · 재질 · 그림체) ② 새 장면 전부(장소 · 배치 · 빛). ②를 비우면 참고 그림을 베낀다.
  - 캐릭터를 물건으로 — `Make the character in Image 1 a palm-sized glazed ceramic figurine on a sunny windowsill. Keep the hairstyle, outfit and colours.`
  - 옷 스타일로 새 옷 — `Using the coat in Image 1 as the design language, lay out a matching skirt, bag and scarf flat on pale linen, no person.`
  - 그림체로 아이콘 한 벌 — 개수와 목록을 다 적는다: `Using the line weight and corner style of Image 1, draw 6 icons in a 3 by 2 grid: ticket, train, seat, luggage, gate, coffee. The same two colours throughout.`
- **스케치 · 평면도 · 와이어프레임을 완성 그림으로** — 선이 또렷한 원본을 넣고 세 가지를 적는다.
  ① 무엇이 될지와 완성도(`a photorealistic open-plan living room`, `a finished web page`) ② **똑같아야 할 것**(방 배치 · 가구 자리 · 방향 · 칸 순서) ③ 선 처리(`no sketch lines, no handwritten notes in the result`).
  - 그림 속 메모를 따르게 하려면 `Follow the notes written in the sketch.` — 메모가 글자로 찍히지 않게 ③과 같이 쓴다.
  - 화면 시안이면 빈 칸을 무엇으로 채울지도(`put a stand-in photo in the header and five made-up rows in the list`).
- **여러 장 합치기** — 그림마다 할 일을 한 문장씩.
  - 바꿔 넣기 `Replace the person in Image 1 with the person from Image 2, same pose and place.` · 입히기 `Dress the woman in Image 1 in the coat from Image 2.` · 그림체 `Redraw Image 1 in the style of Image 2; keep its composition.`
- **일관성 · 연작** — 장면마다 작업을 하나씩 만든다. **같은 기준 그림**을 넣고, 정체를 정하는 특징 문장(얼굴 · 머리 · 옷 · 색)을 모든 작업에 글자까지 같게, 장면 문장만 바꾼다.
  - 공식은 한 프롬프트에 `a set of …` 나 장수를 적으면 이어지는 여러 장이 나온다고 하지만 **앱은 한 작업에 한 장만 받는다**(앱 코드) — 그래서 장면마다 작업을 나눈다. `count` 는 같은 프롬프트의 다른 안이지 연작이 아니다.
- **도표 · 수식 · 개념 그림** — 그 분야의 정확한 용어로 쓰고, 무슨 그림인지(흐름도 · 단면도) · 칸 배치 · 스타일을 정한다. 넣을 식과 라벨은 큰따옴표로 하나씩.

## 11. FLUX 3.1 Image 로 쓸 때 — Black Forest Labs 공식 프롬프트 가이드 요약

근거: `official:flux-image`(틀) · `official:flux-image-text`(색 · 글자) · `official:flux-image-edit`(편집) · `official:flux-image-layout`(상자) · `official:flux-image-refs`(여러 장). 앱 모델 `flux-3.1-image`.
원문은 FLUX 3 Image 기준이고 자세 · 합성 · 스케치 요령 일부는 FLUX.2 예시에서 모델과 상관없는 것만 옮겼다.

**언제** — 실제 장소 · 건물 · 동식물을 맞게 그릴 때, 큰 그림(4K), 넣은 사진과 같은 크기로 편집할 때, 레퍼런스 여러 장(10장까지)을 합칠 때.

**틀** — 완전한 문장으로. 순서는 습관일 뿐이고 **가장 중요한 것을 맨 앞에** 둔다.
1. 종류와 매체(`High-angle black-and-white street photograph`) 2. 대상과 동작 3. 장소 4. 빛 — 광원 · 방향 · 성질 · 색 5. 샷 크기 · 앵글 · 렌즈 · 심도와 잔 세부
- 여러 대상이면 관계를 문장으로 — 누가 누구를 보는지, 누구에게 초점이 있는지.
- 길이보다 구조. 짧게 시작해 결과를 보고 디테일을 더한다. `masterpiece` 같은 품질 말은 뺀다.
- **부정 프롬프트 칸이 없다** — 빼고 싶은 것 대신 보이길 바라는 상태를 쓴다(`an empty street`).
  빼기 편집(`Remove the parked van.`)은 부정문이 아니라 지시라 그대로 써도 된다. 그래도 원치 않는 것이 남으면 바라는 상태를 앞으로 옮기고, 더 자세히, 그 자리 주변까지 적는다.
- **짧게 쓰면 모델이 나머지를 채운다** — 정해 둔 것(색 · 옷 · 시간 · 소품)은 빠짐없이 적어야 그대로 나온다. 맡겨도 되는 것만 비운다.
- **분위기는 동작과 함께** — 무엇을 하는지 + 그 동작이 어떻게 느껴지는지(`she sets the cup down slowly, a quiet, unhurried morning`).
- **빛은 하는 일로 쓴다** — 광원 · 성질(딱딱함/부드러움) · 방향 · 색온도에 **대상에 무엇이 보이는지**를 붙인다(`low window light from the left rakes across the linen and picks out every fold`).
- **스타일은 앞쪽에, 구체적으로** — `vintage` 대신 시대와 보이는 특징(`late-1970s snapshot look, faded reds, soft flash falloff`). 카메라 · 필름 제품명은 쓰지 않는다 — 렌즈 성격을 말로.
- **그림 · 일러스트** — 매체 + 기법 + 사조나 시대(`oil painting, thick palette-knife strokes, post-impressionist colour`). 둘을 섞으면 무엇을 어디에 쓰는지 정한다(`ink outlines, watercolour fills`). 서로 다투는 스타일을 셋 넘게 쌓지 않는다.
- **사실감** — 카메라에 실제로 찍히는 것(피부 결 · 옷의 구김 · 고르지 않은 빛)으로 쓴다. `realistic photo` 같은 일반 말은 한 번이면 된다.
- **효과는 하나, 많아야 둘** — 긴 노출 · 이중 노출 · 색 번짐 · 글리치. 어디에 걸리는지 적는다(`light trails only on the road, the building stays sharp`).
- **화면이 자꾸 넓어지면** — 첫 문장을 샷 크기와 대상으로 열고(`Tight close-up of her hands …`), 장소 묘사는 뒤로 미루고 짧게 줄인다.
- **비율과 글을 맞춘다** — 21:9 면 양옆에 무엇이 있는지, 9:16 이면 위아래를 적는다. 비워 두면 모델이 지어낸다. 비율 `auto` 에 레퍼런스가 없으면 1:1 이다.
- **시드가 없다** — 같은 프롬프트로 여러 장(`count`)을 보고 고른다. 고칠 때는 한 번에 하나만 바꾸고, 마음에 드는 결과를 `image 1` 로 넣어 이어 고친다. 해상도를 바꿔 다시 뽑으면 다른 그림이 된다.

**색 · 글자**
- 색은 헥스를 **물건 하나에 묶어서**(`the car is painted #1B4D3E`). 색만 따로 늘어놓으면 어디에 칠할지 모른다.
  전체 색은 끝에 한 문장으로 묶는다(`Overall palette: warm cream, moss green and one accent of brick red.`).
- 글자는 따옴표 + 자리 + 서체 느낌(굵기 · 대소문자 · 색). 여러 줄이면 줄마다 적는다. 본문은 영어라도 넣을 글자는 그 언어 그대로.
- 줄바꿈은 따옴표 안에 `\n`(`"OPEN\nLATE"`), 세로쓰기는 `reading vertically from top to bottom`. 서체 이름은 비교로만(`similar to a geometric sans`) — 그 서체가 그대로 나오지는 않는다.
- 글자의 재료도 적는다 — `glowing red neon tubing`, `letters carved into the stone`, `raised chrome letters`, `weathered painted sign`.
- 포스터 · 광고 · 표지는 글을 셋으로 나눠 저마다 크기 · 자리 · 색을 준다: 큰 제목 → 아래 글 → 짧은 안내 글. 문단처럼 긴 글은 넣지 않고 디자인 툴에서 얹는다. 받은 뒤 한 글자씩 본다.
- 자리는 화면 구역으로(`lower left third`). 더 정확해야 하면 아래 **상자**를 프롬프트 끝에 붙인다 — 앱 칸이 아니라 글로 적는 것이다. 마스크는 모델에 없다.

**상자로 자리 잡기**(새 그림) — 포스터 · 여러 물건 배치처럼 자리가 중요할 때만. 앱에서 시험하기 전이라 **첫 작업은 한 장으로 확인**한다.
1. 비율을 먼저 정한다. 좌표는 0~1000 이고 가로 · 세로를 따로 재므로, 비율이 바뀌면 상자 모양도 바뀐다.
2. 장면을 문장으로 쓰고, 자리를 줄 것마다 이름 뒤에 `<id>` 를 붙인다. 자리는 말로도 적는다(`in the lower half`).
3. 글 맨 끝에 목록을 붙인다 — `bbox` 는 **`[위, 왼쪽, 아래, 오른쪽]`**. 세로가 먼저라 Ideogram(13절)과 같고 Seedream(10절)과 반대다.

`A quiet night-market poster, flat illustration, deep navy background. The title <title_1> runs across the top and a steaming ceramic bowl <bowl_1> sits in the lower half. [{"id":"title_1","bbox":[60,100,180,900],"desc":"Text \"OPEN LATE\" in bold cream sans-serif capitals, centred."},{"id":"bowl_1","bbox":[480,280,880,720],"desc":"A pale green ceramic bowl of noodles with rising steam."}]`

- 글의 `<id>` 와 목록의 `id` 는 똑같이. 이름은 짧고 겹치지 않게(`person_1`, `person_2`).
- 글자 덩어리마다 한 줄 — 문구는 따옴표, 줄바꿈은 `\n`, 대소문자 · 색 · 정렬까지. 글자에 딸린 화살표 · 밑줄은 같은 줄에.
- 물건이 겹치면 상자도 겹친다(무릎 위 고양이는 사람 상자 안에). 먼 사람 떼는 상자 하나로. 배경 전체는 `[0,0,1000,1000]`.
- 안 맞으면 — id 가 같은지, 세로가 먼저인지, 상자가 너무 작지 않은지 본다. 상자는 안내일 뿐 잘라 내지는 않는다.

**편집** — 문장 하나면 되는 일이 많다: 모델이 지시를 스스로 길게 풀고 집어야 할 물건도 찾는다. 색은 헥스로 바로(`paint only the left-hand door #2F6F8F`). 세 가지를 순서대로: ① 하나만 맞는 이름으로 대상을 집는다(자리 · 크기 · 색 · 옆에 있는 것) ② 무엇을 무엇으로 바꾸는지 ③ 지킬 것을 이름으로.
- 한 번에 여러 곳이면 첫 문장에 몇 가지를 바꾸는지, 자리마다 한 문장씩, 끝에 지킬 것 목록. "나머지 그대로"만 쓰지 말고 주요 요소의 이름을 적는다.
- **흐린 말을 분명한 말로** — `make it better` → `raise the light on her face, keep the background as dark as it is` / `change the background` → `replace the street with a pine forest at dawn, cool mist, light from behind her`.

**고치기 — 종류별로 꼭 적을 것**

| 할 일 | 적을 것 | 꼴 |
|---|---|---|
| 배경 바꾸기 | 새 장소 + **새 빛**, 대상은 그대로 | `Replace the background with a rainy harbour at dusk. Relight her with cool side light to match. Keep her face, pose and coat.` |
| 그림체 바꾸기 | 매체와 기법, 비율 · 배치 지킴 | `Redraw as a woodblock print with flat inks and visible grain. Same poses, proportions and layout.` |
| 더하기 | 무엇을 · 어디에 · 크기 · 닿는 곳 | `Add a small brass bell on the left edge of the desk, casting the same soft shadow as the lamp.` |
| 빼기 | 무엇을 빼고 **그 자리에 무엇이 보이는지** | `Remove the parked van and show the brick wall and pavement behind it.` |
| 색 | 어디에 무슨 색, **빼 둘 곳** | `Paint the car body #1F5D4C. Leave the chrome, glass and tyres unchanged. Keep the reflections.` |
| 재질 | 모양은 그대로, 새 재질의 반사 · 결 | `Make the chair polished walnut with visible grain. Same shape, size and position.` |
| 시간 · 계절 · 날씨 | 짧게 바꿀 것만 + 따라 바뀌는 것 | `Make it a snowy winter evening: snow on the roofs, warm light in the windows. Same buildings and camera.` |
| 그림 속 글자 | 옛 글 → 새 글, 글자 모양 지킴 | `Change only the wording from "OPEN" to "CLOSED". Same font, size, colour, glow and angle.` |
| 옷 · 장신구 | 새 옷의 재질 · 핏, 몸과 자세 지킴 | `Dress him in the grey wool suit from image 2, natural folds at the elbows. Keep his face, hair and pose.` |
| 자세 · 시선 · 표정 | 몸의 부분마다 | `Turn her head to face the camera, eyes open, a slight smile. Keep her hair, clothes and the background.` |

광고 문구를 얹을 때는 제품을 가리지 않는 자리를 정한다(`in the empty sky above the bottle`).

**상자로 고치기** — 비슷한 것이 여럿이라 말로 하나를 못 집을 때, 정확한 자리 · 크기로 옮길 때, 다른 것을 제자리에 묶어 둘 때. 문장 하나면 되는 편집에는 쓰지 않는다. 새 그림의 상자처럼 **첫 작업은 한 장으로 확인**.
`Modify <ref_image_0> by moving the red mug <mug_1> to the right end of the shelf. Keep the clock <clock_1> and the rest of the room unchanged. [{"id":"mug_1","from":"ref_image_0","src_bbox":[420,120,560,220],"tgt_bbox":[420,760,560,860],"desc":"a red enamel mug"},{"id":"clock_1","from":"ref_image_0","src_bbox":[80,440,260,600],"tgt_bbox":[80,440,260,600],"desc":"a round wall clock"}]`
- **줄은 다섯 가지다** — 문장(지시)과 목록이 같은 말을 해야 한다. 더하고 빼는 것은 문장에도 꼭 적는다.

| 줄 | `from` | `src_bbox` | `tgt_bbox` | `desc` |
|---|---|---|---|---|
| 그대로 두기 | `"ref_image_0"` | 지금 자리 | 같은 자리 | 지금 모습 |
| 옮기기 · 크기 바꾸기 | `"ref_image_0"` | 지금 자리 | 새 자리 | 지금 모습 |
| 더하기 · 바꾸기 · 색 바꾸기 | `null` | `null` | 놓일 자리(바꿀 때는 지금 그 물건의 자리) | **결과 모습** |
| 다른 그림에서 가져와 놓기 | `"ref_image_1"`(= `image 2`) | **그 그림에서의** 자리 | 결과에서 놓일 자리 | 가져올 물건 |
| 빼기 | `"ref_image_0"` | 지금 자리 | `null` | 뺄 물건 |

- 빼기 예 — `Remove the parked scooter <scooter_1> and its shadow from <ref_image_0>. Keep the rest of the image unchanged. [{"id":"scooter_1","from":"ref_image_0","src_bbox":[520,300,840,560],"tgt_bbox":null,"desc":"a parked red scooter"}]` — 그림자처럼 남는 것도 이름으로 적는다.
- 바꾸기 예 — `{"id":"lamp_1","from":null,"src_bbox":null,"tgt_bbox":[120,620,480,760],"desc":"a frosted glass lamp with a thin brass stem"}` — 여러 줄이면 한 번에 여러 개가 바뀐다.
- 다른 그림에서 가져오기 예 — `Modify <ref_image_0> by setting the cast-iron teapot <teapot_1> on the right end of the windowsill, lit by the same window. Keep the curtain <curtain_1> and the rest of the room unchanged. [{"id":"teapot_1","from":"ref_image_1","src_bbox":[210,180,830,860],"tgt_bbox":[540,700,680,850],"desc":"a cast-iron teapot with a bamboo handle"},{"id":"curtain_1","from":"ref_image_0","src_bbox":[40,60,620,300],"tgt_bbox":[40,60,620,300],"desc":"a pale linen curtain"}]` — 바탕 그림을 첫 장, 물건 그림을 둘째 장으로 넣는다.
- 새로 넣는 것은 상자를 넉넉히 — 아주 작은 상자(공식 시험은 약 40×25 픽셀)에 새로 넣은 것은 자주 안 나온다. 비율은 `auto`(원본 그대로)로 둔다.
- 안 움직여야 하는 것은 '그대로 두기' 줄로 묶는다. 적지 않은 곳도 대개 그대로지만 묶는 쪽이 확실하다.
- **여기서만 번호가 0부터다** — `ref_image_0` 이 `image 1`, `ref_image_1` 이 `image 2`.
- `src_bbox` = 넣은 그림에서의 자리, `tgt_bbox` = 결과에서의 자리. 둘이 같으면 "그 자리에 그대로". 좌표는 원본 그림에서 직접 잰다.
- 센 안내이지 보장은 아니다 — 여러 장을 합칠 때는 상자 밖으로 조금 나가기도 한다.

**레퍼런스 역할** — 장마다 하나 이상을 이름으로: 대상(`the boy in image 3`) · 제품(`the tin from image 2, its label toward the lens`) · 장소(`the harbour in image 1`) · 그림체(`painted like image 4`).
자리와 관계까지 적는다. **비율 auto 는 첫 장의 비율을 따른다** — 고칠 사진이나 배경을 첫 번째로 넣는다. 한 장은 256×256 이상 · 1600만 화소 이하.
- **끝까지 같은 말로 부른다** — 한번 `the boy in image 3` 라고 했으면 뒤에서 `the child` 로 바꾸지 않는다.
- **모양과 재질을 다른 장에서** — `The shape of the teapot from image 2, made of the cracked blue glaze from image 1.` 바뀌는 것이 재질뿐이면 그렇다고 적는다.
- **그림체만 가져오기** — `in the style of image 3` 에 가져올 특징을 붙인다(`its muted palette and loose ink lines, not its subject`).
- **로고 · 무늬 얹기** — 표면을 따라 휘는지와 눌린 느낌까지: `Print the logo from image 2 on the tote bag in image 1, following the fabric folds, same light as the bag.` 라벨은 카메라를 보게.
- **합치기** — `Match the light direction, shadow softness, scale and perspective of image 1.` 을 꼭 넣는다.
- **자세만 옮기기** — 사람은 `image 1`, 자세는 `image 2`. 자세 그림은 팔다리가 가려지지 않은 것으로 고르고 말로도 적는다(`left arm raised, body turned slightly right, looking down`). 완전히 똑같지는 않다 — 조건을 너무 많이 걸지 않는다.
- **배치만 빌리기** — `Use the layout of image 1 — same blocks and spacing — but replace the photos and text with …`
- **빈 공간에 사람 넣기** — 몇 명이 어디서 무엇을 하는지, 공간의 벽 · 창 · 가구 · 카메라는 그대로.
- **스케치 · 도면** — 선은 구조로만 쓰고 재질을 입힌다: `Turn the sketch in image 1 into a real oak cabinet with brass handles. Keep its proportions and door layout. No pencil lines.`

**일관성** — 같은 사람 · 제품이 여러 장에 나오면 매번 **같은 레퍼런스**를 넣고(결과를 되먹이지 않는다), 지킬 것을 이름으로 적는다: 사람은 얼굴 · 머리 · 옷, 제품은 라벨 글 · 모양 · 재질. 바꾸는 것은 장면 하나만. 받은 뒤 라벨 글자와 얼굴부터 본다.

**자주 하는 디자인 꼴**
- **인포그래픽** — 구조(단계 · 칸) + 항목 **개수** + 이어 주는 화살표 + 항목마다 아이콘과 짧은 라벨 + 팔레트. 숫자가 정확해야 하는 차트는 차트 도구로. 라벨은 받은 뒤 다 읽는다.
- **제품 목업** — 물건 + 놓인 면 + 빛 + 구도 + 비워 둘 자리(`a matte box on pale stone, soft light from the right, empty space on the left for copy`).
- **화면 시안** — 화면 종류 → 위에서 아래로 구역 → 구역마다 정확한 글(따옴표) → 시각 스타일(둥근 모서리 · 색 · 여백).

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
- **방향 찾기** — 3~6낱말만 주고 여러 장 뽑는다(`folk art fox stamp`). 고른 뒤 그 그림에 보이는 것을 글로 옮겨 긴 틀로 다시 뽑는다.
- **무엇이 먼저인지 정한다** — 내용이 중요하면 장면 → 스타일 → 세부, 룩이 중요하면 스타일 → 장면 → 세부.
- **쓰임별 순서** — 브랜드: 도형 → 위계 → 간격 → 작게 줄였을 때 → 제약 / 패션 · 캠페인: 빛 → 재질 → 프레이밍 → 단순한 배경 / 벡터: 실루엣 → 모양의 또렷함 → 한 벌의 통일 / 포스터: 격자 → 여백 → 글자 크기 관계.
- 센 형용사를 쌓지 않는다(`epic, breathtaking, dramatic`) — 보이는 사실 하나가 낫다.

**일러스트** — 카메라 말이 아니라 **그리는 규칙**으로: 그림 종류 → 주인공과 자세 → 선(깔끔함 · 삐뚤빼뚤 · 굵음) → 색 규칙 → 면 처리(평평 · 알갱이 · 수채 번짐) → 깊이 → 감정.
`Naive storybook illustration of a heron wading, uneven dry-brush outlines, four muted colours, flat fills with light paper grain, no perspective depth, calm and a little lonely.`

**3D** — 물건만 말하면 모델이 해석한다. **물리 규칙**을 정한다: 렌더 종류(`designer toy render`) → 형태와 비율(`oversized head, short limbs`) → 재질의 반응(`semi-matte resin, soft highlights`) → 공간(바닥 · 배경) → 빛의 방향과 세기 → 카메라 각도 → 색.

**실사** — 장면과 대상을 먼저, 빛은 방향과 성질로, 배경은 단순하게. 진짜 사람 · 제품을 그대로 옮겨야 하면 다른 모델로.

**벡터 · 로고** — 여섯 가지를 적는다: 그래픽 종류(`flat icon`, `geometric logo mark`) · 도형 논리(원 · 격자 · 대칭) · 쓸 색 수 · 선(굵기 하나, 끝 모양) · 배치와 여백 · 평평하게 둘 것(면은 단색).
질감 · 재질 · 사진 말(`leather`, `bokeh`)은 벡터에 쓰지 않는다. 받은 SVG 는 작은 크기로 줄여 읽히는지, 편집 툴에서 경로가 너무 잘게 쪼개지지 않았는지 본다.

**아이콘 · 캐릭터 한 벌** — ① 정확한 개수(`exactly 6 icons`) ② 배열(`a 3 by 2 grid, equal spacing`) ③ **모두에게 같은 규칙**(선 굵기 · 눈 모양 · 모서리 · 크기) ④ 하나씩 이름과 모양을 목록으로 ⑤ 뺄 것(`solid shapes only, plain white background`).
`Exactly 6 line icons in a 3 by 2 grid, one 2 px stroke, rounded ends, same optical size: a kettle, a cup, a leaf, a spoon, a timer, a teapot. Dark green on white.`

**글자가 있는 디자인** — 형식(포스터 · 라벨) → 큰 제목의 크기와 자리 → 아래 글의 위계 → 색 면 → 인쇄면 · 재질 → 자리 → 읽기 쉬움 → 정확한 문구는 따옴표.

**포스터** — 겹을 하나씩 따로 정하고 **마지막에 만나는 법**을 쓴다.
1. 판형과 배경 → 2. 사진 · 그림 겹 → 3. 그래픽 · 3D 겹 → 4. 글자(무엇이 가장 큰지, 어디에) → 5. 겹끼리의 관계.
- 관계를 말로: `the headline runs behind her shoulder and is cropped by the right edge`, `the paint stroke crosses over the last letter`.
- 글자에 움직임을 줄 때 — 겹침 · 원근 · 잘림 · 기울기 중 하나. 색의 힘(한 색이 끌고 가는지, 부딪히는지)과 앞 · 뒤 깊이도 한 문장씩.
- 영어 밖 글자도 넣을 수 있다고 공식이 밝히지만 한글은 시험 전이다 — 받은 뒤 한 글자씩 본다.

**레퍼런스는 그림체만** — 넣은 그림(10장까지) 전체가 그림체 하나가 된다. 특정 장을 부르거나 인물 · 제품을 옮기는 일은 안 된다 — 무엇을 그릴지는 글로 다 적고, 그대로 옮겨야 하면 다른 모델로.
한 장이면 시작할 수 있다. **비슷한 그림을 더 넣을수록 정확해지고**, 다른 그림을 섞으면 폭이 넓어지는 대신 흐려진다 — 그대로 맞춰야 하면 같은 그림체끼리만 + `style_match` 를 `precise` 로, 느낌만이면 `flexible`. 짧은 변 256px 이상.

**일관성**(같은 캐릭터 · 제품을 여러 장) — 레퍼런스로 인물을 못 옮기니 **글로 잠근다**: 알아보는 특징 네다섯 개를 한 문장으로 정해(`a short boy with a round red cap, square glasses, striped scarf and yellow boots`) 모든 작업에 글자까지 같게 쓰고, 그림체 레퍼런스와 `style_match` 도 같게. 장면만 바꾼다. 얼굴이나 제품이 정확히 같아야 하면 다른 모델로.

**고칠 때** — 이 모델은 우리 앱에서 넣은 그림을 고치지 못한다(레퍼런스가 그림체로만 쓰인다). 셋 중 하나로 간다.
- 조금 다르게 — 프롬프트에서 **말 하나만** 바꿔 다시 뽑는다. 배치까지 똑같이 남지는 않는다.
- 벡터의 모양 · 색 · 글자 — 받은 SVG 를 편집 툴에서 직접 고친다.
- 한 곳만 정확히 — 결과 그림을 편집이 되는 모델(FLUX 11절 · Seedream 10절 · GPT)에 첫 레퍼런스로 넣어 고친다.

**앱 칸** — 이 모델 작업에만 적는다. 품질 칸은 없다.

| 칸 | 값 | 쓰는 때 |
|---|---|---|
| `colors` | `["#0B3D91", "#F5C46B"]`(10개까지) | 쓸 색을 정할 때. 어느 색을 어디에 쓸지는 프롬프트에도. **비슷한 색으로만 나온다**(실제 시험 `#F5C542` → `#FFF705`) — 정확한 브랜드 색은 받은 뒤 맞춘다 |
| `background_color` | `"#FFFFFF"` | 배경색을 정할 때 |
| `style_match` | `flexible`(기본) · `precise` | 레퍼런스가 있을 때만. `precise` 는 그림체를 더 가깝게 |

비율에 21:9 · 9:21 · custom 이 없다. 프롬프트는 1만 자까지. 부정 프롬프트 칸은 앱에 없다.

`{"name": "cafe_logo", "model": "recraftv4_1_vector", "aspect": "1:1", "colors": ["#1F3A2E", "#F2E8D5"], "prompt": "Geometric logo mark of a coffee bean formed by two mirrored arcs …"}`

## 13. Ideogram 4.6 으로 쓸 때 — 글자 · 포스터

근거: `official:ideogram`(틀) · `official:ideogram-text`(글자) · `official:ideogram-json`(JSON). 앱 모델 `ideogram-4-6`.

**언제** — 영어 글자가 주인공인 포스터 · 간판 · 라벨 · 로고, 색을 정해 둔 그래픽, 같은 배치로 여러 장. **한글은 틀리거나 빠질 수 있다**(공식 — 영어가 가장 정확). 실제 시험에서 짧은 한글 제목은 오타 없이 나왔다 — 제목 한 줄이면 해 볼 만하고 받은 뒤 한 글자씩 본다. 한글이 많거나 핵심이면 GPT 계열로, 또는 글자 자리를 비워 뽑고 디자인 툴에서 얹는다.

**문장으로 쓸 때** — `[한 줄 요약]. [주제]. [동작 · 포즈]. [보조 대상]. [배경]. [빛]. [구도]. [마감]` 순서로 이어 쓴다.
- **핵심을 첫 문장에.** 짧으면 모델이 채우고(찾아볼 때), 길면 내가 정한다(정해졌을 때). 길게 쓸 때도 서로 상관없는 생각을 섞지 않는다.
- **얼마나 풀어 쓸지 고른다** — 글자가 있거나 배치가 중요하면 **보이는 것만** 쓴다(뽑을 때마다 덜 달라진다). 분위기를 찾을 때는 느낌말을 쓰되 구체적인 물건 한두 개를 닻으로 둔다. 대상은 또렷이, 배경만 한 구절로 열어 두는 것도 된다.
- **관계는 문장으로** — `The blue kettle stands in front, a white cup half hidden behind it on the right.` `::2`, `(word)`, `--ar 16:9` 같은 기호는 먹지 않는다.
- **매체를 이름으로** — `a painting` 대신 `a loose ink-wash painting`, `a two-colour risograph print`.
- **중요한 것은 되풀이한다** — 요약에서 한 번, 세부에서 한 번, 구도에서 한 번. 숫자 가중치는 없다.

**글자** — 따옴표로, **앞쪽에**, 자리와 함께. 짧을수록 정확하고 장면이 단순할수록 잘 읽힌다. 서체 이름 대신 굵기 · 모양 · 느낌(`bold condensed sans-serif`). 여러 덩어리는 위에서 아래로 차례대로.
- **글자가 놓이는 두 방식** — 물건 위에(`"NORTH PIER" stitched in white thread on the cap`) / 물건이 글자를 이룸(`spilled coffee beans forming the word "WAKE"`).
- 제목과 짧은 덩어리만 넣는다. 본문처럼 긴 글은 자리를 비워 뽑고 디자인 툴에서 얹는다.
- **글자가 틀렸을 때 — 차례대로**: ① 같은 프롬프트로 다시 뽑는다 ② 길거나 드문 낱말을 짧은 말로 바꾼다 ③ 그림을 첫 레퍼런스로 넣고 글자만 고친다(`Change only the word on the sign to "HARBOR". Keep the lettering style, colour and everything else.`).
  글자가 맞게 나온 그림을 고르고 장면을 고치는 편이, 장면이 좋은 그림에서 글자를 고치는 것보다 쉽다.

**로고** — 이름은 따옴표로 정확히, 쉬운 스타일 말 하나(`flat`, `monogram`, `badge`, `hand-lettered`), 색 2~3개, 아이콘 하나에 글 한두 줄, 배경 세부 없음. 다른 안은 이름 · 배치 문장을 두고 하나만(아이콘이나 색) 바꾼다.
받은 뒤 한 글자씩, 실제 쓸 크기로 본다. **`flat vector` 라고 써도 파일은 PNG 다** — 벡터 파일이 필요하면 Recraft 벡터(12절).

**JSON 으로 쓸 때** — 포스터 · 라벨처럼 자리와 색이 중요하면. `prompt` 에 아래 꼴을 글자열로 넣는다.

| 칸 | 꼭? | 내용 |
|---|---|---|
| `high_level_description` | 꼭 | 그림 전체를 한두 문장으로 |
| `style_description` | 선택 | `aesthetics` · `lighting` · `medium` · `photo`(사진) 또는 `art_style`(그 밖) **중 하나만** · `color_palette`(16색까지) |
| `compositional_deconstruction` | 꼭 | `background`(글) + `elements`(목록) — 요소마다 `type`(`obj` · `text`) · `bbox` · `text`(넣을 글자) · `desc` · `color_palette`(5색까지) |

- `bbox` 는 **`[y_min, x_min, y_max, x_max]`**, 0~1000 — 세로가 먼저다. Seedream(10절)은 가로가 먼저라 그대로 옮기면 뒤집힌다. 글자마다 자리를 넉넉히, 겹치지 않게. 빼면 모델이 놓는다.
- 꼭 있어야 하는 칸이 빠지면 일반 글로 읽는다. 긴 JSON 은 끝 요소가 빠질 수 있어 **중요한 요소를 먼저**. 1만 자까지.
- 문구를 그대로 지키려면 `magic_prompt` 를 켜지 않는다 — 켜면 JSON 도 고쳐 쓴다.
- 맨 위 세 칸은 표의 순서대로 둔다. 코드 표시(백틱 세 개)로 감싸지 않고 `{` 로 시작해 `}` 로 끝낸다. 좌표는 작은 값이 먼저.
- **색** — `color_palette` 에 배경색 · 밝은 곳 · 어두운 곳 색까지 넣어야 전체 톤이 잡힌다. `#RRGGBB` 여섯 자리로. 색은 안내일 뿐 정확히 그 값으로 나오지 않는다 — 브랜드 색은 받은 뒤 맞춘다.

다 채운 꼴:
`{"high_level_description":"A minimalist tea festival poster with one large green leaf on a cream field.","style_description":{"aesthetics":"calm, spacious, modern","lighting":"flat, even","medium":"graphic poster","art_style":"flat screen print with slight ink texture","color_palette":["#F4EEDD","#2F5D46","#1B2A22"]},"compositional_deconstruction":{"background":"plain cream paper, wide empty margins","elements":[{"type":"text","bbox":[70,80,200,920],"text":"FIRST FLUSH","desc":"bold condensed sans-serif capitals, centred","color_palette":["#1B2A22"]},{"type":"obj","bbox":[280,250,800,750],"desc":"a single tea leaf seen from above, crisp veins"},{"type":"text","bbox":[880,250,930,750],"text":"MAY 3 to 5","desc":"small light sans-serif capitals, centred"}]}}`

**앱 칸**

| 칸 | 값 | 쓰는 때 |
|---|---|---|
| `quality` | `high`(비우면 이것) · `medium` · `low` | 시안은 `low` · `medium` 을 적는다. **레퍼런스가 있으면 `high` 값이 두 배 넘게 오른다** — 카드의 예상 값을 볼 것 |
| `magic_prompt` | `false`(기본) · `true` | 짧은 아이디어를 모델이 늘려 쓰게 할 때만 `true` |
| `resolution` | `1K` · `2K` · `4K` · `source` | 비우면 2K. `source` 는 첫 레퍼런스와 같은 크기 — 레퍼런스가 있을 때만, 비율은 비운다 |
| `openai_bg_transparent` | `true` | 투명 배경 — 시켰을 때만. 불투명해야 할 곳도 알파가 240~255 로 온다(실제 시험) — 합성하면 살짝 비칠 수 있으니 확인한다. 끄면 배경을 모델이 정한다 — 불투명해야 하면 배경을 본문에 적는다 |

**레퍼런스** 5장까지 — 첫 장이 고칠 그림, 나머지는 참고. 그림을 넣으면 프롬프트는 **편집 지시**가 된다 — 장면을 다시 묘사하지 말고 짧게. 이때 `magic_prompt` 는 켜지 않는다.
- **고치기** — 바꿀 것 한 문장 + 지킬 것을 이름으로: `Change the curtains to rust-coloured linen. Keep their length and folds, the window, the furniture and the light exactly as they are.`
- **여러 장** — 장마다 줄 것을 적는다: `Set the teapot from image 2 on the windowsill in image 1, spout to the left. Same window light and viewpoint as image 1.`
- **일관성** — 같은 인물이면 얼굴이 또렷한 그림 1~5장(정면 · 옆 · 비스듬히). **매번 같은 묶음**을 넣고, 새 장면만 짧게 적는다(`The woman from image 1 waiting at a rainy bus stop, evening.`).

**안 될 때**

| 증상 | 고치기 |
|---|---|
| 원치 않는 것이 나온다 | 그것이 없을 때 보일 것을 쓴다(`a bare wooden table`). 그것을 떠올리게 하는 다른 말도 지운다 |
| 사람 · 물건이 더 생긴다 | 필요 없는 생각을 덜고 주인공을 더 자세히. `magic_prompt` 가 켜져 있으면 끈다 |
| 얼굴 · 손이 뭉개진다 | 화면에서 너무 작아서다 — `close-up` · `portrait` 로 다가가고 손 · 눈을 따로 적는다 |
| 잘리거나 너무 멀다 | 샷 크기를 적고, 전신이면 신발과 바닥까지 · 클로즈업이면 얼굴만. 비율도 대상에 맞춘다(선 사람은 세로) |
| 적은 것이 빠진다 | 앞으로 옮기고, 자세히, 한 번 더 적는다 |
| 스타일이 흐리다 | `beautiful` · `modern` 대신 매체 · 기법 · 재질 |
| 감정이 안 보인다 | `lonely` 대신 보이는 것으로(`one lit window in a dark building`) |
| 말끼리 부딪힌다 | 하나를 고른다(`minimal` 과 `highly ornate` 를 같이 쓰지 않는다) |
| 어떤 말이 안 먹는다 | 비슷한 다른 말이나 생김새 묘사로 바꾼다 |

고칠 때는 한 번에 하나만 바꾼다 — 무엇 때문에 달라졌는지 알 수 있게.

`{"name": "jazz_poster", "model": "ideogram-4-6", "aspect": "2:3", "quality": "medium", "prompt": "A vintage jazz poster. The headline \"BLUE HOUR\" in bold condensed sans-serif across the top …"}`

## 14. Muse Image 2 로 쓸 때 — 싸게 많이

근거: `official:muse-image`. 앱 모델 `muse-image-2.0`. 전용 칸도 품질 칸도 없다. 1K · 2K 값이 같으니 2K 로 둔다.

**언제** — 2K 안을 여러 장 싸게 볼 때, 실사 느낌의 장면, 영상 첫 프레임 후보.

- **인터넷을 찾아보지 않는다** — 날짜 · 사실 · 제품 이름은 먼저 확인해 프롬프트에 적는다. 생김새가 중요하면 그림으로 넣는다.
- **실사는 이어지는 문단으로** — 어떤 샷인지 → 장면 → 눈에 보이는 물리적 증거(구김 · 물기 · 먼지) → 주변 맥락 → 마감. 카메라 기종보다 **보이는 결과**를 쓴다.
  노출이 사실감을 만든다 — 어디가 하얗게 날아가고 어디가 어둠에 묻히는지를 볼 · 손 · 옷에 적는다. `make it realistic`, 그레인 · 흐림만 더하는 말은 효과가 없다.
  - 실사 요령은 **실사일 때만** — 일러스트 · 애니면 시킨 그림체를 그대로 두고 아래 줄은 쓰지 않는다.
  - **사진 장르부터** — `press photo`, `landscape photograph`, `sports broadcast frame`, `street snapshot`. 장르마다 볼 것이 다르다(경기면 동작과 바닥 선, 풍경이면 그 땅과 계절).
  - **몸과 세상이 닿는 곳** — 어디를 보는지, 무엇에 기대는지, 무게가 어디 실리는지, 주변이 어떻게 반응하는지(`her elbow dents the cushion, steam bends toward the open window`).
  - **빛 하나로 묶는다** — 사람과 배경이 같은 빛 · 같은 노출. 낮 바깥이면 한쪽 해 + 푸른 반사광이 자연스럽다. 시킨 빛이 있으면 그것이 먼저다.
  - **고르지 않게** — 모든 면을 똑같이 선명 · 밝게 · 진하게 하지 않는다. 쉬는 자리를 둔다.
  - **재질은 주변과 엮는다** — 금속은 옆 색을 비추고, 얇은 잎은 빛이 비치고, 먼 산은 흐려진다. 질감은 그 거리에서 보일 만큼만.
  - **감정은 행동으로** — `sad` 대신 `he has stopped eating and keeps turning the ring on his finger`. 표정을 하나하나 정하거나 배경을 소품으로 채우지 않는다.
- **필름 룩** — 35mm 를 살짝 어둡게 찍은 느낌, 눌린 색, 완전히 검지 않은 그늘, 고르지 않은 그레인, 밝은 가장자리의 붉은 번짐(halation) — 화면 전체에 옅게. 부분 효과가 아니라 한 장의 사진처럼 보이는지로 고른다.
- **글자 · 포스터 · 도표** — 넣을 문구는 따옴표로 정확히, 자리와 크기 · 굵기를 붙인다(`"SPRING MARKET" in large bold letters across the top, "Sat 9 to 4" small at the bottom`). 글자 뒤는 단순하게.
  도표는 칸 수 · 순서 · 라벨을 다 적는다. 찾아보지 않는 모델이라 숫자 · 날짜는 우리가 확인한 값만. 한글은 시험 전이다 — 받은 뒤 한 글자씩 보고, 글자가 많으면 GPT 계열로.
- **레퍼런스** 10장까지 — `[Image 1]` 로 부른다. 그림체를 가져올 때는 **가져올 특징을 이름으로**(색 · 선 · 빛), 인물은 필요한 특징이 잘 보이는 컷으로.
  장마다 한 번씩 부르면 10장까지 모두 표기로 간다. 같은 그림을 또 부르면 남은 자리(10 − 장수)만큼만 표기로 가고, 그 뒤는 `image 1` 같은 글로 바뀐다.
- **여러 장 합치기** — 장마다 무엇을 주는지 한 구절씩, 그다음 어떻게 만나는지와 빛: `The man from [Image 1] sits on the bench from [Image 2], wearing the jacket from [Image 3]. Late afternoon light from the left on all of them.`
- **일관성** — 같은 인물 · 제품은 매번 **같은 레퍼런스**를 넣고 지킬 특징을 이름으로 적는다(`same face, short grey hair, green coat as [Image 1]`). 장면 · 빛 · 자세만 바꾼다. 앞에 만든 그림을 기억하지 않으니 "아까 그 사람"은 통하지 않는다.
- **영상에 쓸 그림** — 첫 프레임은 **영상과 같은 비율**로 뽑는다. 룩은 싼 그림에서 먼저 정하고 영상으로 넘긴다. 시트 틀은 `assets.md`.
- **고칠 때(편집)** — 고칠 그림을 첫 레퍼런스로 넣고 `Edit [Image 1]:` 다음에 **바꿀 것 하나**, 이어서 지킬 것을 이름으로(`Keep the framing, face, pose, lighting and background of [Image 1].`). 구도를 지키라는 말을 꼭 넣는다.
  비율은 `auto` 로 둔다 — 앱이 첫 장의 모양으로 보낸다(화소 수는 달라진다). 한 화소도 어긋나면 안 되는 자리면 바뀐 부분만 원본 위에 합성한다(공식 Precise editing). 실사 문단 쓰는 법은 새로 그릴 때만 — 편집에서 장면을 다시 설명하지 않는다.
  이어서 또 고치려면 **방금 받은 그림을 첫 레퍼런스로** 다시 넣고 다음 지시 하나만 적는다. 요청마다 새로 시작하므로 지킬 것도 매번 다시 적는다.
  정확히 겹쳐야 하는 편집 — `"aspect": "custom"` 에 `custom_w` · `custom_h` 를 원본 픽셀 그대로 적으면 그 크기로 돌아온다(262,144~4,608,000 픽셀 · 4:1 이내). 이 범위를 벗어난 원본만 먼저 자르고, 얼마나 잘랐는지(왼쪽 · 위 몇 픽셀)를 적어 두었다가 그만큼 밀어 얹는다.
- **막히는 것** — 유명인 · 정치인 · 큰 스튜디오의 캐릭터. 거절되면 고쳐 우회하지 말고 사용자에게 알린다.
- 비율과 레퍼런스를 둘 다 비우면 크기를 모델이 정한다 — 비율을 적는다.

`{"name": "market_morning", "model": "muse-image-2.0", "resolution": "2K", "aspect": "3:2", "count": 4, "prompt": "A candid street-level photograph …"}`

## 15. GPT Image 로 쓸 때 — OpenAI 공식 프롬프트 가이드 요약

근거: `official:gpt-image`(맨 앞 2.6 절 — 뒤의 2.5 · 2 절은 그 모델일 때만). 앱 모델 `gpt-image-2.6-sunburst` · `gpt-image-2.6-flare` · `gpt-image-2.5-sunburst` · `gpt-image-2.5-flare` · `gpt-image-2`.
`complexity` 는 1절, GIF · SVG 는 9절, 시트 틀은 `assets.md`. GPT 로 그릴 때 위 절과 다르면 이 절을 따른다.

**언제** — 글자 · 라벨 · 화면 UI · 도표 · 슬라이드, 제품 · 포장, 한 곳만 바꾸는 정밀 편집, 누끼. 세밀함 · 배치 · 편집 정확도가 중요하면 Sunburst, 빨리 여러 장이면 Flare. Sunburst 로 기준을 넘겼으면 같은 조건으로 Flare 도 한 번 견준다.

**틀** — `무엇을 어디에 쓰나 → 장면 → 대상 → 세부 → 제약`
- 첫 문장에 결과물과 쓰임새(`A product photograph for an online shop page`) — 다듬는 수준이 달라진다.
- 짧으면 문단 하나, 복잡하면 이름표를 붙인 덩어리(`Scene:` · `Subject:` · `Details:` · `Text:` · `Constraints:`). 특별한 문법은 없다 — 읽고 고치기 쉬운 쪽으로.
- 밤 · 비 · 네온 · 넓은 풍경은 분위기 말 대신 규모 · 공기 · 색(`thin mist over wet asphalt, cyan sign light from the left`). 카메라 수치는 겉모습의 단서일 뿐이다.
- 사람은 몸이 어디까지 보이는지 · 주변에 견준 크기 · 시선 · 손이 무엇을 어떻게 잡는지(`both hands around the mug, eyes on the steam`).
- 제외는 끝에 짧은 한 줄, 처음부터(`No extra text, logos or watermarks.`). 그 밖의 금지 목록(`no redesign, no stylization …`)은 원하는 상태를 긍정으로 바꿔 쓴다.

**새로 그리기**
- **실사** — `a real photograph` 라고 분명히 적고 프레이밍 · 빛 · 질감을 잇는다. 꾸민 티가 나면 `candid, unposed, light retouching only`. 얼굴이 플라스틱 같으면 4절 필름 말과 A/B.
- **광고 · 포스터 · 카드** — 청중 · 분위기 · 정확한 문구 · 문구가 앉을 자리. 카드를 찍은 사진 느낌이면 종이 겹 · 결 · 접힌 선과 부드러운 스튜디오 빛까지.
- **제품 · 굿즈 · 포장** — 재질 · 포장 방식(상자 · 블리스터) · 인쇄 선명도 · 놓인 모습. 상표 없는 새 디자인이면 `an original design`. 실물을 옮길 때는 2절 `the EXACT SAME`.
- **로고** — 업종과 성격 · 도형 · 굵은 실루엣 · 여백, 평면에 적은 선, 작은 라벨에서도 큰 간판에서도 읽히게, `one single centred mark`. 여러 안은 `count` 로. 벡터는 9절.
- **UI 화면** — 이미 나온 제품을 찍듯이: 누가 쓰는 무슨 화면 · 위에서 아래로 놓일 칸 · 위계 · 간격 · 실제 버튼 글과 데이터. `concept`, `futuristic` 같은 컨셉 아트 말은 뺀다. 기기 틀에 넣으려면 적는다.
- **인포그래픽 · 교육 그림** — 읽는 사람 · 알아야 할 것 하나 · 단계와 순서 · 꼭 들어갈 라벨 목록 · 넣지 말 것. 평면 아이콘 한 가지, 뚜렷한 화살표, 넉넉한 여백.
- **슬라이드 · 차트** — 그림 부탁이 아니라 산출물 사양으로: 종류 · 제목 · 위계 · **실제 숫자와 라벨 전부** · 서체 느낌 · 각주, 장식과 스톡 사진 없이. 가로 비율, `quality` high 이상. 모델이 숫자를 보태기도 하니 하나씩 대조하고, 값이 정확해야 하면 차트 도구로 만든다.
- **만화 · 콘티 한 장** — 칸 수와 배치 먼저, 칸마다 한 줄에 **보이는 사건 하나**(`Panel 2: she lifts the lid and freezes`). 속마음 대신 동작 · 자세. 모든 칸에서 같은 옷 · 머리라고 적는다.
- **시대 · 실제 장소** — 곳과 날짜를 적으면 옷 · 소품을 모델이 채운다(`Jongno, Seoul, autumn 1988, period-accurate`). 찾아보고 그리는 게 아니라 아는 것으로 채우니 고증은 따로 확인한다.

**글자** — 문구는 따옴표로 그대로 + 자리 · 굵기 · 정렬 + `rendered exactly once`. 드문 이름은 철자를 하나씩(`spelled M-A-R-U-O`), 한글은 글자마다 따옴표 안에(`the four letters "겨" "울" "산" "책"` — 따옴표 밖에 한글을 쓰면 견적이 본문이 한국어라고 멈춘다). 작은 글자 · 촘촘한 정보 · 여러 서체는 배치를 그대로 두고 `quality` 만 올려 견준다. 받은 뒤 한 글자씩 본다.
예: `A square enamel shop sign on a brick wall, shot straight on. The sign reads "MARUO" (spelled M-A-R-U-O), rendered exactly once, in thick white condensed capitals centred on deep green, with "since 1987" in small thin letters directly beneath. No other text anywhere.`

**고치기** — 고칠 그림을 첫 레퍼런스로, 비율 `auto`(첫 장을 따른다), `complexity` `low` 부터. 꼴은 `assets.md` "고칠 때"(CHANGE / PRESERVE EXACTLY).

| 할 일 | 바꿀 것 | 지킬 것 · 볼 것 |
|---|---|---|
| 지우기 | 물건 하나를 이름으로(`only the paper cup in his left hand`) | 사람 · 자세 · 빛 · 구도, 빈자리 배경이 이어지는지 |
| 물건 · 가구 · 색 | 어느 것을 무슨 재질 · 색으로 | 카메라 각 · 방의 빛 · 바닥 그림자 · 옆 물건. 새 물건의 접지 그림자 |
| 옷 | 옷만, 옷마다 몇 번째 그림인지, 몸에 맞는 주름 | 얼굴 · 표정 · 머리 · 피부 톤 · 체형 · 자세 · 배경, 원본의 빛과 색온도. 장신구를 더하지 않게 |
| 날씨 · 시간 · 계절 | 조건 하나를 짧게(`make it a foggy early morning`) | 구도 · 물건 자리 · 글자. 그림자와 땅도 같이 바뀌었는지 |
| 글자 번역 | 새 문구를 따옴표로 하나씩 | 자리 · 크기 · 서체 느낌 · 아이콘 · 색. 원문이 남았는지 |
| 스케치 → 실사 | 재질 · 빛 · 환경 | 배치 · 비율 · 원근. 새 물건 · 글자를 더하지 않게 |

- 어긋나면 안 되는 편집은 채도 · 대비 · 화살표 · 라벨까지 이름으로 적는다. 한 화소도 바뀌면 안 되면 합성한다(6절).
- **표시로 짚기** — 비슷한 물건이 여럿이면 6절처럼 사본에 동그라미를 그려 깨끗한 원본과 같이 넣고, 결과에는 표시가 없어야 한다고 적는다. 공식의 마스크 · markup 칸은 앱에 없다.

**여러 장 합치기** — 장마다 말로 이름과 역할(2절), 이어서 무엇을 어디로(`place the lamp from the second reference image on the desk in the first`), 크기 · 원근 · 빛 · 그림자는 바탕 그림에 맞추고 나머지는 그대로.
- **인물을 새 장면에** — 몸 프레이밍 · 시선 · 장면과 닿는 행동은 새로, 얼굴 생김새와 비율은 그대로. 영화 포스터처럼 번들거리면 `an ordinary snapshot, natural colour`.
- **그림체 옮기기** — 가져올 것(팔레트 · 붓 자국 · 선 · 매체)을 이름으로, 그릴 대상은 따로(`only the palette and brushwork of the first reference image, none of its objects`).

**인물 유지** — 기준 그림(`assets.md` 시트)을 먼저 만들고 장면마다 넣는다. 정체를 잠그는 짧은 목록을 **매번 같은 말로** 되풀이한다(`the same grey duffel coat, the same face, proportions and colours; keep her design as it is`). 2절 "다시 묘사하지 않는다"는 새 형용사로 고쳐 쓰지 말라는 뜻이다.

**이어 고치기** — 앱은 대화를 잇지 않는다. 승인한 결과 **한 장**을 첫 레퍼런스로 넣고, 한 가지만 시키고, 지킬 것을 다시 적는다("아까처럼"은 통하지 않는다). 2절의 되먹이지 말라는 말은 여러 장을 쌓지 말라는 뜻이다. 판마다 원본과 나란히 보고, 흘러갔으면 마지막 승인본으로. 피부가 뭉개지면 6절대로.

**누끼 · 투명** — `openai_bg_transparent: true` **와 본문 둘 다**: `isolate the bottle on a fully transparent background, clean edges, no halo, no shadow`. 모양 · 라벨은 그대로라고 적고, 이어 고칠 때마다 투명 유지를 다시 적는다. 체커보드가 그려진 것은 투명이 아니다 — 머리카락 · 유리 · 가장자리의 알파를 본다.

**모델마다**

| 모델 | 성격 | 다른 점 |
|---|---|---|
| 2.6 Sunburst | 세밀 · 배치 · 정밀 편집 — 기본 | `complexity` · 투명 · GIF · SVG, 품질 max 까지 |
| 2.6 Flare | 빠른 반복 | 칸은 위와 같다 |
| 2.5 Sunburst · Flare | 이전 결과와 맞출 때. Flare 는 gpt-image-2 수준에 빠르고 Sunburst 는 그 위 | `complexity` · GIF · SVG 없음. 2560×1440 보다 큰 크기는 실험 단계(공식) |
| gpt-image-2 | 옛 모델 | 품질 high 까지, 앱에 투명 없음 |

`quality` 는 모자라면 올리고, 되면 한 단계 낮춰도 같은지 본다 — 높다고 늘 낫지 않고 같은 이름이라도 모델마다 다르다. 비우면 4K · max 로 나가니 적는다.

**흔한 실패**

| 증상 | 고치기 |
|---|---|
| 글자가 틀리거나 두 번 나온다 | 따옴표 + `exactly once` + 철자 하나씩, `quality` 올리기 |
| 라벨과 선이 어긋난다 | 관계를 문장으로(`an arrow from the pump to the tank`), `complexity` high |
| 안 시킨 곳이 바뀐다 | `complexity` low, 지킬 것 늘리기, 그래도면 합성 |
| 붙인 티가 난다 | 광원 방향 · 색온도 · 크기 · 접지 그림자 |
| UI 가 컨셉 그림 같다 | 컨셉 말을 빼고 실제 버튼 글 · 데이터 |

**받은 뒤** — ① 글자와 라벨 관계 ② 얼굴 · 제품 모양 · 로고 ③ 시킨 것만 바뀌었나(원본과 나란히) ④ 투명이면 알파.

`{"name": "cafe_board_edit", "model": "gpt-image-2.6-sunburst", "resolution": "2K", "aspect": "auto", "quality": "high", "complexity": "low", "refs": [{"path": "C:/…/cafe.png", "why": "the photo being edited — everything except the menu board stays"}], "prompt": "Edit the first reference image, the café photo. Change only …"}`

## 16. Nano Banana 로 쓸 때 — 구글 공식 프롬프트 가이드 요약

근거: `official:nano-banana`(틀 · 예시 · 한계)와 구글 원문의 투명 · 오려내기 · 레퍼런스 절. 부르는 법은 2절, 구도 · 빛 · 피부는 3 · 4절, 시트 틀은 `assets.md`.
Nano Banana 로 그릴 때 위 절과 다르면 이 절을 따른다.

**언제** — 넣은 사진의 얼굴 · 물건을 붙든 채 고칠 때, 공간 플레이트, 일러스트 · 스티커, 누끼, 레퍼런스 여러 장. 글자가 핵심이면 GPT(15절)가 먼저다.

**모델마다**

| 모델 | 쓰는 때 | 다른 점 |
|---|---|---|
| Pro `gemini-3-pro-image` | 복잡한 지시 · 글자 최종본 · 브랜드 맞추기 | 닮음을 지키는 수 인물 5 · 물체 6 · 그림체 3 |
| 3 `gemini-nano-banana-3` | 수정 · 누끼. 구글이 새 작업에 권하는 모델 | **투명 설정은 이 모델만**. 비우면 4K, 8K 는 사용자가 말할 때만. 인물 4 · 물체 10 |
| 2.1 `gemini-nano-banana-2.1` | 빠른 생성 · 편집 | 인물 4 · 물체 10 |
| 2 `gemini-3.1-flash-image` | 빠른 안, 만화 · 콘티 | 512px 가 있다. 인물 4 · 물체 10 |
| 2 Lite `gemini-3.1-flash-lite-image` | 가장 싼 룩 확인 | 1K 만. 여러 레퍼런스 · 이어 고치기에는 맞지 않는다(공식) |
| `gemini-2.5-flash-image` | 옛 모델 — 특별한 이유가 있을 때만 | 1K, 레퍼런스 3장 |

**틀** — 3절 꼴 그대로(샷 → 대상 → 장소 → 빛 → 앵글 · 렌즈), 이어지는 문장으로.
- **구체적으로** — `work clothes` 대신 `a patched canvas apron with brass rivets, flour on the pockets`.
- **쓰임새와 맥락** — 무엇에 쓰고 누가 보는지(`cover art for a children's hospital newsletter`)에 따라 결과가 달라진다.
- **요소가 많으면 차례로** — `First, … Then, in the foreground, … Finally, …` 로 배경 → 앞 → 주인공.
- **빼고 싶은 것은 상태로** — `a quiet lane, every shutter closed`.

**새로 그리기**
- **일러스트 · 스티커** — 그림체 + 대상(소품 · 동작) + 선(`bold even outlines`) + 음영(`two-tone shading`) + 팔레트 + 배경. 배경이 투명한 새 그림은 GPT 나 Seedream 5.5 의 투명 설정으로 그린다(1절). 3 의 투명 설정은 있는 그림을 오려 낼 때, 또는 사용자가 3 을 말했을 때만.
- **제품 사진** — 제품(재질 · 색) · 놓인 면 · 조명과 **그 목적**(`one large overhead softbox to keep the rim soft`) · 앵글과 **보여 줄 곳** · 초점을 맞출 세부 하나.
- **여백 디자인** — 대상 하나를 한쪽 구석에, 나머지는 한 색의 넓은 빈 면(`the rest is an even, empty sand-coloured field`). 글은 디자인 툴에서 얹는다.
- **글자 · 로고** — **문구를 먼저 확정**한 뒤 그 글로 그림을 시킨다(공식). 따옴표 문구 + 서체의 느낌 + 전체 디자인 + 색. 최종본은 Pro. 작은 글자와 도표 숫자는 약하다(1절). 넣을 글자는 한국어도 된다 — 받은 뒤 한 글자씩.
  예: `A folded paper menu lying on a dark wood table. The headline text "오늘의 국수" sits at the top in a hand-brushed Korean script, below it three short dish names in a plain clean sans-serif: "온국수", "비빔국수", "콩국수". Ink black on warm white paper, one red stamp in the corner.`
- **인포그래픽** — 읽는 사람 + 빗대는 방식(`laid out like a subway map`) + 들어갈 항목. 라벨 · 숫자 쓰는 법은 15절.
- **만화 · 콘티** — 칸 수 + 그림체 + 장면, 인물은 레퍼런스로. 칸마다 보이는 사건 하나(15절). 공식은 Pro 와 2 를 권한다.
- **요즘 일 · 사실** — 검색이 앱에 없다. 날짜 · 경기 결과 · 제품 모습은 먼저 확인해 글이나 그림으로 넣는다. 찾아보고 그려야 하면 FLUX(11절).

**고치기** — 고칠 그림을 첫 장으로. 원본의 그림체 · 빛 · 원근은 모델이 맞추니 **바꿀 것과 어떻게 어울려야 하는지**를 적는다. 꼴은 `assets.md` "고칠 때".
- **더하기 · 빼기** — `Add a small brass bell to the door, hanging from its own hook and lit by the same window light.` 뺄 때는 빈자리에 무엇이 보일지도.
- **한 곳만** — `Change only the rug to a flat-woven blue one. Keep everything else exactly the same, including the toys lying on it.` 바뀌는 것 위나 옆에 붙은 물건까지 이름으로 남긴다.
- **그림체 바꾸기** — 사진 전체를 다른 그림체로: 구도와 물건 자리는 그대로, 그림체는 붓질 · 선 · 색으로 풀어 쓴다(작가 이름 대신).
- **스케치 → 완성** — 스케치에서 지킬 선 · 비율과 새로 더할 재질 · 빛 · 장소를 나눠 적는다.
- **날씨 · 옷 · 글자 번역 · 지우기** — 지킬 것을 이름으로 적는다. 날씨 · 시간은 구도 · 물건 자리 · 글자(그림자와 땅도 같이 바뀌었는지 본다) / 옷은 얼굴 · 표정 · 머리 · 피부 톤 · 체형 · 자세 · 배경, 장신구를 더하지 않게 / 글자 번역은 자리 · 크기 · 서체 느낌 · 색 / 지우기는 사람 · 자세 · 빛 · 구도, 빈자리 배경이 이어지는지.

**얼굴 · 로고 지키기** — 남아야 할 특징을 **그 그림에 보이는 대로** 자세히 적는다(`the woman with short grey hair and round tortoiseshell glasses; her face stays completely unchanged`). 2절 "다시 묘사하지 않는다"는 그림에 없는 말을 보태지 말라는 뜻이다. 로고는 따로 한 장, 재질을 따르게(`printed on the canvas, bending with its folds`).

**여러 장 합치기** — `the … from the first image` + `the … from the second image` + 마지막 장면 한 문장. 빛과 그림자는 그 장소에 맞추라고 적는다.
예: `Seat the woman from the first image on the green bench from the second image, in the station hall from the third image. Medium-wide shot, her face and hair exactly as in the first image. The hall's overhead daylight falls on her and the bench alike, with soft shadows on the tiled floor.`
- 옷 입히기는 옷 한 장 + 사람 한 장 + 샷 크기 + 장소의 빛. 단체 사진은 사람마다 한 장씩, 위 표의 인물 수 안에서.
- 여러 장이면 비율을 적는다 — `auto` 가 어느 장을 따르는지 공식에 없다.

**여러 각도 · 자세** — 기본은 시트 한 장(`assets.md`). 각도를 따로 뽑으면 한 작업에 각도 하나(`the same man against plain white, left profile`), 원본을 첫 장에 두고 **고른** 각도 그림을 같이 넣어 다음 각도로 간다. 어려운 자세는 자세 그림을 한 장 더 — why 에 `pose only`.

**이어 고치기** — 공식은 대화로 고치라고 하지만 앱은 작업마다 따로다. 승인한 결과 한 장을 첫 레퍼런스로 넣고 `Keep everything the same, but …` 로 하나만 시킨다. 길어지면 인물이 흘러간다(1절) — 원본과 나란히 보고 마지막 승인본으로 돌아간다.

**투명 · 누끼 — 3 만**(`openai_bg_transparent: true`)
- **본문에는 대상만.** 배경은 말하지 않거나 `isolated on a transparent background` 한마디. 흰 · 검은 · 단색 배경이라고 쓰면 가장자리에 테가 남고, 체커보드라는 말을 쓰면 무늬가 그려진다. 부정문으로도 쓰지 않는다.
- 가장자리는 `crisp silhouette, no outline, no glow, no drop shadow`. 유리 · 연기 · 그림자는 재질과 반투명을 같이(`a smoked-glass vase, semi-transparent in the alpha channel`) — 굴절은 알파에 담기지 않으니 놓을 배경과 비슷한 빛으로 뽑는다.
- **오려내기** — 남길 것 하나를 정확히 + 원본에 다시 얹을 거면 `at its original position and scale`, 카탈로그 · 아이콘이면 `centred with even margins`. 비슷한 것이 여럿이면 깨끗한 원본을 첫 장, 빨간 상자를 그린 사본을 둘째 장으로 — 표시가 묻어나지 않는다. 본문: `Cut out the bottle marked in the second image, taken from the clean first image; leave the red mark out.`
- **투명 PNG 고치기** — 그 PNG 를 넣고 재질 · 색만, `keep the silhouette and transparency intact`. 투명 설정은 켠 채로. 장면에 놓을 때는 끄고 **놓을 배경을 또렷이 적는다** — 앱은 끄면 `auto` 로 보내서 넣은 그림이 투명하면 결과도 투명할 수 있다. 받은 파일의 알파를 본다.
- **알파 보기** — RGBA 파일이라도 전부 255 면 불투명이다. 빈 곳에 1~5 가 남으니 16 아래는 빈 곳으로 본다.
- **투명으로 시켰는데 알파가 없으면** — ① 견적 줄에 '투명 배경'이 있었는지, 모델이 그 설정이 있는 것(3 · GPT · Seedream 5.5)인지 본다. 빠졌으면 켜서 다시. ② 켰는데도 없으면 본문에서 배경 말을 다 빼고 `isolated on a transparent background` 만 남겨 한 번 더 — 값이 또 나가니 먼저 묻는다. ③ 그래도 없으면 편집 툴에서 딴다고 알린다. 다른 프로그램으로 몰래 따서 '됐다'고 하지 않는다.
- **레이어 나누기는 앱에 없다** — 물건을 지운 배경 한 장과 물건마다 누끼 한 장을 따로 뽑아 쌓는다. 배경은 전체가 다시 그려지니 원본 화소가 필요하면 지운 자리만 합성한다.

**앱 칸** — 품질 칸 · custom 크기가 없고 생각 단계는 앱이 정한다. 장수는 `count` 로 — 본문에 "세 장"이라고 써도 안 지켜질 수 있다. 픽셀이 UHD 와 다르다(3 의 16:9 4K = 5440×3060) — 원본에 합성할 때 크기를 맞춘다. 레퍼런스 없이 비율을 비우면 정사각. 모든 결과에 구글의 SynthID 표식이 들어간다. 마스크 · 업스케일 · 편집되는 SVG · 영상 넣기는 앱에 없다(SVG 는 9 · 12절).

**흔한 실패**

| 증상 | 고치기 |
|---|---|
| 한 장인데 여러 방향 시트로 나온다 | 3절 `One single photograph, a single composition:` |
| 피부가 플라스틱 같다 | 4절 필름 그레인 · 피부 질감 |
| 더한 물건이 떠 보인다 | 닿는 곳 · 같은 광원 · 그림자를 적는다 |
| 얼굴이 달라졌다 | 보이는 특징을 적고 한 번에 하나, 원본에서 다시 |
| 누끼에 흰 테가 있다 | 본문의 배경 말을 지운다 |
| 글자가 틀린다 | 문구를 줄이고 먼저 확정, Pro 로. 안 되면 GPT |

`{"name": "boot_cutout", "model": "gemini-nano-banana-3", "resolution": "2K", "aspect": "auto", "openai_bg_transparent": true, "refs": [{"path": "C:/…/shelf.png", "why": "the left boot only — the shelf and other shoes are left out"}], "prompt": "Extract only the left leather boot from the first image …"}`
