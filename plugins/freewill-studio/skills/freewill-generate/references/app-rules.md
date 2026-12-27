# 앱 규칙 스냅샷

> **마지막 수단.** 규칙은 이 PC 의 앱에서 읽는 게 원칙이다 — `scripts/read-local-apps.mjs` (또는 앱 MCP 도구).
> 그걸 못 돌리는 환경(Cowork·웹)에서만 이 표를 쓴다. 사용자가 말한 모델이나 값이 여기 없으면 지어내지 말고
> 앱 화면을 확인해 달라고 할 것.
>
> **모델 표 · 계열 SOTA 줄은 자동** — `sync/sync.mjs` 가 매일 두 앱의 GitHub 코드(나노바나나 `static/app.js` 의 `MODEL_SPECS` ·
> `SOTA_MODELS`, 시댄스 `src/store.ts` 의 `MODELS`)에서 다시 쓴다(사용자 11/17). 그 밖의 글(주의 · 키 · 모드별 규칙)은 사람이 쓴 것 —
> 나노바나나 `v2026-11-1702`, 시댄스 `26.11.601` 기준.

## 나노바나나 (이미지)

공통: 한 번에 **1~10장**. 비율에 `auto` 가 있다 (레퍼런스나 모델이 정함).

부르는 이름 (구글 이름 → 앱 모델 ID): Nano Banana Pro = `gemini-3-pro-image` · Nano Banana 3 = `gemini-nano-banana-3` · Nano Banana 2.1 = `gemini-nano-banana-2.1` ·
Nano Banana 2 = `gemini-3.1-flash-image` · Nano Banana 2 Lite = `gemini-3.1-flash-lite-image` · Nano Banana = `gemini-2.5-flash-image`.

구글은 새 작업에 Nano Banana 3 을 권한다 — 우리 추천은 추천표(models.json). 2.1 은 2 의 후속. Lite 는 테스트 · 룩 확인용.

**계열 SOTA(그 계열에서 가장 좋은 모델 — 앱이 켜져 있으면 `read-local-apps` 표가 우선. 기본 추천은 추천표(models.json)의 sota 1순위가 먼저라 별표와 다를 수 있다 — 12/21 시댄스 · Nano Banana 는 새 그림이 `gemini-3-pro-image`, 고치기 · 누끼만 `gemini-nano-banana-3`)**:
<!-- AUTO:sota — sync/sync.mjs 가 매일 앱 코드(SOTA_MODELS 별표 · 모델 이름)에서 다시 쓴다. 손으로 고치지 말 것 -->
Nano Banana `gemini-nano-banana-3`(빠른 것 `gemini-3.1-flash-image` · 가장 가벼운 것 `gemini-3.1-flash-lite-image`) · Seedream `seedream-5-5-261028`(빠른 것 `seedream-5-0-flash-260915`) · GPT Image `gpt-image-2.6-sunburst`(빠른 것 `gpt-image-2.6-flare`) · FLUX `flux-3.1-image` · Recraft `recraftv4_1_pro` · Ideogram `ideogram-4-6` · Muse Image `muse-image-2.0` · Seedance `dreamina-seedance-2-6-261215`(빠른 것 `dreamina-seedance-2-5-flash-261115` · 가장 가벼운 것 `dreamina-seedance-2-0-mini-260615`) · Gemini Omni `gemini-omni-1.2-flash` · HappyWan `happywan`(빠른 것 `happywan-prime`) · MiniMax `MiniMax-H3`(빠른 것 `MiniMax-H3-Highspeed`) · Kling `kling-3.0` · FLUX `flux-3.1-video`(빠른 것 `flux-3.1-video-fast`) · Muse Video `muse-video-2.0`
<!-- /AUTO:sota -->

<!-- AUTO:nanobanana-models — sync/sync.mjs 가 매일 나노바나나 앱 코드(static/app.js 의 MODEL_SPECS)에서 다시 쓴다. 손으로 고치지 말 것 -->
★ = 앱이 고른 계열 SOTA(모델 메뉴 별표). 괄호 = 앱 화면의 시작값. 앱 설명은 앱 코드의 글 그대로.

| 모델 ID | 해상도 (기본) | 품질 (기본) | 레퍼런스 | 그 밖 | 앱 설명 |
|---|---|---|---|---|---|
| `gemini-2.5-flash-image` | 1K (1K) | — | 최대 3장 | — | 10 RPM limit — auto-throttled to ~8 RPM |
| `gemini-3-pro-image` | 1K / 2K / 4K (2K) | — | 최대 14장 | — | 10 RPM limit — auto-throttled to ~8 RPM |
| `gemini-3.1-flash-image` | 512px / 1K / 2K / 4K (2K) | — | 최대 14장 | — | 10 RPM limit — auto-throttled to ~8 RPM |
| `gemini-nano-banana-3` ★ | 1K / 2K / 4K / 8K (4K) | — | 최대 14장 | 배경(투명) | Nano Banana 3 — thinking high, up to 8K (8K can take minutes). 10 RPM limit — auto-throttled to ~8 RPM |
| `gemini-nano-banana-2.1` | 1K / 2K / 4K (2K) | — | 최대 14장 | — | Nano Banana 2.1 — thinking high. 10 RPM limit — auto-throttled to ~8 RPM |
| `gemini-3.1-flash-lite-image` | 1K (1K) | — | 최대 14장 | — | Lite — thinking high, low-cost. 1K only (2K/4K unsupported). |
| `seedream-5-5-261028` ★ | 1K / 1.5K / 2K / 4K (4K) | — | 최대 10장 | 배경(투명) | BytePlus Seedream 5.5 - more realistic, steadier edits. 1K/1.5K/2K/4K (4K = 3840x2160 at 16:9), png. Can return a transparent background. |
| `seedream-5-0-pro-260628` | 1K / 1.5K / 2K (2K) | — | 최대 10장 | — | BytePlus Seedream 5.0 Pro - high precision. 1K/1.5K/2K, png. 1.5K costs the same as 1K. |
| `seedream-5-0-flash-260915` | 1K / 1.5K / 2K (2K) | — | 최대 10장 | — | BytePlus Seedream 5.0 Flash - faster and cheaper than Pro. 1K/1.5K/2K, png. |
| `seedream-4-5-251128` | 2K / 4K (2K) | — | 최대 14장 | — | BytePlus Seedream 4.5 - jpeg. 2K/4K. |
| `gpt-image-2` | 1K / 2K / 4K (1K) | low / medium / high / auto (high) | 최대 16장 | — | OpenAI Image API — generation may take up to ~2 min. |
| `gpt-image-2.5-flare` | 1K / 2K / 4K (1K) | low / medium / high / xhigh / max / auto (max) | 최대 16장 | 배경(투명) | GPT Image 2.5 Fast — quick everyday generation. Starts at max quality. |
| `gpt-image-2.5-sunburst` | 1K / 2K / 4K (1K) | low / medium / high / xhigh / max / auto (max) | 최대 16장 | 배경(투명) | GPT Image 2.5 Heavy — editing precision. Starts at max quality. |
| `gpt-image-2.6-flare` | 1K / 2K / 4K (1K) | low / medium / high / xhigh / max / auto (max) | 최대 16장 | 배경(투명), complexity low / medium / high, GIF · SVG | GPT Image 2.6 Fast — quick iteration. Starts at max quality. |
| `gpt-image-2.6-sunburst` ★ | 1K / 2K / 4K (1K) | low / medium / high / xhigh / max / auto (max) | 최대 16장 | 배경(투명), complexity low / medium / high, GIF · SVG | GPT Image 2.6 Heavy — detailed visual work. Starts at max quality. |
| `flux-3.1-image` ★ | 1K / 2K / 4K (2K) | fast / quality (quality) | 최대 10장 | 원본 크기(source), grounding | FLUX 3.1 Image — 4K까지, 레퍼런스 10장. fast는 빠르고 싸고, quality는 더 꼼꼼해요. |
| `recraftv4_1` | 1K (1K) | — | 최대 10장 | colors · background_color · style_match | Recraft V4.1 — 디자인·일러스트용, 1K. 쓸 색을 정해 줄 수 있어요. |
| `recraftv4_1_pro` ★ | 2K (2K) | — | 최대 10장 | colors · background_color · style_match | Recraft V4.1 Pro — 디자인·일러스트용, 2K. 쓸 색을 정해 줄 수 있어요. |
| `recraftv4_1_vector` | SVG (SVG) | — | 최대 10장 | colors · background_color · style_match | Recraft V4.1 Vector — 크기를 키워도 깨지지 않는 SVG 파일로 나와요. |
| `recraftv4_1_pro_vector` | SVG (SVG) | — | 최대 10장 | colors · background_color · style_match | Recraft V4.1 Pro Vector — 더 정교한 SVG 파일로 나와요. |
| `ideogram-4-6` ★ | 1K / 2K / 4K (2K) | low / medium / high (high) | 최대 5장 | 배경(투명), 원본 크기(source), magic_prompt | Ideogram 4.6 — 글자가 들어가는 포스터·로고용, 4K까지. 배경을 투명하게 받을 수 있어요. |
| `muse-image-2.0` ★ | 1K / 2K (2K) | — | 최대 10장 | — | Muse Image 2 — 2K까지, 1K와 2K 값이 같아요. Auto는 레퍼런스가 없으면 크기도 모델이 정해요. |

