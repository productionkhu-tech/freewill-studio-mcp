# 프리윌 스튜디오 MCP 세팅

**사람이 할 일**: 이 파일을 Claude 데스크톱(Code 탭) · Codex · Antigravity 대화창에 끌어다 놓고 "이대로 세팅해 줘"라고 보내기.
파일 대신 이 주소를 붙여 넣어도 됨: https://github.com/productionkhu-tech/freewill-studio-mcp/blob/main/SETUP.md
그다음엔 실행 승인, 회사 구글 계정(@studiofreewill.com) 고르기, 새 대화 열기만 하면 됨. 프리윌 도구(이 PC 도구 서버 — 단계마다 도구로 앱에 보냄)도 같이 깔린다(Windows).
세팅이 끝난 뒤 새 대화에 이 파일을 다시 넣고 "확인해 줘"라고 하면 연결 상태를 확인해 줌.

---

## 에이전트에게

이 사용자의 PC에 **프리윌 스튜디오 MCP**(나노바나나·시댄스를 대화로 쓰게 하는 사내 커넥터)를 연결한다.

지킬 것
- 이 파일에 적힌 명령만 실행한다. 다른 설정·플러그인·MCP 서버는 바꾸거나 지우지 않는다.
- 키·토큰·비밀번호를 묻거나 입력하지 않는다. 로그인은 사람이 브라우저에서 한다.
- 실행 승인을 물을 때는 무엇을 하는 명령인지 한 줄로 알린다.

| 이름 | 주소 |
|---|---|
| 연결 주소 | `https://freewill-mcp.production-khu.workers.dev/mcp` |
| 플러그인 주소 | `https://github.com/productionkhu-tech/freewill-studio-mcp.git` |

### 0. 이미 연결돼 있나

이 대화의 도구 목록에 이름이 `freewill_guide` 로 끝나는 도구가 있으면 연결된 상태다.
그 도구를 topic `start` 로 불러 맨 위에 "지침 버전"이 나오면 연결은 끝났다. 이어서 **앱 상태**를 본다(명령을 쓸 수 있을 때만 — 읽기만 한다).

1. `node -v` — 없으면 "앱으로 보내는 스크립트는 Node(LTS)가 있어야 편하다. 없어도 PowerShell 길로 보낼 수는 있다"라고 알린다(Node 를 따로 깔지 않는다 — 3의 프리윌 도구 설치가 휴대용을 받아 두면 앱을 다시 켠 뒤 쓸 수 있다).
2. `freewill_script` 도구로 `read-local-apps` 를 받아 임시 폴더에 `.mjs` 로 저장하고 `node` 로 실행한다(Codex 는 샌드박스 밖 승인).
   두 앱이 켜져 있는지, 버전이 최신인지(⬆ 표시), 과금이 골라져 있는지가 나온다.
3. **프리윌 도구**(Windows 의 Claude Code 탭 · Codex — 이 PC 도구 서버, 등록 이름 `freewill-tools`) — 이름이 `freewill_send` 로 끝나는 도구가 없으면 `freewill_guide("board")` 대로 깐다(세팅 확인을 부탁한 것이 동의 — 다시 묻지 않는다).

사용자에게 아래처럼 알리고 끝낸다.

- 연결돼 있음(지침 버전 ○○○○) · 프리윌 도구: 있음 / 방금 깔았음(Claude 는 새 대화, GPT 는 앱을 한 번 껐다 켜기)
- 앱: 나노바나나 ○○ · 시댄스 ○○ — 꺼져 있으면 켜 달라고, ⬆ 가 있으면 "앱을 완전히 껐다 켜면(트레이에서 종료) 새 버전이 깔림"
  (나노바나나 v2026-10-2001 · 시댄스 26.10.2004 부터는 탭 · 프로젝트를 바꾸지 않고 보낸다)
