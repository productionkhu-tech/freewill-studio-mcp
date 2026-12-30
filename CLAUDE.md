# freewill-studio 개발 규칙

## 먼저 — 요구 대장(`REQUIREMENTS.md`)

**고치기 전에 `REQUIREMENTS.md` 를 읽고, 이번 고침이 거기 적힌 사용자 요구를 깨지 않는지 대조한다.** 한 불만을 고치다 예전에 정한 요구를
조용히 깨는 일이 12/3 에 두 번 있었다(크게 보기 화질 · 반영하면 새 판 — 12/8 사용자 "패치할 때마다 놓치지 않나").
- 새 요구를 받으면 그 자리에서 대장에 항목 + **그 요구 자체를 보는 시험**(화질이면 폭, 회차면 개수)을 더한다. `node tools/req-check.mjs` 가 시험이 있는지 본다(Actions 도).
- 요구끼리 부딪히면 짐작하지 말고 사용자에게 묻는다.
- 서브에이전트에게 고치기 · 검토를 맡기면 프롬프트에 "`REQUIREMENTS.md` · `CLAUDE.md` 를 먼저 읽고 지킬 것"을 넣는다(서브에이전트는 넘겨준 것만 안다).
- 올리기 전: 시험 묶음(아래 각 절의 `node tools/*-test.mjs` — send-board · final-board · prefs · live · daemon · guard · install-name · happywan · price-follow · nano-banana · minimax · kling · seedance26 · image-vendors · flux-muse-video · all-settings · guide-coverage · guide-tables · guide-examples · file-checks · sync-follow) + `node tools/req-check.mjs`,
  선택 카드 화면을 바꿨으면 흉내 호스트 점검(`/sim?…&tool=freewill_choose&work=<시험용 복사본>`). 보드 화면 · 그 점검은 `archive/board-mcp` 가지 몫(12/8 본 줄기에서 뺌).

사용자에게는 한국어로 답한다. 구조와 설치는 README.md. 저장소: `productionkhu-tech/freewill-studio-mcp` (**공개** —
팀원이 GitHub 계정 없이 설치하도록), 마켓플레이스 이름 `freewill`, 플러그인 이름 `freewill-studio`.

공개 저장소이므로 **비밀값·키·토큰·내부 주소(게이트웨이 등)·팀/프로젝트 실명·사내 숫자를 절대 넣지 않는다.**
외부 스킬을 새로 넣으면 `THIRD_PARTY_NOTICES.md` 에 출처·라이선스를 같이 적는다.

**이 저장소에 올릴 수 있으면 팀원 PC 에서 코드를 실행할 수 있다** — 커넥터가 main 최신본의 스크립트를 팀원 에이전트에게
내려주고, 에이전트가 PC 에서 실행하기 때문이다. 그래서 (2026-10-03 설정):
- GitHub 비밀값 스캔 + 푸시 차단 켜짐 — 키 형태가 든 커밋은 올라가기 전에 막힌다.
- main 브랜치 보호: 강제 덮어쓰기·삭제 금지, 관리자에게도 적용. PR·상태 검사는 요구하지 않아 평소 푸시와 Actions 봇 푸시는 된다.
  이력을 다시 써야 하는 일이 생기면 보호를 잠깐 풀고 하고, 끝나면 반드시 다시 건다.

## 절대 하지 말 것

1. **`plugins/freewill-studio/skills/freewill-generate/official/` 을 손으로 고치지 말 것.** 동기화가 덮어쓴다.
   공식 스킬과 다르게 써야 할 부분은 `sync/sources.json` 의 `skip`(VERSIONS.md 표의 "건너뛰는 부분")과 사내 절에 적는다.
2. **Claude 쪽(`.claude-plugin/`) plugin.json · marketplace.json 에 `version` 을 넣지 말 것.** 비워 두면 커밋마다 새 버전으로
   잡혀 자동 업데이트가 따라간다. 넣으면 매번 올려야 하고, 깜빡하면 아무도 업데이트를 못 받는다.
   **OpenAI 쪽(`.codex-plugin/plugin.json`)은 반대로 version 이 있어야 한다** — Codex 는 버전 번호로 폴더를 나눠서, 번호가 같으면
   새로 받지 않는다. 플러그인 파일을 고쳐 올리면 `bump-codex-version.yml` 이 자동으로 올리니 손으로 건드리지 않는다.
3. **sync.mjs 에서 `fs.cpSync` 를 쓰지 말 것.** Windows 의 Node 25 에서 한글 경로로 복사하면 메시지 없이 프로세스가
   죽는다(종료 코드 127). `copyDir` 를 쓴다.
4. **공식 스킬의 실행 지시를 살리지 말 것.** API 직접 호출, 키 설정, CLI 설치, 자체 업데이트 — 생성은 앱이,
   갱신은 이 저장소가 한다.
5. **나노바나나의 `/api/status`·`/api/events` 를 부르지 말 것.** status 는 읽는 순간 '창 닫기 요청' 신호를 지우고,
   events 는 꺼내 가는 큐라 앱 화면의 팝업을 가로챈다. 읽기는 `/api/version`·`/api/settings`·`/api/projects`·
   `/api/billing/state`·`/api/billing/catalog`·`/static/app.js` 만. `/api/billing/set` 은 `--set-billing` 으로만 — 사용자가 대화에서 고른 값,
   명단 이름 그대로, pid 필수(빠지면 화면 탭에 들어간다, 앱 v2026-10-2001~). 사용자 11/4.
6. **앱 규칙은 저장소가 아니라 이 PC 의 앱에서 읽는다** (`scripts/read-local-apps.mjs`). 저장소가 더 새 버전이어도
   이 PC 가 업데이트 전이면 그 기능은 없다. 릴리즈는 "업데이트 있음" 알림에만 쓴다.
7. **GitHub API 를 사용자 PC 에서 부르지 말 것.** 로그인 없이 IP 당 시간 60회라 사무실에서 금방 막힌다.
   최신 릴리즈는 `github.com/<repo>/releases/latest` 가 넘겨 주는 주소로 본다 (read-local-apps.mjs 참고).

## 함께 고쳐야 하는 것

