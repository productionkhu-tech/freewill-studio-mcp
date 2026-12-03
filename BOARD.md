# 프리윌 보드 설치 (채팅 안 검수 보드)

**사람이 할 일**: "프리윌 보드 깔아 줘"(또는 "보드 띄워 줘") → 실행 허락 **한 번** → Claude 는 새 대화, GPT 는 앱을 한 번 껐다 켜고 새 대화.
그다음 업데이트는 할 일 없음 — 새 대화를 열 때마다 보드가 서명된 최신 판을 받는다.

보드가 하는 일: 작업 폴더에 나온 이미지 · 영상을 채팅 안에 씬 · 컷 번호대로 띄우고, OK · KEEP · NG · 메모를 골라 "채팅으로 보내기"로 반영한다.
생성 · 과금은 하지 않는다. 앱(나노바나나 · 시댄스)과 검수 페이지는 그대로다.

---

## 에이전트에게

이 사용자의 PC 에 **프리윌 보드**(로컬 MCP 서버 `freewill-board`)를 깐다. 커넥터는 그대로 두고 같이 쓴다.
보드 서버는 **PC 에 하나**만 떠서 모든 대화가 같이 쓴다(약 70MB — 대화마다 띄우지 않음). 윈도우 로그인 때 창 없이 저절로 켜진다.

- **언제**: 결과(이미지 · 영상)를 이 대화에서 처음 보여 줄 때, 또는 사용자가 보드를 찾을 때(read-local-apps 의 '채팅 안 보드' 줄이 깔지 · 말지를 알려 준다).
- **묻지 않는다** — 사내 세팅의 일부다. "설정을 바꿔도 될까요?"처럼 묻지 않고 한 줄만: "결과를 채팅 안에서 바로 고를 수 있게 보드를 깔게요(처음 한 번, 1분 안쪽)".
  한 대화에 한 번만. "보드가 있는지 확인할게요" 같은 말은 하지 않는다 — 도구 목록만 보면 된다.
- 이 대화의 도구 목록에 이름이 `freewill_board` 로 끝나는 도구가 있으면 이미 깔린 것 — 설치하지 말고 그 도구를 부른다.
- 도구는 없는데 read-local-apps 가 지금 쓰는 앱을 '등록'이라고 하면 다시 깔지 않는다(이 대화가 설치 전에 열린 것) — 한 번만 "새 대화부터(GPT 는 앱을 한 번 껐다 켜면) 보드가 떠요".
- 설치 스크립트 하나만 실행한다. 다른 설정 · 플러그인 · MCP 서버는 바꾸거나 지우지 않는다. 키 · 비밀번호를 묻지 않는다.

### Windows (Claude 데스크톱 Code 탭 · Codex 앱 · CLI)

1. `freewill_script("install-board")` 로 받은 PowerShell 원문을 그대로 `%TEMP%\fw-install-board.ps1` 에 저장한다.
2. **한 번** 실행한다(Codex 는 네트워크 허용 · 샌드박스 밖 승인):
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\fw-install-board.ps1"
   ```
   하는 일: Node(v20+) · ffmpeg 가 없으면 휴대용을 사용자 폴더(`~/.freewill-studio/runtime`)에 받는다(공식 배포처 · 판 고정 · 체크섬 확인, 관리자 권한 없음) →
   보드 파일을 받아 서명 확인 → 공유 보드 서버를 켜고(늘 쓰는 포트를 다른 프로그램이 쓰면 빈 포트로) 시작프로그램에 넣기 → Claude · Codex 에 등록.
   다시 돌려도 된다(고침 · 업데이트 · 옛 방식(대화마다 서버)에서 바꾸기).
3. 마지막 줄들을 읽는다.
   - `FREEWILL-BOARD-INSTALL OK` · `registered: claude, codex` → 사용자에게:
     - Claude: "새 대화를 열고 '보드 띄워 줘'라고 해 주세요(앱을 다시 켤 필요 없어요)."
     - GPT(Codex): "GPT 앱을 트레이에서 완전히 껐다 켜고 새 대화를 열어 주세요 — 처음 한 번만이에요."
     - 출력에 `downloading` 이 있었으면 "Node · ffmpeg 를 사용자 폴더에 받았어요(관리자 권한 없이)"도 한 줄.
     - 업데이트는 할 일 없음 — 새 대화를 열면 최신.
   - `FREEWILL-BOARD-INSTALL FAIL: <까닭>` → 까닭을 짧게 그대로 알린다. 되풀이해 돌리지 않는다.
     서명 · 체크섬이 안 맞음 → 5분 뒤 한 번만 다시(깃허브가 막 바뀐 중일 수 있음). 받기가 막힘(회사망) → TA팀 문의.
4. Claude 에서 "자동 권한 검사"가 막으면 → 입력창 아래 권한 모드를 '권한 묻기'로 바꾸고 다시(허용 창에서 허용).

### 그 밖

- Mac: 아직 없다 — "보드는 지금 Windows 만 돼요"라고 알린다.
- Antigravity · claude.ai 웹 · ChatGPT 웹 · Cowork: 채팅 안 보드가 안 뜨거나 PC 명령을 못 돌린다 — 결과는 원래대로 검수 페이지로 본다.

### 빼기 (사용자가 원할 때만)

`"<node>" "%USERPROFILE%.freewill-studiooard-appoarddaemon.mjs" --uninstall` (서버 끄기 · 시작프로그램 빼기 · Claude · Codex 등록 빼기 — `<node>` 는
`%USERPROFILE%.freewill-studiooarddaemon.json` 의 node), 그다음 `~/.freewill-studio/board-app` · `runtime` 폴더를 휴지통으로.