- 과금은 사람이 고름 — 나노바나나는 탭마다(저장한 탭은 앱을 다시 켜도 유지, 에이전트가 보여 주는 명단에서 고르거나 탭 옆 !), 시댄스는 설정 패널 맨 위 '프로젝트 코드'
- (Codex 일 때) 권한은 '기본' 또는 '자동 검토'로 — '전체 액세스'면 "이대로 생성할까요?" 선택 버튼이 안 뜨고 말로 답해야 함
- 나노바나나·시댄스를 켜 두고 말로 시키면 됨. 예: "나노바나나 2.1 2K로 이 콘티 10컷, 두 장씩", "3번만 더 어둡게 다시", "오늘 시댄스 크레딧 얼마 썼어?"
- 작업을 시작할 때 프로젝트 폴더와 프로젝트 코드(예: ABC)를 알려 주면 결과가 그 안의 씬 → 컷 폴더에 회사 이름 규칙으로 정리됨

도구가 없으면 지금 도는 곳에 따라 1(Codex) · 2(Claude) · 3(Antigravity)로 간다.

### 1. Codex (앱·CLI)

명령이 GitHub와 로그인 창(127.0.0.1)에 닿아야 하므로 **처음부터 샌드박스 밖(네트워크 허용)으로 실행 승인**을 받는다.

1. codex 실행 파일을 찾는다. `CODEX_CLI_PATH` 환경 변수 → PATH 의 `codex` → (Windows) `%LOCALAPPDATA%\OpenAI\Codex\bin\*\codex.exe` 중 가장 최근 것 순서.
   앱 폴더 맨 위의 `bin\codex.exe` 는 옛 버전이라 쓰지 않는다.
   ```powershell
   $cx = $env:CODEX_CLI_PATH
   if (-not $cx) { $cx = (Get-Command codex -ErrorAction SilentlyContinue).Source }
   if (-not $cx) { $cx = (Get-ChildItem "$env:LOCALAPPDATA\OpenAI\Codex\bin\*\codex.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName }
   ```
2. 마켓플레이스 · 플러그인과 **프리윌 도구**(Windows — 이 PC 도구 서버)를 **승인 한 번에 같이** 넣는다 — 로그인을 기다리다 빠뜨리지 않게 로그인 전에.
   플러그인 안에 커넥터가 들어 있어 같이 등록된다. 프리윌 도구 설치는 Node · ffmpeg 가 없으면 휴대용을 사용자 폴더에 받는다(판 고정 · 체크섬 확인, 관리자 권한 없음) —
   팀원 PC 대부분은 Node 가 없어서 이게 Node 도 깐다. 받는 데 1~3분 걸릴 수 있으니 명령 시간 제한을 5분으로 준다. 결과 읽는 법은 `BOARD.md`.
   ```powershell
   & $cx plugin marketplace add https://github.com/productionkhu-tech/freewill-studio-mcp.git
   & $cx plugin add freewill-studio@freewill
   [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 'Tls12'; $f = Join-Path $env:TEMP "fw-install-board.ps1"; Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/board-app/install/install-board.ps1" -OutFile $f; powershell -NoProfile -ExecutionPolicy Bypass -File $f
   ```
   마켓플레이스가 이미 있다고 하면 `& $cx plugin marketplace upgrade freewill` 을 실행하고 `plugin add` 를 다시 한다(프리윌 도구 설치는 다시 돌리지 않는다).
   설치 마지막 줄(`FREEWILL-BOARD-INSTALL OK` / `FAIL: <까닭>`)을 기억해 두었다가 5에서 알린다. FAIL 이어도 나머지 세팅은 그대로 한다(나중에 "프리윌 도구 깔아 줘"로 다시).