비율:

- `gemini-2.5-flash-image` · `gemini-3-pro-image`: auto, 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9
- `gemini-3.1-flash-image` · `gemini-nano-banana-3` · `gemini-nano-banana-2.1` · `gemini-3.1-flash-lite-image`: auto, 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9, 1:4, 4:1, 1:8, 8:1
- `seedream-5-5-261028` · `seedream-5-0-pro-260628` · `seedream-5-0-flash-260915` · `seedream-4-5-251128`: auto, 1:1, 4:3, 3:4, 16:9, 9:16, 3:2, 2:3, 21:9, custom
- `gpt-image-2` · `gpt-image-2.5-flare` · `gpt-image-2.5-sunburst` · `gpt-image-2.6-flare` · `gpt-image-2.6-sunburst`: auto, 1:1, 3:2, 2:3, 4:3, 3:4, 4:5, 5:4, 16:9, 9:16, 21:9, 9:21, 3:1, 1:3, custom
- `flux-3.1-image`: auto, 1:1, 3:2, 2:3, 4:3, 3:4, 4:5, 5:4, 16:9, 9:16, 21:9, 9:21, 2:1, 1:2, 7:5, 5:7, custom
- `recraftv4_1` · `recraftv4_1_pro` · `recraftv4_1_vector` · `recraftv4_1_pro_vector`: auto, 1:1, 3:2, 2:3, 4:3, 3:4, 4:5, 5:4, 16:9, 9:16, 2:1, 1:2, 14:10, 10:14, 6:10
- `ideogram-4-6` · `muse-image-2.0`: auto, 1:1, 3:2, 2:3, 4:3, 3:4, 4:5, 5:4, 16:9, 9:16, 21:9, 9:21, 2:1, 1:2, custom
<!-- /AUTO:nanobanana-models -->

모델별 주의:

- **비운 칸** — 위 표의 괄호는 앱 화면의 시작값이다. MCP 는 앱 탭 · 모델 설정을 안 따른다(사용자 11/5): 모델은 꼭 적고, 해상도는 **위 표의 괄호가 아니다** — FLUX · Ideogram · Muse 는 2K, 나노바나나 3 은 4K(8K 는 사용자가 말할 때만), 그 밖은 맨 위다. **GPT 를 비우면 1K 가 아니라 4K · max, `gemini-3-pro-image` 도 2K 가 아니라 4K 로 나간다** — 해상도와 품질은 늘 적는다. 품질은 맨 위, 비율은 GPT 1:1 · 그 밖 auto(레퍼런스가 있으면 그 비율), 1장. `dry-run` 줄에 나온 값이 그대로 나가고, 앱이 거절할 값은 한 장도 나가기 전에 멈춘다.

- **GPT**: `[Image N]` 태그가 안 먹는다 — 레퍼런스는 프롬프트에서 말로 설명한다. `auto` 비율은 1번 레퍼런스 비율을 따르고, 레퍼런스가 없으면 크기를 OpenAI 가 정해 해상도가 무시된다(비율을 비우면 1:1). 2K 의 16:9 는 2048×1152 로 다른 비율보다 작다 — 큰 가로가 필요하면 4K.
  gpt-image-2 는 품질이 high 까지 (max 를 보내면 오류). 4K·max 는 장당 1~2분.
- **GPT Image 2.6** (앱 `v2026-11-0501`~): 크기 규칙 · 품질 사다리 · 투명 배경 · 레퍼런스 16장 · 단가는 2.5 와 같다.
  토큰은 high 이상이면 2.5 와 같고 low · medium 은 3~4배(1024² low 823 vs 196, medium 1,449 vs 439). 4K max 실측 Flare 약 40초 · Sunburst 약 100초.
  `complexity` low / medium / high(요금 같음)는 2.6 전용 — 2.5 · gpt-image-2 에 적으면 스크립트가 멈춘다. 안 적으면 high.
  한 곳만 고치는 편집은 low 부터(high 는 시키지 않은 곳까지 바꿀 수 있다), 글자 · 복잡한 구도는 high(`image-prompting.md` 1절).
  GIF · SVG(`output_format`, 앱 `v2026-11-0502`~)도 2.6 전용 — 시켰을 때만, `image-prompting.md` 9절. SVG 는 레퍼런스 불가.
- **Seedream**: 레퍼런스는 프롬프트에서 `Image 1`, `Image 2` 처럼 넣은 순서대로 부르고 그림마다 역할을 적는다(5.5 공식 가이드 — `image-prompting.md` 10절).
- **Seedream 5.5** (앱 `v2026-11-1702`~, BytePlus 얼리 액세스): 레퍼런스는 5.0 Pro 와 같다. 해상도 1K / 1.5K / 2K / **4K**(앱 `v2026-11-2701`~ — 16:9 면 3840x2160,
  비율마다 앱이 정확한 픽셀로 보낸다) · 앱 기본이 4K(맨 위). 그 전 앱은 2K 까지 — 이 PC 앱의 표(`read-local-apps`)가 정답.
  투명 배경은 GPT 2.5 · 2.6 과 같은 설정 `openai_bg_transparent`(앱 이름 그대로) — 시켰을 때만. 글로만도, 레퍼런스 10장에서 오려 내기도 된다(5.0 은 알파 있는 PNG 1장만).
  공식대로 프롬프트에도 떨어진 대상 + 투명 배경을 적는다. 여러 번 이어 고칠 때는 투명을 끄고 넣는 그림도 알파 없는 것으로(공식 권장). 쓰는 법은 `image-prompting.md` 10절.
