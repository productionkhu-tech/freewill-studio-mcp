# 앱 모델 → 공식 프롬프트 가이드

자동 생성 — 저장소의 `sync/sync.mjs` 가 매일 공식 원본(BytePlus·Google·OpenAI·HappyWan 스킬 목록과 문서)과 비교해 새로 쓴다.
손으로 고치지 말 것(바꿀 것은 `sync/sources.json`). 공식 원본에 새 가이드가 올라오면 다음 동기화 때 이 표에 저절로 붙는다.

앱 모델 ID 에 왼쪽 글자(정규식)가 들어가면 그 줄의 가이드를 `freewill_guide("<topic>")` 로 받아 **끝까지(part 이어서)** 읽고
그 방식대로 쓴다. 지침 4단계 "앱에 맞춘 규칙"(영어 본문·앱 표기·모드별 바인딩)이 가이드보다 먼저다.

| 앱 모델 ID 에 이게 들어가면 | 가이드 (topic) | 만든 곳 | 쓰는 부분 | 건너뛰는 부분 | 버전 · 반영일 |
|---|---|---|---|---|---|
| `seedance-2-5` | `official:sd25-pe/<앱 mode>` — `text_to_video` · `image_to_video_first` · `image_to_video_first_last` · `multimodal_reference` · `edit_video` · `extend_video` (그 모드에 필요한 절만) · 전체 `official:sd25-pe` | BytePlus 공식 스킬 | 모드별 topic(공통 원칙 + 그 모드 템플릿만). 모드가 정해지지 않았으면 전체 | "Self-update before triggering" | 0.1.1 · 2026-10-02 |
| `seedance-2-0` | `official:sd2-pe` | BytePlus 공식 스킬 | 전체 | — | #301a03be · 2026-10-02 |
| `gemini-omni` | `official:gemini-omni-flash-api` | Google 공식 스킬 | "Prompting Gemini Omni Flash" 이하 | SDK·스크립트·업로드·의존성 | #a63f49aa · 2026-12-07 |
| `happywan` | `official:happywan-pe-en` | HappyWan(알리바바) 공식 스킬 | 전체 — 4단 틀(Overview · Reference assets · Overall direction · Shot plan), 레퍼런스마다 대상 · 속성 · 범위(샷 · 시간), 편집(시간 · 샷 번호 · 사건으로 자리 잡기) · 연장(앞 · 뒤 · 양쪽) · 사이 채우기 · 리믹스, 여러 키프레임 · 격자 · 콘티, 화이트박스 → 완성, 오디오로 립싱크, 대사 시간(초당 영어 5단어 이하), 설정표 · 레퍼런스 한도. 사내 연결은 seedance-prompting 13절 | "Check for updates before first use"(npx — 동기화가 대신), 본문 언어 "사용자 언어로"(사내는 영어 본문 — 대사 · 화면 글자만 원어), 레퍼런스 표기 @Image1(앱은 [Image 1] — 앱이 알리바바 표기로 바꿔 보냄), 길이 · 비율 · 해상도 · 소리 켜기는 앱 설정으로 | #9ccea54f · 2026-12-08 |
| `kling-4` · `kling-v4` · `kling-video-v4` | `official:kling-ai-generate-video` | Kling(공식 Claude 플러그인 · MIT) 공식 스킬 | SKILL.md 의 모드 규칙 · 품질 기본값(4.5 Preview · 4.0 · Flash 가 무엇을 받는지) + references/motion-and-shots(움직임 먼저 순서 · 카메라 고르기 · 길이마다 몇 박자 · 여러 컷 시간 합 · 손 · 물건 이어지기 · 화면 글자 · 자막) · scene-patterns(제품 · 광고 · SNS · 시네마틱) | MCP 도구 · 로그인 · 회원 · 크레딧 · 제출 · 결과 받기 절차(생성은 앱이 한다 — 절대 하지 말 것 4), 모델 ID kling-video-v4_0 꼴 · 인자 이름(앱 설명서가 정답), 기본값 '4.5 Preview · 30초'(우리 기본은 시댄스 · 첫 작업은 짧게) | #27e621f2 · 2026-12-15 |
| `kling.*image` | `official:kling-ai-generate-image` | Kling(공식 Claude 플러그인 · MIT) 공식 스킬 | references/prompt-construction(쓰는 순서 · 묶음 · 여러 레퍼런스 역할 · 정확한 글자 · 'no text, no letters' · 한 번에 하나만 바꾸는 변형) · scene-patterns + SKILL.md 의 묶음(story_mode) · 해상도 기본(2k, 4k · 8k 는 말할 때만) | MCP 도구 · 로그인 · 크레딧 · 제출 절차, 인자 이름(앱이 정답) | #1bec4596 · 2026-12-15 |
| `gpt-image` | `official:gpt-image` | OpenAI 공식 문서(원문에서 바로) | 맨 앞 2.6 절 — 모델 고르기 · complexity · 프롬프트 기본 · 만들기·편집·여러 턴 예시. 뒤의 2.5 · 2 절은 그 모델일 때만 | 코드 예시(SDK) | #da2dacef · 2026-12-11 |
| `seedream` | `official:seedream` | BytePlus 공식 문서(원문에서 바로) | 전체 — 일반 원칙, 텍스트→이미지, 편집, 레퍼런스 생성, 여러 장 입력·출력 (4.0~5.0 공통 — 5.5 는 official:seedream-5-5 도) | — | #d07fd93d · 2026-12-08 |
| `seedream-5-5` | `official:seedream-5-5` | BytePlus 공식 문서(원문에서 바로) | 5.5 에서 달라진 것 — 이어 고치기(바꿀 것 · 지킬 것), 투명 배경(RGBA) · 오려 내기 예시. 일반 원칙은 official:seedream | 레이어 분해 · OCR(앱에 없음), SDK 예시 | #18c6e0f0 · 2026-12-11 |
| `gemini-.*image` · `nano-banana` | `official:nano-banana` | Google 공식 문서 | 모델 고르기(Model selection) · 만들기·편집 템플릿과 예시 프롬프트 · Best practices · Limitations | 검색 그라운딩 예시(우리 앱에 검색 없음) · 코드 탭 — 8K 는 사용자가 말할 때만(앱 시작 4K) | #a2e58688 · 2026-12-15 |
| `veo` | `official:veo` | Google 공식 문서 | 전체 | — | #30e30850 · 2026-12-15 |
| `minimax` | `official:minimax-video` | MiniMax 공식 문서(원문에서 바로) | 모드 · 입력 한도 · 소리 켜기 · 모드별 쓰는 법(글→영상 카메라 표시 [pan] · [zoom] · [static]) | API 호출 코드 · 키 · 조회 · Context-IR(프롬프트 늘리기) · 2K 재생성 — 앱이 쓰지 않는다 | #577474de · 2026-12-14 |
| `minimax` | `official:minimax-video-prompts` | MiniMax 공식 문서(원문에서 바로) | 무엇을 만들 수 있는지 보는 공식 예시(짧은 요청) — 그대로 짧게 보내지 말고 seedance-prompting 14절 구조(공식 스킬 h3-prompt-writing)로 완성 | 결과 영상 · 체험 링크 | #64426d17 · 2026-12-14 |
| `kling-4` · `kling-v4` · `kling-video-v4` | `official:kling-video` | Kling 공식 문서(원문에서 바로) | 작업 종류(옴니 레퍼런스 · 편집 · 키프레임 · 글→영상)와 한도 · 출력 설정 · 프롬프트 쓰는 법(역할 → 전체 설정 → 시간 순 사건 → 소리) — seedance-prompting 15절과 같이 | API 호출 · 키 · 조회 · 오류 처리 · 워터마크 — 앱이 한다 | #d9252e75 · 2026-12-15 |
| `kling-4` · `kling-v4` · `kling-video-v4` | `official:kling-video-prompts` | Kling 공식 문서(원문에서 바로) | 작업별 공식 예시 프롬프트 — 인물 · 장면 · 동작 · 카메라 · 콘티 레퍼런스, 지시 편집 · 레퍼런스로 편집 · 화풍 바꾸기, 화면 글자, 첫 · 끝 · 중간 키프레임 | API 예시 코드 · 엘리먼트 만들기 절차 · 결과 영상 | #4cecee1d · 2026-12-15 |
| `kling-3` · `kling-v3` · `kling-video-v3` | `official:kling-video-3-omni` | Kling 공식 문서(원문에서 바로) | 3.0 Omni — 프롬프트 칸 규칙(3,072자 · 2,500자 권장, 여러 컷 'shot n, m, words;' 1~6컷 · 컷마다 512자 · 합이 길이), @image_1 · @video_1 표기, 레퍼런스 · 엘리먼트 한도(영상이 있으면 줄어듦), 첫 · 첫끝만, 편집 원본은 소리 · 여러 컷 없음 | 요청 · 응답 예시 코드 · 조회 — 앱이 한다(이 세대는 공식 사용 설명서 · 프롬프트 안내가 따로 없어 API 칸 설명이 공식 규칙) | #0373d08f · 2026-12-15 |
| `kling-o1` · `kling-video-o1` | `official:kling-video-o1` | Kling 공식 문서(원문에서 바로) | O1 — 프롬프트 2,500자 · 3~10초 · 소리는 원본 유지 또는 끔 · @image_1 표기 · 레퍼런스 한도 | 요청 · 응답 예시 코드 · 조회 — 앱이 한다(이 세대는 공식 사용 설명서 · 프롬프트 안내가 따로 없어 API 칸 설명이 공식 규칙) | #80677864 · 2026-12-15 |
| `kling.*image` | `official:kling-image` | Kling 공식 문서(원문에서 바로) | 한 장 · 묶음(series) · 긴 그림 고르기, 해상도 · 비율 · 장수, 프롬프트 쓰는 법(역할 · 지킬 것 · 장마다 번호 · 부정 제약) — image-prompting 11절과 같이 | API 호출 · 키 · 조회 · 오류 처리 · 워터마크 — 앱이 한다 | #b06cf6ac · 2026-12-15 |
| `kling.*image` | `official:kling-image-prompts` | Kling 공식 문서(원문에서 바로) | 작업별 공식 예시 프롬프트 — 실사 · 캐릭터 시트 · 단체 · 다큐 · 콘티 묶음 · 장면 묶음, 포스터 · 브랜드 키비주얼, 제품 · 착장, 화풍 · 색 옮기기 | API 예시 코드 · 결과 그림 | #4d802a93 · 2026-12-15 |