3. `& $cx mcp list` 에 `freewill` 한 줄이 보이는지 확인한다. 두 줄이면(예전에 손으로 넣은 것) 지우지 말고 사용자에게 알린 뒤 TA팀에 문의하라고 한다.
4. 로그인 — **브라우저가 저절로 뜨고, 같은 링크를 채팅에도 바로 보여 준다.** 로그인 명령은 끝날 때까지 기다려야 하므로 작은 창을 따로 띄워 돌리고, 나온 링크를 파일에서 읽는다.
   ```powershell
   $log = Join-Path $env:TEMP "freewill-login.txt"; Remove-Item $log -ErrorAction SilentlyContinue
   Start-Process powershell -WindowStyle Minimized -ArgumentList "-NoProfile", "-Command", "& '$cx' mcp login freewill 2>&1 | Tee-Object -FilePath '$log'"
   $url = $null; for ($i = 0; $i -lt 30 -and -not $url; $i++) { Start-Sleep -Milliseconds 500; if (Test-Path $log) { $url = (Select-String -Path $log -Pattern 'https://\S+' | Select-Object -First 1).Matches.Value } }; $url
   ```
   나온 주소를 **누를 수 있는 링크로** 보여 주며 한 줄로 알린다: "브라우저에서 회사 구글 계정(@studiofreewill.com)을 골라 주세요. 브라우저가 안 떴거나 다른 브라우저라면 이 링크를 눌러 주세요(평소 쓰는 브라우저 아무거나 돼요)."
   작업 표시줄의 작은 창은 로그인이 끝나면 저절로 닫힌다 — 그 전에 닫으면 로그인이 안 된다. 회사 밖 계정은 거절된다.
   사용자가 끝났다고 하면 `& $cx mcp list` 로 `freewill` 이 로그인(OAuth) 상태인지 본다. 링크가 만료됐거나 창을 닫았으면 이 단계를 다시 한다.
5. 끝나면 사용자에게 — **프리윌 도구 줄을 빼지 않는다**:
   - "Codex 앱을 트레이에서 완전히 껐다 켜고 새 대화를 열어 주세요(커넥터 · 프리윌 도구가 같이 붙어요 — 처음 한 번만). 새 대화에 이 파일을 넣고 '확인해 줘'라고 하면 연결을 확인합니다."
   - 프리윌 도구: 깔림(Node · ffmpeg 를 받았으면 "사용자 폴더에 받았어요" 한 줄) / 실패 — 까닭 한 줄, 나중에 "프리윌 도구 깔아 줘"로 다시

### 2. Claude (데스크톱 앱)

Claude 커넥터는 Claude 계정에 붙는 것이라 에이전트가 대신 추가할 수 없다. 사람이 설정에서 누르도록 안내한다.
플러그인은 설치하지 않는다. 커넥터만으로 되고, 같이 깔면 같은 도구가 두 번 잡힌다.

1. 명령을 쓸 수 있으면(Code 탭) 연결 주소를 클립보드에 넣어 두고, 넣었다고 알린다.
   - Windows: `Set-Clipboard -Value "https://freewill-mcp.production-khu.workers.dev/mcp"`
   - Mac: `printf %s "https://freewill-mcp.production-khu.workers.dev/mcp" | pbcopy`
   - Windows 면 **프리윌 도구**도 이때 깐다(실행 승인 한 번, 시간 제한 5분, 결과 읽는 법은 `BOARD.md` — 커넥터를 붙이는 동안 돌려 둔다. Node 가 없는 PC 는 이게 Node 도 깐다):
     ```powershell
     [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 'Tls12'; $f = Join-Path $env:TEMP "fw-install-board.ps1"; Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/board-app/install/install-board.ps1" -OutFile $f; powershell -NoProfile -ExecutionPolicy Bypass -File $f
     ```
2. 사용자에게 이 순서를 그대로 보여 준다.
   1. Claude 데스크톱 앱 → 설정 → 커넥터
   2. 목록에 '프리윌 스튜디오 MCP'가 있으면 '연결'. 없으면 '커스텀 커넥터 추가' → 이름 `프리윌 스튜디오 MCP`, 주소는 붙여넣기 → 추가 → '연결'
   3. 구글 로그인 창에서 회사 계정(@studiofreewill.com) 고르기. Claude 계정과 달라도 됨
   4. Code 탭에서 새 대화를 열고, 이 파일을 넣어 "확인해 줘"
3. 막히면
   - 관리자만 추가할 수 있다고 나옴 → TA팀에 요청
   - "계정 불일치" → 브라우저의 claude.ai 가 데스크톱과 다른 Claude 계정으로 로그인된 상태. 데스크톱과 같은 계정으로 claude.ai 웹에 로그인해 거기서 설정 → 커넥터 → 연결(데스크톱에도 같이 연결됨). 크롬 프로필이 여러 개면 그 계정이 로그인된 프로필 창에서.

### 3. Antigravity (구글)

설정 파일은 에이전트가 고치고, 로그인은 사람이 안티그래비티 화면에서 누른다. 플러그인은 없다 — 커넥터만으로 쓴다.

