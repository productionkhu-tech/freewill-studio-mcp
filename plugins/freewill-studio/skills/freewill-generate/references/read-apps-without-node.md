# Node 없이 이 PC 앱 읽기

`node` 명령이 없으면 (팀원 PC 대부분이 그렇다) `scripts/read-local-apps.mjs` 대신 에이전트 기본 도구(명령 실행, 파일 검색
Grep·rg)로 직접 읽는다. Claude Code·Codex 둘 다 같은 방법이다.
**읽기만 한다.** 결과는 스크립트와 같은 기준으로 쓴다 — 이 PC 의 앱이 정답, 스냅샷은 마지막 수단.
**Windows 에서 만들거나(보내기) `node` 가 없으면 프리윌 도구(이 PC 도구 서버)부터 깐다**(`freewill_guide("board")` — 묻지 않고 알림 한 줄, 휴대용 Node 가 같이 깔려 그 `node:` 경로로 스크립트를 돌린다).
앱 읽기가 지금 쓰는 앱을 '등록'이라고 하면 이미 깔린 것이다 — 다시 깔지 않고 새 대화에서 하자고 한 번만 알린다. 프롬프트만 부탁받았으면 깔지 않는다.
아래는 설치가 실패했을 때 · Windows 가 아닐 때 · 이 대화에 아직 도구가 안 붙었을 때 읽는 길이다. `<플러그인 폴더>` 는 이 스킬 폴더의 두 단계 위(Claude Code 는 `${CLAUDE_PLUGIN_ROOT}`) — 커넥터로 받았으면 `freewill_script` 로 받아 저장한 임시 폴더.

## 스크립트로 읽기 — 프리윌 도구(`freewill_apps` · `freewill_models`)가 없고 Node 가 있을 때

(시작 지침 2단계를 도구 없이 하는 길.) 스크립트는 `freewill_script("read-local-apps")` 로 받은 원문을 쓴다. 이 PC 에서 명령을 돌릴 수 있으면(Claude Code · Codex 등) 작업을 시작할 때 한 번 읽는다:
```bash
node "<플러그인 폴더>/scripts/read-local-apps.mjs" seedance     # 영상
node "<플러그인 폴더>/scripts/read-local-apps.mjs" nanobanana   # 이미지
```
모델은 출력의 **모델 고르기**(추천 · 고르는 법 · 공식 값)대로 고른다 — 문서의 모델 이름으로 짐작하지 않는다. 고른 모델의 자세한 사양은
`read-local-apps.mjs --model <id>`(시댄스는 모드 · 레퍼런스 상한이 여기 있다). "싸게" 는 값이 맞는 것 중 가장 싼 것으로.
**Codex 는 명령을 네트워크가 꺼진 샌드박스에서 돌린다** — 이 스크립트들(read-local-apps·send-to-*)은 이 PC 의 앱
(127.0.0.1)과 커넥터에 닿아야 하므로 **처음부터 네트워크 허용(샌드박스 밖)으로 실행 승인을 받아** 돌린다. "연결 못 함 —
실행 환경이 네트워크를 막고 있다" 가 나오면 앱이 꺼진 게 아니다 — 사용자에게 앱을 다시 켜라고 하지 말고 네트워크 허용으로 다시 실행한다.
나온 버전·모델 사양·지금 설정·팀/프로젝트 선택 상태를 기준으로 묻고 쓴다. 대화 중에 앱을 업데이트했거나
설정을 바꿨다고 하면 다시 읽는다.
- **시댄스가 켜져 있으면 앱이 직접 낸 "사용 설명서"가 나온다 — 그게 정답이다**(모델·모드·값 범위·레퍼런스 상한·모델별 사용법·
  따를 공식 가이드). 다시 볼 때 `send-to-seedance.mjs --manual`. **설명서 버전을 기억해** jobs.json `manual` 에 적는다 — 앱이
  업데이트되면 앱이 "다시 읽으라"고 돌려보낸다.
