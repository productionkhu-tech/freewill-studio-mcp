# 모델 목록(카탈로그) 모양 — 12/3

모델이 많아져도 에이전트가 "대충 한 말"로 맞는 모델 · 설정을 고르게 하는 자료. Magnific · 힉스필드 방식(모델마다 추천 꼬리표 + 고르는 법 한 문단 + 값).
세 조각을 커넥터가 합쳐 스크립트에 넣어 준다(아래 `FREEWILL_CATALOG`).

| 조각 | 자리 | 누가 쓰나 |
|---|---|---|
| 앱 사양(비율 · 해상도 · 길이 · 모드 · 레퍼런스 상한) | 앱이 내는 설명서(나노바나나 `MODEL_SPECS`, 시댄스 에이전트 설명서) | 앱(스크립트가 실행할 때 읽음) |
| 추천표(등급 · 순위 · 용도 · 한 줄 요약) + 고르는 법 | `plugins/freewill-studio/skills/freewill-generate/models.json` | 사람(우리) — 새 모델은 비어 있으면 '추천 미정' |
| 값(공식 달러) | `plugins/freewill-studio/skills/freewill-generate/official/pricing.json` | `sync/sync.mjs` 가 매일 공식 값 문서에서 뽑음(손으로 고치지 않음) |

## models.json

```json
{
  "rules": ["고르는 법 한 줄", "..."],
  "models": {
    "<앱 모델 ID>": {
      "app": "seedance" | "nanobanana",
      "kind": "image" | "video",
      "tier": "sota" | "recommended" | "other",
      "rank": 1,
      "useFor": ["최고 품질", "가성비", "빠른 시안", "4K", "인물", "글자", "레퍼런스", "소리", "30초", "..."],
      "summary": "한 줄 — 언제 고르나 · 언제 안 고르나"
    }
  }
}
```
- 키는 **앱이 쓰는 모델 ID 그대로**(예: `dreamina-seedance-2-5-260628`, `gemini-3.1-flash-image`, `seedream-5-5-261028`, `gpt-image-2.6-sunburst`).
- `rank` 는 같은 `kind` 안에서 작을수록 먼저. `useFor` 는 한국어 짧은 낱말(사용자 말과 맞춰 보기 좋게).

## official/pricing.json (sync 가 씀)

```json
{
  "updated": "2026-12-03T06:00:00Z",
  "sources": { "byteplus": "<url>", "google": "<url>", "openai": "<url>" },
  "models": {
    "<앱 모델 ID>": {
      "vendor": "BytePlus" | "Google" | "OpenAI" | "Alibaba",
      "kind": "video" | "image",
      "unit": "per_second" | "per_image" | "per_mtok",
      "currency": "USD",
      "byResolution": { "480p": 0.103, "720p": 0.231, "1080p": 0.569, "4k": 0.914 },
      "inputVideoByResolution": { "480p": 0.05, "720p": 0.1, "1080p": 0.2 },
      "pixelTiers": [ { "maxPixels": 2600000, "usd": 0.020 } ],
      "refImageUsd": 0.008, "refNote": "첫 장 무료 · 둘째 장부터",
      "perImageUsd": 0.018,
      "inputPerMTok": 8, "outputPerMTok": 30, "cachedInputPerMTok": 2,
      "approx": true,
      "basis": "16:9 · 레퍼런스 영상 없음 기준",
      "source": "byteplus",
      "stale": "2026-12-05"
    }
  },
  "missing": ["값을 못 찾은 앱 모델 ID"],
  "stale": ["오늘 못 읽어 지난 값을 쓰는 앱 모델 ID(있을 때만)"]
}
```
- 영상 `byResolution` 은 **초당** 값, 이미지 `byResolution` 은 **장당** 값. 해상도 키는 앱이 쓰는 표기 그대로(`480p` · `1080p` · `4k`, `1K` · `2K` · `4K` · `512px`).
- `inputVideoByResolution` 은 넣은 영상(편집 · 연장 · 레퍼런스 영상)도 초당 과금하는 모델(알리바바 HappyWan)의 그 값 — 출력 해상도 줄의 값. 알리바바는 모델마다 문서 한 장(모델 스튜디오 `help/en/model-studio/<모델 ID>`)이라 sources.json pricing 에 `"vendor": "Alibaba", "model", "region"` 으로 한 줄씩(지역은 우리 키가 쓰는 곳 — 기본 Singapore 국제).
- `pixelTiers` 는 시드림처럼 출력 총 픽셀 구간으로 값이 갈릴 때(작은 것부터). 마지막 구간의 `maxPixels: null` = 상한 없음.
- `perImageUsd` 는 해상도와 무관하게 장당 값이 하나뿐일 때(시드림 Flash · 4.5). `refNote` 는 레퍼런스 값의 조건(첫 장 무료 등).
- 값을 받는 모델 = 앱 코드의 모델 + 추천표(models.json)에 적은 모델(앱 추가 예정인 것도 미리 — 12/9 나노바나나 3).
- `per_mtok` 는 토큰 값만 공개된 모델(OpenAI 이미지) — 장당 값은 `approx: true` 로 어림.
- 문서 이름과 앱 모델 ID 는 대응표 없이 이름 열쇠(`modelKey`)로 잇는다 — 대소문자 · 마크다운 탈출 · 날짜 꼬리 · `dola-` 앞머리 · 구분 기호를 지운 것이 같으면 같은 모델(12/8).
- `stale` = 오늘 공식 문서에서 못 읽어 **지난 값**을 그대로 둔 모델(값은 처음 못 읽은 날). `basis` 끝에 '지난 값(날짜부터 공식 문서에서 못 읽음)'이 붙어 확인 카드의 값 기준 줄에 보인다. 다시 읽히면 저절로 빠진다.
- BytePlus 영상은 예시 값표(한 편 값 ÷ 길이)를 쓰고 토큰 값표 × 문서 공식(16:9 · 24fps)으로 검산한다. 예시 표를 못 읽은 날은 토큰 계산 값(`approx: true`).
- 못 찾음 · 지난 값 · 검산이 어긋남은 동기화 알림(이슈)으로 — 문서의 비슷한 이름까지 적는다(`pricingAlerts`). 시험 `node tools/price-follow-test.mjs`(네트워크 없음) · `node sync/pricing-test.mjs`(공식 문서).

## FREEWILL_CATALOG (커넥터가 스크립트에 넣는 것)

스크립트 원문에 `const FREEWILL_CATALOG = null;` 한 줄이 있으면 커넥터가 내려줄 때 아래로 바꾼다(`FREEWILL_GUIDE` 와 같은 방식).
커넥터 없이 시험할 때는 환경 변수 `FREEWILL_CATALOG_FILE` 에 같은 모양의 JSON 파일 경로.

```json
{ "at": "<ISO>", "rules": [...], "recommend": { ...models.json 의 models }, "pricing": { ...pricing.json 의 models }, "pricingUpdated": "<ISO>", "pricingSources": {...}, "missing": [...] }
```