모델 하나에 매이지 않은 공식 가이드(작업 종류용) · 모델 계열을 못 짐작한 새 공식 가이드 — 설명을 보고 맞는 작업 · 모델이면 쓴다:

- `official:happywan-clay-render-en` (HappyWan(알리바바)) — 화이트박스(블록아웃) 예비 영상을 만들 때 — 색으로 나눈 단순 도형(인물은 구 머리 + 원통 몸, 팔다리 · 얼굴 없음) · 동선 · 카메라 · 한 번에 보이는 사건. 만든 영상은 해피완 "화이트박스 → 완성"의 [Video N] 으로(seedance-prompting 13절) — 0.7.1 · 2026-12-08
- `official:ark-docs-reader` (BytePlus) — #e0b68cef · 2026-12-05
- `official:seed-audio-1-5-pe` (BytePlus) — 0.0.1 · 2026-11-18

**커뮤니티 참고 가이드(MIT)** — 모델 회사 공식이 아니다. 사내 쓰는 법(`seedance-prompting`)·공식 가이드를 보충하는 작성법·어휘로 쓰고,
그 안의 형식·길이 규칙, 다른 플랫폼 파라미터, `@Image 1` 표기는 따르지 않는다(사용자 지시 > 앱 규칙 > 사내 쓰는 법이 먼저).