- 앱이 꺼져 있으면 켜 달라고 한다(시댄스는 설치 파일의 화면 코드 원문이 대신 나온다 — 값 범위를 함수까지 읽고 판단, 생성은 켜져 있어야).
- 나노바나나 팀·프로젝트가 **선택 안 됨**이면 멈추고 `--choices` 명단으로 묻는다.
- **⬆ 최신 릴리즈가 있다**고 나오면 한 줄로 알려주되, 규칙은 이 PC 버전 기준으로 쓴다.
- **`node` 가 없다고 나오면** (팀원 PC 대부분 — 도구 서버도 아직 없는 PC) Windows 면 **먼저 `freewill_guide("board")` 대로 프리윌 도구를 깐다**(묻지 않음, 알림 한 줄 —
  휴대용 Node 가 같이 깔린다). 그 출력의 `node:` 경로로 이 대화에서도 스크립트를 돌린다. 설치가 실패했거나 Windows 가 아니면 아래 절차로 기본 도구로 직접 읽는다.

## 이 PC 밖(Cowork · claude.ai · ChatGPT 웹) — 앱을 읽을 수 없을 때

앱을 직접 다루지 못한다 — 프롬프트와 설정만 정리해 준다(답의 모양은 시작 지침 '웹' 줄). 모델은 `freewill_guide("models")`(추천 · 고르는 법 · 공식 값)로 고르고, 사양은 `app-rules.md` 스냅샷을 쓰되 낡았을 수 있다고 말한다.
사용자가 말한 모델이나 값이 거기 없으면 지어내지 말고 앱 화면에서 확인해 달라고 한다. 앱 MCP 도구가 따로 연결돼 있으면(개발 중) 그 도구가 우선이다.

## 도구 없이 확인하고 보내기 — 시작 지침 5 · 6단계를 도구 없이 하는 길

- **윈도 PC 에선 보내기를 늘 프리윌 도구로**(이 PC 도구 서버) — `freewill_send` 가 대화에 없으면 스크립트가 할 일을 준다: 도구 서버가 아직 없으면 깐다(`freewill_script("install-board")`, 묻지 않음) · 꺼져 있으면 켠다.
  그대로 한 뒤 사용자에게 새 채팅에서 같은 요청을 다시 해 달라고만 한다(GPT 는 처음 깐 뒤 앱 재시작 한 번) — 그 대화에서 도구로 생성한다.
  `--no-board` 는 도구 서버를 깔 수 없거나 켤 수 없고 사용자가 그래도 보내라고 할 때만(서버가 켜져 있으면 안 통함).
- **맥은 도구 서버가 없으니 스크립트로 바로 보낸다** — `freewill_script("send-to-nanobanana")` · `("send-to-seedance")` 로 받은 원문(응답의 코드 블록 안만 .mjs 로 저장)을 `<jobs.json> --dry-run` → 확인 카드 → `--watch`.
  절차 전체는 `send-nanobanana.md` · `send-seedance.md` — 처음 보낼 때 끝까지 읽는다. "표 승인 필요" → `freewill_ticket`(요청 번호) 뒤 같은 명령을 다시.
- Codex 는 보내기 스크립트도 네트워크 허용(샌드박스 밖 승인)으로 — "연결 못 함 — 실행 환경이 네트워크를 막고 있다"면 앱이 꺼진 게 아니다.
- 결과 고르기 · 정리는 `make-review.mjs "<작업 폴더>" --serve`(`work-folder.md` 5절), 다시 만들기는 `--dry-run` → 카드 → 보내기(`--again=이름,…`).
- **옮겨 적기**(사용자가 직접 넣겠다고 하거나 앱이 에이전트 연결 전 버전일 때) — 모델 / 모드 / 비율 / 길이 / 해상도 / 개수 / 오디오 / 레퍼런스 순서와 역할 / 프롬프트.
  **레퍼런스를 번호 순서대로 먼저 넣고 나서 프롬프트를 붙여 넣으라고 알린다** — 시댄스 앱은 붙여 넣는 순간 이미 넣어 둔 그림만 `[Image 1]` 과 묶는다(먼저 붙이면 그냥 글자로 남는다. 앱 26.12.2501 코드로 확인). 어셋 `@{이름}` 도 앱에 있는 이름만 묶인다.

## 나노바나나 — 켜져 있을 때만

Windows PowerShell 에서 `curl` 은 다른 명령이다. 꼭 `curl.exe` 라고 쓴다 (Windows 10 이상 기본 내장).

