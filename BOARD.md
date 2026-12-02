# 프리윌 보드 세팅 (채팅 안 검수 보드)

**사람이 할 일**: 새 대화에서 "프리윌 보드 깔아 줘"라고 말하기(또는 이 파일을 넣고 "이대로 세팅해 줘").
그다음엔 실행 승인 → (GPT 는 앱을 한 번 껐다 켜기) → 새 대화 열기만 하면 됨.
**깔고 나면 업데이트는 할 일 없음** — 새 대화를 열 때마다 보드가 스스로 최신 판을 받는다.

보드가 하는 일: 작업 폴더에 나온 이미지 · 영상을 채팅 안에 씬 · 컷 번호대로 띄우고, OK · KEEP · NG · 메모를 골라 "채팅으로 보내기"로 반영한다.
생성 · 과금은 하지 않는다. 앱(나노바나나 · 시댄스)과 원래 쓰던 검수 페이지는 그대로 둔다.

---

## 에이전트에게

이 사용자의 PC 에 **프리윌 보드**(로컬 MCP 플러그인 `freewill-studio-dev`)를 설치한다. 프리윌 스튜디오 MCP 커넥터와 **같이** 쓰는 것이다(커넥터는 그대로 둔다).

지킬 것
- 이 파일에 적힌 명령만 실행한다. 다른 설정 · 플러그인 · MCP 서버는 바꾸거나 지우지 않는다.
- 키 · 토큰 · 비밀번호를 묻거나 입력하지 않는다. 아무것도 새로 내려받아 설치하지 않는다(Node · ffmpeg 포함 — 없으면 알리기만).
- 실행 승인을 물을 때는 무엇을 하는 명령인지 한 줄로 알린다.

| 이름 | 값 |
|---|---|
| 보드 저장소(마켓플레이스) | `https://github.com/productionkhu-tech/freewill-studio-mcp-dev.git` (`productionkhu-tech/freewill-studio-mcp-dev`) |
| 마켓플레이스 이름 · 플러그인 | `freewill-dev` · `freewill-studio-dev@freewill-dev` |

### 0. 이미 깔려 있나 · 꺼져 있나

사용자가 "보드 띄워 · 불러와 · 열어 · 보여 줘"처럼 말했으면 그건 이 보드다(시댄스 카드 목록 등으로 짐작하지 않는다).

1. 이 대화의 도구 목록에 이름이 `freewill_board` 로 끝나는 도구가 있으면 **깔려서 켜진 상태** — 설치 · 업데이트할 것이 없다(보드 서버가 새 대화마다 최신 판을 받는다).
   보드를 띄워 달라고 했으면 바로 그 도구를 부른다. 설치 · 업데이트를 물었으면 "이미 깔려 있어요. 업데이트는 새 대화를 열면 자동이에요. 보드 아래 줄 ⓘ(판 정보)에서 받은 판 시각을 볼 수 있어요"라고 알린다.
   판 정보에 '옛 껍데기'라고 나오면 아래 설치 명령을 한 번 더 돌리면 된다(업데이트가 된다).
2. 도구가 없으면 **"안 깔림"이라고 바로 말하지 말고**, 깔려 있는데 꺼졌는지 먼저 본다 — **설정 파일을 읽기만** 하면 된다(명령 · 승인 필요 없음, 샌드박스에서도 됨).
   - Claude: `~/.claude/settings.json` 의 `enabledPlugins` 에 `"freewill-studio-dev@freewill-dev": false` 가 있으면 꺼진 것.
   - Codex: `~/.codex/config.toml` 에 `[plugins."freewill-studio-dev@freewill-dev"]` 와 그 아래 `enabled = false` 가 있으면 꺼진 것.
   - 두 파일 다 그 이름이 없으면 안 깔린 것 → 아래 1번부터(설치).
   꺼져 있으면 사용자에게 "보드가 깔려 있는데 꺼져 있어요. 켤까요?"라고 묻고, 좋다면(실행 파일 찾기는 2 · 3번에 적힌 방법):
   - Claude: `& $cl plugin enable freewill-studio-dev@freewill-dev` → "새 대화를 열어 주세요(앱을 다시 켤 필요 없어요)".
   - Codex: 켜는 명령이 없다 — `~/.codex/config.toml` 을 같은 폴더에 사본(`config.toml.bak-board-on-<날짜>`)으로 남긴 뒤, `[plugins."freewill-studio-dev@freewill-dev"]` 아래
     `enabled = false` **한 줄만** `enabled = true` 로 바꾼다(다른 줄은 건드리지 않는다. 파일 쓰기라 샌드박스 밖 승인) → "GPT 앱을 한 번 껐다 켜고 새 대화를 열어 주세요".
   켜기는 사용자가 좋다고 할 때만 한다(일부러 꺼 둔 것일 수 있다).

