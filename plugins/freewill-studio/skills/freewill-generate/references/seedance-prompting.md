# 시댄스 프롬프트 쓰는 법 — 감독처럼, 보이는 것만, 모순 없이

시댄스(2.0 · 2.5 · 2.6) 영상 프롬프트의 **사내 기본 형식** — 사용자가 따로 말하지 않았을 때 쓴다. 공식 템플릿만 따라 쓴 프롬프트는 카메라·렌즈·빛이 비어 화면이
덤덤했고, 레퍼런스 그림을 카메라 구도로 착각했다(사용자 지적 10/14 — "멀티모달 이해가 딸린다, 외주 프롬프트와 품질 차이가 너무 크다").
그래서 시댄스는 이 형식으로 **자세하고 정성스럽게** 쓴다. 5초 한 컷도 블록을 채우면 보통 2,500~6,000자다 — 짧게 줄이지 않는다.
Omni(구글)는 해당 없다 — 그 공식 가이드대로. **FLUX Video(17절) · Muse Video(18절)는 앱에 없어 프롬프트만** 써 준다. **해피완(HappyWan · 알리바바)은 13절**이 먼저다 — 틀은 공식 4단, 영어 본문 · 감독의 연출 · 레퍼런스 따지기는 이 문서 그대로. **MiniMax(H3 · H3 Highspeed)는 14절** — 틀은 공식 스킬 구조(세 칸 · 레퍼런스 여섯 칸), 연출은 이 문서 그대로. **시댄스 2.6 은 16절** — 틀은 2.5 그대로, 다른 점(480p 없음 · 초안 해상도)만.

## 0. 무엇이 먼저인가

1. 사용자 지시 — 개인 스킬("CINEDANCE 로"), 붙여 준 프롬프트, 다른 형식("공식 템플릿으로", "짧게")을 말하면 **그대로 따르고**, 이 문서는
   그 스킬이 다루지 않는 빈 곳에만 쓴다. 그렇게 보낼 때는 jobs.json 에 `"user_format": true`(지침 0절 "개인 스킬·다른 지침")
2. 앱에 맞춘 규칙(지침 4단계) — 영어 본문, 레퍼런스 표기 `[Image N]`·`[Video N]`·`[Audio N]`, 엘리먼트 `@{이름}`, 첫·끝 프레임은
   refs 의 role, 비율·길이·해상도·개수·오디오는 설정으로(본문에 쓰지 않음), **소수 초 금지**
3. **이 문서** — 형식·밀도·연출, **`references/seedance-quality.md`** — 그 블록 안에 실패를 막으려고 쓸 것(연기·대사·카메라·빛·여러 컷·증상표),
   그리고 `references/prompt-logic.md` 논리 점검
4. 공식 `official:sd25-pe/<mode>`(2.0 은 `official:sd2-pe`) — 그 모드가 무엇을 받고 무엇을 잠그는지, 표기(대사 `{ }`·효과음 `< >`·
   음악 `( )`), 편집·연장 문장. **단, 공식의 "사용자가 말하지 않은 스타일·카메라·소리는 지어내지 말라"는 따르지 않는다** — 카메라·렌즈·
   빛·색·연기는 감독으로서 정해 쓴다. 사용자가 정한 인물·사건·대사·결말·개수는 바꾸지 않는다.

## 1. 다섯 가지 원칙

1. **보이는 것을 쓴다.** "긴장감", "시네마틱", "에픽" 같은 말은 그림이 되지 않는다. 화면에서 보이고 잴 수 있는 것으로 바꾼다.
   - tense → `He stops mid-step. His right hand closes slowly into a fist. The only light rakes in from screen-left and leaves half his face dark.`
   - epic car shot → `Low tracking shot level with the front wheel as the car takes a wet curve at 60 km/h, spray fanning off the tyres, the camera buffeting.`
2. **그림은 생김새, 글은 사건과 구도.** 레퍼런스 그림은 누가·무엇이·어떤 재질·어떤 빛인지를 맡는다. 카메라가 어디서 어느 렌즈로 무엇을
   보는지, 무엇이 일어나는지는 글이 정한다. 그림의 구도를 그대로 써야 하면 레퍼런스가 아니라 **첫 프레임 모드**다.
3. **시간 안에 들어가게.** 5초에는 사건 하나. 사건을 더 넣으면 전부 반쯤 되다 만다(5절).
4. **모순 없이.** 그 카메라 자리·렌즈·순간에 실제로 보이는 것만 쓴다 — 클로즈업에 발, 뒷모습에 표정, 탑다운에 벽면을 쓰지 않는다.
   보내기 전 `references/prompt-logic.md` 대로 점검한다.
5. **원하는 상태를 긍정형으로만.** 막고 싶은 실패 대신 그 자리에 있어야 할 상태를 쓴다 — `does not fall backward` → `stays upright, feet planted`,
   `no flat front light` → `faces stay in deep side shadow`, `no handheld float, no zoom, no cut` → `smooth and motorised on one steady path,
   one field of view, one continuous shot`. 쓴 말이 그림을 부르고 금지문도 그 말을 부른다(사용자 로컬 스킬 기준, 10/26 — `seedance-quality.md` 1절 6).
   정해진 문구 셋만 그대로 둔다 — 대사 없음 줄(공식), 무음 문장(`seedance-quality.md` 3절), 연기의 프레임 테스트(같은 문서 2절).

## 2. 레퍼런스 — 역할을 범위로 묶는다 (레퍼런스→영상)

**인물·장소·소품은 어셋 라이브러리 엘리먼트 `@{이름}` 으로 부르는 게 기본이다**(send-seedance 0단계 — 등록·연결 방법).
한 번 등록하면 컷·작업이 바뀌어도 같은 이름으로 다시 부르고, 번호가 섞이지 않으며, 앱이 그 엘리먼트의 그림(시트·여러 방향)을 알아서 붙인다.
그림 파일 `[Image N]` 은 그 컷에만 한 번 쓰는 그림(구도 참고·블로킹 맵), 빠른 시험, 엘리먼트가 안 되는 모드일 때만 — 줄 쓰는 법은 같다.

**레퍼런스 개수 한도는 이 PC 앱 설명서(`--manual`)의 모드 표가 정답이다.** 시댄스 2.5 레퍼런스→영상은 **이미지 30 · 영상 10 · 오디오 10**
(26.10.2002 설명서). "9장까지"는 시댄스 2.0 기준이다 — 공식 · Higgsfield 문서나 기억으로 한도를 말하지 않는다(사용자 10/20 "이렇게 얘기를 왜 하지? 아니잖아").
엘리먼트 `@{이름}` 은 그 엘리먼트에 등록된 그림 수만큼 이미지 한도를 쓴다. 그래서 인물이 많으면 엘리먼트마다 그림 수를 더해 30 안에 드는지 본다
(`collections.list` 의 이미지 수). 다만 한 화면에 사람이 많을 때 막히는 건 한도가 아니라 품질이다 — 번호 · 얼굴이 섞인다. 사람 수를 줄이거나
CUT 을 나눠 그 CUT 에 나오는 사람만 부른다(`seedance-quality.md`).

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
- 인물 외모 글은 짧게 — 나이·역할·체형, 지금 상태, 꼭 살아야 할 특징 한두 개. 긴 외모 글은 그림과 싸운다. 작은 글자·로고·색처럼
  빠지기 쉬운 건 글로도 한 번 적는다.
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
  ③ 다른 길 — 다시 쓰는 인물 · 장소 · 소품은 엘리먼트 @{이름}, 분위기 · 빛 · 재질은 글로.
  따져 보니 필요한데 빠진 것은 넣는다. 생성물(앞 영상의 프레임 · 앞에서 만든 장면 그림)은 다시 넣지 않는다 — 깨끗한 원본 시트 · 플레이트에서.
  jobs.json refs 는 `{"path", "role"?, "why"}` — why 에 ①과 ②의 대처를 한 줄로(없으면 보내기 스크립트가 멈춤). 보내기 전에 작업 페이지 '보낼 것'에 그림과 why 가 뜬다.
