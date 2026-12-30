# 시댄스 프롬프트 쓰는 법 — 감독처럼, 보이는 것만, 모순 없이

시댄스(2.0 · 2.5 · 2.6) 영상 프롬프트의 **사내 기본 형식** — 사용자가 따로 말하지 않았을 때 쓴다. 공식 템플릿만 따라 쓴 프롬프트는 카메라·렌즈·빛이 비어 화면이
덤덤했고, 레퍼런스 그림을 카메라 구도로 착각했다(사용자 지적 10/14 — "멀티모달 이해가 딸린다, 외주 프롬프트와 품질 차이가 너무 크다").
그래서 시댄스는 이 형식으로 **자세하고 정성스럽게** 쓴다. 5초 한 컷도 블록을 채우면 보통 2,500~6,000자다 — 짧게 줄이지 않는다.
**Gemini Omni(구글)는 19절** — 짧은 문장으로, 이 형식 · 블록은 쓰지 않는다. **FLUX Video 는 17절 · Muse Video 는 18절** — 앱 모델 목록에 있으면 앱으로(26.12.2501~ · 그 회사 키가 있는 팀만 보인다), 없으면 프롬프트만 써 준다. **해피완(HappyWan · 알리바바)은 13절**이 먼저다 — 틀은 공식 4단, 영어 본문 · 감독의 연출 · 레퍼런스 따지기는 이 문서 그대로. **MiniMax(H3 · H3 Highspeed)는 14절** — 틀은 공식 스킬 구조(세 칸 · 레퍼런스 여섯 칸), 연출은 이 문서 그대로. **시댄스 2.6 은 16절** — 틀은 2.5 그대로, 다른 점(480p 없음 · 초안 없음)만.

**읽을 곳 — 이 문서는 길다. 다 읽지 않고 쓸 모델의 줄만 읽는다.** **프리윌 도구가 있으면 이 표 대신 `freewill_models(model, guide="need")`** — 필요한 절만, 이미 준 절은 빼고 온다. 없을 때는 `freewill_guide` 로 받으면 '부분'(part) 번호로, 파일로 읽으면 `## 13.` 처럼 절 제목을 찾아 그 절만. 받은 글 끝의 "끝까지 읽는다"보다 이 표가 먼저다.

| 쓸 모델 | 읽을 절 | 부분(part) |
|---|---|---|
| 시댄스 2.5 · 2.5 Flash · 2.0 | 0~12절 | 1 · 2 |
| 시댄스 2.6 | 0~12절 + 16절 | 1 · 2 · 4 |
| 해피완 | 0~2 · 4~8절(8-0 표) · 11 · 12절 + 13절 | 1 · 2 · 3 |
| MiniMax | 0~2 · 4~8절(8-0 표) · 11 · 12절 + 14절 | 1 · 2 · 3 |
| 클링 | 0~2 · 4~8절(8-0 표) · 11 · 12절 + 15절 | 1 · 2 · 3 · 4 |
| FLUX 비디오 | 0~2 · 4~8절(8-0 표) · 11 · 12절 + 17절 | 1 · 2 · 4 · 5 |
| Muse 비디오 | 0~2 · 4~8절(8-0 표) · 11 · 12절 + 17절 앞머리 '공통' + 18절 | 1 · 2 · 4 · 5 |
| Gemini Omni | 0~2 · 4~8절(8-0 표) · 11 · 12절 + 19절 | 1 · 2 · 5 |
| 여러 모델 비교 | 0~8절 · 8-10 + 견줄 모델마다 그 절 | 1 · 2 + 그 모델의 부분 |

## 0. 무엇이 먼저인가

1. 사용자 지시 — 개인 스킬("CINEDANCE 로"), 붙여 준 프롬프트, 다른 형식("공식 템플릿으로", "짧게")을 말하면 **그대로 따르고**, 이 문서는
   그 스킬이 다루지 않는 빈 곳에만 쓴다. 그렇게 보낼 때는 jobs.json 에 `"user_format": true`(`house-rules.md` 6)
2. 앱에 맞춘 규칙(아래) — 영어 본문, 레퍼런스 표기 `[Image N]`·`[Video N]`·`[Audio N]`, 엘리먼트 `@{이름}`, 첫·끝 프레임은
   refs 의 role, 비율·길이·해상도·개수·오디오는 설정으로(본문에 쓰지 않음), **소수 초 금지**
3. **이 문서** — 형식·밀도·연출, **`references/seedance-quality.md`** — 그 블록 안에 실패를 막으려고 쓸 것(연기·대사·카메라·빛·여러 컷·증상표),
   그리고 `references/prompt-logic.md` 논리 점검
4. 공식 `official:sd25-pe/<mode>`(2.0 은 `official:sd2-pe`) — 그 모드가 무엇을 받고 무엇을 잠그는지, 표기(대사 `{ }`·효과음 `< >`·
   음악 `( )`), 편집·연장이 잠그는 값. 모드마다 쓰는 법은 8절에 다 있다 — 공식은 확인용이다. **단, 공식의 "사용자가 말하지 않은 스타일·카메라·소리는 지어내지 말라"는 따르지 않는다** — 카메라·렌즈·
   빛·색·연기는 감독으로서 정해 쓴다. 사용자가 정한 인물·사건·대사·결말·개수는 바꾸지 않는다.

### 앱에 맞춘 규칙 — 공식 문서와 부딪히면 이게 먼저

공식 문서는 각 회사 자기 환경 기준이라 우리 앱과 다른 곳이 있다. 보내기 전 확인(견적 · dry-run)이 1~3 · 6 을 점검하고, 걸리면 보내지 않는다("프롬프트를 고칠 것").

1. **본문은 영어.** 공식의 "Match the user's output language"(해피완의 "사용자 언어로"도)는 따르지 않는다. 대사 · 화면 속 글자만 그 언어 그대로 쓴다. **감싸는 표시는 모델마다 다르다** —
   시댄스 대사는 `{ }`(`She whispers {괜찮아} in Korean.`) · 시댄스 화면 자막은 `【 】`(장면 속 간판 · 라벨 글자는 따옴표 — 정확해야 하면 글자 그림을 넣는다) · MiniMax 대사는 `<d>`(14절) · 그 밖 모델의 대사와 글자는 따옴표. 사용자가 읽을 한국어는 확인 카드 요약에 쓴다.
   사용자가 한국어 프롬프트를 원할 때만 작업에 `"prompt_language": "ko"`.
2. **레퍼런스는 앱 표기로** — `[Image N]` · `[Video N]` · `[Audio N]`(대괄호, 띄어 씀). 번호는 refs 에 넘긴 순서대로 종류별로 센다. 공식의 `@Image1` · `@image_1` 은 이것으로 바꿔 쓴다. 어셋 라이브러리 엘리먼트는 `@{이름}`(레퍼런스→영상 · 영상 편집 · 2.5 연장).
   HappyWan · 클링도 같은 표기다(앱이 그 회사 표기로 바꿔 보낸다). MiniMax 는 `<Picture N>` · `<Video N>` · `<Audio N>`(14절).
3. **모드마다 묶는 법이 다르다** — 첫 · 끝 프레임은 refs 의 `role` 로 묶이니 본문에 `[Image N]` 을 쓰지 않는다. 레퍼런스→영상은 대상마다 한 줄. 편집 · 연장은 원본 하나를 첫 문장에서 `[Video N]` 으로 지목한다(Omni 는 "the source video").
   모드마다 쓰는 법은 8절, 시댄스가 아니면 그 모델 절. 한눈에 보는 표는 `app-rules.md` '모드별 바인딩'.
4. **"이 그림으로" 는 두 가지다** — 그 그림이 첫 장면 그대로면 첫 프레임, 그림 속 인물 · 대상을 따라 새 장면이면 레퍼런스→영상. 애매하면 선택지로 묻는다(그림 장수로 정하지 않는다).
5. **파라미터는 본문에 쓰지 않는다** — 비율 · 길이 · 해상도 · 개수 · 오디오는 설정으로 넘긴다. 앱 쪽 제약(해상도 · 레퍼런스 수 · 모드별 고정값)은 공식 문서가 아니라 `freewill_models(model)` 사양 · `app-rules.md` 를 따른다.
6. **여러 컷도 한 컷씩 그 장면 내용으로 쓴다 — 프롬프트를 코드 틀로 찍어내지 않는다.** 공통 문장을 끼워 넣거나 정규식으로 한꺼번에 바꾸면 장면별 목표 · 끝 상태가 빠지고 "architecture or furniture" 같은 틀 문구가 남는다.
   장면마다 목표(주 대상 · 주 사건), 레퍼런스 역할(시트면 "배경 · 패널 배치는 쓰지 않음"까지), 첫 · 끝 프레임, 대사가 없으면 대사 없음 줄을 그 장면 내용으로 채운다(시댄스는 3절의 문장 · 다른 모델은 그 모델 절의 소리 쓰는 법 — MiniMax 는 `<d>` 없이 들리는 소리만, FLUX 는 소리 나는 것만 적는다).

### 쓰기 전에 — 확정 에셋 · 연출 기준

- **확정 에셋부터 찾는다** — 시퀀스 · 프롬프트를 짜기 전에 그 작업의 확정본을 먼저 본다: 프로젝트 폴더 `01_assets` 의 OK(보류 · 탈락 말고), 앱 어셋 라이브러리 엘리먼트(`collections.list`), 작업 페이지 기록.
  확정본이 있는데 옛 판 · 기억 · 추측으로 쓰지 않는다. 없으면 에셋부터 만들지 묻는다.
- **연출 기준을 한 줄씩 정한다** — 정해 두면 판마다 무엇을 고칠지 빨리 정해진다: 카메라(늘 움직이나 · 고정 컷을 어디에), 슬로(쓰는 곳), 샷 크기(풀샷 · 인서트 · 단독샷의 비율), 반응 컷 길이, 표정 · 렌즈 응시.
  사용자가 정한 게 없으면 확인 카드에 한 줄로 제안해 정하고, 작업 페이지 기록과 작업 설정에 남긴다. 이 팀이 쓴 예: 카메라는 늘 움직임 · 슬로는 결정적 순간 한 곳 · 풀샷보다 인서트와 단독샷 · 반응 컷은 짧게 · 웃음과 렌즈 응시는 뺌.

## 1. 다섯 가지 원칙

1. **보이는 것을 쓴다.** "긴장감", "시네마틱", "에픽" 같은 말은 그림이 되지 않는다. 화면에서 보이고 잴 수 있는 것으로 바꾼다.
   - tense → `He stops mid-step. His right hand closes slowly into a fist. The only light rakes in from screen-left and leaves half his face dark.`
   - epic car shot → `Low tracking shot level with the front wheel as the car takes a wet curve at 60 km/h, spray fanning off the tyres, the camera buffeting.`
2. **그림은 생김새, 글은 사건과 구도.** 레퍼런스 그림은 누가·무엇이·어떤 재질·어떤 빛인지를 맡는다. 카메라가 어디서 어느 렌즈로 무엇을
   보는지, 무엇이 일어나는지는 글이 정한다. 그림의 구도를 그대로 써야 하면 레퍼런스가 아니라 **첫 프레임 모드**다.
   예외는 다섯 — 첫·끝 그림 고정 문장 · 키프레임 여러 장 · 콘티 격자 · 블로킹 맵 · 사진 묶음(8-4 ⑧). 그림이 자리와 순서를 맡는다고 역할 줄에서 밝히고 8-4 의 문장으로 쓴다.
3. **시간 안에 들어가게.** 5초에는 사건 하나. 사건을 더 넣으면 전부 반쯤 되다 만다(5절).
4. **모순 없이.** 그 카메라 자리·렌즈·순간에 실제로 보이는 것만 쓴다 — 클로즈업에 발, 뒷모습에 표정, 탑다운에 벽면을 쓰지 않는다.
   보내기 전 `references/prompt-logic.md` 대로 점검한다.
5. **원하는 상태를 긍정형으로만.** 막고 싶은 실패 대신 그 자리에 있어야 할 상태를 쓴다 — `does not fall backward` → `stays upright, feet planted`,
   `no flat front light` → `faces stay in deep side shadow`, `no handheld float, no zoom, no cut` → `smooth and motorised on one steady path,
   one field of view, one continuous shot`. 쓴 말이 그림을 부르고 금지문도 그 말을 부른다(사용자 로컬 스킬 기준, 10/26 — `seedance-quality.md` 1절 6).
   정해진 문구 넷만 그대로 둔다 — 대사 없음 줄(공식), 무음 문장(`seedance-quality.md` 3절), 연기의 프레임 테스트(같은 문서 2절), 연장의 '같은 대상 하나'(8-7).

## 2. 레퍼런스 — 역할을 범위로 묶는다 (레퍼런스→영상)

**인물·장소·소품은 어셋 라이브러리 엘리먼트 `@{이름}` 으로 부르는 게 기본이다**(send-seedance 0단계 — 등록·연결 방법).
한 번 등록하면 컷·작업이 바뀌어도 같은 이름으로 다시 부르고, 번호가 섞이지 않으며, 앱이 그 엘리먼트의 그림(시트·여러 방향)을 알아서 붙인다.
그림 파일 `[Image N]` 은 그 컷에만 한 번 쓰는 그림(구도 참고·블로킹 맵·이번 한 편에만 나오는 인물 사진), 빠른 시험, 엘리먼트가 안 되는 모드일 때만 — 줄 쓰는 법은 같다.

**레퍼런스 개수 한도는 이 PC 앱의 모드 표(`freewill_models(model)` · 도구가 없으면 설명서 `--manual`)가 정답이다.** 시댄스 2.5 레퍼런스→영상은 **이미지 30 · 영상 10 · 오디오 10**
(26.10.2002 설명서). "9장까지"는 시댄스 2.0 기준이다 — 공식 · Higgsfield 문서나 기억으로 한도를 말하지 않는다(사용자 10/20 "이렇게 얘기를 왜 하지? 아니잖아").
엘리먼트 `@{이름}` 은 그 엘리먼트에 등록된 그림 수만큼 이미지 한도를 쓴다. 그래서 인물이 많으면 엘리먼트마다 그림 수를 더해 30 안에 드는지 본다
(`collections.list` 의 이미지 수). 다만 한 화면에 사람이 많을 때 막히는 건 한도가 아니라 품질이다 — 번호 · 얼굴이 섞인다. 사람 수를 줄이거나
CUT 을 나눠 그 CUT 에 나오는 사람만 부른다(`seedance-quality.md`).

실제 사람 사진 · 목소리를 넣으면 본인이 이 작업에 쓰도록 동의한 것인지 확인 카드에서 한 번 확인한다(아이는 보호자 동의까지).

레퍼런스마다 한 줄: **무엇인지 + 그 그림에서 쓸 것 + (시트면) 배경·칸·글자는 배치일 뿐 + 개수.**

| 종류 | 그림이 맡는 것 | 글이 맡는 것 |
|---|---|---|
| 인물 시트 | 얼굴·체형·머리·옷 | 지금 상태·자세·위치·연기 |
| 장소(여러 방향 그림) | 재질·표면·배치·빛의 성질 | 카메라 자리·화각·컷마다 보이는 쪽 |
| 소품·탈것 시트 | 모양·재질·색·글자 | 이 컷의 상태·방향·쥔 손 |
| 영상 레퍼런스 | 정한 것만(움직임·카메라 움직임·리듬 중) | 나머지 전부 |

```
@{hero_mina} is Mina, a Korean woman in her early thirties, slim, chin-length black bob, navy trench coat over a white shirt. Use only her face, hair and wardrobe from the sheet's front full-body panel; the sheet's grey backdrop and panel layout are layout only. 100% matches the reference.
@{loc_carpark} is the underground car park plate: board-marked concrete, pale green epoxy floor, square columns with striped corner guards, fluorescent tubes. Use only its empty architecture — geography, materials, colour and light; the framing of every shot comes from the text below.
@{prop_dashcam} is the dashboard camera: matte black body, one round lens in a gunmetal ring, a slim windshield mount. Exactly one camera exists in the frame; the sheet's views and dividing line are layout only. 100% matches the reference.
[Video 1] supplies only the camera move — a slow handheld walk-in; people, clothing and location all come from the other references.
The references supply identity, materials, colour and light; the shot sizes, camera positions and timing written here supply the framing.
```
(여기서 `[Video 1]` 은 이 컷에만 쓰는 움직임 참고라 파일로 붙였다 — 엘리먼트와 섞어 써도 된다.)

- **쓸 것만 범위로 묶는다** — `@{loc_workshop} supplies only its empty architecture: the workbench and the window light.`
  그림에 새어 나올 수 있는 것(다른 사람, 시트의 회색 배경·칸, 마네킹)은 그 줄에서 바로 범위 밖에 둔다 — 금지문 대신 `the sheet's grey backdrop and
  panels are layout only`, `people, clothing and location come from the other references` 처럼(1절 5).
- **충실도를 같이** — 그대로(face, build, wardrobe 전부) / 일부만(`the jacket and the scar; hairstyle may change`) /
  다른 대상에 옮기기(`apply this fabric's weave to Mina's coat only` — 옮겨 갈 대상을 꼭 이름으로) / 느낌만(색·분위기).
- **동작·컷 문장에서는 `@{이름}`·`[Image N]` 대신 사람 이름 + 눈에 보이는 특징 하나로** — `Mina, in the navy trench coat, crosses to the door.`
  핸들을 문장 주어로 쓰면 같은 인물이 둘로 나오기 쉽다(시댄스 2.5). 핸들은 ACTIVE REFERENCES 의 역할 줄에만 한 번씩.
  2.0 계열은 거꾸로다 — 동작 문장에서도 `the woman in [Image 1]` 처럼 표기 + 명사로 부른다(8-9).
- 인물 외모 글은 짧게 — 나이·역할·체형, 지금 상태, 꼭 살아야 할 특징 한두 개. 긴 외모 글은 그림과 싸운다. 작은 글자·로고·색처럼
  빠지기 쉬운 건 글로도 한 번 적는다.
- **그림에 보이는 것과 이야기를 섞지 않는다** — 그림에서는 보이는 것(얼굴 · 머리 · 옷 · 재질)만 가져오고, 이름 · 나이 · 직업 · 관계는 사용자 말에서 가져온다. 사용자가 '여자' 라고만 했으면 `the woman in the yellow raincoat` 처럼
  보이는 특징으로 부른다. 옷 · 자세를 보고 무용수 · 배우 · 직원이라고 바꿔 부르지 않는다. 직급 · 호칭도 생김새로 옮기지 않는다(사장이라고 나이 들고 위압적으로 쓰지 않는다).
- **레퍼런스가 많으면 다섯 단계로** — ① 대상마다 한 줄씩(`[Image 1] … [Image 4] define four characters` 처럼 한 줄에 묶지 않는다 — 엘리먼트면 이름이 이미 하나씩이다)
  ② 종류별로 묶기(인물 · 소품 · 장소 · 움직임·소리) + `Each character keeps their own appearance, position and dialogue throughout.`
  ③ 여러 컷에 나오는 인물은 프로필 한 덩어리(옷 = 어느 그림, 늘 드는 소품, 나오는 장소) ④ 컷마다 그 컷에 쓰는 것만 다시 고르기
  ⑤ 소품은 한 사람 것(`belongs only to Mina`), 인원·옷·방향이 컷마다 같은지 확인.
- **그 컷에 안 나오는 대상의 그림은 넣지 않는다** — 넣으면 모델이 화면에 억지로 넣는다. 여러 컷이면 컷 문단에서 그 컷에 나오는 것만 부른다.
- **레퍼런스(그림 · 영상 · 소리)는 넣을 때마다 따져 본다 — 생각 없이 넣지 않는다**(사용자 10/20 "넣을 때 고민하라는 것 — 생각 없이 넣지 말고",
  "방해되는 건 넣으면 안 됨"). 개수를 줄이라는 게 아니라 한 개마다:
  ① 가져올 것(얼굴 · 옷 · 공간 · 소품 · 첫 프레임 · 움직임 · 카메라 · 소리)
  ② 같이 끌려올 것과 막는 법 — 그림: 다른 인물이 있는 장소 사진 · 글자 · 그림체가 다른 참고 · 다른 컷 구도의 스틸 · 생성물의 뭉개짐.
     **영상 레퍼런스는 움직임 · 카메라 · 속도 · 컷 리듬 · 소리까지 통째로 따라온다** — 그걸 원할 때만, 필요한 구간만 잘라 넣고 무엇만 따를지 글로 못 박는다
     (`follow only [Video 1]'s camera path; the subject and the cut timing come from the text`).
     그 영상이 이미 정확히 보여 주는 동작은 글로 다시 풀어 쓰지 않는다 — 물려받을 것만 적는다. 두 번 쓰면 글과 영상이 부딪힌다.
  ③ 다른 길 — 다시 쓰는 인물 · 장소 · 소품은 엘리먼트 @{이름}, 분위기 · 빛 · 재질은 글로.
  따져 보니 필요한데 빠진 것은 넣는다. 생성물(앞 영상의 프레임 · 앞에서 만든 장면 그림)은 다시 넣지 않는다 — 깨끗한 원본 시트 · 플레이트에서.
  이건 **생김새 레퍼런스** 이야기다. 첫 · 끝 프레임으로 쓰는 프레임(이어 찍기 · 사이 잇기 · 고쳐 다시, 8-10)은 넣어야 맞다 — 그때도 생김새는 원본 엘리먼트로 잡는다.
  jobs.json refs 는 `{"path", "role"?, "why"}` — why 에 ①과 ②의 대처를 한 줄로(없으면 보내기 스크립트가 멈춤). 보내기 전에 작업 페이지 '보낼 것'에 그림과 why 가 뜬다.
- 같은 대상의 여러 그림(소품 · 캐릭터 6면 시트)은 하나로 묶고 개수를 잠근다 — `jointly define one …`, `exactly one … throughout`.
- **공간은 메인 플레이트 한 장이 기본이다**(사용자 10/14 "배경 에셋은 하나만 있어도 되는데") — 여러 방향은 소품 · 캐릭터 이야기다.
  역방향 컷(숏 / 리버스)이 정말 있으면 그 방향 플레이트를 따로 엘리먼트로 두고(`loc_room` · `loc_room_reverse`) 그 컷에서 카메라가 보는 쪽만 부른다
  (`seedance-quality.md` 5절 — 180° 축).
- 그림의 구도를 따르라고 쓰지 않는다 — `matching the camera position of [Image 1]` 같은 문장은 다른 컷까지 그 구도로 끌고 가거나 무시된다(클링 · 해피완은 예외 — 구도 레퍼런스를 공식으로 받는다, 15 · 13절). 그림이 자리 · 순서를 맡아야 하는 다섯 경우(첫·끝 그림 고정 · 키프레임 · 콘티 격자 · 블로킹 맵 · 사진 묶음)만 8-4 의 문장으로 쓴다.

## 3. 형식 — 블록 순서

필요한 블록만 쓴다. 통제가 필요한 곳(첫 프레임·위치·시선·소품·렌즈·빛·타이밍)은 촘촘하게, 아닌 곳은 짧게. 길이는 장식 형용사가 아니라
**수치·위치·방향**으로 늘린다.

```
SCENE CONTEXT
[Format and genre, the core subject and the principal event in one or two sentences; place, time of day, weather; who is where.]

ACTIVE REFERENCES
[One line per reference, scoped by role (section 2), then the hierarchy line.]

DECISIVE RULES
[Only after a render has actually broken the same thing. 1. to 5. at most — one numbered positive line per failure: handedness, screen direction, the one object that carries a colour, the surface that stays blank, the beat the shot ends on. Each line also reappears in POSITIVE LOCKS. All equal, no severity labels.]

LOCATION MAP
[Foreground / midground / background with distances in metres. Where the camera stands, which side the light comes from, the paths subjects move along. With two or more shots: the axis (the line between the people, or the direction of travel), who is screen-left and screen-right, and the side of the line every shot stays on.]

FIRST FRAME / BLOCKING
[The literal first frame: every required subject already in frame, positions as screen x/y %, body facing and gaze, distance to the landmark.]

FORMAT MODE
[One continuous shot; the timed beats below all happen inside it; the camera does not cut on its own. / CUT 1 … CUT 2 … with cuts only at those points. / Whole-second timecodes that tile the runtime: 0–2s, 2–5s.]

OPTICS
[Per shot: shot size in words, field of view in degrees, camera distance and height, lens character. The field of view holds for the whole shot.]

CAMERA
[Per shot: support (locked off / dolly / handheld), ONE move with direction, distance and speed, its motivation, focus behaviour.]

ACTION
[What happens, in order, at the precision the shot needs. Subject motion and camera motion in separate sentences; one action per sentence where control matters.]

FINAL FRAME
[The literal last frame: who or what is where, what is held still, what is still moving.]

PERFORMANCE
[When someone acts: each person on screen gets their acting profile rewritten for this shot, one prose paragraph starting with @{name} (section 11) — what they want, what is in the way, what their body and eyes do about it. One driver for the shot — the breath, the weight or the eye-line — and every change caused by the one before it, a chain rather than a list of beats. When a face or a hand carries the beat, close with the frame test sentence.]

PHYSICS
[Weight, inertia, contact, cloth and hair delay, liquids, particles — cause and effect.]

LIGHTING
[Real sources in the location, direction, colour temperature in Kelvin, exposure and contrast; one white balance per scene.]

COLOR GRADE
[When the look is stylised: palette tied to material + light + role; hex values when a look is set.]

AUDIO
[A speaking character's fixed voice sentence goes verbatim with their line (section 11). <sound effects>, {dialogue}, and music only inside one round-bracket cue — a round bracket anywhere else in the prompt is also read as music, so asides use dashes or commas. Offscreen sources named as offscreen. If nobody speaks: No dialogue or narration; mouths stay closed. No subtitles or on-screen text. With no music either, the silent-piece sentence (seedance-quality section 3) replaces both of those lines; keep only mouths stay closed.]

STYLE
[Overall look in words — photoreal, film texture, real time or slow motion per shot. No director, film or equipment names.]

POSITIVE LOCKS
[The target state for each likely failure, stated positively: counts, positions, screen direction, light, prop states — each stated once. Every DECISIVE RULES line reappears here.]
```

공식 템플릿의 필수 항목은 이 안에 다 들어간다 — 목표 = SCENE CONTEXT 첫 문장, 레퍼런스 역할 = ACTIVE REFERENCES,
시작·끝 = FIRST FRAME·FINAL FRAME, 대사 없음 = AUDIO. 여러 장면을 한꺼번에 쓸 때도 장면마다 처음부터 쓴다 — 틀에 끼워 찍지 않는다.

- **DECISIVE RULES 는 렌더가 실제로 깬 것만 올린다.** 같은 내용이 두 자리에서 두 일을 한다 — 맨 위의 짧은 목록은 모델이 아직 구도를 정하기 전에
  읽고, 맨 끝 POSITIVE LOCKS 는 전체 목록을 나른다. 한 번도 안 깨진 것을 상상으로 올리면 LOCKS 가 하나 더 생길 뿐이고 강조가 사라진다.
  다섯 줄까지, `1.` `2.` 번호를 붙이고, 한 줄에 한 실패(`The phone is in her RIGHT hand and the camera sees only its matte back.`).
  '치명 · 경미' 같은 등급은 붙이지 않는다 — 낮은 등급을 빼도 되는 것으로 읽는다. 자리와 짧은 개수가 무게를 싣는다.
- **AUDIO 의 음악 한 줄 말고는 둥근 괄호를 쓰지 않는다** — 블록 이름 줄의 `(when …)`, 곁말 `(Macro)` · `(segment 3)` 도 음악 표시로 읽힌다
  (`seedance-quality.md` 3절, 보내기 스크립트가 짚는다).
  위 틀의 `[ ]` 설명은 쓰는 사람에게 하는 말이라 본문에 옮기지 않는다.

## 4. 렌즈와 카메라

**샷 크기**는 말로 쓰고(ECU · CU · MCU · MS · FS · WS · EWS — 들어오는 것은 `prompt-logic.md` 1절), **화각**은 도(°)로 쓴다.

| 화각 | 대략 렌즈(35mm 환산) | 쓰임 |
|---|---|---|
| 107° | 14–16mm | 큰 실내·건축, 압도하는 설정 |
| 84° | 20–24mm | 넓은 설정, 여러 명의 동선 |
| 63° | 28–35mm | 관찰·르포, 공간 안의 사람 |
| 47° | 40–50mm | 눈으로 보는 보통 시점 |
| 29° | 75–85mm | 얼굴·대화 단독, 배경 분리 |
| 18° | 100–135mm | 얼굴 클로즈업, 생김새 유지 |
| 12° | 180–200mm | 손·물건 세부, 멀리서 |
| 8° | 300–400mm | 멀리서 지켜보기, 압축된 공기 |

- 이 단계 값만 쓴다(23° 같은 중간값 X). mm 는 본문에 쓰지 않는다.
- **화각만으로 샷 크기가 정해지지 않는다** — 거리와 높이를 같이: `29°, camera 4 m from her at 1.5 m height; the close framing comes from lens reach, not from the camera being near.`
- 렌즈와 내용을 맞춘다 — 와이드는 공간·몸·가까운 물체 과장, 망원은 얼굴·관찰·압축, 접사는 따로 인서트. 한 컷에 섞이면 컷을 나눈다.
- 컷마다 받침(고정·돌리·핸드헬드)과 **움직임 하나**: 방향·거리·속도 — `dollies straight forward 1.5 m at walking pace and settles`. 움직이는 이유를 붙인다(깨달음, 소리 쪽으로).
- 좌우는 카메라 기준. 카메라는 빛의 반대편(그늘 쪽)에 서서 빛이 정면으로 납작하게 맞지 않게.
- **컷이 둘 이상이면 180° · 30° 를 기본으로 지킨다**(연출로 일부러 깰 때만 깨고, 그때는 의도와 넘는 방법을 적는다) — 축을 정해 카메라는 선의 한쪽에,
  컷마다 누가 화면 왼쪽 · 오른쪽이고 어느 쪽을 보는지, 같은 대상을 다시 잡으면 30° 넘게 옮기거나 크기를 한 단계 넘게. `seedance-quality.md` 5절.
- 장비·감독·영화 이름은 쓰지 않는다 — 그 모양을 말로 묘사한다.
- 특수 촬영 기법(관찰 시점 · 중계 화면 · 스네이크 캠 · 친밀한 와이드 · 망원 공기 기둥)은 `seedance-quality.md` 4절,
  극단 화각(8° · 107°)을 여러 컷에 걸쳐 쓸 때의 렌즈 잠금 네 가지는 7절.

## 5. 시간과 컷

| 길이 | 넣을 수 있는 것 |
|---|---|
| 4–5초 | 사건 하나. 원테이크 또는 컷 2개까지 |
| 6–10초 | 사건 하나 + 반응, 컷 2–3 |
| 11–15초 | 짧은 장면 하나, 컷 3–5 |
| 16–30초 | 장면 전체(처음·전환·끝), 컷 5–10 또는 긴 원테이크 |