```
curl.exe -s http://127.0.0.1:5656/api/version
curl.exe -s http://127.0.0.1:5656/api/billing/state
curl.exe -s http://127.0.0.1:5656/api/settings
curl.exe -s http://127.0.0.1:5656/static/app.js -o "<임시 폴더>/nb-app.js"
```

- `version` 이 응답하지 않으면 꺼져 있는 것 → 켜 달라고 한다.
- `billing/state` 의 `confirmed` 가 false 거나 `project_id` 가 비었으면 → 보내지 않고 사용자에게 고르게 한다(아래 "Node 없이 보내기 — 나노바나나"의 과금 고르기, 옛 앱은 앱에서).
- `settings` 에서는 model · resolution · aspect · quality · count · output_dir · ref_limit 만 본다. 프롬프트 칸은 보지 않는다. 사람이 앱에서 쓰는 값이라 MCP 요청에는 안 쓰인다.
- 받아 둔 `nb-app.js` 에서 `MODEL_SPECS = {` 줄을 찾아(Grep -n) 그 줄부터 닫는 `};` 까지 읽는다 (Read, 약 150줄).
- **`/api/status` 와 `/api/events` 는 부르지 않는다.** 앱의 닫기 신호를 지우고 화면 팝업을 가로챈다.

## 시댄스 — 꺼져 있어도 된다

**버전** — 실행 파일 속성:

```powershell
(Get-Item "$env:LOCALAPPDATA\Programs\Freewill Seedance 2.0\Freewill Seedance 2.0.exe").VersionInfo.FileVersion
```

Mac: `defaults read "/Applications/Freewill Seedance 2.0.app/Contents/Info" CFBundleShortVersionString`

**규칙** — 화면 코드 `…\Freewill Seedance 2.0\resources\dist\assets\index-*.js`. 한 줄짜리 압축 코드라 통째로는 안 읽힌다.
검색 도구(Grep, `rg -o`)를 `-o` (일치한 부분만)로 써서 **한 번에 400자 안쪽**으로 잘라 읽는다. 더 길게 잡으면 도구가 줄을 생략한다.
이어서 보려면 앞 결과의 마지막 몇 글자를 다음 패턴의 시작으로 쓴다.

1. 모델 목록 — `id:"dreamina-seedance-2-0-260128".{0,400}` 로 시작해서 `}]` 가 나올 때까지 이어 읽는다.
2. 목록 안에 `...이름` (펼쳐 쓰는 값, 지금은 2.5 사양이 `...kA`) 이 있으면 그 정의 — `[,; ]이름=\{.{0,300}` 부터 이어 읽는다.
3. 목록 이름(예: `Rt`)으로 기본값 함수들 — `function \w+\(n\)\{.{0,80}Rt\.find.{0,200}`.
   특히 `res` 가 없는 모델의 해상도 기본값을 정하는 함수 (`includes("fast")` 가 들어 있는 것).
4. 비율 — `\["adaptive"[^\]]*\]` · 한 번에 만드는 개수 — `"Output Count".{0,300}max:"\d+"`

압축된 이름(`Rt`, `kA` 같은 것)은 앱이 새로 빌드될 때마다 바뀐다. 이름이 안 맞으면 1번의 `dreamina-seedance` 처럼
**내용**으로 다시 찾는다. 한글은 `\uXXXX` 꼴로 적혀 있으니 풀어서 이해한다.

못 찾으면 `references/app-rules.md` 스냅샷으로 넘어가고, "앱 구조가 바뀌어 직접 못 읽었다"고 사용자에게 말한다.

## Node 없이 보낼 때의 사용 기록 (두 앱 공통)

스크립트와 똑같이, **앱에 넣기 직전마다 커넥터에 기록을 남기고 하루 한도를 묻는다**(프롬프트·그림은 보내지 않는다).
표(사용 기록용 토큰)는 스크립트와 같은 파일(사용자 폴더 `.freewill-studio\ticket.json`)에서 바로 읽는다 — **값을 대화·명령에
옮겨 적지 않는다**(Claude 자동 권한 검사가 자격 증명 유출로 막는다). 없거나 만료면 아래 블록이 "표 승인 필요 — 요청 번호" 를
낸다 → `freewill_ticket`(그 번호) → 블록을 다시 실행하면 커넥터에서 받아 파일에 둔다(12시간).