1. 안티그래비티의 **전역 MCP 설정 파일** `mcp_config.json` 을 연다(안티그래비티 화면의 MCP Servers 에서 원문 설정으로 여는 그 파일).
   버전마다 자리가 다르다 — 예: `%USERPROFILE%\.gemini\config\mcp_config.json` · `%USERPROFILE%\.gemini\antigravity\mcp_config.json`.
   어느 것인지 모르면 짐작해서 만들지 말고 사용자에게 화면에서 열어 달라고 한다. 파일이 비어 있으면 `{ "mcpServers": {} }` 로 시작한다.
2. `mcpServers` 안에 아래 한 항목만 더한다. 다른 서버 · 항목은 바꾸거나 지우지 않는다. `freewill` 이 이미 있고 주소가 같으면 그대로 둔다.
   ```json
   "freewill": { "url": "https://freewill-mcp.production-khu.workers.dev/mcp" }
   ```
3. 사용자에게 이 순서를 그대로 보여 준다.
   1. 안티그래비티 화면 **Skills & Customizations → Installed → MCP Servers**(또는 `…` → MCP Servers). `freewill` 이 안 보이면 새로고침
   2. `freewill` 의 **Authenticate** → 브라우저에서 회사 구글 계정(@studiofreewill.com) 고르기
   3. 새 대화를 열고 이 파일을 넣어 "확인해 줘"
4. 안티그래비티 터미널은 샌드박스에서 이 PC 의 앱 주소(127.0.0.1)를 막는다 — 앱 상태 읽기(read-local-apps) · 보내기 스크립트는 **샌드박스 밖 실행 승인**을 받고 돌린다.

### 4. 알려 줄 것

- 앱으로 보내기까지 되는 곳: Claude 데스크톱 Code 탭, Codex 앱, Antigravity(샌드박스 밖 실행 승인)
- 프리윌 도구(Windows 의 Claude Code 탭 · Codex): 단계마다 도구로 앱에 보낸다(확인 카드 → 보내기 → 기다리기). 결과는 앱 화면(나노바나나 즐겨찾기 · 시댄스 ★), 고르기 · 저장은 검수 페이지 — 채팅 안 결과 보드는 12/8 에 뺐다. 업데이트는 새 대화마다 자동
- 프롬프트·설정 정리까지만 되는 곳: claude.ai 웹, Claude 일반 채팅, Cowork, ChatGPT 웹
- 보내려면 이 PC에 나노바나나·시댄스가 깔려 있고 켜져 있어야 함(완전히 껐다 켜면 자동 업데이트). 없으면 TA팀에 문의
- 과금(나노바나나 탭의 팀·프로젝트, 시댄스 프로젝트 코드)은 사람이 고름 — 안 골라져 있으면 에이전트가 물어봄(나노바나나는 명단에서 고르면 넣어 주고, 시댄스는 앱에서)
- Codex 권한이 '전체 액세스'면 Codex 가 선택 창을 띄우지 않고 자동으로 거절함 → 확인을 말로 받음. 버튼으로 받으려면 '기본'·'자동 검토'
- Claude 에서 보내기가 "자동 권한 검사에서 막힘(자격 증명 유출)"으로 멈추면 → 입력창 아래 권한 모드를 '자동'에서 '권한 묻기'로 바꾸고 다시 보내라고 하기(허용 창에서 허용). 새 대화에서 해도 됨
- 연결 확인은 새 대화에 이 파일을 넣고 "확인해 줘" — 연결 · 앱 버전 · 과금까지 한 번에 봄
- 샷이 여럿이면 계획부터: "○○ 샷을 만들어야 하는데 어떻게 진행할까?" (계획 모드면 더 좋음) → 계획 한 장(샷 · 모델 · 검수 기준 · 생성 상한) 승인 →
  에이전트가 생성 · 검수 · 다시 만들기를 상한까지 묻지 않고 끝까지 하고 한 번에 보고. "써 줘 → 생성해 봐 → 검수해 → 어때?" 를 한 턴씩 하는 것보다 빠름
- 로그인은 30일 유지. 지나면 같은 방법으로 다시 로그인