- **멀티 엘리먼트(인물 · 소품 여럿을 부르는) 장면은 한 덩어리로 뽑는다**(사용자 10/20 "한 컷씩 따로 만들면 더블이 안 맞음 — 20초 호흡을 4초 5초씩
  따로 하지 말 것"). 따로 만든 클립끼리는 인물 · 옷 · 빛이 미세하게 달라 이어지지 않는다. 그래서 한 호흡(장면)은 한 생성으로 뽑고 그 안에서 컷을 나눈다.
  - **길이는 장면이 정한다 — 30초는 기본값이 아니라 상한이다**(사용자 10/20 "묻고 따지지 않고 30초로 만들어요 하는 거 아니지. 씬의 길이를 보고 판단").
    컷마다 실제 동작 시간을 더하고 반응은 짧게 둬서 장면 길이를 잡는다. 늘려 잡으면 남는 초를 모델이 슬로 · 멈춤으로 채운다.
  - 확인 카드에 길이의 근거를 한 줄로 쓴다(예: "17초 = 입장 6 + 토스 1 + 스파이크 2 + 반응 3 + 세리머니 5"). 콘티 · 대본에 초가 있으면 그 초를 따른다.
  - 장면 길이를 가늠할 근거(콘티 초 · 대사 · 음악 구간)가 없으면 묻는다.
  - 나누는 건 장소가 바뀔 때, 장면이 30초를 넘을 때, 사용자가 컷별로 따로 고치겠다고 할 때만. 31~45초를 꼭 한 호흡으로 뽑아야 하면
    HappyWan 계열이 된다(13절 — 그 과금 코드에 있을 때, 사용자에게 물어서).

- 한 컷은 보통 2초 이상 — 박자에 맞춘 뮤직비디오식 편집만 예외(그때는 박자를 적는다).
- 타임코드는 **정수 초**, 0초부터 길이까지 빈틈·겹침 없이: `0–2s … 2–4s … 4–5s`. 컷 경계가 곧 HARD CUT 이다.
- 컷을 정했으면 `Cuts only at the stated points; the camera does not cut on its own.`
- 사용자가 말한 컷 번호는 이름이다 — `Shot 45` · '45번 컷' 을 `45°` 앵글로 옮기지 않는다. 각도는 '45도' 라고 했을 때만.
- 그 시간에 실제로 할 수 있는 움직임인가 — 걷기 약 1.4 m/s, 문을 열고 들어오기 2–3초.
- 컷 사이에 유지할 것(컨티뉴이티): 축과 카메라 쪽 · 인물 수 · 위치 · 화면 방향 · 시선 · 쥔 손 · 빛의 방향과 색온도 · 옷 · 소품 상태 — 컷마다 같은 값을 다시 쓴다.

## 6. 연출

- **블로킹은 수치로** — 화면 x/y %, 거리(m·걸음), `within 1 m of the counter, one hand on its edge`. near·beside·around 대신.
- **자리는 움직이지 않는 물건을 기준으로도** — 화면 왼쪽 · 오른쪽만 쓰면 카메라가 돌 때 뒤집힌다. 문 · 탁자 · 차 · 계산대의 안쪽 / 바깥쪽 · 앞 / 뒤로 한 번 더 못 박는다:
  `The mechanic stays on the engine side of the open bonnet, facing the driver; the driver waits by the headlight on the far side.`
- **몸 방향과 시선을 따로** — `torso open to screen-left, eyes locked on the door`.
- **첫 프레임에 필요한 대상이 다 있다** — 빈 설정 샷, 늦은 등장은 일부러 원할 때만.
- **소품은 상태로** — 상태(열림·켜짐·젖음), 방향(어느 면이 카메라를 보는지), 쥔 손, 움직일 때 어떻게 되는지.
- **건네기 · 집기 · 놓기는 끝에 누구 것인지까지** — 넘겨준 손은 비고 받은 손에만 있다: `The key is now only in Jun's right hand; Mina's hands are empty.` 안 쓰면 소품이 둘이 되거나 두 사람이 다 쥔다.
- **원인을 먼저 보이고 반응** — 무엇을 보고 표정이 바뀌는 컷은 계기가 먼저 또렷이 보여야 한다. 한 화면에 들어오면 같이 잡고, 떨어져 있으면 시선이나 카메라 이동 하나로 잇는다:
  `The broken cup is in clear view on the floor; only then does the camera tilt up to her face as her smile fades.` 계기를 보여 주기 전에 얼굴로 밀고 들어가지 않는다.
- **다친 척 · 다칠 뻔한 장면은 멀쩡한 상태를 보이게** — 안 쓰면 진짜 상처와 피로 그린다: `The blade passes a hand's width from her; her skin and sleeve stay whole and clean.`
- **여러 명**은 각자 위치·속도·시선·근육으로 보이는 감정 하나·알아볼 버릇 하나, 그리고 순서·간격을 잠그는 한 줄.
- **연기는 감정 이름이 아니라 행동** — 원하는 것(동사)·막는 것·그래서 몸과 눈이 하는 것. `she looks sad` 대신
  `her eyes drop to the cup, her jaw sets, she swallows once before she answers`. 듣는 사람도 반응한다. 절제가 기본.
- **대사**는 `{ }` 안의 말만, 그 사람의 입만 그때 움직인다. 말 앞뒤에 숨 쉴 틈.
- 연기(전술 · 듣기 · 눈 · 미세 표정), 대사 길이와 립싱크, 감정에 맞춘 카메라 질감, 컷 잇기(180° · 30° · 컨티뉴이티), 밤 조명, 여러 인물 · 이어지는 클립은
  `seedance-quality.md` 2–8절에 자세히 있다 — 이 컷에 해당하는 절을 골라 같은 밀도로 쓴다. 싸움 · 격투는 `references/fight-choreography.md`.

## 7. 빛·색·물리·수치

- 빛은 장소에 실제로 있는 광원에서 — 창, 네온, 가로등, 화면. 방향·색온도(K)·세기·대비.
- 색은 재질 + 빛 + 역할로 — `the crimson scarf catching the cold corridor spill`. 정해진 룩이면 헥스 값과 검정·흰색이 어디까지 가는지.
- 물리는 원인 → 결과 — 무게, 관성, 접촉 그림자, 옷·머리의 늦음, 액체의 점성, 입자의 방향.
- 속도는 km/h 또는 m/s, 안개는 % 와 보이는 거리(m), 큰 것은 사람 키에 빗대어.

## 8. 모드별 — 이 절만 보고도 쓴다

모드가 다르면 첫 문장부터 다르다 — 글→영상 글을 편집 · 연장에 그대로 쓰지 않는다. 공식 `sd25-pe` · `sd2-pe` 의 모드별 쓰는 법을 여기로 옮겼다(12/25 공식 원문 전체와
항목별로 대조 — 우리 앱에서 실제로 만들어 확인한 것은 아니다). 2.5 · 2.6 계열 기준이고, 2.0 계열은 맨 끝 '2.0 계열에서 다른 것' 을 먼저 본다.
글→영상 · 첫 프레임 · 첫·끝 · 레퍼런스→영상은 3절 블록에 쓴다(첫 프레임 · 첫·끝은 ACTIVE REFERENCES · LOCATION MAP · FIRST FRAME / BLOCKING 을 빼고 OPTICS · CAMERA · ACTION · FINAL FRAME · PERFORMANCE · AUDIO · POSITIVE LOCKS 만, 여기에 컷 규칙 한 줄과 인원 수 한 줄(`seedance-quality` 1절)을 더한다 — 첫·끝은 8-3 의 첫 문장이 블록보다 앞). 편집 · 연장은 아래 순서의 문장이 먼저고, 블록은 새로 생기는 부분에 필요한 것만 붙인다.

**8-0. 모드 고르기 — 사용자 말에서**

- **원본의 한 곳 · 한 소리만 바꾼다** → 편집. **원본 뒤나 앞에 시간을 더한다** → 연장.
- **원본의 비율이나 길이를 바꾼다**(가로를 세로로, 8초를 15초로) → 편집이 아니다. 편집은 비율 · 길이가 원본에 잠긴다(길이는 0.3초 안팎만 달라짐). 레퍼런스→영상에 원본을
  `[Video 1]` 로 넣고 비율 · 길이는 설정으로 —
  비율: `Generate a new video that follows [Video 1] for its people, place, order of actions, camera and sound. Please note that this is not video editing. The same events run in the same order from the same start to the same end; only the framing is recomposed. Each person speaks the same words at the same moments as in [Video 1].`
  길이: 앞 두 문장은 같고 `… from the same start to the same end; only the pacing opens up — each existing move, reaction and breath takes longer. Each person speaks the same words as in [Video 1].`(줄일 때는 곁가지 동작부터 뺀다)
  컷이 둘 이상이면 뒤에 **원본의 화면 시간표**를 붙인다(이것이 있어야 짧은 컷이 빠지지 않는다) — `0–1s: extreme close-up of the kettle's spout. 1–4s: she crosses the kitchen from left to right. 4–6s: the open window, the curtain lifting.` 본 것만 적는다.
  새 비율에서 사람을 어디에 둘지도 한 줄 — `In the vertical frame she stays in the upper centre; the counter fills the lower third.` 컷이 하나고 가운데 인물뿐이면 다시 만들지 말고 자르는 게 싸고 정확하다.
  말이 없는 원본이면 마지막 문장 대신 대사 없음 줄. `Please note …` 는 공식이 꼭 넣으라는 문장이고, 본문에 edit · modify · convert 를 쓰지 않는다.
- **빠르기만 바꾼다**(배속 · 슬로) → 만들지 않는다. 편집 프로그램이 정확하고 돈이 안 든다. 아직 안 만든 영상이면 처음부터 — `Slow motion starts as the glass leaves the tray and ends when it touches the floor; everything before and after runs at real speed.`
  크게 늦출 것이면 움직임을 작고 단순하게 뽑아야 늘렸을 때 덜 끊긴다.
- **고치고 + 늘린다** → 작업 둘. 바꾼 것이 이어질 구간에도 나오면 편집을 먼저 하고, 받은 영상을 연장의 `[Video 1]` 로 넣는다. 새 인물 · 물건이 이어질 구간에만 나오면 연장 하나로 된다.
  둘이면 확인 카드에 작업도 과금도 두 번이라고 적는다.
- **첫 장면 그림 + 인물 시트처럼 다른 그림도** → 레퍼런스→영상(첫 프레임 모드는 그림 1장, 첫·끝은 2장만 받는다).
- **키프레임 여러 장 · 콘티 격자 · 블로킹 맵 · 블록아웃 · 목소리 따라 하기** → 레퍼런스→영상(8-4).

**찾아보기 — 하려는 일로 찾는다.** '2.5' 는 시댄스 2.5 초안 → 고른 것만 본편. 다른 모델은 시댄스로 안 되거나 확실히 나을 때만 적었다. 앱 목록에 없는 모델은 권하지 않는다.

| 하려는 일 | 모델 · 모드 | 넣을 것 | 첫 문장 | 자세히 |
|---|---|---|---|---|
| 글만으로 한 장면 | 2.5 글→영상 | — | `Exactly one person is in this scene: …` | 8-1 |
| 이 그림이 첫 화면 | 2.5 첫 프레임 | 그림 1(role) | `Keep the first frame's field of view and camera height.` | 8-2 |
| 시작 · 끝 그림이 있다 | 2.5 첫·끝 | 같은 비율 2장 | `One unbroken action carries the shot from the opening state to the closing state:` | 8-3 |
| 처음과 끝이 이어지는 반복 | 2.5 첫·끝 | 같은 그림 두 번 | `One unbroken action leaves the opening state and comes back to exactly that state:` | 8-3 |
| 첫 화면 + 시트 · 끝 그림만 | 2.5 레퍼런스 | 그림들 | `Use [Image 1] as the first frame.`(끝이면 `last`) | 8-4 ① |
| 중간 그림까지 지나간다 | 2.5 레퍼런스 | 순서대로 | `[Image 1], [Image 2] and [Image 3] are keyframes in that order.` | 8-4 ② |
| 인물 · 장소 · 제품으로 새 장면 | 2.5 레퍼런스 | 엘리먼트 | 인원 문장 → 역할 줄 | 2절 · 8-4 |
| 콘티 한 장(15칸까지) | 2.5 레퍼런스 | 격자 + 시트 | `[Image 1] is an eight-panel storyboard, read left to right, then top to bottom.` | 8-4 ③ |
| 블록아웃 → 완성 | 2.5 레퍼런스 · 30초 넘으면 HappyWan | 회색 영상 + 시트 | `[Video 1] is a fine blockout: its structure, actions, spacing, camera and cuts all hold.` HappyWan 은 `Turn the grey blockout in [Video 1] into live-action footage; …` | 8-4 ⑤ · 13 ④ |
| 동작 · 카메라 · 효과 · 컷 리듬만 빌리기 | 2.5 레퍼런스 | 그 구간만 자른 영상 | `[Video 1] supplies only the camera move — a slow handheld walk-in; …` | 1 · 8-4 ⑥ |
| 사진 여러 장을 한 편으로 | 2.5 레퍼런스 | 사진들 | `Turn [Image 1] to [Image 8] into one short film, one shot per picture.` | 8-4 ⑧ |
| 그림에 그은 길대로 움직이기 | 2.5 레퍼런스 | 길을 그린 그림 | `The red line in [Image 1] is the path of the paper plane;` | 8-4 ⑨ |
| 사람 · 옷 · 물건 · 배경 · 색 · 시간대 · 화풍 바꾸기 | 2.5 편집 | 원본 4~30초(+그림) | `Edit [Video 1], changing only …` | 8-5 |
| 더하기 · 빼기 · 자막 지우기 · 초록 화면 | 2.5 편집 | 원본 | `Edit [Video 1]: remove the burned-in subtitles along the bottom for the whole clip; …` 배경만 `Edit [Video 1], changing only the background to …` | 8-5 |
| 4초 안 되는 원본 고치기 | 2.0 편집 · HappyWan 편집(2초부터) | 원본 | 같음 | 8-9 · 13 ⑤ |
| 30초 넘는 원본 고치기 | 컷에서 잘라 2.5 · 한 컷이면 HappyWan(45초) | 자른 원본 | 같음 | 8-5 · 13 ⑤ |
| 음악 · 효과음 · 대사 · 언어 · 목소리만 | 2.5 편집, 소리 켬 | 원본 | 빼기 `Edit [Video 1]: remove only the background music, for the whole clip.` 목소리 · 언어 `Edit [Video 1], changing only the man's voice to …` 더빙 `Edit [Video 1], replacing every spoken line with …` | 8-6 |
| 배우 목소리는 그대로, 그림만 | 2.5 편집 → 후반에 원본 소리 | 원본 | `Edit [Video 1], changing only …` | 8-5 |
| 가로→세로 · 길이 바꾸기(빠르기만이면 편집 프로그램) | **편집 아님** → 2.5 레퍼런스 | 원본 | `Generate a new video that follows [Video 1] for …` | 8-0 |
| 뒤로 · 앞으로 더 | 2.5 연장(새 구간만 나온다) | 원본 | `Extend [Video 1] forward.` · `backward.` | 8-7 · 8-8 |
| 끝난 자리에서 다음 컷 | 카메라가 그대로 이어지면 2.5 연장 · 각도나 크기가 바뀌면 새 컷(레퍼런스) · 끝 화면에서 새로 시작이면 첫 프레임 | 본편에서 뽑은 끝 프레임 · 인물은 엘리먼트 | `Already mid-step and moving left to right, she …` | 8-7 · 8-2 · quality 7 |
| 두 클립 사이 잇기 | 2.5 첫·끝 · 여러 곳이면 HappyWan 연장 | 앞의 끝 + 뒤의 첫 프레임 | 첫·끝 문장 · `Add a connecting shot between …` | 8-3 · 13 ⑥ |
| 30초 넘는 장면 | 장소 · 호흡에서 나눠 2.5 · 31~45초 한 호흡은 HappyWan | 같은 엘리먼트 | — | 5절 · 13 |
| 대사 · 여럿이 대화 | 2.5 아무 모드 | — | `Mina, in English, low and even: {…}`(언어 이름은 그 대사의 언어로) | quality 3 |
| 내레이션 | 2.5 | — | `Offscreen narrator, in Korean, a warm man in his sixties, slow and even: {…}` | quality 3 |
| 이 목소리로 새 대사 | 2.5 레퍼런스 | 녹음 5~10초 | `[Audio 1] is Mina's voice: take its tone, accent, pace and feeling; …` | quality 3 |
| 녹음 · 노래를 그대로 틀고 입 맞추기 | HappyWan 레퍼런스 | 녹음 + 인물 그림 | `Play [Audio 1] from 0–8 s and lip-sync the clerk to it.` | 13 ④ |
| 음악 박자에 컷 | 2.5(곡은 후반에) · 소수 초면 HappyWan | 컷 시각표 | `Cuts only at 2s, 4s, 6s and 8s, each on a downbeat.` | quality 3 |
| 화면 글자 | 2.5 + 글자 그림 · 긴 글은 후반 | 글자 그림 | `【Chapter One】 fades in at the lower centre at 1s and holds to 3s.` | quality 3 |
| 무음 | 소리 설정 끔(FLUX · Muse · Omni 는 못 끈다 — 받은 뒤 지운다) | — | — | quality 3 |
| 옛날 캠코더 · 필름 느낌 | 2.5 아무 모드 · 있는 영상이면 편집 | 룩 그림 있으면 1 | `The whole picture is a 1990s home videotape:` | quality 9 |
| 싸게 여러 안 | 2.5 초안 · 1080p 가 필요 없으면 2.5 Flash | 같은 글 | — | 8-10 |
| 모델끼리 비교 | 같은 조건으로 하나씩 | 같은 그림 · 길이 | 모델마다 제 틀로 | 8-10 |
| 결과 한 장면을 이미지 앱에서 고쳐 다시 | 프레임 → 나노바나나 → 2.5 첫 프레임 | 고친 그림 | 8-2 문장 | 8-10 |
| 4K | 2.5 초안 → 4K 본편(권한) · 없으면 2.0(15초) → Prime | — | — | app-rules |
| HDR · DCI 17:9 | HappyWan Prime 4K | — | — | 13절 |
| 2K 를 싸게 | MiniMax H3(4~15초) | — | — | 14절 |
| 그림 30장 넘게 | HappyWan(50장) | — | — | 13절 |
| **안 된다** — 배경이 투명한 영상 | 대신 초록 화면으로 만들어 후반에 뺀다 | — | — | 8-5 |
| **안 된다** — 있는 영상 화질 키우기 · 프레임 늘리기 | 대신 2.5 초안의 본편(그 초안만) · 나머지는 후반 도구 | — | — | — |
| **안 된다** — 넣은 소리 그대로(시댄스) | 대신 후반에 얹기 · 입까지면 HappyWan | — | — | quality 3 |
| **안 된다** — FLUX 3 · 2.6 Flash(12/25 기준 앱에서 못 고름 — 목록에 뜨면 된다) | 이름으로 말했으면 못 고른다고 알리고 프롬프트만(17절 표) · 아니면 대신 키프레임 8-4 ② · HDR 은 Prime · 싼 비교는 2.5 Flash | — | — | — |
| **안 된다** — 유명인 · 남의 캐릭터 · 노래 · 영화 대사 | 대신 새로 지은 인물 · 문장 · 곡 | — | — | quality 8 |
| **안 된다** — 18세 미만 인물 사진을 FLUX 에 | 대신 시댄스 | — | — | 17절 |

**8-1. 글→영상 (`text_to_video`)**

- **언제** — 그림 없이. 같은 인물을 여러 컷 · 여러 작업에 이어야 하면 레퍼런스→영상.
- **첫 문장** — SCENE CONTEXT 첫 줄에 인원 · 누가 · 무슨 일 · 어떻게 끝나는지:
  `Exactly one person is in this scene: a night baker in a flour-dusted apron, who pulls the last tray from the oven and slides it onto the rack.`
- **꼭 쓸 것** — ACTIVE REFERENCES 가 없으니 SCENE CONTEXT · LOCATION MAP · 인물 줄이 생김새 · 재질 · 빛까지 다 맡는다. 처음 상태 → 주 사건 하나 → 끝 상태, 카메라, 소리.
- **소설 · 대본 · 긴 글에서 뽑을 때** — 범위부터 정한다. 예고편 · 소개면 몽타주, 한 장면이면 그 장면에서 이어지는 사건만. 말이 없으면 원인에서 결과까지 닫히는 사건 하나를 골라
  무엇을 골랐는지 카드에 한 줄로 알린다(서로 다른 줄기가 똑같이 중요하면 묻는다). 설명 · 속마음 · 되풀이 묘사는 줄이고, 인물 관계 · 꼭 있어야 할 대사 · 계기 · 끝 상태는 남긴다.
- **정해진 길이가 이야기보다 길 때** — 길이를 줄일 수 있으면 줄이는 게 먼저다(5절). 못 줄이면 있는 동작의 과정 · 반응 · 숨 · 자리 옮기기만 늘린다
  (`she reads the note twice, lets one slow breath go, then folds it along the old crease`). 새 인물 · 새 사건 · 같은 동작 되풀이 · 빈 화면으로 채우지 않는다.
- **쓰지 말 것** — `[Image N]` · 비율 · 길이 · 해상도.

**8-2. 첫 프레임 (`image_to_video_first`)**

- **언제** — 그림 한 장이 첫 장면 그대로일 때. 그림은 refs `role: first_frame` 으로 묶고 본문에 부르지 않는다. 결과 비율은 그 그림의 비율이다 — 다른 비율이 필요하면 그림부터 다시 만든다.
- **첫 문장** — OPTICS 를 `Keep the first frame's field of view and camera height.` 로 열고, 바로 첫 움직임.
- **꼭 쓸 것** — 무엇이 먼저 움직이고 어디로 이어지는지 · 카메라가 가는 곳 · 끝 상태 · 끝까지 그대로인 것(인원 · 소품 수 · 자리). 그림에 없는 것은 들어오는 길까지(`seedance-quality.md` 8절).
- **쓰지 말 것** — 그림에 이미 보이는 것 다시 묘사하기(거의 안 움직이게 된다) · `[Image N]` · `Use … as the first frame.`
- 예(대사 없음 줄은 AUDIO 에 따로) — `Keep the first frame's field of view and camera height. The curtain lifts in the draught; she turns from the window, takes two steps to the table and sets the cup down. The camera eases forward half a metre as the cup touches the table. The shot ends with her palm flat beside the cup, the curtain still moving. One person, one cup and the same room hold throughout.`

**8-3. 첫·끝 프레임 (`image_to_video_first_last`)**

- **언제** — 시작 그림과 끝 그림이 둘 다 정해졌을 때. refs `role: first_frame` · `last_frame`, 본문에 부르지 않는다.
- **보내기 전** — 두 그림의 비율이 같은지 본다. 결과는 첫 그림의 비율이라, 다르면 끝 그림이 늘어나 보인다. 다르면 끝 그림을 첫 그림의 비율로 다시 만들고 보낸다.
- **첫 문장** — `One unbroken action carries the shot from the opening state to the closing state:` 다음에 그 사이의 일을 순서대로.
- **꼭 쓸 것** — 중간 지점에 보이는 것 하나 · 끝 상태를 **만드는** 마지막 동작(끝 그림은 갑자기 바뀌는 곳이 아니라 닿는 곳) · 처음부터 끝까지 그대로인 것(인원 · 소품의 모양과 주인 · 배치 · 카메라가 보는 쪽).
- **쓰지 말 것** — 두 그림의 모습을 길게 다시 쓰기 · 두 그림 사이에서 못 닿는 일(없던 사람이 끝에 서 있으면 들어오는 동작을 쓴다) · `[Image N]`.
- 예(대사 없음 줄은 AUDIO 에 따로) — `One unbroken action carries the shot from the opening state to the closing state: she winds the wet rope hand over hand, the coil on the deck grows ring by ring, and as the last loop drops both her hands let go. The same single rope, the same deck and the same camera side hold from start to finish.`

- **두 클립 사이 잇기** — 앞 클립의 끝 프레임을 `first_frame`, 뒤 클립의 첫 프레임을 `last_frame` 으로(프레임 뽑기는 8-10). 결과는 사이 구간만이라 편집에서 셋을 붙인다. 그림은 속도를 못 나르니 앞 클립의 움직임과 소리를 글로 넘긴다:
  `One unbroken action carries the shot from the opening state to the closing state: already walking left to right at an easy pace, she shuts the car door behind her, crosses the wet forecourt and slows at the lobby desk; the rain fades behind the glass as she enters.`
  두 화면이 너무 멀면(장소가 다름) 억지로 한 컷에 잇지 말고 사이 컷을 새로 만든다. 빈 곳이 여럿이거나 원본 영상의 움직임을 모델이 직접 봐야 하면 HappyWan(13절 ⑥).
- **반복 영상** — 같은 그림 파일을 `first_frame` 과 `last_frame` 에 둘 다 넣는다(에셋 ID 로는 두 번째가 거절된다 — 파일로). 돌아오는 까닭이 있는 움직임 하나만(김 · 물결 · 불빛 · 천 · 한 바퀴 도는 카메라):
  `One unbroken action leaves the opening state and comes back to exactly that state: steam climbs from the cup, bends once in the draught and straightens again; the light on the table never changes.`
  걷기처럼 자리가 옮겨지는 일은 반복이 안 된다. 소리는 끄고 후반에서 깐다(소리는 이음매에서 끊긴다). 실측 전 — 초안 하나로 이음매부터 본다. 마지막 프레임이 첫 프레임과 겹쳐 한 번 멈칫하면 편집에서 끝 한 프레임을 뺀다.

**8-4. 레퍼런스→영상 (`multimodal_reference`)**

- **언제** — 그림 · 영상 · 소리 속 인물 · 장소 · 동작 · 목소리를 따라 **새로** 찍을 때. 기본은 이 문서 전체 — 역할 줄은 2절, 블록은 3절, 구도는 글로.
- **첫 문장** — SCENE CONTEXT 에 인원과 사건, 그다음 ACTIVE REFERENCES 에 하나씩 역할 줄.
- **안정적인 양** — 한도(앱 설명서)와 다르다. 그림으로 정하는 인물은 1~8명, 영상 · 소리로 정하는 대상은 1~5, 영상 · 소리 하나에 5~10초가 잘 된다. 넘으면 못 하는 게 아니라 역할 줄과 컷마다 부르기를 더 꼼꼼히 한다.
- **같은 대상의 그림끼리 다르면** 속성마다 한 장으로 정한다 — `[Image 1] decides her face and hair; [Image 2] decides only the coat.`

구도를 그림에 맡기지 않는 게 기본이지만(2절), **아래 ①~④ · ⑧은 그림이 자리 · 순서를 맡는다고 역할 줄에서 밝힐 때만** 예외다. ⑧은 컷 줄에 사람 이름 대신 `[Image N]` 을 써도 된다(사진 하나가 컷 하나라서).

**① 첫 그림(끝 그림)을 고정하고 다른 레퍼런스도 쓴다**
- 이 모드는 role 이 없어 **글 한 문장이 고정 장치다.** 공식이 글자 그대로 쓰라는 문장이라 바꾸지 않고, 뒤에 동작을 붙이지 않고 따로 세운다: `Use [Image 1] as the first frame.` (끝도 있으면 `Use [Image 2] as the last frame.`)
  "시작 구도 참고" 처럼 약하게 쓰면 고정이 풀린다.
- 다음 문장에 그 그림이 정하는 것 — `It sets where everyone stands, their poses, the props and the camera side at the opening.`
- 나머지 그림은 생김새만 — `[Image 3] supplies only Mina's face and coat; the opening set by [Image 1] and the ending set by [Image 2] hold as they are.`
- 끝 그림이 있으면 8-3 처럼 이어진 동작으로 닿게 쓴다. 비율 설정은 첫 그림과 같게, 두 그림의 비율도 서로 같게. 이 사건에 필요 없는 레퍼런스는 뺀다(공식의 【Unused Assets】 칸은 쓰지 않는다 — 안 쓰는 자료는 refs 에서 뺀다).
- 첫 장면이 화소까지 그 그림이어야 하면 이 길이 아니라 첫 프레임 모드다.
- **끝 그림만 있다**(로고 · 완성품 · 마지막 표정) — 첫·끝 모드는 두 장이 다 있어야 하니 이 모드에서 `Use [Image 1] as the last frame.` 하나로 고정하고, 처음 상태는 글로 쓴다.
  `The table starts empty under a low morning light; petals drift in one by one and gather, and the last petal completes the arrangement in [Image 1].`
  끝이 화소까지 그 그림이어야 하면(로고) 시작 그림을 이미지 앱에서 만들어 첫·끝 모드로 하거나, 로고는 편집에서 얹는다.

**② 키프레임 여러 장**
- 맨 먼저 순서 — `[Image 1], [Image 2] and [Image 3] are keyframes in that order.` 첫 장 · 끝 장을 고정하면 ①의 문장도.
- 그림마다 한 줄, **그때 보이는 상태** — `[Image 2] is the second state: the dough has doubled and its skin is taut.`
- 사이를 잇는 줄 — `One continuous motion runs through each state and keeps going; the people, the bowl, the light and the camera side hold from first to last.` 키프레임은 지나가는 상태지 멈춰 서는 곳이 아니다.
- 중간에 한 장만 끼우면 때를 말로 — `Around 6s the action naturally reaches the state in [Image 2].`
- 순서와 상태를 맡길 뿐 그 그림과 화소까지 같아지지는 않는다 — 카드에 그렇게 알린다.

**③ 콘티 · 스토리보드 격자**
- 15칸까지, 글자가 적은 깨끗한 판이 낫다. 읽는 순서 · 가져올 것 · 종이에 남길 것을 한 번에:
  `[Image 1] is an eight-panel storyboard, read left to right, then top to bottom. Take only the order of the shots and their rough staging; the pencil lines, handwritten notes and stand-in figures belong to the paper. The film itself is photoreal colour.`
- 인물 · 장소 · 소품의 진짜 생김새는 엘리먼트나 다른 그림으로 따로 정한다.
- 칸마다 CUT 한 줄 — 샷 크기 · 누가 무엇을 · 무빙이나 전환. 마지막 CUT 에 끝 상태. `CUT 1 — wide shot, the courier wheels the bike in from screen-left.`
- 콘티의 컷 번호는 이름이다 — '45번 컷' 을 `45°` 로 옮기지 않는다.

**④ 블로킹 맵(위에서 본 자리 그림)**
- 기본은 지도로 계획하고 글로 옮기는 것이다(`seedance-quality.md` 7절). 지도를 직접 넣으면 —
  `[Image 2] is the blocking map: it sets who stands where, which way they face and how far apart. Its arrows, boxes and labels are planning notes and stay on the map.`

**⑤ 블록아웃 영상** — 회색 영상을 넣어도 편집이 아니라 이 모드다. 먼저 어느 쪽인지 정한다.
- 거친 것(단순한 도형) — 가져올 것만(동선 · 자리 · 드나듦 · 카메라 · 컷 · 빛이 바뀌는 때 · 소리의 박자). 도형마다 하나씩 짝짓는다: `The blue capsule in [Video 1] is Mina; the grey box is the sofa.`
- 정교한 것(구조가 다 된 것) — 구조 · 동작 · 공간 · 카메라 · 컷을 지키고 겉만 바꾼다:
  `[Video 1] is a fine blockout: its structure, actions, spacing, camera and cuts all hold. Re-render the grey figure as Mina from [Image 1] and the grey room as the workshop from [Image 2]; every surface, colour and light comes from those pictures and this text.`
- 범위 문장 · 지우고 넣을 것(경로 선 · 축 · 카메라 표시)은 `seedance-quality.md` 8절.

**⑥ 영상에서 동작 · 카메라만** — `[Video 1] supplies only the footwork and its timing; the dancer, clothes and stage come from the other references.`
그 영상이 이미 정확히 보여 주는 동작은 글로 다시 풀어 쓰지 않는다 — 물려받을 것만 적는다. 같은 동작을 글로 또 쓰면 영상과 부딪힌다.

- 카메라만 — `[Video 1] supplies only the camera move — its path, speed and where it stops; the people, place and action come from the text and the other references.` CAMERA 블록에는 시작 화면과 끝 화면만 적고, 움직임은 `follows the camera move of [Video 1]` 한 줄로 둔다. 만들 길이에 맞게 그 움직임 구간만 자르고 소리는 뺀다.
- 효과만 — `[Video 1] supplies only the way the frost spreads — its speed, edge and direction; on Mina's sleeve it starts at the cuff.`
- 컷 리듬 · 전환만 — `[Video 1] supplies only the cut timing and the whip-pan transitions; every person, place and action comes from the text.`
- 표정만 — `[Video 1] supplies only when and how the smile arrives and fades; the face is Mina's.` 얼굴이 크게 나온 구간만 잘라 넣는다.
- 색 · 분위기만 — 영상 대신 **대표 프레임 한 장을 그림으로** 넣는다(`[Image 2] supplies only the colour and light;`). 영상은 움직임 · 사람까지 따라온다.

**⑦ 목소리 · 소리** — `seedance-quality.md` 3절 '소리 레퍼런스'.

**⑧ 사진 여러 장을 한 편으로**(브이로그 · 앨범 · 상품 모음) — 키프레임(②)과 다르다. 사진끼리 녹아 이어지지 않고 컷으로 넘어간다.
- 첫 문장 `Turn [Image 1] to [Image 8] into one short film, one shot per picture.` 다음에 순서 · 사진마다 한 줄(움직이는 것 하나 · 몇 초) · 전환 하나 · 소리.
  `Each picture keeps its framing, people and light; only one thing in it moves. CUT 1 — [Image 1], the curtain breathes, 0–2s. CUT 2 — [Image 2], the dog tilts its head, 2–4s. Hard cuts only.`
- 사진 비율이 섞이면 설정의 비율과 다른 사진을 먼저 이미지 앱에서 맞춘다. 사진이 화소까지 그대로여야 하면 모델이 아니라 편집 프로그램이 맞다.

**⑨ 그림에 그은 길대로** — `The red line in [Image 1] is the path of the paper plane; the line belongs to the drawing alone, and the film shows only the plane and the room.` 다음에 길을 글로도 한 번(`from the lower left, up over the desk lamp, down into the open drawer`).
- 이미 있는 영상에 그 움직임을 넣는 일이면 둘로 나눈다 — 먼저 이 모드로 움직임만 만들고(소리 끔), 편집(8-5)에서 원본을 `[Video 1]`, 그 결과를 `[Video 2]` 로: `[Video 2] supplies only the paper plane's shape and path.` 한 번에 시키면 선이 화면에 남는다(공식). 과금도 두 번이다.

**8-5. 편집 — 그림 (`edit_video`)**

- **언제** — 원본의 장면 · 시간은 그대로 두고 대상 · 배경 · 한 부분만 바꿀 때. 원본은 20초 안쪽, 넣는 그림은 1~5장이 안정적이다(한도는 앱 설명서).
  **원본 길이부터 잰다** — 2.5 는 4~30초만 받는다. **4초가 안 되면** 2.0 편집(2~15초)이나 HappyWan 편집(2~45초), 아니면 앞뒤 컷까지 붙여 4초 넘게 만들어 고친 뒤 잘라 쓴다. **30초를 넘으면** 컷이 바뀌는 자리에서 잘라
  조각마다 같은 문장으로 고치고 편집에서 붙인다(과금도 조각 수만큼). 자를 컷이 없는 한 호흡이면 HappyWan(45초까지).
- **쓰기 전에 원본을 처음부터 끝까지 본다.** 보이는 것을 종류로 센다 — 주요 인물 · 이름 없는 행인 · 동물 · 소품 · 앞을 가리는 것 · 배경 사람. 종류마다 바꿈 / 뺌 / 그대로를 정한다(말이 없으면 그대로).
  빠뜨린 종류가 사라지거나 같이 바뀐다. 다 못 봤으면 확인된 것만 적고 닫는 문장으로 덮는다 — 못 본 장면을 초 단위로 다시 쓰지 않는다.
- **이 순서로 쓴다**
  1. **첫 문장** — 원본 + 바꿀 것 하나: `Edit [Video 1], changing only the red umbrella to a clear plastic one.`
     바꿀 것이 둘 이상이면 한 문장에 이어 적고 닫는 문장은 맨 끝에 한 번 — `Edit [Video 1], making only two changes: replace the red umbrella with a clear plastic one, and remove the parked van at screen-right.` 그림과 소리를 같이 고쳐도 편집 작업 하나다.
     서로 닿지 않는 단순한 것 두셋까지만 묶는다. **나누는 때** — 새 움직임을 만들어 넣어야 할 때(8-4 ⑨) · 같은 사람을 두 가지로 바꿀 때 · 화풍까지 통째로 바꿀 때(화풍은 맨 나중에). 나누면 앞 결과가 다음 `[Video 1]` 이고, 되풀이할수록 화질이 떨어지니 두 번까지. 카드에 과금 횟수를 적는다.
  2. 기준은 원본 하나: `[Video 1] is the only master: its set, camera, actions, cuts and timing all hold.`
  3. 넣는 그림의 역할: `[Image 1] supplies only the umbrella's shape and material.`
  4. 개수: `Exactly one umbrella is in the video throughout.`
  5. 시간 물려받기: `The clear umbrella takes over every moment of the red one — the same entry, path and speed, the same pass behind the lamp post, the same exit.`
  6. **닫는 문장**(둘 중 하나는 꼭) — 한 곳만 바꿀 때 `Everything else in [Video 1] remains unchanged: the two passers-by, the parked scooter, the wet street and its light.`
     남길 것만 남길 때 `Keep only the dancer and the floor she stands on; remove all other people and objects from [Video 1], and the cleared space stays empty.`
- **종류마다 더 쓸 것** — 첫 문장에 바꿀 것까지 쓰고(`Edit [Video 1], replacing only the forklift with the white pony from [Image 1].`) 아래 문장을 잇는다. 닫는 문장은 어느 종류든 꼭 붙인다 — 배경만 · 한 부분만도 마찬가지다.
  - **사람 바꾸기** — 얼굴만인지 사람 전체인지, 옷은 원본 것인지 새 사람 것인지 먼저 정한다(말이 없으면 사람 전체 · 옷은 원본 것). 동의받은 얼굴만 쓴다:
    `Edit [Video 1], replacing only the man at the counter with the man from [Image 1]. He keeps the original man's grey suit, every move, glance and pause, and the same place behind the counter. [Image 1] supplies only his face, hair and build.` 말하는 장면이면 `Every spoken word and mouth shape stays at its original moment.` 목소리까지 바꾸려면 8-6 문장을 같이 쓴다.
  - **움직이는 것을 다른 종류로**(지게차 → 조랑말) — 원래 것을 빼고 그 자리를 통째로 넘긴다: `Remove the forklift that passes behind the crates. The white pony from [Image 1] takes that exact slot — the same moment, path and speed, the same pass behind the pillar. That path holds only the pony from the first frame to the last.`
  - **배경만** — 인물 윤곽 바깥만: `Change only the background outside her outline to a snowy pier; her face, hair edges, clothes and movement stay as in [Video 1]. Every other person and object in [Video 1] remains unchanged.`
  - **한 부분만** — 자리 + 속성 + 옆에 남을 것: `Change only the colour of the left door panel to moss green; its dents, reflections and handle remain the same. Everything else in [Video 1] remains unchanged: the driver, the street and the passing cars.`
  - **넣기** — 개수 · 화면 자리 · 언제부터 언제까지 · 닿는 것: `Add one paper lantern on the upper-right beam from 2s to the end; it sways slightly and lights only the wall behind it.`
  - **빼기** — 언제 · 빈자리에 보일 것: `Remove the parked van at screen-right for the whole clip; the brick wall behind it runs on unbroken.`
  - **시간대 · 날씨** — 빛이 어디서 오는지까지: `Edit [Video 1], changing only the time of day to a wet blue dusk: the street lamps are lit and the asphalt carries their reflections.` 닫는 문장에 `the people, their clothes, their actions, the framing and the cuts`.
  - **화풍 통째로** — 매체의 표면을 셋쯤: `Edit [Video 1], changing only its rendering to hand-painted watercolour animation: visible paper grain, loose ink edges, flat washes of blue and ochre.` 사람 수 · 동작 · 구도 · 컷은 닫는 문장으로. 룩 그림이 있으면 `[Image 1] supplies only the brushwork and palette.`
  - **박힌 자막 지우기** — `Edit [Video 1]: remove the burned-in subtitles along the bottom for the whole clip; the floor and the hem of her coat run on cleanly behind them.` 간판 · 제목처럼 남길 글자는 닫는 문장에 이름으로.
  - **로고 · 워터마크** — 우리 영상이거나 지워도 된다고 한 것만(남의 표시는 지우지 않는다). 자리와 뒤에 보일 것: `remove the logo at the upper right for the whole clip; the plain sky runs on behind it.`
  - **간판 글자** — `Change only the words on the shop sign from "OPEN" to "CLOSED"; the same paint, size, angle and wear.` 지우기는 `Remove only the lettering on the shop sign; the blank board keeps the same colour, grain, edges and light.`
  - **초록 화면(합성용)** — `Edit [Video 1], changing only the background to one flat, evenly lit green screen; her outline, hair edges, movement and the light on her skin stay as in [Video 1].` 초록 옷 · 소품이 있으면 파란 화면으로.
    배경이 투명한 영상은 어느 모델도 못 낸다 — 이렇게 만들어 후반에서 뺀다. 처음부터 합성할 것이면 새로 만들 때부터 `a flat, evenly lit green screen` 으로. 머리카락 · 연기 가장자리는 깨끗이 안 빠질 수 있다고 알린다.
  - **순서가 중요한 일**(잡기 · 건네기 · 드나듦) — 원본에서 똑똑히 본 것만 한두 줄: `Only once the cup has left his hand does she turn to the window.`
- **영상이 여럿이면** 첫 문장의 `[Video N]` 이 원본이다. 나머지는 가져올 것 한 줄씩. 많이 넣을수록 원본의 움직임을 덜 지킨다(앱 10/28 시험, 7개) — 꼭 필요한 것만.
- 원본 속 사람은 보이는 특징으로 부른다(`the woman in the yellow raincoat`) — 옷 · 자세를 보고 직업이나 관계를 짐작해 적지 않는다.
- **쓰지 말 것** — 바뀐 뒤의 모습만 묘사하기(새로 만드는 작업이 된다) · 비율 · 길이 · 대사 없음 줄 · 끝없이 긴 유지 목록(바꿀 것이 묻힌다 — 바로 옆에 닿은 것만 이름으로, 나머지는 닫는 문장으로).
  프레임까지 똑같다고 약속하지 않는다.
- **배우 목소리 · 현장음이 원본이어야 하면** 미리 알린다 — 편집 결과의 소리는 원본을 닮게 다시 만든 것이다(quality 3절). 그림만 받고 원본 소리는 후반에서 다시 얹는다. 입 모양이 달라지지 않게
  `Every spoken word, mouth shape and breath stays at its original moment.` 를 닫는 문장 앞에 둔다. 결과가 약 0.3초 짧으니 소리를 얹기 전에 길이부터 맞춘다(아래 '길이').
- **길이** — 결과가 원본보다 약 0.3초 짧다. 이어 붙이는 자리라 딱 맞아야 하면 원본을 **8의 배수 + 1 프레임**(24fps 면 121 · 145 · 193 …)으로 잘라 넣는다(공식). 여유가 있으면 앞뒤로 조금 길게 넣고 편집에서 자른다.

**8-6. 편집 — 소리만 (`edit_video`)**

- **언제** — 그림은 그대로 두고 대사 · 언어 · 목소리 · 배경 음악 · 주변음 · 효과음만 바꿀 때. 소리 설정은 켠다.
- **첫 문장** — 어느 소리를 · 어떻게 · 어느 구간: `Edit [Video 1]: remove only the background music, for the whole clip.`
- **꼭 쓸 것** — 나머지 소리와 그림 전부를 닫는다: `The dialogue, lip movement, room tone, footsteps, every image, cut and camera move remain unchanged.` **바꾸는 소리는 이 목록에서 빼고, 아래 어느 종류든 꼭 붙인다** — 대사를 바꾸면 `Every other voice, the music, the room tone, the footsteps, every image, cut and camera move in [Video 1] remain unchanged.` 소리를 바꾼다고 동작 · 입 타이밍 · 컷을 새로 짜지 않는다.
- **종류마다**
  - 음악 빼기 — 위 두 문장이면 끝. 있지도 않은 소리 레퍼런스를 지어 넣지 않는다.
  - 음악 바꾸기 — `Edit [Video 1], replacing only the background music with a slow, quiet upright-bass line from 3s to the end.`
  - 목소리 바꾸기 — `Edit [Video 1], changing only the man's voice to the timbre of [Audio 1]; his words, the moments he speaks and his lip timing remain unchanged.`
  - 언어 바꾸기 — 말의 내용과 말하는 때는 원본 그대로가 기본: `Edit [Video 1], changing only the woman's spoken language to Japanese: {鍵は机の上にあります。} She speaks in the same moments with the same feeling.`
  - **여러 사람의 언어 바꾸기(더빙)** — 다섯을 다 적는다: ① 모든 말(속삭임 · 감탄사 · 뒤에서 들리는 말까지) ② 사람마다 새 대사 **전체** + 시각 ③ 목소리는 원래 사람 그대로 ④ 입 모양은 새 말에 ⑤ 자막 없음. 번역문은 우리가 먼저 써서 확인 카드로 보여 준다(원래 말 길이만큼).
    `Edit [Video 1], replacing every spoken line with Japanese, including whispers, gasps and voices in the background. 2–5s, the woman in the grey coat: {今日は早いね。} 6–8s, the older man: {眠れなくて。} Each person keeps their own voice, feeling and moments; their lips follow the Japanese words. No subtitles. The music, room tone, footsteps, every image, cut and camera move in [Video 1] remain unchanged.`
    못 알아들은 말이 있으면 지어내지 않고 사용자에게 묻는다.
  - 대사 바꾸기 — 구간 + 새 대사 전체: `Edit [Video 1], replacing only the man's line at 4–6s with this line in English: {Leave the key.} Only his lips follow the new words, in the same moments.`
  - 효과음 — `Edit [Video 1], replacing only the door slam at 5s with <a soft wooden click>.`
- **그림이 원본 화소 그대로여야 하면** — 편집 결과는 그림도 다시 만든 것이다(8-5). 결과에서 **소리만** 떼어 원본 그림에 얹는다: `ffmpeg -i original.mp4 -i result.mp4 -map 0:v -map 1:a -c:v copy -c:a aac out.mp4`. 결과가 약 0.3초 짧으니 끝과 입 맞음을 본다. 대사나 언어를 바꿨으면 입이 바뀌니 얹지 않고 결과 그림을 쓴다.
- **초안** — 그림이 바뀌는 편집은 평소처럼 480p 초안으로 먼저 본다. 소리만 바꾸면 그림을 고를 일이 없으니 `draft: false` 로 원본 해상도에서 바로 최종.
- **쓰지 말 것** — '소리를 더 좋게' 처럼 어느 소리인지 없는 말 · 그림을 다시 묘사하기.

**8-7. 연장 — 뒤에 잇기 (`extend_video`, forward)**

- **언제** — 원본이 끝난 다음을 만들 때. 앞인지 뒤인지 말이 없으면 묻는다. 길이 설정 = 늘릴 길이, 비율은 원본.
- **쓰기 전에 원본의 마지막 프레임을 열어 본다** — 2번 줄은 그 그림에서 나온다.
- **이 순서로 쓴다**
  1. (더 넣은 레퍼런스가 있으면) 원본 줄 다음에 역할 줄 — 새 구간에서 쓸 것만: `[Video 1] is the source to extend forward. [Image 1] supplies only the courier's face and jacket, for the new part.`
  2. **첫 문장 + 이어받는 상태** — 자세 · 방향 / 소품 자리 / 배경 / 카메라 자리 / 빛 / 들리는 소리 / 움직이던 방향과 빠르기:
     `Extend [Video 1] forward. The new part opens on the last frame of [Video 1]: she faces the window, the cup in her left hand and still rising, the camera at chest height, the same dusk light, the rain still tapping.`
  3. 새 사건 하나 → 끝 상태: `Then the doorbell rings once; she sets the cup on the sill and turns to the door. The part ends with her hand on the latch.`
  4. 내내 그대로인 것: `Her face and clothes, the cup, the room layout, the camera side and the sound of the rain hold throughout.`
  5. **같은 대상 하나**(2.5 부터 꼭): `She is the same continuous person throughout, without duplication or splitting, also after she passes behind the curtain; her body and the cup keep their shape and parts.`
- **쓰지 말 것** — 방향 없이 `extend` 만 · 원본에서 이미 끝난 일을 다시 쓰기 · 원본 구간 고치기(→ 8-0 의 작업 둘) · 새 레퍼런스로 경계 그림 바꾸기(경계는 늘 원본이 정한다) · 비율 · 대사 없음 줄.
- 이음매는 자연스럽게 이어지는 것이지 화소까지 같지는 않고, 이어진 구간의 소리 크기가 조금 다를 수 있다 — 결과를 볼 때 이음매 앞뒤를 같이 보고, 소리 크기는 편집에서 맞춘다. 연장은 두 번까지(`seedance-quality.md` 7절). 결과는 새 구간만이다(공식) — 원본과는 편집에서 붙인다.
  원본도 결과도 mov 로 맞추면 이음매의 색 · 화질 차이가 작다(공식 권장). 그래도 튀면 편집에서 앞 클립 끝을 몇 프레임 덜어 낸다.
  2.0 으로 만들던 작업의 룩을 지키며 길게 가려면 그 2.0 영상을 2.5 연장에 넣는다(공식).

**8-8. 연장 — 앞에 붙이기 (`extend_video`, backward)**

- **언제** — 원본이 시작하기 전의 일을 만들 때. **쓰기 전에 원본의 첫 프레임을 열어 본다.**
- 뒤에 잇기와 순서가 반대다 — **앞 사건을 먼저 쓰고, 원본의 첫 프레임을 도착할 끝 상태로** 쓴다. "그다음 원본으로 이어진다" 한마디면 뒤에 나올 사람 · 소품이 미리 나오거나, 다 와서 그림이 또 바뀐다.
  1. (더 넣은 레퍼런스가 있으면) `[Video 1] is the source to extend backward.` 다음에 역할 줄
  2. `Extend [Video 1] backward. Before [Video 1] begins, the corridor is empty and dim; she comes in from screen-left, shakes the rain off her sleeve and walks up to the door.`
  3. 도착 — `The new part ends on the first frame of [Video 1]: she faces the closed door, her right hand on the handle, the camera behind her shoulder, the same dim light, the same low hum.`
  4. 뒤에만 나오는 것 — `This part holds only her and the closed door; everyone and everything else first arrives in [Video 1].`
  5. 내내 그대로인 것 + 같은 대상 하나(8-7 의 4 · 5).
- **쓰지 말 것** — 8-7 과 같다.

**8-9. 2.0 계열(2.0 · Fast · Mini)에서 다른 것**

공식 스킬이 따로 있다(`sd2-pe`). 위 8-1 ~ 8-8 의 순서는 같이 쓰고, 여기 적힌 것만 바꾼다.

- **동작 · 자리 문장에서도 그림을 부른다**(2절 '역할 줄에만' 은 2.5 부터의 규칙). 표기 바로 뒤나 앞에 꼭 명사를 붙인다 — `the woman in [Image 1] walks toward the man in [Image 2]`. `[Image 2] walks …` · `[Image 1] 3 steps …`
  처럼 표기에 동사 · 숫자 · 자리 말이 바로 붙으면 개수가 틀어진다. 엘리먼트도 같다(앱이 보낼 때 `[Image N]` 으로 바꾼다) — `the woman in @{mina} walks …`. 둥근 괄호로 이름을 달지 않는다(3절 — 음악 표시).
- **긴 그림 · 9칸 그림은 한 장씩 잘라** 넣는다 — 콘티 격자(8-4 ③)는 2.5 부터.
- **맨 끝에 안정 문장을 늘 넣는다** — 공식은 화질 · 뭉개짐 방지 문구를 꼭 넣으라고 한다. 우리는 긍정형으로 POSITIVE LOCKS 에: `Every face keeps the same clear, steady features; hands, props and bodies stay solid and separate, each with its own space.`
- **여러 명이 정면으로 움직이면** 화면 자리 + 옷 색으로 묶고 카메라를 고정한다 — `The runner on the left wears the grey-blue vest, the runner on the right the orange one; the camera is locked off.`
- **편집은 때 + 화면 자리** — `Add one paper boat in the lower-left corner of [Video 1] from 0s to 5s; everything else in [Video 1] remains unchanged.` 원본 영상은 하나.
- **영상 잇기**(연장에 영상 1~3개, 그림 · 소리는 못 넣음) — 하나면 `Extend [Video 1] smoothly forward.` + 이어질 일, 둘이면 `[Video 1], the camera slips through the doorway into daylight, followed by [Video 2].`
- 앱이 2.0 에는 작업 종류를 따로 알려 주지 않아 **글이 작업을 정한다** — 편집 · 연장 동사를 첫 문장에 꼭 쓴다. 비율 · 길이도 앱이 잠그지 않으니 설정을 원본과 같게 맞춘다. **첫 프레임 · 첫·끝은 비율을 `adaptive` 로**(그림을 따라간다) — 다른 비율을 적으면 적은 대로 나가 그림이 잘릴 수 있다.
- **레퍼런스 모드에서 첫 · 끝 그림 고정**(8-4 ①)은 맨 앞에 `[Image 1] as first frame constraint.` · `[Image 2] as last frame constraint.` 키프레임 여러 장 · 블록아웃(8-4 ② ⑤)은 2.0 공식에 없다 — 되는지 확인 못 했으니 2.5 로.

**8-10. 여러 번에 나눠 하는 일**

- **결과의 한 장면을 고쳐 다시** — ① 접촉 시트로 때를 정하고, 그 장면을 원본에서 PNG 로 뜬다 — 사용자는 앱 영상 카드 오른쪽 위의 장면 캡처(PNG 저장), 에이전트는 시댄스 앱 주소의 `/api/media/<작업 번호>/frame?t=<초>`(안 열리면 사용자에게 캡처를 부탁한다). 접촉 시트의 칸(480px)을 잘라 쓰지 않는다
  ② 나노바나나 편집으로 그 한 가지만 고친다(비율 그대로) ③ 고친 그림을 2.5 첫 프레임(8-2)으로. **움직임은 새로 나온다** — 움직임까지 지켜야 하면 이 길이 아니라 편집(8-5)이고, 고친 그림은 거기에 `[Image 1]` 로 넣는다.
  본편에서 뽑는다(480p 초안에서 뽑으면 흐린 그림이 첫 화면이 된다). 두 번 이상 되풀이하면 얼굴이 흘러간다 — 원본 시트로 다시 시작한다.
- **끝난 자리에서 다음 컷** — 소리는 켠 채로 만들고, 끝 프레임은 받은 본편에서 뽑는다: `ffmpeg -sseof -0.2 -i clip.mp4 -update 1 last.png`. 시댄스에서 `return_last_frame` 을 켜면 소리가 꺼진다. 그림은 속도와 방향을 못 나르니 첫 문장에 적는다: `Already mid-step and moving left to right, she reaches the door and pushes it open.`
- **편집 · 연장을 이어서 할 때** — 다음 작업의 `[Video 1]` 에는 480p 초안이 아니라 **본편**을 넣는다. 초안을 넣으면 흐린 화질이 끝까지 따라간다.
- **모델끼리 비교** — 가장 어려운 컷 하나로, 같은 그림 · 길이 · 비율 · 해상도 · 개수로. 장면 내용은 같고 **글은 모델마다 제 틀로**(13~19절) 옮긴다. 2.5 와 2.6 은 틀이 같으니 글도 같게.
  2.5 는 초안이 있지만 다른 모델은 바로 최종이다 — 480p 초안과 1080p 최종을 화질로 견주지 않는다. 그래서 비교할 때만 2.5 도 `"draft": false` · `"resolution": "1080p"` 로 바로 뽑는다(MiniMax 는 2k, Muse 는 720p 뿐이라 크기가 다르다고 적는다). 모델 수만큼 과금된다고 카드에 적고, 볼 것 셋을 먼저 정한다(얼굴 · 동작 · 지시 따르기).
- **싸게 여러 안** — 2.5 초안을 여러 개 → 고른 것만 본편(같은 테이크). 2.5 Flash 로 고른 안을 2.5 로 다시 만들면 테이크가 바뀐다.

## 9. 예 — 같은 장면, 전과 후

설정: 시댄스 2.5 · 레퍼런스→영상 · 21:9 · 5초 · 모텔 방, 전화기 6면 시트, 녹음기 6면 시트

**전** (실제로 보낸 것의 일부)
```
Shot 1, wide from the doorway, matching the camera position of [Image 1]: ...
Shot 2, close insert on the writing desk under the window: ...
Shot 3, slow dolly-in toward the nightstand beside the bed, ending close to the view of [Image 3]: ...
```
- 5초에 컷 3개 — 컷마다 2초가 안 돼 사건이 다 되다 만다.
- 카메라 자리를 그림에 맡겼다 — 구도가 끌려가거나 무시된다.
- 다시 쓸 방·소품을 그림 파일 6장(`[Image 1]`~`[Image 6]`)으로 붙였다 — 엘리먼트로 등록하면 이름으로 부르고 다음 컷에도 그대로 쓴다.
- 방을 4방향 그림으로 넣었다 — 공간은 메인 플레이트 한 장이면 된다(역방향 컷이 있을 때만 그 방향 플레이트를 따로).
- 화각·카메라 높이·빛 방향·색온도가 없다 — 모델이 무난한 평균으로 채운다.

**후** (같은 설정, 원테이크 — 세 가지를 엘리먼트로 등록하고 `@{이름}` 으로, `refs` 는 비움)
```
SCENE CONTEXT
A 1970s neo-noir thriller, night, heavy rain. In an empty motel room a mustard rotary telephone rings on the nightstand while, on the writing desk across the room, a reel-to-reel tape recorder switches itself on and starts taping a call nobody answers.

ACTIVE REFERENCES
@{loc_motel_room} is the motel room plate: walnut wall panelling, patterned carpet, venetian blinds, a long writing desk under the window and a small nightstand at the head of the bed. Use it for the room's geography, materials, colour and light only; the framing below is written here, not taken from the plate.
@{prop_rotary_phone} is the telephone: glossy mustard-yellow body, cream handset resting in the cradle, clear rotary dial over a cream number ring, coiled cream cord. Exactly one telephone exists; the sheet's six views and grey backdrop are layout only. 100% matches the reference.
@{prop_reel_recorder} is the tape recorder: brushed-aluminium top plate, walnut cheeks, two clear reels of brown tape, chrome head block, two cream VU meters, a row of black piano keys. Exactly one recorder exists; the sheet's six views and grey backdrop are layout only. 100% matches the reference.
The references supply identity, materials and light; the shot size, camera position and timing written here supply the framing.

LOCATION MAP
Foreground, screen-left: the end of the writing desk under the window, the recorder on it. Midground: about 3 m of patterned carpet. Background, screen-right: the nightstand at the head of the bed, the telephone on it. The rain-streaked window is behind the desk on screen-left; red neon from a sign outside falls through the blinds in horizontal stripes.

FIRST FRAME / BLOCKING
The recorder sits in the lower-left third, its reels at x 25%, y 70%, large and soft. The telephone sits on the nightstand at x 72%, y 48%, small and sharp, already ringing. The room is empty.

FORMAT MODE
One continuous shot; the timed beats below all happen inside it; the camera does not cut on its own.

OPTICS
Medium-wide, 47° field of view, the camera 1.2 m behind the recorder at 0.9 m height, just above desk level, looking diagonally across the room to the nightstand. The field of view holds for the whole shot.

CAMERA
Locked off on a tripod at the desk's end. Focus holds on the telephone, then racks to the recorder at 2s and stays there.

ACTION
0–2s: The telephone rings; the handset trembles in its cradle on each ring.
2–4s: In the foreground one piano key on the recorder snaps down by itself, both VU needles jump, and the two reels begin to turn, drawing the brown tape across the head.
4–5s: The reels keep turning while the telephone rings on, soft in the background.

FINAL FRAME
The recorder sharp in the foreground with its reels turning; the telephone soft on the nightstand, the handset still in its cradle, still ringing; nobody in the room.

PHYSICS
The handset rattles a few millimetres in the cradle and settles between rings; the reels spin up over half a second and the tape draws taut.

LIGHTING
Every lamp in the room is off. Hard red neon stripes through the blinds from screen-left fall across the desk and the carpet; a cold blue 7000K spill from the wet street outlines the bed; deep shadow under the nightstand. The camera sits on the shadow side of the desk.

COLOR GRADE
Low-key red and steel blue against near-black walnut; the darkest wood at #0E0B0C, the neon stripes peaking at #C2343A, the blue spill at #3D5A80; nothing reaches pure white.

AUDIO
<Rain tapping on the window>, <the shrill bell of the rotary telephone>, <a mechanical clunk as the key snaps down>, <a soft tape hiss and the whir of the reels>. Environmental sound effects only — the soundtrack is these sounds and silence between them; generate only environmental sounds and action sounds, no BGM. No dialogue, no subtitles.

STYLE
Photoreal, 1970s film texture with fine grain, real-time speed.

POSITIVE LOCKS
One telephone, on the nightstand only. One recorder, on the desk only. The room stays empty for the whole shot.
```

첫 프레임만 쓰는 경우(같은 방 그림을 첫 프레임으로)는 ACTIVE REFERENCES·LOCATION MAP·FIRST FRAME / BLOCKING 을 빼고 OPTICS 를
`Keep the first frame's field of view and camera height.` 로 시작해, 그 장면에서 움직이는 것과 끝 상태만 같은 밀도로 쓴다.

## 10. 참고 가이드 — 어휘·작성법 보충 (커뮤니티 · MIT, 매일 자동 동기화)

아래 자료에서 품질에 직접 듣는 규칙은 이미 `seedance-quality.md` 로 우리 앱에 맞게 옮겨 두었다 — 먼저 그걸 쓰고, 원문은 말을 더 고를 때 본다.
형식은 이 문서(또는 사용자 지시)를 따르고, 아래는 **말을 고르고 함정을 피할 때** 찾아본다. 그 안의 짧은 공식·키워드 수 제한·
다른 플랫폼 파라미터·`@Image 1` 표기는 따르지 않는다(앱은 `[Image 1]`). 목록과 버전은 `freewill_guide("versions")` 의 커뮤니티 표.

| 필요할 때 | topic |
|---|---|
| 찍기 전에 이 장면이 찍을 가치가 있는지 — 목표·장애물·전술·반전·가치 변화 | `official:higgsfield-scene-engine` |
| 시댄스 2.5 레퍼런스 문법 — 쓸 것·뺄 것·충실도, 여러 레퍼런스, 긴 영상 단계·끝 상태, 오디오·글자 표기, 첫·끝 프레임 | `official:higgsfield-seedance-2-5` (모드별: `/MODE-PLAYBOOKS`, VFX: `/VFX-PIPELINE`) |
| 시댄스 2.0 — 작성 법칙·실패 유형·엔진 규칙·필터 거절 | `official:higgsfield-seedance` · `/FAILURE-MODES` · `/ENGINE-RULES` · `/PRODUCTION-PATTERNS` |
| 영상→영상(편집·VFX·연장) — 원본을 지키고 하나만 바꾸기 | `official:higgsfield-seedance-vfx` · `official:higgsfield/templates/seedance/footage-vfx-transform` |
| 서술형이냐 타임코드형이냐, 프롬프트 구조 | `official:higgsfield-prompt` |
| 결과가 이상할 때 — 증상 → 원인 → 고치기 | `official:higgsfield-troubleshoot` · `official:higgsfield/skills/shared/house-rulings` |
| 부정어 논의 원문(우리는 긍정형만 — 1절 5, 정해진 문구 넷만 예외) | `official:higgsfield/skills/shared/negative-constraints` |
| 장르별 시작 틀 — 액션 추격·제품·공포·패션·SF VFX·인물 소개·풍경 설정·코미디·로맨스·댄스 | `official:higgsfield-recipes` · `official:higgsfield/templates/<01~10 이름>` · 예시 `official:higgsfield/prompt-examples` |
| 여러 인물 고정 · 위치 지도(top-down) · 표정 비트 | `official:higgsfield/templates/seedance/<multi-character-anchor · top-down-map · facs-expression-beats>` |
| 여러 컷 샷리스트 | `official:higgsfield-shotlist-director` |
| 카메라 무빙 이름과 언제 쓰는지, 감정에 맞춘 카메라 | `official:higgsfield-camera` · `official:cinematic-video-prompt/01-camera-angles-and-movement` · 어휘 `official:higgsfield/vocab` |
| 조명·색 보정·룩·무드 어휘 | `official:higgsfield-style` · `official:cinematic-video-prompt/02-lighting` · `/05-style-color-mood` |
| 구도·렌즈·필름 질감 | `official:cinematic-video-prompt/03-composition` · `/04-lens-technical-film` |
| 재질·날씨·자세 | `official:cinematic-video-prompt/06-materials-weather-pose` |
| 연기 — 원하는 것·장애물·전술·시선 | `seedance-quality` 2절(커뮤니티 연기 스킬은 원작자가 2026-11 회수) |
| 클로즈업 미세 표정(얼굴 근육 단위) | `official:higgsfield-facs` |
| 소리 — 대사·립싱크·효과음·배경음·음악 | `official:higgsfield-audio` |

O-Side 문서 안의 상대 경로는 이렇게 받는다 — `../higgsfield-<이름>/SKILL.md` → `official:higgsfield-<이름>`, `../shared/<파일>.md` →
`official:higgsfield/skills/shared/<파일>`, `../../templates/<경로>.md` → `official:higgsfield/templates/<경로>`, 루트의 `vocab.md` 같은 파일 → `official:higgsfield/<파일>`.

## 11. 연기 블록 쓰는 법 — 인물 연기 프로필 · 장면마다 고쳐 쓰기 · 목소리 고정

사람이 연기하는 컷의 PERFORMANCE 는 이 절대로 쓴다(사용자 12/1 "연기는 이 기준으로" — 세미나 연기 자료를 우리 말로 옮김. 원문은 재배포 권리가
확인되지 않아 옮겨 적지 않는다). 연기 원칙 — 원하는 것 · 장애물 · 전술 · 듣기 · 눈 · 원인 사슬 · 대사 장면 과제 — 과 나쁜 연기 표 · 척도는 `seedance-quality.md` 2절.

**연기는 감정을 보여 주는 게 아니라 압력 속의 행동이다.** 원하는 것이 있고 그걸 막는 것이 있어서 움직인다. 감정은 그 싸움에서 저절로 나오는 것 — 직접 쓰지 않는다.

**① 인물 연기 프로필 — 다시 나오는 인물마다 한 번.** 작업을 시작할 때 인물마다 영어 산문 한 덩어리(150–220단어)를 만들어 계획 · 프롬프트 북에 둔다.
이 인물이 어떻게 움직이고 말하는지의 기준이다. 순서는 고정:
1. 나이 · 체격 · 자세 — 몸이 이력을 말하게(직업 · 옛 부상 · 스스로를 어떻게 보는지가 몸에 보이게)
2. 그 몸을 설명하는 속 동력 한 구절
3. 목소리 성질 — 음역 · 결 · 억양 · 빠르기 · 말투, 감정이 차오르면 어떻게 깨지는지
4. 버릇 — **버릇마다 계기**(`[버릇] when [언제 · 왜]`, 계기 없는 버릇은 장식이다), 감정을 숨기는 행동, 얼굴의 가면
5. 눈의 생기 — `seedance-quality.md` 2절 '눈에 일을 준다'를 이 인물의 결로
6. 걸음 — 따옴표로 이름 붙인 걸음(`a "corridor patrol"`) + 무게 · 보폭 · 발 딛는 곳 · 상체 · 팔 · 머리
7. **가면이 깨지는 조건** — `However, when …, …` 를 한 번은 꼭. 겉과 그게 무너지는 정확한 계기 — 두 진실을 함께 지닌 인물이 사람으로 보인다
8. (맞으면) 얼굴이 정말 풀리는 대상 **하나** — 둘이 아니라 하나

보이는 행동만 쓴다(`nervous` 대신 침 삼킴 · 떨리는 아랫입술 · 입으로 길게 들이쉬고 오므린 입술로 짧게 내쉬는 숨). **옷 · 카메라 · 색은 넣지 않는다** —
프로필은 옷이 바뀌어도 살아남아야 한다(옷은 ACTIVE REFERENCES · 시트). 몸은 네 값으로 정한다: 무게중심(가슴 · 턱이 높으면 자신 · 공격 · 서열, 어깨가 처지면
피로 · 두려움 · 복종) · 빠르기(급하고 들쭉날쭉 / 느리고 아낌 — 가장 위험한 사람이 가장 덜 움직인다) · 열림(펼친 어깨 · 손바닥 / 팔짱 · 숙인 고개) ·
숨(높고 빠름 / 낮고 느림 — 숨이 가장 정직하다. 방금 뛴 사람은 고른 목소리로 말하지 못한다).
예(지어낸 인물 — 틀로만):
```
Character acting as MINJA. Late 50s, a retired school principal, narrow-shouldered and very upright, her spine held a little too straight, as if a staff room is still watching her. One engine: she cannot bear to be the one who loses control. Vocal profile: a clear, precise mid-range voice with every consonant finished, slowing down and getting quieter, never louder, as she gets angry. Key physical habits: she straightens things that are already straight whenever a conversation turns against her; she smooths the cuff of her left sleeve just before she lies; her default face is a pleasant, attentive half-smile that hides that she is grading everyone in the room. Eye life: steady, measuring eyes moving from face to hands and back, slow deliberate blinks, a quick double blink when she is caught off guard. Walking style: a quiet "corridor patrol" — short even steps landing heel first, hands folded in front, head level. However, when someone mentions her late husband, the posture gives way for one breath: the shoulders drop, a hand finds the back of a chair, and she has to look at the floor before the half-smile comes back. Her face only truly softens for her granddaughter's drawings.
```

**② 장면마다 고쳐 쓴다 — 붙여 넣지 않는다.** PERFORMANCE 에는 화면에 있는 인물만, 인물마다 이 장면에 맞게 다시 쓴 산문 한 덩어리(엘리먼트면 `@{이름}` 으로 시작해 묶는다).
- 그대로 둔다: 정체 · 목소리 성질 · 대표 버릇과 그 계기 · 눈의 생기 · 감정의 흐름 — 컷이 바뀌어도 같은 사람으로 보이게 하는 몫. 프로필과 어긋나지 않는다.
- 이 장면에 맞춘다: 자세(앉음 · 섬 · 뜀 · 숨음) · 행동과 박자 · 지금 감정 · 시간대에 맞게 골라 키우고, 바꾸고, 뺀다.
- **못 하는 행동은 지우지 말고 옮긴다** — 서성이는 사람이 소파에 앉아 있으면 그 불안은 다리 떨기 · 손목 털기 · 종이 찢기로 나간다. 힘은 그대로, 나가는 곳만 바뀐다.
- 목록 · 소제목 · 라벨 없이 그 인물의 결로 쓴 산문.

**③ 목소리는 고정 — 장면마다 바꾸지 않는다.** 인물마다 목소리 문장 하나(1–2문장):
`"A [age]-year-old [origin · accent]. [Timbre and register]; [pace and delivery]; [temper — and how it shifts under pressure]."` (지역 억양은 사용자가 말했을 때만)
그 인물이 말하는 컷이면 AUDIO 의 그 대사 줄에 **글자 그대로** 붙이고, 말하지 않으면 뺀다. 연기 문단의 목소리 성질(빨라짐 · 갈라짐 · 속삭임)과 어긋나지 않게.
말의 결 — 가장 무서운 말은 가장 조용하게(소리 지르기는 약한 쪽의 것) · 멈춤은 그 안에서 무언가 일어날 때만(판단 · 결정 · 대답 거부) ·
대사 글자는 사용자가 준 그대로 두고, 전달에 끊김 · 겹침 · 흐린 끝을 적는다(너무 반듯한 전달은 길거리 인물을 죽인다).

**④ 큰 몸동작은 과정 말고 그 한가운데 상태로.** 모델은 넘어가는 과정에서 무너지고 상태는 잘 그린다 — `reaches into the bag, pulls the stone out, winds up`
대신 `mid-throw, arm fully extended, the stone just leaving his fingers`. 박자마다 상태를 잇는다. `seedance-quality.md` 1절 2(한 방향 · 끝에 닿는 움직임)는
그대로 — 그 끝을 상태로 적는다. 감정 변화는 2절 원인 사슬로.

**⑤ 여럿 · 공간.**
- 반응은 물결처럼 — 하나가 먼저, 다음이 반 박자 뒤, 셋째는 끝내 못 알아챈다. 똑같이 동시에 하지 않는다(일부러 맞춘 코미디만 예외).
- 사건 뒤 가장 값진 화면은 그걸 본 사람의 얼굴이다. 위협 앞에서는 모두 멈춘다 — 부산함 → 정지가 구두점.
- 움직임엔 동기가 있다 — 다가감(고조) · 등 돌림(무시 · 얼굴 숨기기) · 상대가 앉았는데 일어섬(주도권) · 싸우다 앉음(역설적 힘) · 문턱에서 멈춤(결정) · 짐 싸기 시작(몸으로 하는 최후통첩).
- 강한 사람은 조용하고 가만하고, 약한 사람이 만지작거리고 소리친다. 위험은 위험한 사람이 아니라 둘레의 긴장으로 — 폭력은 예고 없이 온다(뜸 들이는 위협 · 느린 고개 돌리기 X).
- 닳는 건 쌓인다 — 이야기 동안 지쳐 가는 인물은 장면이 바뀌어도 되돌리지 않는다(더 무겁고, 더 느리게).

**⑥ 넣기 전 점검(연기)** — 화면의 인물마다: 상대를 향한 동사로 된 원하는 것 · 실패하면 잃는 것(인물이 겁낼 만큼) · 보이는 박자 변화 2–4번 ·
상대 말이 끝나기 전에 시작하는 반응 · 손의 일과 그 멈춤 · 동기 있는 거리 변화 · 계기 있는 버릇 · 가면과 금 · 눈의 생기 · (말하면) 목소리 문장 그대로 ·
상태로 쓴 큰 동작 · 옷 · 카메라 · 색 없음 · 척도(`seedance-quality.md` 2절) 4 이상.

## 12. 보내기 전에

1. `references/prompt-logic.md` 대로 한 블록씩 대조하고 모순을 고친다.
2. `references/seedance-quality.md` 1절 열 가지(컷 규칙 · 끝에 닿는 움직임 · 원인 사슬 · 개수 · 세트 잠금 · 배분 · 잴 수 있는 말 · 동사 · 처음부터 · 한 줄씩 고치기)를 대조한다.
   금지문을 긍정형으로 바꿨는지(정해진 문구 넷 말고), 둥근 괄호가 AUDIO 의 음악 줄에만 있는지도 본다.
3. 보내기 스크립트 dry-run 이 짚는 "확인할 것"을 하나씩 보고 고치거나, 맞는 경우면 그대로 둔다.
4. 확인 카드는 할지 말지만 묻는다 — 영어 프롬프트는 사용자가 보자고 할 때만 보여 준다.

## 13. 해피완(HappyWan · 알리바바)일 때 — 틀은 공식 4단, 연출은 사내

모델 ID 에 `happywan` 이 들어가면(HappyWan · HappyWan Prime) **이 절이 3절 형식보다 먼저**다. 모드마다 쓰는 법은 **이 절에 다 있다** — 공식 가이드 `official:happywan-pe-en` 은 긴 예가 더 필요할 때 본다(사용자 12/8 "프롬프트 방식도 다르고 로직도 시댄스랑 다르다").

**언제 해피완인가** — 기본은 그대로 시댄스(2.5 초안 → 본편). 사용자가 해피완을 말했을 때 말고는 **시댄스로 안 되는 것**에만 권하고,
권할 때 이유 한 줄 + 아래 '보내기 · 기다리기'의 다른 점을 알린다. 그 과금 코드의 쓸 수 있는 모델(allowedModels)에 없으면 권하지 않는다.

| 필요 | 시댄스 | 해피완 |
|---|---|---|
| 한 호흡(한 번 생성) 길이 | 2.5 · 2.5 Flash 4~30초 · 2.0 4~15초 | 2~45초 |
| 레퍼런스 이미지(레퍼런스→영상 · 편집) | 2.5 30장 · 2.5 Flash 10장 · 2.0 9장 | 50장 |
| 레퍼런스 영상 · 오디오 길이(각각 합계) | 2.5 30.2초 · 2.0 15.2초 | 45초 |
| 소리 + 마지막 프레임 | 같이 못 켬 | 같이 됨 |
| 공식 가이드가 작업 종류로 다루는 것 | — | 화이트박스 → 완성 · 녹음 그대로 틀고 입 맞추기 · 클립 사이 채우기(10개까지) · 양쪽 연장 · 여러 키프레임 · 격자 |
| 초안 → 같은 구도 본편 | 2.5 있음(2.6 · Flash 는 없음) | 없음(바로 최종) |
| 4K · HDR | 2.5 · 2.6 4K 는 과금 코드 권한 · 2.0 4K 는 누구나 · HDR 없음 | HappyWan 1080p 까지 · **Prime 4K 는 누구나 + HDR**(앱 26.12.2001~) |

**틀 — 공식 4단.** 단순한 한 컷은 주체 · 장소 · 동작을 몇 문장으로 짧게 쓰고, 인물 · 컷 · 레퍼런스 · 싱크가 여럿이면 넷으로 나눈다.

```
[Overview]
One sentence: the kind of video, the main event and the mood — and the ending if it is set.

[Reference assets]
One line per asset — [Image N] / [Video N] / [Audio N] or @{name}: what it supplies, to whom or what, in which shots or time ranges.

[Overall direction]
Setting (place, time, weather, layout, landmarks), subjects (identity, wardrobe, props, voices that carry across shots),
visual style, and the rules for the whole video (sound, score, camera approach, what must stay consistent).

[Shot plan]
Shot 1 (0–6 s). Who is where and facing where; the action with its trigger and visible result; camera (shot size, placement, move); sound.
Shot 2 (6–14 s). Open with the incoming cut or transition, then what changes and how it picks up from shot 1.
```

- **사내에서 그대로 가져오는 것** — 영어 본문(대사 · 화면 글자만 원어로 따옴표 안), 감독으로서 카메라 · 렌즈 · 빛 · 색 · 연기를 정해 쓰기
  (공식도 사용자가 맡긴 곳은 채우라고 한다), 블로킹 수치(화면 x/y %, m), 연기는 감정 이름 대신 행동(1 · 6절 · 11절 연기 프로필), 컷 잇기(180° · 시선 ·
  쥔 손 — `seedance-quality.md` 7절), 레퍼런스는 넣을 때마다 따지기(why), 확정 에셋 · 엘리먼트 `@{이름}`, `prompt-logic.md` 논리 점검.
- **시댄스에만 쓰는 것 — 해피완엔 쓰지 않는다** — 3절 블록 이름(SCENE CONTEXT … POSITIVE LOCKS) · DECISIVE RULES · sd25 의 【】 틀,
  대사 `{ }` · 효과음 `< >` · 음악 `( )` 표기(해피완은 `He sets down the crate and says, "Last one."` 처럼 말하는 사람 옆에 따옴표, 소리는 문장으로),
  "소수 초 금지"(해피완은 컷 · 접촉 · 싱크 신호에 0.1초 단위를 써도 된다 — 전체 길이는 설정의 정수 초), 5초에 2,500~6,000자 밀도
  (복잡한 곳만 샷마다 자세히 — 공식 "Keep simple requests concise". 글자 한도 25,000자).
- **공통은 한 번, 다른 곳은 그 샷에** — 영상 내내 걸리는 것(장소 · 인물 · 화풍 · 소리 · 카메라 원칙)은 [Overall direction] 에 한 번만 쓰고, 어느 샷만 다르면 그 샷 줄에 예외로 쓴다
  (`The camera stays locked off.` + 샷 3에 `In this shot only, push in slowly to the key in her palm.` / `The whole video is lit by one cold blue source; the lantern in shot 2 is the only warm light.`).
- **빼 달라는 말은 해피완에선 써도 된다** — 시댄스의 '긍정형만'(1절 5 · `seedance-quality.md` 1절 6)과 무음 문장(같은 문서 3절 · `prompt-logic.md` 8절)은 해피완에 걸지 않는다.
  범위(영상 전체 · 한 샷 · 소리 종류)를 붙이고 남길 것을 바로 뒤에 쓴다 — `No score here; the tram bell and the crowd stay.` · `Leave out dialogue subtitles, but the timetable on the wall stays readable.`
  '대사 없음'은 대사만, '자막 없음'은 자막만 뺀다 — 말하지 않은 종류까지 막지 않는다.
- **화풍** — 말이 없으면 실사, 편집 · 연장은 원본 화풍 그대로. 정해졌으면 맨 앞에 화풍 말 1~3개 + **눈에 보이는 특징** 1~2개
  (`Needle-felt stop-motion: loose wool fibers catch the light, and each pose holds for a beat.`). 낱말만 쓰면 약하다 — 셀 셰이딩은 단단한 외곽선과 나뉜 명암, 수채는 번진 가장자리,
  먹선 일러스트는 굵은 윤곽과 평평한 색, 블록 · 미니어처는 이음새와 얕은 심도, 유화는 붓 자국으로 푼다.
  섞으면 대상마다 나눠 맡긴다(`The girl and her bag are 3D; the street behind her is a watercolor painting.`).
- **카메라** — 4절 · `seedance-quality.md` 4절을 쓰되 해피완은 이렇게 다르다.
  - 움직임은 하나가 기본, 이어야 하면 둘까지 — 언제 시작하고 겹치는지 적는다(`Track beside him until he stops at the gate, then push in on the padlock.` · `As the push-in begins, tilt down to her hands.`).
  - 렌즈는 낱말(`ultra-wide` · `wide` · `normal` · `telephoto` · `super-telephoto`)과 보이는 효과를 같이(`telephoto; the hills stack up close behind him`). 화각 도(°)만 쓰지 않는다.
  - 특수 기법은 이름만 쓰지 말고 보이는 것을 붙인다 — 돌리 줌(인물 크기는 그대로, 배경이 밀려나거나 다가옴) · 불릿 타임(멈춘 대상을 도는 방향) · 몸에 단 카메라(몸은 고정, 배경이 흔들림) ·
    나선 상승 · 하강(중심과 방향) · FPV(지나는 길과 기울기) · 접사(초점이 맞는 세부 하나) · 어안(휘는 자리) · 틸트시프트(또렷한 띠) · 소프트 포커스(번지는 밝은 가장자리).
  - 슬로모션은 시작하는 동작과 제 속도로 돌아오는 동작을 둘 다(`Slow motion starts as the glass leaves the tray and ends when it lands in his hand.`).
  - 컷은 이유로 고른다 — 동작 중 컷(같은 동작이 이어짐) · 시선 컷(그 사람이 보는 것) · 반응 컷(들은 사람의 얼굴) · 점프 컷(시간을 건너뜀). 새 샷 첫머리에 어떤 컷인지 쓴다.
  - 전환(가림 · 모양 맞춤 · 디졸브 · 와이프 · 페이지 넘김)은 사용자가 원할 때만. **계기는 앞 샷 끝, 받는 것은 뒤 샷 첫머리**에 쓴다
    (`Shot 1 ends as a passing bus fills the frame. Shot 2 opens as the bus clears to frame left; he is gone from the bench.`).
  - 동작 문장과 카메라 문장이 같은 움직임을 말하면 한 번의 일이라고 밝힌다(`This is the same turn, seen from behind.`) — 안 밝히면 두 번 한다.
- **연기 · 액션** — 6 · 11절 그대로, 한 번의 감정 변화에 몸의 신호는 하나둘만(시선 · 입 · 숨 · 손) 두고 언제 시작해 언제 풀리는지 쓴다. 주고받는 동작이 길면 평범한 박자는 한 구절로 줄이고
  핵심 한두 번만 방향 · 속도 · 상대의 반응까지 쓴다.

**레퍼런스** — 앱 표기 `[Image N]` · `[Video N]` · `[Audio N]` 그대로 쓴다(앱이 알리바바 표기로 바꿔 보낸다 — 공식의 `@Image1` 은 쓰지 않는다).
번호는 refs 순서대로 종류별로 센다. 한 줄에 ID · 대상 · 속성 · 범위(샷 · 시간). 같은 인물의 앞 · 옆 · 뒤 시트는 같은 사람으로 묶는다(옆모습은 그 인물의
왼 · 오른). 오디오는 셋 중 하나로 분명히 — 목소리 참고(새 대사를 그 목소리로) · 같은 말을 다시 생성 · 녹음 그대로 틀기(원본 구간과 결과에서 들어갈 자리).
오디오만으로는 못 만든다 — 공식 글은 된다고 적었지만 우리 앱이 받지 않는다. 그림이나 영상을 같이 넣는다.
**파일 조건** — 그림 50장(한 변 240~8,000px · 긴 변이 짧은 변의 8배까지 · 30MB · JPG · PNG · BMP · WEBP · TIFF · GIF — HEIC · HEIF 는 공식엔 되지만 우리 앱이 안 받는다, JPG 로 바꿔 넣는다), 영상 10개(하나 2~45초 · 합계 45초 · 한 변 240~4,096px · 8배까지 · 24~60fps · MP4 · MOV · 200MB), 오디오 10개(하나 2~45초 · 합계 45초 · WAV · MP3 · 15MB), 모두 합쳐 70개까지.

- **짧게 또는 목록으로** — 자산이 한둘이고 쓰임이 단순하면 문장 안에 넣는다(`The baker from [Image 1] works at the oven in [Image 2].`). 대상이나 쓰임이 겹치면 [Reference assets] 에 한 줄씩.
  자산 하나가 내내 한 가지만 맡으면 한 줄이면 된다.
- **조합마다 몫** — 그림은 생김새 · 장소 · 화풍, 영상은 움직임 · 카메라 · 박자, 오디오는 목소리 · 말 · 음악. 두 자산이 같은 속성(예: 옷)을 주면 어느 쪽을 따를지 쓴다.
- **여럿이 나온 자료** — 단체 사진 · 여럿이 움직이는 영상은 한 사람씩 결과 인물에 짝짓는다(`The person on the left in [Video 1] is Jun; the one carrying the crate is Mina.`).
  자리가 바뀌거나 가려져도 같은 짝이라고 쓴다. 키 · 체격 차이가 중요하면 나란히 선 그림을 한 장 넣고 `Use [Image 3] only for their relative height and build.`
- **구도만 빌리기** — 해피완은 그림 구도를 참고로 쓸 수 있다(2절의 '구도를 따르라고 쓰지 않는다'는 시댄스 이야기). 그림에 맡기고 끝내지 말고 대상 · 화면 자리 · 크기 · 앞뒤 관계를 글로 같이 쓴다
  (`Borrow only the framing of [Image 2]: the boat small at lower right, the pier crossing the foreground.`). 그림과 똑같아야 하면 첫 프레임이나 키프레임으로.
- **자세 · 동선** — 자세 그림은 순서를 매긴다(`Poses in order: [Image 1], then [Image 2], then [Image 3].`). 동선을 그린 그림은 사람이 가는 길과 카메라가 보는 방향을 글로 옮기고 선은 빼라고 쓴다
  (`She follows the red line in [Image 4] from the stairs to the exit; the camera faces the exit. The drawn lines do not appear.`).
- **글씨체** — 모양을 빌릴 그림과 실제 글자를 따로(`Use the brush lettering style of [Image 5]. The sign reads "달빛상회".`).
- **레퍼런스 고르기** — 클로즈업엔 또렷한 얼굴, 전신 동선엔 머리부터 신발까지, 도는 샷 · 뒷모습엔 옆 · 뒤 그림. 단순한 배경 · 고른 빛 · 같은 옷과 머리. 앉거나 쥔 채 시작하면 무게 · 손발 · 소품 자리가 보이는 그림.
  목소리는 한 사람만 말하는 깨끗한 녹음.
- **못 열어 본 자료** — 번호 · 맡길 역할 · 구간은 그대로 쓰고, 안에 무엇이 있는지는 지어내지 않는다. 결과를 가르는 내용이면 그것 하나만 묻는다.
- **한도를 넘을 때** — 꼭 쓸 것 · 고칠 원본 · 인물과 소품 · 키프레임 · 핵심 동작 · 싱크 맞출 소리를 남기고 겹치는 자료부터 뺀다. 빼거나 순서를 바꾸면 본문의 번호와 구간도 다시 맞춘다.

**모드별 — 언제 · 첫 문장 · 꼭 쓸 것 · 쓰지 말 것 · 예**

**① 글→영상(`text_to_video`)**

- 언제 — 그림 없이 글로 다 정할 때. 31~45초 한 호흡도 여기서 된다.
- 첫 문장 — 누가 무엇을 하는지, 끝이 정해졌으면 마지막에 보이는 것까지. 길이 · 비율로 시작하지 않는다.
- 꼭 쓸 것 — 인물 생김새 · 옷 · 소품, 장소와 기준물 두셋(문 · 창 · 탁자), 빛, 샷마다 시작 상태 → 계기 → 동작 → 보이는 결과, 카메라, 소리.
- 긴 영상 — ① 이야기가 길면 한 줄기만 고른다 ② 사건을 '그래서'로 이어지게 늘어놓는다 ③ 구간의 끝 상태가 다음 구간의 시작이 되게 한다 ④ 샷 줄은 앞에서 이어받는 것(자리 · 쥔 것 · 옷 상태)으로 열고
  이번에 바뀌는 것 하나를 쓴다. 컷 수는 5절 표의 16~30초 칸을 기준으로 늘린다.
- 쓰지 말 것 — `[Image N]`, 분위기 낱말뿐인 문장, 샷마다 같은 설정 되풀이.
- 예 — `A night baker pulls the first tray from the oven, and the video ends as the street lights go out behind him.` · 다음 샷 `Shot 3. The tray is still on his shoulder as he backs through the door; the cold air turns the steam white.`

**② 첫 프레임(`image_to_video_first`)**

- 언제 — 첫 화면이 그 그림 그대로여야 할 때.
- 첫 문장 — 그 그림에서 **처음 일어나는 움직임**.
- 꼭 쓸 것 — 움직이는 순서, 카메라가 가서 멈추는 화면, 소리, 끝 상태. 그림에 없는 사람 · 물건은 어디서 어떻게 들어오는지. 비율은 `adaptive`(그림을 따른다).
- 쓰지 말 것 — `[Image 1]`(refs 의 role 로 넘긴다 — 본문에 쓰면 보내기 점검이 멈춘다), 그림을 다시 묘사하기, 그림과 다른 옷 · 빛 · 화각.
- 예 — `The courier lowers his hand from the doorbell and steps back. A light comes on upstairs; he looks up. Pull out slowly until the whole house is in frame. Crickets, then one window sliding open.`

**③ 첫·끝 프레임(`image_to_video_first_last`)**

- 언제 — 시작과 끝 화면이 둘 다 정해졌을 때. 중간 화면까지 정해졌으면 ④의 키프레임으로.
- 첫 문장 — 첫 상태에서 끝 상태로 가는 변화 한 문장.
- 꼭 쓸 것 — 사이의 움직임을 차례로, 두 그림에서 달라진 것마다 까닭(불이 켜짐 · 겉옷을 벗음 · 자리를 옮김), 그대로인 것(얼굴 · 옷 · 쥔 손), 카메라가 끝 구도에 닿는 길. 그 시간 안에 될 만큼만.
  두 그림의 비율이 다르면 첫 그림이 기준이 된다 — 처음부터 같은 비율로 준비한다.
- 쓰지 말 것 — `[Image N]`, 두 그림을 하나씩 묘사하고 사이는 비워 두기.
- 예 — `The packed studio empties into a bare room. She rolls up the last canvas, carries it out past the camera, and the door swings shut; the afternoon light slides from the wall to the floor. The camera drifts back to the far corner and stops.`

**④ 레퍼런스→영상(`multimodal_reference`)** — 쓰임이 여럿이다. 맞는 것을 고르고, 섞이면 자산마다 역할을 나눈다. 첫 문장엔 새로 만드는 것과 자산의 몫을 쓴다
(`A new scene in the repair shop: [Image 1] is the owner, [Image 2] is the room, and [Video 1] gives only the way he turns the wrench.`).

- **여러 키프레임** — 언제: 중간 화면까지 그림 그대로 지나야 할 때.
  - 첫 문장 `Open on [Image 1], reach [Image 2] as the lid comes off, and end on [Image 3].`
  - 꼭 — 그림 순서, 그림과 그림 **사이마다** 무엇이 움직이고 카메라가 어떻게 가는지, 쥔 것 · 자세가 이어지는지. 생김새만 주는 그림은 따로 밝힌다(`[Image 4] is only her face, never a frame.`).
  - 비율은 `adaptive`, 그림끼리 비율이 다르면 첫 파일이 기준이다. 쓰지 말 것 — 그림을 늘어놓기만 하고 사이를 비워 두기.
- **격자(한 장에 여러 칸)** — 언제: 칸 하나하나가 연속 키프레임일 때.
  - 첫 문장 `The six panels of [Image 1] are consecutive keyframes, left to right, top row first.`(순서를 안 정하면 이 순서)
  - 꼭 — 칸마다 인물 자리 · 구도 · 샷 크기를 맞추고, 칸 사이를 한 줄씩(`Panel 2 to 3: she turns the key while the camera slides right; the lock clicks.`). 비율은 `adaptive`.
  - 쓰지 말 것 — 칸 테두리 · 번호가 화면에 남게 두기(`Render full frames without the panel borders or numbers.`).
- **콘티 · 만화** — 언제: 그림이 이야기 순서와 대강의 구도만 줄 때. **키프레임과 다르다** — 그림과 똑같이 맞추지 않는다.
  - 첫 문장 `The panels of [Image 1] give the order of events and a loose framing; the girl's looks come from [Image 2].`
  - 꼭 — 칸 번호가 있으면 그 번호대로, 그림에 없는 연기 · 빛 · 카메라 · 소리는 우리가 채운다. 꼭 그대로여야 하는 칸만 따로(`Panel 4 is an exact keyframe; the rest are a guide.`).
  - 쓰지 말 것 — 만화의 말풍선 · 효과음 글자를 화면에 옮기기(사용자가 원할 때만).
- **상세 페이지 · 설치 안내 · 교재 · 포스터** — 언제: 자료의 내용을 영상으로 풀 때.
  - 첫 문장 `Show the four assembly steps in [Image 1], in that order, one shot per step.`
  - 꼭 — 사실 · 순서 · 문구는 자료 그대로, 화면에 띄울 글자는 정확한 문구와 자리까지(`The only on-screen text is "STEP 1" to "STEP 4", lower left.`). 쓰지 말 것 — 자료에 없는 성능 · 숫자 · 단계.
- **화이트박스(블록아웃) → 완성** — 언제: 회색 도형 영상의 동선 · 카메라 · 컷을 그대로 살려 완성 화면으로.
  - 첫 문장 `Turn the grey blockout in [Video 1] into live-action footage; who moves where, how the camera travels and where it cuts all stay.`
  - 꼭 — 도형마다 무엇이 되는지(`The red figure is the woman in [Image 1]; the grey box is the delivery van in [Image 2].`), 가져올 것(동선 · 카메라 · 컷 · 소리) 중 사용자가 말한 것만. 길이는 `-1`(자동)이 기본.
  - 거친 화이트박스는 자리 · 길 · 순서 · 카메라만 따르고 생김새는 레퍼런스와 글이 정한다. 정교한 화이트박스는 형태까지 지키고 다시 칠할 대상 · 색 · 재질만 쓴다. 정지 그림이면 자리 · 공간 · 가림만 준다 — 움직임은 글로.
  - 컷 — 눈으로 확인한 컷만 시각으로(`Keep the source cut at 4.2 s.`), 확인 못 했으면 `Follow the edit of [Video 1] from the doorway to the stairs.`
  - 소리 — 사용자가 말하지 않았으면 본문에 쓰지 않는다. 전부 쓰면 `Keep its full audio track.` 한 번, 일부면 원본 구간과 결과 자리(`Play its 2–5 s audio under shot 2.`). 한 영상의 화면 · 소리 지시는 한 줄에 모은다.
  - 쓰지 말 것 — 도형의 회색 · 색을 완성 화면의 색으로 두기, 사용자가 말하지 않은 화이트박스 속 세부 되살리기.
  - 화이트박스를 만들 때 — 우리 팀은 FL 블록아웃 스튜디오로 만든다. 인물은 구 머리 + 원통 몸(팔다리 · 얼굴 없음)이고 **인물마다 색 하나를 끝까지**(나갔다 들어와도, 컷이 바뀌어도), 배경 · 소품은 인물과 다른 색,
    소품은 주인이 바뀌어도 같은 색. 동물은 단순한 덩어리, 제품 · 차는 알아볼 윤곽과 움직이는 부위까지. 문은 지나갈 만큼 열고, 건넨 뒤 누가 쥐었는지 보이게, 핵심 동작은 처음부터 결과까지 보이고 결과에서 잠깐 멈춘다.
    카메라는 사건이 나기 전에 자리를 잡는다. 경로 선 · 축 · 카메라 표시는 숨긴다. 손발 연기가 중요하면 원통으로는 안 보인다 — 동작 영상을 `[Video 2]` 로 따로 넣는다.
- **녹음 · 립싱크 · 목소리** — 언제: 소리가 화면을 끌고 갈 때. 길이는 `-1`(자동)이 기본, 녹음을 그대로 틀면 녹음 길이(올림한 정수).
  - 첫 문장 — 그대로 틀기 `Play [Audio 1] from 0–8 s and lip-sync the clerk to it.` / 목소리만 `Use [Audio 1] only as the clerk's voice; she says the new line in shot 2.` /
    같은 말 다시 만들기 `Regenerate the words of [Audio 1] in a tired whisper.`
  - 소리가 둘이면 몫을 나눈다 — `[Audio 1] sets his voice; [Audio 2] sets only the pace and the hesitation.`
  - 일부만 틀면 원본 구간과 결과 자리를 쓰고, 말이 끝까지 들릴 시간을 준다. 입은 완성본에서 들리는 말에 맞춘다.
  - 녹음 속 낱말에 동작을 맞추려면 먼저 그 낱말과 시각을 확인한다(`On the word "stop" at 3.4 s, his hand comes down.`) — 확인 못 했으면 시각을 쓰지 않는다.
  - 쓰지 말 것 — 참고인지 그대로 트는 것인지 밝히지 않은 `use [Audio 1]`.
- **리믹스(틀만 빌려 새 이야기)** — 언제: 기존 영상의 인물 관계 · 공간 · 카메라 · 편집 리듬 중 **고른 것만** 남기고 이야기를 새로 만들 때. 원본 화면을 고치는 일이면 편집(⑤)이다.
  - 첫 문장 `Borrow the two brothers' relationship and the cutting rhythm of [Video 1] for a new story: they run a repair shop on a night ferry.`
  - 꼭 — 남길 것을 이름으로, 버릴 것(원래 줄거리 · 대사 · 소리)도 한 줄, 새 이야기의 준비 → 반전 → 끝. 쓰지 말 것 — `in the style of [Video 1]` 한마디로 끝내기(영상은 움직임 · 컷 · 소리까지 통째로 따라온다 — 2절).
  - 예 — `Keep who leads and who follows, and the quick cuts on each handover. Drop the original plot and dialogue. The younger brother fixes the engine alone; when the lights return, the older one hands him the captain's cap.`

**⑤ 편집(`edit_video`)** — 비율 adaptive · 길이 자동(앱이 고정).

- 언제 — 원본 화면이나 소리를 두고 일부만 바꿀 때.
- 첫 문장 — 고칠 원본 `[Video N]` 하나 + 자리 + 바꿀 것(`Between 6 and 9 s of [Video 1], swap only the suitcase the driver lifts into the trunk for the one in [Image 1].`).
- 꼭 쓸 것
  - 자리는 시간 · 샷 번호 · 사건 중 가장 분명한 것. 되풀이되는 사건은 몇 번째인지(`the second time the door opens`). 고칠 구간과 레퍼런스에서 가져올 구간은 따로 적는다.
  - 여러 곳이면 원본 순서대로 자리 · 대상 · 바꿀 것. 두 편집이 겹치면 한쪽의 '그대로 두라'가 다른 편집을 막지 않는지 본다.
  - 비슷한 사람 · 물건은 짧은 단서로 가린다(`Swap whoever is carrying the ladder for the man in [Image 1].`). 컷 · 가림 · 자리바꿈 뒤에도 같은 짝이다.
  - 지킬 것은 한 번에(`Keep the rest of the source footage.`). 연기 · 대사 · 쥔 것 · 카메라 · 빛을 꼭 잠가야 하면 그것만 이름으로. 소리 전체는 `Keep the full original audio of [Video 1].` 한 줄이 대사 · 효과음 · 음악 · 타이밍을 다 덮는다.
- 쓰지 말 것 — 장면을 처음부터 다시 묘사하기, 정지 그림 한 장에 온전한 동작을 맡기기(그림은 생김새 · 자세까지 — 움직임은 글이나 영상), 원본을 지목하지 않기.
- 결과는 원본보다 최대 0.2초 짧을 수 있다 — 맨 끝에 중요한 순간을 두지 않고, 이어 붙일 때 길이를 다시 잰다.

| 고칠 것 | 꼭 적을 것 | 예 |
|---|---|---|
| 인물 · 물건 | 더하기 · 빼기 · 바꾸기 · 속성 하나 중 무엇인지. 인물은 얼굴만 / 옷만 / 전체 — 얼굴만이면 원본 옷을 둔다. 쥔 것 · 기댄 곳 · 닿는 것이 새 대상에 이어지게 | `In [Video 1], replace only the face and hair of the man by the window with [Image 1]. Keep the source coat and the cup in his right hand.` |
| 배경 전체 | 한 문장이면 된다. 뺄 것 · 더할 것만 따로 | `Edit [Video 1]: replace the background throughout with [Image 2]. Remove the parked cars.` |
| 표정 · 동작 | 원본 동작 한 구절 + 바라는 동작, 길이 · 닿는 곳 · 방향 · 원본으로 돌아가는 곳 | `Edit [Video 1]: as he reads the letter, change the smile to a held breath that lasts until he folds the page.` |
| 그림 · 애니 요소 넣기 | 들어오는 때 · 화풍 · 자리와 움직임 · 사람 앞뒤 가림 · 나가는 때 | `At 3 s of [Video 1], add a chalk-drawn bird that flies in from frame right, passes behind her shoulder and is gone by 6 s.` |
| 시각 효과 | 구간 · 모양 · 어디서 시작해 무엇에 닿는지 · 대상을 따라가는지 · 사라지는 때 | `In seconds 2–5 of [Video 1], add thin frost that spreads from his fingertips across the glass, follows his hand and melts when he lets go.` |
| 색 · 화풍 | 범위, 보정 · 흑백 · 색 입히기 · 화풍 중 무엇, 한 번에 / 서서히, 남길 곳 | `Over 2–6 s of [Video 1], change the market stalls to grey bit by bit until only the oranges in her basket stay orange.` |
| 카메라 | 움직임 · 각도 · 샷 크기 · 렌즈 중 무엇. 돌기는 대상과 길, 시작은 그 자리의 원본 화면 | `In shot 2 of [Video 1], change the locked frame to a slow quarter orbit around the statue, starting from the source framing.` |
| 대사 · 목소리 | 말하는 사람 · 구간 · 새 대사 **전체** · 립싱크. 목소리만 바꾸면 원래 말 그대로라고 | `Edit [Video 1]: in shot 3, change the guard's line to "Gate four is closed." and match his lips. Keep the crowd noise.` |
| 음악 · 효과음 | 어느 층을 빼고 넣는지, 구간, 남길 소리 | `Edit [Video 1]: remove the music only. Keep the dialogue and the waves.` |
| 자막 | 대사 · 목소리만 고치면 원본 자막을 둘지, 새 대사에 맞춰 그 구간만 바꿀지 | `Change the subtitle in seconds 5–7 of [Video 1] to "Gate four is closed." Keep all other subtitles.` |
| 잡티 · 흐림 | 구간이나 부분 + 살릴 세부 | `Edit [Video 1]: remove the noise from the dark ceiling in seconds 0–5. Keep the grain of the wooden beams.` |

- **무음은 넷을 가린다** — 전체 무음(설정의 소리도 끈다) · 음악만 빼기 · 대사만 빼기 · 한 구간만 조용히. 원본에 소리가 원래 없으면 '유지'가 아니라 넣을 소리를 적는다.

**⑥ 연장 · 사이 채우기(`extend_video` — 영상만, 10개까지)** — 비율은 adaptive(앱이 고정)라 이어 갈 구도는 글로 쓴다.

- 언제 — 원본의 뒤 · 앞 · 양쪽에 새 구간을 붙이거나, 클립 사이의 빈 곳을 메울 때.
- **나오는 것이 다르다** — 뒤나 앞 한쪽이면 **새로 붙은 구간만** 나온다(원본과는 편집에서 이어 붙인다). 양쪽이면 원본까지 합친 한 편이 나오고 길이 설정도 원본 + 앞 + 뒤다. 확인 카드에 어느 쪽인지 한 줄로 알린다.
- 첫 문장 — 뒤 `Continue the action after the end of [Video 1].` / 앞 `Lead into the first frame of [Video 1].` / 양쪽은 둘 다 쓰고 앞 사건과 뒤 사건을 각각.
- 꼭 쓸 것 — 이음매 프레임의 자리 · 보는 방향 · 쥔 것 · 화면 크기 · 움직임 빠르기 · 소리, 새로 일어날 일과 끝 상태. 뒤로 이으면 원본 마지막 프레임에서, 앞에 붙이면 원본 첫 프레임에 닿게.
- 쓰지 말 것 — 그림 · 오디오 레퍼런스(앱이 안 받는다 — 새로 나오는 사람 · 장소는 글로), 원본에서 이미 끝난 동작을 다시 시키기, 원본과 다른 화풍.
- 예 — `Continue the action after the end of [Video 1]. He is still at frame left, facing right, the rope in both hands. He ties it to the post, tests the knot once and walks out of frame right. Same medium shot; the gulls and the engine hum carry on.`
- **사이 채우기** — 클립을 순서대로 세우고, 빈 곳마다 앞 클립의 끝 상태 → 빠진 동작 → 뒤 클립의 첫 상태를 쓴다. 컷 방식 · 전환 · 음악만 빌릴 영상은 역할을 따로 밝힌다(이 영상도 10개 안에 센다).
  예 — `Add a connecting shot between the end of [Video 1] and the start of [Video 2]. [Video 1] ends with her hand on the car door; [Video 2] opens with her at the lobby desk. She shuts the door, crosses the wet forecourt and enters, moving screen-left to screen-right throughout. [Video 3] is only a reference for the whip-pan transition.`

**시간 · 대사** — 길이 · 비율은 설정으로(본문에 쓰지 않는다), 샷 구간 · 대사 신호는 본문에(`Shot 5 (12–15 s)`). 대사는 말하는 동안 초당 영어 5단어
(중국어 10자)를 넘지 않게 — 보통 속도로 읽는 시간에 숨 · 멈춤 · 그 전에 끝나야 할 동작을 먼저 잡고 나서 컷을 둔다. 음악을 끝까지 깔면 길이를 그 음악에
맞춘다. 원본 시각(`the action at 3–5 s in [Video 1]`)과 결과 시각은 따로 적는다.

- **시각은 필요한 곳만** — 사용자가 총 길이만 말했으면 초를 지어 붙이지 말고 샷 순서와 사건 신호로 쓴다(`As the kettle clicks off, she turns.`). 컷 · 접촉 · 대사처럼 꼭 맞아야 할 곳만 초로.
  맨 끝 신호가 소수 초면 길이는 올려 잡는다(마지막 말이 10.9초에 끝나면 11초).
- **보통 속도와 상한은 다르다** — 위 5단어 · 10자는 넘으면 줄이라는 **상한**이다. 보통 속도의 주 대사는 중국어 초당 4.5자쯤, 지시가 따로 없는 짧은 조연 대사만 6자쯤. 영어는 15초에 25~30단어(`seedance-quality.md` 3절)로 잡고,
  한국어는 공식 수치가 없으니 소리 내어 읽어 잰다. 천천히 · 숨 · 끝을 끄는 말은 시간을 더 준다. 녹음은 그 녹음의 길이 그대로.
- **대사는 따옴표 안에 한 번** — 빠르기 · 강세 · 멈춤 · 끝 올림은 따옴표 밖에(`She says, "I never asked." Stress "never"; the last word rises.`). 숫자 · 단위 · 약어는 읽는 법을 붙인다(`"KTX", read letter by letter`).
- **소리마다 출처** — 화면 속 말 · `voice-over` · `inner monologue` · 노래 · 효과음 · 소리 없이 입만(`silently mouths`)을 가린다. 겹치면 언제 들어오고 줄고 끝나는지(`The radio dips under her line and returns after it.`).
- **자막과 화면 글자는 따로** — 대사 자막 · 제목 · 간판을 나눠 정확한 문구와 자리를 쓴다(`Title "첫차" centered in the lower third for shot 1 only.`).
- **음악 일부만 쓰면** 그 구간 길이에 맞춘다. 음악과 영상 길이가 다르면 확인 카드에 알린다.
- **소리 요구가 부딪히면 묻는다** — '소리를 새로 만들어 줘'와 '원본 소리 그대로'가 같이 오면 어느 쪽인지 하나만 묻는다. 영상의 동작만 빌리는 건 소리와 상관없다.

**보내기 · 기다리기(시댄스와 다른 점)** — 초안이 없다: 1080p 까지 바로 최종이고(**해상도를 따로 말하지 않았으면 1080p · mp4**, 4K 를 말하면 Prime 4K — 사용자 12/21 ·
해상도 없는 해피완은 보내기 점검이 멈추고 1080p 를 알린다, 앱 시작값 720p 로 흘러가지 않게), 480p 로 본 것을 1080p 로 다시 보내면 **다른 결과**가 나온다
(같은 구도로 키우는 본편이 없다) — 연출이 정해지면 최종 해상도로 보낸다. 회사 전체에서 동시에 5개 — 넘치면 실패가 아니라 대기열(queued)이고
보통 6~15분 걸린다, 같은 것을 다시 보내지 않는다. 생성 중 앱을 24시간 넘게 끄면 결과를 잃는다. BytePlus 에셋 ID 는 못 쓴다(그 파일을 경로로 —
실사 얼굴 인증 없이 원본 그대로 나간다. 실존 인물 · 유명인을 쓰지 않는 규칙은 같다). 소리와 마지막 프레임을 같이 받을 수 있다. 출력 형식은 **mp4** — mov 는 ProRes 4444 편집용 원본(1080p 30초 약 1GB · 앱 화면은 재생 사본이 생길 때까지 검게)이라 사용자가 mov · 편집용 원본을 콕 집어 말했을 때만(사용자 12/13 · 앱 26.12.1301 — 저장된 영상 형식 취향 mov 도 해피완엔 쓰지 않는다).
Prime 은 같은 기능에 값이 약 1.4배 — 급할 때만.

**Prime 4K · HDR(앱 26.12.2001~)** — 4K 는 HappyWan Prime 만 되고 권한이 필요 없다(시댄스 2.5 · 2.6 4K 는 과금 코드 권한). 4K 는 **mp4(H.265 10비트)로만** 나온다 —
mov 를 적으면 보내기 점검이 멈춘다(앱도 거절). HDR 은 `dynamic_range: "hdr"`(기본 sdr) — **4K 에서만**, 값은 4K 초당 값에 조금 더(공식 값표의
4K HDR 줄 — 확인 카드 예상 값에 'HDR 초당 … 포함'). 4K 의 글→영상 · 레퍼런스는 비율 `"DCI"`(17:9 · 4096×2160)도 된다 — 4K 의 16:9 가 곧 UHD(3840×2160).
편집 · 연장이 4K 를 받는지는 공식 문서에 없다(확인 전) — 그 둘은 1080p 로.
첫(끝) 프레임 · 편집 · 연장에는 DCI 가 없다. 어긋난 값(4K 아닌 HDR · 다른 데의 DCI · 4K mov)은 앱도 거절한다(사람이 화면에서 보낼 때만 SDR · 16:9 · mp4 로 바뀐다) —
보내기 점검이 보내기 전에 멈춘다. 4K · HDR 은 사용자가 말했을 때만 — 파일이 크고 값이 비싸다. 시댄스 4K 권한이 없는 과금 코드에서 4K 가 꼭 필요하면
점검이 '권한 없이 되는 4K'(시댄스 2.0 — 15초까지 → HappyWan Prime 순)를 같이 알린다 — 바꿀지는 사용자에게 묻는다(Prime 이면 프롬프트를 이 절 틀로 다시).

**점검** — 보내기 스크립트는 해피완에 시댄스 전용 점검(소수 초 · `{ }` 표기 · 【】 틀 · 블록)을 걸지 않고, 에셋 ID · 편집 원본 지목 · 연장 방향 ·
대사 밀도 · Prime 4K 규칙(mp4 · HDR 은 4K · DCI 는 4K 글→영상 · 레퍼런스)을 본다. 시댄스로 보내려던 작업이 길이 · 레퍼런스 수를 넘으면 "HappyWan 계열이면 된다"고 같이 알려 준다(그 과금 코드에 있을 때만) —
모델을 바꿀지는 사용자에게 묻는다.

**보내기 전 사람 점검(해피완)** — 12절 1 · 3 · 4번에 이것을 더한다.

1. 요청 — 인물 수 · 사건 순서 · 끝 · 정확한 문구가 다 있고, 전체 규칙과 한 샷 예외가 서로 지우지 않는가.
2. 자산 — 번호마다 맡은 것 하나와 범위가 있고, 넣었는데 안 부른 자산이 없는가. 열어 보지 못한 것을 본 것처럼 쓰지 않았는가.
3. 컷 — 컷마다 시선 · 보는 방향 · 자리 · 쥔 것 · 빛이 이어지는가. 샷 안의 사건과 실제 컷이 헷갈리지 않는가.
4. 소리 — 말하는 사람 · 정확한 말 · 신호가 줄마다 맞고, 말 앞뒤의 숨 · 동작 시간이 있는가. 목소리 참고 · 새 대사 · 원본 녹음의 범위가 갈리는가.
5. 모드 — 첫 · 끝 화면, 화이트박스의 컷, 편집 구간, 연장 방향, 사이 채우기의 빠진 동작이 적혔는가. 길이 · 비율이 본문에 새어 들지 않았는가.

**예 — 레퍼런스→영상, 8초**(그림 2 · 영상 1 · 오디오 1)

```
[Overview]
Live-action: a watchmaker brings a stopped clock back to life and tells the boy beside him that it is on time again.

[Reference assets]
[Image 1] is the watchmaker's face, hair and grey work coat throughout.
[Image 2] is the workshop: the bench, the window and the wall of clocks. Leave out the people in the photo.
[Video 1] supplies only the way he winds the key, from its 2–4 s, for shot 1.
[Audio 1] is the voice reference for his line in shot 2; the words come from the shot plan.

[Overall direction]
A narrow workshop in late afternoon. Low sun enters from the window on frame left; dust hangs in the light. The bench stays in the foreground, the wall of clocks behind it. The boy, about nine, in a navy school jumper, stands at the right end of the bench in both shots. The camera is locked off except for the push-in in shot 1. No music. Keep the ticking and the small metal sounds. No dialogue subtitles.

[Shot plan]
Shot 1 (0–4.5 s). Medium shot across the bench; the mantel clock is silent. He turns the key three times, as in [Video 1], and lets go. The pendulum swings once and keeps going, and the ticking starts with that first swing. Push in slowly from the first turn and stop on the clock face.
Shot 2 (4.5–8 s). Cut to a close two-shot; his hand is still resting on the clock. He looks from the dial to the boy and says, "Right on time." The last word drops almost to a whisper. The boy leans in. The ticking runs to the end.
```

## 14. MiniMax(H3 · H3 Highspeed)일 때 — 틀은 공식 스킬 구조(세 칸 · 레퍼런스는 여섯 칸), 연출은 사내

모델 ID 가 `MiniMax-H3` 로 시작하면(MiniMax H3 · H3 Highspeed — 시댄스 앱 MiniMax 판) **이 절이 3절 형식보다 먼저**다.

- **공식 프롬프트 스킬** — MiniMax H3 저장소의 `h3-prompt-writing`(12/14 기준, 사용자 12/14 알려 줌). 그 저장소 라이선스(MiniMax H3 Community License)는
  **대한민국을 적용 지역에서 뺀다** — 그래서 저장소에 복사하거나 커넥터로 나눠 주지 않고, 이 절이 그 구조를 우리 말로 옮긴 것이다(칸 이름 · 순서 · 정렬 문장은 그대로).
- **왜 그 구조로 직접 쓰나** — MiniMax 공식 흐름은 짧은 요청 → Context-IR(요청을 이 구조로 늘림) → 생성이다. 앱은 Context-IR 을 부르지 않고 받은 글을 그대로 보낸다
  (H3 · Highspeed 엔 프롬프트 늘리기도 없다). 그러니 **우리가 Context-IR 자리에서 이 구조로 완성해 보낸다** — 공식 문서의 짧은 예시(`official:minimax-video-prompts`)는
  그 모양대로 짧게 보내지 않는다 — 그 예시들이 보여 주는 쓰임 여섯은 아래 '쓰임별'에 우리 구조로 옮겨 두었다. 모드 · 입력 한도는 `official:minimax-video`.

**언제 MiniMax 인가** — 기본은 그대로 시댄스(2.5 초안 → 본편). 사용자가 MiniMax 를 말했을 때 말고는 **장점이 필요할 때만** 권한다 — 2K(H3 만) ·
레퍼런스 오디오로 목소리 맞추기 · 싸게 여러 안 보기(Highspeed). 권할 때 이유 한 줄 + 아래 '보내기'의 다른 점을 알린다. **아직 우리 작업으로 실측 전**이라
길이를 안 말했으면 짧게(4~5초) 하나 보내 보고 이어 간다. 그 과금 코드의 쓸 수 있는 모델(allowedModels)에 없으면(팀에 MiniMax 키가 없거나 앱 업데이트 전) 권하지 않는다.
값은 카탈로그(공식 달러)로 — 같은 해상도면 Highspeed 가 H3 보다 싸다.

| | 시댄스 | MiniMax H3 | MiniMax H3 Highspeed |
|---|---|---|---|
| 해상도 | 480p(초안) · 720p · 1080p · 4K | 768P · **2K**(480P 는 앱에서 뺌) | 480P · 768P(2K 없음) |
| 길이 | 2.5 4~30초 · 2.0 4~15초 · -1 자동 | 4~15초 정수(자동 없음) | 같음 |
| 초안 → 같은 구도 본편 | 2.5 있음 | 앱에 없음(바로 최종) | 없음 |
| 편집 · 연장 · 마지막 프레임 받기 | 있음 | 앱에 없음 | 앱에 없음 |
| 레퍼런스(이미지 · 영상 · 오디오) | 2.5 30 · 10 · 10 / 2.0 9 · 3 · 3 | 9 · 3 · 3, **합쳐 12개** · 영상 · 오디오는 각 2~15초 · 합계 15초 | 같음 |
| 프레임과 레퍼런스 섞기 | 모드마다 | 못 섞는다(첫 · 끝 프레임 모드에 레퍼런스 없음) | 같음 |
| 프롬프트 | 블록 형식, 5초에 2,500~6,000자 | 공식 구조, 7,000자까지 | 같음 |

해상도 이름이 다르다 — 768P 가 시댄스 720p 자리, 2K 는 1080p 보다 크다(4K 는 없음). 사용자가 "1080p" 라고 하면 H3 의 2K 또는 768P 중 무엇을 말한 건지 묻는다.

파일 조건 — 그림 · 영상은 한 변 256~5760px, 가로÷세로 2:5~5:2. 그림 30MB(JPG · PNG · WEBP · GIF 는 첫 장 — HEIC 는 우리 앱이 안 받는다), 영상 50MB(H.264 · H.265), 오디오 15MB(WAV · MP3). 아주 긴 파노라마나 세로 띠 그림은 먼저 잘라 넣는다.

**모드 → 공식 이름 · 틀**

| 앱 mode | 공식 | 맨 첫 줄 | 칸 |
|---|---|---|---|
| `text_to_video` | T2VA | 없음 | `integrated_multimodal_description` · `overall_soundscape` · `non_diegetic_music` |
| `image_to_video_first` | I2VA | 첫 프레임 정렬 문장 | 같은 세 칸 |
| `image_to_video_first_last` | FL2VA | 첫 · 끝 프레임 정렬 문장 | 같은 세 칸 |
| `multimodal_reference` | Ref2VA | 없음 | `subject_definitions` · `summary` · `retention_analysis` · `detailed_description` · `overall_soundscape` · `non_diegetic_music` |

칸 이름은 줄 맨 앞에 `이름:` 으로, 칸 사이는 빈 줄. 끝 프레임만 주는 L2VA 는 앱에 없다.

**정렬 문장(프레임 모드) — 맨 첫 줄에 이 글 그대로, 다음 빈 줄**

```
I2VA:  For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.
FL2VA: How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.
```

FL2VA 의 N 은 마지막 샷 번호, S.SS 는 영상 길이(소수 둘째 자리까지 — 8초면 `8.00`).

**세 칸(T2VA · I2VA · FL2VA)**

- `integrated_multimodal_description` — 본문. 보이고 들리는 것만 시간 순서로: 화풍 · 첫 구도 · 인물 모습과 자리 · 장소와 소품 · 동작과 반응 · 샷 바꿈 · 말과 노래 · 화면 안 소리.
  `[Shot 1]` 로 시작하고 그 머리에 화풍과 첫 구도(`[Shot 1] Live-action, cinematic, a low medium shot …` — 화풍은 글→영상이면 요청에서, 프레임 모드면 그림에서.
  흔한 화풍 낱말: `Cinematic` · `live-action` · `2D-animated` · `3D CG` · `claymation` · `watercolor` · `vintage film`).
  둘째 샷부터 컷 시각을 먼저 — `[Shot 2] At 00:04.500, the camera cuts to …`(분:초.밀리초, 늘어나기만 하고 길이 안). 컷은 대상 · 공간 · 상태 · 시점 · 시간에 새 정보가 있을 때만,
  거리 · 각도만 조금 바꿀 거면 카메라 움직임으로. 컷 말은 `the camera cuts to` 같은 보통 컷, 디졸브 · 페이드 · 와이프는 사용자가 말했을 때만.
  - I2VA — 첫 프레임의 화풍 · 인물 · 구도 · 장소를 먼저 붙잡고 → 동작이 시작되고 → 이어지는 변화 → 결과나 반응. 인물 · 옷 · 색 · 소품 · 자리 관계는 그림 그대로 이어 간다.
  - FL2VA — 두 그림을 다시 묘사하지 말고 **그 사이를 잇는 움직임**(몸 · 자세 · 소품 · 구도 · 빛이 어떻게 바뀌는지)을 쓴다. 한 샷이 기본(여러 샷은 사용자가 정했을 때만),
    마지막 샷 끝에 끝 그림의 자세 · 간격 · 구도에 닿는다.
- `overall_soundscape` — 1~4문장 한 문단: 환경음 · 몸짓 소리 · 숨 · 웃음 같은 말 아닌 사람 소리. 대사 · 노래 · 화면 안 음악은 본문에 있으니 되풀이하지 않는다. `N/A` 는 사용자가 영상 내내 완전한 무음을 콕 집어 말했을 때만.
- `non_diegetic_music` — 1~3문장: 관객만 듣는 배경 음악의 악기 · 빠르기 · 리듬 · 세기 변화(분위기 낱말 · 감정 설명 말고). 없으면 `N/A`. 인물이 듣는 음악(라디오 · 연주)은 본문에.

**카메라** — 종류 + (의미 있을 때만) 폭 + 빠르기를 문장 속 동사로(`The camera trucks left with small amplitude at slow speed as she crosses the hall.`), 끝에 꼬리표처럼 붙이지 않는다.
종류: Push In · Pull Out(몸이 다가감 · 물러남) / Zoom In · Zoom Out(렌즈만) / Pan Left · Right / Truck Left · Right / Tilt Up · Down / Pedestal Up · Down / Arc Shot /
Tracking Shot / Static Shot / Shake Slightly · Strongly / POV / Roll Clockwise · Counterclockwise. 폭 `with small amplitude` · `with large amplitude`, 빠르기 `at slow speed` · `at fast speed` —
보통 폭 · 보통 빠르기는 쓰지 않는다.

- **대괄호 한 낱말 카메라 표시는 쓰지 않는다** — 공식 플랫폼 문서의 글→영상 대목은 팬 · 줌 · 고정을 대괄호 낱말로 핵심 묘사 바로 뒤에 붙이는 짧은 방식도 알려 준다. 그건 짧은 요청용이고,
  우리는 공식 스킬 구조로 완성해 보내므로 같은 자리에 **문장**으로 쓴다: 움직임을 일으키는 동작 바로 뒤에 카메라 한 문장(`She crosses the hall. The camera pans right with her at slow speed and stops on the open door.`).
  고정이면 `The camera holds a static shot.`, 줌이면 `The camera zooms in with small amplitude on the ring.` 대괄호는 `[Shot N]` 과 작업 종류에만 쓴다.

**말하는 사람 · 대사 · 화면 글자**

- 소리 내는 사람마다 고정 번호 `(S1)` · `(S2)`, 같이 말하면 `(S1,S2)`. 샷이 바뀌어도 같은 번호, 말 안 하는 인물은 번호 없음.
  번호는 영상 안에서 **소리 내는 순서대로 한 번만** 매긴다 — 레퍼런스 소리 정의(`<Audio N>`)는 그 번호를 다시 쓸 뿐 새로 매기지 않는다.
- 처음 나올 때 누구인지 알 만큼 — 나이대 · 성별 · 화면 안/밖 · 목소리 높이 · 결 · 빠르기 · 억양. 이 설명 · 번호 · 동작은 `<d>` 밖에.
- 대사는 `<d>[English] I'll lock up tonight.</d>` — 안에는 언어 꼬리표와 실제 대사만, 사용자가 준 말 그대로(번역 · 고쳐 쓰기 없이). 예: `The tall clerk with a low, even voice (S1) says: <d>[English] We close at nine.</d>`
- 내레이션은 `says in an off-screen voiceover` 다음 `<d>…</d>`, 그 `<d>` 바로 뒤에 `while his lips remain completely closed`(그녀면 her) — 이 말 그대로.
- 대사 · 가사가 컷을 넘으면 이어지는 두 곳에 `<scenetrans>` + `continues seamlessly across the cut` 같은 문장, 영상 끝에 잘리면 `<cutoff>`.
- 화면에 보이는 글자(간판 · 자막 · 라벨)는 큰따옴표 안 원문 그대로.
- 레퍼런스 소리의 대사 · 가사를 그대로 쓰거나 다시 부르게 하면 `<d>` 안에 원문 그대로(못 알아듣는 곳은 지어내지 말고 `[unclear]`). 문장 부호는 `,` `.` `?` `!` 만 —
  물결표 · 이모지 · 글머리 · 겹친 부호는 빼고, 끝맺는 문장은 `.` `?` `!` 로 닫는다. 목소리 결 · 말투만 참고하면 원본 대사는 가져오지 않는다.
- 그대로 쓰는 배경 음악 · 사운드트랙 **안에** 든 가사 · 말(사람이 화면에서 내는 소리가 아님)은 사람 번호를 새로 만들지 않고 `<Audio N>` 을 소리의 출처로 쓴다.

**여섯 칸(레퍼런스 — Ref2VA)**

- **표기** — 종류마다 refs 순서대로 센다(그림 → `<Picture N>`, 영상 → `<Video N>`, 소리 → `<Audio N>`). 그 밖에 레퍼런스에서 뽑아 **다시 쓰는 것**(인물 · 동물 · 물건 · 장소 · 옷 · 소품 · 화풍 ·
  동작)은 `<Subject N>`. 한 번 정한 표기는 여섯 칸 내내 같은 뜻. 앱 표기 `[Image N]` 은 쓰지 않는다(앱이 `reference image N` 으로 바꿔 공식 표기와 어긋난다).
  - `<Picture N>` 은 그림 **자체가** 프레임 · 키프레임 · 구도 기준일 때만 따로 정의. 인물 · 장소 · 옷만 가져오면 `<Subject N>` 정의 안에서 출처로 부른다(`<Subject 1> is the tailor in <Picture 1>, …`).
  - 한 대상을 여러 파일에서 가져오면 각 파일이 주는 것을 같이 적는다(`<Subject 1> is the tailor whose face comes from <Picture 1> and whose walk comes from <Video 1>.`).
  - 그림이 콘티면 어느 샷에 무엇을 정하는지 정의하고(`<Picture 3> is a storyboard reference for [Shot 1] and [Shot 2], defining …`), 본문에선 `the shot begins from <Picture 1>` ·
    `the shot's keyframe corresponds to <Picture 2>` · `the shot ends on <Picture 3>` 처럼 부른다.
  - `<Video N>` 은 영상 전체 구조(카메라 움직임 · 컷 · 리듬)를 따를 때. 그 영상 속 인물 · 동작을 다시 쓰면 그건 `<Subject N>`.
  - `<Video N>` 과 `<Audio N>` 은 **따로 센다** — 같은 영상 파일이 화면은 `<Video 1>`, 소리는 `<Audio 2>` 일 수 있다. 소리가 든 영상이라고 저절로 `<Audio N>` 이 생기지 않는다
    (그 소리를 쓰거나 참고할 때만). 앱이 영상 속 소리를 따로 넘기는지는 실측 전이라, 소리를 쓰려면 오디오 파일로 따로 넣는다.
  - `<Audio N>` 은 복사하거나 참고할 소리 — 목소리 결 · 말투, 음악 스타일, 효과음 결, 박자. 목소리면 그 사람 번호를 같이(`<Audio 1> is the voice-timbre reference for <Subject 1> (S1).`),
    정의된 대상이 아닌 목소리면 목소리 설명 + `(Sx)`. 소리 하나가 여러 역할이면 한 문장으로 같이 적는다. 어느 영상에서 나온 소리인지는 헷갈릴 때만 적는다.
- `subject_definitions` — 따로 따라갈 것 한 줄씩: 표기가 무엇인지 · 맡는 역할 · 따를 특징(출처 그림 · 영상). 뒤 칸에서 쓰는 `<Subject N>` 은 모두 여기서 정의한다 —
  정의 안 된 표기를 남기지 않는다(보내기 점검이 본다). 컷 시각 · 정렬 시각은 설정한 길이와 맞춘다(길이를 넘는 컷 시각 없음 — 보내기 점검이 본다).
- `summary` — 짧은 한 문단, 맨 앞에 `[작업 종류]`: `[reference generation]`(그림 · 영상 · 소리가 인물 · 장소 · 화풍 · 동작 · 카메라를 안내) · `[keyframe completion]`(그림이 구체 프레임) ·
  `[audio reference]`(소리를 참고만) · `[audio reuse]`(같은 소리를 그대로). 여럿이면 ` + ` 로 잇고 같은 종류를 두 번 쓰지 않는다.
  콘티(스토리보드) 그림은 구체 프레임이 아니라 `reference generation` — 그림이 실제 첫 · 끝 · 키프레임일 때만 `keyframe completion`. 앱 MiniMax 엔 편집 · 이어 찍기가 없으니 `video editing` · `video continuation` 은 쓰지 않는다.
  여기서 새 표기를 만들지 않는다.
- `retention_analysis` — 표기마다 한 줄, 모양은 종류마다:
  `<Subject 1> (appears in [Shot 1], [Shot 3]): fully_preserved - …` · `<Picture 2> ([Shot 1] first frame): fully_preserved - …` · `<Video 1> (cut and pacing structure): weak_reference - …` · `<Audio 1>: reference - …`.
  보이는 것(Subject · Picture · Video) — `fully_preserved`(맡긴 역할을 다 지킴) · `partially_preserved`(쓰지만 정한 특징 일부가 바뀌거나 일부만) ·
  `attribute_transfer`(그 특징을 **다른** 알아볼 수 있는 대상에 옮김) · `weak_reference`(화풍 · 종류 · 구도 · 분위기가 대략 닮은 정도만).
  소리(Audio) — `fully_copy`(원본 소리 전체가 결과의 소리 전체) · `partially_copy`(일부 구간 · 일부 층만 복사, 또는 복사한 뒤 소리를 더하거나 빼거나 바꿈) ·
  `reference`(복사하지 않고 목소리 결 · 리듬 · 음악 스타일 · 대사 내용 · 소리 결만 참고) · `weak_reference`(종류 · 분위기가 대략 닮은 정도만).
  정의에서 맡긴 역할 안에서만 고르고, 새로 넣은 동작 · 배경을 '덜 지킴'으로 치지 않는다. `(S1)` 은 여기 안 쓴다.
- `detailed_description` — 본문: 화풍을 한두 문장으로 먼저, 그다음 `[Shot 1]` …(세 칸의 본문 규칙과 같음 — 컷 시각 · 카메라 · `(S1)` · `<d>`). 중요한 `<Subject N>` 은 처음 나올 때
  특징 · 화면 위치 · 지금 동작과 함께, 뒤로는 표기만. 말하는 레퍼런스 인물은 `<Subject 2> (S1)`, 같은 인물이 화면 밖에서 말하면 같은 꼴에 `off-screen` 을 붙인다.
  정의된 대상이 아닌 목소리는 늘 같은 목소리 설명 + `(Sx)`(`a calm older male narrator (S2)`). 소리를 참고만 하면 원본 대사를 가져오지 않는다.
  `<Audio N>` 은 그 소리가 실제로 쓰이는 샷 · 대목에서 부른다(`… replies in the clear voice referenced from <Audio 1>, <d>…</d>`) — 소리 칸에만 적고 끝내지 않는다.
  레퍼런스가 **정확히 어디서** 나타나거나 작용하는지(어느 샷 · 어느 동작에서)를 쓴다.
  생성은 보통 영어 350~500단어 — 대사가 많으면 대사 시간을 다 담는 게 먼저, 한 샷이라고 짧게 쓰지 않는다.
- `overall_soundscape` · `non_diegetic_music` — 세 칸과 같고, 레퍼런스 소리를 쓰면 그 소리 층의 칸에 복사인지 참고인지(`<Audio 2> is referenced for …`).

**사내에서 그대로 가져오는 것** — 영어 본문(대사 · 가사 · 화면 글자만 원어), 감독으로서 카메라 · 렌즈 · 빛 · 색 · 연기를 정해 쓰기(공식도 '보이고 들리는 것을 자세히'),
블로킹 수치(화면 x/y %, m), 연기는 감정 이름 대신 행동(6절 · 11절 연기 프로필), 컷 잇기(`seedance-quality.md` 5절), 레퍼런스는 넣을 때마다 따지기(why), `prompt-logic.md` 논리 점검.

**시댄스에만 쓰는 것 — MiniMax 엔 쓰지 않는다** — 3절 블록 이름(SCENE CONTEXT … POSITIVE LOCKS) · DECISIVE RULES · sd25 의 【】 틀, 대사 `{ }` · 효과음 `< >` · 음악 `( )` 표기
(MiniMax 는 `<d>` 대사 · 소리 두 칸), "소수 초 금지"(MiniMax 컷 시각은 `00:04.500` 처럼 밀리초까지 — 전체 길이는 설정의 정수 초), 앱 표기 `[Image N]`, 5초 2,500~6,000자 밀도
(공식 350~500단어 · 7,000자 안). 확정 에셋은 파일 경로로 — 엘리먼트 `@{이름}` 그림은 앱이 파일 레퍼런스 뒤에 붙여 `<Picture N>` 번호가 헷갈린다.

**예 — 글→영상(T2VA), 8초**

```
integrated_multimodal_description: [Shot 1] Live-action, cinematic, a low medium shot frames a ferry mechanic in an orange boiler suit crouched beside an open engine hatch on a night deck, a torch clamped under his arm. The camera pushes in with small amplitude at slow speed as he turns a valve a quarter turn and waits with his palm flat on the pipe until it starts to tremble. [Shot 2] At 00:04.500, the camera cuts to a close-up of his face lit from below by the hatch lamp; the middle-aged mechanic with a dry, gravelly voice (S1) says: <d>[English] There she goes.</d> He wipes the torch on his sleeve and switches it off.

overall_soundscape: Water slaps the hull and a loose chain knocks against the rail. The valve squeals once, then the engine coughs twice and settles into a low, even throb.

non_diegetic_music: N/A
```

**예 — 레퍼런스(Ref2VA), 12초쯤**

```
subject_definitions:
<Subject 1> is the tailor in <Picture 1>, a man in his sixties with cropped white hair, round steel glasses and a brown waistcoat over a striped shirt.
<Subject 2> is the workroom in <Picture 2>, with a long cutting table, a tall window on the left and bolts of dark cloth on the back wall.
<Subject 3> is the way a coat is shaken out and turned in <Video 1>; the person, clothes and room of that video are not used.
<Audio 1> is the voice-timbre reference for <Subject 1> (S1).

summary:
[reference generation + audio reference] <Subject 1> finishes a child's winter coat in <Subject 2>, shakes it out with the movement of <Subject 3> and holds it open for a waiting boy, speaking with the timbre of <Audio 1>.

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 2]): fully_preserved - his face, hair, glasses and waistcoat are kept.
<Subject 2> (appears in [Shot 1], [Shot 2]): fully_preserved - the table, the window side and the cloth bolts are kept.
<Subject 3> (appears in [Shot 1]): attribute_transfer - only the shake and half turn of the coat move onto <Subject 1>.
<Audio 1>: reference - the new line follows its timbre; its words are not copied.

detailed_description:
The target video is live-action and cinematic, with soft grey daylight from one side and a muted palette of brown and navy.
[Shot 1] A medium-wide shot looks across the cutting table of <Subject 2>. <Subject 1> stands behind the table at the center of the frame, and the tall window on frame left lights one side of his face while the bolts of cloth behind him fall into shadow. A small navy wool coat lies in front of him, one loose thread at the collar, a pair of steel scissors open beside it. He bends close, snips the thread, and brushes the collar flat with two fingers. He sets the scissors down, lifts the coat by the shoulders and shakes it out once with the movement of <Subject 3>, turning it half around so the striped lining flashes and the hem swings back a beat later. A little dust rises from the cloth and drifts through the window light. The camera trucks right with small amplitude at slow speed as the coat turns, and a boy of about eight in a grey school jumper comes into view at the right end of the table, hands behind his back, his eyes on the coat. [Shot 2] At 00:05.500, the camera cuts to a close two-shot from the boy's side of the table. The window is now behind <Subject 1>, so a thin bright edge runs along his white hair and the shoulder of his waistcoat. <Subject 1> (S1), a man in his sixties with a low, slightly rough voice and an unhurried pace, holds the coat open by the lapels at the boy's height, his glasses low on his nose, and says in the timbre referenced from <Audio 1>: <d>[English] Arms first.</d> The boy pushes his left arm in, then his right, and his fingers come out at the cuffs. <Subject 1> settles the shoulders with both palms, fastens the top button, then steps back half a pace and tilts his head to check the line of the hem. The boy looks down at the button and touches it with one finger. The corners of <Subject 1>'s eyes crease, and he gives one short nod. The camera holds a static shot until the end.

overall_soundscape: Scissors click once and heavy wool snaps in the air. Fabric rustles as the sleeves fill, a floorboard creaks, and a wall clock ticks quietly at the back of the room.

non_diegetic_music: N/A
```

**모드별** — 글→영상은 비율을 꼭 정한다(adaptive 거절). 첫 · 첫끝 프레임은 비율이 그림을 따르고(adaptive 고정) 그림은 refs 의 role — 본문에서 I2VA 는 `<Picture 1>`(꺾쇠), FL2VA 는 정렬 문장처럼 꺾쇠 없이 `Picture 1` · `Picture 2` 로 부른다.
레퍼런스는 이미지 · 영상 · 오디오를 섞어 쓰고 비율은 adaptive(기본) 또는 정해서. 편집 · 연장은 앱에 없다(공식은 H3 가 편집도 한다고 적지만 앱이 부르지 않는다) — 고칠 영상 · 이어 붙일 영상이면 시댄스(2.5 · 2.0) · HappyWan 으로.

**모드마다 — 언제 · 첫 문장 · 꼭 쓸 것 · 쓰지 말 것 · 예**

**① 글→영상(T2VA)**

- 언제 — 그림 없이 처음부터 만들 때, 여러 안을 싸게 볼 때(Highspeed).
- 첫 문장 — 정렬 문장 없이 `integrated_multimodal_description: [Shot 1]` + 화풍 + 첫 구도 + 인물이 지금 하는 일.
- 꼭 쓸 것 — 생김새 · 장소 · 소품을 글이 다 맡는다. 동작 → 결과를 시간 순서로, 카메라는 그 동작 바로 뒤 문장으로, 소리 두 칸까지. 비율을 설정에서 꼭 고른다.
- 쓰지 말 것 — `<Picture N>` · `<Subject N>`, 분위기 낱말뿐인 문장, 15초에 사건 셋 넘게.
- 예 — 위 '예 — 글→영상'.

**② 첫 프레임(I2VA)**

- 언제 — 그림 한 장이 첫 화면이고 거기서 살아나야 할 때.
- 첫 문장 — 첫 프레임 정렬 문장, 빈 줄, 그다음 `[Shot 1]` 은 그림의 화풍 한마디와 **처음 움직이는 것**으로 연다.
- 꼭 쓸 것 — 그림 속 사람 · 옷 · 자리는 짧게 붙잡고, 움직임이 시작되는 곳 → 이어지는 변화 → 결과나 반응. 새로 들어오는 것은 어느 쪽에서 오는지.
- 쓰지 말 것 — 그림 전체를 다시 묘사하기, 그림과 다른 옷 · 빛 · 시간대, 첫 순간부터 컷.
- 예

```
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, in the framing of <Picture 1>. A thread of steam rises from the open hood; the mechanic, still gripping its edge, leans back, wipes his forehead with his sleeve and lowers the hood until it latches. The camera pulls out with small amplitude at slow speed and settles on the whole car. He taps the roof twice and looks toward the road.

overall_soundscape: Steam hisses and fades. The hood drops shut with one metallic clack, two soft taps follow, and an air compressor hums at the back of the garage.

non_diegetic_music: N/A
```

**③ 첫·끝 프레임(FL2VA)**

- 언제 — 시작과 끝 화면이 정해져 있고 그 사이의 변화만 만들 때.
- 첫 문장 — 첫·끝 정렬 문장(끝 시각 = 길이), 빈 줄, 그다음 두 상태를 잇는 변화.
- 꼭 쓸 것 — 달라지는 것마다 무엇이 그렇게 만드는지(손 · 바람 · 해), 순서, 카메라가 끝 구도에 닿는 길, 마지막 동작이 끝 그림의 자세 · 간격에서 멈추기. 한 샷이 기본.
- 쓰지 말 것 — 두 그림을 하나씩 묘사하기, 그 시간에 닿을 수 없는 변화, 끝 그림에 없는 물건을 남겨 두기.
- 예(6초)

```
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the 6.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, soft morning light, one continuous take. The bare table of Picture 1 is laid piece by piece: a hand from frame right sets down the plate, then the cup, then folds the napkin beside it. A cloud passes and the window light warms across the wood. The camera pedestals down with small amplitude at slow speed, and the hand withdraws as everything rests exactly where it sits in Picture 2.

overall_soundscape: Porcelain touches wood twice, linen rustles, and birds call outside the window.

non_diegetic_music: N/A
```

**④ 레퍼런스(Ref2VA)**

- 언제 — 인물 · 제품 · 장소 · 동작 · 카메라 · 화풍 · 목소리 · 편집 리듬을 파일에서 가져와 새 장면을 만들 때. 합쳐 12개.
- 첫 문장 — `subject_definitions:` 의 첫 줄(표기가 무엇인지). 영상의 요지는 `summary` 첫 문장, 맨 앞에 `[작업 종류]`.
- 꼭 쓸 것 — 파일마다 몫 하나, 여섯 칸을 순서대로, 표기가 실제로 나타나는 샷 · 동작.
- 쓰지 말 것 — 정의하지 않은 표기, 한 줄에 여러 대상, 편집 · 이어 찍기 작업 종류, 참고만 할 소리의 원본 대사를 옮기기.
- 자료마다 이렇게 정의한다

| 자료 | 정의 | 지키는 정도 |
|---|---|---|
| 분위기 · 필름 결 그림 | `<Subject 3> is the visual style of <Picture 1>: faded color, coarse grain and hard noon light.` | `weak_reference` |
| 전신 + 얼굴 세부 그림 | `<Subject 1> is the model whose build and outfit come from <Picture 1> and whose face comes from <Picture 2>.` | `fully_preserved` |
| 제품 그림 | 형태 · 곡선 · 반사하는 면을 글로도 한 번 — `<Subject 2> is the lamp in <Picture 3>, with a single bent brass arm and a mirrored inner shade.` | `fully_preserved` |
| 끝 로고 · 끝 화면 그림 | `<Picture 4> is the closing frame of [Shot 3].` + 본문 `the shot ends on <Picture 4>` + 작업 종류 `keyframe completion` | `fully_preserved` |
| 콘티 그림 | `<Picture 5> is a storyboard reference for [Shot 1] and [Shot 2], defining shot order and rough framing.` + 작업 종류 `reference generation` | `partially_preserved` |
| 동작 영상 | `<Subject 4> is the spinning jump performed in <Video 1>.` — 그 영상의 사람 · 옷 · 장소는 가져오지 않는다고 | `attribute_transfer` |
| 카메라 · 편집 리듬 영상 | `<Video 1> is the reference for camera movement and cut timing only.` | `weak_reference` |
| 그대로 트는 음악 | `<Audio 1> is the soundtrack, used from its first second.` + 작업 종류 `audio reuse` + `non_diegetic_music` 칸에 그 표기 | `fully_copy`, 다른 소리를 얹으면 `partially_copy` |

**쓰임별 — 공식 예시 여섯을 우리 구조로**

| 쓰임 | 꼭 넣을 것 | 한 줄 예 |
|---|---|---|
| 브랜드 필름 | 이야기는 한 문장(누가 무엇을 하고 어떻게 끝나는지)으로 `summary` 에. '세련된' · '빠른 편집' 같은 말은 컷 시각과 샷 크기 차이로 푼다. 마지막은 로고 그림 | `At 00:02.500, the camera cuts to an extreme close-up of the clasp snapping shut.` |
| 실사 + 손그림 애니 | 무엇이 실사이고 무엇이 그림인지 대상마다. 그림이 실사에 남기는 빛 · 그림자, 들고 찍은 흔들림, 늦게 맞는 초점, 역광의 노출 흔들림을 본문 문장으로. 그림 요소의 소리는 소리 칸에 | `A chalk-line fox, clearly hand-drawn, trots along the real windowsill and throws a faint glow on the glass; the focus finds it a moment late.` |
| 세로 숏드라마(9:16) | 두 사람의 관계와 누가 우세한지, 다가가고 물러나는 거리, MCU · CU 위주로 눈맞춤. 끝은 답이 안 난 얼굴. 장르 이름만 쓰지 않는다 | `He steps closer until her back meets the door; she does not lower her eyes.` |
| 제품 광고 | 빈 배경, 빛이 제품의 어느 면을 훑는지, 인물의 태도 하나. 제품 형태는 레퍼런스 + 글 | `A strip of light slides along the curved lens and breaks at the hinge.` |
| UI · 웹 화면 | 화면 자체가 주인공 — 스크롤 방향과 빠르기, 큰 글자(큰따옴표 안 원문) · 기울기, 배경 재질과 빛, 커서가 닿을 때 반응. 실사 렌즈 · 인물 묘사는 뺀다 | `The page scrolls up smoothly; as the cursor reaches the shoe, the image enlarges and the headline "RUN LATE" inverts to black on white.` |
| 1인칭 게임 화면 | `POV` + 눈높이, 화면에 보이는 손과 든 것, 지나는 길 → 살피는 곳 → 사건 → 다음 움직임, 흔들림이 커지는 순간 | `POV at eye level: gloved hands hold a lantern; the view sweeps the corridor, and the frame jolts strongly as the door bursts open.` |

**보내기 · 기다리기(시댄스와 다른 점)** — 초안이 없다: Highspeed(480P · 768P)로 본 것을 H3 768P · 2K 로 다시 보내면 **다른 결과**가 나온다(같은 구도로 키우는 본편이 **앱에** 없다 — MiniMax API 에는 H3 768P 결과를 2K 로 다시 만드는 기능이 있지만 앱이 부르지 않는다) —
여러 안은 Highspeed 로 싸게 보고, 고른 안은 연출을 고정해 최종 모델 · 해상도로 다시 만든다. 소리는 기본 켬(`generate_audio`), 출력은 mp4 하나(형식 칸 없음).
마지막 프레임 받기 · BytePlus 에셋 ID · 실사 얼굴 자동 인증이 없다(파일 경로로 — 원본 그대로 나간다. 실존 인물 · 유명인을 쓰지 않는 규칙은 같다).
생성 중(running)인 작업은 취소할 수 없다(대기 중만). 실패한 작업이 과금되는지는 공식 문서에 없다 — "과금 없음"이라고 말하지 않는다.
**첫 실측 때 확인할 것** — `<Picture N>` 표기가 앱이 보낸 그림 순서대로 이어지는지(앱 쪽 미확인 목록에도 있다), 정렬 문장 · 여섯 칸을 그대로 받는지.
또 하나 — MiniMax 플랫폼 문서의 짧은 예는 `Image 1` · `reference video 1` 처럼 부른다(앱이 `[Image N]` 을 바꾸는 모양과 같다). 우리는 공식 스킬의 `<Picture N>` 을 쓰되, 첫 실측에서 그림이 엇갈려 나오면 같은 프롬프트를 이 표기로 한 번 견줘 본다.

**점검** — 보내기 스크립트는 MiniMax 에 시댄스 · 해피완 전용 점검을 걸지 않는다. 보내기 전에 멈추는 것: 에셋 ID · 프롬프트 7,000자(앱이 표기를 바꾼 뒤 길이) · 글→영상 adaptive ·
레퍼런스 합계 12개 · `<Picture N>` 등 표기 번호가 넘긴 수보다 큼 · 레퍼런스 모드인데 표기가 없음 · 아래 형식(사용자가 자기 형식을 준 작업이면 알림만): 세 칸 · 여섯 칸 순서, 정렬 문장, `[Shot N] At …` 컷 시각,
`<d>` 대사, 레퍼런스 모드의 `[Image N]`, 같은 묶음 첫 MiniMax 작업의 '실측 전 — 짧게 먼저'. 카드에는 '초안 없음(바로 최종)'과 예상 값(출력 초당 + 넣은 영상 초당 + 그림 5장 넘는 장당)이 나온다.

## 15. 클링(Kling 3.0 ~ 4.5)일 때 — 틀은 공식 네 칸, 연출은 사내

모델 ID 가 `kling-` 으로 시작하면(어느 세대 · 이름 꼴이든 — `kling-4.0` · `kling-video-v4_0` · `kling-v3-omni` · `kling-video-o1`) **이 절이 3절 형식보다 먼저**다.
틀 · 쓰는 말 · 레퍼런스 역할은 세대와 상관없이 같고, 한도 · 표기 · 소리만 아래 '세대마다' 표대로 다르다.

- **모드마다 쓰는 법은 이 절에 다 있다.** 공식 문서는 예시를 더 볼 때 — `official:kling-video`(4.0 · Flash 설명서: 작업 종류 · 한도 · 출력 설정 · 프롬프트 쓰는 법)와 `official:kling-video-prompts`(작업별 공식 예시 —
  인물 · 동작 · 카메라 · 콘티 레퍼런스, 편집, 화풍 바꾸기, 화면 글자, 키프레임).
  3.0 계열과 O1 은 API 문서의 프롬프트 칸 설명을 받아 온다 — `official:kling-video-3-omni` · `official:kling-video-o1`. 공식 사용 설명서 네 권의 내용은 아래 '3.0 · 3.0 Omni · O1' 에 다 옮겼다.
- **클링 공식 Claude 플러그인**(`klingai-tech/claude-plugin`, MIT)의 영상 쓰는 법 스킬을 받아 둔다(클링 이미지는 쓰지 않아 이미지 스킬은 안 받음) — `official:kling-ai-generate-video`(4.5 Preview · 4.0 · Flash 가 받는 것,
  움직임 먼저 순서 · 카메라 · 길이 · 여러 컷 · 손과 물건 이어지기 · 화면 글자). 그 안의 MCP 도구 · 로그인 · 회원 · 크레딧 · 제출 절차와
  기본값('4.5 Preview · 30초')은 따르지 않는다 — 생성은 앱이 하고 우리 기본은 시댄스 · 첫 작업은 짧게(`CLAUDE.md` '절대 하지 말 것' 4).
  ClawHub `klingai` 는 실행 도구라 받지 않는다.
- **4.5 Preview** 는 공식 프롬프트 스킬(`official:kling-v45-preview-prompt` — 글 · 첫 프레임 한 장 · 결과를 보고 한 컷만 고치기)과 API 문서(`official:kling-video-4-5-preview` — 한도 · 여러 그림 레퍼런스)를 원문에서 바로 준다. '프롬프트 글만 내라'는 출력 규칙은 따르지 않는다(확인 카드 · 한국어 요약은 우리 순서대로).

**언제 클링인가** — 기본은 그대로 시댄스(2.5 초안 → 본편). 사용자가 클링을 말했을 때 말고는 **장점이 필요할 때만** 권한다 — HDR(1080p · 4K) ·
중간 키프레임(그림 10장으로 시간마다 장면 고정) · 목소리 프로필로 말하는 사람 목소리 맞추기 · 영상 여러 개(5개 합계 30초)를 넣어 편집 · 싸게 720p 여러 안(Flash).
권할 때 이유 한 줄 + 아래 '보내기'의 다른 점을 알린다. **아직 우리 작업으로 실측 전**이라 길이를 안 말했으면 짧게(5초 안팎) 하나 보내 보고 이어 간다.
그 과금 코드의 쓸 수 있는 모델(allowedModels)에 없으면(앱 업데이트 전 · 팀에 클링 키가 없음) 권하지 않는다.
**앱에 든 것은 3.0 · 3.0 Omni 다**(4.0 · Flash 는 앱에서 뺐다) — '세대마다' 표의 3.0 칸을 따른다: 위 장점은 **다 4.0 계열 것**이라(HDR · 중간 키프레임 · 목소리 프로필 · 영상 여러 개 편집 · Flash) 3.0 엔 없다. 3.0 에서 클링을 고를 까닭은 컷마다 초를 정하는 여러 컷(1~6컷 · 15초까지) · 영상 하나(3~15.5초)로 앞뒤 장면 만들기 · 편집이다.
**해상도를 따로 말하지 않았으면 1080p 바로 최종**(사용자 12/30 — 초안이 없다. 사양에 보이는 앱 시작값 720p 로 보내지 않는다). 해상도에 자동은 없다(720p · 1080p · 4K 중 하나).
비율은 첫 프레임 · 첫끝 · 편집만 `adaptive`(넣은 그림 · 원본 영상을 따른다), 글→영상 · 레퍼런스→영상은 16:9 · 9:16 · 1:1 중 하나를 꼭 정한다.
3.0 의 전용 칸(`audio_mode` · `multi_shot`)은 `send-seedance.md` 의 클링 3.0 줄.
**프롬프트만 건넬 때**(다른 곳에서 쓸 것 · 팀에 클링 키가 없어 앱 목록에 안 나옴) — 다른 모델로 말없이 바꿔 보내지 않는다. 건네는 것은 셋 — ① 그대로 복사할 프롬프트 ② 설정 한 줄(길이 · 비율 · 해상도 · 소리) ③ 넣을 파일 순서. 어느 세대에 쓸지 모르면 3.0 으로 맞춘다(3~15초 · 16:9 · 9:16 · 1:1 · 3,072자).
표기는 클링 것 — 레퍼런스면 `@image_1` · `@video_1`. 첫 프레임이면 번호를 쓰지 않고 움직임만: `The curtain lifts once and settles; she turns from the window and sets the cup down. The camera eases in slowly. No subtitles.`

| | 시댄스 | Kling 4.0 | Kling 4.0 Flash |
|---|---|---|---|
| 해상도 | 480p(초안) · 720p · 1080p · 4K | 720p · 1080p · 4K, **HDR**(1080p · 4K) | 720p |
| 길이 | 2.5 4~30초 · 2.0 4~15초 · -1 자동 | 3~30초 정수 | 3~20초 정수 |
| 비율 | 16:9 · 9:16 · 1:1 · 4:3 · 3:4 · 21:9 · adaptive | 21:9 · 16:9 · 9:16 · 1:1 · 4:3 · 3:4 · adaptive(키프레임 모드는 첫 그림 비율) | 같음 |
| 레퍼런스 | 2.5 그림 30 · 영상 · 오디오 | 그림 10 · 목소리 프로필 3 · 엘리먼트 7(영상 엘리먼트 3) — 레퍼런스 영상 · 편집 원본 · 영상 엘리먼트는 **한 몫으로 5개 · 합계 30초**(각 3~30초), **모두 합쳐 15** | 넣은 영상 합계 20초 · 목소리 프로필 없음 |
| 키프레임 | 첫 · 첫끝 | 첫 · 끝 · 첫끝 · **중간 프레임** — 그림 10장까지 | 없음(첫끝 · 키프레임 안 됨) |
| 소리 | 켬/끔 | **늘 켜짐**(끌 수 없음) — 자막 · 배경 음악이 저절로 붙을 수 있다 | 같음 |
| 초안 → 본편 | 2.5 있음 | 없음(바로 최종) | 없음 |
| 값 | 초당 | 초당 — 넣은 영상(레퍼런스 영상 · 편집 원본 · 영상 엘리먼트)이 있으면 초당 값은 낮고 **과금 초가 출력의 2배**(넣은 영상이 출력보다 길면 넣은+출력) — 짧은 영상이면 약 1.2배, 긴 영상을 넣을수록 는다. HDR 은 초당 더함 | 같은 꼴(약 1.3배), 720p 만 |

**세대마다** — 앱에 어느 것이 들어오든 이 표로 한도를 맞춘다(설명서 · 공식 문서가 다르면 그쪽이 정답).

| | Kling 4.5 Preview | Kling 3.0 · 3.0 Turbo · 3.0 Omni | Kling O1 |
|---|---|---|---|
| 어디서 | 클링 웹 · 앱과 API(12/15 공개 — 웹은 회원 기본 1080p · 30초, 비회원 480p · 10초. API 는 길이를 안 적으면 30초) | API | API |
| 모드 | 글→영상 · 첫 프레임(또는 첫끝) · 여러 그림 레퍼런스(Multi-Ref 베타) — 끝만 · 중간 키프레임 · 엘리먼트 · 영상 · 목소리 레퍼런스 · HDR 없음 | 글→영상 · 첫 · 첫끝(끝만 안 됨) · 옴니(레퍼런스 · 편집) | 옴니(첫 · 첫끝 · 레퍼런스 · 편집 — 끝만 안 됨) |
| 길이 · 화질 | 3~45초 · 1080p 또는 480p 초안 → 1080p 본편 · 비율 21:9 · 16:9 · 4:3 · 1:1 · 3:4 · 9:16(첫 프레임이면 그 그림 비율) | 3~15초 · 720p · 1080p(3.0 · Omni 4K) | 3~10초 · 720p · 1080p · 비율 16:9 · 9:16 · 1:1 |
| 소리 | 켬 | 켬/끔(기본 끔) — 레퍼런스 영상이 있으면 **소리 없음만** · 편집이면 새 소리는 못 내고 원본 소리 유지(`audio_mode: original`) 또는 끔 | 원본 유지 또는 끔(새로 안 만듦) |
| 프롬프트 | 16,000토큰 = 영어 글자/52,000 + 그 밖 글자/22,000 ≤ 1 | **3,072자**(2,500자 이하 권장) | **2,500자** |
| 여러 컷 | 문장으로 | `shot 1, 3, …; shot 2, 4, …;` — 1~6컷 · 컷마다 512자 · 길이 합 = 전체(앱의 여러 컷 칸이 켜져 있을 때) | 문장으로 |
| 레퍼런스 | 그림 9장(프레임과 같이 못 씀) | 그림 + 엘리먼트 7(영상 없을 때) · 레퍼런스 영상 1개(3~15.5초)면 4 · 첫끝 쓰면 엘리먼트 3 | 그림 + 엘리먼트 7(영상 없을 때) · 레퍼런스 영상 1개(3~10초)면 4 |

- 3.0 · O1 공식 API 표기는 `@image_1` · `@video_1` · `@이름`(엘리먼트)이다 — 우리는 앱 표기 `[Image N]` · `@{이름}` 으로 쓰고 앱이 바꾼다. 엘리먼트 이름은 서로의 일부가 되지 않게(`@Zhang` · `@ZhangSan` 같이 쓰지 않음).
- 엘리먼트 이름은 본문의 다른 글자와도 겹치지 않게 한다 — 이름이 `Rose` 인데 본문에 rose 꽃이 나오면 그 낱말까지 엘리먼트로 읽힐 수 있다(3.0 API 문서). `hero_rose` 처럼 평소 안 쓰는 이름으로.
- **O1 만의 제약** — 첫 + 끝 프레임이면 다른 그림도 엘리먼트도 못 넣는다 · 레퍼런스 영상과 같이 쓸 수 있는 프레임은 첫 프레임뿐 · 첫 프레임 하나만 넣으면 길이는 5초나 10초만 · 엘리먼트는 그림으로 만든 것만.
- **4.5 Preview 의 글 길이** — 14초까지 한 박자(제품 · 브랜드)면 70~170 낱말로 매끄럽게, 필요 없는 하드 컷 없이. 15~45초 여러 박자면 180~320 낱말로 컷마다 나눠서(공식 플러그인). 길면 2~4초짜리 넓은 자리 잡기 컷으로 열고 숏/리버스 · 인서트를 섞고, 목소리의 감정이 어떻게 바뀌는지까지 쓴다.
- **넣는 그림 조건** — JPG · PNG 만. 3.0 · O1 은 가로 · 세로 300px 이상 · 공식 50MB(우리 앱은 30MB 까지), 4.0 은 30MB 까지. 가로세로 비는 모두 2:5 ~ 5:2 — 그보다 긴 띠 모양 시트는 나눠 넣는다.
- 2.x 는 다루지 않는다(앱에 들어오면 매일 동기화가 알린다).

**4.5 Preview — 레퍼런스 그림이 여럿일 때**(공식 안내 12/28 · 우리 작업으로는 실측 전)
- 앱 목록에 없으면 프롬프트만 건넨다(클링 웹에서 480p 초안으로 본 뒤 1080p). 길은 둘 — 보통은 ①, 첫 화면이 그 그림 그대로여야 하면 ②.
- **① 여러 그림 레퍼런스(Multi-Ref 베타)** — 인물 · 소품 · 장소 · 제품 그림을 **9장까지 따로** 넣는다. 한 장으로 합칠 필요가 없다. 웹은 옴니 레퍼런스가 아니라 **키프레임**에서 4.5 Preview → '시작 프레임' 칸 → '다중 이미지 참조 Beta' 탭(화면 확인 12/30), API 도 된다(같은 image-to-video 주소에 `first_frame` 대신 `refer_image`). 첫 · 끝 프레임과 같이 못 넣는다. 비율은 설정에서.
  그림마다 `@` 로 부르고 무엇인지 적은 뒤(웹은 입력 칸에서 `@` 로 그 그림을 고른다) 샷 순서를 쓴다: `@image_1 is the courier. @image_2 is her red helmet. @image_3 is the night market. Shot 1 (0–4s): the courier steps up to a noodle stall in the market and sets the helmet on the counter.`
  첫 화면으로 삼을 그림도 레퍼런스로 넣고 `Open with the composition of @image_1` 로 시작한다. 그림이 화면에 비치지 않게 `Do not display the reference images, collages or split screens.` 를 붙인다(공식 예시).
- **② 한 장에 모아 첫 프레임으로** — 첫 화면을 그 그림 그대로 못 박으면서 레퍼런스도 지킬 때(①은 첫 프레임을 못 받는다 — 구도만 따른다). 공식 안내의 '히든 트릭'이 이것이다. 위에 레퍼런스를 한 줄로, 아래에 첫 화면을 크게 붙인다.
  첫 프레임 모드는 비율 칸을 무시하므로 **합친 그림 전체의 비율이 영상 비율**이 된다(16:9 영상이면 전체를 16:9 로). 칸마다 짧은 변 256px 이상, 찌그러뜨리지 않고, 글자 · 번호 · 테두리 · 워터마크는 넣지 않는다(영상에 나온다). 끝 프레임은 비운다.
  프롬프트는 칸을 **자리로 부르고**(`@image_1` 은 안 쓴다) → 아래 그림이 이미 화면을 가득 채운 채 시작 → 0초부터의 동작 → 카메라 · 소리.
  `The top row is reference only and never appears in the video; left to right: the courier, her red helmet, the night market. The large picture below is the opening shot and already fills the frame at 00:00. She steps up to a noodle stall, sets the helmet on the counter and looks up; the camera drifts right with her. Rain on awnings, low chatter. No music. No subtitles.`
  '아래 그림으로 밀고 들어가라'로 열지 않는다(그동안 시트가 보일 수 있다).
- **받은 뒤 앞부분 확인** — 모아 붙인 그림이 처음 몇 프레임에 비칠 수 있다(①도 — 공식 API 문서). 앞 12프레임을 뽑아 눈으로 본다: `ffmpeg -n -i in.mp4 -vf showinfo -frames:v 12 -fps_mode passthrough f_%02d.png`
  비치면 깨끗한 첫 프레임부터 남겨 **다시 인코딩**한다(X = 버릴 장수, T = 깨끗한 첫 프레임의 pts_time): `ffmpeg -n -i in.mp4 -vf "trim=start_frame=X,setpts=PTS-STARTPTS" -af "atrim=start=T,asetpts=PTS-STARTPTS" -fps_mode passthrough -c:v libx264 -crf 18 -c:a aac out.mp4`
  `-c copy` 로 자르지 않는다(앞부분이 파일에 남는다). 버릴 장수는 영상마다 다르다. 원본은 그대로 두고, 자른 파일의 첫 프레임을 다시 확인한다. 소리가 없으면 `-af` · `-c:a` 를 뺀다.
- **초안 → 본편** — 1080p 본편은 **같은 초안**을 올리는 것이라 프롬프트 · 길이 · 비율을 못 바꾸고, 초안이 된 뒤 14일 안에만 된다. 초안과 본편 값을 따로 낸다.
  꼭 있어야 할 동작이 없으면 — 안 일어났으면 앞 동작을 줄이고, 일어났는데 안 보이면 구도를 바꾼다. 그 컷만 고친다.
- **4.5 글쓰기에서 더 볼 것**(공식 프롬프트 스킬) — 결과 말고 과정을 쓴다('뚜껑 열린 병'이 아니라 `her thumb presses the side button and the lid pops open`). 시간만 나눠 적으면 컷이 되지 않는다 — 몇 샷인지와 `cut to` 를 쓴다.
  대사는 영어 초당 2.5~3.5낱말 · 중국어 4~5자. 멈추고 · 돌아서고 · 말을 꺼내는 데는 시간을 따로 준다.

**틀 — 공식 네 칸.** 단순한 한 컷은 주체 · 장소 · 동작 · 감정을 한두 문장으로 먼저 쓰고, 카메라 · 시간 · 소리 · 제약 중 결과를 바꾸는 것만 덧붙인다.
레퍼런스 · 인물 · 컷이 여럿이면 넷으로 나눈다(공식 설명서 8.2 의 칸 — 이름은 그대로, 안은 우리 말투):

```
[Asset roles]
[Image 1] is the bride — keep her face, hair and the ivory dress consistent. [Image 2] is the chapel interior — keep its layout, pews and window light.
From [Video 1] take only how the camera travels and how fast; its people and its place stay out.

[Overall settings]
Scene and texture: a small stone chapel, late afternoon, dust in the window light. Visual style: 35mm film, soft halation. Camera tone: calm, handheld.

[Sequence of events]
0–4s: Wide from the aisle. She stands at the far end, back to us, adjusting her veil. The camera drifts forward.
4–8s: Medium. She turns; her expression moves from nerves to a small smile. Light catches the veil edge.
8s–end: Close-up on her hands tightening around the bouquet, then a slow tilt up to her eyes. Hold.

[Audio]
No dialogue. Ambient: soft echo of footsteps, a distant bell. Music: a solo cello enters at 4s, quiet. No subtitles.
```

- 공식 예시처럼 긴 여러 컷은 `[Overall Style]` · `[Characters]`(인물 · 탈것마다 한 줄 — 생김새 · 옷 · 하는 일) · `[Shots and Actions]`(`00:00–00:03 | 컷 이름 — 장면`) 꼴도 된다.
  어느 꼴이든 **시간 순 사건**이 뼈대다 — 0~X초 · X~Y초 · Y초~끝마다 보이는 것 + 동작 + 감정, 카메라 · 이어지는 법.
- **표기** — 앱 표기 `[Image N]` · `[Video N]`(앱이 클링 표기로 바꿔 보낸다 — **첫 실측에서 맞게 갔는지 본다**). 엘리먼트는 `@{이름}`.
  공식 예시의 `@Image1` · `@image_1` · `@Element1` · `@图片1` 은 그대로 옮기지 않는다(보내기 점검이 막는다).
- **레퍼런스마다 역할 + 범위** — 역할을 안 적으면 모델이 짐작한다(공식 8.3). 무엇을 가져올지와 **무엇은 가져오지 않을지**를 같이 쓴다 — 이 절도 2절(넣을 때마다 따져 본다) 그대로다.
- **컷은 모델이 알아서 나눈다** — 4.0 은 끌 수 없다(공식 FAQ). 3.0 은 `multi_shot` 이 기본 켜짐이고, 꼭 한 컷이어야 하면 `multi_shot: false` 로 끈다(레퍼런스 영상이 있으면 못 끈다). 한 호흡이면 `One continuous shot, no cuts.`, 여러 컷이면 몇 컷인지(`Five hard-cut shots.`)와 컷마다 시간을 적는다.
- **짧게 쓰면 모델이 채운다** — 한 문장이면 줄거리 · 동선 · 카메라를 스스로 늘리고, 분명하게 쓰면 그대로 따른다(공식 6.1). 사내 규칙대로 자세히 써서 정하고, 열어 둘 것만 비운다.
- **수를 못 박는다** — 인물 · 물건이 둘로 불어나지 않게 `Exactly three people, no duplicates.` · `EXACTLY 1 DRAGON — NO DUPLICATES.`(공식 긴 예시들의 말투). 자리와 화면 방향도 정해 둔다.

**작업마다** — 아래 예문은 음악 · 자막 문장을 뺐다. 원치 않으면 끝에 `No music. No subtitles.` 를 붙인다(4.0 은 소리를 끌 수 없어 저절로 붙을 수 있다).
- **글→영상(`text_to_video`)** — 언제: 넣을 그림이 없을 때. `kling-3.0` 은 이것과 프레임 모드뿐이고, 우리 앱의 `kling-3.0-omni` 에는 글→영상이 없다(글만으로 만들 때는 `kling-3.0`).
  첫 문장: 화면 종류 + 누가 · 어디서 · 무엇을(`Live-action, dusk. A ferry deckhand coils a wet rope on an empty deck.`).
  꼭 쓸 것: 그림이 없으니 생김새 · 옷 · 장소 · 빛을 글로 다 정한다 → 동작의 시작 · 전개 · 끝 상태 → 카메라 하나 → 들릴 소리, 자막 · 음악을 뺄지. 비율은 설정에서 꼭 고른다(3.0 은 16:9 · 9:16 · 1:1).
  쓰지 말 것: `[Image N]`, 분위기 낱말만 늘어놓기, 5초에 사건 둘.
  예문: `Medium shot, slow push-in. A grey-haired deckhand in an orange oilskin coils a wet rope hand over hand; on the last loop he looks up at the harbour lights and stops. Gulls, slapping water, no music. No subtitles.`
  3.0 은 소리 기본이 끔이다 — 소리가 필요하면 `audio_mode: native`.
- **레퍼런스→영상(`multimodal_reference`)** — 인물: 어느 그림이 어느 인물인지 + 지킬 얼굴 · 머리 · 옷. 동작: `[Video 1]` 의 동작 · 타이밍을 가져오고 생김새는 그림에서.
  카메라: 영상의 카메라 길 · 빠르기를 가져오고 주체 · 장소는 따로 지정(`Take only the camera work from [Video 1]`). 구도: 어느 그림의 구도를 지킬지.
  **콘티 레퍼런스** — 캐릭터는 설정 그림에서, 콘티 그림은 컷 순서 · 구도 · 카메라 길 · 화면 방향 · 감정 흐름만. **완성 화면으로 내라고 꼭 쓴다** — 안 쓰면 칸 선 · 제목 줄 · 메모 글씨가 영상에 나온다
  (`Render finished frames; no panel borders, titles or notes from the storyboard.`).
  콘티는 칸마다 시간을 짝짓는다(`Panel 1 = 0–3s, panel 2 = 3–6s, panel 3 = 6–10s.`). 콘티 그림체와 인물 시트가 다르면 시트가 이긴다고 쓴다(`Faces and clothes come only from [Image 1].`).
  칸을 끊지 않고 한 컷으로 이을 때는 카메라가 칸에서 칸으로 가는 길을 쓴다(`One continuous shot: the camera slides past the pillar from panel 1's framing into panel 2's.`).
- **레퍼런스 영상인가 편집 원본인가** — 그 영상에서 무언가를 **가져와 새로 만들면** 레퍼런스→영상, 그 영상을 **고치면** 편집이다. 헷갈리면 "결과가 원본과 같은 영상이어야 하나"로 가른다 — 그렇다면 편집.
- **동작 가져오기** — `Take only the footwork and hit timing from [Video 1]; the fighters look like [Image 1] and [Image 2].` 누가 누구 동작을 맡는지 한 줄씩.
  동작 원본은 컷 없이 한 번에 찍힌 것, 몸이 안 가려진 것, 한 사람만 나오는 것으로 고른다. 원본의 얼굴 · 옷 · 장소는 가져오지 않는다고 쓴다.
- **구도 가져오기** — 클링은 공식 문서가 그림의 구도를 그대로 지키라고 쓰게 한다. 그래서 시댄스와 달리 써도 된다: `Frame shot 1 exactly as [Image 1] is composed; take nothing else from it.`
  컷마다 어느 그림의 구도인지 적고, 그 구도를 글로도 한 줄(거리 · 높이 · 인물 자리) 적어 둔다. 첫 화면이 그 그림 그대로여야 하면 첫 프레임 모드가 먼저다. 실측 전.
- **화풍 · 세계만 가져오기** — `[Image 1] sets materials, palette and light only — none of its characters, lettering or layout.` 가져올 것을 재질 · 색 · 빛처럼 이름으로 적는다. `in the style of [Image 1]` 한 마디로 끝내지 않는다.
- **다시 찍기(잘된 영상의 박자를 빌려 새로)** — 언제: 광고 · 짧은 세로 영상처럼 박자가 검증된 영상이 있고 인물 · 제품 · 장소만 바꿀 때. 원본은 만들 것과 길이 · 컷 수 · 구도가 비슷한 것으로 고른다(멀수록 잘 안 된다 — 공식).
  첫 문장에 빌릴 것과 바꿀 것을 갈라 쓴다: `Keep the shot order, pacing and framing of [Video 1]; swap its presenter for [Image 1] and its product for [Image 2].`
  꼭 쓸 것: 바꿀 물건이 나오는 자리마다 짝(`the cup she lifts at 2s, the cup on the table at 6s → the bottle in [Image 2]`), 새 장소, 새 대사 · 화면 글자. 쓰지 말 것: 원본의 상표 · 얼굴 · 글자가 남을 여지(`No lettering or logos from [Video 1].`).
  첫 프레임 그림까지 같이 넣는 길은 지금 앱에 없다(레퍼런스 모드의 그림은 모두 참고 그림으로 나간다) — 열리면 `The opening frame is the start image; from there follow [Video 1] cut for cut.`
  3.0 Omni 는 레퍼런스 영상을 넣으면 새 소리를 못 만들고 여러 컷이 늘 켜져 있다 — 아래 '3.0 의 여러 컷 문법' 으로 컷을 적는다.
- **편집(`edit_video`)** — 첫 문장 `Edit [Video 1].` → 바꿀 것 → 지킬 것(`Keep everything else unchanged.`). **'Reference' 만 쓰면 편집이 아니라 새로 만들기로 갈 수 있다**(공식 8.4 —
  앱이 편집 원본으로 넘겨도 우리는 늘 `Edit` 로 연다).
  편집 원본은 하나 — 영상이 여럿이면(영상 여럿은 4.0 만 — 3.0 Omni · O1 편집은 영상이 하나뿐이고, 더 가져올 것은 그림 4장까지로) 첫 문장에서 원본을 지목하고 나머지는 가져올 것만. 여러 인물 바꾸기는 순서대로 한 줄씩(`[Image 1] defines the first man: …`).
  3.0 Omni 편집은 소리 기본이 끔이라 그대로 두면 무음이 된다 — 원본 소리를 남기려면 `audio_mode: original`. 비율은 원본을 따르고 길이는 3~15초 정수로 적는다.
  예문: `Edit [Video 1]. Swap the paper umbrella the woman carries for the clear plastic one in [Image 1], and let it open, tilt and drip exactly when the original does. Keep everything else unchanged.`
  화풍 바꾸기는 새 화풍(글 또는 그림) + 지킬 것(구도 · 카메라 · 동작 · 사건 순서) + 바꾸지 말 것(의상 디자인 · 소품) — 긍정 묘사와 콕 집은 제외를 같이.
  **편집 종류마다** — 모두 `Edit [Video 1].` 로 열고 마지막에 `Keep everything else unchanged.` 로 닫는다. 그 사이만 다르다.
  - 더하기 — 언제 · 어디에 · 얼마만 하게 · 무엇에 닿는지: `When the drawer opens the second time, the cat from [Image 1] is curled inside, filling half of it, lit by the same lamp.` 언제를 안 쓰면 처음부터 있다.
  - 지우기 — 그림자 · 반사까지 같이, 비는 자리에 무엇이 보이는지: `Remove the cyclist in the foreground with his shadow and reflection; the brick wall behind him continues.`
  - 인물 + 장소 통째 — 무엇이 남는지를 먼저: `Keep the actions, camera and cut timing. Replace the two walkers with [Image 1] and [Image 2], and the street with the greenhouse in [Image 3]; re-light them for it.`
  - 표정 · 동작 — 바꿀 때와 몸 부위만: `At the last line she no longer smiles; her jaw sets and she looks down.` 새 몸짓은 원본의 걸음 · 멈춤 안에 넣는다(`fit the nod into the beat he already takes before he sits`).
  - 카메라 — 동작은 잠그고 자리나 움직임만: `Same performance and timing, now filmed from a low angle on her left, slowly pushing in.`
  - 배경 · 빛 — 무엇이 새 빛을 받는지까지: `Change the noon sky to heavy dusk; faces and wet asphalt pick up the shop signs.`
  - 한 대상만 다른 화풍 — 크기 · 자리 · 타이밍 · 땅에 닿는 자국은 원본대로, 나머지는 실사로: `Turn only the fox into a folded-paper fox with sharp creases and flat colour; same size, path and timing, its feet still dent the moss. Everything around it stays photographic.` 새 모양을 재질 · 모서리 · 무늬로 적는다.
  - 대사 한 줄 — 누구의 어느 줄을 무엇으로, 입 모양까지: `Replace the driver's last line with "We take the coast road." in the same voice, lips matching.` 원래 말과 길이가 비슷한 줄로. **3.0 Omni · O1 편집은 새 소리를 못 만들어 이걸 못 한다**(4.0 만).
  - 장면 속 글자 — 정확한 글 · 붙는 자리 · 끝까지 또렷하게: `The shop sign reads "달빛상회" in white brush letters, sharp and unchanged for the whole clip.`
  - 길이 — 원본과 같게 둔다. 설정에 다른 길이를 넣으면 그 값이 원본보다 먼저다(공식 4.0) — 바꾸는 것 말고 박자까지 달라진다.
  **편집 원본 · 레퍼런스 영상 조건** — 안 맞으면 앱이나 클링이 거절한다. 보내기 점검이 영상의 크기 · 길이 · 회전 · 코덱을 재서 어긋나면 카드 전에 멈춘다(못 읽은 파일은 못 쟀다고 알린다 — 그때만 직접 확인한다).
  - **짧은 변 700px 이상** — 3.0 Omni · O1 은 API 문서(가로 · 세로 모두 700px 이상), 4.0 은 공식 플러그인(편집 원본 짧은 변 700px 이상 — 4.0 설명서엔 화소 조건이 안 적힘).
    그래서 **시댄스 480p 초안은 원본으로 못 쓴다** — 720p 이상 본편을 넣는다. 4.5 Preview 의 480p 초안도 1080p 본편으로 올린 뒤에야 편집된다(클링 앱 회원 전용).
  - 4.0 — 영상마다 3~30초 · 300MB 까지 · 가로세로 비 2:5~5:2, 넣은 영상 합계 30초(Flash 20초) — 30초 넘는 영상은 잘라서 넣는다.
  - 3.0 Omni — 3~15.5초 · 가로 · 세로 700~4,553px(전체 화소 4K = 3840×2160 이하) · 가로세로 비 0.4~2 · 24~60fps · mp4 · mov · 200MB 까지. 편집이면 첫 · 끝 프레임 · 여러 컷 · 새 소리가 안 된다.
  - O1 — 3~10초 · 가로 · 세로 700~2,160px · 24~60fps · mp4 · mov · 200MB 까지. 편집이면 첫 · 끝 프레임이 안 된다.
- **프레임(첫 · 첫끝 · 끝 · 중간)** — 첫 프레임은 그다음 일어나는 일을, 끝 프레임은 거기까지 가는 과정을, 둘 다면 시작과 끝 사이를 쓴다.
  중간 키프레임은 그림마다 시간 칸 하나(`2–5s | Keyframe 2: 무엇이 일어나고 카메라가 어떻게 그 자리에 오는지`). 키프레임 모드는 그림만 받는다 —
  동작 영상 · 엘리먼트 · 목소리를 같이 쓰려면 레퍼런스 모드로(지금 앱에선 프레임과 같이 못 쓴다). 비율은 첫 그림을 따른다. Flash 는 첫끝 · 키프레임이 없다.
  그림은 refs 의 `role` 로 묶고 본문에 `[Image N]` 을 쓰지 않는다(시간 칸 이름으로만 부른다).
  - **첫 프레임** — 언제: 첫 화면이 이미 정해졌을 때. 첫 문장: 그 화면에서 바로 이어지는 일(`From this frame, she lets go of the railing and turns.`). 꼭 쓸 것: 움직임의 시작 · 전개 · 끝, 같이 움직이는 것(천 · 머리 · 김 · 물), 카메라 하나.
    쓰지 말 것: 그림에 이미 보이는 것 다시 묘사하기, 그림과 다른 구도로 시작하기. 짧은 컷에 **큰 동작 + 센 카메라 + 장면이 바뀌는 것** 셋을 겹치지 않는다 — 하나만 크게.
    예문: `She lets go of the railing and turns; her scarf lifts a moment later. The camera holds, then eases back as the ferry light sweeps across the deck.`
  - **첫 + 끝** — 언제: 만드는 과정 · 전후 비교 · 변신. 첫 문장: 사이에 무슨 일이 있어 그 끝이 되는지. **한 컷으로 이어지는지, 컷으로 시간을 줄이는지** 먼저 정해 쓴다.
    한 컷이면 지나는 단계를 이름 붙여 순서대로. 시간을 줄이면 `Hard cuts skip the hours between stages` — 물건은 손에 들려 나가고 들어온다(`hands lift the raw block out of frame and set the carved bowl down; nothing melts from one shape into another`).
    끝: `Everything settles onto the final frame and holds; it does not drift past and come back.` 두 그림의 카메라 거리 · 빛이 많이 다르면 그 사이를 카메라가 어떻게 가는지 꼭 쓴다.
    예문(한 컷 — 3.0 은 `multi_shot` 을 끈다): `One continuous take. The shutter is rolled up by hand, a crate is carried out and set down, then a chalkboard is leaned beside it; the lamp inside goes dark as daylight takes over. The camera eases back at one steady speed. Everything settles onto the final frame and holds.`
  - **끝만(4.0 만 — 3.0 · O1 · 4.5 안 됨)** — 언제: 마지막 그림(로고 · 완성품 · 포스터)이 정해졌을 때. 끝 그림에서 거꾸로 생각해, 거기 있는 것이 하나씩 어디서 오는지를 앞에서부터 쓴다.
    `An empty bench. A hand sets down the lamp, then the book; the light warms. By the last second everything rests as in the final frame, still.` 끝 1초쯤은 멈춘 채로 둔다.
  - **중간 키프레임(4.0 만)** — 언제: 시각마다 화면이 정해졌을 때(포즈 여럿 · 콘티를 그대로). 그림마다 시간 칸 + **그림 사이를 이어 갈지, 컷으로 끊을지**.
    포즈 모음처럼 끊을 때: `Each pose changes on a hard cut with a shutter click; no blending between poses. Same person, room and light throughout.`
  - **초로 잡을 수 있는 것 다섯** — 동작(`at 4s she sets the glass down`) · 들고 남(`the brother walks in at 5s`) · 날씨와 빛(`the rain stops at 7s`) · 화면 크기(`between 2s and 5s the frame tightens from full body to her hands`) · 상태(`dough at 1s, risen at 6s, loaf at 9s`). 시댄스처럼 정수 초가 아니어도 된다.
- **연장** — 클링 4.0 공식 문서엔 아직 '곧 나옴' 이고 앱의 클링에도 연장 모드가 없다. 이어 만드는 길은 둘 — ① 새 컷으로 이어지면 3.0 Omni 레퍼런스→영상에 앞 영상(3~15.5초)을 넣고 아래 '앞 · 뒤 장면 만들기' 꼴로(이 길이 먼저) ② 마지막 화면에서 끊김 없이 이어져야 하면 그 영상의 마지막 프레임을 그림으로 뽑아 첫 프레임으로 넣고 다음에 일어날 일만 쓴다(클링은 앱의 '마지막 프레임 받기'가 없어 직접 뽑는다).
- **모션 컨트롤** — 인물 그림 하나 + 동작 영상 하나로 그 동작을 그대로 시키는 모드인데 클링 자기 앱(플러그인)에만 있고 우리 앱엔 없다. 비슷한 일은 레퍼런스→영상의 '동작 가져오기' 로.

**시간 · 소리 · 글자**
- 길이는 앱 설정(4.0 3~30초 · Flash 3~20초 · 3.0 3~15초 · O1 3~10초, 정수)이 정한다. 본문의 길이 · 비율 말은 설정과 같은 값만(`prompt-logic.md` — 설정이 본문보다 먼저 먹는다). 시댄스의 '소수 초 금지'는 클링엔 걸지 않는다(공식 예시도 11.5s 를 쓴다).
- **소리는 끌 수 없다 — 4.0 · 4.5**(3.0 은 켬 · 끔을 고른다. 공식: 소리 · 화면 맞추기는 끄는 칸이 없다) — 무엇이 들려야 하는지 적는다: 누가 무엇을 말하는지(나이 · 목소리 결 · 말 빠르기 · 감정), 환경음, 음악, 효과음.
  대사는 그 언어 그대로(따옴표 안 — 한국어도 된다), 말하는 순서대로 한 번에 한 사람(`One speaker at a time; others listen.`).
  목소리 프로필은 **말하는 사람의 목소리만** 정한다 — 배경 음악 · 효과음은 올릴 수 없고 글로 쓴다. 원치 않으면 `No subtitles.` · `No background music.`(클링은 저절로 넣을 수 있다).
  **여러 사람 대화** — 몇 명이 어디 있는지부터(`Three people: clerk left, courier centre, old woman right.`) → 대사를 번호 순서로, 누가 누구를 보고 말하는지 → 사이 멈춤 → 듣는 사람은 입을 다묾 → 사람마다 다른 목소리 한 마디.
  `1. The courier, to the clerk: "Third floor, right?" 2. A beat. The clerk, without looking up: "Fourth."` 말하는 사람과 듣는 사람이 같이 보이는 투샷으로 잡고, 자리와 눈길은 끝까지 그대로라고 쓴다.
  **언어(4.0)** — 되는 말: 중국어 · 영어 · 일본어 · 한국어 · 스페인어 · 포르투갈어 · 독일어 · 프랑스어 · 힌디어. 방언 · 억양은 이름으로 쓴다 — 중국어 방언 쓰촨 · 광둥, 중국어 억양 베이징 · 둥베이 · 대만, 영어 억양 미국 · 영국 · 인도
  (`She speaks English with an Indian accent, brisk and amused.`). 한국어 사투리는 공식 목록에 없다. **3.0 계열은 다섯 언어뿐**(아래 '3.0 · 3.0 Omni · O1').
  **목소리 프로필(4.0 만)** — 누구 목소리인지 본문에 붙인다: 인물 설명 줄에 `speaks with the supplied voice` 한 마디, 둘이면 인물마다 따로. 대사 · 감정 · 빠르기는 그래도 글로 쓴다. 한 작업에 3개까지, 만들 때 쓰는 녹음은 5~30초 · 50MB 까지. 본문에서 부르는 표기는 앱 설명서를 따른다.
  **컷을 넘는 소리** — 여러 컷이면 소리는 이어진다고 쓴다: `The same room tone and piano run unbroken under every cut; the music dips under each line and comes back after it.` 안 쓰면 컷마다 소리가 새로 시작할 수 있다.
  소리 없는 영상 · 나중에 더빙할 영상이면 프롬프트에 `No dialogue, no music.` 처럼 적고, 남은 소리는 편집에서 지운다(4.5 Preview — 공식 플러그인 12/28).
- **화면 글자** — 정확한 문구 · 자리 · 정렬 · 떠 있는 시간 · 말과 맞출지까지.
  **자막을 굽는가, 따로 얹는가** — 기본은 따로 얹는다(아래 플러그인 줄 — `no burned-in subtitles, clean frame`). 사용자가 "자막까지 영상에" 라고 했을 때만 굽는다.
  굽을 때 꼭 쓸 것: 글자 그대로 · 자리 · 정렬 · 크기 · 뜨고 사라지는 때 · **말과 한 글자도 다르지 않게** · 모양은 끝까지 하나.
  `Subtitles: bottom centre, one line, small white sans-serif on a soft dark band. Each line appears as it is spoken and leaves with it, matching the words exactly: 0–2s "문 닫을까요?" 2–4s "조금만 더요."`
  글자는 위 '언어' 의 아홉 말과 이모지 · 로고까지 된다(공식). 로고는 글로 그리지 말고 그림을 넣어 `keep the logo in [Image 2] exactly, flat and undistorted` 라고 쓴다. 짧을수록 덜 깨진다.
- **말** — "고급스럽게 · 시네마틱" 대신 보이는 것(빛 방향 · 재질 · 구도 · 동작). 부정은 하고 싶은 것을 먼저 긍정으로 쓰고, 꼭 막을 것만 콕 집어(긴 금지 목록 금지).
  화풍을 정하면 반대쪽만 막는다(애니메이션이면 `no photorealistic texture`). 카메라는 push-in · pull-out · pan · 옆 이동 · 따라가기 · 돌기 + 장면마다 크기 변화.
- **HDR(4.0 의 1080p · 4K)** — HDR 은 설정이지 본문 낱말이 아니다. 본문에는 아주 밝은 곳과 어두운 곳에 **무엇이 남아 보이는지**를 쓴다:
  `The furnace mouth keeps its orange core instead of blowing out; in the shadow behind him the tool rack stays readable.` 밝고 어두운 차이가 없는 장면이면 HDR 을 권하지 않는다(값만 는다).

**공식 플러그인 스킬에서 가져온 것**(`official:kling-ai-generate-video` — 원문 references/motion-and-shots)
- **움직임 먼저 순서** — 형식 · 길이 → 첫 화면과 주체 자리 → 동작의 시작 · 전개 · 끝 → 카메라 움직임 하나와 빠르기 → 환경의 움직임 · 물리 → 빛 · 색 · 렌즈 · 시간대
  → 이어져야 할 것(정체 · 옷 · 제품 구조 · 로고 · 건물 · 화면 방향) → 꼭 필요한 제약. 네 칸 안에서도 이 순서로 채운다.
- **길이마다 박자** — 5초는 동작 하나 · 카메라 움직임 하나, 10초는 준비와 결과가 있는 동작 하나나 이어진 두 박자, 15초 넘게는 짧은 여러 박자. 5초 컷에 카메라 동사를 쌓지 않는다.
  컷을 나누는 건 장소 · 시간 · 크기 · 알게 되는 것이 바뀔 때만. 여러 컷이면 컷마다 길이 · 크기 · 할 일 하나 · 동작 · 카메라 · 이어지는 것, **길이 합 = 전체**(한 번 생성).
- **3.0 의 여러 컷 문법** — `shot 번호, 초, 내용;` 을 이어 쓴다. 컷은 1~6개, 컷마다 1초 이상 · 512자까지, 초의 합 = 전체 길이, 프롬프트 전체 3,072자(2,500자 이하 권장). 앱의 `multi_shot` 이 켜져 있어야 한다(기본 켜짐 — 끄면 이렇게 써도 한 컷).
  컷을 가르는 것이 세미콜론이라 **내용 안에는 세미콜론을 쓰지 않는다**(문법에서 나온 사내 주의 — 공식엔 따로 안 적힘). 사내 권장은 컷마다 2초 이상.
  컷마다 쓸 것: 크기 → 누가(알아볼 특징 한 마디를 컷마다 같은 말로) → 동작 하나 → 카메라 → 그 컷의 소리.
  예문(8초): `shot 1, 3, Wide, static. The baker in the green apron slides a tray out of the oven, steam rising; shot 2, 2, Close-up on the green-aproned baker's hands tapping a crust, a hollow knock; shot 3, 3, Medium, slow push-in. The baker in the green apron breaks the loaf and smiles at the window;`
  네 칸 틀과 같이 쓰는 법은 공식에 없다 — 3.0 은 글자가 적으니 네 칸 대신 컷마다 필요한 것을 넣고, 레퍼런스 역할 줄이 있으면 맨 앞에 한두 줄만(실측 전). 컷이 하나면 이 문법을 쓰지 않고 `multi_shot` 을 끈다. 단 레퍼런스 영상이 있으면 못 끄고, 편집은 못 켠다.
  레퍼런스 예문(8초 · 비율은 꼭 정한다): `[Image 1] is the courier. [Image 2] is the lobby. shot 1, 3, Wide, static. The courier in the yellow jacket pushes the glass door open with rain behind him; shot 2, 2, Close-up. His thumb rubs a smudged number on the parcel label; shot 3, 3, Medium, slow push-in. The courier in the yellow jacket looks up at the old woman by the lift and holds the parcel out;`

**3.0 · 3.0 Omni · O1 — 공식 사용 설명서에서**(12/25 읽음 — 3.0 · 3.0 Omni · O1 · 엘리먼트 네 권. 아래가 그 내용이라 따로 찾아 읽지 않아도 된다)
- **멀티샷 켬**이면 모델이 컷을 나눈다(한 컷이 어울리는 장면이면 한 컷으로 두기도 한다). 컷을 우리가 정하려면 위 `shot` 문법, 꼭 한 컷이어야 하면 **끈다**.
- **15초 한 호흡** — 멀티샷을 끄고 `One continuous take.` 로 연 뒤 고비마다 초를 적는다(`At 4s she breaks into a run; at 9s the camera swings in front of her; in the last 2s she stops at the gate.`).
- **대사 언어는 다섯 — 중국어 · 영어 · 일본어 · 한국어 · 스페인어.** 그 밖의 말로 쓰면 **영어로 바뀌어 나온다**. 한 영상에서 말을 섞어도 되고, 줄마다 무슨 말인지 붙인다. 방언(둥베이 · 베이징 · 대만 · 광둥 · 쓰촨)과 영어 억양(미국 · 영국 · 인도)은 이름으로.
- **누가 말하는지 이름 옆에 바로 붙인다** — 셋이 넘어도 이 꼴이면 안 섞인다:
  `Clerk (dry, low voice, in Korean): "영수증 드릴까요?" Courier (out of breath, in English): "No, just the key."`
- **그림 속 글자 지키기** — 넣은 그림의 간판 · 라벨 · 로고는 알아서 지키려 한다. 카메라가 그 글자를 보는 자리를 적어 주면 더 또렷하다(`the camera holds on the label "MORI" as the bottle turns`).
- **레퍼런스 틀** — [무엇이 어떻게 생겼는지] + [서로 무엇을 하는지] + [어디서] + [빛 · 스타일]. **글→영상 틀** — 누구(생김새) + 움직임 + 장소(모습) + 카메라 · 빛 · 분위기. 자세히 쓸수록 화면이 찬다.
- **편집은 3.0 Omni 와 O1 이 같다**(공식). `Edit [Video 1].` 로 열고 아래 꼴을 이어 쓴 뒤 **`Keep everything else unchanged.` 로 닫는다**(안 닫으면 보내기 점검이 멈춘다). 둘을 한 번에 묶어도 된다(사람 지우기 + 배경 바꾸기).

| 할 일 | 이어 쓸 문장 |
|---|---|
| 더하기 | `Add the kite from [Image 1] to the sky behind the boy.` |
| 지우기 | `Remove the two passers-by on the left.` |
| 다른 각도 · 크기 | `Generate a close-up of the same moment, same action.` |
| 인물 · 물건 바꾸기 | `Change the man in the grey coat to the woman from [Image 1].` |
| 배경 바꾸기 | `Change the background to the greenhouse in [Image 2].` |
| 색 | `Change the car to deep green.` — 색 그림을 넣으면 `to the green of [Image 1]` |
| 날씨 · 때 | `Change the scene to a rainy evening.` |
| 화풍 | `Change the whole video to a wool-felt stop-motion look.` · `… to the style of [Image 1]` |
| 초록 화면 | `Change the background to a flat green screen and keep only the dancer.` — 합성용 |
| 효과 | `Set the sword edge on fire.` · `Freeze the lake over.` |

- **앞 · 뒤 장면 만들기**(레퍼런스→영상에 영상 하나) — 그 영상의 공간 · 인물을 이어받은 새 컷이 나온다. 우리 앱에 클링 연장이 없으니 이어 만들기는 이 길이 먼저다:
  `Based on [Video 1], generate the next shot: a close-up at the kitchen sink, her hands still wet, as she notices the letter under the cup. Same lamp light, same blue cardigan.` 앞 장면이면 `the previous shot`. 새 컷의 크기 · 자리 · 동작 · 빛까지 적는다.
- **카메라만 · 동작만 빌리기** — `Generate a new video that follows the camera movement of [Video 1], opening on the street in [Image 1].` / `The character in [Image 1] performs the same motion as the person in [Video 1].`
- 3.0 Omni 는 참고 영상이 있으면 소리를 못 만들고 멀티샷이 늘 켜진다(앱이 잠근다) — 소리가 필요하면 나중에 붙이거나 영상 없이 만든다.
- **엘리먼트** — 앱 엘리먼트 `@{이름}` 은 클링엔 **그림으로** 나간다. 클링 자체 엘리먼트의 '목소리 묶기'는 우리 앱에 없으니 목소리는 글로 적는다.
  인물은 정면 한 장 + 다른 각도 1~3장이 좋다. 설명에는 ① 꼭 지킬 특징 ② 잔 특징 ③ **무시할 것**(배경 · 들고 있는 물건)을 적는다. 첫 프레임 + 엘리먼트(셋까지, 그 첫 화면에 나오는 것만)는 클링 3.0 공식 기능이지만 **우리 앱은 프레임 모드에서 엘리먼트를 받지 않는다** — 첫 프레임 그림에 얼굴 · 옷이 또렷하게 보이게 하거나 레퍼런스→영상으로.

**공식 플러그인 스킬에서 가져온 것 — 이어서(세대 공통)**

- **손 · 물건 이어지기** — 잡고 건네고 놓는 동작은 손과 물건이 끝까지 화면에 있게 잡고, 컷을 넘으면 나가는 컷 끝과 들어오는 컷 처음에 같은 손 모양 · 물건 자리 · 받침을 다시 적는다.
- **화면 글자 · 자막** — 부탁 안 한 자막 · 글자는 넣지 않는다. 짧은 제목(3낱말 · 한자 6자 안)은 한 번만. 대사 자막이 필요하면 말은 소리로 두고 화면엔 `no burned-in subtitles, clean frame` — 자막은 따로 얹는다.
- **광고 · 설명 영상** — 박자마다 할 일 하나(훅 · 맥락 · 증거 · 마무리). 성능 · 후기 · 숫자 · 값 · 상 · 인증을 지어내지 않고, 부탁 안 한 내레이션 · 인물 · 제품 주장을 더하지 않는다.
- **말하는 장면은 10초쯤** — 대사 한두 줄과 반응까지 담으려면 5초는 짧다(공식 플러그인). 제품 동작 하나를 끝까지 보여 줄 때도 10초.
- **제품 · 설명 틀** — 하나를 골라 그 순서로 쓴다.
  - 공개: 어두운 윤곽 → 빛이 모서리를 훑음 → 정면에서 멈춤. 카메라 하나, 모양 · 로고는 그대로.
  - 기능: 손이 쓰기 시작 → 기능이 일하는 접사 → 달라진 결과. 보이는 것만, 수치는 말하지 않는다.
  - 생활: 누가 언제 쓰는지 → 자연스럽게 쓰는 동작 하나 → 사람의 반응. 제품은 두 번째 주인공.
  - 언박싱: 닫힌 상자 → 손이 연다 → 안의 것이 드러남 → 들어 올려 보임. 손과 상자가 끝까지 화면에.
  - UGC: 휴대폰 높이 · 살짝 흔들림 · 한 사람이 바로 보고 말함 · 생활 공간 · 짧은 말. 스튜디오 빛을 넣지 않고, 후기를 지어내지 않는다.
  - 설명: 물음 하나 → 원리를 보여 주는 화면 하나 → 답. 글자는 짧은 이름표만.
  - 슬로건 · 끝 카드는 영상에 굽지 말고 편집에서 얹는다.
- **화면비마다 잡는 법** — 설정의 비율에 맞춰 자리를 쓴다.
  - 9:16 — 첫 1초에 눈을 끄는 것, 사람 · 제품은 위쪽 가운데, 아래쪽은 자막 · 버튼 자리로 비운다(`subject in the upper half, clear space along the bottom`).
  - 1:1 · 세로 — 중간 거리, 또렷한 윤곽, 옆으로 크게 움직이지 않는다.
  - 16:9 — 공간을 먼저 보여 주고, 들고 나는 방향과 빈 쪽을 쓴다.
- 다른 점: 공식 플러그인 스킬은 "사용자 프롬프트는 최소로만 고치고 나머지는 모델에 맡긴다"인데, 우리는 0절대로 사용자가 쓴 글은 그대로 · 새로 쓰는 글은 자세히(감독으로서 정함)다.

**대사 표시 `{ }` · 효과음 `< >` · 음악 괄호 · 【】 틀 · 소수 초 점검은 클링에 쓰지 않는다**(시댄스 전용). 대사는 따옴표, 소리는 문장으로. 둥근 괄호는 클링에선 그냥 곁말이다.
**3절 블록 이름은 긴 4.0 작업에만 써도 된다** — 15~30초 · 여러 컷이면 클링 공식 긴 예시도 SCENE CONTEXT 부터 POSITIVE CONSTRAINTS 까지 같은 꼴이다. 짧은 작업은 네 칸, 3.0 은 여러 컷이면 `shot` 문법, 한 컷이면 네 칸을 줄여서. O1 은 `shot` 문법이 없으니 네 칸을 줄이거나 문장으로.
**이 절이 먼저인 것 둘** — ① 1절의 '긍정형만': 클링은 긍정으로 쓴 뒤 꼭 막을 것 몇 개를 콕 집어 부정해도 된다(`No subtitles.` · `no duplicates`). ② 2절의 '그림 구도에 맡기지 않는다': 클링은 구도 레퍼런스를 공식으로 받는다.
나머지 레퍼런스 따지기 · 렌즈 · 연기 · 빛 같은 연출 내용(1~2 · 4~7 · 11절)은 그대로.

**결과가 다를 때** — 위에서부터 하나씩 본다. 한 번에 하나만 고쳐 다시 보낸다.

| 이렇게 나오면 | 이것을 본다 |
|---|---|
| 넣은 그림이 엉뚱하게 쓰임 | 역할 줄이 빠졌나 → `[Image N]` 마다 가져올 것 · 안 가져올 것 |
| 인물 · 제품이 뒤바뀜 | 번호가 넣은 순서와 맞나 |
| 밋밋하고 흔한 그림 | 고급스러운 · 시네마틱 같은 말 → 빛 방향 · 재질 · 구도 · 동작으로 |
| 편집인데 딴 영상이 됨 | 첫 문장이 `Edit [Video 1].` 인가, 지킬 것이 적혔나 |
| 인물 · 물건이 둘 | `Exactly one …, no duplicates.` 와 자리 |
| 콘티 칸 선 · 메모가 보임 | `Render finished frames` 문장 |
| 자막 · 음악이 저절로 | `No subtitles.` · `No background music.` |
| 포즈나 물건이 녹아 바뀜 | 하드 컷이라고 썼나, 손이 옮긴다고 썼나 |
| 끝 그림 앞에서 흔들리거나 지나침 | 끝 1초를 멈춤으로, 동작을 하나 줄임 |
| 여러 컷인데 한 컷으로 나옴(3.0) | `multi_shot` 켜짐 · `shot 번호, 초,` 꼴 · 초 합 |

**보내기** — 초안이 없다(바로 최종 — 카드에 '초안 없음'). 넣은 영상이 있으면 값이 는다(위 표 — 출력보다 긴 영상일수록). 에셋 ID 는 안 받는다(파일 경로로).
**점검** — 보내기 전에 멈추는 것: 프롬프트 한도(4.5 · 4.0 · Flash 는 글자 비율 — 4.0 · Flash 는 공식 8,000토큰 = 영어 글자/26,000 + 그 밖 글자(한국어 포함)/11,000 ≤ 1, 4.5 는 그 두 배, 3.0 은 3,072자, O1 은 2,500자) · 720p HDR · 에셋 ID · `@image_1` 같은 공식 표기 · 3.0 · 3.0 Omni 는 그 자리에서 안 되는 audio_mode · multi_shot, HDR 칸, 셋(16:9 · 9:16 · 1:1) 밖의 비율, 영상과 같이 넣은 그림 5장 이상.
편집 첫 문장의 `Edit` · 지킬 것도 멈춘다(사용자가 자기 형식을 준 작업이면 알림만). 확인할 것으로 붙이는 것: 대사가 있는데 자막 말이 없음, 음악 말이 없음, 같은 묶음 첫 클링 작업의 '실측 전 — 짧게 먼저'.
카드에는 예상 값(출력 초당 — 넣은 영상이 있으면 '부터' + 과금 초 2배, HDR 더함)이 나온다. 과금 초 2배는 4.0 계열만 — 3.0 Omni 는 레퍼런스 영상이 있어도 출력 초만큼이고 초당 값이 조금 오른다(720p · 1080p. 4K 는 같음).
**첫 실측 때 확인할 것** — `[Image N]` · `[Video N]` 이 앱이 보낸 순서대로 클링 표기에 이어지는지, 자막 · 배경 음악이 원치 않을 때 빠지는지.

## 16. 시댄스 2.6 · 2.6 Flash 일 때 — 틀은 2.5 그대로, 다른 점만

BytePlus 가 12/16 모델 페이지 · 값표로 공개했고, **앱 시댄스 26.12.2001 부터 2.6 이 들어왔다**(2.6 Flash 는 아직). BytePlus 가 12/19 에 2.6 · 2.5 설명 페이지(모델 사용법)를 냈지만 **2.6 전용 공식 프롬프트 스킬은 아직 없다** — 프롬프트는 일단 2.5 처럼 쓴다(사용자 12/21):
이 문서 1~12절(모드별은 8절)을 그대로 쓴다. BytePlus 가 2.6 스킬(sd26-pe)을 내면 동기화가 저절로 붙이고, 그때부터는 그쪽 틀이 먼저다.

**무엇이 나아졌나(공식 설명)** — 2.5 를 바탕으로 한 다음 세대: 빠른 동작이 더 그럴듯하고, 화면이 더 다듬어지고, 프롬프트를 더 정확히 따른다. 공간 배치 · 디테일이
가까이서 봐도 맞고, 표정 연기가 이야기를 따라 자연스럽게 바뀌며, 카메라 움직임으로 인물 감정을 전한다. 그래서 싸움 · 스포츠 · 춤 같은 빠른 동작 컷, 연기 · 카메라가
중요한 컷에 좋다. 2.6 Flash 는 많이 뽑는 작업용 가벼운 판이다.

**사내 기본은 2.5(사용자 12/21)** — 모델을 안 말하면 2.5 초안 → 고른 것만 본편. 2.6 은 사용자가 콕 집었을 때만 쓰고, 해상도를 따로 말하지 않았으면 1080p 바로 최종
(앱 시작값은 720p — 보내기 점검이 해상도 없는 2.6 을 멈추고 1080p 를 알린다).

**공식 소개 원페이저(12/17)** — 2.5 보다 나아진 셋을 '격한 동작 · 화면 미감 · 지시 따르기'로 꼽고, 견본을 네 갈래(지시 따르기 · 장면 배치 · 인물 연기 · 촬영 · 카메라)로 보인다.
지시 따르기는 동작 순서 · 화면 전환 · 긴장 리듬이 한 컷에 같이 있어도 감독 의도대로 하나씩 낸다는 것, 장면 배치는 먼 그림과 가까운 그림을 오가도 인물 크기 · 공간 거리 · 앞뒤 가림이 맞는다는 것이다.
자리매김은 **2.6 = 전 과정 주력**(영화 · 브랜드 광고 · 4K 최종), **2.6 Flash = 가벼운 판**(시안 · 프리비즈 · 광고 소재 테스트 · 대량)이고, 권장 흐름은
**2.6 Flash 로 콘티 안을 빨리 비교 → 고른 안을 2.6 으로 최종**이다. 두 판 모두 소리를 같이 만든다(소리 없이도 된다).

| | 2.5 | 2.5 Flash | **2.6** | **2.6 Flash** |
|---|---|---|---|---|
| 해상도 | 480p · 720p · 1080p · 4K | 480p · 720p | **720p · 1080p · 4K (480p 없음)** | **480p · 720p · 1080p (4K 없음)** — 앱에 들어오면 설명서로 다시 확인 |
| 가장 큰 화면(16:9) | 3840×2160 | 1280×720 | 3840×2160 | 1920×1080 |
| 레퍼런스(공식) | 그림 30 · 영상 10 · 소리 10 | 그림 10 · 영상 5 · 소리 5 | 그림 30 · 영상 10 · 소리 10 | 그림 10 · 영상 5 · 소리 5 |
| 길이 · 프레임 | 4~30초 | 4~30초 | 4~30초 · 24fps | 4~30초 · 24fps |
| 초안 → 같은 구도 본편 | 480p 초안 | 없음 | **없음 — 바로 최종**(앱 26.12.2001 설명서) | 없음(앱에 들어오면 설명서로 확인) |
| 작업 | 레퍼런스 · 첫·끝 프레임 · 편집 · 연장 | 같음 | 같음(공식: 글 → 영상 · 첫 · 첫끝 프레임 · 멀티모달 레퍼런스 · 편집 · 연장) | 같음 |
| 값(같은 해상도) | 기준 | 2.5 의 약 65% | **2.5 보다 약 10% 비쌈** | 2.6 의 약 1/3~2/5(12/21 값표) · 20% 할인 중(기업 2027-01-31 · 개인 01-14 까지) |

- **틀 · 연출은 2.5 와 같다** — 보내기 점검도 2.5 와 같은 것을 본다(목표 문장 · 끝 상태 · 대사 없는 장면 제약 · 연장 "같은 대상 하나" — 2.5 이후 세대 모두). 모드마다 쓰는 법(첫·끝 · 키프레임 · 콘티 · 편집 · 소리만 편집 · 연장)도 8절 그대로다.
- **초안이 없다 · 480p 가 없다** — 앱 26.12.2001 설명서에서 2.6 은 초안(draft)이 없다: 늘 해상도를 정해 바로 최종으로 보낸다(앱 시작값 720p · 사내 기본은 1080p — 사용자 12/21 ·
  카드에 '초안 없음(바로 최종)', 받은 파일은 04_video_final). `draft: true` 를 적으면 보내기 점검이 멈춘다. 초안과 본편은 같은 모델로 키우는 것이라
  2.5 480p 초안을 2.6 본편으로 올리는 길도 없다. 그래서 **480p 초안으로 싸게 많이 보고 같은 테이크를 키우는 흐름이면 2.5**, 품질이 먼저면 2.6.
  (앱이 나중에 2.6 초안을 열면 설명서의 draft 가 생기고, 보내기 스크립트는 그 초안 해상도 · 본편 해상도를 저절로 따른다.)
- **여러 안을 빨리 볼 때 길이 둘** — ① 같은 테이크를 본편으로 키우려면 2.5 480p 초안 → 2.5 본편, ② 콘티 안(구도 · 연출)을 고르려면 싼 모델로 비교 → 고른 안을 2.6 으로
  다시(공식 권장 흐름은 2.6 Flash 로 비교 — 앱에 Flash 가 없으면 2.5 Flash 720p · 다시 만드는 것이라 테이크 · 연기는 바뀐다, 프롬프트 · 레퍼런스는 그대로 넘긴다).
  어느 길인지 사용자에게 한 줄로 알리고 고르게 한다 — 값은 예상 값 줄(공식 값표)로.
- 2.5 Flash 는 1080p 가 없지만 **2.6 Flash 는 1080p 가 된다** — 싸게 1080p 최종이 필요하면 2.6 Flash 를 본다(4K 는 없다).
- **공식 견본 프롬프트는 줄글이다**(원페이저 12/17 — 블록 【】 이 아니라 감독이 쓰는 글): 첫 줄에 길이 · 비율 · 장르 → 레퍼런스마다 맡는 것(이 그림은 인물 하나만 ·
  늘 지킬 생김새 / 이 그림은 장소)과 "처음부터 끝까지 이 사람 하나" 같은 지킬 규칙 → 사건을 시간 순서대로 문단마다(몸으로 보이는 동작 · 컷 · 카메라 움직임을 글 안에) →
  끝에 남길 시간을 말로("마지막 5초는 …") → 맨 끝에 소리 문단(들리는 것만 늘어놓고 동작과 박자를 맞춤 · 대사 없음)과 빼는 것(자막 · 내레이션 · 음악 · 화면 글자 · 로고 없음).
  2.5 틀로 써도, 이 견본처럼 줄글로 써도 된다 — **보내기 점검은 블록을 강요하지 않고** 끝 상태 · 대사 없는 장면 제약 · 레퍼런스 역할만 본다.
  레퍼런스 표기는 앱 것 `[Image N]`(견본의 `@图片1` 꼴은 쓰지 않는다 — 앱이 모델에 맞게 바꿔 보낸다), 대사는 따옴표가 아니라 공식 표기 `{ }`(6절).
- 공식 견본 하나는 레퍼런스 그림으로 와이드 샷의 크기 · 기울기를 잡는다 — 2절 "구도는 글로"(보내기 점검 '구도를 레퍼런스 그림에 맡겼다')와 다르다.
  2.6 에서 그림 구도를 따르는지는 실측 전이라 점검은 그대로 둔다. 첫 실측에서 따르면 2.6 만 풀지 사용자에게 묻는다.
- 레퍼런스 개수 · 편집 원본 · 넣는 영상 한도는 앱 설명서의 모드 표가 먼저다. 공식 수치(12/25)로는 2.6 이 2.5 와 같다 — 영상끼리 · 소리끼리 합계 30초, 하나에 2~30초, 편집 원본은 4~30초.
- **아직 실측 전** — 길이를 안 말했으면 첫 작업은 짧게(5초 한 컷), 같은 프롬프트를 2.5 로도 한 번 보내 비교해 본 뒤 길게 쓴다(비교는 돈이 드니 사용자에게 묻고).

## 17. FLUX 3.1 Video 일 때 — 앱 목록에 있으면 앱으로, 없으면 프롬프트만

**17 · 18절 공통 — 시댄스 앱 26.12.2501 부터 FLUX 3.1 Video · Fast 와 Muse Video 2 가 들어왔다**(FLUX 3 은 없다). 그 회사 키가 있는 팀에서만 보이고 옛 판 앱에는 없으니, 먼저 **지금 앱의 모델 목록**(`freewill_apps` · `freewill_models`)을 보고 갈래를 정한다. 이 문서의 날짜로 짐작하지 않는다.

| | 앱 목록에 있다 | 앱 목록에 없다 |
|---|---|---|
| 하는 일 | 평소 절차 — 모드 고르기 → 프롬프트 → 확인 카드 → 보내기 | **프롬프트만.** 먼저 한 줄로 알린다 — "이 모델은 지금 우리 앱에 없어 여기서 만들 수는 없고, 프롬프트를 써 드립니다." |
| 레퍼런스 표기 | 앱 표기 `[Image 1]` · `[Video 1]` · `[Audio 1]`(앱이 그 회사 표기로 바꿔 보낸다) | 그 회사 것 그대로 — FLUX `image 1`, Muse `@Image1` |
| 한도 · 설정 칸 | **앱 설명서가 정답**(아래 공식 표와 다르면 앱) — 설정은 jobs.json 으로 | 아래 공식 표 |
| 건네는 것 | 확인 카드 | 셋 — ① 그대로 복사할 프롬프트 ② 설정 한 줄(모델 · 길이 · 비율 · 해상도) ③ 넣을 파일 순서(1번 그림 = 무엇) |

- 아래 예시는 그 회사 표기다 — 앱으로 보낼 때는 표기만 `[Image N]` 으로 바꾸고 문장은 그대로 쓴다. 첫 프레임은 FLUX 3.1 만 refs 의 role 로(본문에 번호를 쓰지 않는다). **Muse 는 첫 · 끝 프레임 모드가 없다** — 레퍼런스 모드에 그림을 넣고 본문에서 맡을 순간을 적는다(18절).
- 어느 쪽이든 대사 `{ }` · 효과음 `< >` · 3절 블록 이름 · 【】 틀은 쓰지 않는다. 엘리먼트 `@{이름}` 은 앱으로 보낼 때만 — 없을 때는 그 이미지 파일로 풀어 순서표에 적는다.
- 기본 추천이 아니다 — 사용자가 이름을 말했을 때, 또는 추천표 규칙에 적힌 장점이 필요할 때만. 앱 목록에 없으면 먼저 권하지 않는다. 공식 문서의 API 호출 · 키 만들기 · 파일 올리기는 하지 않는다.
- 사내에서 그대로 가져오는 것 — 영어 본문(대사 · 화면 글자만 원어), 카메라 · 빛 · 색 · 연기를 감독으로서 정해 쓰기(4~7 · 11절), 레퍼런스는 넣을 때마다 따지기, 컷 잇기(`seedance-quality.md` 5절), `prompt-logic.md` 논리 점검.
- **우리 작업으로는 실측 전** — 앱 쪽은 FLUX 네 모드와 Muse 세 모드(편집 빼고)를 720p 로 한 편씩 만들어 봤다. **사용자가 말한 길이는 그대로 보낸다** — 안 말했을 때만 짧게(5초 안팎) 하나 보내 보고 이어 간다.

모드마다 쓰는 법은 **이 절에 다 있다.** 예시를 더 볼 때 — `official:flux-video`(틀) · `official:flux-video-image`(그림에서 시작) · `official:flux-video-refs`(레퍼런스 · 목소리) · `official:flux-video-audio`(대사 · 소리) · `official:flux-video-edit`(편집 말 쓰는 법 — 별도 도구 기준 문서라 그쪽 한도는 3.1 에 옮기지 않는다).

| (12/25 공식) | FLUX 3.1 Video | FLUX 3 Video |
|---|---|---|
| 하는 일 | 글→영상 · 시작 그림 1장 · 레퍼런스 · 편집 | 글→영상 · 키프레임 10장까지(시간 지정) · 클립 이어 만들기 · 초안 → 본편 |
| 길이 | 5~20초 정수 · 자동 | 5~20초 정수 · 자동(이어 만들기는 5~15초) |
| 해상도 | hd · fhd · qhd · uhd(4K) — 24fps | 같음(초안은 hd) |
| 비율 | 21:9 · 2:1 · 16:9 · 4:3 · 1:1 · 3:4 · 9:16 · 9:21 · auto | 같음 |
| 소리 | **늘 켜짐** | 켬/끔 |
| 레퍼런스 | 그림 · 영상 · 소리 **합쳐 8개**, 영상 · 소리는 하나에 20초까지(앱이 막는다) — 시작 그림과 같이 못 넣음 | 없음 |

중간 키프레임 · 끝 프레임 · 이어 만들기가 필요하면 3, 레퍼런스 · 편집이면 3.1. 빨리 볼 때는 `flux-3.1-video-fast` 720p, 최종은 `flux-3.1-video`.
값(12/25 정가, 초당 720p / 1080p / 4K) — 3.1 $0.12 / $0.22 / $0.41 · 레퍼런스 · 편집은 $0.13 / $0.23 / $0.44 · `fast` 는 $0.02 쯤 싸다. 3 은 $0.15 / $0.24 / $0.41 · 초안 $0.06. 보내기 전 값은 dry-run 이 낸다.

**앱에서 되는 것(26.12.2501 — 위 공식 표보다 먼저)**
- 모델 — `flux-3.1-video` · `flux-3.1-video-fast`. 빠른 판은 설정이 아니라 **다른 모델**이고 기능은 같다. FLUX 3 이 없으니 끝 프레임 · 중간 키프레임 · 이어 만들기 · 초안은 프롬프트만.
- 모드 — 글→영상 · 첫 프레임 · 레퍼런스 · 편집.
- 설정 — 5~20초 정수(자동 없음, 시작값 5초) · 720p · 1080p · 2k · 4k(4K 권한을 묻지 않는다) · 21:9 · 16:9 · 4:3 · 1:1 · 3:4 · 9:16 · adaptive(2:1 · 9:21 은 앱에 없다). `generate_audio` 는 true(false 는 거절).
- 레퍼런스 — 합쳐 8개(편집은 원본까지 세고, 그림 · 소리도 같이 넣을 수 있다). 영상 · 소리는 하나에 20초까지, 넘으면 앱이 막으니 먼저 자른다. 사진 20MB · 영상 50MB. 소리만 넣어도 된다.
- 실제 화면은 규격과 조금 다르다 — 16:9 에서 720p 는 1280×704, 1080p 는 1920×1088, 4K 는 3840×2176. 1080p 부터는 키운 결과다.
- 완성된 영상은 30분쯤만 받을 수 있다 — 끝날 때까지 앱을 켜 둔다. 실패 · 검수에 걸린 것은 과금되지 않는다. 취소는 없다.
- 만 18세 미만 인물의 사진 · 영상은 넣지 않는다(BFL 약관 — 앱 설명서).
- 편집할 때는 `duration` 을 적지 않는다 — 앱이 원본에 맞춘다(적으면 거절).

**모드마다**(앱 mode 이름 — 앱이 연 것만). 모드가 다르면 쓰는 말이 다르다 — 글→영상 프롬프트를 편집에 그대로 쓰지 않는다.

- **글→영상**(`text_to_video`) — 아래 '틀'. 생김새 · 장소 · 빛까지 글로 다 적는다.
- **첫 프레임**(`image_to_video_first`) — 그림이 화소 그대로 첫 장면이 된다. **움직임만 쓴다** — 장면 · 빛 · 생김새를 다시 적으면 움직이지 않고 새로 그리려 든다. 여럿이 움직이면 차례를 준다.
  `Begin on the provided image and leave it still for one breath. Then the curtain lifts, the lamp starts to swing, and last the cup slides off the table. The camera stays locked. Audio: a gust through the window, a chain creaking, the cup breaking. No on-screen text.`
- **첫·끝 프레임**(`image_to_video_first_last`) — 3 만(앱에 없음 — 프롬프트만. 앱에서 만들려면 시댄스 등 그 모드가 있는 모델). 두 그림은 같은 대상 · 같은 자리 · 같은 구도여야 한다. 끝 그림은 첫 그림을 **고쳐서** 만든다(따로 만들면 방까지 변한다). 글은 바뀌는 차례만, 카메라는 고정. 길이는 정수로 정한다(자동이면 끝 자리가 없다).
  `Start on the first image, finish on the second. Fixed camera. Snow gathers on the empty bench: first a dusting along the backrest, then the seat fills, then the armrests vanish, and the shot arrives at the smooth white mound. The lamp post and the sky hold still.`
  같은 그림을 처음과 끝에 넣으면 제자리로 돌아오는 반복 영상이 된다. 끝 고정은 첫 고정보다 들쭉날쭉하다 — 빗나가면 다시 뽑는다.
- **중간 키프레임** — 3 만(앱에 없음 — 프롬프트만), 10장까지. 그림마다 시각(0초 · 4초 · 10초)을 정하고, 사이마다 무엇이 어떻게 변하는지 한 줄씩. 룩을 맞춰야 한 테이크로 읽힌다. 짧은 시간에 먼 거리를 시키지 않는다.
- **레퍼런스→영상**(`multimodal_reference`) — 3.1 만. 아래 '레퍼런스'.
- **편집**(`edit_video`) — 3.1 만. 아래 '편집'.
- **이어 만들기**(`extend_video`) — 3 만(앱에 없음 — 프롬프트만. 앱에서는 시댄스 · 해피완 · Muse 로). 첫 구절에 **마지막 프레임에 보이는 것**을 짚고, 이어서 다음에 일어날 일. 들리던 소리를 끊지 않고 이어 적은 뒤 새 사건마다 소리를 준다(소리가 이어져야 한 컷으로 들린다). 길이는 **새로 붙는 길이**(5~15초), 비율은 auto.
  `Continue this video from its final frames: the cyclist reaches the crest of the hill, stops pedalling and lets the bike roll down the far side. The same wind and freewheel click carry on without a break; a dog barks once below. One continuous shot.`

**틀** — 컷이 하나면 문장으로: `[camera] shot of [subject] [action] in [environment]. [visual and motion details]`. 짧게 시작해 필요한 것만 더한다(너무 채우면 움직임이 흐트러진다).
공식이 받는 꼴은 넷 — 짧은 한 줄(안을 볼 때) · 긴 문장(정확히) · 이름 붙인 칸(`Camera shot:` · `Subject + action:` · `Depth of field:` · `Lighting + palette:` · `Motion:` · `Style:` — 하나씩 바꿔 볼 때) · 시간표(`0–3s: … 3–6s: …`, 5초에 두세 박자, 각도가 바뀌면 `hard cut`).
여러 컷에 인물 · 색이 이어져야 하면 공식 여섯 칸:

```
Core summary: A night baker finishes the last tray as the first tram of the morning passes her window.
Scene:
  Shot 1: A narrow tiled bakery before dawn, one tungsten lamp over the bench, blue street light behind the glass. Shallow depth of field.
  Shot 2: The same bench seen from the doorway, steam crossing the lamp light. Deep depth of field.
Subject description: A woman in her fifties, grey hair tied back, flour on both forearms, a faded green apron.
Dynamic narrative:
  Shot 1 [0s-4s]: Close on her hands sliding the tray out; slow push-in as she taps the crust and listens.
  Shot 2 [4s-8s]: Hard cut to the wide. She looks up; the tram's light sweeps across the wall and she smiles with one corner of her mouth.
Audio:
  Shot 1: The tray scrapes on steel, crust crackling.
  Shot 2: A tram bell outside, wheels passing, a low oven fan underneath.
Style and color: Realistic 35mm look, amber lamp against blue dawn, fine grain.
```

- `Subject description` 은 한 번 정하면 컷마다 같은 말로.
- **카메라 말** — 프레이밍 하나 · 움직임 하나만 쓴다(맨 앞이든 동작 뒤든 된다). `low tracking shot` 은 읽히고 `low aerial handheld orbit push-in` 은 안 읽힌다. 카메라를 안 적으면 모델이 정한다. 기계 · 인형처럼 사람같이 움직이면 안 되는 것은 어색함을 적는다(`walks in short jerky clicks, the head arriving half a beat after the body`).
- **여러 컷** — 한 번에 2~3컷(`SHOT ONE: … HARD CUT. SHOT TWO: …`). 이웃한 컷은 크기를 크게 벌린다(매크로 → 와이드 → 항공 — 비슷한 각도는 한 컷처럼 흘러간다). 컷을 꿰는 소리 하나를 정한다(`the same slow train rhythm runs under all three shots`). 한 컷이면 `Single continuous shot, no cuts.`
- **그보다 긴 이야기** — 컷마다 따로 만들어 붙인다. 장소 · 색 · 빛 · 필름 결을 적은 문단 하나를 **한 글자도 바꾸지 않고** 컷마다 앞에 붙이고, 같은 음악을 단계만 바꿔 적고(`enters quietly` → `builds` → `resolves`), 컷마다 사건은 하나. 인물은 컷마다 같은 시트를 넣는다.

- **옛 필름 · 테이프 룩** — `vintage` · `nostalgic` 은 색만 바뀐다. **무엇으로 찍었는지 + 그 기계의 흠**을 적는다: Super 8(둥근 화면 모서리 · 굵은 결 · 먼지) · VHS(4:3 양옆 검은 띠 · 색 번짐 · 가로줄 · 화면 아래 띠) · 16mm(초록 기운 · 긁힌 자국 · 손떨림) · Hi8(차이가 가장 약하다).
  화질이 낮다는 말을 따로 적고(`soft, visibly low-resolution`), 밝은 곳은 번지게 한다(`a soft haze around the window` — 날카로운 렌즈 플레어는 요즘 영상으로 보인다). 한 편에는 한 가지만 쓴다.
  `Late-1980s VHS camcorder footage, soft and visibly low-resolution, 4:3 with black side bars. A boy pushes a kite cart along a windy pier. Bleeding reds, horizontal lines, a noisy band at the bottom edge, bright sky blooming into haze.`
  더 볼 때 `official:flux-3-archival-formats` · 한 컷 짜기 `official:flux-3-cinematic-inserts` · 소리 `official:flux-3-audio-dialogue`.

**레퍼런스(3.1)** — `image 1` · `video 1` · `audio 1` 로 부른다(**@ 를 붙이지 않는다**). 종류별로 1부터 센다. 대상이 하나면 바로 쓰고, 섞어 넣으면 맨 앞에서 역할부터 정한 뒤 영상에서 **가져오지 않을 것**을 적는다:
`Image 1 is the dancer. Image 2 is the empty station hall. Video 1 is the footwork and timing only, not its person or stage. The dancer from image 1 crosses the hall of image 2 with the exact steps of video 1.`
- 그림 한 장에 사람 하나, 여럿이면 화면 자리(`woman on the left from image 1`). 제품은 3~4각도, 인물은 **한 그림 안에** 여러 각도가 든 시트(따로 만든 두 장은 세부가 어긋난다).
- 꼭 남아야 할 특징은 글로 한 번 더(`the same round glasses, the same green apron`). 시트와 다른 빛에 세울 때는 새 빛을 글로 적는다.
- **동작 옮기기** — 넣는 영상은 하나에 20초까지(앱이 막는다). 쓸 박자만 잘라 길이를 맞춘다. **룩만 바꾸기** — 원본의 자리 · 동선 · 카메라를 그대로 다시 적고 매체만 바꾼다. **같은 인물로 새 장면** — 원본 장면을 되풀이하지 않고 새 장소 · 동작만 쓴다. 원본을 얼마나 다시 적느냐가 둘을 가른다.

**대사 · 소리** — 넷으로 나눠 적는다(말 · 현장 소리 · 효과음 · 음악), 다 채울 필요는 없다. 분위기 말(`moody ambience`) 대신 소리 나는 것(`a loose ceiling fan clicking on every turn`).
- 대사는 따옴표 + 화면에서 말하는 사람. 화면 밖 목소리면 `voiceover` 라고 적는다 — 안 적으면 글자로 그려질 수 있다(`No on-screen text or subtitles.` 를 붙인다).
- 한 사람 한 번에 영어 12단어 안쪽 · 초당 2단어쯤, 끝에 말 없는 여유 1~2초(끝말이 잘리면 대사를 줄이거나 길이를 늘린다). 되풀이되면 `says exactly once, no other words`.
- **언어** — 이름으로 적고 잠근다: `says in Korean: "…" Every word in Korean, no English words.` 둘이 말하면 보이는 특징으로 갈라(`the woman in the red coat`) 차례 · 언어 · 대사를 하나씩, 겹치지 않게.
- **목소리 지시** — `professional, warm` 은 광고 말투가 된다. 나이대 · 억양 / 음의 높이 / 녹음 자리(`close and dry`, `phone microphone`) / 누구에게 말하듯 / 막을 것(`no announcer delivery`) 가운데 달라져야 할 것만. 같은 인물이 다시 나오면 이 문장을 그대로 다시 쓴다.
- 말이 중심이면 배경에 다른 말소리(군중 대화 · 라디오)를 넣지 않는다 — 대사가 뭉개진다. 날씨 · 기계 · 발소리는 괜찮다.
- 조용함을 요구하지 말고 소리 나는 것을 적는다 — `quiet room tone` 은 잡음이 될 수 있다, `rain against the window` 로.
- 녹음을 그대로 틀기는 `Use audio 1 as the voiceover`(립싱크는 `lip-sync to audio 1`), 목소리만 따오기는 `in the same voice as audio 1` + 새 대사. 녹음 앞의 빈 소리는 잘라 넣는다. 음악 파일은 `Audio 1 is the music under the whole clip.`

**편집 · 블록아웃(3.1)** — 장면을 다시 설명하지 말고 **바꿀 것만** 쓴다. 지킬 것은 한 줄(`Keep video 1's camera, framing, lighting, and timing unchanged.`). 길이 · 비율은 앱이 원본에 맞춘다(원본 4.5~20초, 결과는 정수 초 — 5.04초는 5, 7.4초는 8). jobs.json 에 `duration` 을 적지 않는다(적으면 거절).
- **빼기** `Remove the traffic cone.` · **더하기** 자리 · 크기 · 생김새 · 하는 일까지 `Add a grey heron standing on one leg on the near rock, lower-left of the frame.`(짧게 `Add a heron.` 이면 자리와 크기를 모델이 정한다)
- **사람 바꾸기** `Replace the whole person, not just the face, with the woman from image 1.` · **장소 바꾸기** 새 장소 + 몸이 닿는 면까지(`… the ladder rungs become rope knots exactly where her hands close`)
- **화풍** 이름만 쓰지 말고 재질로(천의 올 · 이음매 · 금속 반사). 옛 필름처럼 매체를 바꾸면 소리도 같이 정한다.
- **글자 바꾸기** `In video 1, change "OPEN" to "CLOSED"; same paint, same position, same sway.`
- **옷 · 소품 갈아입히기** `Start from video 1 and dress the man in the coat from image 1; his walk and the camera stay as filmed.`
- **계절 · 날씨** 바뀐 뒤의 표면까지 적는다(`the pond is now ice, snow on the railings`) + 그대로 둘 카메라.
- **카메라 다시 잡기** 원본에서 가져올 장소만 짚고 새 카메라 하나(`Keep only the market hall and its light from video 1; one slow pull-back from the stall to the doorway.`)
- **대사 바꾸기** 새 대사는 원래 말 길이만큼만. 소리를 말하지 않으면 원본 소리가 남는다. 3.1 은 늘 소리를 만드니, 소리 없는 원본이면 넣을 소리를 적는다(무음이 필요하면 받은 뒤 지운다).
- **블록아웃** 상자마다 무엇이 되는지 + 그대로 둘 것(`Every route, pace and camera move stays as in video 1.`) + 소리.
- 두 번 고칠 일은 한 번씩 — 첫 결과를 다시 넣고 다음 것을 시킨다.

**빗나갈 때** — 원본 영상의 사람 · 무대가 따라온다 → `Video 1 is the motion only, not its person, clothing, or stage.` / 얼굴이 섞인다 → 그림마다 한 사람 · 화면 자리 / 원본보다 좁게 잘린다 → 비율을 맞추고 `same framing, same crop, static camera.` / 대사가 글자로 나온다 → 말하는 사람이나 `voiceover` 를 적기 / 광고 말투 → 형용사를 빼고 사람 · 녹음 · 상황 / 실패로 끝난다 → 길이를 줄이거나 넣은 영상 · 소리 수를 줄인다 / 노래하듯 읽는다 → 문장 부호를 줄이고 `relaxed conversational rhythm` / 소리가 어수선하다 → 한두 겹만.

## 18. Muse Video 2 일 때 — 앱 목록에 있으면 앱으로, 없으면 프롬프트만

**17절 앞머리의 '공통'을 그대로 따른다**(앱 목록에 있는지 먼저 · 표기 · 건네는 것). 모드마다 쓰는 법은 **이 절에 다 있다** — 공식 `official:muse-video` 는 예시를 더 볼 때.

| (12/25 공식) | Muse Video 2 |
|---|---|
| 하는 일 | 글→영상 · 그림 레퍼런스(첫 · 중간 · 끝 장면 지정 포함) · 편집 · 동작 따라 하기 · 블록아웃 → 완성 · 이어 만들기 |
| 길이 | 4~30초 정수(기본 10초) — **10초 안팎이 가장 좋다** |
| 해상도 · 비율 | **720p 뿐** · 24fps · 16:9 · 9:16 · 4:3 · 3:4 · 1:1 · 21:9 |
| 레퍼런스 | 그림 20 · 영상 5 · 소리 5. 넣는 영상은 24fps · 결과와 같은 크기 · 한 편 4초 이상 · 합계 30초까지 |
| 막히는 것 | 유명인 · 정치인 · 큰 스튜디오 캐릭터(그림으로 넣어도) — 고쳐 우회하지 말고 사용자에게 알린다 |
| 값(12/25) | 초당 $0.08 — 넣은 영상(편집 · 이어 만들기)도 초당 $0.08 더. 그림 · 소리는 무료 |

**앱에서 되는 것(26.12.2501 — `muse-video-2.0`)**
- 모드 — 글→영상 · 레퍼런스 · 편집 · 이어 만들기.
- 길이 4~30초 정수(자동 없음). **시작값이 5초**라 10초로 만들려면 꼭 적는다. 글→영상 · 레퍼런스는 비율을 여섯 가운데 하나로 정한다(adaptive 는 거절). `generate_audio` 는 true(false 는 거절).
- 편집 · 이어 만들기는 영상 하나에 그림 20 · 소리 5 를 같이 넣을 수 있다. 이어 만들기의 비율은 앞 영상을 따르고, `duration` 은 새로 붙는 길이다.
- 넣는 영상은 하나 4초 이상 · 합계 30초, 소리도 합계 30초(앱 한도). 소리만 넣어도 된다. 영상은 주소가 아니라 파일로.
- 실패했을 때 과금되는지는 메타 문서에 없다. 취소는 없다.

**틀** — 칸 없이 이어지는 문장. **한 클립에 한 가지 일**: 누가 · 어디서 · 무엇을 하고 · 카메라가 무엇을 하는지. 할 일이 많으면 늘리지 말고 10초쯤으로 나눈다.
사용자가 이미 쓴 프롬프트는 크게 고쳐 쓰지 않는다 — 공식이 고쳐 쓸수록 나빠진다고 한다. 화면에 보이고 들리는 것만 쓴다(메모 · 편집 지시도 화면에 그려진다). 있어야 할 것을 쓴다 — 없앨 것을 부르면 오히려 나온다.

```
Nora from @Image1 stands behind the counter of the bakery in @Image2, the setting for the whole clip.
She slides a tray of bread onto the bench, taps one crust and leans in to listen. The camera pushes in
slowly from waist height to a close-up. She looks up and says, "Five more minutes." Tray scraping on steel,
crust crackling, a tram passing outside. No music. One continuous shot, no cuts.
```

- **표기** — `@Image1` · `@Video1` · `@Audio1`(대소문자 구분, 넣은 순서대로 종류별로 1부터 — 안 넣은 번호를 쓰면 거절된다). 처음 나올 때 `이름 from @ImageN`, 그 뒤는 이름으로. 번호를 주어로 쓰지 않는다(`@Image1 pours tea` ✗).

**모드마다**(앱 mode 이름 — 앱이 연 것만)

- **글→영상**(`text_to_video`) — 위 틀. 20초를 넘기면 컷이 튈 수 있다 → `One continuous shot, no cuts.` 카메라는 동작에 맞게(전력 질주에 고정 카메라는 잘 안 된다). 크게 · 빨리 움직일수록 세부가 뭉갠다.
  싸움 · 추격은 짧은 컷으로 나누고, 손에 든 소품 이름과 컷이 시작될 때의 상태(찢어진 소매 · 꺼진 등)를 컷마다 다시 적는다 — 안 적으면 소품이 사라지고 상처가 돌아온다.
- **첫 · 중간 · 끝 장면 지정**(레퍼런스 모드 `multimodal_reference` — 전용 모드가 없다) — 그림마다 맡을 순간을 적고 그 사이의 움직임을 쓴다: `The shot opens on @Image1.` → `By the middle she stands as in @Image2.` → `The last frame is @Image3, reached without a cut.`
  컷이 있으면 컷마다 `Shot 2 opens on @Image4.` — 그 컷의 구도 · 움직임 옆에 적는다. 인물 시트를 같이 넣으면 장면 그림도 같은 원본에서 만든다(어긋나면 장면 그림이 이긴다). 시각은 길잡이일 뿐이라 결과에서 그 순간과 끝의 원치 않는 컷을 확인한다.
  앱에서도 레퍼런스 모드다 — `The shot opens on [Image 1].` 처럼 본문에 적고 role 은 쓰지 않는다. 화소까지 같은 첫 장면이 꼭 필요하면 FLUX 3.1 첫 프레임이나 시댄스로.
- **레퍼런스→영상**(`multimodal_reference`) — 아래 '레퍼런스'와 '목소리'.
- **편집**(`edit_video`) — 바꿀 것을 평범하게(`Make the scarf yellow.` · `Replace the bicycle with a scooter.`). `ONLY change …` · `preserve 100%` 를 쌓으면 그대로 돌아올 수 있다 — 그러면 그 말부터 빼고, 그래도 안 되면 바뀐 뒤의 장면을 묘사한다.
  - 효과 · 효과음 넣기, 카메라 바꾸기도 된다 — `Add light rain and its sound on the roof.` · `Make the camera circle slowly to her left instead of holding still.`
  - 그림을 같이 넣으면 이어 만들기로 읽힐 수 있다 → `Restyle @Video1, do not continue it.`
  - **길이 · 비율은 앱이 원본에 맞춘다**(4~30초 정수) — jobs.json 에 `duration` 을 적지 않는다(적으면 앱이 거절). 앱 없이 쓸 때는 따라가지 않으니 설정을 원본과 같게 맞춘다. **소리도 새로 만든다** — 원본 소리를 지키려면 맨 끝 줄에 `Keep @Video1's original audio unchanged.`(소리 나는 것을 바꾸는 편집에는 쓰지 않는다).
  - **사람 바꾸기** — 먼저 한 번에 해 본다. 붙여 넣은 듯하면(더 선명하고 빛이 다르면) 원본 한 장면을 이미지 모델로 고쳐 만들어 영상과 같이 넣는다. 원래 사진도 함께면 역할을 가른다: `@Image1 shows who she is; @Image2 shows how she looks in this footage.`
  - 박힌 자막은 흐리게 하지 말고 글로 지운다(`Remove the subtitles.`). 짧은 컷을 늘려 넣을 때는 다음 컷이 한 프레임도 안 들어가게 자른다.
- **이어 만들기**(`extend_video`) — 앞 클립은 `the previous video` 라고 부르고(`@Video1` 아님 — 앱에서는 `[Video 1]` 로 적어도 앱이 그렇게 바꾼다) 다음에 일어날 일만 쓴다: `Continue seamlessly from the previous video. Nora from @Image1 carries the tray to the window and sets it down.` 장면이 바뀌면 `Hard cut to …` 로 시작한다.
  - 인물 시트는 화면에 있는 사람 것까지 **이을 때마다 다시** 넣고 비율은 바꾸지 않는다. 앞 클립의 마지막 프레임을 그림으로 또 넣지 않는다.
  - 한참 뒤 장면에 인물이 다시 나오면 그 인물이 또렷한 앞 클립의 한 프레임을 시트와 같이 넣는다. 앞 클립이 30초를 넘으면 **뒤쪽**을 남겨 자른다.
  - 뒤에 필요한 것은 첫 클립에 미리 둔다(2장면에서 먹으면 1장면 상 위에 음식). 말하는 사람은 앞 클립에서 혼자 말하는 구간을 뽑아 `@Audio1` 로 다시 묶는다. 화자가 바뀌는데 앞 목소리가 묻어나면 앞 클립의 소리를 빼고 넣는다(이어질 소리가 없을 때만).
  - 결과는 **새 부분만** 온다 — 앞 클립과 붙이는 건 따로다. 이을수록 소리가 무뎌지고 색이 변하니 짧게 여러 번보다 길게 몇 번. 음악은 매끄럽게 안 이어질 수 있으니 끝에 한 곡으로 덮는다.
- **동작 따라 하기**(레퍼런스 모드) — `The person from @Image1 performs the dance from @Video1.` 처럼 짧게. 말을 다듬는 것보다 **여러 번 뽑아 고르는 것**이 낫다(4번쯤까지 — 값은 번마다). 넣는 영상은 온몸이 화면 안에, 비율이 다르면 자르지 말고 여백을 댄다.
- **블록아웃 → 완성**(레퍼런스 모드) — 무엇을 따라야 하는지로 고른다: 카메라만 → 사람 없는 세트 / 자리 · 동선 · 시간 → 단순 도형, 대상마다 다른 색 / 몸동작 → 관절 있는 마네킹(빠른 동작은 짧은 컷으로).
  - 한 편 **10초 안쪽**, 컷마다 3초 이상. 길면 컷 자리에서 나눠 같은 레퍼런스로 만들어 붙인다. 길이 설정은 그 영상 길이(정수)로.
  - 도형이 누구인지 정한다(`the blue cylinder is Nora from @Image1, the tall slabs are bookshelves`). 앞을 표시하거나 방향을 적는다(`rolls away from the lens`). 카메라 · 시간은 영상이 맡으니 글은 생김새 · 표정 · 대사 · 소리에 쓴다. 글과 영상이 어긋나면 글을 따라간다.
  - 배치 그림은 `a layout` 이라 부르고 실사로 해 달라고 적는다 — `render` · `mannequin` · `placeholder` 라고 쓰면 마네킹 같은 사람이 나온다. 회색 배경 시트와 나란히 넣지 않는다. 가장 정확한 것은 배치 그림을 이미지 모델로 먼저 실사로 바꿔 넣는 것.

**레퍼런스** — 그림이 글을 이긴다. 서로 어긋나면 글이 아니라 **그림부터** 고친다.
- **시트** — 한 장 사진보다 여러 각도. 인물은 앞 · 옆 · 뒤(+ 얼굴 가까이), 표정 연기가 중요하면 표정 모음. 제품은 앞 · 옆 · 뒤 · 위 + 글자 · 무늬 가까이. 동물 · 캐릭터는 같은 그림체로.
- **개수** — 세부가 중요하면 서로 다른 대상 10개 안쪽, 꼭 남을 소품은 이름을 적는다. 사람이 12명을 넘으면 얼굴 · 소품이 바뀌고 15명을 넘으면 빠지거나 겹친다. 단체 컷은 쪼개지 말고 **자리와 할 일을 적은 장면 그림**을 먼저 만들어 고친 뒤 넣는다.
- **장소** — `The whole scene takes place in @Image2.` 안 적으면 포스터나 화면으로 나온다. **영상** — 컷 하나에 하나, 역할과 함께(`Shot 2 recreates the framing and camera move of @Video2.`). 원본의 사람이 우리 인물 자리에 나오지 않았는지 본다.
- **그림체** — 시트의 그림체가 따라온다. 그림체가 섞인 인물들은 각자 것을 지키는 쪽이 안전하다. 사람이 아닌 캐릭터는 키를 숫자로(`a living creature about 110 cm tall`) — `plush` · `toy` · `small` 이라고 쓰면 인형이 된다.
- 어둡고 대비가 강한 장면은 모델이 밝히는 버릇이 있다 — 그 룩의 그림을 먼저 만들어 넣는다.

**소리 · 목소리 · 글자**
- 말이 없어야 하면 `No speech.`(안 적으면 말할 수 있다), 음악이 없어야 하면 `No music.`(가끔 무시된다). 원할 때만 적고 금지 목록을 쌓지 않는다. 대사는 말하는 사람 옆에 따옴표로 **한 번만**.
- **목소리 맞추기** — 사람 · 목소리 · 대사를 한 문장에: `Nora speaks with the voice of @Audio1 and says, "…"`(대사를 안 적으면 샘플의 말을 되풀이한다). 목소리 설명(굵은 · 맑은)은 쓰지 않는다 — 레퍼런스 대신 그 말을 따른다. 샘플은 10~12초. 비슷한 두 목소리는 섞인다 → 한 사람씩 나눠 만든다.
- **녹음 그대로** — 맨 끝 줄에 공식 문장 하나: `Copy the audio from @Audio1 exactly without any changes.` 이어 만들기에서는 안 된다. 노래 · 여럿의 대사는 그 앞에 시각과 가사를 적으면 입이 더 맞는다(`0.0–2.4 s: Nora sings "…"`).
- 화면 밖 목소리는 화면 속 사람의 입에 붙을 수 있다 — 넣는 영상에서 그 구간 소리를 빼고 `her mouth stays closed` 를 적은 뒤, 나중에 원래 소리를 얹는다.
- **글자** — 보일 글자를 한 자도 빼지 않고 따옴표로, 어느 면에 · 어떤 순서로 있는지와 함께. `a menu` 라고만 하면 지어낸 글자가 나온다. 처음부터 적혀 있고 카메라가 움직여도 그대로라고 적는다. 글자가 있는 그림을 넣어도 본문에 다시 적는다. 비워 둘 면은 비었다고 적는다.

**길이로 나누기** — 12초까지 한 번에. 13~20초는 대사가 없으면 한 번에, 있으면 나누는 쪽이 낫다. 20초를 넘으면 10~20초로 나눠 잇는다. 컷마다 레퍼런스가 하나씩인 빠른 편집은 1.5초 컷으로 16컷쯤까지.
뒤쪽이 무너졌으면 통째로 다시 만들지 않는다 — 말 사이 쉬는 곳에서 자르고, 남은 부분을 이어 만들기로 다시 뽑아 원래 것보다 나을 때만 바꾼다.
넣는 영상의 크기 · 24fps · 회전은 앱이 맞춘다(비율 차이 5% 안쪽은 가장자리를 자른다). 비율이 여섯 가운데 하나와 더 다르면 앱이 거절한다 — 자를지 여백을 댈지 묻고 고친 파일을 넣는다. 동작 따라 하기는 조금만 달라도 먼저 여백을 대서 비율을 맞춘다. 앱 없이 쓸 때는 회전 적용 · 24fps · 결과와 같은 크기까지 손본다.

**빗나갈 때** — 얼굴 · 옷이 안 닮는다 → 어긋난 그림부터 고친다 / 모두 한 줄로 선다 → 장면 그림에서 자리를 정한다 / 엉뚱한 사람이 말한다 → 사람 · 목소리 · 대사를 한 문장에 / 블록아웃의 빠른 컷이 빠진다 → 컷마다 3초 이상으로 / 도형이 뒤로 간다 → 앞 표시 / 이음새에서 색 · 소리가 튄다 → 색 표준을 맞추고 짧게 겹친다 / 유명인이 아닌데 막힌다 → 같은 요청이 다음엔 되기도 한다(값이 또 나갈 수 있으니 묻고 한 번만).

## 19. Gemini Omni 1.2 일 때 — 짧은 문장으로, 한 컷이면 한 컷이라고

모델 ID 가 `gemini-omni-` 로 시작하면 **이 절이 3절 형식보다 먼저**다(`kling-3.0-omni` 는 이름만 비슷한 클링 — 15절). 공식 가이드 `official:gemini-omni-flash-api` 의 프롬프트 부분을 우리 앱에 맞춰 옮겼다(12/25).

- 사내에서 그대로 가져오는 것 — 영어 본문(대사 · 화면 글자만 원어), 카메라 · 빛 · 색 · 연기를 감독으로서 정해 쓰기(4~7 · 11절), 레퍼런스는 넣을 때마다 따지기(2절), `prompt-logic.md` 논리 점검.
- 쓰지 않는 것 — 3절 블록 이름 · 【】 틀 · 대사 `{ }` · 효과음 `< >`. `<FIRST_FRAME>` · `<IMAGE_REF_0>` 같은 꼬리표도 직접 쓰지 않는다(앱이 붙인다 — 구글은 이 꼬리표를 없애는 중이다).

| 앱에서 | Gemini Omni 1.2 Flash |
|---|---|
| 길이 · 화질 · 비율 | 3~15초 정수 · 360p · 720p · 1080p · 4K(1080p 부터는 키운 것) · 16:9 · 9:16 뿐 |
| 레퍼런스 | 그림 1~10장(앱 한도 — **구글 문서 한도는 6장**이니 넘기지 않는다: 인물 둘, 한 사람에 3장) · 영상 3개(결과가 10초를 넘으면 1개, **한 편 3초까지** — 필요한 3초만 잘라 넣는다) · 오디오 · 에셋 ID 없음 |
| 말 | 영어만 공식으로 지원한다. 한국어 대사는 되기도 하지만 흔들릴 수 있으니 들어 보고 확인한다. 목소리를 맞추거나 바꾸는 기능은 없다 |
| 파일 · 소리 칸 | 그림 PNG · JPG · WebP, 하나 20MB(BMP · GIF · TIFF 는 앱이 막는다) · 영상 50MB. `generate_audio` 칸이 없다 — 소리는 늘 들어가고, 무음이 필요하면 받은 뒤 지운다 |
| 막히는 것 | 알아볼 수 있는 유명인 사진. 어린이 · 원본 영상 올리기 제한은 유럽 · 영국 · 스위스 쪽 규칙 |

**틀** — 칸 없이 문장으로: 컷 수와 카메라 → 누가 · 어디서 · 무엇을 → 빛 → 소리. 틀린 문법은 없지만 넷은 꼭 정한다.
1. **컷** — 그냥 두면 **여러 컷으로 나눠 이야기를 만든다.** 한 컷이면 `In a single continuous shot, no scene cuts.` 를 넣는다.
2. **소리** — 안 적으면 알아서 붙인다. 음악 · 현장 소리를 이름으로 적고, 없어야 하면 짧게 `No dialogue.` · `No music.` · `No extra sound effects.`(이 모델은 짧은 부정이 통한다 — 1절 5의 예외).
3. **시간** — 정해야 하면 자연스러운 말로(`At 4 seconds the lift doors open.` · `A new angle every 2 seconds.`) 또는 `[0-5s] … [5-10s] …`.
4. **글자** — 화면에 보일 글자는 배경 간판까지 따옴표로 정한다(`the shop sign reads "OPEN"`). 한 단어씩 띄우려면 단어마다 떠 있는 시간도.

```
In a single continuous shot, no scene cuts: a handheld camera at waist height follows a night baker down
a narrow tiled kitchen as she carries a tray of bread to the bench. One tungsten lamp hangs over the steel,
blue street light comes through the window behind her. She sets the tray down, taps one crust with a knuckle
and tilts her head to listen; the corner of her mouth lifts. After 6 seconds a tram passes outside and its
light sweeps across the wall. Sound: tray scraping on steel, crust crackling, the tram's bell far off,
a low oven fan. No dialogue. No music.
```

더 살리고 싶을 때는 원칙을 한 줄 보탠다 — `Pay close attention to small gestures and how long each one lasts.` · `Treat her clothes as a costume designer would: worn, chosen, telling.` · `Fill the background with small, natural activity.`

**작업마다**(앱 `omniTask`)

- **글→영상**(`text_to_video`) — 위 틀. 인물 · 장소 · 빛을 글로 다 적는다.
- **첫 프레임**(`image_to_video`, 그림 1장) — refs 의 role 로 묶고 본문에 번호를 쓰지 않는다. 장면을 다시 묘사하지 않고 그다음 동작 · 카메라 · 소리만: `She steps off the kerb and the camera drifts back with her; the umbrella opens at 2 seconds. Rain on fabric, one car passing. No dialogue.`
- **첫·끝 프레임**(`image_to_video`, 그림 2장) — 10초까지. 처음에서 끝까지 **무엇이 어떻게 바뀌는지**와 카메라 길. 같은 그림을 처음 · 끝에 넣으면 이어지는 반복 영상이 된다(`… and returns to exactly where it began, a seamless loop`). role 은 둘 다 적는다 — 끝 그림만 넣으면 앱이 그것을 첫 장면으로 쓴다(보내기 점검이 멈춘다).
- **레퍼런스→영상**(`reference_to_video`, 그림 1장 이상) — 그림마다 **무엇을 가져오는지** 문장 안에서 부른다: `The woman from [Image 1] opens the leather bag from [Image 2] in the hallway from [Image 3].` 앱이 번호를 이 모델 표기로 바꾸고 "첫 장면이 아니라 참고"라는 말도 붙인다.
  - 영상은 역할을 꼭 말한다 — 안 부르면 무시된다: `She walks with the pace and camera path of [Video 1].` 영상의 **소리는 쓰이지 않는다.** 여러 영상을 엮는 일은 약하니 하나가 안전하다.
  - 엘리먼트 `@{이름}` 은 이 작업에서만 된다. 한 사람에 각도가 다른 그림 2~3장이면 얼굴이 잘 유지된다.
  - 밑그림을 실사로 — 그림에서 맡는 것만 정한다: `Take only the leap and its arc from [Image 1]; the film itself is live action and the pencil drawing never appears.`
- **편집**(`edit`, 원본 영상 1개 · 15초까지) — **짧을수록 낫다.** 자세히 쓰면 시키지 않은 곳이 변한다. 바꿀 것 하나 + `Keep everything else the same.`
  - `Add a small dog that trots in and lies down by her feet. Keep everything else the same.` · `Make the umbrella invisible. Keep everything else the same.`(지우기는 빈자리를 설명하지 말고 이렇게) · `Change the sign to read "OPEN". …` · `Make this video a pencil-drawn animation.`
  - 원본은 `the source video` 또는 `this video` 로 부른다(`[Video 1]` 은 앱이 지운다). 그림은 같이 못 넣는다(**우리 앱 제한** — 구글 문서에는 된다고 적혀 있다) — 정해진 얼굴 · 물건을 넣어야 하면 레퍼런스→영상으로 새로 만들거나 그림이 되는 모델로.
  - 길이 · 비율은 원본 그대로다. 소리는 원본을 바탕으로 두지만 조금 바뀔 수 있다. 목소리 바꾸기는 안 된다. 소리를 통째로 새로 하려면 소리를 뺀 원본을 넣는다.
  - 고칠 것이 여럿이면 하나씩 — 결과를 다시 넣어 다음 것을.
- **이어 만들기**(`extend`, 원본 영상 1개) — 끝에만 붙는다. 한 번에 3~10초, 원본과 합쳐 30초까지. 그림도 같이 못 넣는다(앱 제한 — 새 인물은 생김새를 글로).
  - 첫머리에 이어지는 컷인지 새 컷인지: `The scene continues: she carries the tray to the window …` / `Cut to a new angle of the same woman …`
  - 모델은 **마지막 10초만** 본다 — 그 전에만 나온 사람 · 물건은 생김새를 다시 적는다. 시각은 **붙는 부분의 시작이 0초**다.
  - 소리가 어떻게 이어지는지 적는다(`The oven fan carries on underneath; the piano line opens up and gets louder.`). 원본에 말하는 사람이 있으면 새 대사를 더해 이을 수 없다 — 말없이 잇거나 새로 만든다.
  - 이음새를 맞추느라 원본의 끝 몇 프레임이 조금 바뀐다. 앞에 붙이기 · 가운데 늘리기는 없다.

**빗나갈 때** — 시키지 않은 컷이 생긴다 → `In a single continuous shot, no scene cuts.` 를 맨 앞으로 / 편집이 딴 곳까지 바꾼다 → 문장을 반으로 줄이고 `Keep everything else the same.` / 참조 영상이 안 먹는다 → 본문에서 역할과 함께 부른다 / 원치 않는 음악 · 말 → `No music.` · `No dialogue.` / 그림이 첫 장면으로 나온다 → 그림을 부를 때 가져올 것(얼굴 · 옷 · 물건)을 적는다 / 이은 뒤 인물이 달라진다 → 마지막 10초에 없던 생김새를 다시 적는다.