- **Gemini**: 분당 10회 제한 — 앱이 알아서 8회 정도로 늦춘다. 많이 뽑으면 오래 걸린다고 미리 말해 줄 것.
  레퍼런스 14장 안에서 3 · 2.1 · 3.1 Flash 는 인물 일관성 4명 · 물체 10개까지(3.1 Flash Lite 는 여러 레퍼런스에 맞지 않는다), 3 Pro 는 인물 5명 · 물체 6개 · 스타일 3장까지(구글 문서).
- **FLUX · Recraft · Ideogram · Muse**(앱 `v2026-12-2501`~ · 회사 키가 있어야 열린다 — 앱에 "키 준비 중"이면 못 쓴다): 프롬프트와 전용 칸은 `image-prompting.md` 11~14절.
  - FLUX — 전용 칸 `grounding`(off · auto · force), 레퍼런스가 있으면 `resolution: "source"`(비율은 auto 로만). 투명 배경 없음.
  - Recraft — 전용 칸 `colors` · `background_color` · `style_match`(레퍼런스가 있을 때만). 레퍼런스는 그림체로만, 짧은 변 256px 이상. 벡터 두 모델은 결과가 늘 SVG 라 `output_format` 을 적지 않는다. 1만 자까지.
  - Ideogram — 전용 칸 `magic_prompt`, 투명 배경 · `source` 가 된다. 레퍼런스 5장 · 한 장의 비율 6:1 이내. 1만 자까지.
  - Muse — 전용 칸 없음. 비율 auto 에 레퍼런스도 없으면 크기를 모델이 정한다.
- **custom 픽셀** — `"aspect": "custom"` 에 `custom_w` · `custom_h` 를 같이 적는다(예: 3824 · 1600): GPT 는 16의 배수 · 긴 변 3840 이하 · 비율 3:1 이내 · 655,360~8,294,400 픽셀.
  Seedream 은 16의 배수 · 비율 16 이내 · 5.5 921,600~8,294,400(앱 `v2026-11-2701`~, 그 전 4,624,220) · 5.0 Pro · Flash 921,600~4,624,220 /
  4.5 3,686,400~16,777,216 픽셀.
  FLUX 는 한 변 177~11,600 · 0.25~16.82백만 화소 · 8:1 이내. Ideogram 은 32의 배수 · 한 변 256~8,192 · 65,536~16,777,216 픽셀 · 6:1 이내.
  Muse 는 배수 제한 없음(픽셀 한도만 16 단위로 올려 센다) · 한 변 256~4,288 · 262,144~4,608,000 픽셀 · 4:1 이내. Recraft 는 custom 이 없다.
  벗어나면 앱이 말없이 크기를 고친다(GPT 640x480 → 816x816 처럼 모양까지 바뀐다). `"aspect": "custom"` 없이 적은 크기는 안 쓰이므로 스크립트가 멈춘다.

## 시댄스 (영상)

> **시댄스 26.10.304 이상이 켜져 있으면 이 절 대신 앱이 직접 낸 사용 설명서를 쓴다** (프리윌 도구가 있으면 쓸 모델만 `freewill_models(model)` — 설명서를 통째로 받지 않는다. 없으면 `send-to-seedance.mjs --manual`
> 또는 `read-local-apps.mjs`). 앱 코드에서 자동으로 만들어져 늘 그 PC 의 앱과 같고, 보낼 때 그 버전을 `manual` 에 적는다.
> 아래는 앱이 꺼져 있거나 옛 버전일 때, 또는 PC 밖(웹)에서 프롬프트만 정리할 때 쓰는 사본이다.
>
> **개인판(Freewill Seedance Personal — 본인 키로 쓰는 공개 배포판, 주황 아이콘)은 MCP 대상이 아니다** — 스크립트가 알아보고 멈춘다. 회사판을 켜 달라고 할 것.

공통: 한 번에 **1~3개** (기본 1). 비율: adaptive, 21:9, 16:9, 4:3, 1:1, 3:4, 9:16.
**프로젝트마다 쓸 수 있는 모델이 다르다** (크레딧 시트 권한 — 권한 없는 모델은 앱이 막는다).

<!-- AUTO:seedance-models — sync/sync.mjs 가 매일 시댄스 앱 코드(src/store.ts 의 MODELS, 고를 수 있는 모델만)에서 다시 쓴다. 손으로 고치지 말 것 -->
| 모델 ID | 이름 | 길이 | 해상도 | 초안 | 레퍼런스 상한 (이미지/영상/오디오) | 공식 가이드 |
|---|---|---|---|---|---|---|
| `happywan-prime` | HappyWan Prime | 2~45초 | 480p / 720p / 1080p / 4k | — | 50 / 10 / 10 | — |
| `happywan` | HappyWan | 2~45초 | 480p / 720p / 1080p | — | 50 / 10 / 10 | — |
| `MiniMax-H3` | MiniMax H3 | 4~15초 | 768p / 2k | — | 9 / 3 / 3 | — |
| `MiniMax-H3-Highspeed` | MiniMax H3 Highspeed | 4~15초 | 480p / 768p | — | 9 / 3 / 3 | — |
| `kling-3.0` | Kling 3.0 | 3~15초 | 720p / 1080p / 4k | — | 2 / 0 / 0 | — |
| `kling-3.0-omni` | Kling 3.0 Omni | 3~15초 | 720p / 1080p / 4k | — | 7 / 1 / 0 | — |
| `flux-3.1-video` | FLUX 3.1 Video | 5~20초 | 720p / 1080p / 2k / 4k | — | 8 / 8 / 8 | — |
| `flux-3.1-video-fast` | FLUX 3.1 Video Fast | 5~20초 | 720p / 1080p / 2k / 4k | — | 8 / 8 / 8 | — |
| `muse-video-2.0` | Muse Video 2 | 4~30초 | 720p | — | 20 / 5 / 5 | — |
| `dreamina-seedance-2-6-261215` | Seedance 2.6 | 4~30초 | 720p / 1080p / 4k | — | 30 / 10 / 10 | `official:sd25-pe` |
| `dreamina-seedance-2-5-260628` | Seedance 2.5 | 4~30초 | 480p / 720p / 1080p / 4k | 있음(480p → 본편) | 30 / 10 / 10 | `official:sd25-pe` |
| `dreamina-seedance-2-5-flash-261115` | Seedance 2.5 Flash | 4~30초 | 480p / 720p | — | 10 / 5 / 5 | `official:sd25-pe` |
| `dreamina-seedance-2-0-260128` | Seedance 2.0 | 4~15초 | 480p / 720p / 1080p / 4k | — | 9 / 3 / 3 | `official:sd2-pe` |
| `dreamina-seedance-2-0-fast-260128` | Seedance 2.0 Fast | 4~15초 | 480p / 720p | — | 9 / 3 / 3 | `official:sd2-pe` |
| `dreamina-seedance-2-0-mini-260615` | Seedance 2.0 Mini | 4~15초 | 480p / 720p | — | 9 / 3 / 3 | `official:sd2-pe` |
| `gemini-omni-1.2-flash` | Gemini Omni 1.2 Flash | 3~15초 | 360p / 720p / 1080p / 4k | — | 10 / 3 / 0 | `official:gemini-omni-flash-api` |

앱이 모델마다 적어 둔 사용법(앱 코드 `notes` 그대로):

