# 앱 모델 → 공식 프롬프트 가이드

자동 생성 — 저장소의 `sync/sync.mjs` 가 매일 공식 원본(BytePlus·Google·OpenAI·HappyWan 스킬 목록과 문서)과 비교해 새로 쓴다.
손으로 고치지 말 것(바꿀 것은 `sync/sources.json`). 공식 원본에 새 가이드가 올라오면 다음 동기화 때 이 표에 저절로 붙는다.

쓰는 법은 사내 절(`seedance-prompting.md` · `image-prompting.md` — 지침 4단계)이 먼저고 거기에 모드마다 다 있다. 이 표는 그 절의 근거인 공식 원문이다 —
예시를 더 보거나 새 기능을 확인할 때 앱 모델 ID 에 왼쪽 글자(정규식)가 들어가는 줄의 가이드를 `freewill_guide("<topic>")` 로 받는다(길면 part 이어서). 사내 절과 다르면 새로 바뀐 것일 수 있으니 한도는 앱 설명서로 확인한다.

★ = 사내 절을 맞춘 뒤 공식이 바뀌었다 — 사내 절 다음에 이것도 읽고, 다른 곳은 앱 규칙 안에서 공식 쪽으로.

| 앱 모델 ID 에 이게 들어가면 | 가이드 (topic) | 만든 곳 | 쓰는 부분 | 건너뛰는 부분 | 버전 · 반영일 |
|---|---|---|---|---|---|
| `seedance-2-5` | `official:sd25-pe/<앱 mode>` — `text_to_video` · `image_to_video_first` · `image_to_video_first_last` · `multimodal_reference` · `edit_video` · `extend_video` (그 모드에 필요한 절만) · 전체 `official:sd25-pe` | BytePlus 공식 스킬 | 모드별 topic(공통 원칙 + 그 모드 템플릿만). 모드가 정해지지 않았으면 전체 | "Self-update before triggering" | 0.1.1 · 2026-10-02 |
| `seedance-2-0` | `official:sd2-pe` | BytePlus 공식 스킬 | 전체 | — | #301a03be · 2026-10-02 |
| `gemini-omni` | `official:gemini-omni-flash-api` | Google 공식 스킬 | "Prompting Gemini Omni Flash" 이하 | SDK·스크립트·업로드·의존성 | #a63f49aa · 2026-12-07 |
| `happywan` | `official:happywan-pe-en` | HappyWan(알리바바) 공식 스킬 | 모드별 쓰는 법은 seedance-prompting 13절에 다 있다 — 긴 완성 예 · 설정표 · 레퍼런스 한도를 더 볼 때 | 스킬 갱신 안내(npx), 본문을 사용자 언어로(사내는 영어 본문), @Image1 표기(앱은 [Image 1]), 길이 · 비율 · 해상도(앱 설정) | #9ccea54f · 2026-12-08 |
| `kling-4` · `kling-v4` · `kling-video-v4` | `official:kling-ai-generate-video` | Kling(공식 Claude 플러그인 · MIT) 공식 스킬 | 움직임 · 카메라 · 여러 컷 · 화면 글자 어휘와 장면 꼴(references) — 모드별 쓰는 법은 seedance-prompting 15절에 다 있다 | MCP 도구 · 로그인 · 크레딧 · 제출 절차(생성은 앱이 한다 — 절대 하지 말 것 4), 모델 ID · 인자 이름, 기본값 '4.5 Preview · 30초' | #db07d1c3 · 2026-12-28 |
| `gpt-image` | `official:gpt-image` | OpenAI 공식 문서(원문에서 바로) | 맨 앞 2.6 절 — 모델 고르기 · complexity · 프롬프트 기본 · 만들기·편집·여러 턴 예시. 뒤의 2.5 · 2 절은 그 모델일 때만 | 코드 예시(SDK) | #80a8926b · 2026-12-30 |
| `seedream` | `official:seedream` | BytePlus 공식 문서(원문에서 바로) | 일반 원칙 · 새로 그리기 · 편집 · 레퍼런스 · 여러 장(본문은 4.5 · 4.0 기준, 쓰는 순서는 5.x 도 같다) | — | #12cb9b77 · 2026-12-16 |
| `seedream-5-` | `official:seedream-edit` | BytePlus 공식 문서(원문에서 바로) | 5.0 · 5.5 좌표로 고치기 — <point> · <bbox> | 화면 만드는 코드 | #a4a70ec1 · 2026-12-30 ★ |
| `seedream-5-5` | `official:seedream-5-5` | BytePlus 공식 문서(원문에서 바로) | 5.5 에서 달라진 것 — 이어 고치기(바꿀 것 · 지킬 것), 투명 배경(RGBA) · 오려 내기 예시. 일반 원칙은 official:seedream | 레이어 분해 · OCR(앱에 없음), SDK 예시 | #9391c5a7 · 2026-12-28 |
| `gemini-.*image` · `nano-banana` | `official:nano-banana` | Google 공식 문서 | 모델 고르기 · 기능별 쓰는 법(여러 장 · 부분 고치기 · 투명) · 만들기·편집 템플릿과 예시 · Best practices · Limitations | 검색 그라운딩 예시(우리 앱에 검색 없음) · 코드 탭 — 8K 는 사용자가 말할 때만(앱 시작 4K) | #f89912b4 · 2026-12-25 |
| `veo` | `official:veo` | Google 공식 문서 | 전체 | — | #30e30850 · 2026-12-15 |
| `gemini-omni` | `official:gemini-omni-docs` | Google 공식 문서 | 한계 · 프롬프트 쓰는 법. seedance-prompting 19절과 같이 | 코드 · 꼬리표(앱이 붙인다) | #f7939967 · 2026-12-25 |
| `flux-.*image` | `official:flux-image` | Black Forest Labs 공식 문서(원문에서 바로) | 프롬프트 짜기 — 종류 · 주제 · 장소 · 카메라 · 빛 · 색 · 효과(FLUX 3 기준). image-prompting 11절과 같이 | 코드 | #bfd35aa4 · 2026-12-25 |
| `flux-.*image` | `official:flux-image-text` | Black Forest Labs 공식 문서(원문에서 바로) | 그림 속 글자 · 색 코드 · 화풍 · 빛 | 코드 | #55f2eea6 · 2026-12-25 |
| `flux-.*image` | `official:flux-image-edit` | Black Forest Labs 공식 문서(원문에서 바로) | 그림 한 장 고치기 — 종류별 | 코드 | #1c510e99 · 2026-12-25 |
| `flux-.*image` | `official:flux-image-layout` | Black Forest Labs 공식 문서(원문에서 바로) | 상자로 자리 잡기 · 옮기기 · 바꾸기 · 빼기 | 코드 | #b170b037 · 2026-12-25 |
| `flux-.*image` | `official:flux-image-refs` | Black Forest Labs 공식 문서(원문에서 바로) | 레퍼런스 여러 장 — 역할 · 합치기 | 코드 | #5c9be8e2 · 2026-12-25 |
| `flux-.*video` | `official:flux-video` | Black Forest Labs 공식 문서(원문에서 바로) | 영상 틀 — 한 줄 · 칸 · 시간표 · 여섯 칸. seedance-prompting 17절과 같이 | API | #2683be26 · 2026-12-25 |
| `flux-.*video` | `official:flux-video-image` | Black Forest Labs 공식 문서(원문에서 바로) | 그림으로 시작 — 첫 프레임 · 첫·끝 프레임 · 중간 키프레임(FLUX 3) | API | #56d3f6be · 2026-12-25 |
| `flux-.*video` | `official:flux-video-refs` | Black Forest Labs 공식 문서(원문에서 바로) | 레퍼런스 역할 · 동작 옮기기 · 목소리 · 편집(3.1) | API | #9339d037 · 2026-12-25 |
| `flux-.*video` | `official:flux-video-audio` | Black Forest Labs 공식 문서(원문에서 바로) | 대사 · 내레이션 · 소리 | API | #8eb1ef5e · 2026-12-25 |
| `flux-.*video` | `official:flux-video-edit` | Black Forest Labs 공식 문서(원문에서 바로) | 영상 고치기 · 블록아웃 → 완성 | API | #9efe15ea · 2026-12-25 |
| `recraft` | `official:recraft` | Recraft 공식 문서(원문에서 바로) | 전체 → 부분 순서, 벡터 · 로고 6요소, 포스터 글자, 일러스트 — 만들 것에 맞는 절만. image-prompting 12절과 같이 | 앱 화면 안내 | #a1b57d04 · 2026-12-25 |
| `ideogram` | `official:ideogram` | Ideogram 공식 문서(원문에서 바로) | 프롬프트 8부분과 순서 · 길이. image-prompting 13절과 같이 | Ideogram 웹 화면 안내 | #165a3f68 · 2026-12-25 |
| `ideogram` | `official:ideogram-text` | Ideogram 공식 문서(원문에서 바로) | 글자 넣기 — 따옴표 · 앞쪽에 · 자리 · 짧게, 한계(영어 밖 글자) | Studio 편집 | #288fe205 · 2026-12-25 |
| `ideogram` | `official:ideogram-json` | Ideogram 공식 문서(원문에서 바로) | JSON 프롬프트 — 포스터 · 정해진 색 · 글자 자리를 좌표로 잡을 때만 | Ideogram 웹 화면 안내 | #42e069a5 · 2026-12-25 |
| `muse-image` | `official:muse-image` | Meta 공식 문서(원문에서 바로) | 레퍼런스에서 가져올 것 이름 붙이기 · 사실은 먼저 찾아 적기 · 실사(노출 · 물리 관계). image-prompting 14절과 같이 | API 호출 · GIF 조립 — @Image1 은 앱 표기 [Image 1] 로 | #38d7a663 · 2026-12-25 |
| `muse-video` | `official:muse-video` | Meta 공식 문서(원문에서 바로) | 모드별 쓰는 법 · 증상표. seedance-prompting 18절과 같이 | API | #5463dc6a · 2026-12-25 |
| `minimax` | `official:minimax-video` | MiniMax 공식 문서(원문에서 바로) | 모드 · 입력 한도 · 소리 켜기(카메라 대괄호 표시는 쓰지 않는다 — 14절) | API · Context-IR · 2K 재생성 — 앱이 쓰지 않는다 | #d8ce8da0 · 2026-12-17 |
| `minimax` | `official:minimax-video-prompts` | MiniMax 공식 문서(원문에서 바로) | 쓰임별 짧은 공식 예시 — 그대로 보내지 말고 14절 구조(h3-prompt-writing)로 | 결과 영상 · 체험 링크 | #64426d17 · 2026-12-14 |
| `kling-4.0` · `kling-v4.0` · `kling-video-v4.0` | `official:kling-video` | Kling 공식 문서(원문에서 바로) | 4.0 공식 설명 — 작업 종류 · 한도 · 기능별 쓰는 법 · 프롬프트 쓰는 법. seedance-prompting 15절과 같이 | API · 워터마크 — 앱이 한다 | #3dda8113 · 2026-12-25 |
| `kling-4.0` · `kling-v4.0` · `kling-video-v4.0` | `official:kling-video-prompts` | Kling 공식 문서(원문에서 바로) | 작업별 공식 예시 프롬프트 | API 예시 코드 · 엘리먼트 만들기 절차 | #4cecee1d · 2026-12-15 |
| `kling-4.5` · `kling-v4.5` · `kling-v45` · `kling-video-v4.5` | `official:kling-v45-preview-prompt` | Kling 공식 문서(원문에서 바로) | 4.5 Preview 공식 프롬프트 스킬 — 글 · 첫 프레임 한 장으로 쓰기, 여러 샷 나누기, 결과를 보고 한 컷만 고치기 | '프롬프트 글만 내라'는 출력 규칙 — 확인 카드 · 한국어 요약은 우리 순서대로 | #d08c5f87 · 2026-12-30 |
| `kling-4.5` · `kling-v4.5` · `kling-v45` · `kling-video-v4.5` | `official:kling-video-4-5-preview` | Kling 공식 문서(원문에서 바로) | 4.5 Preview — 프롬프트 한도 · 3~45초 · 첫끝과 여러 그림 레퍼런스(9장) · 그림 조건 · 초안 | 요청 · 응답 코드 — 앱이 한다 | #ed4e3f61 · 2026-12-30 |
| `kling-3` · `kling-v3` · `kling-video-v3` | `official:kling-video-3-omni` | Kling 공식 문서(원문에서 바로) | 3.0 Omni 프롬프트 칸 규칙(3,072자 · 여러 컷 'shot n, m, words;') · 표기 · 레퍼런스 한도 | 요청 · 응답 코드 — 앱이 한다(공식 사용 설명서 내용은 15절에 있다) | #0373d08f · 2026-12-15 |
| `kling-o1` · `kling-video-o1` | `official:kling-video-o1` | Kling 공식 문서(원문에서 바로) | O1 — 프롬프트 2,500자 · 3~10초 · 소리 · 레퍼런스 한도 | 요청 · 응답 코드 — 앱이 한다(공식 사용 설명서 내용은 15절에 있다) | #80677864 · 2026-12-15 |
| `seedance-2-6` | `official:sd25-pe/<앱 mode>` | 공식 가이드 없음 (BytePlus) | 2.6 전용 공식 프롬프트 스킬이 아직 없다(12/16 모델 페이지 · 값표, 12/19 BytePlus 2.6 · 2.5 설명 페이지 — 그 페이지는 붙이지 않고 프롬프트는 일단 2.5 처럼, 사용자 12/21). 2.6 은 2.5 를 바탕으로 한 다음 세대라 2.5 공식 스킬(sd25-pe)의 모드별 틀 + seedance-prompting 16절(2.6 에서 다른 점). BytePlus 가 sd26-pe 를 내면 감시가 자동으로 붙이고 이 줄은 빠진다 | — | — |

모델 하나에 매이지 않은 공식 가이드(작업 종류용) · 모델 계열을 못 짐작한 새 공식 가이드 — 설명을 보고 맞는 작업 · 모델이면 쓴다:

- `official:happywan-clay-render-en` (HappyWan(알리바바)) — 화이트박스(블록아웃) 예비 영상을 새로 만들 때 — 만든 영상을 쓰는 법은 seedance-prompting 13절 — 0.7.1 · 2026-12-08
- `official:ark-docs-reader` (BytePlus) — #e0b68cef · 2026-12-05
- `official:seed-audio-1-5-pe` (BytePlus) — 0.0.2 · 2026-12-25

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
