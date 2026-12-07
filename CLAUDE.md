# freewill-studio 개발 규칙

## 먼저 — 요구 대장(`REQUIREMENTS.md`)

**고치기 전에 `REQUIREMENTS.md` 를 읽고, 이번 고침이 거기 적힌 사용자 요구를 깨지 않는지 대조한다.** 한 불만을 고치다 예전에 정한 요구를
조용히 깨는 일이 12/3 에 두 번 있었다(크게 보기 화질 · 반영하면 새 판 — 12/8 사용자 "패치할 때마다 놓치지 않나").
- 새 요구를 받으면 그 자리에서 대장에 항목 + **그 요구 자체를 보는 시험**(화질이면 폭, 회차면 개수)을 더한다. `node tools/req-check.mjs` 가 시험이 있는지 본다(Actions 도).
- 요구끼리 부딪히면 짐작하지 말고 사용자에게 묻는다.
- 서브에이전트에게 고치기 · 검토를 맡기면 프롬프트에 "`REQUIREMENTS.md` · `CLAUDE.md` 를 먼저 읽고 지킬 것"을 넣는다(서브에이전트는 넘겨준 것만 안다).
- 올리기 전: 시험 묶음(아래 각 절의 `node tools/*-test.mjs` — send-board · final-board · prefs · live · daemon · guard) + `node tools/req-check.mjs`,
  보드 화면을 바꿨으면 실제 Claude 흉내 · GPT 흉내 자동 점검(보드 절).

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
   공식 스킬과 다르게 써야 할 부분은 `GUIDE.md` 4단계 대응표의 "건너뛰는 부분"에 적는다.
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

- 공식 스킬 추가·삭제: `sync/sources.json` 의 `tracked` + `GUIDE.md` 4단계 대응표 (+ `models` 목록)
- **추천 문서에 모델 이름을 박지 말 것** — "GPT 계열 SOTA"처럼 쓴다. 실제 이름은 `read-local-apps` 가 앱의 `SOTA_MODELS`(모델 메뉴 별표)에서, 없는 계열은 이름에서 고르고(등급 먼저, 그다음 버전), 설정은 보내기 스크립트가 그대로 넘긴다.
  새 모델 · 옵션은 매일 동기화가 이슈로 알린다(`sync.mjs` `watchApps`). 사람이 할 일은 사용 요령 · 비용 차이 적기와 등급 이름이 새로 생겼을 때 `tierOf` 고치기(`read-local-apps.mjs`).
- 앱에 모델이 추가·변경됨: `references/app-rules.md` (앱 MCP 의 규칙 도구가 생기면 이 파일은 지운다)
  - 나노바나나 원본: `나노바나나 api/static/app.js` 의 `MODEL_SPECS`
  - 시댄스 원본: 렌더러의 모델 목록(`Rt`)과 2.5 사양(`kA`) — 설치본 `resources/dist/assets/index-*.js`

## 원격 커넥터 (`connector/`)

- Cloudflare 워커 `freewill-mcp` (`https://freewill-mcp.production-khu.workers.dev/mcp`). 상태 없는 MCP(Streamable HTTP, JSON 응답).
- 도구 두 개: `freewill_guide(topic, part)` 지침·공식 스킬, `freewill_script(name)` 앱 스크립트 원문. **GitHub main 의 raw 파일을
  5분 캐시로 그대로** 내려준다 — 그래서 저장소만 고치면 커넥터는 손댈 일이 없다.
- 손대야 하는 경우: 파일을 새로 추가하거나 경로가 바뀌면 `worker.js` 의 `GUIDES`·`SCRIPTS` 표를 고치고 `connector/` 에서 `npx wrangler deploy`.
- 긴 문서(시댄스 2.5 공식 스킬 9만 자)는 3.6만 자씩 `part` 로 나눈다 — 클라이언트 도구 응답 한도 때문.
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
- 시험: `--dry-run`(아무것도 안 보냄). 실제 보내기 시험은 격리 서버(포트·캐시·백업 폴더 분리)에서 `ratio:"99:1"` 로 —
  BytePlus 가 작업을 만들기 전에 거절해 과금 0. 주소는 `FREEWILL_SD_URL`.

## 채팅 안 검수 보드 (`board-app/` · `BOARD.md`)