```powershell
$fw = "https://freewill-mcp.production-khu.workers.dev"
$dir = Join-Path $HOME ".freewill-studio"; New-Item -ItemType Directory -Force $dir | Out-Null
$tf = Join-Path $dir "ticket.json"; $af = Join-Path $dir "ticket-ask.json"
$now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
function Get-Exp($t) {   # 표 안의 만료 시각만 읽는다(서명은 커넥터가 확인)
  try { $b = $t.Split(".")[0].Replace("-", "+").Replace("_", "/"); $b += "=" * ((4 - $b.Length % 4) % 4)
        ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b)) | ConvertFrom-Json).x } catch { 0 }
}
$ticket = $null
if (Test-Path $tf) { $c = Get-Content $tf -Raw | ConvertFrom-Json; if ((Get-Exp $c.ticket) -gt $now + 300000) { $ticket = $c.ticket } }
$ask = if (Test-Path $af) { Get-Content $af -Raw | ConvertFrom-Json } else { $null }
if (-not $ticket -and $ask -and $now - $ask.at -lt 600000) {
  try {
    $r = Invoke-RestMethod -Method Post -Uri "$fw/ticket/claim" -ContentType "application/json" -Body (@{ verifier = $ask.v } | ConvertTo-Json -Compress)
    if ($r.ok) { $ticket = $r.ticket; [IO.File]::WriteAllText($tf, (@{ ticket = $r.ticket; account = $r.email } | ConvertTo-Json -Compress)); Remove-Item $af; $ask = $null }
  } catch {}   # 404 = 아직 승인 전
}
if (-not $ticket) {
  if (-not $ask -or $now - $ask.at -ge 600000) {
    $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
    $v = -join ($b | ForEach-Object { $_.ToString("x2") })
    $h = [Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::ASCII.GetBytes($v))
    $ask = @{ v = $v; code = (-join ($h | ForEach-Object { $_.ToString("x2") })).Substring(0, 16); at = $now }
    [IO.File]::WriteAllText($af, ($ask | ConvertTo-Json -Compress))
  }
  "표 승인 필요 — 요청 번호 $($ask.code) — freewill_ticket 으로 승인한 뒤 이 블록을 다시 실행"
  return
}
# 이 PC 의 장치 ID — 스크립트와 같은 파일(사용자 폴더 .freewill-studio\device.json). PC 이름을 바꿔도 한도·기록이 이어진다.
$devFile = Join-Path $dir "device.json"
$device = if (Test-Path $devFile) { (Get-Content $devFile -Raw | ConvertFrom-Json).id } else { $null }
if (-not $device) {
  $device = [guid]::NewGuid().ToString()
  [IO.File]::WriteAllText($devFile, (@{ id = $device } | ConvertTo-Json -Compress))
}
function Use-FW($path, $obj) {
  $bytes = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Compress))
  try {
    $r = Invoke-WebRequest -Method Post -Uri "$fw$path" -Headers @{ Authorization = "Bearer $ticket" } -ContentType "application/json; charset=utf-8" -Body $bytes -UseBasicParsing
    [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json
  } catch {
    if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message | ConvertFrom-Json } else { throw }
  }
}
$u = Use-FW "/usage" @{ app = "nanobanana"; n = 2; model = "gemini-nano-banana-2.1"; resolution = "2K"; job = "cut_01"
                        billing = "팀 / 프로젝트"; project = "탭 이름"; pc = $env:COMPUTERNAME; user = $env:USERNAME; device = $device }
if (-not $u.ok) { $u.error }   # 하루 한도 초과·표 만료 — 이 작업은 보내지 않는다
```

- `ok` 가 아니면 보내지 않는다. 앱이 받지 않았으면 `Use-FW "/usage/settle" @{ id = $u.id; n = 0 }` 로 무른다.
- 시댄스는 `app = "seedance"`, `n` 은 그 요청의 `output_count`(모르면 3). 본편·재생성 명령도 같은 식으로 남긴다.

## 글은 `[string]` 으로 읽는다 — `Get-Content` 결과를 그대로 보내지 않는다

