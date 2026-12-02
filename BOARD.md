# 프리윌 보드 세팅 (채팅 안 검수 보드)

**사람이 할 일**: 새 대화에서 "보드 불러와"(또는 "프리윌 보드 깔아 줘") — 실행 승인 → (GPT 는 앱을 한 번 껐다 켜기) → 새 대화 열기.
**깔고 나면 업데이트는 할 일 없음** — 새 대화를 열 때마다 보드가 스스로 최신 판을 받는다.
처음 세팅(SETUP.md)으로 깐 사람은 보드가 이미 들어 있다. 이 파일은 예전에 깔아 보드가 없거나, 보드를 꺼 둔 사람용이다.

보드가 하는 일: 작업 폴더에 나온 이미지 · 영상을 채팅 안에 씬 · 컷 번호대로 띄우고, OK · KEEP · NG · 메모를 골라 "채팅으로 보내기"로 반영한다.
생성 · 과금은 하지 않는다. 앱(나노바나나 · 시댄스)과 원래 쓰던 검수 페이지는 그대로 둔다.

---

## 에이전트에게

보드는 **공식 플러그인 `freewill-studio@freewill`(프리윌 스튜디오 MCP) 안에 들어 있다**. 그러니 "보드 설치" = 공식 플러그인을 깔거나 최신으로 올리는 것이다.
- Codex: 공식 플러그인 하나에 커넥터 + 보드가 같이 들어 있다.
- Claude: 공식 플러그인에는 보드만 있다(커넥터는 Claude 설정 → 커넥터에 따로 — 그대로 둔다).
- `freewill-studio-dev@freewill-dev`(개발판)는 시험용이다 — 팀원에게 깔지 않는다. 켜져 있으면 보드가 두 개 잡히니 끄자고 한다.

지킬 것
- 이 파일에 적힌 명령만 실행한다. 다른 설정 · 플러그인 · MCP 서버는 바꾸거나 지우지 않는다.
- 키 · 토큰 · 비밀번호를 묻거나 입력하지 않는다. 아무것도 새로 내려받아 설치하지 않는다(Node · ffmpeg 포함 — 없으면 알리기만).
- 실행 승인을 물을 때는 무엇을 하는 명령인지 한 줄로 알린다. 명령이 GitHub 에 닿아야 하므로 Codex 는 샌드박스 밖(네트워크 허용)으로.

### 0. 지금 어떤가

사용자가 "보드 띄워 · 불러와 · 열어 · 보여 줘"처럼 말했으면 그건 이 보드다(시댄스 카드 목록 등으로 짐작하지 않는다).

1. 이 대화의 도구 목록에 이름이 `freewill_board` 로 끝나는 도구가 있으면 **된 상태** — 띄워 달라고 했으면 바로 그 도구를 부른다. 설치 · 업데이트할 것 없음.
2. 없으면 `freewill_script("read-local-apps")` 를 받아 돌려 **'채팅 안 보드' 줄**을 본다(설정 파일만 읽음).
   - **켜짐**인데 도구가 없음 → 이 대화가 켜기 전에 열린 것. "새 대화를 열어 주세요(GPT 는 앱을 한 번 껐다 켜고)".
   - **꺼짐** → "보드가 꺼져 있어요. 켤까요?" → 좋다면 아래 '켜기'.
   - **옛 판(보드 없음)** · **안 깔림** → "보드를 깔까요(프리윌 플러그인을 최신으로)?" → 좋다면 1 · 2 · 3번.
   - **시험용 개발판도 켜져 있음** → "시험용 개발판이 같이 켜져 있어 보드가 두 개 잡혀요. 개발판은 끌까요?" → 좋다면 아래 '개발판 끄기'.

켜기 · 끄기(실행 파일 찾기는 2 · 3번의 방법)
- Claude 켜기: `& $cl plugin enable freewill-studio@freewill` · 개발판 끄기: `& $cl plugin disable freewill-studio-dev@freewill-dev` → "새 대화를 열어 주세요".
- Codex 는 켜고 끄는 명령이 없다 — `~/.codex/config.toml` 을 같은 폴더에 사본(`config.toml.bak-board-<날짜>`)으로 남긴 뒤, 그 플러그인의 표
  (`[plugins."freewill-studio@freewill"]` · 개발판은 `[plugins."freewill-studio-dev@freewill-dev"]`) 아래 `enabled = …` **한 줄만** 바꾼다(다른 줄은 건드리지 않는다)
  → "GPT 앱을 한 번 껐다 켜고 새 대화를 열어 주세요".
