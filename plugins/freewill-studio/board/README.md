# 프리윌 보드(개발판) — `freewill-mcp-dev`

작업 폴더의 생성 결과를 **채팅 안 검수 보드**(MCP 앱 화면)로 띄우는 로컬 MCP 서버. 생성 · 과금 없음.
`dev` 브랜치에서만 시험 중이다 — 플러그인 설정(`plugin.json` · `.codex-mcp.json`)에는 아직 넣지 않았다.

## 쓰는 법

- "보드 띄워 줘 <작업 폴더>" → `freewill_board(work)` — 씬 · 컷 번호대로 카드, 테이크 칩, OK · 보류 · 다시, 받기, 레퍼런스로.
- 보드에서 고르고 **채팅으로 보내기** → `[검수 N회차] …` 글(한 줄에 테이크 하나) → 에이전트가 `freewill_board_apply(text)`.
  반영은 검수 페이지 저장과 같다(`make-review --apply`): OK 제자리 · 보류 hold/ · 다시 = 탈락(우리 사본만 지움) · 받지 않은 영상은 OK · 보류만 받음.
- 보드는 스스로 채팅에 글을 보내지 않는다. 사람이 누를 때만.

## 등록(이 PC)

```
claude mcp add -s user freewill-mcp-dev -- node <이 폴더>/server.mjs
```

Codex(`~/.codex/config.toml`):

```toml
[mcp_servers.freewill_mcp_dev]
command = "node"
args = ['<이 폴더>/server.mjs']
tool_timeout_sec = 180
```

## 구조

- `server.mjs` — 표준 입출력 MCP + 그림 서버(127.0.0.1, 7961 부터 빈 포트). 연결만.
- `logic.mjs` — 실제 동작(부를 때마다 새로 읽음). 데이터는 `make-review.mjs --board-json`(읽기만).
- `board.html` — 고정 틀. 보드 내용 `app.js` · `app.css` 는 도구 결과 `_meta["freewill/app"]` 로 실려 간다(고쳐도 다시 부르면 최신).
- 호스트마다 그림 · 영상 길이 다르다:
  - Claude Code — 리소스 · 도구 부르기 막힘 → 썸네일 + 앞 6초 미리보기를 도구 결과에 싣는다.
  - Codex — `<video>` 길이 다 막힘 → 화면이 직접 푼다(WebCodecs + WebAudio, `freewill://wc/`). 받기는 서버가 다운로드 폴더로 복사.
- 임시 파일: 썸네일 · 보기용 영상은 OS 임시 폴더 `freewill-board/`(7일 지나면 지움), 마지막 작업 · 기록은 `~/.freewill-studio/board/`.

## 자동 점검

`node server.mjs --http-only --port 7981` → `http://127.0.0.1:7981/sim?<모드>&qa=1&work=<시험용 작업 폴더>`.
모드 넷 다 돌린다: `claude=1&forceC=1` · `claude=1&forceC=1&link=ok` · `codex=1` · `codex=1&nodirect=1`. 결과 `~/.freewill-studio/board/qa-result.json`.
**반영(apply)은 시험용 작업 폴더에서만** — 실제 작업에서 돌리면 파일이 옮겨지고 지워진다.