프롬프트 · 이름 · 설명처럼 파일에서 읽은 글을 아래 `Send-NB` · `Send-SD` 에 넣을 때 **`Get-Content` 결과를 그대로 넣지 않는다.**
Windows PowerShell 5.1 의 `Get-Content` 는 글에 PSPath · PSProvider 같은 꼬리표를 붙여 돌려주고, `ConvertTo-Json -Depth 6/8` 은 그걸
글이 아니라 `{"value": "…", "PSPath": …, "PSProvider": {…}}` 객체로 보낸다 — 이 PC 시험에서 40자 파일 하나가 4,700만 자가 됐다.
나노바나나 26.11.1801 전에는 그게 그대로 프롬프트로 들어가 그림마다 수천만 자씩 저장돼 프로젝트 파일이 2GB 가 됐다(11/18 제보).
이때도 `$x -is [string]` 은 True 라 그것으로는 못 가린다.

```powershell
$prompt = [IO.File]::ReadAllText("C:\경로\cut_01.txt")                       # 권장 — UTF-8 그대로, 꼬리표 없음
$prompt = [string](Get-Content "C:\경로\cut_01.txt" -Raw -Encoding UTF8)      # Get-Content 를 쓰면 [string] 과 -Encoding UTF8 둘 다
# 보낼 묶음의 모든 글 칸(중첩 · 배열 안까지)이 [string] 인지 — JSON 으로 바꿨을 때 따옴표로 시작해야 글이다. 아니면 멈춘다(보내지 않음)
function Assert-Text($obj, $where = "") {
  if ($obj -is [System.Collections.IDictionary]) { foreach ($k in @($obj.Keys)) { Assert-Text $obj[$k] "$where$k." }; return }
  if ($obj -is [array]) { $i = 0; foreach ($x in $obj) { Assert-Text $x "$where[$i]."; $i++ }; return }
  if ($obj -is [string] -and -not (ConvertTo-Json -InputObject $obj -Compress).StartsWith('"')) {
    throw "글 칸 '$($where.TrimEnd('.'))' 이 [string] 이 아니다(Get-Content 결과) — [IO.File]::ReadAllText(파일) 로 다시 읽을 것. 보내지 않았다"
  }
}
```
- `-Encoding UTF8` 을 빼면 BOM 없는 UTF-8 파일의 한글도 깨진다(5.1 은 ANSI 로 읽는다). 그래서 `[IO.File]::ReadAllText` 가 먼저다.
- `Assert-Text` 는 아래 `Send-NB` · `Send-SD` 가 보내기 전에 부른다 — 이 블록을 먼저 붙여 넣는다(없으면 함수가 없다며 멈춘다 — 그대로 둔다).
- 나노바나나 26.11.1801~ 는 이런 요청을 `error = bad_prompt` 로 거절한다(`hint` 에 이유) — 위처럼 다시 읽은 뒤 보내고, 같은 요청을 되풀이하지 않는다.

## Node 없이 보내기 — 나노바나나

`scripts/send-to-nanobanana.mjs` 와 같은 순서를 PowerShell 로 한다. **한글이 깨지지 않게 보낼 때도 읽을 때도 UTF-8 로 직접 다룬다** —
Windows PowerShell 5.1 의 `Invoke-RestMethod` 는 응답에 charset 이 없으면 한글을 잘못 읽어서, 그 값을 되돌려 넣으면 탭의 원래 프롬프트가
깨진 글자로 바뀐다 (가짜 앱으로 확인함). 그래서 읽기는 아래 `Get-NB` 만 쓴다.
PowerShell 에서 `$PID` 는 예약된 변수라 탭 ID 는 `$tabPid` 처럼 다른 이름을 쓴다.

```powershell
$nb = "http://127.0.0.1:5656"
$html = (Invoke-WebRequest "$nb/" -UseBasicParsing).Content
$h = @{ "X-NB-Token" = [regex]::Match($html, 'name="nb-csrf" content="([^"]+)"').Groups[1].Value }
function Send-NB($path, $obj) {
  Assert-Text $obj      # 글 칸이 [string] 인지(위 절) — Get-Content 결과가 섞였으면 보내지 않고 멈춘다
  $bytes = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Depth 6 -Compress))
  Invoke-RestMethod -Method Post -Uri "$nb$path" -Headers $h -ContentType "application/json; charset=utf-8" -Body $bytes
}
function Get-NB($path) {
  $r = Invoke-WebRequest "$nb$path" -UseBasicParsing
  [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json
}
$tabPid = (Get-NB "/api/projects").active
$before = Get-NB "/api/settings"
```