켜기 · 끄기는 사용자가 좋다고 할 때만 한다(일부러 그렇게 둔 것일 수 있다).

### 1. 먼저 확인(읽기만)

1. `node -v` — **없으면 멈춘다.** "보드는 Node(LTS)가 있어야 돌아요 — 설치는 TA팀에 문의"라고 알린다.
2. `ffmpeg -version` — 없으면 계속하되 "영상 썸네일 · 미리보기가 안 나올 수 있어요(TA팀 문의)"라고 알린다.

### 2. Codex (GPT 앱 · CLI)

1. codex 실행 파일 — `CODEX_CLI_PATH` → PATH 의 `codex` → (Windows) `%LOCALAPPDATA%\OpenAI\Codex\bin\*\codex.exe` 중 가장 최근 것.
   ```powershell
   $cx = $env:CODEX_CLI_PATH
   if (-not $cx) { $cx = (Get-Command codex -ErrorAction SilentlyContinue).Source }
   if (-not $cx) { $cx = (Get-ChildItem "$env:LOCALAPPDATA\OpenAI\Codex\bin\*\codex.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName }
   ```
2. 공식 플러그인을 최신으로(없으면 깔기).
   ```powershell
   & $cx plugin marketplace upgrade freewill
   & $cx plugin add freewill-studio@freewill
   ```
   마켓플레이스가 없다고 하면 `& $cx plugin marketplace add https://github.com/productionkhu-tech/freewill-studio-mcp.git` 를 먼저.
3. `& $cx mcp list` 에 `freewill`(커넥터)과 `freewill_board`(보드)가 보이는지 확인한다.
4. "GPT(Codex) 앱을 한 번 껐다 켜고(트레이에서 종료) 새 대화를 열어 주세요 — 처음 한 번만이에요. 그다음부터 업데이트는 새 대화만 열면 자동이에요."
   (GPT 앱은 실행 중에 새로 깔거나 바뀐 플러그인을 다시 켜기 전까지 새 대화에 붙이지 않는다 — 2026-12-02 확인.)

### 3. Claude (데스크톱 앱 Code 탭)

1. claude 실행 파일 — PATH 의 `claude` → 데스크톱 앱에 든 것 중 가장 최근 것.
   ```powershell
   $cl = (Get-Command claude -ErrorAction SilentlyContinue).Source
   if (-not $cl) { $cl = (Get-ChildItem "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\*\claude.exe", "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\claude.exe", "$env:APPDATA\Claude\claude-code\*\*\claude.exe", "$env:APPDATA\Claude\claude-code\*\claude.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName }
   ```
   Mac 은 `command -v claude`. 못 찾으면 멈추고 "보드 설치는 TA팀에 문의"라고 알린다(짐작한 경로로 실행하지 않는다).
2. 공식 플러그인을 깐다(있으면 최신으로).
   ```powershell
   & $cl plugin marketplace add productionkhu-tech/freewill-studio-mcp
   & $cl plugin install freewill-studio@freewill
   ```
   이미 있다고 하면 `& $cl plugin marketplace update freewill` → `& $cl plugin update freewill-studio@freewill`.
   이 플러그인에는 커넥터가 없다 — Claude 설정 → 커넥터의 '프리윌 스튜디오 MCP' 는 그대로 둔다(없으면 SETUP.md 2번으로 연결).
3. "새 대화를 열어 주세요(앱을 다시 켤 필요 없어요). 그다음부터 업데이트는 새 대화만 열면 자동이에요."

### 4. 그 밖

- Antigravity: 채팅 안 보드가 안 뜬다(MCP 앱 화면을 아직 안 그림). 결과는 원래대로 검수 페이지로 본다 — 설치하지 않는다.
- claude.ai 웹 · ChatGPT 웹 · Cowork: PC 명령을 못 돌려 설치할 수 없다 — 데스크톱 앱에서 하라고 알린다.

### 5. 알려 줄 것

- 이미지 · 영상 결과가 나오면 보드가 채팅에 뜬다. 고르고 **채팅으로 보내기**를 누르면 반영(Claude 는 복사 → 채팅창에 붙여 넣기).
- "보드 띄우지 마"라고 하면 늘 끄고, "다시 띄워"라고 하면 켠다.
- 업데이트: 할 일 없음 — 새 대화를 열면 최신. 확인은 보드 아래 줄 ⓘ(판 정보).
- 대화를 많이 열어 두면 대화마다 보드 서버가 하나씩(약 60MB) 떠 있다 — 안 쓰는 옛 대화는 닫거나 보관하면 가벼워진다.