보드 = 작업 폴더 결과를 채팅 안에 띄우는 로컬 MCP 서버. 12/3 한 번 넣었다 뺀 뒤(플러그인 · Node · ffmpeg · 여러 번 승인 요구), 사용자 12/3 "공식으로 옮겨" — 지금 모양:
- **플러그인이 아니다.** `board-app/install/install-board.ps1` 하나가 Node(v20+) · ffmpeg 가 없으면 휴대용을 `~/.freewill-studio/runtime` 에 받고(판 고정 · SHA256),
  보드 파일을 `board-app/board/install.json` 서명 확인 뒤 `~/.freewill-studio/board-app` 에 둔다.
- **공유 보드 서버(12/3, `board/daemon.mjs`)** — PC 에 하나(약 70MB)만 떠서 모든 대화가 HTTP MCP(`http://127.0.0.1:<포트>/mcp`)로 붙는다. 대화마다 Node 를 띄우던 옛 방식은
  대화 20개면 1.3GB 였다(사용자 "존나 무겁네 · 최대한 가볍게"). 포트 · 비밀 머리글(X-Freewill-Board) · 주소 열쇠는 `~/.freewill-studio/board/daemon.json`.
  늘 쓰는 포트(47961…)를 남이 쓰면 빈 포트로 옮기고 Claude · Codex 등록을 고친다. 시작프로그램 `Freewill Board.vbs` 가 로그인 때 창 없이 켠다.
  Claude Code(사용자 범위 `freewill-board`, http + 머리글) · Codex(`[mcp_servers.freewill_board]` url + http_headers). 시험 `node tools/daemon-test.mjs`.
  logic.mjs 의 대화별 상태(작업 폴더 · 읽어 둔 모델 · 상대 앱)는 `globalThis.__fwSession`(세션마다) — 대화마다 뜨는 옛 server.mjs 에선 한 벌.
- **이 PC 주소 보안(12/3)** — 그림 · 영상 · 받기 주소는 `/k/<열쇠>/` 앞머리로만 받는다(아무 웹 페이지가 127.0.0.1 로 보드를 부르던 구멍을 막음). `/sim` · `/sim/call` 같은 개발용 길은 `--http-only` 에서만.
  그래서 PATH · git · 플러그인 설치가 필요 없다. 이 .ps1 은 **ASCII 만**(PowerShell 5.1 이 BOM 없는 파일을 ANSI 로 읽음).
