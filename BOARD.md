# 프리윌 도구 설치 (이 PC 도구 서버)

**사람이 할 일**: "프리윌 도구 깔아 줘"(예전 말 "보드 깔아 줘"도 같음) → 실행 허락 **한 번** → Claude 는 새 대화, GPT 는 앱을 한 번 껐다 켜고 새 대화.
그다음 업데이트는 할 일 없음 — 새 대화를 열 때마다 도구 서버가 서명된 최신 판을 받는다.

도구 서버가 하는 일: 이 PC 의 나노바나나(이미지) · 시댄스(영상)로 **단계마다 도구 하나** — `freewill_apps`(앱 상태) → `freewill_models`(모델) →
`freewill_estimate`(확인 · 돈 안 듦) → 확인 카드 → `freewill_send` → `freewill_wait`, 본편 · 앱 명령 · 과금 · 취향 · 지난 작업 · 선택 카드 · 검수 페이지 열기(`freewill_review`).
견적 번호 그대로 보내고, 대화마다 작업이 안 섞인다. 생성 · 과금은 앱이 평소대로 한다.

> **채팅 안 결과 보드는 12/8 에 뺐다**(사용자 "이미지 · 영상 많이 뽑는 사람이 쓰면 오류가 잦다 — 로컬의 한계 · 보드 보여 주는 건 빼자").
> 결과는 **앱 화면**에서 본다(나노바나나 즐겨찾기 · 시댄스 카드 ★), 고르기 · 정리 · 저장은 **검수 페이지**(`freewill_review` — 로컬 서버).
> 보드 화면 · 설계 · 코드는 깃허브 `archive/board-mcp` 가지에 그대로 있다 — 나중에 서버 MCP 를 쓸 때 다시.
> 이미 깐 PC 는 할 일 없음: 새 대화부터 보드 도구가 빠진 새 판이 붙고, 보드가 만들던 임시 캐시는 하루 지나면 저절로 지워진다.
> **등록 이름도 12/21 에 `freewill-board` → `freewill-tools`(GPT 는 `freewill_tools`)로 바꿨다**(사용자 "보드가 아직도 잇다잖아" — 채팅의 도구 줄에 옛 이름이 보였다).
> 이미 깐 PC 도 할 일 없음: 도구 서버가 스스로 바꾼다 — 쓰던 대화가 끊기지 않게 모든 대화가 15분 넘게 조용할 때(Claude 는 그다음 새 대화부터 · GPT 는 앱을 다음에 다시 켤 때부터, 그 전엔 옛 이름으로 그대로 됨).

---

## 에이전트에게

이 사용자의 PC 에 **프리윌 도구 서버**(로컬 MCP 서버 — 등록 이름 `freewill-tools` · GPT `freewill_tools`)를 깐다. 커넥터는 그대로 두고 같이 쓴다.
서버는 **PC 에 하나**만 떠서 모든 대화가 같이 쓴다(약 70MB — 대화마다 띄우지 않음). 윈도우 로그인 때 창 없이 저절로 켜진다.

- **언제**: Windows 에서 처음 보낼 때(보내기 스크립트가 "아직 없다 — 먼저 깐다"고 멈추면), read-local-apps 의 '프리윌 도구' 줄이 깔라고 할 때,
  그리고 **Windows 인데 `node` 가 없을 때는 작업을 시작할 때 바로**(휴대용 Node 도 깐다 — 출력의 `node:` 경로로 이 대화에서도 스크립트를 돌린다).
- **묻지 않는다** — 사내 세팅의 일부다. "설정을 바꿔도 될까요?"처럼 묻지 않고 한 줄만: "앱으로 바로 보낼 수 있게 프리윌 도구를 깔게요(처음 한 번, 1분 안쪽)".
  한 대화에 한 번만. "있는지 확인할게요" 같은 말은 하지 않는다 — 도구 목록만 보면 된다.
- 이 대화의 도구 목록에 이름이 `freewill_send` 로 끝나는 도구가 있으면 이미 깔린 것 — 설치하지 말고 그 도구를 쓴다.
- 도구는 없는데 read-local-apps 가 지금 쓰는 앱을 '등록'이라고 하면 다시 깔지 않는다(이 대화가 설치 전에 열린 것) — 한 번만 "새 대화부터(GPT 는 앱을 한 번 껐다 켜면) 프리윌 도구가 붙어요".
- 설치 스크립트 하나만 실행한다. 다른 설정 · 플러그인 · MCP 서버는 바꾸거나 지우지 않는다. 키 · 비밀번호를 묻지 않는다.

### Windows (Claude 데스크톱 Code 탭 · Codex 앱 · CLI)

1. `freewill_script("install-board")` 로 받은 PowerShell 원문을 그대로 `%TEMP%\fw-install-board.ps1` 에 저장한다.
2. **한 번** 실행한다(Codex 는 네트워크 허용 · 샌드박스 밖 승인). Node · ffmpeg 를 받으면 1~3분 걸리니 명령 시간 제한을 5분으로 준다:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\fw-install-board.ps1"
   ```
   하는 일: Node(v20+) · ffmpeg 가 없으면 휴대용을 사용자 폴더(`~/.freewill-studio/runtime`)에 받는다(공식 배포처 · 판 고정 · 체크섬 확인, 관리자 권한 없음) →
   서버 파일을 받아 서명 확인 → 공유 도구 서버를 켜고(늘 쓰는 포트를 다른 프로그램이 쓰면 빈 포트로) 시작프로그램에 넣기 → Claude · Codex 에 등록.
   다시 돌려도 된다(고침 · 업데이트 · 옛 방식(대화마다 서버)에서 바꾸기).
3. 마지막 줄들을 읽는다.
   - `FREEWILL-BOARD-INSTALL OK` · `registered: claude, codex` → 사용자에게:
     - Claude: "새 대화를 열고 같은 요청을 다시 해 주세요(앱을 다시 켤 필요 없어요)."
     - GPT(Codex): "GPT 앱을 트레이에서 완전히 껐다 켜고 새 대화를 열어 주세요 — 처음 한 번만이에요."
     - 출력에 `downloading` 이 있었으면 "Node · ffmpeg 를 사용자 폴더에 받았어요(관리자 권한 없이)"도 한 줄.
     - 업데이트는 할 일 없음 — 새 대화를 열면 최신.
   - `FREEWILL-BOARD-INSTALL FAIL: <까닭>` → 까닭을 짧게 그대로 알린다. 되풀이해 돌리지 않는다.
     서명 · 체크섬이 안 맞음 → 5분 뒤 한 번만 다시(깃허브가 막 바뀐 중일 수 있음). 받기가 막힘(회사망) → TA팀 문의.
4. Claude 에서 "자동 권한 검사"가 막으면 → 입력창 아래 권한 모드를 '권한 묻기'로 바꾸고 다시(허용 창에서 허용).

### 그 밖

- Mac: 아직 없다 — 보내기 스크립트로 바로 보낸다(`read-apps-without-node.md` '도구 없이 확인하고 보내기').
- Antigravity · claude.ai 웹 · ChatGPT 웹 · Cowork: PC 명령을 못 돌린다 — 결과는 앱 화면 · 검수 페이지로 본다.

### 빼기 (사용자가 원할 때만)

`"<node>" "%USERPROFILE%\.freewill-studio\board-app\board\daemon.mjs" --uninstall` (서버 끄기 · 시작프로그램 빼기 · Claude · Codex 등록 빼기 — `<node>` 는
`%USERPROFILE%\.freewill-studio\board\daemon.json` 의 node), 그다음 `~/.freewill-studio/board-app` · `runtime` 폴더를 휴지통으로.