**새 앱(v2026-10-2001~ — `(Get-NB "/api/projects").agent_pid` 가 true)** 은 탭을 pid 로 지정해 한 요청으로 보낸다.
화면 탭과 그 탭의 입력칸을 건드리지 않으니 아래 1~3 번(입력칸 담아 두기 · 되돌리기) 대신 이렇게 한다.
```powershell
$tabs = (Get-NB "/api/projects").projects
$tabPid = ($tabs | Where-Object { $_.name -eq "K" }).pid          # 같은 이름이 둘이면 멈추고 묻는다
$bill = Get-NB "/api/billing/state?pid=$tabPid"                  # confirmed 가 아니면 보내지 않고 아래 과금 고르기
# 과금 고르기 — teams · projects 의 name 을 번호 목록으로, 미리 고른 값 · 추천 없이 보여 주고 사용자가 대화에서 고른 것만 넣는다. 짐작 금지.
# 이미 다른 과금이 골라진 탭은 사용자가 바꾸라고 했을 때만. pid 를 빼면 화면 탭에 들어가니 꼭 넣는다.
$cat = Get-NB "/api/billing/catalog"
Send-NB "/api/billing/set" @{ pid = $tabPid; team_id = "고른 팀의 id"; project_id = "고른 프로젝트의 id" }
$prompt = [IO.File]::ReadAllText("C:\경로\cut_01.txt")          # 파일에서 읽을 때는 이렇게(위 '글은 [string]'), 짧으면 "…" 로 바로
$r = Send-NB "/api/generate" @{ pid = $tabPid; prompt = $prompt
       settings = @{ model = "gpt-image-2.6-sunburst"; resolution = "4K"; aspect = "16:9"; quality = "max"; count = 1 }
       ref_paths = @("C:\경로\ref1.png") }                        # 거절이면 error(needs_billing · bad_aspect+allowed · ref_* · bad_prompt+hint)
Get-NB "/api/batch?pid=$tabPid&batch_id=$($r.batch_id)"         # finished 가 true 면 images 에 파일 경로
```
사내 규칙 2 의 한도(동시 10장 · 사용 기록 먼저)는 그대로 지킨다.

**옛 앱**:

1. `Get-NB "/api/billing/state"` — `confirmed` 가 아니면 멈추고 앱에서 팀·프로젝트를 고르게 한다.
2. 작업마다 (같은 탭이 계속 떠 있는지 `/api/projects` 의 `active` 로 확인하면서). **사내 규칙 2 의 한도는 여기서도 지킨다** —
   넣기 전에 `(Get-NB "/api/projects").projects` 의 `outstanding` 을 모두 더해, 이번 작업 장수를 더한 값이 10 을 넘으면
   줄어들 때까지 기다린다(기다리는 동안은 3번처럼 탭 입력값을 되돌려 둔다). 작업마다 위 "사용 기록" 을 먼저 남긴다.
   ```powershell
   Send-NB "/api/refs/clear" @{ preserve_pinned = $false }
   Send-NB "/api/refs/add-path" @{ filepath = "C:\경로\ref1.png" }     # 레퍼런스마다
   Send-NB "/api/settings" @{ pid = $tabPid; fixed_prompt = ""; prompt_sections = @($prompt)   # $prompt 는 [string](위 절)
                              model = "gpt-image-2.6-sunburst"; resolution = "4K"; aspect = "16:9"; quality = "max"; count = 1 }
   Send-NB "/api/generate" @{}       # ok 가 아니고 "Queue full" 이면 잠깐 기다렸다 다시
   ```
3. 다 넣은 뒤 원래 입력값으로 되돌린다: `Send-NB "/api/settings" @{ pid = $tabPid; fixed_prompt = $before.fixed_prompt;
   prompt_sections = @($before.prompt_sections); model = $before.model; resolution = $before.resolution; aspect = $before.aspect;
   quality = $before.quality; count = $before.count }` — 레퍼런스도 원래 경로로 다시 넣는다.
4. 진행은 `/api/projects` 의 그 탭 요약(`done`/`total`/`outstanding`)으로만 본다. `/api/status`·`/api/events` 는 부르지 않는다.