- `happywan-prime` — HappyWan 의 빠른 판 — 기능은 같고 생성 값이 약 1.4배(넣은 영상 값은 더 싸다). 급할 때만. 4K 는 이 모델만(누구나 — 4K 권한 없음). 4K 는 mp4(H.265 10비트)로만 나오고, dynamic_range "hdr" 로 HDR 을 고를 수 있다(4K 에서만 · 기본 sdr · 값이 조금 더 든다). 4K 의 글→영상 · 레퍼런스는 비율 "DCI"(17:9 · 4096×2160)도 된다 — 4K 의 16:9 가 곧 UHD(3840×2160). 첫(끝) 프레임 · 편집 · 연장에는 DCI 가 없다. 팀에 HappyWan 키가 있을 때만 보인다. 회사 전체 동시 한도를 같이 쓴다(넘치면 대기열).
- `happywan` — 알리바바 모델 — 팀에 HappyWan 키가 있을 때만 보인다. 길이 2~45초(또는 -1 자동), 480p · 720p · 1080p. 회사 전체에서 동시에 5개까지 돈다 — 넘치면 실패가 아니라 대기열(queued)이다. 6~15분 걸리는 게 보통이니 다시 보내지 말 것. 편집은 비율 adaptive · 길이 -1 로만, 연장은 영상만 받는다. 프롬프트에서 레퍼런스는 Image 1 · Video 1 · Audio 1 처럼 부른다. BytePlus 에셋(asset://) · 실사 얼굴 자동 인증은 없다 — 사진 · 영상은 원본 그대로 보낸다.
- `MiniMax-H3` — MiniMax 모델 — 팀에 MiniMax 키가 있을 때만 보인다(개인판은 내 키, 또는 Atlas Cloud 길). 길이 4~15초(자동 없음), 768p · 2k(480p 는 Highspeed). 소리 켬/끔. 글→영상은 비율을 꼭 고른다(adaptive 안 됨). 첫 프레임 · 첫+끝 프레임은 비율이 사진을 따른다(adaptive 고정). 레퍼런스는 이미지 9 · 영상 3 · 오디오 3, 모두 합쳐 12개까지 · 영상 · 오디오는 각 2~15초 · 합계 15초. 프레임과 레퍼런스는 한 요청에 못 섞는다. 편집 · 연장 · 초안 · 마지막 프레임 반환은 없다. 프롬프트에서 레퍼런스는 [Image 1] · [Video 1] · [Audio 1] 처럼 쓰면 보낼 때 reference image 1 · reference video 1 · reference audio 1 로 바뀐다. BytePlus 에셋(asset://) · 실사 얼굴 자동 인증은 없다 — 사진 · 영상은 원본 그대로 보낸다. 생성 중(running)인 작업은 취소할 수 없다(대기 중만).
- `MiniMax-H3-Highspeed` — MiniMax H3 의 빠른 판 — 기능은 같고 해상도는 480p · 768p 까지(2k 없음). 같은 해상도면 H3 보다 싸다(768p 기준 약 3/4). 팀에 MiniMax 키가 있을 때만 보인다. 동시 30개 한도(계정)를 H3 와 같이 쓴다.
- `kling-3.0` — Kling 3.0 — 글→영상 · 첫(+끝) 프레임만. 팀에 Kling 키가 있을 때만 보인다(개인판은 내 키). 720p · 1080p · 4k · 길이 3~15초(자동 없음) · 비율 16:9 · 9:16 · 1:1 · 프롬프트 3072자. 소리는 audio_mode native(켬) · off(끔, 기본) · 멀티샷 multi_shot(기본 켜짐) — 켜 두면 프롬프트에 "shot 1, 3, …; shot 2, 2, …;" 처럼 컷(1~6개 · 초 합 = 전체 길이)을 적을 수 있다.
- `kling-3.0-omni` — Kling 3.0 의 레퍼런스 · 편집 판 — 글→영상은 없다. 720p · 1080p · 4k · 길이 3~15초(자동 없음) · 레퍼런스는 비율을 꼭 고른다(16:9 · 9:16 · 1:1). 레퍼런스: 사진 7(영상을 넣으면 4) · 영상 1(3~15.5초). 영상을 넣으면 소리는 없음(off)만 · 멀티샷은 켜짐만. 편집: 영상 1개 · 소리는 off 또는 original(원본 유지) · 멀티샷 없음. 프롬프트의 [Image 1] · [Video 1] 은 보낼 때 @image_01 · @video_1 로 바뀐다. 생성 중 취소는 없다(Kling 에 취소 API 가 없음). BytePlus 에셋(asset://) · 실사 얼굴 자동 인증은 없다 — 사진 · 영상은 원본 그대로 보낸다.
- `flux-3.1-video` — Black Forest Labs 모델 — FLUX 키가 있을 때만 보인다. 길이 5~20초(자동 없음), 720p · 1080p · 2k · 4k. 소리는 늘 들어간다(끄기 없음). 모드는 글→영상 · 첫 프레임 · 레퍼런스 · 편집 — 끝 프레임 · 연장 · 초안은 없다. 레퍼런스는 이미지 · 영상 · 오디오를 합쳐 8개(편집도 원본 영상까지 합쳐 8개). 사진 20MB · 영상 50MB · 영상 · 오디오는 하나에 20초까지. 편집은 영상 하나를 원본 길이(5~20초 정수로 맞춤) · 원본 비율로 고친다. 프롬프트에 무엇을 바꾸고 무엇을 그대로 둘지 같이 적는다("Keep video 1's camera and timing unchanged. Replace …"). 프롬프트에서 레퍼런스는 [Image 1] · [Video 1] · [Audio 1] 처럼 쓰면 보낼 때 image 1 · video 1 · audio 1 로 바뀐다. 하나하나 무엇에 쓰는지(인물 · 장소 · 움직임 · 음악)를 적어 준다. 생성 중 취소는 없다. BytePlus 에셋(asset://) · 실사 얼굴 자동 인증은 없다 — 사진 · 영상은 원본 그대로 보낸다. 만 18세 미만 인물의 사진 · 영상은 넣지 않는다(BFL 약관).
- `flux-3.1-video-fast` — FLUX 3.1 Video 의 빠른 판 — 기능 · 해상도 · 길이가 같고 조금 싸다. 시안 · 프롬프트 다듬기는 이쪽, 최종본 · 레퍼런스가 많은 장면은 FLUX 3.1 Video. FLUX 키가 있을 때만 보인다. 나머지 규칙은 FLUX 3.1 Video 와 같다.
- `muse-video-2.0` — Meta 모델 — Meta 키가 있을 때만 보인다. 720p 하나 · 길이 4~30초(자동 없음) · 비율 16:9 · 9:16 · 4:3 · 3:4 · 1:1 · 21:9(adaptive 없음). 소리는 늘 들어간다(끄기 없음). 모드는 글→영상 · 레퍼런스 · 편집 · 이어 만들기 — 첫 · 끝 프레임은 없다. 첫 장면을 정하려면 레퍼런스 모드에 사진을 넣고 프롬프트에 "The shot opens on [Image 1]." 처럼 적는다. 레퍼런스: 이미지 20 · 영상 5 · 오디오 5. 넣는 영상은 하나 4초 이상 · 모두 합쳐 30초까지 · 비율은 위 여섯 가운데 하나여야 한다(크기 · 24fps 는 앱이 맞춰 보낸다). 편집은 영상 하나를 원본 길이(4~30초 정수로 맞춤) · 원본 비율로 고친다. 소리는 새로 만들어진다 — 원본 소리를 두려면 프롬프트 끝에 "Keep [Video 1]'s original audio unchanged." 를 적는다. 이어 만들기는 앞 영상의 마지막 장면에서 이어지는 새 부분만 만든다 — 결과에 앞 영상은 들어 있지 않다. 고른 길이가 새로 만드는 길이다. 앞 영상은 프롬프트에서 [Video 1](보낼 때 the previous video)로 부른다. 이 모드에서는 "오디오를 그대로 쓰라" 는 말이 실패한다. 프롬프트의 [Image 1] · [Video 1] · [Audio 1] 은 보낼 때 @Image1 · @Video1 · @Audio1 로 바뀐다. 넣지 않은 번호를 부르면 거절된다. 유명인 · 유명 캐릭터는 막힌다. 생성 중 취소는 없다. BytePlus 에셋(asset://) · 실사 얼굴 자동 인증은 없다.
- `dreamina-seedance-2-6-261215` — 2.5 의 다음 판 — 빠른 움직임 · 화질 · 지시 따르기가 낫다(BytePlus 소개). 30초 · 편집 · 연장 · 오디오만 레퍼런스는 2.5 와 같다. 해상도는 720p · 1080p · 4K — 480p 는 없다. 초안(draft)이 없다 — 바로 최종이다(1080p 를 볼 거면 처음부터 1080p 로). 누구나 쓴다. 4K 만 과금 프로젝트에 4K 권한(크레딧 시트 F열)이 있을 때 — 없으면 낮추지 않고 거절한다. 4K 는 같은 길이 1080p 의 약 1.6배 값이다.
- `dreamina-seedance-2-5-260628` — 초안(draft)이 기본 — 480p 로 먼저 보고, 고른 것만 앱 카드의 '본편' 으로 1080p(또는 4K)를 만든다(같은 시드·구도를 키운 것). 바로 최종이면 draft:false 와 해상도를 정한다. 4K 는 과금 프로젝트에 4K 권한(크레딧 시트 F열 '4K 허용', 기본 꺼짐)이 있을 때만 — 없으면 낮추지 않고 거절한다. 4K 는 같은 길이 1080p 의 약 1.6배 값이다. 1080p · 4K 는 HEVC 10-bit — mov(기본)는 4:4:4 라 일부 편집기·플레이어가 못 열고, mp4 는 4:2:0 이라 더 잘 열린다.
- `dreamina-seedance-2-5-flash-261115` — 2.5 와 같은 기능(30초 · 편집 · 연장 · 오디오만 레퍼런스)을 더 싸게 — 같은 해상도면 2.5 단가의 약 65%. 해상도는 480p · 720p 뿐(1080p 없음). 초안(draft)이 없다 — 바로 최종이다. 레퍼런스는 이미지 10 · 영상 5 · 오디오 5 까지(2.5 는 30 · 10 · 10). 2.5 보다 약 2배 빠르다(720p 5초 실측 68초 vs 142초). 카메라 연출 · 장면 짜임은 2.5 가 낫다 — 시안 · 많이 뽑기는 Flash, 1080p 최종은 2.5 초안 → 본편.
- `dreamina-seedance-2-0-260128` — 4K 는 누구나 쓸 수 있다(26.11.1801~ 권한 없음). 4K 는 HEVC 10-bit 라 코덱이 없는 PC 에서는 미리보기가 안 될 수 있다.
- `dreamina-seedance-2-0-fast-260128` — 빠른 시안용 — 1080p·4K 가 없다.
- `gemini-omni-1.2-flash` — 길이 3~15초. 첫·끝 프레임을 공식 지원한다(image_to_video 에 두 장) — 두 장이면 10초까지. 결과가 10초를 넘으면 참조 영상은 1개까지(10초 이하면 3개). 이미지는 10장까지. edit 원본은 15초까지. extend 는 한 번에 3~10초를 붙이고, 원본 + 붙일 길이가 30초까지. 360p 15초가 1분 안팎, 연장은 2분 안팎. 1080p · 4K 는 업스케일이라 더 걸린다.
<!-- /AUTO:seedance-models -->

**표의 `kling-3.0` · `kling-3.0-omni` 는 앱에서 '출시 예정'으로 잠겨 있다(12/25)** — 표에 있어도 고를 수 없다. 지금 앱 목록(`freewill_models`)에 뜰 때만 쓴다.

모드: 텍스트→영상, 이미지→영상 (첫 프레임 / 첫·끝 프레임), 레퍼런스→영상, 영상 편집 · 연장. Omni 의 연장 · 첫·끝 프레임 길이는 위 모델 메모.

꼭 지킬 것:

- **오디오 생성과 마지막 프레임 받기는 같이 못 켠다**(시댄스). 마지막 프레임을 켜면 오디오가 꺼진다 — HappyWan 은 둘 다 켜진다.
- **HappyWan 계열(알리바바, 앱 26.12.801~ · 팀에 키가 있을 때만 목록에 나옴)** — 기본 추천이 아니다(시댄스로 안 되는 것에: 31~45초 한 호흡 · 시댄스 상한을 넘는 레퍼런스 이미지(50장까지) ·
  30초 넘는 레퍼런스 영상 · 오디오 · 화이트박스 → 완성 · 녹음 립싱크 · 빈 곳이 여럿인 클립 사이 채우기 — 한 곳이면 시댄스 2.5 첫·끝). 초안 없음(바로 최종 — 480p 로 본 것을 1080p 로 다시 보내면 다른 결과), HappyWan 은 1080p 까지 · **4K 는 Prime 만(앱 26.12.2001~ — 권한 없이 · mp4 만 · 4K 에서 dynamic_range "hdr" 로 HDR · 4K 글→영상 · 레퍼런스는 비율 "DCI" 17:9 도 — 어긋난 값은 앱도 거절하고 보내기 점검이 먼저 멈춘다)**,
  회사 전체 동시 5개(넘치면 대기열 queued · 보통 6~15분 — 다시 보내지 않는다), 생성 중 앱을 24시간 넘게 끄면 결과를 잃음, BytePlus 에셋 ID 안 됨(파일 경로로 — 실사 얼굴 인증 없이 원본 그대로),
  편집은 비율 adaptive · 길이 자동, 연장은 영상만(10개). 출력 형식은 mp4(mov 는 ProRes 편집 원본 — 사용자가 콕 집었을 때만, 앱 26.12.1301). 프롬프트는 `seedance-prompting.md` 13절(공식 `official:happywan-pe-en`).
- **MiniMax 계열(MiniMax-H3 · MiniMax-H3-Highspeed — 시댄스 앱 MiniMax 판 · 팀에 MiniMax 키가 있을 때만 목록에 나옴)** — 기본 추천이 아니다(2K · 레퍼런스 오디오로 목소리 · 싸게 여러 안에).
  모드는 글→영상 · 첫 프레임 · 첫·끝 · 레퍼런스뿐(편집 · 연장 · 초안 · 마지막 프레임 없음), 길이 4~15초 정수(자동 없음), 해상도 H3 768P · 2K(480P 는 뺌, 사용자 12/14) / Highspeed 480P · 768P,
  글→영상은 비율을 꼭(adaptive 거절) · 프레임 모드는 비율이 사진을 따름, 레퍼런스 이미지 9 · 영상 3 · 오디오 3(합쳐 12, 영상 · 오디오 합계 15초) · 프레임과 섞지 못함, 프롬프트 7,000자,
  BytePlus 에셋 ID · 실사 얼굴 인증 없음, 생성 중엔 취소 못 함(대기 중만). 프롬프트는 `seedance-prompting.md` 14절(공식 `official:minimax-video` · `official:minimax-video-prompts`).
- **Seedance 2.5 는 앱 기본이 초안(Draft) 모드**다 — 초안은 **480p** 로 나간다(저장된 해상도는 그대로 둔다).
  마음에 드는 초안은 앱 카드의 '본편' 으로 1080p 를 만든다(같은 시드·구도를 키운 것). 바로 최종본이면
  `draft:false` 와 해상도를 물어서 보낸다. 초안은 2.5 만 있다(2.5 Flash 는 없음 — 바로 최종).
- **4K** (시댄스 26.11.1801~): 2.0 · Omni 4K 는 누구나. **2.5 4K 는 과금 코드에 권한이 있을 때만** — 크레딧 시트 `Project_Status` F열 '2.5 4K 허용'
  (기본 꺼짐, 앱이 1분마다 읽음). 어느 모델이 권한을 묻는지는 설명서의 `fourKNeedsGrant`. 권한이 없으면 앱도 스크립트도 **낮추지 않고 거절**한다 —
  시트에서 껐다면 그 뒤로 보내는 4K(바로 4K · 4K 본편)는 다 막힌다. 초안 → 본편은 1080p(기본) 또는 4K, 한 초안에 해상도마다 하나씩(1080p 를 본 뒤 4K 도 된다,
  따로 과금). 4K 는 계정 전체 동시 1편(넘치면 BytePlus 대기열) · 같은 길이 1080p 의 약 1.6배 값 · HEVC 10-bit(2.5 mov 는 4:4:4).
  사용자가 4K 를 말했을 때만 쓴다 — 기본은 초안 480p → 1080p 본편.
- **Seedance 2.5 에서 입력이 값을 잠그는 작업**: 영상 편집 · 연장 · 첫 프레임 · 첫·끝 프레임은 비율이 입력 기준(adaptive)으로
  고정, 영상 편집은 길이도 입력 기준. 이 값들은 묻지 말고 자동이라고 알린다. 2.5 · 2.6 출력 형식은 mov(기본) / mp4.
- 레퍼런스 영상·오디오는 공개 주소로 올라간다 — 앱이 처리한다. 사용자는 파일만 주면 된다.

### 에이전트로 보낼 때 (`send-to-seedance.mjs`, 앱 26.10.304~)

보낼 때는 앱의 설명서가 기준이고(위 안내), jobs.json 에 그 설명서 버전(`manual`)을 적는다. 앱이 업데이트돼 버전이 다르면
앱이 "업데이트됐습니다" 로 돌려보내고 스크립트가 새 설명서를 보여 준다 — 그걸로 확인 카드를 다시 보여 준 뒤 보낸다.
아래 표는 설명서와 같은 내용의 사본이다.

설정 키 — 앱에서 가져오는 건 과금뿐이다. 스크립트는 비어 있으면 보내지 않는다(모드가 고정하는 비율 · 길이, 초안의 해상도는 빼도 된다). 앱은 안 준 값을 모델 기본값으로 채운다(26.11.601~, 그 전 앱은 프로젝트 설정).

| 키 | 값 |
|---|---|
| `model` | 위 표의 모델 ID |
| `mode` | `text_to_video` · `image_to_video_first` · `image_to_video_first_last` · `multimodal_reference` · `edit_video` · `extend_video` (Omni 밖의 모든 모델 — 모델마다 받는 모드가 다르다) |
| `omniTask` | Gemini Omni 는 `mode` 대신 이것: `text_to_video` · `image_to_video` · `reference_to_video` · `edit` · `extend` |
| `ratio` | 시댄스 · HappyWan · MiniMax `adaptive` `21:9` `16:9` `4:3` `1:1` `3:4` `9:16` · Kling `16:9` `9:16` `1:1` · Muse · FLUX `16:9` `9:16` `4:3` `3:4` `1:1` `21:9` · Omni `16:9` `9:16`(Prime 4K 의 DCI 는 13절). 첫 프레임은 `adaptive` 로 적는다 — **Omni 만은 `adaptive` 가 없어** 그림에 맞춰 `16:9` 나 `9:16` 을 적고, 그림이 다른 비율이면 이미지 앱에서 먼저 맞춘다(2.0 계열 · HappyWan 은 앱이 맞춰 주지 않아 다른 비율을 적으면 그림이 잘릴 수 있다). MiniMax 글→영상은 adaptive 거절 |
| `duration` | 모델 범위 안의 정수 초. `-1`(자동)은 시댄스 · HappyWan 만. 편집은 원본 길이로 나온다 — 시댄스 · HappyWan 은 빼거나 `-1`, FLUX · Muse 는 **뺀다**(초를 적으면 앱이 거절), Kling 만 원본 길이를 적는다 |
| `resolution` | 모델 표의 값(2.5 4K 는 과금 코드에 권한이 없으면 앱도 스크립트도 낮추지 않고 거절 — 사람이 앱에서 보낼 때만 1080p 로 낮춰 보낸다) |
| `output_count` | 1~3 |
| `generate_audio` | true / false. FLUX · Muse 는 true 만(못 끈다). Omni 는 이 칸이 없고 **소리가 늘 들어간다** — 무음은 받은 뒤 지운다. Kling 은 `audio_mode` 로 |
| `return_last_frame` | true / false. 첫·끝 프레임 모드와 MiniMax · Kling · FLUX · Muse · Omni 는 없음. 시댄스는 켜면 소리가 꺼지고 HappyWan 은 둘 다 된다 |
| `draft` | true / false — 2.5 만 |
| `final` | (스크립트 전용 — 앱엔 안 보냄) 초안을 4K 본편으로 올릴 계획이면 `"4k"`. 보내기 전에 4K 권한을 보고, 확인 카드에 "초안 480p → 4K 본편" 으로. 본편은 `card.final` 에 `"resolution": "4k"` |
| `output_format` | `mov` / `mp4` — 시댄스 2.6 · 2.5 · 2.5 Flash(기본 mov) · HappyWan(기본 mp4, Prime 4K 는 mp4 만). 나머지는 칸이 없다 |
| `audio_mode` | Kling 만 — `native`(만들기) · `off`(기본) · `original`(편집에서 원본 소리). 레퍼런스 영상이 있으면 `off` 만 |
| `multi_shot` | Kling 만 — 안 적으면 true(컷을 스스로 나눔). 한 컷이면 false. 편집은 false 만, 레퍼런스 영상이 있으면 true 만 |
| `dynamic_range` | HappyWan Prime 4K 만 — `sdr`(기본) · `hdr` |

시드 칸은 없다 — "같은 시드로 다시"는 안 되고, 2.5 초안을 본편으로 올릴 때(`card.final`)만 앱이 초안의 시드를 이어 쓴다.

모드별 레퍼런스 (드래그와 같은 규칙으로 앱이 검사한다 — 어긋나면 이유와 함께 실패):

- 텍스트→영상: 없음
- 첫 프레임: 이미지 1장 · 첫·끝 프레임: 이미지 2장 — `role` 을 `first_frame` / `last_frame` 으로
- 레퍼런스→영상: 이미지·영상·오디오를 모델 상한까지. 프롬프트에서 `[Image 1]` `[Video 1]` `[Audio 1]` 처럼 부르고,
  번호는 넘긴 순서대로 종류별로 센다. 오디오만으로 되는 것은 시댄스 2.5 · 2.6 계열 · FLUX 3.1 · Muse 다
- 영상 편집 · 연장: 개수는 모델마다 다르다 — 설명서의 모드 표가 정답이다.
  - 2.0 계열: 편집 영상 1개(+ 이미지 9 · 오디오 3) · 연장 영상 1~3개(이미지 · 오디오 안 됨)
  - 2.5(앱 26.10.2801~): 편집 이미지 30 · 영상 10 · 오디오 10 · 연장 이미지 30 · 영상 10(오디오 10 은 앱 26.10.2802~),
    영상 합계 30.2초
  - 2.6 은 2.5 와 같다(그림 30 · 영상 10 · 소리 10). 2.5 Flash 는 그림 10 · 영상 5 · 소리 5. HappyWan 은 그림 50 · 영상 10 · 소리 10(연장은 영상만). MiniMax 는 9 · 3 · 3 에 합쳐 12.
    Kling 3.0 Omni 는 그림 7, 영상을 넣으면 그림 4 + 영상 1. FLUX 3.1 은 다 합쳐 8. Muse 는 20 · 5 · 5. 엘리먼트 그림도 이 수에 들어간다.
  - 2.5 편집에 영상이 여럿이면 첫 문장에서 고칠 원본 하나를 `[Video N]` 으로 지목한다 — 결과 비율 · 길이는 그 영상을 따른다.
    나머지 영상 · 그림은 대상마다 무엇을 가져오는지 한 줄씩(공식 sd25-pe 편집 템플릿 — 원본은 하나)
  - 2.5 연장도 이을 원본 하나를 `[Video N]` 으로 정하고 방향(앞 · 뒤)과 이어질 내용을 쓴다. 다른 영상 · 그림은 새 구간에
    가져올 것만 — 경계 프레임은 원본이 정한다
  - 설명서의 "@Video 로 지목" 은 앱 화면의 멘션을 말한다. 프롬프트에는 `[Video N]` 으로 쓴다(앱이 그대로 보낸다)
- Omni: 첫(·끝) 프레임은 image_to_video, 이미지·영상 레퍼런스는 reference_to_video, edit·extend 는 영상 1개(50MB 이하)

**넣는 파일(영상 앱) — 앱은 바꿔 주지 않는다(Muse 에 넣는 영상의 크기 · 24fps 만 맞춘다). 안 되는 것은 우리가 먼저 바꿔서 넣는다.** 이미지 앱은 `image-prompting.md` '넣는 파일'.

| 받은 파일 | 할 일 |
|---|---|
| JPG · PNG · WebP · MP4 · MOV · WAV · MP3 | 그대로(클링에 넣는 그림은 JPG · PNG 만 — WebP 는 PNG 로) |
| HEIC(아이폰 사진) · AVIF · PSD · SVG · PDF | JPG 나 PNG 로 — 어느 모델도 앱이 안 받는다. HEIC 는 맥이면 `sips -s format jpeg in.heic --out out.jpg`, 아니면 휴대폰이나 사진 앱에서 JPG 로 내보내 달라고 한다 |
| BMP · TIFF · GIF | 시댄스 · 해피완은 그대로. 클링 · MiniMax · Omni 는 PNG 로(GIF 는 한 장으로만 쓰인다 — 움직임이 필요하면 MP4) |
| MKV · AVI · WebM | MP4(H.264)로 — WebM 은 시댄스 · Omni 만 |
| M4A · AAC · FLAC · OGG | WAV 나 MP3 로 |
| 투명 PNG | 원하는 배경색에 합친 뒤 — 빈 곳이 무슨 색으로 읽힐지 정해져 있지 않다 |
| 누워 있는 휴대폰 사진 · 영상 | 바로 세워 다시 저장 — 회전 표시만 든 원본이 그대로 나간다 |
| 휴대폰 HDR · ProRes · 24~60fps 를 벗어난 영상 | SDR MP4(H.264 · 24~60fps)로 — 앱은 코덱 · fps 를 안 본다 |
| 한도보다 긴 영상 · 소리 | 쓸 구간만 잘라서 |

바꾼 파일은 원본 옆에 따로 두고, 무엇을 왜 바꿨는지 카드에 한 줄로 알린다.

자주 쓰는 명령 — 구간 자르기 `ffmpeg -ss 3 -t 8 -i in.mp4 -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac out.mp4` · 소리 바꾸기 `ffmpeg -i in.m4a out.wav`. 바꾼 뒤 열어서 방향 · 색 · 길이를 본다.

파일 한도 — 이미지 30MB · 한 변 300~6000px / 영상 200MB · 2~15.2초(2.5 는 30.2초, 2.5 편집 원본은 4초 이상) · 크기 2.5 · 2.5 Flash 4096x2160 ·
2.0 3840x2160 까지(작은 쪽까지 정확한 범위는 설명서 모델 항목의 '레퍼런스 영상 크기', 26.11.2601~) ·
한 변 300~6000px · 가로÷세로 0.4~2.5, 합계 길이도 같은 상한 / 오디오 15MB · 2~15.2초(2.5 는 30.2초) · wav·mp3.
HappyWan 은 따로 — 이미지 한 변 240~8000px · 30MB · 영상 한 변 240~4096px · 24~60fps · MP4/MOV · 200MB · 둘 다 긴 변이 짧은 변의 8배 이하 · 영상 · 오디오 한 편 2~45초, 각각 합계 45초까지 · 오디오 WAV/MP3 15MB · 오디오만으로는 못 만든다(공식 글은 된다고 하지만 앱이 받지 않는다).
MiniMax — 그림 30MB · 영상 50MB · 한 변 256~5760px · 2.5배까지 · 영상 · 소리 2~15초(합계도). Kling 3.0 — 그림 30MB(JPG · PNG) · 300px 이상 · 2.5배까지, 영상 1개 200MB · 3~15.5초 · 한 변 700~4553px · 2배까지.
Omni — 그림 20MB(PNG · JPG · WebP 만) · 영상 50MB · 편집 원본 15초 · 이어 만들기 원본 27초까지 · 소리는 못 넣는다.
FLUX 3.1 — 그림 20MB · 한 변 300~6000px · 8배까지, 영상 50MB · 4배까지 · 하나에 20초. Muse — 그림 한 변 16~16384px · 20배까지, 영상 한 변 300~6000px · 하나 4초 이상 · 합계 30초 · 비율 여섯 가지 중 하나.
보내기 점검이 이 값들을 파일에서 재서, 어긋나면 확인 카드 전에 멈춘다.

앱이 보내지 않는 때: 열린 프로젝트·과금 프로젝트가 jobs.json 의 `project`·`billing` 과 다름 · 앱에 없는 값 · 레퍼런스를
하나라도 못 붙임 · 앱이 경고로 멈춤(권한 없음 등 — 그 문구가 그대로 실패 이유). 비율은 앱이 따로 안 보고 BytePlus 가
과금 전에 거절한다. 26.10.2002~ 는 입력 중 · 생성 중 · 갤러리 화면에서도 받고, 프로젝트 코드가 없으면 기다리다 10분이 지나면 취소된다.

### 모드별 바인딩 — 그림 · 영상을 어떻게 묶고 무엇을 쓰나

앱은 프롬프트의 `[Image N]` 을 그 레퍼런스의 알약(바인딩 표시)으로 바꿔 함께 보낸다. 첫 · 끝 프레임은 레퍼런스가 아니라 refs 의 `role` 로 묶여서 알약이 되지 않는다. 모드마다 쓰는 법 전체는 `seedance-prompting.md` 8절.

| 시댄스 mode (Omni omniTask) | 그림을 묶는 방법 | 프롬프트에 쓸 것 | 쓰지 않을 것 |
|---|---|---|---|
| `text_to_video` (`text_to_video`) | — | 그림이 없으니 인물(나이·얼굴·옷)·공간·빛·동작·카메라·소리를 다 글로. 여러 컷에 같은 인물이면 레퍼런스로 | `[Image N]` |
| `image_to_video_first` (`image_to_video`) | refs `role: first_frame` — 카드에 '시작 프레임' | 그 장면에서 이어지는 동작·카메라·소리. 첫 장면 모습을 길게 다시 묘사하지 않는다 | `[Image N]`, 공식 스킬의 `Use @ImageN as the first frame.` — 앱이 role 로 넘긴다(BytePlus API 가이드도 role 우선) |
| `image_to_video_first_last` (`image_to_video`) | `role: first_frame` · `last_frame` | 처음에서 끝까지 무엇이 어떻게 바뀌는지 | `[Image N]` |
| `multimodal_reference` (`reference_to_video`) | refs 순서 = `[Image N]` → 앱이 알약으로 바인딩 | 대상마다 한 줄 — 무엇인지 + 그 그림에서 쓸 것(생김새·재질·빛). 구도는 글로 쓴다(seedance-prompting 2절) · 그 컷에 안 나오는 대상의 그림은 넣지 않는다 | 한 줄에 여러 대상 묶기, "matching the camera position of [Image N]" 처럼 구도를 그림에 맡기기(예외: 첫·끝 고정 · 키프레임 · 콘티 · 블로킹 맵 · 사진 묶음 — seedance-prompting 8-4) |
| `edit_video` (`edit`) | 고칠 원본 하나를 첫 문장에서 `[Video N]` 으로 지목. 2.5 는 영상 여럿 — 나머지는 가져올 것 한 줄씩(app-rules) | **8-5(그림) · 8-6(소리만) 순서대로** — 편집 동사(edit · add · remove · replace · change) + 바꿀 것 · 그대로 둘 것 + 닫는 문장(점검이 봄). Omni 는 "the source video" 로 | 길이·비율(자동), '대사 없음' |
| `extend_video` (`extend`) | 이을 원본 하나 `[Video N]`. 2.5 는 영상 · 그림 · 소리를 더 넣어 새 구간에 쓸 것만 | **8-7(뒤) · 8-8(앞) 순서대로** — extend forward / backward + 이어받는 상태 → 새 사건 → 끝 상태 + 2.5 는 '같은 대상 하나' 문장(점검이 봄). Omni 는 "the source video" 로 | '대사 없음' 문장 |

HappyWan 계열도 같은 mode · 같은 표기다(앱이 알리바바 표기로 바꿔 보낸다). 다른 점(여러 키프레임 · 화이트박스 · 녹음 립싱크 · 사이 채우기 · 편집 자리 잡기)은 seedance-prompting 13절.
MiniMax 는 글→영상 · 첫 프레임 · 첫·끝 · 레퍼런스뿐(편집 · 연장 없음), 표기는 공식 `<Picture N>` · `<Video N>` · `<Audio N>`(`[Image N]` 아님) — 14절.
클링은 같은 mode · 같은 표기 `[Image N]` · `[Video N]`(앱이 클링 표기로 바꿔 보낸다 — 공식 예시의 `@Image1` · `@image_1` 은 옮기지 않는다). 편집은 'Edit' — 15절. 지금은 잠겨 있다(앱 목록에 뜰 때만).

### 얼굴 · 에셋 · 기다리는 카드 · 끊김 (앱 26.11.2601~, 기다리는 이유는 26.11.2701~)

직원 PC 마다 판이 섞여 있다 — 스크립트는 설명서의 `features`(`asset_refs` · `wait_reason`)로 가린다.

- **실사 얼굴**(실존 인물처럼 보이는 AI 인물 포함 · 그림체는 통과)이 든 레퍼런스 사진 · 영상이 막히면(`PrivacyInformation`) 앱이 그것을 BytePlus 에셋으로
  자동 인증하고 같은 카드로 다시 보낸다 — 할 일 없음, 막힌 요청은 과금 없음. 미리 어셋 라이브러리 카드의 방패를 눌러 두면 첫 거절 없이 나간다.
  그래서 확인 카드 · 대화에서 "실사 얼굴이라 막힐 수 있다"고 미리 말하지 않는다(실존 배우 · 유명인을 일부러 넣는 경우만 아래처럼).
  - 안 되면 실패 `error` 끝에 `[자동 인증 못 함] 이유` — 그 이유를 그대로 전하고 다른 길을 고르게 한다: 실존 배우 본인이면 BytePlus Real-human 에셋 ID ·
    같은 BytePlus 계정이 30일 안에 만든 원본(시댄스 영상 · 그 마지막 프레임 · 시드림 결과)을 손대지 않고 그대로 · 그림체.
  - `PolicyViolation`(저작권 · 유명인 · 유명 캐릭터)은 인증으로 안 풀린다 — 소재를 바꾸자고 한다.
- **에셋 ID 레퍼런스**: refs 에 `{"asset": "asset-…", "type": "image" | "video" | "audio", "why": "…"}` — 파일이 아니라 앱이 주소 그대로 보낸다.
  지금 과금 코드(BytePlus 프로젝트)에 등록된 것만 되고 Omni 는 안 받는다. `[Image N]` 번호에는 넘긴 순서대로 파일과 같이 센다. 종류를 모르면 묻는다.
- **기다리는 카드**(`queued` 인데 아직 BytePlus 작업이 없음 — 둘 다 아직 과금 전):
  - `waiting: "certifying"` — 얼굴 인증 중. 보통 10초 안팎, 영상이면 몇 분. 기다린다.
  - `waiting: "queue_full"` + `tries` — BytePlus 대기열이 꽉 차 차례를 기다린다(동시 작업 한도는 회사 계정 전체 합산). 몇 분, 길면 몇 시간(6시간 넘으면 실패).
    사용자에게 "BytePlus 가 붐벼서 차례를 기다리는 중 — 자리가 나면 저절로 나가요" 라고 알린다. **같은 것을 다시 보내지 않는다**(나중에 둘 다 만들어져 두 번 과금).
  - 그만두려면 `card.cancel` — 아직 안 나갔으면 과금 없음, 그 순간 나가고 있었으면 "이미 BytePlus 로 나갔습니다 … 과금됩니다". 앱을 끄면 기다리던 카드는 실패로 남는다.
- **보내다 끊긴 실패**: `error` 에 "요청이 나가지 않아 과금이 없어요" 면 다시 보내도 된다 · "과금됐을 수 있어요" 면 BytePlus 가 받았는지 모르니
  바로 다시 보내지 말고 사람에게 확인(스크립트는 그 작업을 다시 보내지 않는다).
- 첫 · 끝 프레임은 first_frame 을 먼저 놓아 보낸다(옛 앱 ~26.11.1802 는 순서로 첫 프레임을 정한다 — 스크립트가 맞춘다).

### 앱 기능 명령과 엘리먼트 멘션 (앱 26.10.305~)

- 프롬프트의 `@{이름}` = 프로젝트에 연결된 컬렉션의 엘리먼트(어셋 라이브러리). 앱이 그 이미지를 레퍼런스로 붙인다.
  레퍼런스→영상 · 영상 편집 모드(2.5 는 연장도)에서만. 엘리먼트 이미지도 모델의 이미지 상한에 같이 센다.
- 명령(`send-to-seedance.mjs --do <명령>`): 프로젝트 목록·열기·만들기, 과금 프로젝트 목록(영상 수·토큰·권한),
  컬렉션·엘리먼트 보기·만들기·등록·고치기·프로젝트에 연결, 카드 목록·조회·채택·다운로드·본편(💰)·재생성(💰)·취소.
  인자는 설명서의 "명령" 절이 정답이다.
- 지우기와 과금 프로젝트 고르기는 명령이 없다 — 사람이 앱에서. 앱 창이 최소화돼 있어도 동작한다.
