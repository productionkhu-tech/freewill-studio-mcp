# 나노바나나로 보내기

> 시작 지침(start) 6단계 "보내기"의 앱별 절차 — start 에는 요점만 있다. 이 대화에서 처음 보낼 때 한 번 읽고 그대로 한다(프리윌 도구로 보내면 칸 · 모델 규칙만 — 명령줄 이야기는 건너뛴다).
> 안의 "5단계 확인 카드" · "2단계" 같은 말은 start 의 단계, "지침 버전"은 start 맨 위의 값이다.
> **이 대화에 `freewill_send` 도구가 있으면(Windows — 프리윌 도구 서버)** 아래 `send-to-nanobanana.mjs <jobs.json> --dry-run` 자리는 `freewill_estimate(app: "nanobanana", jobs)`,
> 보내기(`--watch`) 자리는 `freewill_send(app: "nanobanana", jobs)` — jobs 내용 · 칸 · 확인 카드 · 표 승인은 그대로, 파일 대신 내용을 넘긴다(견적 번호로 보내면 jobs 를 다시 적지 않는다). 결과는 앱 화면에서(채팅 안 보드는 12/8 에 뺐다).
> 명단 · 설정도 도구로: `--choices` → `freewill_billing("nanobanana", "list")`, `--set-billing --tab --team --project [--change]` → `freewill_billing(…, "set", tab, team, project, change?)`
> (사용자가 고른 값만, 명단 이름 그대로), `--create-tab` → `freewill_billing(…, "create_tab", tab)`(사용자가 "만들어" 할 때만).

**나노바나나**

1. 작업 목록을 JSON 파일로 쓴다 (임시 폴더). 형식은 스크립트 머리말에 있다:
   `{"guide", "tab", "defaults": {"model", "resolution", "aspect", "quality", "complexity", "count"}, "jobs": [{"name", "prompt", "refs": [{"path", "why"}], ...}]}`
   레퍼런스는 PC 의 파일 경로 그대로. `guide` 는 이 지침 맨 위의 **지침 버전** 그대로(send-seedance 와 같다).
   모델은 꼭 적는다. 해상도 · 품질도 늘 적는다 — 비우면 탭 값이 아니라 대개 맨 위(GPT 는 4K · max)로, 1장 나간다. 해상도를 안 말했으면 2K(룩 확인은 1K)를 적고, 4K 는 사용자가 말했을 때만 — 인쇄 · 최종 납품이면 카드에는 2K 로 적고 '인쇄면 4K 로 바꿀 수 있다'를 한 줄 붙인다. dry-run 줄이 실제 값.
   **FLUX · Recraft · Ideogram · Muse** 는 그 모델 작업에만 전용 칸을 적는다 — FLUX `grounding`, Recraft `colors` · `background_color` · `style_match`, Ideogram `magic_prompt`. FLUX · Ideogram 은 레퍼런스가 있으면 `"resolution": "source"`(원본 크기)도 된다.
   모델에 없는 칸이면 보내기 전에 멈춘다. 쓰는 때는 `image-prompting.md` 11~14절. 품질을 비우면 맨 위(FLUX `quality` · Ideogram `high`) — 시안이면 `fast` · `low` 를 적는다.
   GPT 2.6 이상은 `complexity` 도 적는다(한 곳 편집 `low`, 그 밖 `high` — `image-prompting.md` 1절). GIF·SVG 는 시켰을 때만(같은 문서 9절).
   **`tab` 은 이 작업용 탭 이름** — 모르면 `--choices` 명단으로 묻는다(탭이 둘 이상인데 비우면 멈춘다). **한 파일은 한 탭** — 프로젝트(탭)가 여럿이면 팀·과금도 탭마다 따로 묻고, 파일·dry-run·보내기도 탭마다 따로(작업 줄에 tab·billing 을 적으면 멈춘다).
2. 먼저 확인만 한다 (아무것도 안 보냄, 비용 0) — 앱이 켜져 있는지, 그 탭과 팀·프로젝트(그 탭이 화면에 없어도 탭 목록에서 읽는다):
   ```bash
   node "<플러그인 폴더>/scripts/send-to-nanobanana.mjs" <jobs.json> --dry-run
   ```