## Node 없이 시댄스로 보내기 (앱 26.10.304~)

`scripts/send-to-seedance.mjs` 와 같은 순서다. 시댄스 앱이 **켜져 있어야** 한다 — 앱 화면이 작업함에서 요청을 받아 보낸다
(26.10.2002~ 작성 칸을 건드리지 않는다). 앱에서 가져오는 건 과금뿐이다 — 카드에 보일 설정은 전부 settings 에 넣고 `project` · `billing` 도 넣는다. 한글 때문에 읽기·보내기 모두 UTF-8 로 직접 다룬다(위 나노바나나와 같은 이유).

```powershell
$sd = "http://127.0.0.1:3000"
function Get-SD($path) {
  $r = Invoke-WebRequest "$sd$path" -UseBasicParsing
  [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json
}
function Send-SD($path, $obj) {
  Assert-Text $obj      # 글 칸이 [string] 인지(위 '글은 [string]' 절) — Get-Content 결과가 섞였으면 보내지 않고 멈춘다
  $bytes = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Depth 8 -Compress))
  try {
    $r = Invoke-WebRequest -Method Post -Uri "$sd$path" -ContentType "application/json; charset=utf-8" -Body $bytes -UseBasicParsing
    [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json
  } catch {
    # 400·409 같은 거절도 이유가 본문에 있다. Windows PowerShell 5.1 은 그 본문을 ErrorDetails 에 담아 둔다(한글 정상).
    if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message | ConvertFrom-Json } else { throw }
  }
}
if ((Get-SD "/api/team").team -eq "개인") {   # 개인판(Freewill Seedance Personal)에는 붙지 않는다 — 회사판만
  throw "개인판 시댄스다 — 프리윌 스튜디오 MCP 는 회사판에만 붙는다. 보내지 않았다(회사판을 켜 달라고 할 것)"
}
$s = Get-SD "/api/agent/status"
$m = Get-SD "/api/agent/manual"      # 앱이 낸 사용 설명서 — $m.text 를 읽고, $m.version 을 기억한다
```

0. **개인판이면 멈춘다.** 본인 키로 쓰는 공개 배포판(26.10.2005~, 주황 아이콘 · 보통 3100 번)은 MCP 대상이 아니다 — 회사판을 켜 달라고 하고,
   개인판에 붙는 다른 길(주소 바꾸기 · 다른 명령)을 찾지 않는다.
1. 상태 확인 — 연결이 안 되면 앱이 꺼진 것. 응답이 JSON 이 아니거나 `ok` 가 없으면 **에이전트 연결 전 버전**(앱을 껐다 켜서
   업데이트하게 한다). `screenAlive` 가 false 면 앱 창이 닫혔거나 멈춘 것, `project` 가 비었으면 프로젝트를 열게,
   `billing` 이 비었으면 설정 패널 맨 위에서 과금 프로젝트를 고르게 하고 멈춘다. `composer` 가 false 면 갤러리 화면이다.
   `allowedModels` 는 그 과금 프로젝트로 지금 쓸 수 있는 모델이다. `fourK25` 는 2.5 4K 권한(시댄스 26.11.1801~, 크레딧 시트 F열 '2.5 4K 허용') —
   사용자가 4K 를 말했는데 `True` 가 아니면 보내지 않고 1080p 로 할지 묻는다(낮춰 보내지 않는다). 4K 를 보내기 직전마다 다시 읽는다(시트에서 끌 수 있다).
2. **`$m.text` 가 설정의 정답이다**(모델·모드·값 범위·레퍼런스 상한·사용법). 레퍼런스가 그 모드의 상한을 넘으면 보내지 않는다(앱은 2.0 편집에
   영상을 둘 주면 말없이 앞의 것을 버린다). 보내기 직전에는 기억한 버전이 그대로인지 본다:
   `(Get-SD "/api/agent/status?manual=$([uri]::EscapeDataString($m.version))").manualStale` 이 `True` 면 앱이 업데이트된 것 — `$m` 을 다시 읽고 설정과
   확인 카드를 다시 맞춘다.