### 1. 먼저 확인(읽기만)

1. `node -v` — **없으면 멈춘다.** "보드는 Node(LTS)가 있어야 돌아요 — 설치는 TA팀에 문의"라고 알린다.
2. `ffmpeg -version` — 없으면 계속하되 "영상 썸네일 · 미리보기가 안 나올 수 있어요(TA팀 문의)"라고 알린다.

도구가 없으면 지금 도는 곳에 따라 2(Codex) · 3(Claude) · 4(그 밖)로 간다.

### 2. Codex (GPT 앱 · CLI)

명령이 GitHub 에 닿아야 하므로 **샌드박스 밖(네트워크 허용)으로 실행 승인**을 받는다.

1. codex 실행 파일을 찾는다(SETUP.md 와 같은 순서). `CODEX_CLI_PATH` → PATH 의 `codex` → (Windows) `%LOCALAPPDATA%\OpenAI\Codex\bin\*\codex.exe` 중 가장 최근 것.
   ```powershell
   $cx = $env:CODEX_CLI_PATH
   if (-not $cx) { $cx = (Get-Command codex -ErrorAction SilentlyContinue).Source }
   if (-not $cx) { $cx = (Get-ChildItem "$env:LOCALAPPDATA\OpenAI\Codex\bin\*\codex.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName }
   ```
2. 마켓플레이스와 플러그인을 넣는다.
   ```powershell
   & $cx plugin marketplace add https://github.com/productionkhu-tech/freewill-studio-mcp-dev.git
   & $cx plugin add freewill-studio-dev@freewill-dev
   ```
   마켓플레이스가 이미 있다고 하면 `& $cx plugin marketplace upgrade freewill-dev` 를 실행하고 `plugin add` 를 다시 한다.
3. `& $cx mcp list` 에 `freewill_mcp_dev` 한 줄이 보이는지 확인한다.
4. 끝나면 사용자에게: "**GPT(Codex) 앱을 한 번 껐다 켜고**(트레이에서 종료) 새 대화를 열어 주세요 — 처음 한 번만이에요. 그다음부터 업데이트는 새 대화만 열면 자동이에요."
   (GPT 앱은 실행 중에 새로 깐 플러그인을 다시 켜기 전까지 새 대화에 붙이지 않는다 — 2026-12-02 확인.)

### 3. Claude (데스크톱 앱 Code 탭)

1. claude 실행 파일을 찾는다 — PATH 의 `claude` → 데스크톱 앱에 든 것 중 가장 최근 것.
   ```powershell
   $cl = (Get-Command claude -ErrorAction SilentlyContinue).Source
   if (-not $cl) { $cl = (Get-ChildItem "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\*\claude.exe", "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\claude.exe", "$env:APPDATA\Claude\claude-code\*\*\claude.exe", "$env:APPDATA\Claude\claude-code\*\claude.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName }
   ```
   Mac 은 `command -v claude`. 못 찾으면 멈추고 "보드 설치는 TA팀에 문의"라고 알린다(짐작한 경로로 실행하지 않는다).
2. 마켓플레이스와 플러그인을 넣는다.
   ```powershell
   & $cl plugin marketplace add productionkhu-tech/freewill-studio-mcp-dev
   & $cl plugin install freewill-studio-dev@freewill-dev
   ```
   이미 있다고 하면 `& $cl plugin marketplace update freewill-dev` → `& $cl plugin update freewill-studio-dev@freewill-dev`.
3. 끝나면 사용자에게: "**새 대화를 열어 주세요**(앱을 다시 켤 필요 없어요). 그다음부터 업데이트는 새 대화만 열면 자동이에요."

### 4. 그 밖

- Antigravity: 채팅 안 보드가 안 뜬다(MCP 앱 화면을 아직 안 그림). 결과는 원래대로 검수 페이지로 본다 — 설치하지 않는다.
- claude.ai 웹 · ChatGPT 웹 · Cowork: PC 명령을 못 돌려 설치할 수 없다 — 데스크톱 앱에서 하라고 알린다.

### 5. 알려 줄 것

- 이미지 · 영상 결과가 나오면 보드가 채팅에 뜬다. 고르고 **채팅으로 보내기**를 누르면 반영(Claude 는 복사 → 채팅창에 붙여 넣기).
- "보드 띄우지 마"라고 하면 늘 끄고, "다시 띄워"라고 하면 켠다.
- 업데이트: 할 일 없음 — 새 대화를 열면 최신. 확인은 보드 아래 줄 ⓘ(판 정보).
- 대화를 많이 열어 두면 대화마다 보드 서버가 하나씩(약 60MB) 떠 있다 — 안 쓰는 옛 대화는 닫거나 보관하면 가벼워진다.