| 가이드 (topic) | 만든 곳 | 쓰는 부분 | 건너뛰는 부분 | 버전 · 반영일 |
|---|---|---|---|---|
| `official:higgsfield-seedance-2-5` · `official:higgsfield-seedance-2-5/MODE-PLAYBOOKS` · `official:higgsfield-seedance-2-5/VFX-PIPELINE` | O-Side Media (커뮤니티 · MIT) | 시댄스 2.5 — 레퍼런스마다 쓸 것·쓰지 않을 것·충실도, 여러 레퍼런스 5단계(대상마다 한 줄→묶기→프로필→장면별로 고르기→소유), 긴 영상의 단계·끝 상태, 오디오·글자 표기, 첫·끝 프레임, 감정·카메라 용어 (MODE-PLAYBOOKS: 모드별) | Higgsfield 파라미터·CLI·genre 힌트, 핸들 표기 @Image 1(앱은 [Image 1]), 사내 형식과 겹치는 짧은 공식(Core Prompt Formula) | 1.6.0 · 2026-11-19 |
| `official:higgsfield-seedance` · `official:higgsfield-seedance/ENGINE-RULES` · `official:higgsfield-seedance/FAILURE-MODES` · `official:higgsfield-seedance/HELL-GRIND` · `official:higgsfield-seedance/PRODUCTION-PATTERNS` | O-Side Media (커뮤니티 · MIT) | 시댄스 2.0 — 프롬프트 작성 법칙, 실패 유형(FAILURE-MODES)·엔진 규칙(ENGINE-RULES)·제작 패턴(PRODUCTION-PATTERNS), 콘텐츠 필터 거절 진단 | Higgsfield 파라미터·preflight 스크립트 실행, 여섯 칸 공식(사내 형식이 먼저) | 1.16.0 · 2026-11-19 |
| `official:higgsfield-camera` | O-Side Media (커뮤니티 · MIT) | 카메라 무빙·앵글·샷 크기 어휘와 언제 쓰는지·예문, 감정에 맞춘 카메라(Camera-Emotion Sync) | Higgsfield 화면의 프리셋 이름 자체(움직임을 말로 풀어 쓴다) | 3.5.1 · 2026-10-14 |
| `official:higgsfield-acting` | O-Side Media (커뮤니티 · MIT) | 원작자가 2026-11 회수(제3자 자료) — 안내만 남음. 연기는 seedance-quality 2절 | — | 1.4.0 · 2026-11-23 |
| `official:higgsfield-facs` | O-Side Media (커뮤니티 · MIT) | 얼굴 근육(FACS Action Unit) 단위 표정 지시 — 클로즈업 미세 연기, 섞인·억지 표정 | — | 1.1.2 · 2026-10-14 |
| `official:higgsfield-style` | O-Side Media (커뮤니티 · MIT) | 룩·무드 어휘 — 색 보정(Color Grade)·조명(Lighting) 어휘, 시네마틱 조명 기법, 스타일 레시피 | Higgsfield 플랫폼 스타일 프리셋 이름, 비율 안내(앱 설정으로) | 3.1.3 · 2026-10-24 |
| `official:cinematic-video-prompt` · `official:cinematic-video-prompt/examples/example-prompts` · `official:cinematic-video-prompt/01-camera-angles-and-movement` · `official:cinematic-video-prompt/02-lighting` · `official:cinematic-video-prompt/03-composition` · `official:cinematic-video-prompt/04-lens-technical-film` · `official:cinematic-video-prompt/05-style-color-mood` · `official:cinematic-video-prompt/06-materials-weather-pose` | Quốc Nghi Huỳnh (커뮤니티 · MIT) | 어휘 사전(설명은 베트남어, 용어는 영어) — references/01 카메라 앵글·무빙(언제 쓰는지), 02 조명, 03 구도, 04 렌즈·필름, 05 스타일·색·무드, 06 재질·날씨·포즈. SKILL.md 8절 실전 교훈 | 2절 공식(칸마다 키워드 1~2개)·6절 '기술 키워드 8개까지' — 사내 형식(자세하게)이 먼저 | #09b03f78 · 2026-10-14 |
| `official:higgsfield-seedance-vfx` · `official:higgsfield-seedance-vfx/dialogue-timing` · `official:higgsfield-seedance-vfx/first-frame` | O-Side Media (커뮤니티 · MIT) | 영상→영상(편집·VFX) — 원본을 지키고 하나만 바꾸기, 바뀐 첫 프레임 만들기, 대사 타이밍(references/) | Higgsfield 파라미터·화면 | 1.1.0 · 2026-10-14 |
| `official:higgsfield-audio` | O-Side Media (커뮤니티 · MIT) | 소리 — 대사·립싱크·효과음·배경음·음악 설계, 침묵·층 쌓기(시댄스 2.5 소리) | Higgsfield 음성·립싱크 도구 이름과 화면 | 3.9.1 · 2026-10-14 |
| `official:higgsfield-scene-engine` | O-Side Media (커뮤니티 · MIT) | 찍기 전에 장면 구조 점검 — 목표·장애물·전술·반전·가치 변화 | — | 1.1.0 · 2026-11-19 |
| `official:higgsfield-troubleshoot` | O-Side Media (커뮤니티 · MIT) | 결과가 이상할 때 — 증상 → 원인 → 프롬프트 고치기 | Higgsfield 크레딧·화면·계정 문제 | 3.3.1 · 2026-10-24 |
| `official:higgsfield-prompt` | O-Side Media (커뮤니티 · MIT) | 프롬프트 구조 — MCSLA, 서술형 vs 타임코드형 고르기, 글→영상·그림→영상 쓰는 법 | 짧은 공식 자체(사내 형식이 먼저 — 칸 내용은 참고) | 3.7.2 · 2026-11-19 |
| `official:higgsfield-recipes` | O-Side Media (커뮤니티 · MIT) | 장르별 시작 틀 — 액션·공포·로맨스·제품·다큐·SF·댄스 등 | Higgsfield 프리셋·모델 이름 | 3.1.2 · 2026-10-24 |
| `official:higgsfield-shotlist-director` | O-Side Media (커뮤니티 · MIT) | 여러 컷 샷리스트 — 전역 스타일 머리말, @ 에셋 용어집, 컷 번호 붙이기 | HTML 산출물 형식(우리는 프롬프트 북) | 1.3.0 · 2026-11-19 |
| `official:higgsfield-gpt-image-2` · `official:higgsfield-gpt-image-2/reference-sheet-workflow` · `official:higgsfield-gpt-image-2/static-ads-workflow` | O-Side Media (커뮤니티 · MIT) | 2.5 모델 안내(공식 2.6 이 먼저) — Flare·Sunburst · 품질 · 투명 배경. 프롬프트 형식 · 광고 재현은 원작자가 2026-11 회수 | Higgsfield 파라미터 이름 | 1.3.1 · 2026-11-23 |
| `official:higgsfield-image-shots` | O-Side Media (커뮤니티 · MIT) | 시네마틱 스틸 — 샷 크기·앵글·구도·렌즈를 그림 한 장에 | Higgsfield 화면 | 3.0.0 · 2026-10-14 |
| `official:higgsfield-character-design` | O-Side Media (커뮤니티 · MIT) | 무엇을 만들지 먼저 — 캐릭터·세계·스토리 바이블, 캐릭터 시트 질문 | — | 1.3.0 · 2026-11-19 |
| `official:higgsfield-cinema` · `official:higgsfield-cinema/output-formats-2-5-3-0` · `official:higgsfield-cinema/reference-sheet-types` | O-Side Media (커뮤니티 · MIT) | references/reference-sheet-types(레퍼런스 시트 종류) · references/output-formats-2-5-3-0 | Cinema Studio 화면 조작·Soul Cast·Director Panel | 3.5.3 · 2026-10-24 |
| `official:higgsfield` · `official:higgsfield/image-models` · `official:higgsfield/photodump-presets` · `official:higgsfield/production-benchmarks` · `official:higgsfield/prompt-examples` · `official:higgsfield/vocab` · `official:higgsfield/skills/shared/<이름>` (house-rulings · negative-constraints · provenance) · `official:higgsfield/templates/<이름>` (01-cinematic-action-chase · 02-product-ugc-showcase · 03-horror-atmosphere · 04-fashion-editorial · 05-sci-fi-vfx · 06-portrait-character-intro · 07-landscape-establishing-shot · 08-comedy-social-media · 09-romantic-intimate · 10-dance-music-performance · ad-asset-prep) · `official:higgsfield/templates/character-design/<이름>` (9-question-character-sheet · character-web · premise · story-spine · style-sheet · world-sheet) · `official:higgsfield/templates/seedance/<이름>` (anime-animation · facs-expression-beats · footage-vfx-transform · global-style-prefix · multi-character-anchor · omni-reference-2-5 · single-character-position · staging-reference · top-down-map · worked-example-two-character) · `official:higgsfield/templates/text-overlays/<이름>` (slogan · speech-bubble · subtitle) | O-Side Media (커뮤니티 · MIT) | 루트 자료 — /vocab(시네마 어휘 사전) · /prompt-examples(장르별 예시) · /image-models(이미지 모델) · /production-benchmarks(실제로 된 것) · /skills/shared/house-rulings(판정 모음) · /skills/shared/negative-constraints(부정어 쓰는 법) · /templates/…(장르 10 · seedance 11 · ad-asset-prep · character-design · text-overlays) | 루트 SKILL.md 의 Higgsfield 플랫폼 안내·앱에 없는 모델(Kling·Veo·Soul·Flux 등) — 앱 규칙이 먼저 | 3.42.0 · 2026-11-23 |

**표에 없는 모델(새로 들어온 모델)** — ① 같은 회사·같은 계열의 가장 가까운 가이드(예: 새 시댄스 버전이면 가장 최근 시댄스 가이드)
② 힉스필드 `official:higgsfield-generate/prompt-engineering`(기본 원칙) · `official:higgsfield-generate/model-catalog`(모델별 성격) ③ 사용자에게 "이 모델 공식 가이드는 아직 연결 전" 이라고 한 줄 알린다.