3. 확인 카드에 `$s.project` · `$s.billing` 을 보여주고 답을 받은 뒤, 작업마다 넣고 앱이 받을 때까지 기다린다:
   ```powershell
   $prompt = [IO.File]::ReadAllText("C:\경로\cut_01.txt")       # 프롬프트 전문 — Get-Content 그대로 넣지 않는다(위 '글은 [string]')
   $job = Send-SD "/api/agent/jobs" @{ manual = $m.version; name = "cut_01"; prompt = $prompt; project = $s.project; billing = $s.billing
     # mode — 지침대로 사용자에게 물어 정한 값(아래는 레퍼런스→영상 예 — 베끼지 않는다)
     settings = @{ model = "dreamina-seedance-2-5-260628"; mode = "multimodal_reference"; ratio = "16:9"; duration = 10
                   resolution = "720p"; draft = $true; output_count = 1; generate_audio = $true }
     refs = @("C:\경로\a.png", "C:\경로\b.png") }   # role 은 첫·끝 프레임 모드의 first_frame · last_frame 만
   if (-not $job.id) { $job.error }   # stale 이면 "앱이 업데이트됐습니다" — 2번처럼 설명서부터 다시
   do { Start-Sleep -Seconds 2; $j = Get-SD "/api/agent/jobs/$($job.id)" } while ($j.status -in "pending", "taken")
   ```
   `failed` 면 `$j.error` 를 그대로 사용자에게 보여주고 나머지 작업은 보내지 않는다. `sent` 면 `$j.messages` 가 이번에 생긴 카드다.
   **사내 규칙 2 의 한도는 여기서도 지킨다** — 작업을 넣기 전에 보낼 프로젝트의 카드 중 대기·생성 중(`queued`·`running`)인
   것과 이번 `output_count` 를 더해 6 을 넘으면 줄어들 때까지 기다린다(카드 목록은 26.10.305~ 의 `cards.list` 명령, 그 전
   버전이면 이번에 넣은 요청의 `$j.messages` 로 센다). 요청마다 위 "사용 기록" 을 먼저 남긴다.
4. 지켜보기는 같은 주소를 5초쯤 간격으로 다시 읽어 `status` 가 `done` 이 될 때까지. 카드마다 `status`·`videoUrl`·`error` 가 있다.
   `waiting`(얼굴 인증 · BytePlus 차례)이 붙은 카드는 멈춘 게 아니다 — 알리고 다시 보내지 않는다. 실패 `error` 의 "과금됐을 수 있어요" 는 다시 보내지 말고
   사람에게 확인, "요청이 나가지 않아 과금이 없어요" 는 다시 보내도 된다. 에셋 ID 는 refs 에 `@{ asset = "asset-…"; type = "image" }`(26.11.2601~).
   자세히는 app-rules 의 '얼굴 · 에셋 · 기다리는 카드 · 끊김'.
5. 진행 확인에 `/api/byteplus/tasks/<id>` 는 부르지 않는다 — 그 조회는 크레딧 보고·영상 보관을 하는 앱 화면 몫이다.

### 앱 기능 명령 (앱 26.10.305~)

명령 목록과 인자는 `$m.text` 의 "명령" 절. 한 번 보내면 결과가 올 때까지(최대 60초) 기다렸다가 답한다:

```powershell
$r = Send-SD "/api/agent/commands" @{ manual = $m.version; command = "elements.add"; wait = 60
  args = @{ collection = "K"; items = @(@{ name = "박사"; category = "character"; description = "주인공"
                                          images = @("C:\경로\박사_정면.png", "C:\경로\박사_측면.png") }) } }
while ($r.status -in "pending", "taken") { Start-Sleep -Seconds 2; $r = Get-SD "/api/agent/commands/$($r.id)" }
if ($r.status -eq "failed") { $r.error } else { $r.result | ConvertTo-Json -Depth 8 }
```

`stale` 이면 앱이 업데이트된 것 — `$m` 을 다시 읽는다. 과금되는 명령(`card.final` · `card.regenerate`)은 확인 카드를 받은 뒤에만.
4K 본편은 `card.final` 에 `resolution = "4k"`(기본 1080p) — 보내기 직전에 `billing.list` 에서 그 초안의 과금 코드(`card.get` 의 `billing.name`) 줄의
`allow4k25` 가 `True` 인지 본다. 아니면 보내지 않는다.