- 같은 대상의 여러 그림(소품 · 캐릭터 6면 시트)은 하나로 묶고 개수를 잠근다 — `jointly define one …`, `exactly one … throughout`.
- **공간은 메인 플레이트 한 장이 기본이다**(사용자 10/14 "배경 에셋은 하나만 있어도 되는데") — 여러 방향은 소품 · 캐릭터 이야기다.
  역방향 컷(숏 / 리버스)이 정말 있으면 그 방향 플레이트를 따로 엘리먼트로 두고(`loc_room` · `loc_room_reverse`) 그 컷에서 카메라가 보는 쪽만 부른다
  (`seedance-quality.md` 5절 — 180° 축).
- 그림의 구도를 따르라고 쓰지 않는다 — `matching the camera position of [Image 1]` 같은 문장은 다른 컷까지 그 구도로 끌고 가거나 무시된다.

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
[A speaking character's fixed voice sentence goes verbatim with their line (section 11). <sound effects>, {dialogue}, and music only inside one round-bracket cue — a round bracket anywhere else in the prompt is also read as music, so asides use dashes or commas. Offscreen sources named as offscreen. If nobody speaks: No dialogue or narration; mouths stay closed. No subtitles or on-screen text. With no music either, close with the silent-piece sentence instead.]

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
- 그 시간에 실제로 할 수 있는 움직임인가 — 걷기 약 1.4 m/s, 문을 열고 들어오기 2–3초.
- 컷 사이에 유지할 것(컨티뉴이티): 축과 카메라 쪽 · 인물 수 · 위치 · 화면 방향 · 시선 · 쥔 손 · 빛의 방향과 색온도 · 옷 · 소품 상태 — 컷마다 같은 값을 다시 쓴다.

## 6. 연출

- **블로킹은 수치로** — 화면 x/y %, 거리(m·걸음), `within 1 m of the counter, one hand on its edge`. near·beside·around 대신.
- **몸 방향과 시선을 따로** — `torso open to screen-left, eyes locked on the door`.
- **첫 프레임에 필요한 대상이 다 있다** — 빈 설정 샷, 늦은 등장은 일부러 원할 때만.
- **소품은 상태로** — 상태(열림·켜짐·젖음), 방향(어느 면이 카메라를 보는지), 쥔 손, 움직일 때 어떻게 되는지.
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

## 8. 모드별

- **레퍼런스→영상** — 이 문서 전체. 그림은 2절대로 범위를 묶고 구도는 글로.
- **첫 프레임 / 첫·끝 프레임** — 그림이 첫 장면 그대로다. `[Image N]` 없이 refs 의 role 로 묶는다. 첫 장면을 길게 다시 묘사하지 않는다 —
  OPTICS 에 `Keep the first frame's field of view` 를 쓰고, 무엇이 어떻게 움직이고 카메라가 어디로 가며 어떻게 끝나는지만.
- **글→영상** — ACTIVE REFERENCES 가 없으니 SCENE CONTEXT·LOCATION MAP·인물 줄이 생김새까지 다 맡는다. 그만큼 자세히.
- **편집·연장** — 공식 모드 문장이 먼저. 원본이 카메라·구도·움직임·빛·결의 기준이고, 바꿀 것 하나를 정확히 쓴 뒤 나머지는 그대로라고 잠근다.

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

첫 프레임만 쓰는 경우(같은 방 그림을 첫 프레임으로)는 ACTIVE REFERENCES·LOCATION MAP 을 빼고 OPTICS 를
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
| 부정어 논의 원문(우리는 긍정형만 — 1절 5, 정해진 문구 셋만 예외) | `official:higgsfield/skills/shared/negative-constraints` |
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
`"A [age]-year-old [origin · accent]. [Timbre and register]; [pace and delivery]; [temper — and how it shifts under pressure]."`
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
   금지문을 긍정형으로 바꿨는지(정해진 문구 셋 말고), 둥근 괄호가 AUDIO 의 음악 줄에만 있는지도 본다.
3. 보내기 스크립트 dry-run 이 짚는 "확인할 것"을 하나씩 보고 고치거나, 맞는 경우면 그대로 둔다.
4. 확인 카드는 할지 말지만 묻는다 — 영어 프롬프트는 사용자가 보자고 할 때만 보여 준다.

## 13. 해피완(HappyWan · 알리바바)일 때 — 틀은 공식 4단, 연출은 사내

모델 ID 에 `happywan` 이 들어가면(HappyWan · HappyWan Prime) **이 절이 3절 형식보다 먼저**다. 공식 가이드 `official:happywan-pe-en` 을
끝까지(part 이어서) 읽고 그 방식대로 쓴다 — 이 절은 그것을 사내 규칙 · 앱과 잇는 법만 적는다(사용자 12/8 "프롬프트 방식도 다르고 로직도 시댄스랑 다르다").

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
  대사 `{ }` · 효과음 `< >` · 음악 `( )` 표기(해피완은 `She looks up and says, "We're open."` 처럼 말하는 사람 옆에 따옴표, 소리는 문장으로),
  "소수 초 금지"(해피완은 컷 · 접촉 · 싱크 신호에 0.1초 단위를 써도 된다 — 전체 길이는 설정의 정수 초), 5초에 2,500~6,000자 밀도
  (복잡한 곳만 샷마다 자세히 — 공식 "Keep simple requests concise". 글자 한도 25,000자).

**레퍼런스** — 앱 표기 `[Image N]` · `[Video N]` · `[Audio N]` 그대로 쓴다(앱이 알리바바 표기로 바꿔 보낸다 — 공식의 `@Image1` 은 쓰지 않는다).
번호는 refs 순서대로 종류별로 센다. 한 줄에 ID · 대상 · 속성 · 범위(샷 · 시간). 같은 인물의 앞 · 옆 · 뒤 시트는 같은 사람으로 묶는다(옆모습은 그 인물의
왼 · 오른). 오디오는 셋 중 하나로 분명히 — 목소리 참고(새 대사를 그 목소리로) · 같은 말을 다시 생성 · 녹음 그대로 틀기(원본 구간과 결과에서 들어갈 자리).
오디오만으로는 못 만든다 — 그림이나 영상을 같이 넣는다.

**모드별**

- 글→영상 · 첫 프레임 · 첫·끝 프레임 — 시댄스와 같다(첫·끝은 refs 의 role, 본문에 `[Image N]` 을 쓰지 않는다).
- 여러 키프레임 · 격자 · 콘티 — 레퍼런스→영상(`multimodal_reference`)으로: `Start on [Image 1], pass through the state in [Image 2], and finish on [Image 3].`
  · `Use the four panels of [Image 1] as consecutive keyframes.`(순서를 안 정하면 왼→오, 위→아래). 비율은 `adaptive` 가 낫다.
- 화이트박스(블록아웃) → 완성 — `Render the whitebox in [Video 1] as finished footage. Keep the blocking and camera movement. Use [Image 1] for the character's appearance.`
  자리표 도형마다 무엇인지 잇고, 화이트박스의 소리는 쓰라고 할 때만. 길이는 `-1`(자동)이 기본. 화이트박스를 새로 만들 때 규칙은
  `official:happywan-clay-render-en`(인물은 색이 다른 구 머리 + 원통 몸 · 팔다리 · 얼굴 없음 — 우리 팀은 FL 블록아웃 스튜디오로 만든다).
- 녹음으로 움직이기 · 립싱크 — `Play [Audio 1] from 0–8 s and lip-sync the clerk to it.` 길이는 `-1`(자동)이 기본.
- 편집(`edit_video`) — 비율 adaptive · 길이 자동(앱이 고정). 첫 문장에서 고칠 원본 `[Video N]` 하나를 지목하고, 자리는 시간 · 샷 번호 · 사건으로
  (`In seconds 4–8 of [Video 1], replace only the cup the clerk sets on the counter …`), 바꿀 것은 원본 순서대로 하나씩, 지킬 것은 한 번에
  (`Keep the rest of the source footage.`). 소리 편집은 대사 · 음악 · 효과음을 나눠 말하고, 대사를 바꾸면 새 대사 전체 + 립싱크.
- 연장(`extend_video` — 영상만, 10개까지) — 끝 뒤 `Continue the action after the end of [Video 1].` · 시작 앞 `Lead into the first frame of [Video 1].` ·
  양쪽이면 앞뒤 사건을 둘 다(결과 = 원본 + 앞뒤). 클립 사이 채우기 `Add a connecting shot between the end of [Video 1] and the start of [Video 2].`
  이음매마다 위치 · 방향 · 쥔 것 · 화면 크기 · 소리를 맞춘다.

**시간 · 대사** — 길이 · 비율은 설정으로(본문에 쓰지 않는다), 샷 구간 · 대사 신호는 본문에(`Shot 5 (12–15 s)`). 대사는 말하는 동안 초당 영어 5단어
(중국어 10자)를 넘지 않게 — 보통 속도로 읽는 시간에 숨 · 멈춤 · 그 전에 끝나야 할 동작을 먼저 잡고 나서 컷을 둔다. 음악을 끝까지 깔면 길이를 그 음악에
맞춘다. 원본 시각(`the action at 3–5 s in [Video 1]`)과 결과 시각은 따로 적는다.

**보내기 · 기다리기(시댄스와 다른 점)** — 초안이 없다: 1080p 까지 바로 최종이고(**해상도를 따로 말하지 않았으면 1080p · mp4**, 4K 를 말하면 Prime 4K — 사용자 12/21 ·
해상도 없는 해피완은 보내기 점검이 멈추고 1080p 를 알린다, 앱 시작값 720p 로 흘러가지 않게), 480p 로 본 것을 1080p 로 다시 보내면 **다른 결과**가 나온다
(같은 구도로 키우는 본편이 없다) — 연출이 정해지면 최종 해상도로 보낸다. 회사 전체에서 동시에 5개 — 넘치면 실패가 아니라 대기열(queued)이고
보통 6~15분 걸린다, 같은 것을 다시 보내지 않는다. 생성 중 앱을 24시간 넘게 끄면 결과를 잃는다. BytePlus 에셋 ID 는 못 쓴다(그 파일을 경로로 —
실사 얼굴 인증 없이 원본 그대로 나간다. 실존 인물 · 유명인을 쓰지 않는 규칙은 같다). 소리와 마지막 프레임을 같이 받을 수 있다. 출력 형식은 **mp4** — mov 는 ProRes 4444 편집용 원본(1080p 30초 약 1GB · 앱 화면은 재생 사본이 생길 때까지 검게)이라 사용자가 mov · 편집용 원본을 콕 집어 말했을 때만(사용자 12/13 · 앱 26.12.1301 — 저장된 영상 형식 취향 mov 도 해피완엔 쓰지 않는다).
Prime 은 같은 기능에 값이 약 1.4배 — 급할 때만.

**Prime 4K · HDR(앱 26.12.2001~)** — 4K 는 HappyWan Prime 만 되고 권한이 필요 없다(시댄스 2.5 · 2.6 4K 는 과금 코드 권한). 4K 는 **mp4(H.265 10비트)로만** 나온다 —
mov 를 적으면 앱이 mp4 로 바꿔 보내 받을 이름과 어긋나므로 보내기 점검이 멈춘다. HDR 은 `dynamic_range: "hdr"`(기본 sdr) — **4K 에서만**, 값은 4K 초당 값에 조금 더(공식 값표의
4K HDR 줄 — 확인 카드 예상 값에 'HDR 초당 … 포함'). 4K 의 글→영상 · 레퍼런스는 비율 `"DCI"`(17:9 · 4096×2160)도 된다 — 4K 의 16:9 가 곧 UHD(3840×2160).
첫(끝) 프레임 · 편집 · 연장에는 DCI 가 없다. 앱은 어긋난 값(4K 아닌 HDR · 다른 데의 DCI · 4K mov)을 거절하지 않고 조용히 SDR · 16:9 · mp4 로 바꿔 보내므로,
보내기 점검이 보내기 전에 멈춘다. 4K · HDR 은 사용자가 말했을 때만 — 파일이 크고 값이 비싸다. 시댄스 4K 권한이 없는 과금 코드에서 4K 가 꼭 필요하면
점검이 '권한 없이 되는 4K'(시댄스 2.0 — 15초까지 → HappyWan Prime 순)를 같이 알린다 — 바꿀지는 사용자에게 묻는다(Prime 이면 프롬프트를 이 절 틀로 다시).

**점검** — 보내기 스크립트는 해피완에 시댄스 전용 점검(소수 초 · `{ }` 표기 · 【】 틀 · 블록)을 걸지 않고, 에셋 ID · 편집 원본 지목 · 연장 방향 ·
대사 밀도 · Prime 4K 규칙(mp4 · HDR 은 4K · DCI 는 4K 글→영상 · 레퍼런스)을 본다. 시댄스로 보내려던 작업이 길이 · 레퍼런스 수를 넘으면 "HappyWan 계열이면 된다"고 같이 알려 준다(그 과금 코드에 있을 때만) —
모델을 바꿀지는 사용자에게 묻는다.

## 14. MiniMax(H3 · H3 Highspeed)일 때 — 틀은 공식 스킬 구조(세 칸 · 레퍼런스는 여섯 칸), 연출은 사내

모델 ID 가 `MiniMax-H3` 로 시작하면(MiniMax H3 · H3 Highspeed — 시댄스 앱 MiniMax 판) **이 절이 3절 형식보다 먼저**다.

- **공식 프롬프트 스킬** — MiniMax H3 저장소의 `h3-prompt-writing`(12/14 기준, 사용자 12/14 알려 줌). 그 저장소 라이선스(MiniMax H3 Community License)는
  **대한민국을 적용 지역에서 뺀다** — 그래서 저장소에 복사하거나 커넥터로 나눠 주지 않고, 이 절이 그 구조를 우리 말로 옮긴 것이다(칸 이름 · 순서 · 정렬 문장은 그대로).
- **왜 그 구조로 직접 쓰나** — MiniMax 공식 흐름은 짧은 요청 → Context-IR(요청을 이 구조로 늘림) → 생성이다. 앱은 Context-IR 을 부르지 않고 받은 글을 그대로 보낸다
  (H3 · Highspeed 엔 프롬프트 늘리기도 없다). 그러니 **우리가 Context-IR 자리에서 이 구조로 완성해 보낸다** — 공식 문서의 짧은 예시(`official:minimax-video-prompts`)는
  무엇을 만들 수 있는지 보는 용도이고, 그 모양대로 짧게 보내지 않는다. 모드 · 입력 한도는 `official:minimax-video`.

**언제 MiniMax 인가** — 기본은 그대로 시댄스(2.5 초안 → 본편). 사용자가 MiniMax 를 말했을 때 말고는 **장점이 필요할 때만** 권한다 — 2K(H3 만) ·
레퍼런스 오디오로 목소리 맞추기 · 싸게 여러 안 보기(Highspeed). 권할 때 이유 한 줄 + 아래 '보내기'의 다른 점을 알린다. **아직 우리 작업으로 실측 전**이라
처음엔 짧게(4~5초) 하나 보내 결과를 보고 이어 간다. 그 과금 코드의 쓸 수 있는 모델(allowedModels)에 없으면(팀에 MiniMax 키가 없거나 앱 업데이트 전) 권하지 않는다.
값은 카탈로그(공식 달러)로 — 같은 해상도면 Highspeed 가 H3 보다 싸다.

| | 시댄스 | MiniMax H3 | MiniMax H3 Highspeed |
|---|---|---|---|
| 해상도 | 480p(초안) · 720p · 1080p · 4K | 768P · **2K**(480P 는 앱에서 뺌) | 480P · 768P(2K 없음) |
| 길이 | 2.5 4~30초 · 2.0 4~15초 · -1 자동 | 4~15초 정수(자동 없음) | 같음 |
| 초안 → 같은 구도 본편 | 2.5 있음 | 없음(바로 최종) | 없음 |
| 편집 · 연장 · 마지막 프레임 받기 | 있음 | 없음 | 없음 |
| 레퍼런스(이미지 · 영상 · 오디오) | 2.5 30 · 10 · 10 / 2.0 9 · 3 · 3 | 9 · 3 · 3, **합쳐 12개** · 영상 · 오디오는 각 2~15초 · 합계 15초 | 같음 |
| 프레임과 레퍼런스 섞기 | 모드마다 | 못 섞는다(첫 · 끝 프레임 모드에 레퍼런스 없음) | 같음 |
| 프롬프트 | 블록 형식, 5초에 2,500~6,000자 | 공식 구조, 7,000자까지 | 같음 |

해상도 이름이 다르다 — 768P 가 시댄스 720p 자리, 2K 는 1080p 보다 크다(4K 는 없음). 사용자가 "1080p" 라고 하면 H3 의 2K 또는 768P 중 무엇을 말한 건지 묻는다.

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
  - `<Picture N>` 은 그림 **자체가** 프레임 · 키프레임 · 구도 기준일 때만 따로 정의. 인물 · 장소 · 옷만 가져오면 `<Subject N>` 정의 안에서 출처로 부른다(`<Subject 1> is the florist in <Picture 1>, …`).
  - 한 대상을 여러 파일에서 가져오면 각 파일이 주는 것을 같이 적는다(`<Subject 1> is the florist whose face comes from <Picture 1> and whose walk comes from <Video 1>.`).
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
블로킹 수치(화면 x/y %, m), 연기는 감정 이름 대신 행동(6절 · 11절 연기 프로필), 컷 잇기(`seedance-quality.md` 7절), 레퍼런스는 넣을 때마다 따지기(why), `prompt-logic.md` 논리 점검.

**시댄스에만 쓰는 것 — MiniMax 엔 쓰지 않는다** — 3절 블록 이름(SCENE CONTEXT … POSITIVE LOCKS) · DECISIVE RULES · sd25 의 【】 틀, 대사 `{ }` · 효과음 `< >` · 음악 `( )` 표기
(MiniMax 는 `<d>` 대사 · 소리 두 칸), "소수 초 금지"(MiniMax 컷 시각은 `00:04.500` 처럼 밀리초까지 — 전체 길이는 설정의 정수 초), 앱 표기 `[Image N]`, 5초 2,500~6,000자 밀도
(공식 350~500단어 · 7,000자 안). 확정 에셋은 파일 경로로 — 엘리먼트 `@{이름}` 그림은 앱이 파일 레퍼런스 뒤에 붙여 `<Picture N>` 번호가 헷갈린다.

**예 — 글→영상(T2VA), 8초**

```
integrated_multimodal_description: [Shot 1] Live-action, cinematic, a low medium shot frames a florist in a green apron setting a wooden sign on the wet pavement outside her shop after the rain. The camera pushes in with small amplitude at slow speed as she straightens the sign, wipes her hands on the apron and looks up at the clearing sky. [Shot 2] At 00:04.500, the camera cuts to a close-up of her face; the florist with a warm, slightly husky voice (S1) says: <d>[English] Doors open.</d> She turns and steps back inside.

overall_soundscape: Light rain drips from the awning onto the pavement while distant traffic hisses on wet asphalt. The wooden sign knocks once against the curb and her shoes tap across the wet stone.

non_diegetic_music: N/A
```

**예 — 레퍼런스(Ref2VA) 뼈대**

```
subject_definitions:
<Subject 1> is the florist in <Picture 1>, with short black hair, a green canvas apron and silver hoop earrings.
<Subject 2> is the flower-shop storefront in <Picture 2>, with a dark-green wooden frame and buckets of tulips by the door.
<Audio 1> is the voice-timbre reference for <Subject 1> (S1).

summary:
[reference generation + audio reference] <Subject 1> opens <Subject 2> after the rain and greets the street, speaking with the timbre of <Audio 1>.

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 2]): fully_preserved - her face, hair, apron and earrings are kept.
<Subject 2> (appears in [Shot 1]): fully_preserved - the green frame, door and tulip buckets are kept.
<Audio 1>: reference - her delivery follows the timbre of <Audio 1> without copying the recording.

detailed_description:
The target video is live-action and cinematic, with soft overcast light and wet reflections.
[Shot 1] … [Shot 2] At 00:05.000, the camera cuts to …

overall_soundscape: …

non_diegetic_music: N/A
```

**모드별** — 글→영상은 비율을 꼭 정한다(adaptive 거절). 첫 · 첫끝 프레임은 비율이 그림을 따르고(adaptive 고정) 그림은 refs 의 role — 본문에서 I2VA 는 `<Picture 1>`(꺾쇠), FL2VA 는 정렬 문장처럼 꺾쇠 없이 `Picture 1` · `Picture 2` 로 부른다.
레퍼런스는 이미지 · 영상 · 오디오를 섞어 쓰고 비율은 adaptive(기본) 또는 정해서. 편집 · 연장은 없다 — 고칠 영상 · 이어 붙일 영상이면 시댄스(2.5 · 2.0) · HappyWan 으로.

**보내기 · 기다리기(시댄스와 다른 점)** — 초안이 없다: Highspeed(480P · 768P)로 본 것을 H3 768P · 2K 로 다시 보내면 **다른 결과**가 나온다(같은 구도로 키우는 본편이 없다) —
여러 안은 Highspeed 로 싸게 보고, 고른 안은 연출을 고정해 최종 모델 · 해상도로 다시 만든다. 소리는 기본 켬(`generate_audio`), 출력은 mp4 하나(형식 칸 없음).
마지막 프레임 받기 · BytePlus 에셋 ID · 실사 얼굴 자동 인증이 없다(파일 경로로 — 원본 그대로 나간다. 실존 인물 · 유명인을 쓰지 않는 규칙은 같다).
생성 중(running)인 작업은 취소할 수 없다(대기 중만). 실패한 작업이 과금되는지는 공식 문서에 없다 — "과금 없음"이라고 말하지 않는다.
**첫 실측 때 확인할 것** — `<Picture N>` 표기가 앱이 보낸 그림 순서대로 이어지는지(앱 쪽 미확인 목록에도 있다), 정렬 문장 · 여섯 칸을 그대로 받는지.

**점검** — 보내기 스크립트는 MiniMax 에 시댄스 · 해피완 전용 점검을 걸지 않는다. 보내기 전에 멈추는 것: 에셋 ID · 프롬프트 7,000자(앱이 표기를 바꾼 뒤 길이) · 글→영상 adaptive ·
레퍼런스 합계 12개 · `<Picture N>` 등 표기 번호가 넘긴 수보다 큼 · 레퍼런스 모드인데 표기가 없음. 확인할 것으로 붙이는 것: 세 칸 · 여섯 칸 순서, 정렬 문장, `[Shot N] At …` 컷 시각,
`<d>` 대사, 레퍼런스 모드의 `[Image N]`, 같은 묶음 첫 MiniMax 작업의 '실측 전 — 짧게 먼저'. 카드에는 '초안 없음(바로 최종)'과 예상 값(출력 초당 + 넣은 영상 초당 + 그림 5장 넘는 장당)이 나온다.

## 15. 클링(Kling 3.0 ~ 4.5)일 때 — 틀은 공식 네 칸, 연출은 사내

모델 ID 가 `kling-` 으로 시작하면(어느 세대 · 이름 꼴이든 — `kling-4.0` · `kling-video-v4_0` · `kling-v3-omni` · `kling-video-o1`, 시댄스 앱 클링 판, 12/15 앱 전) **이 절이 3절 형식보다 먼저**다.
틀 · 쓰는 말 · 레퍼런스 역할은 세대와 상관없이 같고, 한도 · 표기 · 소리만 아래 '세대마다' 표대로 다르다.

- **공식 문서** — `official:kling-video`(4.0 · Flash 설명서: 작업 종류 · 한도 · 출력 설정 · 프롬프트 쓰는 법)와 `official:kling-video-prompts`(작업별 공식 예시 —
  인물 · 동작 · 카메라 · 콘티 레퍼런스, 편집, 화풍 바꾸기, 화면 글자, 키프레임)를 **끝까지(part 이어서)** 읽고 그 방식대로 쓴다. 이 절은 그것을 사내 규칙 · 앱과 잇는 법만 적는다.
  두 문서는 라이선스 표시가 없어 저장소에 복사하지 않고 커넥터가 원문에서 바로 뽑아 준다.
  3.0 Omni · O1 은 공식 설명서 · 프롬프트 안내가 따로 없어 API 문서의 프롬프트 칸 설명이 공식 규칙이다 — `official:kling-video-3-omni` · `official:kling-video-o1`.
- **클링 공식 Claude 플러그인**(`klingai-tech/claude-plugin`, MIT)의 영상 쓰는 법 스킬을 받아 둔다(클링 이미지는 쓰지 않아 이미지 스킬은 안 받음) — `official:kling-ai-generate-video`(4.5 Preview · 4.0 · Flash 가 받는 것,
  움직임 먼저 순서 · 카메라 · 길이 · 여러 컷 · 손과 물건 이어지기 · 화면 글자). 그 안의 MCP 도구 · 로그인 · 회원 · 크레딧 · 제출 절차와
  기본값('4.5 Preview · 30초')은 따르지 않는다 — 생성은 앱이 하고 우리 기본은 시댄스 · 첫 작업은 짧게(`CLAUDE.md` '절대 하지 말 것' 4).
  ClawHub 의 `klingai` 스킬은 API 를 직접 부르는 실행 도구라 받지 않는다.

**언제 클링인가** — 기본은 그대로 시댄스(2.5 초안 → 본편). 사용자가 클링을 말했을 때 말고는 **장점이 필요할 때만** 권한다 — HDR(1080p · 4K) ·
중간 키프레임(그림 10장으로 시간마다 장면 고정) · 목소리 프로필로 말하는 사람 목소리 맞추기 · 영상 여러 개(5개 합계 30초)를 넣어 편집 · 싸게 720p 여러 안(Flash).
권할 때 이유 한 줄 + 아래 '보내기'의 다른 점을 알린다. **아직 우리 작업으로 실측 전**이라 처음엔 짧게(5초 안팎) 하나 보내 결과를 보고 이어 간다.
그 과금 코드의 쓸 수 있는 모델(allowedModels)에 없으면(앱 업데이트 전 · 팀에 클링 키가 없음) 권하지 않는다.
**지금 앱에 든 것은 3.0 · 3.0 Omni 이고 아직 '출시 예정'으로 잠겨 있다**(12/25 확인 — 4.0 · Flash 는 앱에서 뺐다). 열리면 '세대마다' 표의 3.0 칸을 따른다: 위 장점 가운데 HDR · 중간 키프레임 · 목소리 프로필은 4.0 것이라 3.0 엔 없다.
3.0 의 전용 칸(`audio_mode` · `multi_shot`)은 `send-seedance.md` 의 클링 3.0 줄.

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
| 어디서 | **클링 앱 회원 전용**(12/15 — 공식 플러그인에만, API 문서 · 값표엔 아직 없음) | API | API |
| 모드 | 글→영상 · 첫 프레임(또는 첫끝) — 끝만 · 중간 키프레임 · 레퍼런스 · 엘리먼트 · 목소리 · HDR 없음 | 글→영상 · 첫 · 첫끝(끝만 안 됨) · 옴니(레퍼런스 · 편집) | 옴니(첫 · 첫끝 · 레퍼런스 · 편집 — 끝만 안 됨) |
| 길이 · 화질 | 3~45초 · 1080p 또는 480p 초안 → 1080p 본편 | 3~15초 · 720p · 1080p(3.0 · Omni 4K) | 3~10초 · 720p · 1080p · 비율 16:9 · 9:16 · 1:1 |
| 소리 | 켬 | 켬/끔 — 레퍼런스 영상 · 편집 원본이 있으면 새 소리 못 냄(원본 소리 유지는 됨) | 원본 유지 또는 끔(새로 안 만듦) |
| 프롬프트 | 16,000토큰 | **3,072자**(2,500자 이하 권장) | **2,500자** |
| 여러 컷 | 문장으로 | `shot 1, 3, …; shot 2, 4, …;` — 1~6컷 · 컷마다 512자 · 길이 합 = 전체(앱의 여러 컷 칸이 켜져 있을 때) | 문장으로 |
| 레퍼런스 | — | 그림 + 엘리먼트 7(영상 없을 때) · 레퍼런스 영상 1개(3~15.5초)면 4 · 첫끝 쓰면 엘리먼트 3 | 그림 + 엘리먼트 7(영상 없을 때) · 레퍼런스 영상 1개(3~10초)면 4 |

- 3.0 · O1 공식 API 표기는 `@image_1` · `@video_1` · `@이름`(엘리먼트)이다 — 우리는 앱 표기 `[Image N]` · `@{이름}` 으로 쓰고 앱이 바꾼다. 엘리먼트 이름은 서로의 일부가 되지 않게(`@Zhang` · `@ZhangSan` 같이 쓰지 않음).
- 2.x 는 다루지 않는다(앱에 들어오면 매일 동기화가 알린다).

**틀 — 공식 네 칸.** 단순한 한 컷은 주체 · 장소 · 동작 · 감정을 한두 문장으로 먼저 쓰고, 카메라 · 시간 · 소리 · 제약 중 결과를 바꾸는 것만 덧붙인다.
레퍼런스 · 인물 · 컷이 여럿이면 넷으로 나눈다(공식 설명서 8.2 의 칸 — 이름은 그대로, 안은 우리 말투):

```
[Asset roles]
[Image 1] is the bride — keep her face, hair and the ivory dress consistent. [Image 2] is the chapel interior — keep its layout, pews and window light.
Reference only the camera path and pacing of [Video 1]; do not carry over its people or setting.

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
- **컷은 모델이 알아서 나눈다**(공식 FAQ — 끌 수 없음). 한 호흡이면 `One continuous shot, no cuts.`, 여러 컷이면 몇 컷인지(`Five hard-cut shots.`)와 컷마다 시간을 적는다.
- **짧게 쓰면 모델이 채운다** — 한 문장이면 줄거리 · 동선 · 카메라를 스스로 늘리고, 분명하게 쓰면 그대로 따른다(공식 6.1). 사내 규칙대로 자세히 써서 정하고, 열어 둘 것만 비운다.
- **수를 못 박는다** — 인물 · 물건이 둘로 불어나지 않게 `Exactly three people, no duplicates.` · `EXACTLY 1 DRAGON — NO DUPLICATES.`(공식 긴 예시들의 말투). 자리와 화면 방향도 정해 둔다.

**작업마다**
- **레퍼런스→영상(`multimodal_reference`)** — 인물: 어느 그림이 어느 인물인지 + 지킬 얼굴 · 머리 · 옷. 동작: `[Video 1]` 의 동작 · 타이밍을 가져오고 생김새는 그림에서.
  카메라: 영상의 카메라 길 · 빠르기를 가져오고 주체 · 장소는 따로 지정(`Reference only the camera work of [Video 1]`). 구도: 어느 그림의 구도를 지킬지.
  **콘티 레퍼런스** — 캐릭터는 설정 그림에서, 콘티 그림은 컷 순서 · 구도 · 카메라 길 · 화면 방향 · 감정 흐름만. **완성 화면으로 내라고 꼭 쓴다** — 안 쓰면 칸 선 · 제목 줄 · 메모 글씨가 영상에 나온다
  (`Render finished frames; no panel borders, titles or notes from the storyboard.`).
- **편집(`edit_video`)** — 첫 문장 `Edit [Video 1].` → 바꿀 것 → 지킬 것(`Keep everything else unchanged.`). **'Reference' 만 쓰면 편집이 아니라 새로 만들기로 갈 수 있다**(공식 8.4 —
  앱이 편집 원본으로 넘겨도 우리는 늘 `Edit` 로 연다).
  편집 원본은 하나 — 영상이 여럿이면 첫 문장에서 원본을 지목하고 나머지는 가져올 것만. 여러 인물 바꾸기는 순서대로 한 줄씩(`[Image 1] defines the first man: …`).
  화풍 바꾸기는 새 화풍(글 또는 그림) + 지킬 것(구도 · 카메라 · 동작 · 사건 순서) + 바꾸지 말 것(의상 디자인 · 소품) — 긍정 묘사와 콕 집은 제외를 같이.
  **편집 원본 · 레퍼런스 영상 조건** — 안 맞으면 앱이나 클링이 거절한다. 보내기 점검은 영상의 크기 · 길이를 재지 않으니 넣기 전에 확인한다.
  - **짧은 변 700px 이상** — 3.0 Omni · O1 은 API 문서(가로 · 세로 모두 700px 이상), 4.0 은 공식 플러그인(편집 원본 짧은 변 700px 이상 — 4.0 설명서엔 화소 조건이 안 적힘).
    그래서 **시댄스 480p 초안은 원본으로 못 쓴다** — 720p 이상 본편을 넣는다. 4.5 Preview 의 480p 초안도 1080p 본편으로 올린 뒤에야 편집된다(클링 앱 회원 전용).
  - 4.0 — 영상마다 3~30초 · 300MB 까지 · 가로세로 비 2:5~5:2, 넣은 영상 합계 30초(Flash 20초) — 30초 넘는 영상은 잘라서 넣는다.
  - 3.0 Omni — 3~15.5초 · 가로 · 세로 700~4,553px(전체 화소 4K = 3840×2160 이하) · 가로세로 비 0.4~2 · 24~60fps · mp4 · mov · 200MB 까지. 편집이면 첫 · 끝 프레임 · 여러 컷 · 새 소리가 안 된다.
  - O1 — 3~10초 · 가로 · 세로 700~2,160px · 24~60fps · mp4 · mov · 200MB 까지. 편집이면 첫 · 끝 프레임이 안 된다.
- **프레임(첫 · 첫끝 · 끝 · 중간)** — 첫 프레임은 그다음 일어나는 일을, 끝 프레임은 거기까지 가는 과정을, 둘 다면 시작과 끝 사이를 쓴다.
  중간 키프레임은 그림마다 시간 칸 하나(`2–5s | Keyframe 2 ([Image 2]): 무엇이 일어나고 카메라가 어떻게 그 자리에 오는지`). 키프레임 모드는 그림만 받는다 —
  동작 영상 · 엘리먼트 · 목소리를 같이 쓰려면 레퍼런스 모드로(앱이 그 길을 열어 두었을 때). 비율은 첫 그림을 따른다. Flash 는 첫끝 · 키프레임이 없다.

**시간 · 소리 · 글자**
- 길이는 앱 설정(3~30초 정수)이 정한다. 본문의 길이 · 비율 말은 설정과 같은 값만(`prompt-logic.md` — 설정이 본문보다 먼저 먹는다). 시댄스의 '소수 초 금지'는 클링엔 걸지 않는다(공식 예시도 11.5s 를 쓴다).
- **소리는 끌 수 없다 — 4.0 · 4.5**(3.0 은 켬 · 끔을 고른다. 공식: 소리 · 화면 맞추기는 끄는 칸이 없다) — 무엇이 들려야 하는지 적는다: 누가 무엇을 말하는지(나이 · 목소리 결 · 말 빠르기 · 감정), 환경음, 음악, 효과음.
  대사는 그 언어 그대로(따옴표 안 — 한국어도 된다), 말하는 순서대로 한 번에 한 사람(`One speaker at a time; others listen.`).
  목소리 프로필은 **말하는 사람의 목소리만** 정한다 — 배경 음악 · 효과음은 올릴 수 없고 글로 쓴다. 원치 않으면 `No subtitles.` · `No background music.`(클링은 저절로 넣을 수 있다).
- **화면 글자** — 정확한 문구 · 자리 · 정렬 · 떠 있는 시간 · 말과 맞출지까지.
- **말** — "고급스럽게 · 시네마틱" 대신 보이는 것(빛 방향 · 재질 · 구도 · 동작). 부정은 하고 싶은 것을 먼저 긍정으로 쓰고, 꼭 막을 것만 콕 집어(긴 금지 목록 금지).
  화풍을 정하면 반대쪽만 막는다(애니메이션이면 `no photorealistic texture`). 카메라는 push-in · pull-out · pan · 옆 이동 · 따라가기 · 돌기 + 장면마다 크기 변화.

**공식 플러그인 스킬에서 가져온 것**(`official:kling-ai-generate-video` — 원문 references/motion-and-shots)
- **움직임 먼저 순서** — 형식 · 길이 → 첫 화면과 주체 자리 → 동작의 시작 · 전개 · 끝 → 카메라 움직임 하나와 빠르기 → 환경의 움직임 · 물리 → 빛 · 색 · 렌즈 · 시간대
  → 이어져야 할 것(정체 · 옷 · 제품 구조 · 로고 · 건물 · 화면 방향) → 꼭 필요한 제약. 네 칸 안에서도 이 순서로 채운다.
- **길이마다 박자** — 5초는 동작 하나 · 카메라 움직임 하나, 10초는 준비와 결과가 있는 동작 하나나 이어진 두 박자, 15초 넘게는 짧은 여러 박자. 5초 컷에 카메라 동사를 쌓지 않는다.
  컷을 나누는 건 장소 · 시간 · 크기 · 알게 되는 것이 바뀔 때만. 여러 컷이면 컷마다 길이 · 크기 · 할 일 하나 · 동작 · 카메라 · 이어지는 것, **길이 합 = 전체**(한 번 생성).
- **손 · 물건 이어지기** — 잡고 건네고 놓는 동작은 손과 물건이 끝까지 화면에 있게 잡고, 컷을 넘으면 나가는 컷 끝과 들어오는 컷 처음에 같은 손 모양 · 물건 자리 · 받침을 다시 적는다.
- **화면 글자 · 자막** — 부탁 안 한 자막 · 글자는 넣지 않는다. 짧은 제목(3낱말 · 한자 6자 안)은 한 번만. 대사 자막이 필요하면 말은 소리로 두고 화면엔 `no burned-in subtitles, clean frame` — 자막은 따로 얹는다.
- **광고 · 설명 영상** — 박자마다 할 일 하나(훅 · 맥락 · 증거 · 마무리). 성능 · 후기 · 숫자 · 값 · 상 · 인증을 지어내지 않고, 부탁 안 한 내레이션 · 인물 · 제품 주장을 더하지 않는다.
- 다른 점: 그 스킬은 "사용자 프롬프트는 최소로만 고치고 나머지는 모델에 맡긴다"인데, 우리는 0절대로 사용자가 쓴 글은 그대로 · 새로 쓰는 글은 자세히(감독으로서 정함)다.

**3절 블록 · 대사 표시 `{ }` · 【】 틀 · 소수 초 점검은 클링에 쓰지 않는다**(시댄스 전용). 레퍼런스 따지기 · 렌즈 · 연기 · 빛 같은 연출 내용(1~2 · 4~7 · 11절)은 그대로.

**보내기** — 초안이 없다(바로 최종 — 카드에 '초안 없음'). 넣은 영상이 있으면 값이 는다(위 표 — 출력보다 긴 영상일수록). 에셋 ID 는 안 받는다(파일 경로로).
**점검** — 보내기 전에 멈추는 것: 프롬프트 한도(4.0 · Flash 는 공식 8,000토큰 = 영어 글자/26,000 + 그 밖 글자(한국어 포함)/11,000 ≤ 1, 3.0 은 3,072자, O1 은 2,500자) · 720p HDR · 에셋 ID · `@image_1` 같은 공식 표기.
확인할 것으로 붙이는 것: 편집 첫 문장의 `Edit` · 지킬 것, 대사가 있는데 자막 말이 없음, 음악 말이 없음, 같은 묶음 첫 클링 작업의 '실측 전 — 짧게 먼저'.
카드에는 예상 값(출력 초당 — 넣은 영상이 있으면 '부터' + 과금 초 2배, HDR 더함)이 나온다.
**첫 실측 때 확인할 것** — `[Image N]` · `[Video N]` 이 앱이 보낸 순서대로 클링 표기에 이어지는지, 자막 · 배경 음악이 원치 않을 때 빠지는지.

## 16. 시댄스 2.6 · 2.6 Flash 일 때 — 틀은 2.5 그대로, 다른 점만

BytePlus 가 12/16 모델 페이지 · 값표로 공개했고, **앱 시댄스 26.12.2001 부터 2.6 이 들어왔다**(2.6 Flash 는 아직). BytePlus 가 12/19 에 2.6 · 2.5 설명 페이지(모델 사용법)를 냈지만 **2.6 전용 공식 프롬프트 스킬은 아직 없다** — 프롬프트는 일단 2.5 처럼 쓴다(사용자 12/21): 2.5 공식 스킬
(`official:sd25-pe/<앱 mode>`)의 틀 + 이 문서 1~12절로 쓴다. BytePlus 가 2.6 스킬(sd26-pe)을 내면 동기화가 저절로 붙이고, 그때부터는 그쪽 틀이 먼저다.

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
| 해상도 | 480p · 720p · 1080p · 4K | 480p · 720p | **720p · 1080p · 4K (480p 없음)** | **720p · 1080p (480p · 4K 없음)** |
| 가장 큰 화면(16:9) | | | 3840×2160 | 1920×1080 |
| 길이 · 프레임 | 4~30초 | 4~30초 | 4~30초 · 24fps | 4~30초 · 24fps |
| 초안 → 같은 구도 본편 | 480p 초안 | 없음 | **없음 — 바로 최종**(앱 26.12.2001 설명서) | 없음(앱에 들어오면 설명서로 확인) |
| 작업 | 레퍼런스 · 첫·끝 프레임 · 편집 · 연장 | 같음 | 같음(공식: 글 → 영상 · 첫 · 첫끝 프레임 · 멀티모달 레퍼런스 · 편집 · 연장) | 같음 |
| 값(같은 해상도) | 기준 | 2.5 의 약 65% | **2.5 보다 약 10% 비쌈** | 2.6 의 약 1/3~2/5(12/21 값표) |

- **틀 · 연출은 2.5 와 같다** — 보내기 점검도 2.5 와 같은 것을 본다(목표 문장 · 끝 상태 · 대사 없는 장면 제약 · 연장 "같은 대상 하나" — 2.5 이후 세대 모두).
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
- 레퍼런스 개수 · 편집 원본 · 넣는 영상 한도는 2절처럼 앱 설명서의 모드 표가 정답이다(2.6 공식 수치는 아직 없다 — 2.5 수치로 말하지 않는다).
- **아직 실측 전** — 첫 작업은 짧게(5초 한 컷), 같은 프롬프트를 2.5 로도 한 번 보내 비교해 본 뒤 길게 쓴다(비교는 돈이 드니 사용자에게 묻고).

## 17. FLUX 3.1 Video 일 때 — 우리 앱에 없는 모델, 프롬프트만

**17 · 18절 공통 — FLUX Video 와 Muse Video 는 아직 두 앱(시댄스 · 나노바나나)에 없다**(12/25 확인). 사용자가 모델 이름을 말했을 때만 **프롬프트만** 써 준다(사용자 12/25 "공식 가이드 안 넣었어…?").

- 먼저 한 줄로 알린다 — "이 모델은 우리 앱에 없어 여기서 만들 수는 없고, 프롬프트를 써 드립니다." 같은 일을 앱으로 하고 싶어 하면 앱에 있는 모델을 권한다(기본은 시댄스 2.5).
- 보내기 도구 · jobs.json · 확인 카드는 쓰지 않는다. 공식 문서에 나오는 API 호출 · 키 만들기 · 파일 올리기도 하지 않는다. 먼저 권하지도 않는다.
- 건네는 것 셋 — ① 그대로 복사할 프롬프트 한 덩어리 ② 설정 한 줄(모델 · 길이 · 비율 · 해상도) ③ 넣을 파일 순서(1번 그림 = 무엇, 1번 영상 = 무엇). 설정은 본문에 쓰지 않는다.
- **표기는 그 회사 것 그대로** — 앱이 바꿔 주지 않으니 `[Image N]` · `@{이름}` · 대사 `{ }` · 효과음 `< >` · 3절 블록 이름 · 【】 틀을 쓰지 않는다. 엘리먼트는 그 이미지 파일로 풀어 순서표에 적는다.
- 사내에서 그대로 가져오는 것 — 영어 본문(대사 · 화면 글자만 원어), 카메라 · 빛 · 색 · 연기를 감독으로서 정해 쓰기(4~7 · 11절), 레퍼런스는 넣을 때마다 따지기, 컷 잇기(`seedance-quality.md` 7절), `prompt-logic.md` 논리 점검.
- 앱 모델 목록에 나오면 그때부터는 평소 절차다 — 한도 · 표기는 앱 설명서가 정답이고, 이 절은 틀만 쓴다. 우리 작업으로 만들어 본 적은 없다.

**공식 문서** — `official:flux-video`(틀) · `official:flux-video-refs`(레퍼런스 · 목소리) · `official:flux-video-audio`(대사 · 소리) · `official:flux-video-edit`(편집). 쓰기 전에 하려는 일에 맞는 것을 읽는다.

| (12/25 공식) | FLUX 3.1 Video | FLUX 3 Video |
|---|---|---|
| 하는 일 | 글→영상 · 시작 그림 1장 · 레퍼런스 · 편집 | 글→영상 · 키프레임 10장까지(시간 지정) · 클립 이어 만들기 · 초안 → 본편 |
| 길이 | 5~20초 정수 · 자동 | 5~20초 정수 · 자동 |
| 해상도 | hd · fhd · qhd · uhd(4K) — 24fps | 같음(초안은 hd) |
| 비율 | 21:9 · 2:1 · 16:9 · 4:3 · 1:1 · 3:4 · 9:16 · 9:21 · auto | 같음 |
| 소리 | **늘 켜짐** | 켬/끔 |
| 레퍼런스 | 그림 · 영상 · 소리 **합쳐 8개**, 영상 · 소리는 앞 20초만 — 시작 그림과 같이 못 넣음 | 없음 |

중간 키프레임 · 끝 프레임 · 이어 만들기가 필요하면 3, 레퍼런스 · 편집이면 3.1. 빨리 볼 때는 3.1 `fast` + hd, 최종은 `quality`.

**틀** — 컷이 하나면 문장으로: `[camera] shot of [subject] [action] in [environment]. [visual and motion details]`. 짧게 시작해 필요한 것만 더한다(너무 채우면 움직임이 흐트러진다).
시간이 맞아야 하면 시간표로(`0–3s: … 3–6s: …`, 5초에 두세 박자, 각도가 바뀌면 `hard cut`). 여러 컷에 인물 · 색이 이어져야 하면 공식 여섯 칸:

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

- `Subject description` 은 한 번 정하면 컷마다 같은 말로. 카메라 말은 프레이밍 하나 · 움직임 하나 · 동작 하나로 시작한다.

**레퍼런스(3.1)** — `image 1` · `video 1` · `audio 1` 로 부른다(**@ 를 붙이지 않는다**). 종류별로 1부터 센다. 섞어 넣으면 맨 앞에서 역할부터 정하고, 영상에서 **가져오지 않을 것**을 적는다:
`Image 1 is the dancer. Video 1 is the footwork and timing only, not its person or stage.` 그림 한 장에 사람 하나, 여럿이면 화면 자리(`woman on the left from image 1`). 제품은 3~4각도, 인물은 시트.

**대사 · 소리** — 넷으로 나눠 적는다(말 · 현장 소리 · 효과음 · 음악), 다 채울 필요는 없다.
- 대사는 따옴표 + 화면에서 말하는 사람. 화면 밖 목소리면 `voiceover` 라고 적는다 — 안 적으면 글자로 그려질 수 있다(`No on-screen text or subtitles.` 를 붙인다).
- 한 사람 한 번에 영어 12단어 안쪽 · 초당 2단어쯤. 언어를 이름으로 적는다(`says in Korean: "…"`).
- 조용함을 요구하지 말고 소리 나는 것을 적는다 — `quiet room tone` 은 잡음이 될 수 있다, `rain against the window` 로.
- 녹음을 그대로 틀기는 `Use audio 1 as the voiceover`, 목소리만 따오기는 `in the same voice as audio 1` + 새 대사.

**편집 · 블록아웃** — 장면을 다시 설명하지 말고 **바꿀 것만** 짧게, 더하는 것은 자리 · 크기 · 생김새까지. 지킬 것은 한 줄(`Keep video 1's camera, framing, lighting, and timing unchanged.`), 사람을 바꾸면 `replace the whole person, not just the face`.
두 번 고칠 일은 한 번씩 나눠서. 블록아웃은 상자마다 무엇이 되는지와 그대로 둘 것(경로 · 속도 · 카메라)을 적는다. 새 대사는 원래 말 길이만큼만.

## 18. Muse Video 2 일 때 — 우리 앱에 없는 모델, 프롬프트만

앱에 없는 모델이라 **17절 앞머리의 '공통'을 그대로 따른다**(프롬프트만 · 건네는 것 셋 · 그 회사 표기). 공식 가이드 `official:muse-video` 를 끝까지(part 이어서) 읽고, 하려는 일의 절대로 쓴다.

| (12/25 공식) | Muse Video 2 |
|---|---|
| 하는 일 | 글→영상 · 그림 레퍼런스(첫 · 중간 · 끝 장면 지정 포함) · 편집 · 동작 따라 하기 · 블록아웃 → 완성 · 이어 만들기 |
| 길이 | 4~30초 정수(기본 10초) — **10초 안팎이 가장 좋다** |
| 해상도 · 비율 | **720p 뿐** · 24fps · 16:9 · 9:16 · 4:3 · 3:4 · 1:1 · 21:9 |
| 레퍼런스 | 그림 20 · 영상 5 · 소리 5. 넣는 영상은 24fps · 결과와 같은 크기 · 한 편 4초 이상 · 합계 30초까지 |
| 막히는 것 | 유명인 · 정치인 · 큰 스튜디오 캐릭터(그림으로 넣어도) — 고쳐 우회하지 말고 사용자에게 알린다 |

**틀** — 칸 없이 이어지는 문장. **한 클립에 한 가지 일**: 누가 · 어디서 · 무엇을 하고 · 카메라가 무엇을 하는지. 할 일이 많으면 늘리지 말고 10초쯤으로 나눈다.
사용자가 이미 쓴 프롬프트는 크게 고쳐 쓰지 않는다 — 공식이 고쳐 쓸수록 나빠진다고 한다. 화면에 보이고 들리는 것만 쓴다(메모 · 편집 지시도 화면에 그려진다).

```
Maya from @Image1 stands behind the counter of the bakery in @Image2, the setting for the whole clip.
She slides a tray of bread onto the bench, taps one crust and leans in to listen. The camera pushes in
slowly from waist height to a close-up. She looks up and says, "Five more minutes." Tray scraping on steel,
crust crackling, a tram passing outside. No music. One continuous shot, no cuts.
```

- **표기** — `@Image1` · `@Video1` · `@Audio1`(대소문자 구분, 넣은 순서대로 종류별로 1부터). 처음 나올 때 `이름 from @ImageN`, 그 뒤는 이름으로. 장소 그림은 "전체가 이 장소에서"라고 적는다 — 안 적으면 포스터나 화면으로 나온다.
- **소리** — 말이 없어야 하면 `No speech.`, 음악이 없어야 하면 `No music.`(가끔 무시된다). 대사는 말하는 사람 옆에 따옴표로 한 번만. 원할 때만 적고 금지 목록을 쌓지 않는다.
- **목소리 맞추기** — `Maya speaks with the voice of @Audio1 and says, "…"`. 목소리 설명(굵은 · 맑은)은 쓰지 않는다 — 레퍼런스 대신 그 말을 따른다. 샘플은 10~12초. 비슷한 두 목소리는 클립을 나눈다.
- **녹음 그대로** — 맨 끝 줄에 공식 문장 하나: `Copy the audio from @Audio1 exactly without any changes.` 이어 만들기에서는 안 된다.
- **글자** — 보일 글자를 한 자도 빼지 않고 따옴표로, 어느 면에 있는지와 함께.
- **편집** — 바꿀 것을 평범하게(`make the jacket red`). `ONLY change …` · `preserve 100%` 를 쌓으면 그대로 돌아올 수 있다. 그림을 같이 넣으면 `restyle @Video1, do not continue it`.
- **블록아웃** — 한 편 10초 안쪽, 컷마다 3초 이상. 도형마다 색을 달리해 누구인지 정하고(`the red capsule is Maya from @Image1`), 카메라 · 시간은 영상이 맡으니 글은 생김새 · 표정 · 대사 · 소리에 쓴다.
  배치 그림은 `a layout` 이라 부른다 — `render` · `mannequin` · `placeholder` 라고 쓰면 마네킹 같은 사람이 나온다.
- **동작 따라 하기** — 프롬프트는 짧게, 넣는 영상은 온몸이 화면 안에.
- **이어 만들기** — 앞 클립은 `the previous video` 라고 부르고(`@Video1` 아님) 다음에 일어날 일만 쓴다. 인물 시트는 이어 만들 때마다 다시 넣고 비율은 바꾸지 않는다. 컷으로 시작하면 `Hard cut to …`.
- 어둡고 대비가 강한 장면은 모델이 밝히는 버릇이 있다 — 그 룩의 그림을 먼저 만들어 레퍼런스로.