- 받는 길: 커넥터 `freewill_script("install-board")` + `freewill_guide("board")`(= BOARD.md). 시작 지침엔 한 줄("보드를 찾으면 board 대로 — 그 말이 동의"). SETUP 은 세팅 때 같이 깐다(공개 주소에서 받음).
- **보내기 = 보드(12/3)** — 사용자 "힉스필드처럼 만들면 무조건 떠야 · 대화 둘 · GPT/Claude 섞어도 안 섞이게 · 지침이 아니라 시스템이". 보드 서버의 `freewill_estimate`(돈 안 듦 = dry-run) ·
  `freewill_send`(12/6 부터 화면 없음 — 힉스필드 batch 처럼 보내기 · 기다리기는 화면 없이, 결과 보드는 다 끝난 뒤 `freewill_board` 로 한 번 · 사용자 "마지막 보드만")가 보내기 스크립트를 직접 돌린다(board-app/scripts 사본 — make-review 처럼 서명 · 새 대화마다, 플러그인 것과 바이트까지 같아야).
  작업 폴더 · 코드 · 씬/컷이 없으면 채운다(`문서\프리윌 작업\날짜_주제` · FW · S010 다음 컷, 대화마다 따로 = 세션 상태 autoWork). 진행은 스크립트가 `FREEWILL_STATUS_FILE` 에 jsonl 로 적고
  보드가 `<작업>\05_prompts\review\보내기\`(목록.json · <id>.jsonl · <id>.log)를 읽어 '만드는 중' · '실패' 카드. 보드가 깔린 PC 에서 스크립트를 명령으로 직접 보내면 거절(`FREEWILL_FROM_BOARD=1` 만 통과) — **생성은 늘 보드와 함께**(12/5 사용자 "무조건 떠야 · 없으면 깔아서 · 생성은 당연히"): 보드가 안 깔린 윈도 PC 면 스크립트가 보드 설치부터 안내(깔고 새 채팅에서 보드와 함께 생성).
  보드 서버가 꺼져 있으면 아무것도 안 보내고 에이전트에게 켜는 명령(시작프로그램 `Freewill Board.vbs` 를 wscript 로)과 "새 채팅에서 다시"를 준다 —
  스크립트가 직접 켜지 않는 건 커넥터 스크립트 검사(다른 프로그램 실행 금지) 때문. `--no-board` 는 보드 서버를 켤 수 없을 때 사용자가 그래도 보내라고 할 때만(켜져 있으면 안 통함).
  시험: `node tools/prefs-test.mjs`(12/6 취향 저장 freewill_prefs · 모델 추천 1순위 자동 · 지난 작업 찾기) · `node tools/send-board-test.mjs`(가짜 홈 · 가짜 보내기 스크립트 — 진짜 앱 · 사용자 폴더를 안 건드림, 12/3 15개).
  견적 번호(`freewill_estimate` → `freewill_send(quote)`)는 세션 상태와 함께 `~/.freewill-studio/board/quotes.json`(6시간)에도 둔다 — 12/6 시나리오 QA 에서 GPT 대화를 이어 하거나 연결이 새로 붙으면 "견적 번호를 모름"으로 멈췄다. 보드가 돌리는 스크립트는 샌드박스 밖이라 연결 실패를 "샌드박스가 막는다"고 말하지 않는다(`FREEWILL_FROM_BOARD`).
- **단계 도구(12/3 — 힉스필드 · 매그니픽 조사 보고서대로)** — 사용자 "단계/서버화 · 지침은 순서대로". 단계마다 도구 하나, 결과는 데이터 + `next`(다음 도구) · `recovery`(막히면 바로 부를 도구):
  커넥터 `freewill_start`(맨 먼저 — 시작 지침 + 단계 표 `START_STEPS`) → 보드 `freewill_apps`(앱 상태, read-local-apps `--json` 사본) → `freewill_models`(추천 · 값 · model 주면 사양 + 읽을 지침 topic — official/VERSIONS.md 표)
  → `freewill_guide` → `freewill_estimate` → `freewill_send`(보드 화면) → `freewill_wait`(최대 55초, all_terminal · poll_after_seconds) → `freewill_board` · `_apply`.
  표 승인 안내(recovery → freewill_ticket)는 스크립트가 낸 줄이고 그 번호가 이 PC 의 `ticket-ask.json` 것일 때만. 공유 서버를 멈추지 않게 새 도구의 자식 프로세스는 비동기(runAsync) —
  (12/3 늦게) 옛 spawnSync(make-review --board-json · ffprobe · --apply · 다운로드 폴더)도 모두 비동기(runAsyncExe · model() 같은 작업은 한 번만 돌고 나눠 씀).
  본편 · 앱 명령 · 과금도 도구로: `freewill_final`(💰 card.final → 뒤에서 `--save-final … --wait` 를 보내기와 같은 목록 · 진행 줄로 → 보드 '만드는 중' → 04_video_final),
  `freewill_seedance`(--do · manual, 💰 card.regenerate 는 billing), `freewill_billing`(--choices · --set-billing · --create-tab, 시댄스 과금은 사람이 앱에서). 보드가 있는 PC 에선
  보내기 스크립트가 💰 --do 도 명령줄로 직접 못 하게(BOARD_STOP_DO). 시험 `node tools/final-board-test.mjs`(13개 — 가짜 앱 스크립트). GUIDE 는 단계마다 **도구:** · **보드 없으면:** 줄로 시작(단계 번호 0~9 는 그대로 — 다른 문서 · 스크립트가 가리킴).
- 업데이트: 새 대화마다 보드 서버(`board/live.mjs` 껍데기)가 이 저장소 `board-app/board/live.json` 의 ed25519 서명을 확인하고 서버 속(logic · board.html · make-review)을 받는다.
  화면(app.js · app.css)은 보드를 띄울 때마다 받는다. **고치면 `node tools/sign-live.mjs`**(비밀 열쇠는 관리 PC `~/.freewill-studio/signing/` — 저장소에 절대 안 넣음) → 커밋 → 올림.
  live.json 과 install.json 을 같이 서명한다. Actions '보드 서명 검사'가 빠진 서명을 잡는다. 시험 `node tools/live-test.mjs`.
  **raw 주소는 늘 시간 꼬리표(`?v=<2~5분 단위>`)를 붙여 받는다** — 12/4 깃허브 CDN(서울)이 gzip 요청에만 live.json 옛 사본을 12시간 넘게 내줘서
  (Node fetch 는 늘 gzip) 보드 서버가 12/3 밤부터 새 판을 하나도 못 받았다. 퍼졌는지는 이 PC `~/.freewill-studio/board/mcp.log` 의 '받은 판' 번호로 본다.
- 껍데기(`board/server.mjs` · `board/live.mjs` · `board/daemon.mjs`)는 바꾸지 않는다 — 바꾸면 팀원이 설치 스크립트를 다시 돌려야 퍼진다(그땐 SHELL 올림 → `sign-live.mjs --shell`).
  속과 주고받는 게 그대로인 고침(12/4 받기 주소 꼬리표)은 SHELL 을 그대로 두고 `sign-live.mjs --shell-same` — SHELL 을 올리면 옛 설치가 새 속을 거절한다.
  이런 고침은 **이미 설치한 PC 에도 저절로 퍼진다**(12/4 `logic.mjs` `upgradeShell`): 서버 속이 서명된 install.json 의 껍데기와 이 PC 껍데기를 비교해
  SHELL 이 같으면 받아 바꿔 끼운다(6시간에 한 번 · `.bak` 남김 · 다음에 보드 서버가 켜질 때부터). SHELL 이 오른 고침만 설치 스크립트를 다시 돌려야 한다.
- **공유 서버는 대화마다 판을 고정한다**(12/6 사용자 "업데이트하면 원래 채팅 보드가 애매하게 바뀌며 오류", `daemon.mjs` 세션의 `logic`): 대화를 시작할 때 쓴 서버 속 ·
  같은 판의 스크립트 · 화면 틀을 그 대화 끝까지 — 그 대화가 쥔 도구 목록과 안 어긋나게. 새 판은 새 대화부터. 화면(app.js · app.css)은 서명된 install.json 해시와
  **둘 다 맞을 때만** 바꿔 끼운다(`pullUi` — 깃허브가 파일마다 따로 늦게 바뀌어 짝이 어긋나지 않게). 옛 대화가 없어진 도구를 부르면 "새 채팅에서 다시" 안내. 시험 `live-test`(18).
  껍데기 파일을 새로 더하기만 한 것은 SHELL 을 안 올려도 된다(옛 설치도 새 속을 계속 받음).
- `board-app/scripts/make-review.mjs` 는 `plugins/freewill-studio/scripts/make-review.mjs` 와 **바이트까지 같아야** 한다(서명 도구가 확인) — 플러그인 것을 고치고 복사.
- 새 기능은 개발판(`freewill-studio-mcp-dev`)에서 먼저 시험해도 된다. 보드 자동 점검(qa)은 `board-app/board/dev/`.
- **보드 회차: 반영하면 그 회차는 끝, 다음 보드엔 그 뒤에 새로 나온 것만**(고른 것 · 안 고른 것 모두 뺌 — 사용자 12/2 "피드백 줬으면 새 판", 12/8 "셀렉한 게 보드에
  나오는 건 진짜 심각"). 12/3 "반영하자마자 보드가 비었다"를 고치며 지난 회차까지 보이게 바꿔 이걸 깼다(12/8 되돌림) — 빈 보드는 '새 결과를 기다리는 중' 안내로,
  지난 것까지는 사용자가 말할 때만 `freewill_board(all=true)`. 시험 `send-board-test` '회차:'.
- **보드 화질은 낮추지 않는다**(사용자 12/2 "크게 보면 흐림" → 고화질, 12/8 "화질 좋게 해 달라고 분명 했었음"). 12/3 가볍게(썸네일만 싣고 큰 그림은 화면이 board_heavy 로)가
  실제 Claude 에선 큰 그림이 영영 안 와 480px 썸네일이 늘어나 보였다 — **공유 보드 서버(12/3~)에선 Claude 화면 → 서버 도구 호출이 서버에 안 온다**(기록상 0회).
  그래서 가볍게는 그 대화의 화면이 도구를 부른 게 확인됐을 때만(`appCalls`). 싣는 것 · 용량 · 인코딩을 바꾸면 **실제 Claude 흉내** 점검을 꼭 돌린다:
  `/sim?claude=1&real=1&forceC=1&qa=1&work=<시험용 작업 복사본>` — real=1 은 화면 → 서버 도구를 막는다(실제와 같게, 12/2 옛 방식 흉내는 `tools=1`).
  '크게 보기 화질'(이미지 1000px · 영상 600px 이상) 항목이 통과해야 올린다.
  **Claude 는 16MB 가 넘는 도구 응답을 아예 못 읽는다**(12/8 실제 Claude CLI 로 확인 — 보드 자체가 안 뜸). 그래서 보드 응답 하나에 싣는 그림 · 영상은 합계 11MB(테이크 하나면 13.5MB) —
  결과가 6개 이하거나 테이크 하나면 원본(안 들어가면 원본 해상도 그대로 용량만 줄여서), 나머지는 미리보기 · 큰 그림. 원본을 끝없이 보려면 https 저장소 주소(힉스필드처럼)가 있어야 한다. 자동 점검은 `work=` 없이는 안 돈다(이 PC 의 마지막 작업 = 사용자의 실제 작업 폴더가 뜨므로).
- GPT(Codex) 앱은 처음 등록 뒤 앱을 한 번 껐다 켜야 붙는다. Claude 는 새 대화면 된다. Mac 은 아직 없음.

## 로컬 앱 읽기 (`plugins/freewill-studio/scripts/read-local-apps.mjs`)

- 나노바나나: 실행 중일 때만 (127.0.0.1:5656). 화면 코드의 `MODEL_SPECS` 원문 + 지금 설정 + 팀/프로젝트 선택 상태.
- 시댄스: 실행 중이면 앱이 서빙하는 화면 코드, 아니면 설치 폴더(`%LOCALAPPDATA%\Programs\Freewill Seedance 2.0\resources`)의
  화면 코드에서 모델 목록과 그걸 읽는 함수들을 **내용으로** 찾아 잘라 온다. 압축된 변수 이름(`Rt`, `kA`)은 빌드마다
  바뀌므로 이름으로 찾지 말 것. 버전은 `app.asar` 머리말에서 `package.json` 만 읽는다.
- 앱 구조가 바뀌어 못 찾으면 "못 찾음"이라고 출력하고 스냅샷으로 넘어간다 — 지어내지 않는다.
- 시험: `FREEWILL_NB_URL`·`FREEWILL_SD_URL` 로 주소를 바꿔 가짜 서버에 붙일 수 있다.

## 모델 목록(카탈로그) · 값 — 모델이 많아져도 지침을 안 고치게 (12/3)

사용자 12/3 "대충 답해도 매뉴얼이 받쳐 줘야 · 앞으로 모델이 굉장히 많이 들어온다". Magnific · 힉스필드 방식 — 모델마다 추천 꼬리표 + 고르는 법 + 값. 모양은 `sync/catalog-schema.md`.
- **앱 사양**은 앱이 낸다(나노바나나 `MODEL_SPECS` · 시댄스 설명서) — 새 모델은 앱 업데이트로 저절로.
- **추천표** `plugins/freewill-studio/skills/freewill-generate/models.json` — 사람이 쓴다(등급 sota/recommended/other · 순위 · 용도 · 한 줄 요약 · rules). 안 적은 새 모델은 '추천 미정'.
- **값** `.../official/pricing.json` — `sync/pricing.mjs` 가 매일 공식 값 문서(BytePlus · 구글 · OpenAI 의 .md)에서 뽑는다. 손으로 고치지 않는다. 앱 모델인데 값이 없으면 알림.
- **커넥터**가 둘을 합쳐 스크립트의 `const FREEWILL_CATALOG = null;` 줄에 넣어 준다(`catalog()`). 스크립트는 바깥에 묻지 않는다. 시험은 `FREEWILL_CATALOG_FILE`.
- read-local-apps: 카탈로그가 있으면 모델마다 한 줄 + "모델 고르기", 자세한 건 `--model <id>`(없으면 예전 출력 그대로). 보내기 dry-run 카드에 예상 값(공식 달러) 한 줄.
- **시작 지침을 가볍게** — 6단계의 앱별 절차는 `references/send-nanobanana.md` · `send-seedance.md`(topic 같은 이름, VERSIONED 에도), 커뮤니티 가이드 표는 start 에서 뺌(versions 에만).
  start 24,534자(12/3, 한도 36,000). 지침에 모델 이름 · 값 · 모드 표를 늘어놓지 말고 카탈로그 · 모델별 지침으로.

## 확인

```bash
node sync/sync.mjs --dry-run
node plugins/freewill-studio/scripts/read-local-apps.mjs
```

받기·비교·검사까지 하고 파일은 안 바꾼다. 실제 반영은 GitHub Actions 가 매일 한다. 로컬에서 실제로 돌리면
`official/`, `sync/official.lock.json`, `sync/CHANGELOG.md` 가 바뀌니 커밋할 때 같이 올린다.