3. 5단계 확인 카드에 **탭 이름**과 과금(dry-run 의 "과금 A팀 · [00P00]…" 이름 그대로)을 함께 보여주고 답을 받는다.
   그 과금 이름을 jobs.json 의 `"billing"` 에 꼭 적는다(없으면 안 보낸다 — 도구로 보내면 `freewill_send` 의 `set.billing`) — 카드 뒤나 보내는 도중에 탭 과금이 바뀌면 스크립트가 멈춘다.
4. 보낸다. `--watch` 로 끝날 때까지 지켜본다:
   ```bash
   node "<플러그인 폴더>/scripts/send-to-nanobanana.mjs" <jobs.json> --watch
   ```
   - **탭을 눌러 달라고 하지 않는다**(사용자 10/20 "탭 이동 없이") — 스크립트가 그 탭으로 보낸다(화면 탭 · 입력칸은 그대로, 결과만 그 탭 갤러리에).
   - **팀·프로젝트가 비었거나 명단에서 빠진 탭**이면 멈추고 명단과 묻는 법을 낸다(저장한 탭은 재시작해도 유지). 미리 고른 값·추천 없이 묻고, 지난번 값이나 탭·폴더 이름으로 짐작하지 않는다.
     사용자가 대화에서 고른 것만 `--set-billing --tab "탭" --team "팀 이름" --project "프로젝트 이름"` 뒤 dry-run 부터 다시. 앱에서 고르겠다면 탭 옆 !.
   - **탭이 없으면** 사용자에게 만들지 묻는다. 사용자가 "만들어"라고 하면 `--create-tab "이름"` 으로 화면을 안 바꾸고 만든다(과금은 위처럼 묻는다).
   - 끊겼으면 같은 명령을 다시 실행 — 이미 보낸 건 안 보내고 이어서 받는다. 또 만들기는 사용자에게 물은 뒤 그 작업만 `--again=이름,이름`(끊긴 뒤 같은 명령을 다시 돌려도 또 안 나간다 — 한 벌 더면 `--again-id=새번호` 를 붙인다). 또 만들기가 확인 못 함으로 남아 있으면 새 번호로도 안 나간다 — 사용자가 앱에 없다고 확인하면 막은 답이 준 `--gone=번호` 를 그대로 붙인다. '확인 못 함'은 실패가 아니다 — 새로 만들지 말고 앱에 있는지 먼저 본다.
   - **같은 이름 탭이 둘**이면 멈춘다 — 어느 탭인지 묻는다. 옛 앱이라 "탭을 눌러 달라"고 나오면 그대로 알리고 앱을 껐다 켜면 업데이트된다고 덧붙인다.
   생성을 시작하자마자 사용자에게 "앱 ○○ 탭에서 ○장이 진행 중"이라고 알린다. 앱 전체에서 동시에 10장까지만
   진행되게 스크립트가 앞의 것이 끝나길 기다렸다가 다음 작업을 넣으므로(하루 1,000장까지 — 사내 규칙 2), 10장이 넘으면
   처음부터 백그라운드로 돌리고 진행만 알린다.
   - 앱 주소를 직접 찔러 보지 않는다 — 특히 `/api/status` · `/api/events` 는 앱의 결과 소식을 가로챈다. 상태는 `freewill_wait` · `freewill_apps`(없으면 이 스크립트)로.
5. 끝나면 출력된 새 파일(작업별로 나온다)을 직접 열어 보고 짧게 보고한다 — 요청과 다른 점, 깨진 곳, 다음에 고칠 만한 것.
   **밖으로 보낼 파일** — 앱이 저장한 PNG 안에는 **프롬프트 전문과 모델 이름**이 들어 있다(FLUX · Muse · GIF · SVG 는 앱이 넣지 않는다). 클라이언트에게 줄 때는 원본을 두고 사본을 만든다:
   PNG 는 `ffmpeg -v error -y -i <원본.png> -vf "sidedata=mode=delete" -map_metadata -1 -update 1 <전달.png>`(화질 그대로 — `-map_metadata -1` 만으로는 프롬프트가 남는다),
   JPG 는 `ffmpeg -v error -y -i <원본.png> -map_metadata -1 -q:v 2 -update 1 <전달.jpg>`. 앱은 PNG(시키면 GIF · SVG)로만 주니 jpg · webp 도 이렇게 바꾼다. 투명 그림은 jpg 로 바꾸면 투명이 사라진다 — png 나 webp 로.
   에셋이면 `references/assets.md` 의 "받은 뒤 점검" 대로 형식부터 본다.

`node` 가 없으면 `references/read-apps-without-node.md` 의 "Node 없이 보내기" 대로 한다.