- 공식 스킬 추가·삭제: `sync/sources.json` 의 `tracked`(`families` = 앱 모델 ID 와 잇는 글자) (+ `models` 목록) + **`house` 칸**(그 공식을 옮겨 적은 사내 문서#절 — 예 `seedance-prompting#14`)
- **공식 글이 바뀌었다는 알림이 오면**(요구 R40) — 알림이 적은 사내 절을 새 글과 견줘 고치고 `node sync/sync.mjs --house <이름>` 으로 표시를 푼다. 풀기 전까지 모델 안내에 ★(공식이 바뀜 — 절보다 공식이 새것)이 붙고 알림이 남는다.
  링크 주소만 바뀐 것은 알리지 않는다(`sync.mjs` `noLinks` · 기록의 `print` = 링크 주소를 뺀 글 지문, 12/28).
- **쓰는 법 두 문서의 표**(`seedance-prompting.md` 8-0 · `image-prompting.md` 1절 '찾아보기', 두 문서 맨 위 '읽을 곳') — 절을 옮기거나 글을 많이 더하면 같이 고친다. 시험 `node tools/guide-tables-test.mjs`(부분 번호 · 가리키는 절 · 첫 문장). 지침 예문을 새로 쓰면 `tools/guide-examples-test.mjs` 표에도 한 줄(보내기 점검에 걸리는 예문을 막는다).
- **추천 문서에 모델 이름을 박지 말 것** — "GPT 계열 SOTA"처럼 쓴다. 실제 이름은 `read-local-apps` 가 앱의 `SOTA_MODELS`(모델 메뉴 별표)에서, 없는 계열은 이름에서 고르고(등급 먼저, 그다음 버전), 설정은 보내기 스크립트가 그대로 넘긴다.
  새 모델 · 옵션은 매일 동기화가 이슈로 알린다(`sync.mjs` `watchApps`). 사람이 할 일은 사용 요령 · 비용 차이 적기와 등급 이름이 새로 생겼을 때 `tierOf` 고치기(`read-local-apps.mjs`).
- 앱에 모델이 추가·변경됨: `references/app-rules.md` (앱 MCP 의 규칙 도구가 생기면 이 파일은 지운다)
  - 나노바나나 원본: `나노바나나 api/static/app.js` 의 `MODEL_SPECS`
  - 시댄스 원본: 렌더러의 모델 목록(`Rt`)과 2.5 사양(`kA`) — 설치본 `resources/dist/assets/index-*.js`

## 원격 커넥터 (`connector/`)

- Cloudflare 워커 `freewill-mcp` (`https://freewill-mcp.production-khu.workers.dev/mcp`). 상태 없는 MCP(Streamable HTTP, JSON 응답).
- 도구 두 개: `freewill_guide(topic, part)` 지침·공식 스킬, `freewill_script(name)` 앱 스크립트 원문. **GitHub main 의 raw 파일을
  5분 캐시로 그대로** 내려준다 — 그래서 저장소만 고치면 커넥터는 손댈 일이 없다.
- 손대야 하는 경우: 파일을 새로 추가하거나 경로가 바뀌면 `mcp.js` 의 `GUIDES`·`SCRIPTS` 표를 고치고 `connector/` 에서 `npx wrangler deploy`.
- 긴 문서(시댄스 2.5 공식 스킬 9만 자)는 3.6만 자씩 `part` 로 나눈다 — 클라이언트 도구 응답 한도 때문. 이건 클로드 기준이고, 그 밖(GPT · 모르는 프로그램 — User-Agent 로 가린다)은
  35,000바이트씩 더 잘게 나누고 글 맨 위에 부분마다 든 절을 적는다(요구 R44). 바꾸면 `node tools/two-clients-test.mjs`.
  쓰는 법 두 문서는 프리윌 도구 `freewill_models(model, guide="need")` 가 절로 나눠, 그 모델에 필요한 것 가운데 이 대화에서 아직 안 준 절만 준다(요구 R42 — `logic.mjs` 의 `guidePieces` · `guideNeed`).
  이미지 5·6·8·9절과 품질 5·7~10절은 이번 일이 맞을 때만 준다 — 문서의 '이럴 때만'과 `board-app/board/logic.mjs` 의 `GUIDE_LATER` 를 같은 말로 고친다(어느 일에나 쓰는 규칙은 그 절에 넣지 않는다).
  절 제목(`## N. `)과 영상 8절의 모드 머리(`**8-N. `)가 나누는 자리다 — 모양을 바꾸면 시험 `node tools/guide-read-test.mjs` 에 걸린다.
- 도구를 더하거나 설명을 늘리면 `node tools/mcp-shape-test.mjs` — 도구 수 · 글 양 · 동시 한도 · 기다리기가 타사 MCP 와 견준 기준(R43) 안인지 본다.
- 키·비밀값·바인딩 없음. 공개 저장소 내용만 내려주는 읽기 전용이다. 여기에 생성 기능이나 비밀값을 넣지 말 것.

## 나노바나나로 보내기 (`plugins/freewill-studio/scripts/send-to-nanobanana.mjs`)

- 앱을 고치지 않고 앱 자체 주소로 Generate 를 누른다: 화면의 `<meta name="nb-csrf">` 토큰 → 탭 확인(`/api/projects`) →
  팀·프로젝트 확인(`/api/billing/state`) → 작업마다 `/api/refs/clear`·`/api/refs/add-path` → `/api/settings`(pid 지정) →
  `/api/generate` → 끝나면 탭 입력값을 원래대로.
- `/api/generate` 는 **화면에 떠 있는 탭**으로 들어간다(pid 를 안 받는다). 그래서 보내는 중에 탭이 바뀌면 멈춘다.
- 앱은 작업마다 설정을 스냅샷으로 저장해서, 프롬프트를 바꿔 가며 연달아 넣어도 섞이지 않는다.
- 스켈레톤 개수는 앱이 "그 탭의 남은 작업 수"로 그린다 — 화면 쪽 수정 없이 뜬다.
- **앱 코드를 import 해서 헤드리스로 생성하지 말 것.** 앱 화면에 안 떠서 사용자가 못 본다 (10/3 실제로 그렇게 해서 문제됨).
- 시험: `--dry-run` 은 아무것도 안 보내고 연결·탭·팀/프로젝트만 확인한다. 가짜 서버로는 `FREEWILL_NB_URL`.

## 시댄스로 보내기 (`plugins/freewill-studio/scripts/send-to-seedance.mjs`, 앱 26.10.304~)

- 시댄스 서버의 **에이전트 작업함**을 쓴다: `GET /api/agent/manual`(앱이 낸 사용 설명서 + 버전) → `GET /api/agent/status`
  (켜짐·열린 프로젝트·과금 선택·쓸 수 있는 모델·갤러리 화면 여부, `?manual=<버전>` 이면 낡았는지) → `POST /api/agent/jobs`
  (설명서 버전 `manual`·프롬프트·설정·레퍼런스 경로·확인 카드에서 본 `project`/`billing`) → `GET /api/agent/jobs/<id>`
  (pending → sent/failed → done, 카드 상태). 앱 화면이 2초마다 가져가 작성 칸을 빌려 `handleSend` 그대로 보내고 되돌린다.
- **모델·값·사용법은 앱의 설명서가 정답**이다(앱 코드의 MODELS·패널 목록에서 자동 생성, 모델마다 guide·notes). 그래서
  시댄스에 모델이 생기거나 한도가 바뀌어도 이 저장소는 손댈 게 없다. 설정 키도 설명서에서 읽어 그대로 통과시킨다.
- 설명서 버전(`26.10.304-1a2b3c4d` 꼴)이 지금 앱과 다르면 앱이 400/409 로 돌려보낸다 — 스크립트는 새 설명서를 출력하고
  멈춘다. 에이전트는 그걸로 확인 카드를 다시 보여 준 뒤 보낸다(한 채팅방을 오래 써도 낡은 규칙으로 안 나간다).
- 작업은 하나씩 넣고 앱이 보낼 때까지 기다린다. 하나라도 실패하면 멈춘다(같은 실수를 반복하지 않게).
- **`/api/byteplus/tasks/<id>` 는 부르지 말 것** — 그 조회는 트래커 보고·NCP 보관을 하고 기록을 지운다(앱 화면 몫).
- **앱 기능 명령**(앱 26.10.305~, `--do <명령> [JSON | @파일]`): `POST /api/agent/commands`(설명서 버전·명령·인자, 결과까지
  붙들어 답함) → `GET /api/agent/commands/<id>`. 프로젝트·과금 목록(영상 수·토큰)·어셋 라이브러리(컬렉션·엘리먼트 등록·연결)·
  카드(목록·채택·다운로드·본편·재생성·취소). 목록과 인자는 앱 설명서의 "명령" 절이 정답 — 이 저장소에 따로 적지 않는다.
  지우기와 과금 프로젝트 고르기는 일부러 없다. `--manual` 이 읽은 버전을 OS 임시 폴더에 기억해 두고 `--do` 가 쓴다.
- 생성 프롬프트의 `@{이름}` = 프로젝트에 연결된 컬렉션의 엘리먼트(앱이 이미지를 레퍼런스로 붙임). 못 찾으면 앱이 안 보낸다.
- 작업함 API 는 시댄스 저장소 `server.ts`·`src/lib/agent-inbox.ts` 와 `HANDOFF.md` §6·§7(24~32)에 있다. 경로·필드·상태값이
  바뀌면 이 스크립트도 같이. Windows PowerShell 5.1 은 거절 응답 본문을 `ErrorDetails.Message` 에 담는다(노드 없는 절차).
- **HappyWan(알리바바, 앱 26.12.801~ — 설명서의 `provider: "alibaba"`)** 도 이 작업함으로 같은 mode · 같은 `[Image N]` 표기로 나간다. 시댄스 전용 점검
  (소수 초 · `{ }` 표기 · 【】 틀 · 블록 · 끝 상태)은 모델 ID 에 `seedance` 가 들어갈 때만, 해피완 점검(에셋 ID · 편집 원본 · 연장 방향 · 대사 밀도)은 `happywan` 일 때만 —
  섞지 않는다. 소리 + 마지막 프레임은 해피완만 같이 된다(카드에 '무음'으로 바꾸지 않음). 시댄스 한도를 넘으면 그 과금 코드에 해피완이 있을 때 안내를 붙인다.
  쓰는 법은 `seedance-prompting.md` 13절 + 공식 `official:happywan-pe-en`(sync 가 `https://www.happywan.cn` well-known 에서 매일). 시험 `node tools/happywan-test.mjs`(가짜 시댄스 앱).
  **HappyWan Prime 4K · HDR(앱 26.12.2001~, 요구 R30)** — 4K 는 Prime 만 · 권한 없음 · mp4 만, HDR 은 `dynamic_range:"hdr"` + 4K, 4K 글→영상 · 레퍼런스는 비율 `DCI`(17:9). 앱 코드엔 모델마다 `formats4k` · `hdr4k` · `ratios4k` 가 있지만
  설명서 JSON 엔 아직 없어(설명 글로만) 보내기 스크립트 `fourKRule` 이 칸이 있으면 칸을, 없으면 알리바바 4K 규칙을 쓴다. **앱은 어긋난 값을 거절하지 않고 조용히 바꿔 보낸다**(비율 → 16:9 · HDR → SDR · mov → mp4) — 그래서 보내기 점검이 먼저 멈춘다.
  값은 알리바바 문서의 「4K」 · 「4K HDR」 줄(`parseAlibaba` — HDR 은 SDR 값에 더하는 꼴 `hdrByResolution`). 시댄스 4K 권한이 없으면 점검이 '권한 없이 되는 4K'(2.0 → Prime)를 같이 알린다.
  해피완 출력 형식은 mp4(mov 는 ProRes 편집 원본 — 사용자가 콕 집었을 때만, 12/13 · 요구 R26), 해상도는 말 없으면 1080p(4K 를 말하면 Prime 4K — 12/21 · 요구 R31 · 해상도 없으면 점검이 멈추고 1080p 안내). 보내기 스크립트의 형식 안내도 모델마다(시댄스 mov · 해피완 mp4).
- **MiniMax(H3 · H3 Highspeed — 설명서의 `provider: "minimax"`, 시댄스 앱 MiniMax 판 · 12/14 배포 전)** — 같은 작업함 · 같은 `[Image N]` 표기(앱이 `reference image N` 으로 바꿔 보냄). 모드는 글→영상 · 첫 · 첫끝 · 레퍼런스뿐,
  설명서의 새 칸 `modes[].noAdaptive`(글→영상 adaptive 거절) · `refTotalMax`(레퍼런스 합계 12)를 보내기 점검이 읽는다 — 모델 이름이 아니라 칸으로. MiniMax 전용은 에셋 ID · 프롬프트 7,000자 · 카드 '초안 없음'뿐.
  쓰는 법은 `seedance-prompting.md` 14절 = MiniMax 공식 프롬프트 스킬(MiniMax-H3 저장소 `h3-prompt-writing`)의 구조를 우리 말로 옮긴 것 — 그 저장소 라이선스(H3 Community License)가
  **대한민국을 적용 지역에서 빼서 저장소에 복사 · 커넥터로 배포하지 않는다**(tracked · docs 에 넣지 말 것). 원문이 바뀌면 sync 의 `watchFiles`(지문만)가 알린다 → 사람이 14절 · 구조 점검을 맞춘다.
  공식 문서 `official:minimax-video` · `official:minimax-video-prompts`(플랫폼 문서 — 원문에서 바로, 라이선스 표시가 없어 복사 안 함). 값은 MiniMax 값표(`parseMiniMax` — 대표 모델만). 시험 `node tools/minimax-test.mjs`(요구 R25).
- **Kling — 앱에 든 것은 `kling-3.0` · `kling-3.0-omni` 둘**(4.0 · Flash 는 앱에서 뺌, 12/25 앱 코드로 확인). 열고 닫는 것은 앱이 한다 — 지침에 '잠겨 있다'를 적지 않는다 · 초안이 없어 해상도 말 없으면 1080p 바로 최종(둘 다 사용자 12/30). 전용 칸 `audio_mode` · `multi_shot` 은 앱 `src/lib/kling.ts` · `agent-inbox.ts` 규칙대로 보내기 점검이 먼저 본다.
  아래는 12/15 에 4.0 기준으로 준비한 것 — 세대 표로 3.0 도 덮는다. 같은 작업함 · 같은 `[Image N]` 표기로 나갈 것으로 보고 준비했다(앱이 클링 표기 `@image_N` 등으로 바꿔 보낼 것 — 첫 실측에서 확인).
  설명서의 provider 이름을 아직 몰라 보내기 점검은 **모델 ID `kling-`** 로 가른다(`KLING`). 클링 전용: 프롬프트 한도(영어/26000 + 그 밖/11000 ≤ 1) · 720p HDR · 에셋 ID · 편집 첫 문장 'Edit' · 자막 · 음악 말 · 카드 '초안 없음'.
  값은 클링 영상 값표(`parseKling` — 표 머리로 읽음, sources.json pricing 의 `key` — 한 회사 값표가 여러 장일 때 쓰는 칸): 영상은 `withVideoByResolution`(넣은 영상이 있으면 바뀌는 초당 값 · 과금 초 출력 2배 이상) · `hdrByResolution`(더하는 값).
  쓰는 법은 `seedance-prompting.md` 15절 + 공식 `official:kling-video` · `-prompts`(원문에서 바로 — 라이선스 표시 없음, 문서 뽑기 `html:"strip"` 으로 화면 틀 HTML 을 걷음 · 커넥터 docs.js 는 배포해야 먹는다).
  **클링 이미지는 쓰지 않는다**(사용자 12/15) — 이미지 문서 · 스킬 · 값 · 추천표는 넣지 않는다.
  **세대 · 이름 꼴 무관(12/15 사용자 "3세대부터 4세대 어떤 모드든")** — 앱 ID 가 `kling-4.0` · `kling-video-v4_0` · `kling-v3-omni` · `kling-video-o1` 어느 꼴이든: 값은 `modelKey` 의 클링 정리(video 낱말 · v · .0 지움),
  가이드는 VERSIONS 패턴(`kling-4` … 공식 플러그인 / `kling-4.0` … 4.0 설명서 / `kling-4.5` … 4.5 스킬 · API 문서 / `kling-3` … / `kling-o1` …). **가이드 패턴엔 글자 · 숫자 · `.` `*` `-` 만** — 서버(logic.mjs guideTopicsFor)가 `\` `^` `(` 든 패턴은 버린다.
  세대 한도(3.0 3,072자 · O1 2,500자 · 4.0 글자 비율)는 보내기 점검 `klingGen`, 3세대 값(소리 끔 `silentByResolution` · 레퍼런스 영상 줄 그대로)은 `parseKling`. 3.0 Omni · O1 은 API 문서 칸 설명을 원문에서 바로, 공식 사용 설명서 네 권(kling.ai/quickstart — 웹 화면이라 뽑기가 안 됨)은 15절에 우리 말로 옮기고 sync `watchFiles` 의 `kling-user-guides` 가 글의 지문을 본다(`text: {from, to}`).
  클링 공식 Claude 플러그인(`klingai-tech/claude-plugin`, MIT)의 영상 쓰는 법 스킬(`kling-ai-generate-video`)은 tracked(사본 · LICENSE · 제3자 고지) — 그 안의 MCP · 로그인 · 회원 · 크레딧 · 제출 절차는 따르지 않는다(절대 하지 말 것 4).
  **4.5 Preview(12/30)** — 앱엔 없다(프롬프트만). 여러 그림 레퍼런스(Multi-Ref 베타, 9장)는 웹 · API 다 된다(API 는 새 주소가 아니라 같은 image-to-video 에 `contents[].type` 을 `refer_image` 로, `id` 를 프롬프트에서 `@id` 로) — 처음엔 옛 제품 페이지 한 장만 보고 '웹엔 없다'고 잘못 적었다(같은 날 고침 — 날짜 있는 공식 글과 대조할 것). 공식 프롬프트 스킬 · API 문서는 `store:false`(라이선스 표시 없음), 한 장 모으기 · 앞부분 자르기 스킬은 실행 도구라 요령만 15절에 옮기고 `watchFiles` 로 지문만 본다.
  앱에 4.5 가 들어오면 — 초안 → 본편(같은 초안 · 14일)을 앱이 어떻게 받는지, 여러 그림 레퍼런스 표기, 해상도 기본(지금은 1080p)부터 정한다. 누구나 볼 수 있는 공식 주소만 저장소에 적는다.
  ClawHub `klingai`(MIT-0)는 API 실행 도구라 받지 않는다. 시험 `node tools/kling-test.mjs`(요구 R28).
- **FLUX · Recraft · Ideogram · Muse(이미지 — 앱 v2026-12-2501~, 12/25 · 요구 R35)** — 앱 사양의 새 칸 `vendor` · `opts`(전용 칸 이름) · `source`(원본 크기) · `custom`(크기 한도)을 읽는다 — 모델 이름이 아니라 칸으로 가른다.
  전용 칸은 앱의 `/api/settings` 답에서는 `vendor_opts` 묶음 안에 있지만 **보낼 때는 다른 설정과 나란히** 적는다. 벡터 모델은 해상도 목록이 `SVG` 하나뿐인 것으로 알아본다. GPT 전용 규칙(비율 1:1 기본 · 크기를 OpenAI 가 정함)은 `isGpt` 로만.
  값은 `byQuality` · `withRefByQuality` · `tierPixels` · `refOnceUsd`(`sync/catalog-schema.md`). BFL · Ideogram 은 값 페이지 HTML 안의 자료를 읽는다(마크다운 표가 비어 있음) — 모양이 바뀌면 지난 값이 남고 알림이 온다.
  앱이 바뀌면 두 앱 저장소(나노바나나 `vendors.py` · `static/app.js`, 시댄스 `src/store.ts` · `src/lib/agent-inbox.ts`)의 최신 main 과 대조한다 — 이 PC 에 깔린 판만 보면 새 판을 놓친다(12/25 — 2501 로 맞추는 사이 2502 가 나왔다).
  쓰는 법은 `image-prompting.md` 11~14절 + 공식 문서 8개(원문에서 바로 — 라이선스 표시 없음). **영상(FLUX 3.1 Video · Fast · Muse Video 2)은 앱 시댄스 26.12.2501 부터 있다**(요구 R37 — `seedance-prompting.md` 17 · 18절 + 공식 문서 5개. provider `bfl` · `meta`, 해상도 이름 720p · 1080p · 2k · 4k, 빠른 판은 다른 모델 ID). 앱에 없는 것: FLUX 3 Video(키프레임 · 이어 만들기) — 추천표에 남기되 프롬프트만. 키가 없는 팀 · 옛 앱에는 안 보이니 갈래는 늘 지금 앱 목록으로 정한다. 시험 `node tools/flux-muse-video-test.mjs`. 시험 `node tools/image-vendors-test.mjs`.
- **모든 모델 · 모드 · 설정 대조(12/25 · 요구 R36)** — 앱 코드(시댄스 `src/lib/send-request.ts` · `kling.ts` · `minimax.ts` · `store.ts`, 나노바나나 `app.py _agent_batch`)를 정답으로 두고 스크립트 dry-run 판정과 견준다. 앱이 거절하지 않고 바꿔 보내는 값을 먼저 찾는다.
  설명서(`/api/agent/manual`)에 없는 규칙(클링 3.0 비율 · 사진 4장 · Omni 10초)은 `settingProblems` 에 따로 적혀 있다 — 앱이 바뀌면 여기도. 시험 `node tools/all-settings-test.mjs`.
- **넣는 파일 점검(12/25 · 요구 R39)** — 앱은 파일을 바꿔 주지 않으니 스크립트가 머리글을 읽어 형식 · 용량 · 크기 · 길이 · 회전 · 투명 · 코덱을 카드 전에 본다(이미지 `refInfo` · 영상 `mediaInfo` — 다른 프로그램 없이). 모르는 파일은 막지 않고 못 쟀다고만 적는다.
  이미지 앱 `_to_display_image` 가 회전 표시(EXIF)를 따르거나 16비트 · CMYK 를 스스로 바꾸게 되면 `send-to-nanobanana.mjs` 의 그 멈춤을 뺀다. 시험 `node tools/file-checks-test.mjs`.
- **시댄스 2.6 · 2.6 Flash(12/16 BytePlus 공개 — 2.6 전용 공식 스킬은 아직, 앱 26.12.2001 부터 2.6 · Flash 는 아직)** — **영상 기본 추천은 2.5(추천표 sota 1 — 초안 → 본편), 2.6 은 사용자가 콕 집었을 때만 · 해상도 말 없으면 1080p 바로 최종**(사용자 12/21, 요구 R29 —
  해상도 없는 2.6 은 보내기 점검이 멈추고 1080p 를 알림 · 앱 읽기의 계열 SOTA 줄은 별표대로 2.6 이되 '기본 추천은 추천표 1순위'를 덧붙임 `sotaLines`). 2.6 은 480p 가 없고
  **앱 설명서에 초안이 없다(바로 최종 — 12/21 실제 앱)**. 스크립트는 그래도 설명서의 `draft.resolution`(`DRAFT_RES` · `draftRes` — 카드 · 예상 값 · 파일 꼬리)을 따르게 해 두었다(앱이 2.6 초안을 열면 저절로), 초안 폴더는 꼬리가 아니라 draft 로, 본편 받기는 초안 꼬리(_480 · _720 …)를 바꾼다.
  2.5 공식 틀 점검은 '2.5 이후 세대'(`SD25UP`). 프롬프트는 2.6 공식 스킬이 나올 때까지 `official:sd25-pe/<앱 mode>`(sources.json `routes` — sd26-pe 가 나오면 감시가 붙이고 저절로 빠짐) + `seedance-prompting.md` 16절.
  공식 소개 원페이저(12/17): 2.6 은 전 과정 주력 · 2.6 Flash 로 콘티 안 비교 → 고른 안을 2.6 으로(다시 만듦) · 견본 프롬프트는 줄글 — 보내기 점검은 블록을 강요하지 않는다(시험이 줄글로 본다).
  시험 `node tools/seedance26-test.mjs`(요구 R29).
- 시험: `--dry-run`(아무것도 안 보냄). 실제 보내기 시험은 격리 서버(포트·캐시·백업 폴더 분리)에서 `ratio:"99:1"` 로 —
  BytePlus 가 작업을 만들기 전에 거절해 과금 0. 주소는 `FREEWILL_SD_URL`.

## 프리윌 도구 서버 (`board-app/` · `BOARD.md` — 등록 이름 `freewill-tools`, 12/21 전엔 '보드')

**12/8 — 채팅 안 결과 보드(화면)는 뺐다.** 사용자 "이미지 · 영상 많이 뽑는 사람이 쓰면 오류가 잦다 — 로컬의 한계(서버를 안 쓰기 때문) · 대공사 ·
이 MCP 디자인은 어딘가 살려 두고 나중에 서버 MCP 때 쓰고, 자동으로 깔게 만든 지금 지침에선 보드 보여 주는 건 빼자 · 롤백". 정한 것(12/8):
남기는 것 = 단계 도구 서버("잡별로 나눠서 서버처럼 나눈 것"), 이미 깐 PC = 저절로 정리, 보관 = 깃허브 `archive/board-mcp` 가지, 결과 보기 = 둘 다
(앱 화면 · 즐겨찾기 기본, 정리 · 저장은 검수 페이지). 왜 보드를 접었나: Claude 는 16MB 넘는 도구 응답을 못 읽고(12/8 실제 Claude CLI), 화면 → 서버 도구 호출이
공유 서버에 안 와(기록상 0회) 결과를 첫 응답에 실어야 했다 — 300MB 묶음 · 영상은 로컬로는 못 싣는다. 되살리려면 공개 HTTPS 저장소 주소(힉스필드 · 매그니픽처럼)가 있어야 한다.
**보드를 되살리는 일은 `archive/board-mcp` 가지에서 — 본 줄기에 보드 도구 · 화면 데이터를 다시 넣지 않는다**(요구 대장 '보관' 절).

- **플러그인이 아니다.** `board-app/install/install-board.ps1` 하나가 Node(v20+) · ffmpeg 가 없으면 휴대용을 `~/.freewill-studio/runtime` 에 받고(판 고정 · SHA256),
  서버 파일을 `board-app/board/install.json` 서명 확인 뒤 `~/.freewill-studio/board-app` 에 둔다.
- **공유 도구 서버(12/3, `board/daemon.mjs`)** — PC 에 하나(약 70MB)만 떠서 모든 대화가 HTTP MCP(`http://127.0.0.1:<포트>/mcp`)로 붙는다. 대화마다 Node 를 띄우던 옛 방식은
  대화 20개면 1.3GB 였다(사용자 "존나 무겁네 · 최대한 가볍게"). 포트 · 비밀 머리글(X-Freewill-Board) · 주소 열쇠는 `~/.freewill-studio/board/daemon.json`.
  늘 쓰는 포트(47961…)를 남이 쓰면 빈 포트로 옮기고 Claude · Codex 등록을 고친다. 시작프로그램 `Freewill Board.vbs` 가 로그인 때 창 없이 켠다.
  Claude Code(사용자 범위 `freewill-tools`, http + 머리글) · Codex(`[mcp_servers.freewill_tools]` url + http_headers). 시험 `node tools/daemon-test.mjs`.
  logic.mjs 의 대화별 상태(작업 폴더 · 견적 · 상대 앱)는 `globalThis.__fwSession`(세션마다) — 대화마다 뜨는 옛 server.mjs 에선 한 벌.
  **등록 이름은 12/21 에 `freewill-board` → `freewill-tools`(Codex `freewill_tools`)**(사용자 "보드가 아직도 잇다잖아" — 채팅의 도구 줄에 등록 이름이 그대로 보인다, 요구 R32).
  이미 깐 PC 는 서버 속 `renameInstall`(logic.mjs)이 스스로 바꾼다 — 5분마다 보고 **이 PC 의 모든 대화가 15분 넘게 조용할 때만**(열린 Claude 대화가 설정 변경을 바로 따라 도구를 잃는지 문서에 없어서 — `quietFor`), Claude 는 claude 명령으로 새 이름 먼저 · 옛 이름 빼기, Codex 는 표 이름만(백업),
  '늘 허용' 규칙은 새 이름으로 하나씩 더함(프로젝트 settings.json 은 안 건드림). 껍데기(daemon.mjs)도 새 이름으로 등록하고 옛 이름을 지운다(`--shell-same` → upgradeShell 로 퍼짐).
  'freewill' 은 플러그인 커넥터 이름이라 쓰지 않는다. 밖에 안 보이는 APPID · 머리글(X-Freewill-Board) · 파일 자리 · 시작프로그램 `Freewill Board.vbs` · 설치 표시 줄은 그대로. 시험 `node tools/install-name-test.mjs`.
- **이 PC 주소 보안(12/3)** — 이 PC 주소는 `/k/<열쇠>/` 앞머리로만 받는다(아무 웹 페이지가 127.0.0.1 로 서버를 부르던 구멍을 막음). `/sim` · `/sim/call` 같은 개발용 길은 `--http-only` 에서만.
  그래서 PATH · git · 플러그인 설치가 필요 없다. 이 .ps1 은 **ASCII 만**(PowerShell 5.1 이 BOM 없는 파일을 ANSI 로 읽음).
- 받는 길: 커넥터 `freewill_script("install-board")` + `freewill_guide("board")`(= BOARD.md). SETUP 은 세팅 때 같이 깐다(공개 주소에서 받음).
- **보내기는 도구로(12/3)** — 사용자 "대화 둘 · GPT/Claude 섞어도 안 섞이게 · 지침이 아니라 시스템이". 서버의 `freewill_estimate`(돈 안 듦 = dry-run) ·
  `freewill_send`(화면 없음)가 보내기 스크립트를 직접 돌린다(board-app/scripts 사본 — make-review 처럼 서명 · 새 대화마다, 플러그인 것과 바이트까지 같아야).
  작업 폴더 · 코드 · 씬/컷이 없으면 채운다(`문서\프리윌 작업\날짜_주제` · FW · S010 다음 컷, 대화마다 따로 = 세션 상태 autoWork). 진행은 스크립트가 `FREEWILL_STATUS_FILE` 에 jsonl 로 적고
  `freewill_wait` 가 `<작업>\05_prompts\review\보내기\`(목록.json · <id>.jsonl · <id>.log)를 읽는다. 도구 서버가 깔린 PC 에서 스크립트를 명령으로 직접 보내면 거절(`FREEWILL_FROM_BOARD=1` 만 통과) —
  안 깔린 윈도 PC 면 스크립트가 설치부터 안내(깔고 새 채팅에서). 서버가 꺼져 있으면 아무것도 안 보내고 에이전트에게 켜는 명령(시작프로그램 `Freewill Board.vbs` 를 wscript 로)과
  "새 채팅에서 다시"를 준다 — 스크립트가 직접 켜지 않는 건 커넥터 스크립트 검사(다른 프로그램 실행 금지) 때문. `--no-board` 는 서버를 켤 수 없을 때 사용자가 그래도 보내라고 할 때만(켜져 있으면 안 통함).
  시험: `node tools/prefs-test.mjs`(취향 저장 freewill_prefs · 모델 추천 1순위 자동 · 지난 작업 찾기) · `node tools/send-board-test.mjs`(가짜 홈 · 가짜 임시 폴더 · 가짜 보내기 스크립트 — 진짜 앱 · 사용자 폴더를 안 건드림).
  **프롬프트는 한 글자도 바뀌지 않게(12/21, 요구 R33)** — 다시 견적은 `base=지난 견적 번호` + 바뀐 칸 · `edits`(서버가 지난 견적 글자 그대로 가져옴). 통째로 다시 적은 프롬프트는 `lastPrompts`(그 작업 폴더의 지난 견적 · 보낸 것)와
  글자 단위로 대조(`diffHunks` — Myers)해 바뀐 곳을 견적 결과에 보이고, `set.changes_ok` 없이는 `freewill_send` 가 안 보낸다. 깨진 글자(�)는 받지 않음.
  **같은 프롬프트를 호출마다 다시 적게 하지 않는다(12/21, 요구 R34)** — 작업마다 `prompt` 대신 `prompt_file`(절대 경로 · UTF-8) 을 받아 서버가 읽는다(`readPromptFiles` — 견적 · 견적 없이 보내기 · base 의 바뀐 칸).
  여러 작업이 한 파일을 가리켜도 되고, 읽은 글은 R33 대조를 똑같이 거친다. UTF-8 아닌 파일 · 상대 경로 · prompt 와 같이 주면 멈춤. 권하는 자리 `<작업>\05_prompts\원문\<이름>.txt`(검수 페이지는 05_prompts 바로 아래 .json 만 읽어 안 섞임).
  견적 번호(`freewill_estimate` → `freewill_send(quote)`)는 세션 상태와 함께 `~/.freewill-studio/board/quotes.json`(6시간)에도 둔다 — 12/6 시나리오 QA 에서 GPT 대화를 이어 하거나 연결이 새로 붙으면 "견적 번호를 모름"으로 멈췄다. 서버가 돌리는 스크립트는 샌드박스 밖이라 연결 실패를 "샌드박스가 막는다"고 말하지 않는다(`FREEWILL_FROM_BOARD`).
- **단계 도구(12/3 — 힉스필드 · 매그니픽 조사 보고서대로)** — 사용자 "단계/서버화 · 지침은 순서대로". 단계마다 도구 하나, 결과는 데이터 + `next`(다음 도구) · `recovery`(막히면 바로 부를 도구):
  커넥터 `freewill_start`(맨 먼저 — 시작 지침 글만. 커넥터 답에 `structuredContent` 를 붙이지 않는다: Claude Code · Codex 는 그것만 보여 주고 글을 버린다) → `freewill_apps`(앱 상태, read-local-apps `--json` 사본) → `freewill_models`(추천 · 값 · model 주면 사양 + 읽을 지침 topic — official/VERSIONS.md 표)
  → `freewill_guide` → `freewill_estimate` → `freewill_send` → `freewill_wait`(최대 45초, all_terminal · poll_after_seconds) → **알리기**(결과는 앱 화면 — 나노바나나 즐겨찾기 · 시댄스 카드 ★).
  고르기 · 정리 · 저장은 사용자가 원할 때 `freewill_review(work)` — make-review `--serve --force` 로 페이지를 쓰고, 꺼져 있으면 저장 서버(`--server-child`)를 서버가 직접 띄우고
  사용자 브라우저에 연다(예전엔 에이전트가 '띄우기' 명령을 돌렸다). 지난 작업은 `freewill_works`. 채팅 안 화면은 선택 카드(`freewill_choose`) 하나뿐이고 그것도 마지막 수단 —
  묻는 순서는 앱 자체 질문 창(Claude `AskUserQuestion` · GPT `request_user_input_async`) → 커넥터 `freewill_ask` → `freewill_choose`(12/28 요구 R7). 이 순서는 logic.mjs · mcp.js · ask.js · GUIDE 3단계 · interview.md 에 같은 말로 적는다.
  옛 지침대로 보드 도구(freewill_board · board_*)를 부르면 오류 대신 갈 곳(앱 화면 · freewill_review)을 준다.
  표 승인 안내(recovery → freewill_ticket)는 스크립트가 낸 줄이고 그 번호가 이 PC 의 `ticket-ask.json` 것일 때만. 공유 서버를 멈추지 않게 새 도구의 자식 프로세스는 비동기(runAsync).
  본편 · 앱 명령 · 과금도 도구로: `freewill_final`(💰 card.final → 뒤에서 `--save-final … --wait` 를 보내기와 같은 목록 · 진행 줄로 → `freewill_wait` → 04_video_final),
  `freewill_seedance`(--do · manual, 💰 card.regenerate 는 billing), `freewill_billing`(--choices · --set-billing · --create-tab, 시댄스 과금은 사람이 앱에서). 서버가 있는 PC 에선
  보내기 스크립트가 💰 --do 도 명령줄로 직접 못 하게(BOARD_STOP_DO). 시험 `node tools/final-board-test.mjs`(가짜 앱 스크립트). GUIDE 는 단계마다 **도구:** · **도구 없으면:** 줄로 시작(단계 번호 0~9 는 그대로 — 다른 문서 · 스크립트가 가리킴).
- **저절로 정리(12/8)** — 이미 깐 PC 는 할 일 없음: 새 대화부터 보드 도구가 빠진 새 판이 붙고(옛 대화는 시작한 판으로 끝까지), 보드가 임시 폴더(`%TEMP%\freewill-board`)에 만들던
  썸네일 · 미리보기 · 원본 맞춤 캐시는 서버 속의 `sweep()` 이 하루 지나면 지운다(도구를 부를 때 · 한 시간에 한 번까지).
- 업데이트: 새 대화마다 서버(`board/live.mjs` 껍데기)가 이 저장소 `board-app/board/live.json` 의 ed25519 서명을 확인하고 서버 속(logic · board.html · 스크립트 사본)을 받는다.
  화면(app.js · app.css — 지금은 선택 카드만 씀)은 카드를 띄울 때 받는다. **고치면 `node tools/sign-live.mjs`**(비밀 열쇠는 관리 PC `~/.freewill-studio/signing/` — 저장소에 절대 안 넣음) → 커밋 → 올림.
  live.json 과 install.json 을 같이 서명한다. Actions '보드 서명 검사'가 빠진 서명을 잡는다. 시험 `node tools/live-test.mjs`.
  **raw 주소는 늘 시간 꼬리표(`?v=<2~5분 단위>`)를 붙여 받는다** — 12/4 깃허브 CDN(서울)이 gzip 요청에만 live.json 옛 사본을 12시간 넘게 내줘서
  (Node fetch 는 늘 gzip) 서버가 12/3 밤부터 새 판을 하나도 못 받았다. 퍼졌는지는 이 PC `~/.freewill-studio/board/mcp.log` 의 '받은 판' 번호로 본다.
- 껍데기(`board/server.mjs` · `board/live.mjs` · `board/daemon.mjs`)는 바꾸지 않는다 — 바꾸면 팀원이 설치 스크립트를 다시 돌려야 퍼진다(그땐 SHELL 올림 → `sign-live.mjs --shell`).
  속과 주고받는 게 그대로인 고침(12/4 받기 주소 꼬리표)은 SHELL 을 그대로 두고 `sign-live.mjs --shell-same` — SHELL 을 올리면 옛 설치가 새 속을 거절한다.
  이런 고침은 **이미 설치한 PC 에도 저절로 퍼진다**(12/4 `logic.mjs` `upgradeShell`): 서버 속이 서명된 install.json 의 껍데기와 이 PC 껍데기를 비교해
  SHELL 이 같으면 받아 바꿔 끼운다(6시간에 한 번 · `.bak` 남김 · 다음에 서버가 켜질 때부터). SHELL 이 오른 고침만 설치 스크립트를 다시 돌려야 한다.
  껍데기가 속에서 쓰는 것(INSTRUCTIONS · TOOLS · callTool · readResource · resource · TEMPLATES · serve · note · UI · selfUpdate)은 속에서 빼지 않는다.
- **공유 서버는 대화마다 판을 고정한다**(12/6 사용자 "업데이트하면 원래 채팅 보드가 애매하게 바뀌며 오류", `daemon.mjs` 세션의 `logic`): 대화를 시작할 때 쓴 서버 속 ·
  같은 판의 스크립트 · 화면 틀을 그 대화 끝까지 — 그 대화가 쥔 도구 목록과 안 어긋나게. 새 판은 새 대화부터. 화면(app.js · app.css)은 서명된 install.json 해시와
  **둘 다 맞을 때만** 바꿔 끼운다(`pullUi` — 깃허브가 파일마다 따로 늦게 바뀌어 짝이 어긋나지 않게). 옛 대화가 없어진 도구를 부르면 "새 채팅에서 다시" 안내. 시험 `live-test`.
  껍데기 파일을 새로 더하기만 한 것은 SHELL 을 안 올려도 된다(옛 설치도 새 속을 계속 받음).
- **서버 도구를 빼거나 이름을 바꾸면 `install-board.ps1` 자가 점검이 찾는 도구(지금 `freewill_send`)도 본다**(12/9 — 보드 도구를 빼고 점검은 그대로 둬 새 설치가 모두 실패, 요구 R24 · `live-test` 가 대조).
  설치를 끝까지 보려면 가짜 홈 시험 모드: `install-board.ps1 -UserHome <임시> -For none -NoPath`(등록 · 시작프로그램 안 건드림) → 끝나면 그 홈으로 `daemon.mjs --stop`.
- `board-app/scripts/*.mjs`(make-review · 보내기 둘 · read-local-apps)는 `plugins/freewill-studio/scripts/` 의 것과 **바이트까지 같아야** 한다(서명 도구가 확인) — 플러그인 것을 고치고 복사.
- 새 기능은 개발판(`freewill-studio-mcp-dev`)에서 먼저 시험해도 된다. 화면(선택 카드) 흉내 호스트 · 자동 점검은 `board-app/board/dev/`(보드 화면 점검 항목은 보관 가지 몫).
  흉내 호스트 자동 점검은 `work=` 없이는 안 돈다(이 PC 의 마지막 작업 = 사용자의 실제 작업 폴더가 뜨므로).
- GPT(Codex) 앱은 처음 등록 뒤 앱을 한 번 껐다 켜야 붙는다. Claude 는 새 대화면 된다. Mac 은 아직 없음.

## 로컬 앱 읽기 (`plugins/freewill-studio/scripts/read-local-apps.mjs`)

- 나노바나나: 실행 중일 때만 (127.0.0.1:5656). 화면 코드의 `MODEL_SPECS` 원문 + 지금 설정 + 팀/프로젝트 선택 상태.
- 시댄스: 실행 중이면 앱이 서빙하는 화면 코드, 아니면 설치 폴더(`%LOCALAPPDATA%\Programs\Freewill Seedance 2.0\resources`)의
  화면 코드에서 모델 목록과 그걸 읽는 함수들을 **내용으로** 찾아 잘라 온다. 압축된 변수 이름(`Rt`, `kA`)은 빌드마다
  바뀌므로 이름으로 찾지 말 것. 버전은 `app.asar` 머리말에서 `package.json` 만 읽는다.
- 앱 구조가 바뀌어 못 찾으면 "못 찾음"이라고 출력하고 스냅샷으로 넘어간다 — 지어내지 않는다.
- 나노바나나 모델 표는 **정의 자리 `MODEL_SPECS = {`** 에서 읽는다 — 앱 v2026-12-0901 부터 정의보다 앞에 `MODEL_SPECS[…]` 쓰는 자리가 있어, 글자만 찾으면 엉뚱한 묶음을 읽는다(12/9~12/14 모델 0개, 요구 R27).
- 시험: `FREEWILL_NB_URL`·`FREEWILL_SD_URL` 로 주소를 바꿔 가짜 서버에 붙일 수 있다.

## 모델 목록(카탈로그) · 값 — 모델이 많아져도 지침을 안 고치게 (12/3)

사용자 12/3 "대충 답해도 매뉴얼이 받쳐 줘야 · 앞으로 모델이 굉장히 많이 들어온다". Magnific · 힉스필드 방식 — 모델마다 추천 꼬리표 + 고르는 법 + 값. 모양은 `sync/catalog-schema.md`.
- **앱 사양**은 앱이 낸다(나노바나나 `MODEL_SPECS` · 시댄스 설명서) — 새 모델은 앱 업데이트로 저절로.
- **추천표** `plugins/freewill-studio/skills/freewill-generate/models.json` — 사람이 쓴다(등급 sota/recommended/other · 순위 · 용도 · 한 줄 요약 · rules). 안 적은 새 모델은 '추천 미정'.
  앱에 들어오기 전 모델도 미리 적어 둘 수 있다(12/9 나노바나나 3 — 요약에 '앱 목록에 없으면 권하지 않는다'). 값은 추천표에 적은 모델도 sync 가 미리 받는다(`withCatalogIds`), 앱 사양은 앱이 낸다.
- **값** `.../official/pricing.json` — `sync/pricing.mjs` 가 매일 공식 값 문서(BytePlus · 구글 · OpenAI 의 .md, 알리바바 모델 스튜디오 모델 페이지 — HappyWan · 싱가포르 국제 값)에서 뽑는다. 손으로 고치지 않는다. 앱 모델인데 값이 없으면 알림.
  **문서 모양이 바뀌어도 따라간다(12/8, 요구 R22)** — 이름은 대응표 없이 `modelKey` 로 잇고(새 모델도 손댈 것 없음), BytePlus 영상은 예시 값표 · 토큰 값표 두 길로 읽어 검산,
  못 읽은 날은 지난 값(`stale`)을 두고 알림에 문서의 비슷한 이름 · 고칠 곳을 적는다. 시험 `node tools/price-follow-test.mjs` · 공식 문서로 `node sync/pricing-test.mjs`.
- **커넥터**가 둘을 합쳐 스크립트의 `const FREEWILL_CATALOG = null;` 줄에 넣어 준다(`catalog()`). 스크립트는 바깥에 묻지 않는다. 시험은 `FREEWILL_CATALOG_FILE`.
- read-local-apps: 카탈로그가 있으면 모델마다 한 줄 + "모델 고르기", 자세한 건 `--model <id>`(없으면 예전 출력 그대로). 보내기 dry-run 카드에 예상 값(공식 달러) 한 줄.
- **시작 지침에는 시작에 꼭 필요한 것만**(12/25 사용자 "진짜 시작에 필요한 것만 안내하고 나머진 그 지침 찾아보기", 요구 R45) — `GUIDE.md` 는 순서(0~9단계 — 다른 문서 · 스크립트가 번호로 가리키니 그대로) ·
  꼭 지킬 넷 · 단계마다 부를 도구 · "이럴 때 → 찾아볼 곳" 표만 둔다. 새 규칙은 GUIDE 에 붙이지 말고 그 단계의 문서에 적는다:
  질문 · 확인 카드 → `interview.md` / 개인 스킬 · 로그인 · 한도 · 막힘 → `house-rules.md` / 도구가 없는 길 → `read-apps-without-node.md` / 앱별 보내기 → `send-*.md` / 폴더 · 검수 → `work-folder.md` /
  프롬프트 → 모든 영상 모델에 늘 가는 절(`seedance-prompting.md` 0~2 · 4~7절) · 모든 이미지 모델에 가는 절(`image-prompting.md` 1~9절), 한 모델만이면 그 모델 절.
  길이 한도 10,000자(`sync/start-len.mjs` 의 `START_MAX`) — 넘으면 한도를 올리지 말고 옮긴다. 예전엔 35,918자였다(공식 가이드 표 7천 자 + 단계마다 쌓인 세부). 시험 `node tools/start-guide-test.mjs`(옮긴 규칙이 제자리에 있는지까지).

## 확인

```bash
node sync/sync.mjs --dry-run
node plugins/freewill-studio/scripts/read-local-apps.mjs
```

받기·비교·검사까지 하고 파일은 안 바꾼다. 실제 반영은 GitHub Actions 가 매일 한다. 로컬에서 실제로 돌리면
`official/`, `sync/official.lock.json`, `sync/CHANGELOG.md` 가 바뀌니 커밋할 때 같이 올린다.
