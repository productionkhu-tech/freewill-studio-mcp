#!/usr/bin/env node
// 실행 중인 시댄스 앱으로 영상 생성 요청을 보낸다 — 사람이 전송 버튼을 누르는 것과 같은 경로.
//
// 시댄스(26.10.304~) 서버의 '에이전트 작업함'에 요청을 넣으면, 앱 화면이 2초 안에 받아서 전송 버튼과 같은 함수로 보낸다
// (26.10.2002~ 작성 칸을 건드리지 않고 입력 중 · 생성 중 · 갤러리 화면에서도 받는다). 그래서 앱에
// 생성 중 카드가 뜨고, 권한 검사·크레딧 집계·영상 보관이 평소대로 된다. 레퍼런스 검사도 드래그와 같다.
//
// 앱에서 가져오는 건 과금(프로젝트 코드)뿐이다(사용자 11/6 "앱설정은 과금만 따르는 거임"). 안 적은 칸은 앱이 채운다 — 26.11.601~ 는 모델 기본값, 그 전 앱은
// 그 프로젝트의 지금 설정. 어느 쪽이든 카드와 달라질 수 있어, 카드에 보이는 값을 전부 jobs.json 에 적게 하고 비어 있으면 보내지 않는다(아래 settingProblems).
//
// 무엇을 보낼 수 있는지는 앱이 직접 낸 **사용 설명서**가 정답이다(--manual). 앱이 업데이트되면 설명서도 바뀌고,
// 예전 설명서 버전으로 보내면 앱이 "업데이트됐으니 다시 읽어" 로 돌려보낸다 — 이 스크립트는 그때 새 설명서를
// 보여 주고 멈춘다. 설정 키도 설명서에서 읽으므로 앱에 새 설정이 생기면 그대로 넘어간다.
//
// 진행은 /api/agent/* 로만 본다. /api/byteplus/tasks/<id> 는 부르지 않는다 — 그 조회는 성공을 처음 본 순간
// 크레딧 보고·영상 보관을 하고 기록을 지운다(앱 화면이 하는 일이다).
//
// 로그인과 사용 기록: 요청마다 앱에 넣기 직전에 프리윌 스튜디오 MCP 커넥터에 "누가·어느 PC·무슨 모델·몇 개" 를 남기고
// 하루 한도를 묻는다 — 표(사용 기록용 토큰)가 없거나 커넥터에 닿지 않으면 보내지 않는다. 프롬프트·그림은 보내지 않는다.
// 표는 이 스크립트가 커넥터에서 직접 받아 사용자 폴더에 둔다(12시간): 없으면 "표 승인 필요 — 요청 번호" 를 내고 멈춤 →
// 에이전트가 freewill_ticket(요청 번호) → 같은 명령을 다시 실행하면 받아 간다. 표가 대화에 나오지 않게(아래 loadTicket).
//
// 한도 (MCP 로 보내는 것 — 대량 생성을 생각 없이 돌리는 걸 막는다. 앱에서 직접 만드는 건 막지 않는다):
//   - 그 프로젝트에서 동시에 진행 중인 영상 6개까지 — 2판짜리 요청 3덩이(사용자 10/21 "3덩이씩 동시에 돌려. 영상 6개까지 괜찮음").
//     다른 보내기·사람이 넣은 것도 같이 센다. 넘으면 앞의 것이 끝나는 대로 이어서 보낸다. 요청 하나는 1~3개(앱 한 번 최대).
//     (10/20 "4~5개씩 보내지 말라는 거지 3개씩은 보내도 된다 — 2개가 돌고 있어도" → 10/21 6개로 넓힘). 과금되는 명령은 한 번에 3개까지.
//   - 한 사람 하루 200개(커넥터가 센다). 넘으면 보내지 않고 멈춘다.
//
//   node send-to-seedance.mjs --manual              앱의 사용 설명서와 그 버전 (처음 한 번, 그리고 앱이 바뀌었다고 할 때)
//   node send-to-seedance.mjs jobs.json --dry-run   앱 상태만 확인(설명서 버전·프로젝트·과금·권한) — 아무것도 안 보냄
//   node send-to-seedance.mjs jobs.json             보내기 — 앱이 받아서 보낼 때까지 하나씩
//   node send-to-seedance.mjs jobs.json --watch     보내고 영상이 다 끝날 때까지 지켜봄
//   node send-to-seedance.mjs jobs.json --save-to <폴더>
//                                                   지켜보다 끝난 영상을 받아 그 폴더로 옮김(<작업 이름>_A.mp4 · _목록.tsv)
//   node send-to-seedance.mjs jobs.json --again=a,b
//                                                   24시간 안에 이미 보낸 a · b 를 또 보냄 — 사용자에게 물은 뒤에만(돈이 든다), 또 만들 작업만 이름으로.
//                                                   없으면 이미 보낸 것은 건너뛰고(안 끝난 것은 이어서 지켜보고 놓는다), 앱에 들어갔는지
//                                                   모르는 작업은 보내지 않는다 — 끊긴 뒤 같은 명령을 다시 실행해도 두 번 과금되지 않게(아래 '보낸 기록')
//   node send-to-seedance.mjs --status <id> [<id>]  보낸 요청의 지금 상태
//   node send-to-seedance.mjs --save-final <초안 파일> <본편 카드 id> [--wait]
//   node send-to-seedance.mjs --final <초안 파일> @인자.json   본편 올리기 → 기다리기 → 받기를 한 번에(💰 { id, billing, resolution?, nth? })
//                                                   --wait: 본편이 끝날 때까지(최대 6시간, 15초마다) 기다렸다 받는다 — 보드(freewill_final)가 뒤에서 돌린다
//                                                   본편(card.final)을 받아 초안과 같은 번호로 — 꼬리는 본편 해상도(_480 → _1080 · _4k)
//   node send-to-seedance.mjs --do <명령> [JSON 인자 | @인자파일.json]
//                                                   앱 기능 명령(26.10.305~) — 프로젝트 · 어셋 라이브러리 · 카드 ·
//                                                   과금 목록. 명령 목록은 설명서에. 결과는 JSON 으로 출력한다.
//                                                   설명서 버전은 --manual 로 읽을 때 기억해 둔 것을 쓴다.
//   node send-to-seedance.mjs --choices             사이드바 프로젝트 명단 · 지금 과금과 묻는 법 — 사용자에게 줄 선택지. 아무것도 안 바꾼다
//   (덧붙임) --no-board 는 윈도 PC 에서 보드를 깔 수 없거나 보드 서버를 켤 수 없을 때 사용자가 그래도 보내라고 했을 때만(12/5 — 보드가 없으면 깔고 새 채팅에서). 환경 변수 FREEWILL_STATUS_FILE(절대 경로)이 있으면
//   진행을 JSON 줄로 덧붙이고(보드용), FREEWILL_FROM_BOARD=1 은 보드가 이 스크립트를 돌릴 때 붙인다(보드 안내 멈춤을 건너뜀)
//
// jobs.json:
//   {
//     "guide": "지침 버전 (freewill_guide(\"start\") 맨 위의 값) — 지침이 바뀌었으면 스크립트가 다시 읽으라고 멈춘다",
//     "manual": "읽은 설명서 버전 (--manual 이 알려 준 값 그대로) — 앱이 바뀌었으면 앱이 받지 않는다",
//     "project": "보낼 사이드바 프로젝트 이름 (사용자가 이 작업용으로 만들어 둔 것 — 보낼 때 꼭 적는다. dry-run 만 생략하면 지금 열린 것)",
//     "billing": "과금 프로젝트 이름 (확인 카드에 보여 준 것 — 앱 전체에 하나, 사람이 앱에서 고른다. 보낼 때 꼭 적는다. 다르면 안 보냄)",
//     "work": "작업 폴더(사용자가 알려 준 프로젝트 폴더) — dry-run 이 <작업 폴더>/05_prompts/review/보낼것.json(예전 틀은 _검수) 에 레퍼런스를 남겨 작업 페이지의
//              '보낼 것'에 그림으로 뜨고, 끝나면 씬·컷 폴더 이름으로 목록에 적는다(지켜보기를 켜지 않아도 기다린다). 검수를 쓰면 받지 않고
//              앱 주소로 검수 — 저장할 때 OK·보류만 받는다. 검수를 안 쓰거나 회사 보관소가 없는 앱이면 받아서 놓는다",
//     "code": "프로젝트 코드(예: ABC) — 파일 이름 맨 앞. 한 번 적으면 작업 설정(05_prompts/review/settings.json)에 남는다",
//     "final": "4k" — 초안(draft: true)으로 보내고 고른 것을 4K 본편으로 올릴 때(사용자가 4K 를 말했을 때만, 안 적으면 1080p 본편). 앱엔 안 보내고
//              보내기 전에 그 과금 코드의 4K 권한을 본다(없으면 멈춤 — 초안부터 안 나간다). defaults 나 작업마다
//     작업마다 "scene": "S010", "cut": "C0010" → <작업>\03_video_draft\S010\C0010\ABC_S010_C0010_V001_480.mov (480 은 03 초안, 그 밖의 해상도는
//              04_video_final — 번호는 그 컷에서 이어서, 꼬리는 해상도) · 에셋은 "asset": "character|location|prop|reference"(인물 · 로케이션 · 프랍 · 참고도 됨)
//              여러 컷을 한 번에 뽑은 영상은 첫 컷에 두고 "covers": "C0010~C0040", A/B안은 "version": "A" (목록에 남김)
//     mode 는 지침대로 사용자에게 물어 정한 값을 적는다 — 아래 견본의 mode 를 베끼지 않는다(그림 장수 · 견본으로 레퍼런스→영상으로 쏠리지 않게)
//     "defaults": { "model": "dreamina-seedance-2-5-260628", "mode": "<물어서 정한 mode>",
//                   "ratio": "16:9", "duration": 10, "resolution": "720p", "draft": true,
//                   "output_count": 1, "generate_audio": true, "output_format": "mov" },
//     "jobs": [
//       { "name": "cut_01", "prompt": "The woman in [Image 1] walks ...", "mode": "multimodal_reference",
//         "refs": [{ "path": "C:/path/a.png", "why": "her face and coat only — the pose comes from the text" }] },
//       { "name": "cut_02", "prompt": "...", "mode": "image_to_video_first_last",
//         "refs": [{ "path": "C:/a.png", "role": "first_frame", "why": "…" }, { "path": "C:/b.png", "role": "last_frame", "why": "…" }] },
//       { "name": "cut_03", "prompt": "The actor in [Image 1] ...", "mode": "multimodal_reference",
//         "refs": [{ "asset": "asset-20260410114236-8cdfz", "type": "image", "why": "…" }] }
//     ]
//   }
// BytePlus 에셋 ID 레퍼런스(앱 26.11.2601~, 설명서 features 의 asset_refs): { "asset", "type": "image" | "video" | "audio" } — 파일이 아니라 앱이
// 주소 그대로 보낸다. 지금 과금 코드(BytePlus 프로젝트)에 등록된 에셋만 된다. Omni 는 안 받는다. 종류를 모르면 사용자에게 묻는다(글자 하나는 앱이 거절).
// 첫·끝 프레임은 first_frame 을 먼저 놓아 보낸다 — 옛 앱(~26.11.1802)은 role 보다 순서로 첫 프레임을 정한다(거꾸로면 영상도 거꾸로, 앱 실측 11/24).
// 설정 키와 값의 범위는 설명서에. 카드에 보일 값은 전부 적는다 — model · mode(Omni 는 omniTask) · draft(있는 모델) · resolution(초안이면 빼도 됨) ·
// ratio · duration(모드가 고정하면 빼도 됨) · output_count · generate_audio(Omni 는 없음) · output_format(있는 모델). 비면 보내지 않는다.
// 레퍼런스 순서가 프롬프트의 [Image N]·[Video N]·[Audio N] 번호다(종류별로 센다). 첫·끝 프레임은 role 로 정한다.
// 레퍼런스마다 "why" — 그 그림·영상에서 가져올 것과, 같이 끌려올 수 있는 것을 어떻게 막는지 한 줄(사용자 10/20 "넣을 때 고민하라 — 생각 없이
// 넣지 말고"). 없으면 멈춘다(user_format 이면 확인만). 작업 페이지 '보낼 것'에 그림과 같이 뜬다.
// 프롬프트는 보내기 전에 점검한다(lintPrompt) — 본문은 영어, 앱 표기 [Image N], 첫·끝 프레임 모드엔 [Image N] 없음.
// 일부러 한국어 프롬프트로 보내려면 작업(또는 defaults)에 "prompt_language": "ko".
// 사용자가 개인 스킬·자기 프롬프트·다른 형식을 정했으면 "user_format": true — 사내 쓰는 법 점검(끝 프레임·대사 없음 문장·
// 구도를 그림에 맡기기 등)은 막지 않고 "확인할 것"으로만 보여 준다. 앱이 실패하는 것(표기·바인딩·레퍼런스 수·소수 초)은 그래도 멈춘다.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const SD = process.env.FREEWILL_SD_URL || "http://127.0.0.1:3000";
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const DRY = flag("--dry-run");
// --save-to <폴더>: 끝난 영상을 받아(card.download) 다운로드 폴더에서 그 폴더로 옮긴다 — <작업 이름>_A.mp4 … (지침 6단계 "정리")
const saveAt = args.indexOf("--save-to");
const SAVE_TO = saveAt >= 0 ? args[saveAt + 1] || null : null;
const WATCH = flag("--watch") || Boolean(SAVE_TO);
const STATUS = flag("--status");
const MANUAL = flag("--manual");
const DO = flag("--do");
const CHOICES = flag("--choices");
const SAVE_FINAL = flag("--save-final");
const FINAL = flag("--final");
const positional = args.filter((a, i) => !a.startsWith("--") && !(saveAt >= 0 && i === saveAt + 1));
// --manual 로 읽은 설명서 버전을 기억해 두는 곳(--do 가 쓴다). 앱 주소마다 따로 — 시험 서버와 섞이지 않게.
const STATE_FILE = path.join(os.tmpdir(), `freewill-seedance-manual-${SD.replace(/[^a-z0-9]+/gi, "_")}.json`);
// 채팅 안 보드용 진행 파일 — FREEWILL_STATUS_FILE(절대 경로)이 있을 때만 JSON 한 줄씩 덧붙인다. 없으면 아무것도 안 하고, 쓰기가 실패해도 멈추지 않는다
const STATUS_FILE = process.env.FREEWILL_STATUS_FILE || "";
function status(o) { if (!STATUS_FILE) return; try { fs.appendFileSync(STATUS_FILE, JSON.stringify({ ...o, at: new Date().toISOString() }) + "\n"); } catch {} }
// 살아 있다는 표시(12/27 넷째) — 진행 파일의 고친 시각을 30초마다 새로 한다. 차례를 오래 기다리는 보내기를 '끊김 · 과금 없음'으로 알리지 않게
if (STATUS_FILE) (function beat(first) { if (!first) try { const t = new Date(); fs.utimesSync(STATUS_FILE, t, t); } catch {} setTimeout(beat, 30000).unref(); })(true);
let STARTED = false, ANY_FAILED = false, CUR_JOB = "";
// state "unknown" = 확인 못 함(앱에 들어갔을 수 있거나 아직 만드는 중인데 더 못 지켜봄) — '실패'와 다르다. 실패로 알리면 다시 만들어 두 번 과금된다(12/27)
// ids = 이 작업으로 보낸 요청 · 카드 번호 — 기다리기가 이름이 아니라 이 번호로 결과를 찾는다(같은 이름으로 두 번 보내면 앞 결과를 뒤 것으로 알렸다, 12/27)
// resumed = 전에 보낸 것을 이어 받음(새로 나간 돈 없음) · ask = 사용자 확인 뒤 다시 보낼 때 쓸 기록 번호 — 멈춤 글은 600자에서 잘려, 작업이 여럿이면 번호가 없어졌다(12/27 셋째 검토)
// short = 됐는데 모자란 개수(2개 중 1개만 · 4장 중 3장만) — '완료'로만 알리면 모자란 줄 모른다(12/27 넷째 검토). 까닭은 reason 에
const jobStatus = (name, state, { files, reason, ids, resumed, ask, short } = {}) => {
  if (DRY || !STATUS_FILE) return;
  if (state === "failed" || state === "unknown") ANY_FAILED = true;
  status({ t: "job", name, state, ...(files?.length ? { files } : {}), ...(ids?.filter(Boolean).length ? { ids: ids.filter(Boolean) } : {}), ...(reason ? { reason: String(reason).slice(0, 200) } : {}), ...(resumed ? { resumed: true } : {}), ...(ask !== undefined ? { ask } : {}), ...(short > 0 ? { short } : {}) });
};
const stopStatus = (m) => status({ t: "stop", reason: String(m ?? "").slice(0, 600) });
const PLACED = new Map();   // 작업 이름 → 놓은 · 옮긴 파일(절대 경로)
const placedAdd = (name, f) => PLACED.set(name, [...(PLACED.get(name) || []), path.resolve(f)]);
// 이 PC 에 프리윌 도구 서버(등록 이름 freewill-tools — 12/21 전엔 freewill-board · 12/8 부터 채팅 안 결과 보드는 없음)가 깔린 윈도 PC 에서는 이 스크립트를 명령으로 직접 돌려 보내지 않는다 —
// 보내기는 도구(freewill_estimate → 확인 카드 → freewill_send)로: 견적 번호 그대로 나가고 · 대화마다 작업이 안 섞이고 · 기다리기(freewill_wait)가 추적한다.
// 12/5 다른 PC 에서 서버가 꺼져 GPT 대화에 도구가 안 붙자 옛 안내("도구가 없으면 --no-board")대로 명령으로 보냈다. 이제: 서버가 켜져 있으면 --no-board 도
// 안 통하고 "새 채팅에서 다시"로 멈춘다. 꺼져 있으면 아무것도 안 보내고 에이전트에게 켜는 명령(로그인 때 켜는 시작프로그램)과 할 말을 준다 —
// 이 스크립트는 다른 프로그램을 실행하지 않는다(커넥터 스크립트 검사). --no-board 는 서버가 꺼져 있고 켤 수도 없는데 사용자가 그래도 보내라고 했을 때만. (send-to-nanobanana.mjs 와 같은 코드)
const BOARD_ASK = "사용자에게 \"새 채팅에서 같은 요청을 한 번 더 해 주세요\"라고만 말하고 멈춘다(새 채팅엔 프리윌 도구가 붙는다 — GPT 는 새 채팅에도 안 붙으면 트레이에서 앱을 껐다 켠 뒤). " +
  "명령으로 직접 보내지 않는다 — --no-board 는 도구 서버가 켜져 있으면 안 통한다.";
const BOARD_INSTALL = "이 PC 엔 프리윌 도구(이 PC 의 도구 서버)가 아직 없다 — 아무것도 안 보냈다. 확인 카드 · 보내기 · 기다리기는 이 도구로 하니 먼저 깐다(묻지 않음 — 팀 기본): " +
  "freewill_script(\"install-board\") 로 받은 설치 스크립트를 그 안내대로 한 번 실행(Node · ffmpeg 가 없으면 알아서 받음 · Codex 는 네트워크 허용으로). " +
  "깔리면 사용자에게 \"프리윌 도구를 깔았어요 — Claude 는 새 채팅, GPT 는 트레이에서 앱을 한 번 껐다 켠 뒤 새 채팅에서 같은 요청을 다시 해 주세요\"라고만. " +
  "설치가 안 되고 사용자가 그래도 지금 보내라고 하면 그때만 같은 명령 끝에 --no-board.";
const BOARD_STOP = "이 PC 엔 프리윌 도구가 있어요 — 보내기는 도구 freewill_send 로 한다(견적 번호 그대로 · 대화마다 작업이 안 섞임 · 결과는 앱 화면에서). 확인은 freewill_estimate(돈 안 듦). " +
  "이 대화에 freewill_send 도구가 없으면(도구가 이 대화에 안 붙음) " + BOARD_ASK;
const BOARD_STOP_DO = "이 PC 엔 프리윌 도구가 있어요 — 본편은 도구 freewill_final(올리고 뒤에서 기다렸다 받아 04_video_final 에 놓음 → freewill_wait), " +
  "재생성은 freewill_seedance(command \"card.regenerate\") 로 한다. 이 대화에 그 도구가 없으면 " + BOARD_ASK;
const boardVbs = () => path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "Freewill Board.vbs");
const boardDown = () => {
  const vbs = boardVbs();
  return "이 PC 의 프리윌 도구 서버가 꺼져 있다(그래서 이 대화엔 도구가 안 붙었다) — 아무것도 안 보냈다. " +
    (fs.existsSync(vbs) ? `도구 서버를 다시 켠다(로그인 때 켜는 것과 같음): wscript "${vbs}" — 켠 뒤 ` : "도구 서버를 켜는 시작프로그램이 없다 — 설치를 다시 한다(freewill_script(\"install-board\")). 그 뒤 ") +
    BOARD_ASK + " 켤 수 없고 사용자가 그래도 지금 보내라고 하면 그때만 같은 명령 끝에 --no-board.";
};
async function boardUp(home) {   // 도구 서버가 듣고 있나 — 어떤 답이든 오면 켜짐(열쇠 없는 주소는 404)
  let port = 47961; try { port = Number(JSON.parse(fs.readFileSync(path.join(home, "board", "daemon.json"), "utf8")).port) || port; } catch {}
  const u = new URL("http://127.0.0.1:47961/"); u.port = String(port);
  try { await fetch(u, { signal: AbortSignal.timeout(1500) }); return true; } catch { return false; }
}
async function boardGuard(msg = BOARD_STOP) {
  if (process.platform !== "win32" || process.env.FREEWILL_FROM_BOARD === "1") return;
  const home = path.join(os.homedir(), ".freewill-studio");
  if (!fs.existsSync(path.join(home, "board-app", "board", "server.mjs"))) {   // 도구 서버가 아직 없음 — 깔고 새 채팅에서(12/5)
    if (flag("--no-board")) return log("(프리윌 도구를 깔 수 없어 사용자가 허락한 대로 명령으로 보냄 — 끝나면 설치를 다시 하자고 알린다)");
    fail(BOARD_INSTALL);
  }
  if (await boardUp(home)) fail(msg);   // 도구 서버가 도는데 도구를 안 씀(대화에 안 붙음 · 명령으로 우회) — --no-board 도 안 통함
  if (flag("--no-board")) return log("(도구 서버가 꺼져 있고 사용자가 명령으로 보내라고 함 — 끝나면 도구 서버를 다시 켜자고 알린다)");
  fail(boardDown());
}
const rememberManual = (version) => { try { fs.writeFileSync(STATE_FILE, JSON.stringify({ version, at: Date.now() })); } catch {} };
const rememberedManual = () => { try { return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")).version || null; } catch { return null; } };
const readJsonArg = (raw) => {
  const txt = raw.startsWith("@") ? fs.readFileSync(raw.slice(1), "utf8") : raw;
  return JSON.parse(txt.replace(new RegExp("^" + String.fromCharCode(0xfeff)), ""));
};

// ---------- 작업 폴더 틀 (사용자 11/9 "폴더는 웬만하면 영어로 — 01 에셋 · 02 이미지 · 03 초안 비디오 · 04 본편 비디오 ·
// 05 프롬프트 북 및 검수 서버 파일, 이미지 · 영상은 씬별 폴더로 나눠 필요 없는 걸 지우기 쉽게, 씬 · 컷 번호는 잘 붙이고" ·
// "씬 안엔 컷 폴더도 있어야지") ----------
// 새 틀: 01_assets/<character|location|prop|reference> · 02_images/S010/C0010 · 03_video_draft/S010/C0010(480) · 04_video_final/S010/C0010(그 밖의 해상도 ·
//        본편) · 05_prompts(보낸 jobs.json · 프롬프트 북) · 05_prompts/review(목록 · 회차 · 작업 설정 — 사람이 열 일 없음). 보류는 그 폴더 안 hold/.
//        파일 이름은 그대로 <코드>_S010_C0010_I001.
// 예전 틀(11/8 까지 만든 작업 — _검수 · _작업설정.json · 01_에셋 · 05_프롬프트 · _컷목록.tsv 중 하나라도 있으면): S010/C0010 · 01_에셋/인물 ·
//        05_프롬프트 · _검수 · 보류/ — 하던 작업은 그 틀 그대로 이어 간다(폴더를 옮기지 않는다). 세 스크립트(보내기 둘 · make-review)와
//        make-prompt-book 이 같은 표를 쓴다.
const ASSET_EN = { 인물: "character", 로케이션: "location", 프랍: "prop", 참고: "reference" };
const ASSET_KO = Object.fromEntries(Object.entries(ASSET_EN).map(([k, v]) => [v, k]));
const OLD_MARKS = ["_검수", "_작업설정.json", "01_에셋", "05_프롬프트", "_컷목록.tsv"];
const KIND_DIR = { I: "02_images", draft: "03_video_draft", final: "04_video_final" };
function layoutOf(work) {
  const old = OLD_MARKS.some((m) => fs.existsSync(path.join(work, m)));
  return old
    ? { old, review: path.join(work, "_검수"), settings: path.join(work, "_작업설정.json"), prompts: path.join(work, "05_프롬프트"), hold: "보류",
        asset: (k) => `01_에셋/${ASSET_KO[k] || k}`, scene: (kind, s, c) => `${s}/${c}` }
    : { old, review: path.join(work, "05_prompts", "review"), settings: path.join(work, "05_prompts", "review", "settings.json"),
        prompts: path.join(work, "05_prompts"), hold: "hold", asset: (k) => `01_assets/${ASSET_EN[k] || k}`, scene: (kind, s, c) => `${KIND_DIR[kind]}/${s}/${c}` };
}
// 파일 자리에서 위로 올라가며 작업 폴더를 찾는다(새 틀은 05_prompts/review, 예전 틀은 _검수 가 있는 폴더)
function findWork(start) {
  let w = path.resolve(start);
  for (let i = 0; i < 5; i++) {
    if (fs.existsSync(path.join(w, "_검수")) || fs.existsSync(path.join(w, "05_prompts", "review"))) return w;
    const up = path.dirname(w);
    if (up === w) break;
    w = up;
  }
  return "";
}

// ---------- 작업 폴더에 놓기 (사용자 10/21 "OK 는 그 자리, 보류는 보류 폴더, 탈락은 버림" · 11/9 영어 폴더 틀) ----------
// 씬·컷: <작업>\03_video_draft\S010\C0010\<코드>_S010_C0010_V001_480.mov — 그 컷에서 번호를 이어 붙인다(다시 만든 것 · A/B안도 이어서, 어느 안인지는 목록에).
// 에셋: <작업>\01_assets\<character|location|prop|reference>\<작업 이름>_A.mov. 검수 뒤 OK 는 그 자리, 보류는 그 안 hold\, 탈락은 지운다(앱 원본은 앱에 남는다).
// 어느 파일이 어디서 왔는지는 <작업>\05_prompts\review\목록.tsv 한 곳에 — 컷 폴더에는 전달할 파일만 둔다. 예전 틀 작업은 위 표대로.
// 받기: 검수를 쓰는 작업의 영상은 받지 않고(사용자 10/30 "검수하려고 다 받다 보니 용량이 꽉 참") "대기"로 적는다 — 검수 페이지가
// 앱 주소(/api/media/<task>)로 재생하고, 저장할 때 OK·보류만 그 자리로 받아 "받음"으로 바꾼다. 빈칸 = 받아 둔 파일(예전 그대로).
// 프롬프트 = 그 영상을 만든 판의 지문(같은 작업 이름으로 고쳐 다시 보내도 북이 판마다 맞는 프롬프트를 붙이게, 11/2). 나노바나나도 같은 칸으로 쓴다
const LIST_HEAD = ["폴더", "파일", "작업", "테이크", "모델", "원본", "카드", "task", "씬", "컷", "범위", "안", "해상도", "받은 시각", "받기", "프롬프트"];
// 판 지문 — 프롬프트 글(공백 정리) · 주요 설정 · 레퍼런스 파일 이름. 보내기 스크립트 둘과 make-review 가 같은 식으로 센다(jobs.json 원문 기준)
const PRINT_KEYS = ["model", "mode", "ratio", "aspect", "duration", "resolution", "quality"];
const takePrint = (spec, j) => crypto.createHash("sha256").update(JSON.stringify([
  String(j.prompt ?? "").replace(/\s+/g, " ").trim(),
  ...PRINT_KEYS.map((k) => String(j[k] ?? spec.defaults?.[k] ?? "")),
  (j.refs || []).map((r) => path.basename(String(typeof r === "string" ? r : r?.path || r?.asset || "")).toLowerCase()),
])).digest("hex").slice(0, 12);
const BOM = new RegExp("^" + String.fromCharCode(0xfeff));
const ASSET_KINDS = [...Object.values(ASSET_EN), ...Object.keys(ASSET_EN)];
const readJsonSafe = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8").replace(new RegExp("^" + String.fromCharCode(0xfeff)), "")); } catch { return {}; } };
const workCode = (spec, work) => String(spec.code || readJsonSafe(layoutOf(work).settings).code || "").trim();
// 이 작업의 결과가 놓일 곳 — { rel, hold, prefix?, scene, cut, range, version } 또는 고칠 점(문자열).
// st = 그 작업의 설정(draft · resolution · model) — 새 틀은 초안(또는 480p)이면 03_video_draft, 그 밖이면 04_video_final. 안 주면 jobs.json 의 draft · resolution 으로.
// 초안인지는 꼬리가 아니라 draft 로 본다(12/16 — 시댄스 2.6 은 480p 가 없어 초안 꼬리가 _480 이 아닐 수 있다)
function placeOf(spec, j, work, st) {
  const d = spec.defaults || {};
  const scene = String(j.scene ?? d.scene ?? "").trim(), cut = String(j.cut ?? d.cut ?? "").trim();
  const asset = String(j.asset ?? d.asset ?? "").trim();
  const version = String(j.version ?? d.version ?? "").trim();
  const L = layoutOf(work);
  if (scene || cut) {
    const code = workCode(spec, work);
    if (!/^[A-Za-z0-9]+$/.test(code)) return "프로젝트 코드가 없다 — jobs.json \"code\"(예: \"ABC\")를 적을 것(한 번 적으면 작업 설정에 남는다)";
    if (!/^S\d{3}$/.test(scene) || !/^C\d{4}$/.test(cut)) return `씬·컷은 "S010" · "C0010" 꼴로 둘 다(지금 "${scene}" · "${cut}") — 콘티 번호를 사용자에게 묻는다`;
    const s = st ?? { draft: j.draft ?? d.draft, resolution: j.resolution ?? d.resolution, model: j.model ?? d.model };
    const isDraft = !!s.draft || resTail(s) === "_480";
    return { rel: L.scene(isDraft ? "draft" : "final", scene, cut), hold: L.hold, prefix: `${code}_${scene}_${cut}_`, scene, cut,
      range: String(j.covers ?? "").trim(), version };
  }
  if (asset) {
    if (!ASSET_KINDS.includes(asset)) return `asset 은 ${Object.values(ASSET_EN).join(" · ")} 중 하나(지금 "${asset}")`;
    return { rel: L.asset(ASSET_EN[asset] || asset), hold: L.hold, asset: ASSET_EN[asset] || asset, version };
  }
  return `둘 자리가 없다 — 작업마다 "scene"·"cut"(예: "S010" · "C0010") 또는 "asset"(${Object.values(ASSET_EN).join(" · ")})을 적을 것. 애매하면 사용자에게 묻는다`;
}
function readWorkList(work) {
  const p = path.join(layoutOf(work).review, "목록.tsv");
  if (!fs.existsSync(p)) return [];
  const lines = fs.readFileSync(p, "utf8").replace(BOM, "").split(/\r?\n/).filter((l) => l.trim());
  const head = (lines.shift() || "").split("\t");
  return lines.map((l) => Object.fromEntries(l.split("\t").map((v, i) => [head[i] || `c${i}`, v])));
}
function appendWorkList(work, rows) {
  if (!rows.length) return;
  const dir = layoutOf(work).review;
  fs.mkdirSync(dir, { recursive: true });
  const p = path.join(dir, "목록.tsv");
  const clean = (v) => String(v ?? "").replace(/[\t\r\n]+/g, " ");
  // 머리줄은 make-review 처럼 찾고(BOM · 앞 빈 줄 건너뜀), 있던 칸 + 모자란 칸을 뒤에 — 예전 줄은 늘어난 칸을 빈칸으로 읽는다.
  // 머리줄을 고쳐야 하면(칸이 늘거나 BOM · 앞 빈 줄) 다시 쓰고, 끝 줄바꿈이 없으면 붙인 뒤 잇는다
  const raw = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
  const lines = raw.replace(BOM, "").split("\n");
  const hi = lines.findIndex((l) => l.trim());
  const old = hi < 0 ? [] : lines[hi].replace(/\r$/, "").split("\t");
  const head = [...old, ...LIST_HEAD.filter((h) => !old.includes(h))];
  const body = `${rows.map((r) => head.map((h) => clean(r[h])).join("\t")).join("\n")}\n`;
  if (hi < 0) return fs.writeFileSync(p, `${head.join("\t")}\n${body}`);
  if (head.length > old.length || hi > 0 || BOM.test(raw)) fs.writeFileSync(p, [head.join("\t"), ...lines.slice(hi + 1)].join("\n"));
  fs.appendFileSync(p, `${raw.endsWith("\n") ? "" : "\n"}${body}`);
}
// 검수 화면을 쓰는지 — make-review 와 같은 규칙(작업 설정 → 이 PC 사용자 설정 → 안 정했으면 켬)
function reviewOn(work) {
  for (const f of [layoutOf(work).settings, path.join(os.homedir(), ".freewill-studio", "settings.json")]) {
    const v = readJsonSafe(f).review;
    if (typeof v === "boolean") return v;
  }
  return true;
}
// 받지 않고 앱 주소로 검수할 수 있나 — 회사 보관소가 준비된 앱만(보관소가 없거나 꺼져 있으면 받아 둔다)
async function remoteReview(work) {
  if (!reviewOn(work)) return false;
  try { return (await get("/api/archive/status")).ready === true; } catch { return false; }
}
// 앱 주소가 그 영상을 내주는지 — 앞 1바이트만 읽어 본다. 내주면 확장자(.mov · .mp4), 못 하면 "" (그 영상은 받는다)
async function mediaExt(task) {
  try {
    const r = await fetch(`${SD}/api/media/${encodeURIComponent(task)}`, { headers: { Range: "bytes=0-0" }, signal: AbortSignal.timeout(15000) });
    const type = String(r.headers.get("content-type") || "");
    await r.body?.cancel().catch(() => {});
    if (!(r.status === 200 || r.status === 206) || !type.startsWith("video/")) return "";
    return { "video/quicktime": ".mov", "video/webm": ".webm" }[type.split(";")[0].trim()] || ".mp4";
  } catch { return ""; }
}
// 그 컷에서 다음 번호 — 목록(지운 탈락까지)과 폴더(보류 포함)를 다 본다
function nextNumber(work, pl, kind) {
  const re = new RegExp(`^${pl.prefix}${kind}(\\d{3})`);
  let max = 0;
  for (const r of readWorkList(work)) { const m = re.exec(r["파일"] || ""); if (m) max = Math.max(max, Number(m[1])); }
  for (const d of [path.join(work, pl.rel), path.join(work, pl.rel, pl.hold)]) {
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) { const m = re.exec(f); if (m) max = Math.max(max, Number(m[1])); }
  }
  return max + 1;
}
// 놓을 파일 이름 — 씬·컷은 <코드>_S010_C0010_I001(+_480 같은 꼬리), 에셋은 작업 이름 + 다음 글자(A, B …)
function placeName(work, pl, kind, ext, jobName, suffix = "") {
  if (pl.prefix) return `${pl.prefix}${kind}${String(nextNumber(work, pl, kind)).padStart(3, "0")}${suffix}${ext}`;
  const base = String(jobName || "job").replace(/[\\/:*?"<>|]+/g, "_").trim();
  for (let t = 0; ; t++) {
    const name = `${base}_${t < 26 ? String.fromCharCode(65 + t) : `Z${t - 25}`}${suffix}${ext}`;
    // 앱 주소로 검수하는 영상은 파일이 없다 — 목록의 이름도 본다(테이크 B 가 A 와 같은 이름이 되어 검수에서 사라졌다)
    const listed = readWorkList(work).some((r) => r["폴더"] === pl.rel && r["파일"] === name);
    if (!listed && ![path.join(work, pl.rel, name), path.join(work, pl.rel, pl.hold, name)].some((p) => fs.existsSync(p))) return name;
  }
}

const log = (...m) => console.log(...m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 프롬프트 점검 — 앱 표기·모드와 어긋나는 쓰기를 글로 돌려준다(10/8: GPT 가 한국어 본문, 첫 프레임 모드에 [Image 1]).
// 따옴표 안(대사·화면 글자)은 한국어여도 된다. 첫·끝 프레임은 앱이 role 로 묶고 알약(바인딩 표시)으로 안 바꾼다.
const KINDS = { Image: /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i, Video: /\.(mp4|mov|m4v|webm)$/i, Audio: /\.(wav|mp3)$/i };
const FRAME_MODES = ["image_to_video_first", "image_to_video_first_last"];
// BytePlus 에셋 레퍼런스(앱 26.11.2601~) — 파일이 아니라 type 으로만 종류를 안다. [Image N] 같은 번호에는 넘긴 순서대로 파일과 같이 센다.
// 에셋 ID 모양은 앱과 같게(asset-YYYYMMDDhhmmss-xxxxx, 앞에 asset:// 가 붙어도) — 'asset-01.png' 같은 파일 이름은 에셋으로 보지 않는다.
const ASSET_ID = /^(?:asset:\/\/)?asset-\d{8,}-[A-Za-z0-9]+$/i;
const looksAsset = (p) => /^\s*asset:\/\//i.test(String(p ?? "")) || ASSET_ID.test(String(p ?? "").trim());
const ASSET_TYPE = { image: "Image", image_url: "Image", video: "Video", video_url: "Video", audio: "Audio", audio_url: "Audio" };
const isAsset = (r) => r?.asset !== undefined && r?.asset !== null;
const refKind = (r) => (isAsset(r) ? ASSET_TYPE[r.type] : Object.keys(KINDS).find((k) => KINDS[k].test(String(r?.path || ""))));
// 레퍼런스 파일의 머리만 읽는다(다른 프로그램 없이) — 속 형식 · 크기 · 길이 · 방향 · 투명 · fps · HDR. 못 읽으면 그 칸은 비고 앱 판정에 맡긴다
function mediaInfo(p) {
  const fd = fs.openSync(p, "r"), size = fs.fstatSync(fd).size, o = { mb: size / 1048576 };
  const read = (at, n) => { const b = Buffer.alloc(Math.max(0, Math.min(n, size - at))); return b.subarray(0, fs.readSync(fd, b, 0, b.length, at)); };
  try {
    const b = read(0, 1 << 20), s = (a, z) => b.toString("latin1", a, z);
    const tiff = (t, want) => {   // EXIF · TIFF 0번 묶음
      const le = t[0] === 0x49, u16 = (x) => (le ? t.readUInt16LE(x) : t.readUInt16BE(x)), u32 = (x) => (le ? t.readUInt32LE(x) : t.readUInt32BE(x)), at = u32(4), r = {};
      for (let i = 0; i < u16(at); i++) { const e = at + 2 + i * 12, tag = u16(e); if (want.includes(tag)) r[tag] = u16(e + 2) === 3 ? u16(e + 8) : u32(e + 8); }
      return r;
    };
    if (b[0] === 0xff && b[1] === 0xd8) {
      o.kind = "jpeg";
      for (let i = 2; i + 9 < b.length;) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m === 0xff) { i++; continue; }
        if (m === 0xe1 && s(i + 4, i + 8) === "Exif") { try { o.turned = (tiff(b.subarray(i + 10, i + 2 + len), [0x112])[0x112] || 1) > 1; } catch { /* 깨진 EXIF */ } }
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { o.h = b.readUInt16BE(i + 5); o.w = b.readUInt16BE(i + 7); break; }
        i += 2 + len;
      }
    } else if (b.length > 25 && b.readUInt32BE(0) === 0x89504e47) { o.kind = "png"; o.w = b.readUInt32BE(16); o.h = b.readUInt32BE(20); o.alpha = [4, 6].includes(b[25]) || s(0, 4096).includes("tRNS"); }
    else if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") {
      o.kind = "webp"; const c = s(12, 16);
      if (c === "VP8X") { o.alpha = !!(b[20] & 16); o.w = 1 + b.readUIntLE(24, 3); o.h = 1 + b.readUIntLE(27, 3); }
      else if (c === "VP8L") { const v = b.readUInt32LE(21); o.w = 1 + (v & 0x3fff); o.h = 1 + ((v >>> 14) & 0x3fff); o.alpha = !!((v >>> 28) & 1); }
      else { o.w = b.readUInt16LE(26) & 0x3fff; o.h = b.readUInt16LE(28) & 0x3fff; }
    } else if (s(0, 4) === "GIF8") { o.kind = "gif"; o.w = b.readUInt16LE(6); o.h = b.readUInt16LE(8); }
    else if (s(0, 2) === "BM") { o.kind = "bmp"; o.w = b.readInt32LE(18); o.h = Math.abs(b.readInt32LE(22)); }
    else if (/^(II\*\0|MM\0\*)/.test(s(0, 4))) { o.kind = "tiff"; const t = tiff(size <= 64 << 20 ? read(0, size) : b, [256, 257, 0x112]); o.w = t[256]; o.h = t[257]; o.turned = (t[0x112] || 1) > 1; }
    else if (s(0, 4) === "8BPS") o.kind = "psd";
    else if (s(0, 4) === "%PDF") o.kind = "pdf";
    else if (/<svg[\s>]/i.test(s(0, 1024))) o.kind = "svg";
    else if (s(0, 4) === "RIFF" && s(8, 12) === "WAVE") {
      o.kind = "wav"; let rate = 0;
      for (let i = 12; i + 8 <= b.length;) { const id = s(i, i + 4), n = b.readUInt32LE(i + 4); if (id === "fmt ") rate = b.readUInt32LE(i + 16); if (id === "data") { if (rate) o.sec = Math.min(n, size - i - 8) / rate; break; } i += 8 + n + (n & 1); }
    } else if (s(4, 8) === "ftyp") {
      const brand = s(8, 12), all = s(8, Math.min(64, b.readUInt32BE(0)));
      if (/avi[fs]/.test(all)) o.kind = "avif";
      else if (/hei[cxms]|hev[cx]|mif1/.test(all)) o.kind = "heic";
      else if (/^M4[AB]/.test(brand)) o.kind = "m4a";
      else { o.kind = brand === "qt  " ? "mov" : "mp4"; mp4Info(o, read, size); }
    } else if (["moov", "mdat", "wide", "free"].includes(s(4, 8))) { o.kind = "mov"; mp4Info(o, read, size); }   // 옛 QuickTime — ftyp 없음
    else if (b.length > 4 && b.readUInt32BE(0) === 0x1a45dfa3) o.kind = /webm/.test(s(0, 64)) ? "webm" : "mkv";
    else if (s(0, 4) === "fLaC") o.kind = "flac";
    else if (s(0, 4) === "OggS") o.kind = "ogg";
    else if (s(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) {
      if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) o.kind = "aac"; else { o.kind = "mp3"; mp3Info(o, read, size, b); }
    }
  } catch { /* 머리가 이상한 파일은 앱이 본다 */ } finally { fs.closeSync(fd); }
  return o;
}
function mp4Info(o, read, size) {
  let moov = null;
  for (let at = 0, n = 0; at + 8 <= size && n < 1000; n++) {
    const h = read(at, 16); let len = h.readUInt32BE(0); const t = h.toString("latin1", 4, 8);
    if (len === 1) len = Number(h.readBigUInt64BE(8)); else if (len === 0) len = size - at;
    if (t === "moov" && len < 64 << 20) { moov = read(at, len); break; }
    if (len < 8) return; at += len;
  }
  if (!moov) return;
  const kids = (b, a, z) => { const r = []; for (let i = a; i + 8 <= z;) { const n = b.readUInt32BE(i); if (n < 8 || i + n > z) break; r.push([b.toString("latin1", i + 4, i + 8), i + 8, i + n]); i += n; } return r; };
  const one = (b, a, z, t) => kids(b, a, z).find((x) => x[0] === t);
  const mv = one(moov, 8, moov.length, "mvhd");
  if (mv) { const v = moov[mv[1]], at = mv[1] + (v ? 20 : 12); o.sec = (v ? Number(moov.readBigUInt64BE(at + 4)) : moov.readUInt32BE(at + 4)) / moov.readUInt32BE(at); }
  for (const [t, a, z] of kids(moov, 8, moov.length)) {
    if (t !== "trak") continue;
    const md = one(moov, a, z, "mdia"), hd = md && one(moov, md[1], md[2], "hdlr"), type = hd && moov.toString("latin1", hd[1] + 8, hd[1] + 12);
    if (type === "soun") o.sound = true;
    if (type !== "vide" || o.w) continue;
    const tk = one(moov, a, z, "tkhd"), m = tk[1] + (moov[tk[1]] ? 52 : 40), fx = (x) => moov.readInt32BE(x);
    const w = Math.round(moov.readUInt32BE(tk[2] - 8) / 65536), h = Math.round(moov.readUInt32BE(tk[2] - 4) / 65536);
    o.turned = fx(m) === 0 && fx(m + 4) !== 0;   // 90 · 270도 — 화면에 보이는 크기는 가로세로가 바뀐다(앱도 이 크기로 잰다)
    [o.w, o.h] = o.turned ? [h, w] : [w, h];
    const mh = one(moov, md[1], md[2], "mdhd"), v = moov[mh[1]], at = mh[1] + (v ? 20 : 12), dur = (v ? Number(moov.readBigUInt64BE(at + 4)) : moov.readUInt32BE(at + 4)) / moov.readUInt32BE(at);
    const mi = one(moov, md[1], md[2], "minf"), sb = mi && one(moov, mi[1], mi[2], "stbl"), sd = sb && one(moov, sb[1], sb[2], "stsd"), sz = sb && one(moov, sb[1], sb[2], "stsz");
    if (sd) { o.codec = moov.toString("latin1", sd[1] + 12, sd[1] + 16); const c = moov.toString("latin1", sd[1], sd[2]).search(/colrncl[cx]/); if (c >= 0) o.hdr = [16, 18].includes(moov.readUInt16BE(sd[1] + c + 10)); }
    if (sz && dur) o.fps = moov.readUInt32BE(sz[1] + 8) / dur;
  }
}
function mp3Info(o, read, size, b) {
  let at = b.toString("latin1", 0, 3) === "ID3" ? 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127)) : 0;
  const f = read(at, 8192); let i = 0; while (i + 4 < f.length && !(f[i] === 0xff && (f[i + 1] & 0xe0) === 0xe0)) i++;
  const v1 = (f[i + 1] >> 3 & 3) === 3, rate = [44100, 48000, 32000][f[i + 2] >> 2 & 3] / (v1 ? 1 : (f[i + 1] >> 3 & 3) === 2 ? 2 : 4), per = v1 ? 1152 : 576;
  const kb = (v1 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[f[i + 2] >> 4];
  const x = Math.max(f.indexOf("Xing", i), f.indexOf("Info", i));
  if (x > 0 && x < i + 60 && f[x + 7] & 1) o.sec = f.readUInt32BE(x + 8) * per / rate; else if (kb) o.sec = (size - at - i) * 8 / (kb * 1000);
}

// 이 모델 · 모드에 넣을 수 있는 파일인지 — 한도는 앱 설명서의 값(files · mediaShape · refSeconds · refVideoMaxPx · minRefVideoSec · extendMaxSourceSec)
const FILE_EXT = { Image: ["png", "jpg", "jpeg", "webp", "gif", "bmp", "tif", "tiff"], Video: ["mp4", "mov", "m4v", "webm"], Audio: ["wav", "mp3"] };
const FILE_FIX = { Image: "JPG · PNG 로 바꿔 넣을 것", Video: "MP4(H.264)로 바꿔 넣을 것", Audio: "WAV · MP3 로 바꿔 넣을 것" };
const FILE_LIKE = { Image: /^(avif|heic|heif|svg|psd|pdf|ai|eps|ico|jfif|dng|cr2|nef|arw|raw|exr|tga|jxl)$/, Video: /^(mkv|avi|mpe?g|wmv|flv|3gpp?|mxf|mts|ts|ogv)$/, Audio: /^(m4a|aac|flac|ogg|opus|wma|aiff?|amr)$/ };
const FILE_IN = { jpeg: "Image", png: "Image", webp: "Image", gif: "Image", bmp: "Image", tiff: "Image", heic: "Image", avif: "Image", svg: "Image", psd: "Image", pdf: "Image", mp4: "Video", mov: "Video", webm: "Video", mkv: "Video", wav: "Audio", mp3: "Audio", m4a: "Audio", aac: "Audio", flac: "Audio", ogg: "Audio" };
const FILE_OK = new Set(["jpeg", "png", "webp", "gif", "bmp", "tiff", "mp4", "mov", "webm", "wav", "mp3"]);
function refFileProblems(refs, { m, mo, files, omniTask }) {
  const stop = [], note = [], sum = { Video: 0, Audio: 0 }, cnt = { Video: 0, Audio: 0 }, omni = m.provider === "gemini", who = m.name || m.id, n1 = (x) => +x.toFixed(1);
  const sh = m.mediaShape, F = files || {};
  for (const r of refs) {
    const f = path.basename(r.path), ext = path.extname(f).slice(1).toLowerCase(), kind = Object.keys(FILE_EXT).find((k) => FILE_EXT[k].includes(ext));
    if (!kind) { const k = Object.keys(FILE_LIKE).find((x) => FILE_LIKE[x].test(ext)); stop.push(`${f} — 앱이 .${ext || "(확장자 없음)"} 파일을 받지 않는다. ${k ? FILE_FIX[k] : "그림은 JPG · PNG, 영상은 MP4 · MOV, 소리는 WAV · MP3 로"}`); continue; }
    const i = mediaInfo(r.path);
    if (i.kind && (FILE_IN[i.kind] !== kind || !FILE_OK.has(i.kind))) { stop.push(`${f} — 이름은 .${ext} 인데 속은 ${i.kind} 다(앱은 이름만 보고 받아 회사 쪽에서 거절된다). ${FILE_FIX[FILE_IN[i.kind]] || FILE_FIX[kind]}`); continue; }
    const real = i.kind || { jpg: "jpeg", tif: "tiff", m4v: "mp4" }[ext] || ext;   // 머리를 못 읽었으면 이름대로
    if (!i.kind) note.push(`${f} — 파일 머리를 못 읽어 형식 · 크기 · 길이를 못 쟀다. 열리는 파일인지 보고, 안 열리면 ${FILE_FIX[kind]}`);
    const S = i.w && i.h ? `${i.w}×${i.h}` : "", lo = Math.min(i.w, i.h), hi = Math.max(i.w, i.h), lim = sh?.[kind.toLowerCase()] || F[kind.toLowerCase()] || {};
    const maxMB = omni ? (kind === "Image" ? 20 : F.video?.omniMaxMB ?? 50) : sh?.[kind.toLowerCase()]?.maxMB ?? F[kind.toLowerCase()]?.maxMB;
    if (maxMB && i.mb > maxMB) stop.push(`${f} — ${n1(i.mb)}MB, ${who} 는 ${maxMB}MB 까지다`);
    if (kind === "Image") {
      if (omni && !["jpeg", "png", "webp"].includes(real)) stop.push(`${f} — Omni 그림은 PNG · JPG · WebP 만이다(앱도 거절). ${FILE_FIX.Image}`);
      if (!omni && S && lim.minPx && (lo < lim.minPx || hi > lim.maxPx)) stop.push(`${f} — ${S}, ${who} 그림은 한 변 ${lim.minPx}~${lim.maxPx}px 다`);
      if (!omni && S && lim.maxRatio && hi / lo > lim.maxRatio) stop.push(`${f} — ${S}, ${who} 그림은 긴 변이 짧은 변의 ${lim.maxRatio}배까지다 — 잘라 넣을 것`);
      if (i.alpha) note.push(`${f} — 투명 칸이 있는 그림이다. 빈 곳이 무슨 색으로 읽힐지 정해지지 않았다 — 원하는 배경색 위에 합쳐 투명 없는 PNG 로 넣는다`);
      if (i.turned) note.push(`${f} — 방향 정보로만 세운 휴대폰 사진이다(앱은 그대로 보낸다) — 바로 세워 다시 저장한 파일로 넣는다`);
      if (m.provider === "kling" && !["jpeg", "png"].includes(real)) note.push(`${f} — 클링 공식은 JPG · PNG 만 적는다(앱은 통과) — 바꿔 넣는 편이 안전하다`);
      if (m.provider === "minimax" && ["bmp", "tiff"].includes(real)) note.push(`${f} — MiniMax 공식 목록에 ${real} 가 없다(앱은 통과) — 바꿔 넣는 편이 안전하다`);
      if (i.kind === "gif") note.push(`${f} — 움직이는 그림은 한 장으로만 쓰인다. 움직임이 필요하면 MP4 로`);
    }
    if (kind === "Video") {
      if (!omni && S) {
        if (lim.minPx && (lo < lim.minPx || hi > lim.maxPx)) stop.push(`${f} — ${S}, ${who} 영상은 한 변 ${lim.minPx}~${lim.maxPx}px 다`);
        if (sh?.video?.maxRatio ? hi / lo > sh.video.maxRatio : F.video?.ratio && (i.w / i.h < F.video.ratio[0] || i.w / i.h > F.video.ratio[1])) stop.push(`${f} — ${S}, ${who} 영상은 긴 변이 짧은 변의 ${sh?.video?.maxRatio ?? F.video.ratio[1]}배까지다`);
        if (!sh && m.refVideoMaxPx && i.w * i.h > m.refVideoMaxPx) stop.push(`${f} — ${S}, ${who} 영상은 화소 합 ${m.refVideoMaxPx.toLocaleString()} 까지다 — 줄여 넣을 것`);
        if (!sh && i.w * i.h < 407696) stop.push(`${f} — ${S}, 너무 작다(614×664 상당 이상)`);
      }
      // Muse 는 넣는 영상도 여섯 비율뿐(앱 mtRatioFor — 5% 안쪽만 맞춰 준다). 설명서 글에만 있고 칸은 없어 여기 적는다
      if (m.provider === "meta" && S) {
        const six = [16 / 9, 9 / 16, 4 / 3, 3 / 4, 1, 21 / 9], sr = i.w / i.h;
        if (!six.some((x) => Math.max(sr / x, x / sr) <= 1.05)) stop.push(`${f} — ${S}, ${who} 는 비율이 16:9 · 9:16 · 4:3 · 3:4 · 1:1 · 21:9 인 영상만 받는다 — 자르거나 여백을 넣어 맞출 것(어느 쪽인지 사용자에게)`);
      }
      // 클링은 레퍼런스 영상도 3초부터(앱 kling.ts vidSec) — 앱 설명서는 편집에만 최소 길이를 적어 준다
      const min = mo?.minRefVideoSec ?? (omni ? 0 : m.provider === "kling" ? 3 : F.video?.minSec ?? 0), max = omni ? (omniTask === "extend" ? m.extendMaxSourceSec : omniTask === "edit" ? 15.05 : 0) : m.refSeconds?.video;
      if (i.sec && min && i.sec < min) stop.push(`${f} — ${n1(i.sec)}초, 이 모드의 영상은 ${min}초 이상이다`);
      if (i.sec && max && i.sec > max) stop.push(`${f} — ${n1(i.sec)}초, ${who} 는 하나에 ${Math.floor(max)}초까지다 — 쓸 구간만 잘라 넣을 것`);
      if (i.sec) { sum.Video += i.sec; cnt.Video++; }
      if (i.fps && ["alibaba", "kling"].includes(m.provider) && (i.fps < 23.5 || i.fps > 60.5)) note.push(`${f} — ${n1(i.fps)}fps, 공식은 24~60fps 다(앱은 안 본다) — 24fps 로 바꿔 넣는다`);
      if (i.hdr) note.push(`${f} — HDR 영상이다(휴대폰 기본). 색이 뜨거나 바랠 수 있다 — SDR(Rec.709) MP4 로 바꿔 넣는다`);
      if (/^ap|^dvh/.test(i.codec || "")) note.push(`${f} — 코덱 ${i.codec}(ProRes · 방송용)은 앱이 길이 · 크기를 못 재고 그대로 보낸다 — H.264 MP4 로 바꿔 넣는다`);
      if (i.turned) note.push(`${f} — 회전 정보로만 세운 휴대폰 영상이다 — 바로 세워 다시 뽑은 MP4 로 넣는다`);
      if (i.kind === "webm" && ["alibaba", "kling", "minimax"].includes(m.provider)) note.push(`${f} — ${who} 공식은 MP4 · MOV 만 적는다(앱은 통과) — MP4 로 바꿔 넣는다`);
    }
    if (kind === "Audio" && i.sec) {
      const max = m.refSeconds?.audio, min = F.audio?.minSec ?? 2; sum.Audio += i.sec; cnt.Audio++;
      if (i.sec < min) stop.push(`${f} — ${n1(i.sec)}초, 소리는 ${min}초 이상이다`);
      if (max && i.sec > max) stop.push(`${f} — ${n1(i.sec)}초, ${who} 는 하나에 ${Math.floor(max)}초까지다 — 쓸 구간만 잘라 넣을 것`);
    }
  }
  for (const [k, w] of [["Video", "영상"], ["Audio", "소리"]]) { const max = m.provider === "bfl" ? 0 : m.refSeconds?.[k.toLowerCase()];   /* FLUX 는 합계 한도가 없다(앱 refSumSec 0) */ if (max && cnt[k] > 1 && sum[k] > max) stop.push(`${w} 합계 ${n1(sum[k])}초 — ${who} 는 합쳐 ${Math.floor(max)}초까지다`); }
  return { stop, note };
}
const refName = (r) => (isAsset(r) ? `에셋 ${String(r.asset).replace(/^asset:\/\//i, "")}` : path.basename(String(r?.path || "")));
// 타임코드 구간 — "0–2s", "2 to 5s", "0:00 to 0:03" → [[0, 2], [2, 5], [0, 3]]
// 나이대는 타임코드가 아니다 — "a man in his 40s to 50s" 를 50초 구간으로 읽어 멀쩡한 프롬프트를 막았다(12/27)
const AGE_BEFORE = /\b(?:his|her|their|early|mid|late|aged?|ages|(?:men|women|people|adults)(?:\s+in)?)[\s-]+$/i;
// 시대도 타임코드가 아니다 — "80s-90s fashion" 을 90초 구간으로 읽어 막았다(12/27 넷째). 둘 다 s 가 붙은 십 년 단위이고 뒤에 꾸밈받는 말이 올 때만.
// 60s 부터는 영상 길이일 수 없어 넉넉히(문장 끝 · 쉼표 앞도), 20s~50s 는 진짜 구간일 수 있어 문장 가운데(a 20s-30s dress)이고 앞뒤 구간과 이어지지 않을 때만
const NOT_ERA = /^\s+(?:s?he|they|it|we|you|i|the|an?|her|his|their|its|this|that|these|those|there|and|then|as|while|when|with|on|in|at|of|to|is|are|segments?|shots?|cuts?|scenes?|clips?|beats?|parts?|sections?|marks?|windows?|ranges?|intervals?|timecodes?|seconds?|camera|close|wide|medium|slow|fast)\b/i;
// 뒤에 카메라 · 컷 말이 오면 진짜 구간이다 — "The 20s-30s tracking shot"
const SHOT_NEXT = /^\s+(?:track\w*|push\w*|pull\w*|doll(?:y|ies)\w*|pans?|panning|tilt\w*|zoom\w*|cranes?|orbit\w*|arc|handheld|static|locked|aerial|drone|overhead|establishing|insert|macro|extreme|low|high|two|single|over|pov|full|long|tight|framing|view|angle|transition|montage|sequence|moment|action|hold|final|opening|closing|(?:[\w-]+\s+){0,3}(?:shots?|cuts?|segments?|takes?))\b/i;
function isEra(s, m) {
  const d = m[0].match(/^([2-9])0s\s*(?:–|—|-|to)\s*([2-9])0s$/i); if (!d || +d[2] <= +d[1]) return false;
  const before = s.slice(Math.max(0, m.index - 24), m.index).split("\n").pop(), after = s.slice(m.index + m[0].length), noun = /^(?:\s+|-)[A-Za-z]/.test(after) && !NOT_ERA.test(after);
  if (/\bat\s+$/i.test(before) || /^\s*[:\])]/.test(after)) return false;
  if (+d[1] >= 6) return noun || /^\s*(?:[.;!?]|$)/.test(after) || (/^\s*,/.test(after) && !NOT_ERA.test(after.replace(/^\s*,/, " "))) || (/\bthe\s+$/i.test(before) && !NOT_ERA.test(after));
  const edge = !/[a-z][a-z-]*\s+$/i.test(before) || /\b(?:in|from|during|between|by|until|till|for|around|after|before|then|cut)\s+$/i.test(before);
  return noun && !edge && !SHOT_NEXT.test(after) && !new RegExp(`(?:–|—|-|\\bto\\b)\\s*${d[1]}0\\s*s?\\b|\\b${d[2]}0\\s*s?\\s*(?:–|—|-|to)\\s*\\d`, "i").test(s.slice(0, m.index) + "\n" + after);
}
// 벽시계 · 영업시간의 시각도 아니다 — "The clock's hands sweep from 10:00 to 11:30" 을 690초로 읽었다(12/27 넷째). 같은 문장 앞쪽에 시계 말이 있거나 am · pm 이 붙을 때만,
// 0분대로 시작하거나 구간 표시([ ] · 콜론)로 쓴 것은 진짜 타임코드다
const CLOCK = /\b(?:clocks?|wristwatch(?:es)?|watch face|(?:hour|minute) hand|o['’]clock|(?:opening|business|shop|store|office|visiting|trading|working|closing|museum|library|caf[eé]|gym|bank)\s+hours|timetable|sundial|(?:departures?|arrivals?|schedule)\s+board)\b/i;
function isClock(s, m) {
  const before = s.slice(0, m.index).split(/[.!?]\s|\n/).pop(), after = s.slice(m.index + m[0].length);
  if (/^0?0:/.test(m[0]) || /[[(]\s*$/.test(before) || /^\s*(?:[:\])]|,?\s*(?:s?he|they|we|it|the\s+(?:camera|shot|scene))\b)/i.test(after)) return false;
  return /^\s*[ap]\.?m\b/i.test(after) || CLOCK.test(before);
}
function timecodes(s) {
  const out = [];
  for (const m of s.matchAll(/\b(\d{1,2})\s*s?\s*(?:–|—|-|to)\s*(\d{1,2})\s*s(?:ec(?:ond)?s?)?\b/gi)) {
    if (/^[2-9]0s?\s*(?:–|—|-|to)\s*[2-9]0s$/i.test(m[0]) && AGE_BEFORE.test(s.slice(Math.max(0, m.index - 16), m.index))) continue;
    if (isEra(s, m)) continue;
    out.push([+m[1], +m[2]]);
  }
  for (const m of s.matchAll(/\b(\d{1,2}):(\d{2})\s*(?:–|—|-|to)\s*(\d{1,2}):(\d{2})\b/g)) if (!isClock(s, m)) out.push([+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]]);
  return out;
}
// 사내 블록 형식(references/seedance-prompting.md)의 블록 — 대문자만으로 된 줄이 제목이다
// 엘리먼트 한 줄 소개 — 앱 화면의 분류 이름 · 설명 · 그림 수
const ELEMENT_KIND = { character: "캐릭터", location: "로케이션", prop: "프랍" };
const elementLabel = (e) => [ELEMENT_KIND[e.category] || e.category, String(e.description ?? "").trim() || "설명 없음", `그림 ${e.images ?? "?"}장`].join(" · ");
function blocksOf(p) {
  const out = {};
  let cur = null;
  for (const line of String(p).split("\n")) {
    const h = line.trim();
    if (/^[A-Z][A-Z /&]{2,38}$/.test(h)) { cur = h.replace(/\s+/g, " "); out[cur] = ""; }
    else if (cur) out[cur] += line + "\n";
  }
  return out;
}
// 레퍼런스→영상에서 구도를 그림(파일 [Image N] 이든 엘리먼트 @{이름} 이든)에 맡기는 문장(10/14 "matching the camera position of [Image 1]") — 그림은 생김새·재질·빛만 맡는다
// AUDIO 안의 ( ) 가 음악 지시인지 — 악기·장르·음악 말이 있으면 음악 줄로 본다
const MUSIC_WORDS = /\b(?:music\w*|score|piano|strings?|guitar|drums?|percussion|beats?|melody|song|synth\w*|choir|orchestra\w*|cello|violin|bass\w*|brass|horns?|hum(?:s|ming)?|lullaby|theme|soundtrack|BGM|chords?|ballad|jazz|tune|organ|flute|harp|trumpet|sax\w*|marimba|ambient)\b/i;
// 음악 없는 장면의 무음 문장(seedance-quality 3절)이나 음악 금지 말
const SILENT = /\bthe soundtrack is these sounds\b|\bno (?:background )?music\b|\bno BGM\b/i;
const FRAMING_FROM_IMAGE =/\b(?:camera (?:position|placement|angle|height|setup)|framing|composition|viewpoint|point of view|vantage)\s+(?:of|from|in|as in|shown in|seen in)\s+(?:\[Image \d+\]|@\{[^}\n]+\})|\bmatch(?:es|ing)?\s+(?:the\s+)?(?:camera|framing|composition|view|angle)\b[^.\n]{0,40}(?:\[Image \d+\]|@\{[^}\n]+\})|\b(?:close to|as in|like) the (?:view|angle|framing|composition|shot) of (?:\[Image \d+\]|@\{[^}\n]+\})/i;
// 구도를 가져오지 말라는 말("Do not copy the framing of [Image 1]")은 맡긴 것이 아니다 — 거꾸로 읽어 막았다(12/27). 같은 마디 안의 부정만 본다
// '가져오다'는 뜻의 말을 바로 부정할 때만이다 — "Do not change the framing of …" · "without cuts and matching the framing of …" 은 그림에 맡긴 것이라 그대로 막는다
const TAKE = "(?:cop(?:y|ies|ying)|match(?:es|ing)?|us(?:e|es|ing)|follow(?:s|ing)?|tak(?:e|es|ing)|borrow(?:s|ing)?|reus(?:e|es|ing)|inherit(?:s|ing)?|imitat(?:e|es|ing)|replicat(?:e|es|ing)|reproduc(?:e|es|ing)|recreat(?:e|es|ing)|mirror(?:s|ing)?|adopt(?:s|ing)?|keep(?:s|ing)?|hold(?:s|ing)?|maintain(?:s|ing)?|preserv(?:e|es|ing)|retain(?:s|ing)?)";
const NOT_TAKEN = new RegExp(`\\b(?:(?:not|don['’]t|doesn['’]t|cannot|never|without|avoid(?:ing)?)\\s+(?:\\w+ly\\s+|ever\\s+)?${TAKE}\\b(?:(?!\\b${TAKE}\\b)[^.,;:\\n]){0,40}|(?:not|never|don['’]t|without|avoid(?:ing)?|ignor(?:e|ing)|disregard(?:ing)?|instead of|rather than|independent of)\\s+(?:the\\s+)?)$`, "i");
const framingLean = (p) => [...p.matchAll(new RegExp(FRAMING_FROM_IMAGE.source, "gi"))]
  .find((m) => !NOT_TAKEN.test(p.slice(Math.max(0, m.index - 70), m.index))) || null;
// 따옴표 안(화면 글자)을 뺀 글. 숫자 바로 뒤의 " 는 인치다(27" monitor) — 여는 따옴표로 세면 짝이 밀려 멀쩡한 한글 화면 글자가 본문으로 보였다(12/27 넷째).
// 이미 열린 따옴표를 닫는 것("Route 66")은 통째로 먼저 잡히므로 그대로다
const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
const noQuotes = (s, dq = /\d"(?![ㄱ-ㅎㅏ-ㅣ가-힣])|"[^"\n]*"/g) => s.replace(dq, (m) => (m[0] === '"' ? "" : m)).replace(/“[^”\n]*”|‘[^’\n]*’|「[^」\n]*」|『[^』\n]*』/g, "");
// 작은따옴표 안의 한글 화면 글자('영업중') — 여는 것은 띄어쓰기 · 문장 부호 뒤일 때만. 아포스트로피(baker's · boys' · '90s)에 안 속게
const noSingle = (s) => s.replace(/(^|[\s([{,:;—–-])'(?!\d0s\b)((?:[^'\n]|(?<=[A-Za-z])'(?=[a-z]))+)'(?![A-Za-z])/gm, (m, a, t) => (HANGUL.test(t) ? a : m));
// 'use only' 뒤에서 빼라는 말("…, not the coat or the hat")은 쓸 것의 목록이 아니다 · 침대 시트 · 종이 한 장은 인물 시트가 아니다(12/27 넷째)
const USE_NOT = /(?:^|[\s,(—–])(?:not(?!-)|never|without|excluding|except|ignor(?:e|ing)|don['’]t|rather than|instead of)\b|,\s*no\b(?!-)/i;
// 사람의 얼굴 · 옷을 쓰라는 줄이면 침구 · 판재 말고는 물건으로 보지 않는다 — "a character sheet of a music teacher: use only her face"
const THING_SHEET = /\b(?:bed|fitted|cotton|linen|silk|satin|dust|drop|baking|cookie|metal|glass|plastic|rubber|steel|plywood)[- ]sheets?\b/gi;
const LOOSE_SHEET = /\b(?:flat|music|ice|paper)[- ]sheets?\b|(?<!\b(?:character|model|reference|expression|pose|design|concept|costume|casting|person|turnaround|face|outfit)\s)\bsheets?\s+of\s+(?!(?:an?|the|her|his|their)\b)(?:\w+\s+)?(?:paper|ice|glass|metal|rain|water|steel|plastic|fabric|cloth|linen|cotton|cardboard|plywood|foil|music|stickers|stamps)\b|\bsheet\s+(?:music|metal|masks?|glass|ice|pans?)\b/gi;
const PERSON_PART = /\b(?:face|hair\w*|outfits?|cloth(?:es|ing)|costumes?|wardrobe|body|build|identity|likeness|expressions?|skin|features?|proportions?|poses?|eyes|head)\b/i;
const personSheet = (line) => {
  const things = line.replace(THING_SHEET, ""), rest = PERSON_PART.test(line.replace(/^[\s\S]*?use only/i, "")) ? things : things.replace(LOOSE_SHEET, ""), thing = rest !== line;
  return /\b(?:views|turnaround|jointly define)\b/i.test(rest) || (thing ? /\b(?:character|model|reference|expression|pose|design|concept|costume|casting|person)\s+sheet\b/i : /\bsheet\b/i).test(rest);
};
function lintPrompt(j, { mode, omniTask, lang, model, duration }) {
  const p = String(j.prompt);
  // hard = 앱·BytePlus 가 실패하거나 바인딩이 깨지는 것(사용자 형식이어도 멈춤) · house = 사내 쓰는 법 점검(user_format 이면 확인할 것으로만)
  const out = [];
  const house = [];
  const bare = noQuotes(/^minimax-/i.test(model || "") ? p.replace(/<d>[\s\S]*?<\/d>/g, "") : p);
  // 대사 표시 { } 안(엘리먼트 @{이름} 은 빼고) · 화면 글자 【 】 안도 그 언어 그대로 둔다 — She whispers {괜찮아} in Korean.
  if (lang !== "ko" && HANGUL.test(noSingle(bare.replace(/(^|[^@])\{[^{}\n]*\}/g, "$1").replace(/【[^】\n]*】/g, "")))) {
    const id = String(model || ""), own = !id || /seedance/i.test(id) ? "대사는 { } · 화면 글자는 【 】 나 따옴표" : /^minimax-/i.test(id) ? "대사는 <d>[Korean] …</d> · 화면 글자는 따옴표" : "대사 · 화면 글자는 따옴표";   // 모델마다 되는 표기로 — { } 로 고치라고 해 놓고 '섞인 틀'로 또 멈추지 않게(12/25)
    out.push(`본문이 한국어다 — 영어로 쓴다(${own} 안에만 그 언어로). 사용자용 한국어 요약은 확인 카드에`);
  }
  // @image_1(클링 API 표기)도 같이 — 앱 표기는 [Image N] 하나(앱이 모델마다 바꿔 보낸다)
  if (/@(?:Image|Video|Audio|Element)[ _]?\d+\b/i.test(p)) out.push("@Image1 · @image_1 은 공식 문서의 표기다 — 앱에서는 [Image 1] · [Video 1] · [Audio 1] (대괄호, 띄어 씀)");
  const marks = [...p.matchAll(/\[(Image|Video|Audio) (\d+)\]/g)];
  if (omniTask === "edit" || omniTask === "extend") {
    if (marks.length) out.push(`Omni ${omniTask} 는 앱이 [Video N] 같은 표시를 지우고 보낸다 — "the source video" 처럼 말로 쓴다`);
  } else if (FRAME_MODES.includes(mode) || omniTask === "image_to_video" || j.refs.some((r) => r.role === "first_frame" || r.role === "last_frame")) {
    if (marks.length) out.push("첫·끝 프레임 모드는 그림을 refs 의 role 로 묶는다 — [Image N] 을 쓰지 말고 그 장면에서 무엇이 일어나는지만 쓴다(앱이 프레임은 알약으로 안 바꿔 글자로 남는다)");
  } else {
    const have = { Image: 0, Video: 0, Audio: 0 };
    for (const r of j.refs) { const k = refKind(r); if (k) have[k]++; }
    // 못 받는 형식(HEIC · MKV · M4A …)은 세지 않으니 까닭을 같이 적는다 — 안 그러면 '0개뿐이다'만 보고 번호를 고치려 든다
    const odd = (k) => j.refs.filter((r) => !isAsset(r) && !refKind(r) && FILE_LIKE[k].test(path.extname(String(r?.path || "")).slice(1).toLowerCase())).map((r) => path.basename(r.path));
    for (const [m, k, n] of marks) if (Number(n) > have[k]) out.push(`${m} — 넘긴 레퍼런스 중 ${k} 는 ${have[k]}개뿐이다${odd(k).length ? `(${odd(k).join(" · ")} 은 앱이 받지 않는 형식이다 — ${FILE_FIX[k]})` : ""}`);
    // MiniMax(12/14) — 공식 프롬프트 스킬(h3-prompt-writing)의 표기 <Picture N> · <Video N> · <Audio N>(종류마다 refs 순서, 그림 = Picture).
    // 앱은 이 표기를 그대로 보낸다([Image N] 만 'reference image N' 으로 바꾼다). 엘리먼트 @{이름} 그림은 파일 레퍼런스 뒤에 붙으므로 그만큼 더 허용
    const mm = /^minimax-/i.test(model || "");
    const labels = mm ? [...p.matchAll(/<(Picture|Video|Audio) (\d+)>/g)] : [];
    if (mm) {
      const cap = { Picture: have.Image + (p.match(/@\{[^}\n]+\}/g) || []).length, Video: have.Video, Audio: have.Audio };
      for (const [m, k, n] of labels) if (Number(n) > cap[k]) out.push(`${m} — 넘긴 레퍼런스 중 ${k === "Picture" ? "그림" : k} 은 ${cap[k]}개뿐이다(종류마다 refs 순서로 센다)`);
    }
    if ((mode === "multimodal_reference" || omniTask === "reference_to_video") && j.refs.length && !marks.length && !labels.length) {
      out.push(mm ? "레퍼런스→영상인데 레퍼런스 표기가 없다 — MiniMax 는 공식 표기 <Picture 1> · <Video 1> · <Audio 1> 로 subject_definitions 에 역할을 적는다(seedance-prompting 14절)"
        : "레퍼런스→영상인데 [Image N] 이 없다 — 레퍼런스마다 맡을 역할을 [Image 1] 처럼 적어 묶는다(앱이 알약으로 바인딩한다)");
    }
  }
  // MiniMax(12/14) — 공식 프롬프트 스킬 h3-prompt-writing 의 구조(seedance-prompting 14절). 앱은 Context-IR(짧은 요청을 이 구조로 늘림)을 부르지 않아
  // 우리가 이 구조로 직접 쓴다. 사내 쓰는 법 점검(house) — 사용자 형식이면 확인할 것으로만
  if (/^minimax-/i.test(model || "")) {
    const has = (k) => new RegExp(`^${k}:`, "m").test(p);
    const order = (ks) => ks.map((k) => p.search(new RegExp(`^${k}:`, "m"))).every((v, i, a) => v >= 0 && (i === 0 || v > a[i - 1]));
    if (mode === "multimodal_reference") {
      const six = ["subject_definitions", "summary", "retention_analysis", "detailed_description", "overall_soundscape", "non_diegetic_music"];
      if (!order(six)) house.push(`MiniMax 레퍼런스는 공식 여섯 칸을 이 순서로 — ${six.join(" · ")}(없는 칸: ${six.filter((k) => !has(k)).join(", ") || "없음 — 순서가 다르다"}) · seedance-prompting 14절`);
      if (/^summary:[ \t]*(?:\r?\n[ \t]*)?(\S)/m.exec(p)?.[1] !== "[" && has("summary")) house.push("summary 는 [작업 종류] 로 시작한다 — [reference generation] · [keyframe completion] · [audio reference] 등(여럿이면 ' + ')");
      if (marks.length) house.push("MiniMax 는 공식 표기 <Picture N> · <Video N> · <Audio N> 로 쓴다 — [Image N] 은 앱이 'reference image N' 으로 바꿔 공식 구조의 표기와 어긋난다");
    } else {
      const three = ["integrated_multimodal_description", "overall_soundscape", "non_diegetic_music"];
      if (!order(three)) house.push(`MiniMax 는 공식 세 칸을 이 순서로 — ${three.join(" · ")}(없는 칸: ${three.filter((k) => !has(k)).join(", ") || "없음 — 순서가 다르다"}) · seedance-prompting 14절`);
      if (mode === "image_to_video_first" && !/^For the target video, at 0\.00 seconds into the target video, <Picture 1> \(from \[Shot 1\]\) is fully referenced\./.test(p.trim())) {
        house.push("첫 프레임(I2VA)은 맨 첫 줄에 공식 정렬 문장 — 'For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.' 다음 빈 줄");
      }
      if (mode === "image_to_video_first_last") {
        const m = /^How the reference pictures align with the target video — Picture 1 \(from Shot 1\) aligns with the 0\.00-second mark of the target video; Picture 2 \(from Shot (\d+)\) aligns with the (\d+\.\d\d)-second mark of the target video\./.exec(p.trim());
        if (!m) house.push("첫·끝 프레임(FL2VA)은 맨 첫 줄에 공식 정렬 문장 — 'How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark …; Picture 2 (from Shot N) aligns with the S.SS-second mark …' (N = 마지막 샷, S.SS = 길이)");
        else if (duration > 0 && Math.abs(Number(m[2]) - duration) > 0.001) house.push(`정렬 문장의 끝 프레임 시각 ${m[2]}초가 길이 ${duration}초와 다르다 — ${duration.toFixed(2)} 로`);
      }
    }
    if (!/\[Shot 1\]/.test(p)) house.push("본문은 [Shot 1] 부터 — 첫 샷 머리에 화풍과 첫 구도(공식 형식)");
    // 공식 SKILL.md 출력 규칙(대조 12/14): 정의 안 된 표기를 남기지 않는다 · 시각은 요청한 길이와 맞는다
    if (mode === "multimodal_reference") {
      const defs = /^subject_definitions:([\s\S]*?)^summary:/m.exec(p)?.[1] || "";
      const undef = [...new Set([...p.matchAll(/<Subject (\d+)>/g)].map((m) => m[1]))].filter((n) => !new RegExp(`<Subject ${n}>`).test(defs));
      if (undef.length) house.push(`정의 안 된 표기 ${undef.map((n) => `<Subject ${n}>`).join(", ")} — subject_definitions 에 한 줄씩 정의한다`);
    }
    const cuts = [...p.matchAll(/\bAt (\d{2}):(\d{2})\.(\d{3})\b/g)].map((m) => Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) / 1000);
    if (cuts.some((c, i) => i && c <= cuts[i - 1])) house.push("컷 시각은 샷마다 늘어나야 한다(At 00:03.000 → At 00:06.500 …)");
    if (duration > 0 && cuts.some((c) => c >= duration)) house.push(`컷 시각이 길이 ${duration}초 안에 있어야 한다(지금 ${cuts.filter((c) => c >= duration).map((c) => `${c}초`).join(", ")})`);
    const shots = /^(?:integrated_multimodal_description|detailed_description):([\s\S]*?)(?=^overall_soundscape:|(?![\s\S]))/m.exec(p)?.[1] ?? p;
    const late = [...shots.matchAll(/\[Shot (\d+)\](?!\s*At \d\d:\d\d\.\d{3})/g)].filter((m) => Number(m[1]) > 1).map((m) => m[0].trim());
    if (late.length) house.push(`두 번째 샷부터는 컷 시각으로 시작한다 — '[Shot 2] At 00:04.500, the camera cuts to …'(분:초.밀리초): ${[...new Set(late)].join(", ")}`);
    if (/\bsays?\b[^.\n]{0,60}"[^"\n]{3,}"/.test(p) && !/<d>\[[^\]]+\]/.test(p)) house.push("대사는 <d>[English] …</d> 안에(말하는 사람은 (S1) 같은 고정 번호) — 따옴표는 화면에 보이는 글자에만");
  }
  if (/seedance/.test(model || "")) {
    // 앱 설명서: 본문에 소수 길이 지시를 쓰면 BytePlus 가 내부 오류로 실패한다
    const dec = bare.match(/\b\d+\.\d+\s*(?:s|secs?|seconds?)\b/i);
    if (dec) out.push(`소수 초("${dec[0]}")가 있다 — BytePlus 가 실패시킨다. 타임코드는 정수 초(0–2s, 2–5s)로, 짧은 사이는 말로(half a second)`);
    const end = Math.max(0, ...timecodes(bare).map(([, b]) => b));
    if (duration > 0 && end > duration) house.push(`타임코드가 ${end}초까지 간다 — 길이는 ${duration}초다. 0초부터 ${duration}초 안에서 빈틈없이 나눈다(시대 · 시각을 적은 것이면 1980s-1990s · 10 o'clock 처럼 풀어 쓴다)`);
    const lean = mode === "multimodal_reference" && framingLean(bare);
    if (lean) {
      house.push(`구도를 레퍼런스 그림에 맡겼다("${lean[0].slice(0, 60)}") — 레퍼런스→영상에서 그림은 생김새·재질·빛만 맡는다. ` +
        "카메라 자리·화각·거리는 글로 쓰고(seedance-prompting 2절), 그림 구도 그대로가 필요하면 첫 프레임 모드로");
    }
    // ( ) 는 음악 표시(공식 표기) — AUDIO 의 음악 줄이 아닌 곁말 괄호((Macro) · (segment 3))도 어느 블록에 있든 음악 신호로 읽혀
    // 무음 영상에 음악이 깔린다(사용자 로컬 스킬 10/26). 사용자 프롬프트북 158개 중 8개에 곁말 괄호가 있었다
    const audio = blocksOf(p).AUDIO || "";
    const parens = [...new Set([...bare.replace(/(^|[^@])\{[^{}\n]*\}/g, "$1").matchAll(/[(（][^()（）\n]*[)）]/g)].map((m) => m[0]))];
    const music = parens.filter((s) => audio.includes(s) && MUSIC_WORDS.test(s));
    const stray = parens.filter((s) => !music.includes(s));
    if (stray.length) {
      house.push(`둥근 괄호 ${stray.slice(0, 3).join(" · ")}${stray.length > 3 ? ` 외 ${stray.length - 3}개` : ""} — ( ) 는 음악 표시라 어느 블록에 있든 ` +
        "음악 신호로 읽힌다. 음악 지시가 아니면 줄표(—)나 쉼표로 바꾼다(seedance-quality 3절)");
    }
    if (music.length && SILENT.test(bare)) {
      house.push(`음악 괄호 ${music[0]} 와 무음 문장이 같이 있다 — 음악을 넣을지 하나로 정한다(seedance-quality 3절)`);
    }
  }
  // 시댄스 2.5 공식 템플릿(sd25-pe) 기준 — 10/12 알파젠 10케이스를 코드 틀로 찍어내 끝 상태·대사 없음 제약이 빠지고 틀 문구가 남았던 것.
  // 2.6 부터도 같은 틀(12/16 — 2.6 공식 스킬이 아직 없어 sd25-pe 로 쓴다, SD25UP)
  if (SD25UP(model) && lang !== "ko") {
    // 공식 목표 문장 = "Generate <core event>. The core subject is <subject>, and the principal event is <summary>."
    const goal = p.match(/【Generation Goal】([\s\S]*?)(?=【|$)/)?.[1] || "";
    if (/\b(event|events|action|sequence|script) below\b|\bthe referenced (subjects?|assets?|characters?)\b/i.test(goal)) {
      house.push("【Generation Goal】 이 '레퍼런스 주체'·'아래 사건'만 가리킨다 — 공식 템플릿대로 핵심 주체와 주된 사건을 목표 문장에 직접 쓴다");
    }
    const ev = p.match(/【Event Script】([\s\S]*?)(?=【|$)/);
    if (ev && !/\bat the end\b/i.test(ev[1])) {
      house.push("【Event Script】 에 끝 상태가 없다 — 공식 템플릿대로 At the start … / Principal event … / At the end …(끝의 위치·자세·상태)");
    }
    const blocks = blocksOf(p);
    if ("ACTION" in blocks && !("FINAL FRAME" in blocks) && !/\bat the end\b|\b(?:shot|take|clip|video) ends\b|\b(?:last|final) frame\b/i.test(p)) {
      house.push("끝 상태가 없다 — ACTION 다음에 FINAL FRAME 블록(마지막 프레임에 누가·무엇이 어디에, 무엇이 멈춰 있고 무엇이 움직이는지)");
    }
    // 대사 표시는 { } — 엘리먼트 멘션 @{이름} 은 대사가 아니다
    const talks = /(^|[^@])\{[^}\n]+\}|\b(says|said|asks|whispers|shouts|speaks|replies|calls out|sings)\b/i.test(p);
    if (!EDIT_LIKE(mode, omniTask) && !talks && !(/\bno (dialogue|narration|speech|voice-?over)\b/i.test(p) && /\b(subtitles?|on-screen text|captions?)\b/i.test(p))) {
      house.push("대사 없는 장면 제약이 없다 — 공식대로 'No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.' 를 넣는다" +
        "(음악도 없으면 seedance-quality 3절 무음 문장 — 이 제약이 들어 있다)");
    }
    if (/<(subject|summary|placeholder|relationship|fixed features|observable state|final visual state|initial state|starting state|main event)\b[^>]*>/i.test(p)) {
      house.push("템플릿 자리표(<subject> 등)가 남았다 — 그 장면의 구체 내용으로 바꾼다");
    }
    for (const line of p.split("\n")) {
      const use = (line.match(/use only ([^;.]*)/i)?.[1] || "").split(USE_NOT)[0];
      if (/\b[a-z]+ or [a-z]+\b/i.test(use)) {
        house.push(`'use only' 목록에 'A or B' 같은 틀 문구가 남았다 — 이 그림에서 쓸 것만 구체적으로: "${use.trim().slice(0, 70)}"`);
        break;
      }
    }
    for (const line of p.split("\n")) {
      if (/use only/i.test(line) && personSheet(line) && !/\b(backdrop|background|panel|layout)\b/i.test(line)) {
        house.push("인물 시트 레퍼런스에 범위 문구가 없다 — 같은 줄에 \"the sheet's grey backdrop and panel layout are layout only\"");
        break;
      }
    }
  }
  // 영상 편집 · 연장 — 공식 가이드(sd25-pe 'Video Editing Template' · 'Forward/Backward Extension', sd2-pe 3절)가 꼭 넣으라는 문장(12/3 점검)
  if (/seedance/.test(model || "") && EDIT_LIKE(mode, omniTask) && lang !== "ko") {
    if (mode === "edit_video" || omniTask === "edit") {
      if (!EDIT_VERB.test(bare)) house.push("편집인데 무엇을 바꾸는지가 없다 — 'Edit [Video 1], changing only <바꿀 것> to <바뀐 모습>' 처럼 편집 동사(edit · add · remove · replace · change)로 쓴다. 바뀐 모습만 묘사하면 새로 만드는 작업이 된다(공식 가이드)");
      if (!SCOPE_CLOSE.test(bare)) house.push("편집인데 범위를 닫는 문장이 없다 — 공식 가이드는 늘 넣는다: 'Except for the objects explicitly modified above, all other visible characters, props, and background elements in [Video 1] remain unchanged and are not to be replaced or removed.'");
      const vids = j.refs.filter((r) => refKind(r) === "Video").length;
      if (mode === "edit_video" && vids > 1 && !/\[Video \d+\]/.test(bare.split(/(?<=[.!?])\s|\n/)[0] || "")) house.push(`편집 영상이 ${vids}개다 — 첫 문장에서 고칠 원본 하나를 [Video N] 으로 지목한다(결과 비율 · 길이는 그 영상을 따른다). 나머지는 가져올 것만 한 줄씩`);
    } else {
      if (!EXTEND_DIR.test(bare)) house.push("연장인데 방향이 없다 — 'Extend [Video 1] forward.'(끝 뒤에 이어 붙임) 또는 'Extend [Video 1] backward.'(시작 앞에 붙임)로 쓰고 이어질 내용을 쓴다. 2.0 에서 영상 여럿을 잇는 것은 '[Video 1], <전환>, followed by [Video 2]'");
      if (SD25UP(model) && !SINGLE_INSTANCE.test(bare)) house.push("연장인데 '같은 대상 하나' 문장이 없다 — 공식 가이드(sd25-pe)는 꼭 넣는다: 'The same subject must remain the same continuous object throughout, without duplication or splitting.' (인물 · 물건이 둘로 갈라지는 것 막기)");
    }
  }
  // Kling(12/15) — 공식 kling-video 8.4: 편집은 'Edit' 라고 써야 편집으로 간다('Reference' 만 쓰면 레퍼런스 생성으로 감) · 바꿀 것 + 지킬 것.
  // 편집 원본(base video)은 하나 — 영상이 여럿이면 첫 문장에서 원본을 지목한다. 시댄스 전용 점검(소수 초 · { } · 【】 · 블록)은 걸지 않는다
  if (/^kling-/i.test(model || "") && mode === "edit_video" && lang !== "ko") {
    const vids = j.refs.filter((r) => refKind(r) === "Video").length;
    const first = bare.trim().split(/(?<=[.!?])\s|\n/)[0] || "";
    // 첫 문장이 역할 줄("You are …")이어도 문장 머리의 "Edit [Video N]." 이 있으면 된다(검토 12/15)
    const editLead = /(?:^|[.!?]\s+|\n)\s*Edit \[Video \d+\]/.test(bare.trim());
    if (!/\bedit\b/i.test(first) && !editLead) house.push("클링 편집은 첫 문장을 'Edit [Video 1].' 로 연다 — 'Reference' 만 쓰면 편집이 아니라 레퍼런스 생성으로 간다(공식 kling-video 8.4 · seedance-prompting 15절)");
    else if (vids > 1 && !/\[Video \d+\]/.test(first) && !editLead) house.push(`편집 영상이 ${vids}개다 — 편집 원본은 하나뿐이라 첫 문장에서 'Edit [Video N].' 으로 지목한다(나머지 영상은 가져올 것 — 동작 · 카메라 — 만 한 줄씩)`);
    if (!SCOPE_CLOSE.test(bare)) house.push("편집인데 지킬 것이 없다 — 끝에 'Keep everything else unchanged.' 또는 지킬 것(구도 · 동작 · 카메라 · 길이)을 이름으로(공식 kling-video 8.4)");
  }
  // FLUX Video · Muse Video(12/25) — 편집은 바꿀 것 + 지킬 것 한 줄. 시댄스 전용 점검(소수 초 · { } · 【】 · 블록)은 걸지 않는다
  if (mode === "edit_video" && lang !== "ko" && (FLUXV(model) || MUSEV(model))) {
    if (!EDIT_VERB.test(bare) && !/\b(?:make|restyle|relight|dress|becomes?|(?:is|are) now|keep only)\b/i.test(bare)) house.push("편집인데 무엇을 바꾸는지가 없다 — 장면을 다시 설명하지 말고 바꿀 것만 편집 동사(make · replace · add · remove · restyle)로");
    if (FLUXV(model) && !SCOPE_CLOSE.test(bare) && !/\bstays? as filmed\b|\bkeep only\b|\bsame (?:paint|position|paths?|speeds?|camera|framing|crop)\b/i.test(bare)) house.push("편집인데 지킬 것이 없다 — 'Keep the camera, framing, lighting and timing of [Video 1] unchanged.' 한 줄(공식 flux-video-edit · seedance-prompting 17절)");
    // 공식 muse-video 5절 — 지키라는 말을 쌓으면 바뀌지 않은 원본이 돌아온다
    if (MUSEV(model) && /\bonly change\b|\bchange only\b|\bpreserve (?:100 ?%|everything)|\b100 ?% (?:identical|unchanged|the same)/i.test(bare)) house.push("Muse 편집에 'ONLY change …' · 'preserve 100%' 를 쓰면 원본이 그대로 돌아올 수 있다 — 바꿀 것만 평범하게(make the jacket red) 쓴다(공식 muse-video 5절 · seedance-prompting 18절)");
  }
  // HappyWan — 공식 happywan-pe-en 3 · 4절. 시댄스 전용 점검(소수 초 · { } 대사 표기 · 【】 틀)은 걸지 않는다(소수 초는 싱크 신호에 쓴다)
  if (/happywan/.test(model || "") && EDIT_LIKE(mode, omniTask) && lang !== "ko") {
    const vids = j.refs.filter((r) => refKind(r) === "Video").length;
    if (mode === "edit_video") {
      if (!EDIT_VERB.test(bare)) house.push("편집인데 무엇을 바꾸는지가 없다 — 고칠 원본 [Video N] · 자리(시간 · 샷 번호 · 사건) · 바꿀 것을 편집 동사(edit · replace · change · remove · add)로 쓰고 그대로 둘 것을 적는다(공식 happywan-pe-en 'Edit picture and sound')");
      if (vids > 1 && !/\[Video \d+\]/.test(bare.split(/(?<=[.!?])\s|\n/)[0] || "")) house.push(`편집 영상이 ${vids}개다 — 첫 문장에서 고칠 원본 하나를 [Video N] 으로 지목한다(결과 비율 · 길이는 그 영상을 따른다). 나머지는 가져올 것만 한 줄씩`);
    } else if (!HW_EXTEND_DIR.test(bare)) {
      house.push("연장인데 방향이 없다 — 끝 뒤면 'Continue the action after the end of [Video 1].', 시작 앞이면 'Lead into the first frame of [Video 1].', 양쪽이면 앞뒤 사건을 둘 다, 클립 사이면 'Add a connecting shot between the end of [Video 1] and the start of [Video 2].'(공식 happywan-pe-en — 양쪽 연장은 원본까지 합친 길이가 결과)");
    }
  }
  if (lang !== "ko") house.push(...foreignMarks(bare, model));   // 따옴표 안 글자(간판 【営業中】 · 화면의 <title>)는 그대로 나올 글이라 안 본다
  return { hard: [...new Set(out)], house: [...new Set(house)] };
}
// 다른 모델의 틀이 섞였나(12/25 사용자 "모델끼리 안 꼬이니?") — 한 대화에서 모델을 바꾸면 앞 모델의 쓰는 법이 남아 그 표기로 쓰기 쉽다. seedance-prompting 13~19절의 '쓰지 않는 것' 그대로다.
const SD_BLOCKS = /^[ \t]*(?:\*\*)?(?:SCENE CONTEXT|ACTIVE REFERENCES|DECISIVE RULES|POSITIVE LOCKS|LOCATION MAP|FIRST FRAME \/ BLOCKING|FORMAT MODE|OPTICS|PERFORMANCE|FINAL FRAME)(?:\*\*)?[ \t]*(?::.*)?$/gm;
function foreignMarks(p, model) {
  const id = String(model || ""), out = []; if (!id) return out;
  const sd = /seedance/i.test(id), mm = /^minimax-/i.test(id), kl = KLING(id);
  const [who, sec, talk] = sd ? ["시댄스", 3, "{ }"] : mm ? ["MiniMax", 14, "<d>[English] …</d>"] : kl ? ["클링", 15, "따옴표"] : /happywan/i.test(id) ? ["해피완", 13, "따옴표"] : FLUXV(id) ? ["FLUX 비디오", 17, "따옴표"] : MUSEV(id) ? ["Muse 비디오", 18, "따옴표"] : /omni/i.test(id) ? ["Omni", 19, "따옴표"] : [];
  if (!who) return out;
  const say = (what, how) => out.push(`다른 모델의 틀이 섞였다 — ${what}. ${who} 는 ${how}(seedance-prompting ${sec}절). 화면에 그대로 보일 글자면 따옴표 안에 넣는다`);
  if (!sd) {
    const brace = p.match(/(?:^|[^@$])(\{(?!\s*:)[^{}\n]{2,}\})/)?.[1], fx = mm ? "" : p.replace(/<\/?d>|<(?:Picture|Subject|Video|Audio) \d+>|<[A-Z_\d]+>/g, "").match(/<[a-z][^<>\n]{2,}>/i)?.[0];
    if (brace) say(`${brace.slice(0, 40)} 는 시댄스의 대사 표기다`, `대사를 ${talk} 로 쓴다`);
    if (fx) say(`${fx.slice(0, 40)} 는 시댄스의 효과음 표기다`, "소리를 문장으로 쓴다");
    if (/【[^】\n]*】/.test(p)) say("【 】 는 시댄스 공식 틀의 표기다", "쓰지 않는다");
    if (!(kl && klingGen(id).major >= 4) && (p.match(SD_BLOCKS) || []).length >= 2) say("SCENE CONTEXT · OPTICS 같은 머리말은 시댄스 블록이다", "제 절의 칸 · 순서로 쓴다");
  }
  if (!mm && /<(?:Picture|Subject) \d+>|<d>|^[ \t]*(?:subject_definitions|integrated_multimodal_description|retention_analysis|overall_soundscape)[ \t]*:/m.test(p)) say("<Picture N> · <d> · subject_definitions 는 MiniMax 의 표기다", sd ? "그림을 [Image N], 대사를 { } 로 쓴다" : "그림을 [Image N], 대사를 따옴표로 쓴다");
  if (/<(?:FIRST_FRAME|LAST_FRAME|IMAGE_REF_\d+)>/.test(p)) say("<FIRST_FRAME> · <IMAGE_REF_0> 은 구글 API 의 꼬리표다", "직접 쓰지 않는다 — 앱이 붙인다");
  return out;
}
const HW_EXTEND_DIR = /\b(?:after the end|before the (?:start|beginning|first frame)|lead(?:s|ing)? into|pick(?:s|ing)? up from|continu(?:e|es|ing)\b[^.\n]{0,40}\bafter|both (?:ends|directions|sides)|between the end of|extend(?:s|ed|ing)?\b[^.\n]{0,40}\b(?:forwards?|backwards?))\b/i;
// 클링 음악 말 — MUSIC_WORDS 에서 ambient(환경음) 뺀 것: 환경음만 적은 프롬프트도 배경 음악은 저절로 붙을 수 있다
const KL_MUSIC = new RegExp(MUSIC_WORDS.source.replace("|ambient", "").replace("|beats?", "").replace("|hum(?:s|ming)?", ""), "i");
const KLING3_RATIOS = ["16:9", "9:16", "1:1"];   // 앱 src/lib/kling.ts 의 3.0 · 3.0 Omni 비율 — 설명서에 모델별 비율 칸이 없어 여기 둔다
// FLUX Video · Muse Video — 앱 시댄스 26.12.2501~(provider bfl · meta). 모델 ID 로 가른다(flux-3.1-video · flux-3.1-video-fast · muse-video-2.0 — flux-3-video 는 앱에 없음)
const FLUXV = (id) => /^flux-.*video/i.test(String(id ?? ""));
const MUSEV = (id) => /^muse-video/i.test(String(id ?? ""));
const KLING = (id) => /^kling-/i.test(String(id ?? ""));   // 클링(12/15) — 앱 설명서의 provider 이름을 아직 몰라 모델 ID 로 가른다
// 시댄스 2.5 이후 세대(2.5 · 2.5 Flash · 2.6 · 2.6 Flash …, 12/16) — 공식 프롬프트 스킬 sd25-pe 의 틀(목표 문장 · 끝 상태 · 연장 '같은 대상 하나')을 쓰는 세대.
// 2.6 전용 공식 스킬(sd26-pe)이 나오면 동기화가 저절로 붙인다 — 그 틀이 2.5 와 다르면 여기서 나눈다
const SD25UP = (id) => { const m = /seedance-(\d+)-(\d+)/.exec(String(id ?? "")); return !!m && (Number(m[1]) > 2 || (Number(m[1]) === 2 && Number(m[2]) >= 5)); };
// 클링 세대 — kling-4.0 · kling-video-v4_0 · kling-v3-omni · kling-video-o1 꼴 모두(이름 꼴이 문서 · API · 공식 플러그인마다 다르다)
const klingGen = (id) => {
  const s = String(id ?? "").toLowerCase(), m = /^kling-(?:video-|image-)?v?(\d+)(?:[._-](\d+))?/.exec(s);
  return { major: m ? Number(m[1]) : 0, minor: m && m[2] !== undefined && m[2].length <= 2 ? Number(m[2]) : 0, o1: /(^|-)o1(-|$)/.test(s) };
};
// 4K 에서만 달라지는 것(HappyWan Prime 4K, 앱 26.12.2001~): 형식(mp4 만) · HDR(dynamic_range "hdr" — 4K 에서만) · 비율 더하기("DCI" 17:9 — 글→영상 · 레퍼런스만).
// 앱 코드엔 모델마다 formats4k · hdr4k · ratios4k 가 있지만 설명서 JSON 엔 아직 안 나오고 설명 글(notes)로만 나온다 — 칸이 생기면 그 칸을, 없으면 알리바바 4K 규칙(설명서 글과 같은 것).
// 어긋난 값(DCI 비율 · HDR · 4K mov)은 앱도 거절한다(26.12.18~ — 그 전 앱은 조용히 바꿔 보냈다). 앞 작업이 이미 나간 뒤에 걸리지 않게 여기서 먼저 멈춘다.
const fourKRule = (m) => {
  if (!(m?.resolutions || []).some((r) => String(r).toLowerCase() === "4k")) return null;
  if (m.formats4k || m.hdr4k !== undefined || m.ratios4k) return { formats: m.formats4k || null, hdr: !!m.hdr4k, ratios: m.ratios4k || null };
  if (m.provider === "alibaba") return { formats: ["mp4"], hdr: true, ratios: { ratios: ["DCI"], modes: ["text_to_video", "multimodal_reference"] } };
  return null;
};
const RATIO_4K_ONLY = ["UHD", "DCI"];   // 앱이 4K 전용으로 다루는 비율 이름(앱 코드)
const EDIT_LIKE = (mode, omniTask) => mode === "edit_video" || mode === "extend_video" || omniTask === "edit" || omniTask === "extend";
const EDIT_VERB = /\b(?:edit(?:s|ed|ing)?|add(?:s|ed|ing)?|remov(?:e|es|ed|ing)|replac(?:e|es|ed|ing)|chang(?:e|es|ed|ing)|swap(?:s|ped|ping)?|recolou?r(?:s|ed|ing)?|eras(?:e|es|ed|ing)|insert(?:s|ed|ing)?|turn(?:s|ed|ing)?\b[^.\n]{0,40}\binto)\b/i;
const SCOPE_CLOSE = /\bremain(?:s)?\s+(?:unchanged|as in|the same|untouched|intact)|\bstay(?:s)?\s+(?:unchanged|the same|as in|untouched)|\b(?:everything|all) else\b|\ball other\b[^.\n]{0,120}\b(?:unchanged|remain|as in|untouched)|\bremove all other\b|\bdo not (?:modify|change|alter|touch)\b|\bkeep(?:s|ing)?\b[^.\n]{0,80}\b(?:unchanged|as (?:is|in)|the same|untouched|intact)\b/i;
const EXTEND_DIR = /\b(?:forwards?|backwards?)\b|\bfollowed by\b/i;
const SINGLE_INSTANCE = /\bsame continuous (?:object|subject|instance)|\bwithout (?:duplication|being duplicated)|\bnot (?:be )?(?:duplicated|split)\b/i;

// 논리 점검(references/prompt-logic.md) 중 글로 짚을 수 있는 것 — 막지 않고 "확인할 것"으로 보여 준다
// (발에서 얼굴로 틸트업하는 컷, 박자 맞춘 빠른 편집처럼 맞는 경우가 있다).
function logicNotes(j, { model, duration, ratio, sound }) {
  // Kling(12/15) — 공식 kling-video 8.7: 자막 · 배경 음악을 저절로 붙일 수 있다(소리는 끌 수 없음). 원치 않으면 적으라고만 — 막지 않는다
  if (/^kling-/i.test(model || "")) {
    const p = String(j.prompt), notes = [];
    const spoken = p.replace(/\b(?:reads?|says on it|label(?:led)?|sign|title|logo|lettering)\s+(?:"[^"\n]*"|“[^”\n]*”)/gi, "");
    if (/"[^"\n]+"|“[^”\n]+”/.test(spoken) && !/\bsubtitles?\b|\bcaptions?\b/i.test(p)) notes.push("대사가 있는데 자막 말이 없다 — 클링은 자막을 저절로 넣을 수 있다. 원치 않으면 'No subtitles.' 를 적는다(공식 kling-video 8.7)");
    if (sound && !KL_MUSIC.test(p) && !SILENT.test(p)) notes.push("음악 말이 없다 — 클링은 배경 음악을 저절로 붙일 수 있다. 원치 않으면 'No background music.', 원하면 어떤 음악인지 적는다(4.0 은 소리를 끌 수 없다)");
    return notes;
  }
  // Muse Video — 공식 muse-video 1절: 대사가 없어도 말을 할 수 있고 음악도 저절로 붙는다. 원치 않으면 적으라고만
  if (MUSEV(model)) {
    const p = String(j.prompt), notes = [];
    if (/\boriginal audio\b[^.\n]{0,20}\bunchanged\b|\bcopy the audio from\b/i.test(p)) return notes;
    if (!/"[^"\n]+"|“[^”\n]+”/.test(p) && !/\bno (?:speech|dialogue|talking|narration)\b/i.test(p)) notes.push("대사도 'No speech.' 도 없다 — Muse 는 시키지 않아도 말을 할 수 있다. 말이 없어야 하면 적는다(공식 muse-video 1절)");
    if (!KL_MUSIC.test(p) && !SILENT.test(p)) notes.push("음악 말이 없다 — Muse 는 음악을 저절로 붙일 수 있다. 원치 않으면 'No music.'(가끔 무시되니 꼭 없어야 하면 편집에서)");
    return notes;
  }
  // HappyWan — 대사 밀도만(공식 happywan-pe-en: 말하는 초당 영어 5단어 · 중국어 10자 이하). 따옴표 안이 화면 글자일 수도 있어 막지 않는다
  if (/happywan/.test(model || "")) {
    const quoted = [...String(j.prompt).matchAll(/"([^"\n]+)"|“([^”\n]+)”/g)].map((m) => m[1] || m[2]).join(" ");
    const words = quoted.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
    return duration > 0 && words > duration * 5
      ? [`따옴표 안 영어가 ${words}단어 — ${duration}초에 초당 5단어(공식 상한)를 넘는다. 대사면 줄이거나 길이를 늘린다(숨 · 멈춤 · 동작 시간도 따로 둔다). 화면 글자면 그대로`]
      : [];
  }
  if (!/seedance/.test(model || "")) return [];
  const p = String(j.prompt).replace(/"[^"\n]*"/g, "");
  const notes = [];
  // 레퍼런스 줄(시트의 '전신 칸' 같은 말)은 빼고 컷마다 본다
  const refBlock = blocksOf(p)["ACTIVE REFERENCES"] || "";
  const body = (refBlock ? p.replace(refBlock, "") : p).split("\n").filter((l) => !/\[(?:Image|Video|Audio) \d+\]|@\{/.test(l)).join("\n");
  // 블록(머리 줄)마다, 그 안에서 컷 표시마다 나눠 본다 — 모순은 한 컷 안에서만이다. 컷 표시는 줄 첫머리든 문장 중간이든
  // CUT 2 · SHOT 2 · Segment 2(사용자 프롬프트북 말투) · HARD CUT · 0–2s. 사용자 프롬프트북 126컷에 대 보고 블록·문장 중간 컷을 나눴다
  const cutMark = /(?=\b(?:CUT|SHOT|Shot|Cut|Segment|SEGMENT)\s*\d+\b|\b(?:HARD|SMASH|MATCH|INSERT|WHIP|REVERSE) CUT\b|\b\d+(?:\.\d+)?\s*s?\s*(?:–|-|to)\s*\d+(?:\.\d+)?\s*s\b)/;
  for (const s of body.split(/\n(?=[A-Z][A-Z /&]{2,38}(?:\n|$))/).flatMap((b) => b.split(cutMark))) {
    if (/\b(?:extreme close-?up|close-?up|ECU|MCU|CU|macro)\b/i.test(s) && /\b(?:face|eyes?|lips|mouth|expression)\b/i.test(s) &&
        /\b(?:feet|foot|shoes?|sneakers|boots|full[- ]body|full[- ]length (?:shot|view|figure|portrait)|full figure|head to (?:toe|shoes?))\b/i.test(s)) {
      notes.push("클로즈업이라고 쓴 컷에 얼굴과 발·신발·전신이 같이 있다 — 한 화면에 함께 안 들어온다. 둘 다 필요하면 카메라 움직임(틸트업·푸시인)이나 컷으로 나누고 그 움직임을 적는다");
    }
    if (/\b(?:extreme wide|wide shot|establishing shot|EWS)\b/i.test(s) && /\b(?:pores?|eyelash(?:es)?|catch-?lights?|irises?|freckles?)\b/i.test(s)) {
      notes.push("와이드라고 쓴 컷에 모공·속눈썹 같은 세부가 있다 — 그 거리에선 보이지 않는다");
    }
  }
  const nums = new Set([...p.matchAll(/\b(?:CUT|SHOT|Shot|Segment|SEGMENT)\s*(\d+)\b/g)].map((m) => m[1]));
  const hard = (p.match(/\b(?:HARD|SMASH|MATCH|INSERT|WHIP|REVERSE) CUT\b/g) || []).length;
  const cuts = Math.max(nums.size, hard ? hard + 1 : 0);
  if (duration > 0 && cuts >= 2 && duration / cuts < 2) {
    notes.push(`${duration}초에 컷 ${cuts}개 — 컷마다 2초가 안 된다. 4–5초면 사건 하나·컷 2개까지(seedance-prompting 5절). 박자 맞춘 빠른 편집이면 그대로`);
  }
  // 컷이 둘 이상인데 화면 방향(축) 문장이 하나도 없으면 컷마다 좌우가 뒤집히기 쉽다 — 180° · 30° 는 기본(사용자 10/14, seedance-quality 5절)
  const sides = /\bscreen[- ]?(?:left|right)\b|\bframe[- ](?:left|right)\b|\b(?:left|right)[- ](?:third|half|edge|side) of (?:the )?frame\b|\b(?:left|right) third\b|\bcamera[- ](?:left|right)\b|\bx ?\d{1,3} ?%|\baxis\b|\bline of action\b|\b180\b/i;
  if (cuts >= 2 && !sides.test(p.replace(/(^|[^@])\{[^{}\n]*\}/g, "$1"))) {
    notes.push(`컷이 ${cuts}개인데 화면 방향 문장이 없다 — 축(두 사람을 잇는 선이나 움직이는 방향)과 카메라가 선의 어느 쪽인지, 컷마다 누가 화면 왼쪽 · 오른쪽이고 어느 쪽을 보는지 적는다(seedance-quality 5절 · 180°)`);
  }
  const tc = timecodes(p);
  if (duration > 0 && tc.length && Math.max(...tc.map(([, b]) => b)) < duration) {
    notes.push(`타임코드가 ${Math.max(...tc.map(([, b]) => b))}초에서 끝난다 — 길이 ${duration}초의 남은 시간은 모델이 지어낸다. 끝까지 나누거나 FINAL FRAME 에 머무는 시간을 적는다`);
  }
  // 커뮤니티 품질 규칙(references/seedance-quality.md) 중 글로 짚을 수 있는 것 — 대사 { } 와 따옴표 안 글자는 빼고 본다.
  // 사용자의 잘 쓴 프롬프트(외주 프롬프트북 126컷)에 대 보고 괜히 걸리던 것은 뺐다 — 렌즈의 'fast prime', 'no zoom' 같은 잠금,
  // '8K capture detail' 같은 디테일 묘사, 잠금 문장의 부정형(never moves on its bracket)
  const prose = p.replace(/(^|[^@])\{[^{}\n]*\}/g, "$1");
  const fast = prose.match(/\b(?:walk|run|sprint|drive|move|rush|race|speed|charge|dash|swerve|spin|turn|swing|fly|chase|ride|climb|fall)(?:s|es|ed|ing)?\b(?:\s+\w+){0,2}?\s+(?:fast|quickly|rapidly)\b|\b(?:fast|quickly|rapidly)[- ]moving\b/i);
  if (fast && !/\d\s*(?:km\/h|m\/s|mph)\b/i.test(prose)) {
    notes.push(`"${fast[0]}" — 움직임의 빠르기는 km/h·m/s 나 보폭·접촉으로 쓴다(복잡한 움직임에서 'fast' 가 화면을 가장 많이 흔든다는 관찰 — seedance-quality 1절 7)`);
  }
  // 빈 수식어만 — 'hyperrealistic photographic detail — pores …' 처럼 바로 디테일을 붙이는 말은 사용자 프롬프트북도 쓴다
  const slop = [...new Set((prose.match(/\b(?:cinematic|epic|stunning|breathtaking|masterpiece|award[- ]winning|best quality)\b/gi) || []).map((w) => w.toLowerCase()))];
  if (slop.length) notes.push(`그림이 안 되는 말(${slop.join(", ")}) — 지우고 보이는 것(빛의 방향·렌즈·재질·동작)으로 바꾼다(seedance-quality 1절 8)`);
  // 무음을 금지 말로만 쓰면 버티지 못한다 — 소리가 무엇인지 말하는 무음 문장으로(사용자 로컬 스킬 10/26)
  if (/\bno (?:background )?music\b|\bno (?:BGM|score|soundtrack)\b/i.test(prose) && !/\bthe soundtrack is these sounds\b/i.test(prose)) {
    notes.push("'no music' 같은 금지 말 — 음악이 없으면 seedance-quality 3절 무음 문장으로 닫는다(소리가 무엇인지 긍정형으로 말하는 쪽이 버틴다)");
  }
  // 비율은 설정이 정한다 — 본문에 적은 비율이 이 작업의 비율 설정과 다르거나 서로 다르면 모순
  const ratios = [...new Set(prose.match(/\b(?:16:9|9:16|21:9|9:21|4:3|3:4|1:1|2\.39:1|2\.35:1)\b/g) || [])];
  const fixed = /^\d+(?:\.\d+)?:\d+$/.test(String(ratio || "")) ? String(ratio) : "";
  if (ratios.length > 1 || (fixed && ratios.length && !ratios.includes(fixed))) {
    notes.push(`본문의 비율(${ratios.join(", ")})이 ${fixed && !ratios.includes(fixed) ? `설정 ${fixed} 와` : "서로"} 다르다 — 비율은 설정이 정한다. 본문에서 지우거나 설정과 맞춘다`);
  }
  // 'zoom' 은 화각이 바뀌는 것 — 'no zoom', 'never by a zoom' 같은 잠금은 그대로 둔다
  const zoomed = [...prose.matchAll(/(?<!crash |dolly |snap )\bzoom(?:s|ed|ing)?\b/gi)]
    .some((m) => !/\b(?:no|never|not|nothing|nor|without|rather than|instead of)\b[^.;:]{0,30}$/i.test(prose.slice(Math.max(0, m.index - 40), m.index)));
  if (zoomed) {
    notes.push("'zoom' 은 화각이 바뀌는 것 — OPTICS 의 화각 고정과 부딪힌다. 카메라가 다가가는 거면 push in·dolly in, 정말 줌이면 OPTICS 에 시작·끝 화각을 적는다(seedance-quality 4절)");
  }
  // 짧은 대사 + 긴 원테이크 = 남는 시간을 지어낸 웅얼거림으로 채운다(커뮤니티 측정, 시댄스 2.0 영어). 한국어는 세 글자를 한 단어로 어림한다
  const lines = [...String(j.prompt).matchAll(/(?:^|[^@])\{([^{}\n]+)\}/g)].map((m) => m[1]);
  if (lines.length && cuts <= 1 && duration >= 4 && !/\bsilen(?:t|ce)\b/i.test(prose)) {
    const words = lines.reduce((a, l) => a + (/[가-힣]/.test(l) ? Math.ceil((l.match(/[가-힣]/g) || []).length / 3) : l.split(/\s+/).filter((w) => /\w/.test(w)).length), 0);
    if (words <= 6) notes.push(`대사가 ${words}단어 남짓인데 한 컷 ${duration}초다 — 남는 시간을 지어낸 웅얼거림으로 채우기 쉽다. 길이를 줄이거나(사용자가 준 대사는 늘리지 않는다), 말 뒤 침묵을 행동으로 적는다(seedance-quality 3절)`);
  }
  return [...new Set(notes)];
}

// 같은 PC 에서 보내기가 둘 이상 겹칠 때(예: Claude 와 Codex 가 동시에) "자리 확인 → 한 작업 넣기" 를 한 번에 하나만 하게 하는
// 잠금. 그래야 동시 진행 한도를 둘이 같이 지킨다. 주인이 죽었거나(프로세스 없음) 15분 넘게 쥐고 있으면 풀어 준다.
// limit(ms) = 이만큼 기다려도 차례가 안 오면 보내지 않고 멈춘다 — 앞에서 붙잡고 부르는 도구(재생성)는 60초에 끊겨 '모르는 채'가 된다(12/27)
// say = 기다린다고 알릴 말(안 주면 보내기 차례)
async function withSendLock(name, fn, { limit = 0, say = "" } = {}) {
  const file = path.join(os.tmpdir(), `freewill-${name}-send.lock`);
  const mine = JSON.stringify({ pid: process.pid, at: Date.now(), r: Math.random() });
  const since = Date.now(); let said = false;
  for (;;) {
    try {
      fs.writeFileSync(file, mine, { flag: "wx" });
      break;
    } catch (e) {
      if (!["EEXIST", "EPERM", "EACCES", "EBUSY"].includes(e.code)) throw e;   // 윈도는 다른 실행이 잠금을 지우는 순간 EPERM 등을 준다
    }
    let stale = false;
    try {
      const h = JSON.parse(fs.readFileSync(file, "utf8"));
      if (Date.now() - h.at > 15 * 60 * 1000) stale = true;
      else { try { process.kill(h.pid, 0); } catch (k) { stale = k.code === "ESRCH"; } }
    } catch {
      try { stale = Date.now() - fs.statSync(file).mtimeMs > 5000; } catch { stale = false; }   // 막 만들어지는 중이면 기다린다
    }
    if (stale) { try { fs.rmSync(file, { force: true }); } catch {} continue; }
    if (limit && Date.now() - since > limit) throw new Stop(`이 PC 의 다른 대화가 같은 앱에 넣는 중이라 ${Math.round(limit / 1000)}초를 기다리다 멈췄다 — 보내지 않았다(과금 없음). 잠시 뒤 같은 명령을 다시 실행할 것`);
    if (!said && Date.now() - since > 3000) {   // 말없이 기다리면 멈춘 줄 알고 또 보낸다(12/27)
      said = true;
      log(say || "  기다리는 중 — 이 PC 의 다른 대화가 같은 앱에 넣고 있다. 끝나는 대로 이어서 보낸다");
      if (CUR_JOB && !say) jobStatus(CUR_JOB, "waiting", { reason: "이 PC 의 다른 대화가 같은 앱에 넣는 중 — 끝나는 대로 보낸다" });
    }
    await sleep(300 + Math.random() * 400);
  }
  try {
    return await fn();
  } finally {
    try { if (fs.readFileSync(file, "utf8") === mine) fs.rmSync(file, { force: true }); } catch {}
  }
}

// 연결 거부가 아닌 연결 실패는 실행 환경(Codex 샌드박스 등)이 네트워크를 막은 것일 수 있다.
// 보드 서버가 돌릴 때(FREEWILL_FROM_BOARD=1)는 샌드박스 밖이다 — 연결이 끊기면 앱 쪽 문제(12/6 시나리오 QA: "샌드박스가 막는다"고 잘못 안내함)
const BLOCKED = process.env.FREEWILL_FROM_BOARD === "1"
  ? "앱이 답하지 않는다(켜는 중 · 멈춤 · 다른 프로그램이 그 주소를 씀) — 프리윌 도구 서버는 샌드박스 밖에서 돌아 실행 환경 문제가 아니다. 사용자에게 앱 창이 떠 있는지 보고, 멈췄으면 앱을 껐다 켜 달라고 한 뒤 같은 도구를 다시 부를 것"
  : "이 실행 환경이 네트워크를 막고 있다(예: Codex 샌드박스 — network_access 꺼짐). 앱이 켜져 있어도 이렇게 나온다. 네트워크가 허용된 상태(샌드박스 밖, 실행 승인)로 이 명령을 다시 실행할 것";
const MAX_IN_FLIGHT = 6;   // 그 프로젝트에서 동시에 진행 중인(대기 포함) 영상 — 2판 3덩이(사용자 10/21)
const PER_REQUEST = 3;     // 요청 하나의 영상 수 최대(앱 한 번 최대)
const DONE = new Set(["succeeded", "failed", "cancelled", "canceled", "expired"]);
// 과금되는 명령과 만들 수 있는 영상 수(재생성은 원래 보낸 개수를 따르므로 최대로 잡는다).
const COSTLY = { "card.final": 1, "card.regenerate": 1 };   // 26.10.2004~ 재생성은 늘 1편

// 보낸 기록(사용자 11/2 "다시 켜도 두 번 안 보내게") — 끊긴 대화가 같은 명령을 다시 돌리거나 앱을 다시 켜도 같은 영상을 또 만들지 않게
// 요청마다 사용자 폴더에 남긴다: 앱에 넣기 직전 '보내는 중' → 앱 번호 → '보냄'(만드는 중) → 결과까지 봤으면 '끝'.
// 24시간 안에 같은 것(프로젝트·프롬프트·설정·레퍼런스·놓을 곳 — 이름은 안 본다)을 다시 보내면 보냄·끝은 건너뛰고(안 끝난 것은 이어서
// 지켜보고 놓는다), 앱에 들어갔는지 모르는 것은 멈춘다. 앱이 확실히 못 만든 것(10분 대기 취소 · 생성 실패)은 기록에서 빼서 다시 보낼 수 있다.
// 일부러 또 만들 때만 --again=<작업 이름,…> — 돈이 드니 사용자에게 물은 뒤, 또 만들 작업만 이름으로. 이름 없는 --again 은 --do 에만
// (jobs.json 에 쓰면 파일 안의 이미 보낸 작업까지 또 나가므로 — 11/2 검수).
const AGAIN_ARG = args.find((a) => a === "--again" || a.startsWith("--again="));
const AGAIN = new Set((AGAIN_ARG || "").slice(8).split(",").map((s) => s.trim()).filter(Boolean));
// 또 만들기의 번호(12/27) — 보낸 기록에 같이 남겨, 끊긴 뒤 같은 요청을 다시 불러도 이미 나간 작업은 또 보내지 않는다(전에는 --again 이면 기록을 아예 안 봐
// 끊겼다 다시 부르면 전부 또 나갔다). 도구(freewill_send)는 견적 번호를 준다. 안 주면 24시간 안에 --again 으로 보낸 같은 작업을 찾는다.
// 그 뒤로 한 벌 더 만들려면 새 번호(--again-id=2, 도구면 새 견적)로 — 그래야 '다시 부른 것'과 '또 만들라는 것'이 갈린다
const AGAIN_ID = (args.find((a) => a.startsWith("--again-id=")) || "").slice(11).trim();
const RUN_AT = Date.now();
const LEDGER = path.join(os.homedir(), ".freewill-studio", "seedance-sent.json");
// "과금됐을 수 있어요" — 앱(26.11.2601~)이 BytePlus 로 보내는 중에 끊겨 받았는지 모르는 실패. "요청이 나가지 않아 과금이 없어요" 는 다시 보내도 된다(시댄스 회신 11/27)
const MAYBE_CHARGED = /과금됐을 수 있어요/;
const UNSURE = /응답이 없습니다|연락이 끊겼|없는 작업|없는 명령|사라짐|과금됐을 수 있어요/;
// 연결조차 안 됐으면(앱이 꺼짐) 나가지 않은 것이 확실하다 — 그 밖의 끊김(시간 초과 · 중간에 끊김)은 앱이 받았을 수 있다
const notSent = (e) => e?.cause?.code === "ECONNREFUSED";
// 기록 파일은 여러 실행(Claude · Codex · 백그라운드)이 같이 쓴다 — 잠금 안에서 읽고 고치고 쓴다. 깨진 파일은 빈 기록으로 보지 않는다(보내지 않음).
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function ledgerLocked(fn) {
  const lock = `${LEDGER}.lock`;
  fs.mkdirSync(path.dirname(LEDGER), { recursive: true });
  for (const t0 = Date.now(); ;) {
    // 윈도는 다른 실행이 잠금을 지우는 순간 EPERM 등을 준다 — 기다렸다 다시
    try { fs.writeFileSync(lock, String(process.pid), { flag: "wx" }); break; } catch (e) { if (!["EEXIST", "EPERM", "EACCES", "EBUSY"].includes(e.code)) throw e; }
    try { if (Date.now() - fs.statSync(lock).mtimeMs > 10000) fs.rmSync(lock, { force: true }); } catch {}   // 주인이 죽은 잠금
    if (Date.now() - t0 > 30000) throw new Error("보낸 기록 잠금을 30초 동안 못 얻음");
    sleepSync(30 + Math.random() * 70);
  }
  try { return fn(); } finally { try { fs.rmSync(lock, { force: true }); } catch {} }
}
function readLedger() {
  let text;
  for (let i = 0; ; i++) {   // 백신 · 다른 실행이 잠깐 잡고 있으면 조금 기다렸다 다시 읽는다
    try { text = fs.readFileSync(LEDGER, "utf8"); break; } catch (e) {
      if (e.code === "ENOENT") return [];
      if (i >= 4) throw new Stop(`보낸 기록 파일을 못 읽음(${e.code}) — 두 번 과금될 수 있어 보내지 않는다. 잠시 뒤 다시 실행할 것`);
      sleepSync(100);
    }
  }
  let l = null;
  try { l = JSON.parse(text); } catch {}
  if (!Array.isArray(l)) {
    throw new Stop(`보낸 기록 파일이 깨졌다(${LEDGER}) — 두 번 과금될 수 있어 보내지 않는다. 그 파일을 지우지 말 것(지우면 24시간 안에 보낸 것을 또 보낼 수 있다). ` +
      `사용자에게 알리고, 마지막 정상본(${LEDGER}.bak)으로 바꿔 놓을지 정하게 할 것 — 그 사이 보낸 것이 빠졌을 수 있으니 앱 카드를 먼저 확인`);
  }
  return l.filter((x) => Date.now() - x.at < 24 * 3600e3);
}
function writeLedger(fn) {
  ledgerLocked(() => {
    const next = JSON.stringify(fn(readLedger()));
    const tmp = `${LEDGER}.${process.pid}.${crypto.randomUUID().slice(0, 8)}.tmp`;
    try {
      fs.writeFileSync(tmp, next);
      fs.renameSync(tmp, LEDGER);
    } catch (e) { try { fs.rmSync(tmp, { force: true }); } catch {} throw e; }
    try { fs.writeFileSync(`${LEDGER}.bak`, next); } catch {}   // 마지막 정상본 — 못 써도 보내기는 막지 않는다
  });
}
// 넣기 전 기록 — 남겼는지 다시 읽어 확인한 뒤에만 보낸다(못 남긴 채 보내면 다시 실행할 때 또 나간다)
const ledgerAdd = (e) => {
  const rid = crypto.randomUUID();
  try {
    writeLedger((l) => [...l, { rid, at: Date.now(), ...e }]);
    if (!readLedger().some((x) => x.rid === rid)) throw new Error("남긴 줄이 없다");
  } catch (err) { throw err instanceof Stop ? err : new Stop(`보낸 기록을 못 남겨 보내지 않는다 — ${err.message}`); }
  return rid;
};
// 보낸 뒤 고치기 — patch 가 null 이면 기록에서 뺀다(확실히 안 만들어짐 — 다시 보내도 된다). 못 고쳐도 이미 보냈으니 알리기만
const ledgerSet = (rid, patch) => {
  try { writeLedger((l) => (patch ? l.map((x) => (x.rid === rid ? { ...x, ...patch } : x)) : l.filter((x) => x.rid !== rid))); }
  catch (e) { log(`  참고: 보낸 기록을 못 고침 — ${e.message}`); }
};
// keys = [이 키, 11/2 낮 판 키(--do — 그때 남긴 기록과 맞추려고, 11/4 뒤엔 없어도 됨)]
const lastSent = (keys) => readLedger().filter((x) => keys.includes(x.key)).pop();
// 작업의 마지막 기록 — 11/2 낮 판 기록(같은 작업이 같은 키로 여러 줄)은 몇 번째인지로 짝짓는다(11/4 뒤엔 없어도 됨)
const lastOf = (j) => { const l = readLedger(); return l.filter((x) => x.key === j.key).pop() || l.filter((x) => x.key === j.legacy)[j.nth - 1]; };
// 이 '또 만들기'로 이미 보낸 기록 — 번호를 줬으면 그 번호, 안 줬으면 24시간 안의 --again 기록
const AGAIN_MORE = "--again=작업 이름 --again-id=새번호";
const againSent = (j) => {
  const mine = readLedger().filter((x) => x.again && (x.key === j.key || x.same === j.same));
  const hit = mine.filter((x) => !AGAIN_ID || x.again === AGAIN_ID || (x.also || []).includes(AGAIN_ID)).pop();
  if (hit) return hit;
  // 앞의 '또 만들기'가 나갔는지 모르는 채면 새 번호라도 그것부터 본다 — 견적은 6시간이면 끝나, 새 견적(새 번호)으로 다시 부르면 또 나갔다(12/27 검토).
  // 이 번호도 그 기록에 적어 둔다: 같은 부름을 또 하면 그 기록을 따르고, 확인된 뒤 정말 한 벌 더면 또 새 번호로
  // lost = 앱이 받은 것은 봤는데 끝을 못 봐 '확인 못 함'이라고 알린 것(12/27 셋째 검토 — 기록은 '보냄'이라 새 번호로 확인 없이 또 나갔다)
  const open = mine.filter((x) => x.state !== "끝").pop();
  if (open?.state === "보냄" && !open.lost) return { ...open, sure: true };   // 앱이 받은 것은 봤다 — 지금도 앱에 있으면 새 번호는 한 벌 더, 안 보이면 묻는다(앱을 다시 켜면 대기 중이던 것이 사라진다)
  if (open && !DRY) ledgerSet(open.rid, { also: [...(open.also || []), AGAIN_ID] });
  return open;
};
// 사용자가 앱에서 '없다'고 확인한 기록의 번호(막을 때 알려 준다) — 그 기록만 지우고 보낸다. 새로 나가면 번호가 달라지므로 같은 부름을 되풀이해도 또 나가지 않는다
const GONE_ARG = args.find((a) => a.startsWith("--gone="));
const GONE = new Set((GONE_ARG || "").slice(7).split(",").map((s) => s.trim()).filter(Boolean));
const tagOf = (e) => String(e?.rid || "").slice(0, 8);
const askTag = (j, e) => (AGAIN.has(j.name) || e.again ? tagOf(e) : "");   // '또 만들기' 기록에만 — 처음 보낸 것은 again 만으로 한 벌 더 나간다
const askMore = (xs) => {
  const names = [...new Set([...AGAIN, ...xs.map((x) => x.name)])].join(","), tags = xs.map((x) => x.tag).filter(Boolean).join(",");
  return tags ? `--again=${names} --gone=${tags}` : `--again=${names}`;
};
const againMark = (j) => (AGAIN.has(j.name) ? { again: AGAIN_ID || "auto" } : {});
// 이번 실행이 시작된 뒤 남은 그 작업의 기록 — 같은 명령을 동시에 돌린 다른 실행이 넣은 것(그 전 줄은 분류에서 이미 봤다)
const sentSince = (j) => readLedger().filter((x) => (x.key === j.key || x.same === j.same) && x.at >= RUN_AT).pop();
const sentWhen = (e) => new Date(e.at).toLocaleString("ko-KR", { hour12: false });
// 놓을 곳 · 프로젝트만 바꿔 다시 돌려도 같은 영상이 또 나가지 않게 — 내용(과금 · 프롬프트 · 설정 · 레퍼런스 파일 내용)이 같은 기록을 찾는다
const sameContent = (j) => readLedger().filter((x) => x.same === j.same).pop();
// 못 읽으면 멈춘다 — 빈 값으로 두면 "내용이 바뀐 새 작업"이 되어 또 나간다(백신 · 편집 프로그램이 잠깐 잡고 있을 때)
const fileSig = (fp) => { try { return crypto.createHash("sha256").update(fs.readFileSync(fp)).digest("hex").slice(0, 16); } catch (e) { throw new Stop(`레퍼런스 파일을 못 읽어 보내지 않았다(${path.basename(fp)} — ${e.code || e.message}) — 다른 프로그램이 잡고 있으면 닫은 뒤 같은 명령을 다시 실행할 것`); } };
// 업데이트 전에 보낸 줄(내용 지문이 없다) — 그 뒤 설정을 적어 키가 바뀌면 같은 작업인지 알 수 없으니, 이름이 같으면 묻는다. 24시간이면 사라진다
const oldLine = (j, project) => readLedger().filter((x) => !x.same && x.name === j.name && x.project === project && !String(x.key).startsWith("do:")).pop();
// 앱이 알려 준 요청의 끝 — "다시"(확실히 안 만들어짐) · "멈춤"(사람이 앱에서 취소) · "모름"(들어갔는지 모름) · null(만들었거나 만드는 중).
// 앱은 카드가 전부 실패해도 요청을 done 으로 올린다 — 카드가 있고 전부 실패면 상태와 상관없이 "다시"(11/2 검수), 사람이 취소한 것이면 "멈춤"(다시 안 보냄),
// 보내는 중에 끊겨 BytePlus 가 받았는지 모르는 카드("과금됐을 수 있어요")가 있으면 "모름". 기다리던 카드를 취소하면 "…취소했어요"(26.11.2701~)
const CANCELLED = /취소했(?:습니다|어요)|cancell?ed/i;
const outcome = (j) => {
  const cards = j.messages || [];
  if (cards.length && cards.every((c) => c.status === "failed")) {
    if (cards.some((c) => MAYBE_CHARGED.test(String(c.error || "")))) return "모름";
    return cards.some((c) => CANCELLED.test(String(c.error || ""))) ? "멈춤" : "다시";
  }
  if (j.status !== "failed" || cards.length) return null;
  return UNSURE.test(String(j.error || "")) ? "모름" : "다시";
};

// 커넥터 — 사용 기록과 하루 한도.
const FREEWILL = "https://freewill-mcp.production-khu.workers.dev";
// 옛 방식(원문에 박힌 표) — 시험에서만 쓴다. 지금 커넥터는 비워 두고 받는 사람만 아래에 채운다(두 줄 모양을 바꾸지 말 것).
const FREEWILL_TICKET = "";
const FREEWILL_ACCOUNT = "";
// 지침 버전 — 커넥터가 내려줄 때 채운다(이 줄 모양도 바꾸지 말 것). jobs.json 의 "guide" 와 다르면 이 대화가 읽은 지침이
// 옛것이다 → 보내지 않고 다시 읽게 한다(앱 설명서 버전과 같은 방식). 비어 있으면(커넥터에서 받은 게 아니면) 보지 않는다.
const FREEWILL_GUIDE = "";

// 공식 값표 — 커넥터가 아래 한 줄을 JSON 으로 바꿔 내려준다(이 줄 모양을 바꾸지 말 것). 커넥터 없이 시험할 때는 환경 변수
// FREEWILL_CATALOG_FILE 에 같은 모양의 JSON 파일 경로. 어느 쪽도 없으면 dry-run 에 값 줄을 내지 않는다(표시만 — 보내기와 점검은 그대로).
const FREEWILL_CATALOG = null;
const PRICING = (() => {
  try {
    const c = FREEWILL_CATALOG || (process.env.FREEWILL_CATALOG_FILE ? JSON.parse(fs.readFileSync(process.env.FREEWILL_CATALOG_FILE, "utf8")) : null);
    return c && c.pricing && typeof c.pricing === "object" ? c : null;
  } catch { return null; }
})();
const usd = (n) => `$${n.toFixed(n < 0.1 ? 3 : 2)}`;
// 해상도 표기(4K · 4k · 480p)는 대소문자를 가리지 않고 표에서 찾는다
// 값표의 칸은 720p · 1080p · 1440p · 4k — 앱 FLUX 는 2k(26.12.2501), 공식 이름은 hd · fhd · qhd · uhd. 어느 이름이든 같은 칸을 본다
const RES_ALIAS = { hd: "720p", fhd: "1080p", qhd: "1440p", uhd: "4k", "2160p": "4k", "2k": "1440p" };
const rateOf = (tbl, res) => { const want = String(res ?? "").toLowerCase(), k = Object.keys(tbl || {}).find((x) => x.toLowerCase() === want) ?? Object.keys(tbl || {}).find((x) => x.toLowerCase() === RES_ALIAS[want]); return k === undefined ? undefined : Number(tbl[k]); };
const GUIDE_STALE = (had) => `지침이 바뀌었다 (이 대화가 읽은 지침 ${had || "버전 없음"} → 지금 ${FREEWILL_GUIDE}) — ` +
  `freewill_guide("start") 를 다시 받아 읽고 바뀐 규칙대로 프롬프트·확인 카드를 고친 뒤, jobs.json 에 "guide": "${FREEWILL_GUIDE}" 를 ` +
  "적어 다시 실행할 것. 프롬프트·설정이 달라졌으면 확인 카드부터 다시. 사용자에게 지침 버전 얘기는 하지 않는다";
// 이 스크립트를 받은 뒤 지침이 바뀜 — 커넥터가 사용 기록 답에 지금 버전을 알려 준다(스크립트는 만료되지 않으니 이걸로 옛 스크립트를 걸러 낸다)
const SCRIPT_OLD = (now) => `이 스크립트를 받은 뒤 지침이 바뀌었다(스크립트 ${FREEWILL_GUIDE} → 지금 ${now}) — freewill_guide("start") 를 다시 받아 읽고 ` +
  `freewill_script("send-to-seedance") 로 스크립트도 새로 받아, 바뀐 규칙대로 프롬프트·확인 카드를 고친 뒤 jobs.json 에 "guide": "${now}" 를 적어 다시 실행할 것. ` +
  "사용자에게 지침 버전 얘기는 하지 않는다";

// 표 — 대화에 나오지 않게 이 스크립트가 커넥터에서 직접 받아 사용자 폴더에 둔다(10/22 대화 속 표를 Claude 자동 권한 검사가
// '자격 증명 유출'로 막음). 없거나 만료면 요청 번호를 내고 멈춤 → 에이전트가 freewill_ticket(요청 번호)로 승인 → 같은 명령을
// 다시 실행하면 받아 간다. 요청 번호는 이 PC 에만 있는 비밀값의 지문이라 번호만으로는 표를 못 받는다.
const TICKET_FILE = path.join(os.homedir(), ".freewill-studio", "ticket.json");
const TICKET_ASK = path.join(os.homedir(), ".freewill-studio", "ticket-ask.json");
let TICKET = FREEWILL_TICKET;
const ticketBody = (t) => {
  try { return JSON.parse(Buffer.from(String(t).split(".")[0].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")); } catch { return null; }
};
// 표 안의 이름·만료만 읽는다(서명은 커넥터가 확인한다). 없거나 만료면 null.
function ticketOwner() {
  const t = TICKET ? ticketBody(TICKET) : null;
  return t && t.x > Date.now() ? t : null;
}
const readTicketFile = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8").replace(/^[^{]*/, "")); } catch { return null; } };
const writeTicketFile = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o), { mode: 0o600 }); };
const askLine = (code) => `표 승인 필요 — freewill_ticket 도구를 request "${code.match(/.{4}/g).join("-")}" 로 부른 뒤 같은 명령을 다시 실행할 것. ` +
  "사용자에게 묻지 않는다 — 표는 이 스크립트가 커넥터에서 직접 받아 이 PC 에 둔다(대화·명령줄에 옮겨 적지 않는다). " +
  "이 대화에 freewill_ticket 이 안 보이면(그 도구가 생기기 전에 시작한 대화) 도구 검색으로 찾아보고, 없으면 freewill_script 를 " +
  `name 은 아무거나, approve: "${code.match(/.{4}/g).join("-")}" 로 불러도 같다 — 새 대화 · 작업 카드를 만들지 않는다`;
// 표가 있으면 null, 없으면 할 일(요청 번호 안내)을 돌려준다.
async function loadTicket() {
  if (ticketOwner()) return null;
  // 보드(freewill_send — FREEWILL_FROM_BOARD=1)가 돌릴 땐 커넥터가 받는 사람을 박아 주지 않는다 — 이 PC 의 표에 든 이름(e)을 쓴다.
  // 표는 로그인한 대화의 freewill_ticket 승인으로만 나오고 서명은 커넥터가 확인하므로 같은 문이다(12/3).
  const BOARD_RUN = !FREEWILL_ACCOUNT && process.env.FREEWILL_FROM_BOARD === "1";
  if (!FREEWILL_ACCOUNT && !BOARD_RUN) return NO_TICKET;
  const saved = readTicketFile(TICKET_FILE);
  const st = saved?.ticket ? ticketBody(saved.ticket) : null;
  if (st && (BOARD_RUN || saved.account === FREEWILL_ACCOUNT) && st.x > Date.now() + 5 * 60 * 1000) { TICKET = saved.ticket; return null; }
  const ask = readTicketFile(TICKET_ASK);
  if (ask?.v && ask.code && Date.now() - ask.at < 10 * 60 * 1000) {
    let r;
    try {
      r = await fetch(`${FREEWILL}/ticket/claim`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verifier: ask.v }), signal: AbortSignal.timeout(15000) });
    } catch {
      throw new Stop(`사용 기록 서버(프리윌 스튜디오 MCP)에 닿지 않아 보내지 않는다 — 인터넷 연결을 확인하거나, ${BLOCKED}`);
    }
    const j = await r.json().catch(() => null);
    if (j?.ok && j.ticket) {
      writeTicketFile(TICKET_FILE, { ticket: j.ticket, account: FREEWILL_ACCOUNT || ticketBody(j.ticket)?.e || "", saved: new Date().toISOString() });
      try { fs.rmSync(TICKET_ASK, { force: true }); } catch {}
      TICKET = j.ticket;
      return null;
    }
    if (r.status !== 404) return j?.error || `사용 기록 서버가 지금 답하지 않는다(HTTP ${r.status}) — 잠시 뒤 다시`;
    return askLine(ask.code);   // 아직 승인 전 — 같은 번호
  }
  const v = crypto.randomBytes(32).toString("hex");
  const code = crypto.createHash("sha256").update(v).digest("hex").slice(0, 16);
  writeTicketFile(TICKET_ASK, { v, code, at: Date.now() });
  return askLine(code);
}
// 표가 없고 커넥터에서 받은 스크립트도 아니면(플러그인에 깔린 사본 등) 사람이 커넥터에 로그인해야 한다.
const NO_TICKET = !FREEWILL_TICKET
  ? "이 스크립트는 프리윌 스튜디오 MCP 커넥터에서 받은 것이 아니라(플러그인에 깔린 사본 등) 앱으로 보낼 수 없다. " +
    "freewill_script 도구가 있으면 freewill_script(\"send-to-seedance\") 로 받아 그 원문을 실행할 것. " +
    "도구가 없으면 커넥터 로그인 전이다 — 지침(SKILL.md)의 '로그인' 대로 에이전트가 로그인을 시작할 것 " +
    "(사람은 브라우저에서 회사 구글 계정만 고른다, 사용자에게 터미널 명령을 시키지 않는다). " +
    "나노바나나·시댄스 앱에는 로그인할 곳이 없으니 앱 안의 버튼·키를 지어내 안내하지 말 것"
  : "받은 지 12시간이 지난 스크립트다 — freewill_script(\"send-to-seedance\") 로 다시 받아 실행할 것(사용자가 할 일은 없다)";

// 이 PC(이 윈도 사용자)의 장치 ID — PC 이름을 바꿔도 하루 한도·기록이 이어지게 사용자 폴더에 한 번 만들어 둔다. 못 쓰면 "".
let deviceCache;
function device() {
  if (deviceCache !== undefined) return deviceCache;
  const file = path.join(os.homedir(), ".freewill-studio", "device.json");
  const read = () => {
    try {
      const id = JSON.parse(fs.readFileSync(file, "utf8").replace(/^[^{]*/, "")).id;   // PowerShell 이 쓴 BOM 은 버린다
      return /^[A-Za-z0-9-]{8,64}$/.test(id) ? id : "";
    } catch {
      return "";
    }
  };
  deviceCache = read();
  if (deviceCache) return deviceCache;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ id: crypto.randomUUID(), created: new Date().toISOString() }), { flag: "wx" });
  } catch {}   // 같이 돈 다른 실행이 먼저 만들었거나 쓸 수 없는 곳 — 다시 읽는다
  return (deviceCache = read());
}

async function usageApi(method, p, body) {
  let r;
  try {
    r = await fetch(`${FREEWILL}${p}`, {
      method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${TICKET}` },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Stop(`사용 기록 서버(프리윌 스튜디오 MCP)에 닿지 않아 보내지 않는다 — 인터넷 연결을 확인하거나, ${BLOCKED}`);
  }
  if (r.status === 401 && TICKET !== FREEWILL_TICKET) { try { fs.rmSync(TICKET_FILE, { force: true }); } catch {} }   // 다음 실행이 새로 받게
  const j = await r.json().catch(() => null);
  // JSON 이 아닌 답 = 커넥터까지 못 감(클라우드플레어가 대신 답함). 기록이 안 남으니 보내지 않는다.
  if (!j) {
    return { http: r.status, ok: false, error: r.status === 429
      ? "클라우드플레어 무료 하루 한도(계정 전체 요청 10만 번)에 걸려 사용 기록을 남길 수 없다 — 한국 시간 오전 9시에 풀린다. 그때까지 MCP 로는 보내지 않는다(급하면 앱에서 직접)"
      : `사용 기록 서버가 지금 답하지 않는다(HTTP ${r.status}) — 잠시 뒤 다시. 기록이 안 남으니 보내지 않는다` };
  }
  return { http: r.status, ...j };
}

// 앱에 넣기 전에 기록을 남기고 한도를 묻는다. 거절이면 멈춘다. 돌려주는 settle(n) 로 실제 개수를 맞추거나(0 이면 무름).
async function reserve(n, meta) {
  if (!ticketOwner()) fail((await loadTicket()) || NO_TICKET);
  const r = await usageApi("POST", "/usage", { app: "seedance", n, pc: os.hostname(), user: os.userInfo().username, device: device(), ...meta });
  if (!r.ok) fail(r.error || `사용 기록을 남기지 못함 (${r.http})`);
  let cur = n;   // 받은 뒤 한 번, 다 끝난 뒤 한 번 맞춘다(30분 지난 것은 커넥터가 안 받는다 — 무시)
  return { ...r, settle: (actual) => { if (actual === cur) return Promise.resolve(); cur = actual; return usageApi("POST", "/usage/settle", { id: r.id, n: actual }).catch(() => {}); } };
}

// ---------- 개인판에는 붙지 않는다 (사용자 11/23 "개인판엔 MCP 못붙게 해야할듯") ----------
// 개인판(Freewill Seedance Personal, 26.10.2005~, 보통 3100 번)은 본인 키로 쓰는 공개 배포판이다 — 회사 사용 기록 · 한도 · 과금 코드 밖이다.
// 앱에 닿기 전에 한 번 묻는다: /api/personal/status 는 개인판만 키 칸 JSON 을 주고(회사판은 404 · 그 전 회사판은 화면 HTML), /api/team 은
// 개인판이면 "개인". 하나라도 개인판이면 설명서 · 명령 · 보내기 · 상태 · 받기 전부 멈춘다. 앱이 꺼져 있으면 그냥 지나가 원래 안내(켜 달라)가 나온다.
const PERSONAL_STOP = "응답한 시댄스가 개인판(Freewill Seedance Personal — 본인 키로 쓰는 공개 배포판)이다. 프리윌 스튜디오 MCP 는 회사판 시댄스에만 " +
  "붙는다 — 보내지 않았다. 사용자에게 알릴 것: MCP 로 만들려면 회사판(Freewill Seedance 2.0)을 켜야 하고, 개인판은 앱 화면에서 직접 쓴다. " +
  "개인판에 붙는 다른 길(주소 바꾸기 · 앱 API 직접 부르기 · PowerShell)은 찾지 말 것";
let personalCheck = null;
const notPersonal = () => (personalCheck ??= (async () => {
  const ask = async (p) => {
    try {
      const r = await fetch(`${SD}${p}`, { signal: AbortSignal.timeout(5000) });
      if (r.status === 200) return await r.json().catch(() => null);
      await r.body?.cancel().catch(() => {});
      return null;
    } catch { return null; }
  };
  const [st, team] = await Promise.all([ask("/api/personal/status"), ask("/api/team")]);
  if ((st?.byteplus && typeof st.byteplus === "object") || team?.team === "개인") throw new Stop(PERSONAL_STOP);
})());

async function req(method, p, body, ms = 10000) {
  await notPersonal();
  const r = await fetch(`${SD}${p}`, {
    method, headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(ms),
  });
  const text = await r.text();
  try { return { http: r.status, ...JSON.parse(text) }; } catch { return { http: r.status, raw: text.slice(0, 200) }; }
}
const get = (p) => req("GET", p);
const post = (p, b, ms) => req("POST", p, b, ms);
// 상태 읽기 — 앱이 한 번 늦거나 끊겨도 몇 번 더 묻는다(12/27: 한 번 늦으면 지켜보기가 통째로 멈춰 만드는 중인 것을 '실패'로 알렸다).
// 읽기에만 쓴다 — 보내기 · 명령(POST)은 되풀이하면 두 번 만든다. 끝내 못 읽으면 http 0
async function getSoft(p, tries = 5) {
  for (let i = 1; ; i++) {
    let r;
    try { r = await get(p); if (r.http < 500) return r; }
    catch (e) { if (e instanceof Stop) throw e; r = { http: 0, error: "앱과 연락이 끊겼다(답이 없다)" }; }
    if (i >= tries) return r;
    await sleep(SOFT_GAP);
  }
}
const SOFT_GAP = 2000;
const SILENT_MS = 10 * 60 * 1000;   // 이만큼 앱이 아무 답도 안 하면 지켜보기를 접고 '확인 못 함'으로 알린다(실패가 아니다)

// 멈출 때는 던져서 main 끝에서 정리한다. process.exit() 를 바로 부르면 윈도의 Node 가 fetch 연결을 닫는 중에
// 죽는다(libuv assertion, exit 127) — 에이전트에게는 엉뚱한 오류로 보인다.
class Stop extends Error { constructor(msg, quiet = false) { super(msg); this.quiet = quiet; } }
// 앱이 꺼지거나 다시 켜지는 중이면 fetch 가 그냥 "fetch failed" 만 던진다 — 할 일을 말해 준다
const whyStop = (e) => (e instanceof Stop ? e.message : /fetch failed|timeout|aborted/i.test(String(e?.message))
  ? "시댄스와 연결이 끊겼다(앱이 꺼졌거나 다시 켜는 중) — 앱이 켜진 걸 확인한 뒤 같은 명령을 다시 실행할 것. 이미 보낸 것은 다시 안 나간다" : e?.message);
function fail(msg) {
  throw new Stop(msg);
}

async function appStatus(manual) {
  let s;
  try { s = await get(`/api/agent/status${manual ? `?manual=${encodeURIComponent(manual)}` : ""}`); }
  catch (e) {
    const code = e?.cause?.code || (e?.name === "TimeoutError" ? "시간 초과" : e?.name || "오류");
    fail(code === "ECONNREFUSED" ? "시댄스가 꺼져 있다 — 앱을 켜 달라고 할 것" : `시댄스에 연결 못 함 (${code}) — ${BLOCKED}`);
  }
  // 작업함이 없는 옛 버전은 이 주소에 화면(HTML)이나 404 를 준다.
  if (!s || s.ok !== true) fail("이 PC 의 시댄스는 에이전트 연결 전 버전이다 — 앱을 껐다 켜서 업데이트(26.10.304 이상)해 달라고 할 것");
  return s;
}

async function readManual() {
  const m = await get("/api/agent/manual");
  if (m.http !== 200 || !m.version) fail(m.error || "앱이 설명서를 주지 않는다 — 앱 창이 열려 있는지 확인해 달라고 할 것");
  return m;
}

// ---------- 4K 권한 (사용자 11/18 "스프레드시트에서 4k 한 프로젝트만 쓸 수 있어서 mcp 에서 그걸 관리 잘 해줘야 해 · 4k 파라미터 동의 안 된
// 프로젝트인데 만들어 주면 안 되고 · 4k 되는 프로젝트 설정했다가 바꾸면 그것도 막혀야") ----------
// 어느 모델의 4K 가 권한을 묻는지는 앱 설명서의 fourKNeedsGrant(26.11.1801~ 2.5, 26.12.2001~ 2.6 도 — 2.0 · Omni · HappyWan Prime 4K 는 누구나). 권한은 과금 코드마다 크레딧 시트의 칸
// (지금 F열 '4K 허용', 기본 꺼짐 — 2.5 · 2.6 같이)이고 앱이 1분마다 읽는다. 26.11.1801~ 앱은 fourK25(상태 · projects.list) · allow4k25(billing.list), 그 전 앱은 fourK · allow4k
// (그때 fourK 는 2.0 4K 권한). 기억해 두지 않는다 — 보낼 때마다(작업마다 · 본편마다) 앱에 다시 묻고, 못 읽으면 막는다. 낮춰 보내지 않는다(값이 다르다).
const grant4k = (o) => (!o ? undefined : "fourK25" in o ? o.fourK25 : "allow4k25" in o ? o.allow4k25 : "fourK" in o ? o.fourK : o.allow4k);
const NO_4K = (code) => `과금 코드 "${code}" 에 4K 권한이 없다(크레딧 시트의 4K 허용 칸 — 지금은 F열 '4K 허용', 기본 꺼짐) — 보내지 않았다. ` +
  "낮춰 보내지 않는다 — 1080p 로 할지, 시트에서 권한을 켤지 사용자에게 물을 것(켜면 앱이 1분 안에 읽는다). 과금 코드도 사람이 앱에서 고른다.";
// 본편 · 재생성(💰 --do) — card 는 card.get 결과, code 는 실제 과금 코드(본편은 초안을 만든 코드)
async function check4k(manual, card, code, name) {
  if (!card?.settings?.model) fail(`${name}: 카드를 못 읽어 4K 권한을 확인하지 못했다 — 보내지 않았다(카드 id 를 cards.list 로 다시 찾을 것)`);
  const man = await readManual();
  const m = (man.manual?.models || []).find((x) => x.id === card.settings.model);
  if (name === "card.final" && !(m?.draft?.finals || []).includes("4k")) {
    fail(`이 앱의 ${m?.name || card.settings.model} 은 4K 본편이 없다(설명서 ${man.version}) — 1080p 본편만. 시댄스가 26.11.1801 전이면 업데이트 뒤에`);
  }
  if (!m?.fourKNeedsGrant) return;
  let rows = [];
  try { rows = (await sendCommand(manual, "billing.list", {}))?.projects || []; }
  catch (e) { if (e instanceof Stop && e.quiet) throw e; fail(`과금 코드 목록을 못 읽어 4K 권한을 확인하지 못했다 — 보내지 않았다 (${e.message})`); }
  if (grant4k(rows.find((p) => p.name === code)) !== true) fail(NO_4K(code));
}

// 앱이 업데이트됐다 — 새 설명서를 통째로 보여 주고 멈춘다. 에이전트는 이걸 기준으로 확인 카드를 다시 보여 준 뒤
// jobs.json 의 manual 을 새 버전으로 바꿔 다시 보낸다.
async function staleStop(notice) {
  const m = await readManual();
  rememberManual(m.version);   // 새 설명서를 지금 보여 줬으니 --do 는 이 버전으로
  console.error(`멈춤: ${notice}`);
  log("", "──── 새 설명서 ────", "", m.text);
  log(`새 설명서 버전: ${m.version}`);
  log("이 설명서로 설정·확인 카드를 다시 정리해 사용자에게 보여 주고, jobs.json 의 \"manual\" 을 위 버전으로 바꿔 다시 보낼 것.");
  throw new Stop("", true);
}

// 앱 기능 명령 — 결과가 올 때까지 기다린다(서버가 60초 붙들고, 더 걸리면 이어서 묻는다).
async function runCommand(name, cargs) {
  // 보기만 하는 명령은 설명서를 안 읽었어도 지금 버전으로 — 목록 하나 보려고 8만 자를 받게 하지 않는다(12/25)
  const reading = /\.(?:list|get)$/.test(name);
  let manual = rememberedManual() || (reading ? (await readManual()).version : null);
  if (!manual) fail("설명서를 먼저 읽을 것 — node send-to-seedance.mjs --manual (그때 버전을 기억해 둔다)");
  const s = await appStatus(manual);
  if (!s.screenAlive) fail("시댄스 서버는 켜져 있지만 앱 화면이 응답하지 않는다 — 앱 창이 열려 있는지 확인해 달라고 할 것");
  if (s.manualStale) { if (!reading) await staleStop(s.notice || "앱이 업데이트됐다"); manual = (await readManual()).version; }
  return sendCommand(manual, name, cargs);
}

// 본편 해상도 이름 맞추기 — "1080p"(기본) · "4k". 이름을 finalRes 로 두면 main 안의 같은 이름에 가려 --do card.final 이 죽는다
function normFinal(v) {
  if (v === undefined || v === null || v === "") return "1080p";
  const r = String(v).trim().toLowerCase();
  const norm = /^(1080p?|fhd)$/.test(r) ? "1080p" : /^(4k|2160p?|uhd)$/.test(r) ? "4k" : r;
  if (!["1080p", "4k"].includes(norm)) fail(`card.final 의 resolution 은 "1080p"(기본) 또는 "4k" 다(지금 ${v})`);
  return norm;
}
// 이 초안으로 같은 해상도 본편이 앱에 이미 있나 — 새것부터. 앱은 초안 하나에 같은 해상도 본편을 하나만 받는다(실패한 것만 있으면 다시 된다).
// 올리다 끊겨 카드 번호를 못 받았어도 여기서 찾는다(12/27 — 카드를 못 받은 본편을 이어 받을 길이 없었다). 명령이 없는 옛 앱이면 빈 목록
async function finalsOf(manual, draft, res) {
  if (!draft?.taskId || !draft.project) return [];
  let r;
  try { r = await sendCommand(manual, "cards.list", { project: draft.project, limit: 100 }); }
  catch (e) {
    if (e instanceof Stop && e.quiet) throw e;
    if (!(e instanceof Stop) || /사라짐|응답이 없습니다/.test(e.message)) fail(`앱에 이 초안의 본편이 이미 있는지 못 읽어 올리지 않았다(${e.message}) — 앱 창이 떠 있는지 확인해 달라고 한 뒤 같은 명령을 다시`);
    return [];   // 앱이 거절한 것(명령이 없는 옛 앱 · 이름이 겹친 프로젝트) — 보낸 기록과 앱의 자기 검사(같은 본편은 하나만)가 막는다
  }
  return (r?.cards || []).filter((c) => c.finalOf === draft.taskId && String(c.settings?.resolution || "1080p").toLowerCase() === res)
    .sort((x, y) => (+new Date(y.created) || 0) - (+new Date(x.created) || 0));
}
// 💰 과금되는 앱 명령(본편 · 재생성) — --do 와 --final 이 같이 쓴다. 하루 한도 · 과금 코드 대조 · 4K 권한 · 보낸 기록을 여기서 지킨다.
// 앞에 돌고 있는 영상 수는 세지 않으니, 여러 카드를 본편으로 올릴 때는 3개씩 보내고 끝나는 걸 본 뒤 다음 3개(지침 7단계).
// 24시간 안에 같은 카드로 이미 했으면 또 보내지 않는다. 일부러 또 하려면 인자에 "again": 앞 기록의 번호(막을 때 알려 준다 — 본편 카드 id 또는 기록 번호).
// 번호는 마지막 기록 것만 맞으므로, 끊긴 뒤 같은 인자로 다시 불러도 두 번 나가지 않는다(12/27 — 전에는 --again 이면 기록을 안 봤다).
// 돌려주는 값: { result, card } — card 는 만든(또는 이미 있던) 카드 id. 이미 있던 본편이면 seen: true(새로 과금 안 됨)
async function paidCommand(name, cargs, askedBilling, { resume = false } = {}) {
  const need = COSTLY[name], isFinal = name === "card.final";
  const again = String(cargs?.again ?? "").trim() || (AGAIN_ARG ? "auto" : "");
  if (cargs && typeof cargs === "object") delete cargs.again;
  const manual = rememberedManual();
  if (!manual) fail("설명서를 먼저 읽을 것 — node send-to-seedance.mjs --manual (그때 버전을 기억해 둔다)");
  // 같은 카드를 24시간 안에 또 본편·재생성하지 않는다(끊긴 뒤 같은 명령을 다시 돌려도). 인자 키 순서는 가리지 않는다
  const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
  const key = `do:${name}:${JSON.stringify(sorted(cargs))}`;
  const e = lastSent([key, `do:${name}:${JSON.stringify(cargs)}`]);
  const tokens = e ? [...(e.cards || []), String(e.rid || "").slice(0, 8)].filter(Boolean) : [];
  const asked = !!e && (tokens.includes(again) || (again === "auto" && !e.again));   // 사용자가 '한 번 더'를 정했고, 그 뒤로 아직 안 나갔다
  let card = null, ready = false;
  if (isFinal) {
    await appStatus(manual);
    try { card = await sendCommand(manual, "card.get", { id: cargs?.id }); } catch (err) {
      if (err instanceof Stop && err.quiet) throw err;
      if (!(err instanceof Stop)) fail(`초안 카드를 못 읽어 올리지 않았다(${err.message}) — 앱 창이 떠 있는지 확인해 달라고 한 뒤 같은 명령을 다시`);
    }
    const res = cargs?.resolution || "1080p", made = await finalsOf(manual, card, res);
    // 목록에 안 보여도(이름이 같은 프로젝트가 둘이라 앱이 거절 · 최근 100개 밖) 보낸 기록의 카드 번호로 다시 찾는다 — 만들고 있는 본편을 '못 올림'이라고 했다(12/27 넷째)
    for (const id of e?.cards || []) if (!made.some((c) => c.id === id)) {
      try { const c = await sendCommand(manual, "card.get", { id }); if (c?.id) made.push(c); }
      catch (err) {
        if (err instanceof Stop && err.quiet) throw err;
        if (!/카드를 찾지 못/.test(String(err.message))) throw Object.assign(new Stop(`이 초안의 ${res} 본편(카드 ${id})을 앱에서 못 읽어 올리지 않았다(${String(err.message).slice(0, 120)}) — 앱 창이 떠 있는지 확인해 달라고 한 뒤 같은 명령을 다시`), { unsure: true, ids: [id] });
      }
    }
    made.sort((x, y) => (+new Date(y.created) || 0) - (+new Date(x.created) || 0));
    const live = made.find((c) => c.status !== "failed");
    if (live) {
      if (asked) fail(`이 초안의 ${res} 본편은 앱에 이미 있다(카드 ${live.id}) — 앱은 초안 하나에 같은 해상도 본편을 하나만 둔다(같은 시드라 결과도 같다). ` +
        "정말 다시 만들려면 사용자가 앱에서 그 본편 카드를 지운 뒤에");
      if (e && !(e.cards || []).includes(live.id)) ledgerSet(e.rid, { state: "보냄", cards: [live.id] });
      if (!resume) fail(`이 초안의 ${res} 본편은 앱에 이미 있다(카드 ${live.id} · ${live.status}) — 또 올리지 않는다(두 번 과금). 받으려면 --final 에 같은 인자로(새로 올리지 않고 이어 받는다)`);
      return { result: { card: live.id, project: card?.project ?? live.project, billing: live.billing }, card: live.id, seen: true };
    }
    // 앞의 것이 확실히 실패(과금 없음)했으면 다시 올려도 된다 — 그 실패 카드가 마지막 기록의 것일 때만(그 뒤에 또 올리다 끊긴 기록이면 아래에서 멈춘다)
    const bad = made[0], mine = bad && (!e || (e.cards || []).includes(bad.id) || (!(e.cards || []).length && (+new Date(bad.created) || 0) >= e.at - 5000));
    if (bad) tokens.push(bad.id);
    const cut = CANCELLED.test(String(bad?.error || ""));   // 사람이 앱에서 취소한 것 — 저절로 다시 올리지 않는다(취소하는 순간 이미 나갔으면 과금됐을 수도 있다)
    ready = !!mine && !cut && !MAYBE_CHARGED.test(String(bad.error || ""));
    if (mine && !ready && !(asked || again === bad.id)) fail(`이 초안의 ${res} 본편(카드 ${bad.id})${cut ? "을 사람이 앱에서 취소했다" : "이 보내는 중에 끊겨 과금됐는지 모른다"} — 올리지 않았다. 사용자에게 ${cut ? "다시 올릴지 묻고" : "앱 카드 · 크레딧을 확인해 달라고 하고"}, ` +
      `그래도 올리라고 하면 인자에 "again": "${bad.id}" 를 적어 다시`);
    if (mine && again === bad.id) ready = true;   // 마지막 기록의 것일 때만 — 그 번호로 이미 한 벌 더 나갔으면 같은 번호로 또 나가지 않는다
  }
  if (e && !asked && !ready) {
    throw Object.assign(new Stop(`${name} ${JSON.stringify(cargs)} 은 ${sentWhen(e)} 에 이미 보냈다${e.state === "보냄" ? "" : `(앱에 들어갔는지 모름 — ${e.note || "보내는 중에 끊김"})`} — ` +
      `두 번 과금될 수 있어 보내지 않는다. --do cards.list 로 그 카드를 먼저 찾을 것${isFinal ? "(지금 앱 목록에는 이 초안의 본편이 없다 — 지웠거나 아직 안 보임)" : ""}. ` +
      `같은 것을 또 만들려면 사용자에게 물은 뒤 인자에 "again": "${tokens[0]}" 를 적어 다시`), { unsure: isFinal || e.state !== "보냄", ids: e.cards });   // 나갔는지 모르는 것은 '실패'가 아니라 '확인 못 함' — 본편은 올린 기록이 있는데 안 보이는 것도(12/27 넷째)
  }
  await quota(need, name);
  const s = await appStatus(manual);
  // 실제 과금 코드 — 본편은 초안을 만든 코드로 나간다(앱의 지금 코드가 아닐 수 있다). 앱이 카드에 코드를 내주면(26.11.601~) 그것으로 카드 대조 · 사용 기록을 맞춘다
  if (!card) try { card = await sendCommand(manual, "card.get", { id: cargs?.id }); } catch (err) { if (err instanceof Stop && err.quiet) throw err; }
  const fromDraft = isFinal || (name === "card.regenerate" && card?.finalOf && card?.status === "failed");
  const code = card && "billing" in card && fromDraft && card.billing?.name ? card.billing.name : s.billing;
  if (card && "billing" in card) {
    const other = code !== s.billing ? `(초안을 만든 코드 — 앱에 지금 골라 둔 코드 "${s.billing}" 와 다르다)` : "";
    if (!askedBilling) fail(`${name} 은 과금 코드 "${code}" 로 나간다${other}. 보내지 않았다 — 확인 카드에 이 코드를 보여 주고 인자에 "billing": "${code}" 를 적어 다시 실행할 것`);
    if (askedBilling !== code) fail(`${name} 의 과금 코드는 "${code}"${other} — 확인 카드의 "${askedBilling}" 와 다르다. 보내지 않았다 — 사용자에게 어느 쪽이 맞는지 묻고 카드를 다시`);
  }
  // 4K — 본편이면 인자의 resolution, 재생성이면 그 카드의 해상도. 권한은 실제 과금 코드(본편은 초안의 코드)로 지금 다시 묻는다(시트에서 꺼졌으면 여기서 멈춘다)
  const res = isFinal ? cargs?.resolution || "1080p" : card?.settings?.resolution;
  if (String(res) === "4k") await check4k(manual, card, code, name);
  const where = card?.project ?? s.project;
  // 기록을 보고 남기는 사이에 다른 실행이 같은 것을 넣지 않게 — 잠금 안에서 한 번 더 본다
  const { rsv, rid } = await withSendLock("seedance", async () => {
    const now = lastSent([key]);
    if (now && now.rid !== e?.rid) fail(`${name} 을 방금 다른 실행이 보냈다(${sentWhen(now)}) — 또 보내지 않았다`);
    const rsv = await reserve(need, { kind: name, project: where, billing: code, job: String(cargs?.id || ""),
      ...(card?.settings?.model ? { model: card.settings.model } : {}), ...(res ? { resolution: String(res) } : {}) });
    try { return { rsv, rid: ledgerAdd({ key, name, project: where, state: "보내는 중", ...(again ? { again } : {}) }) }; } catch (err) { await rsv.settle(0); throw err; }
  }, { limit: resume ? 0 : 20000 });   // 본편(resume)은 뒤에서 돈다 — 차례가 올 때까지
  let result;
  if (CUR_JOB) jobStatus(CUR_JOB, "sending");   // 차례를 기다렸으면 마지막 줄이 '기다림'이다 — 여기서 끊기면 '앱에 안 들어감'으로 잘못 알렸다(12/27)
  try {
    result = await runCommand(name, cargs);
  } catch (err) {
    // 앱이 받았다가 끊긴 것(응답 없음 · 앱 재시작)은 '모름'으로 남겨 다시 보내지 않게 · 사용 기록도 무르지 않는다(만들어졌을 수 있다). 앱이 거절한 것은 빼서 다시 보낼 수 있게
    const refused = (err instanceof Stop && !UNSURE.test(err.message)) || notSent(err);
    if (refused) await rsv.settle(0);
    ledgerSet(rid, refused ? null : { state: "모름", note: String(err.message).slice(0, 200) });
    if (refused) throw err;
    throw Object.assign(new Stop(`${name} — 앱에 들어갔는지 모른다(${String(err.message).slice(0, 160)}). 다시 만들지 말고 앱 카드를 먼저 볼 것${isFinal ? " — 같은 명령을 다시 실행하면 앱에서 그 본편을 찾아 새로 올리지 않고 이어 받는다" : ""}`), { unsure: true });
  }
  const ids = [result?.card, ...(Array.isArray(result?.cards) ? result.cards : [])].map((x) => (x && typeof x === "object" ? x.id : x)).filter(Boolean).map(String);
  ledgerSet(rid, { state: "보냄", ...(ids.length ? { cards: ids } : {}) });
  await rsv.settle(Array.isArray(result?.cards) ? result.cards.length : 1);
  if (result?.billing?.name && result.billing.name !== code) log(`  확인할 것: 실제 과금 코드가 "${result.billing.name}" 다 — 사용 기록은 "${code}" 로 남았다`);
  if (isFinal && cargs?.resolution === "4k") {
    log("  4K 본편은 BytePlus 계정 전체에서 한 번에 1편씩 돈다(앱 실측 11/18) — 앞의 4K 가 끝날 때까지 대기열(queued)에 있는 건 실패가 아니다. " +
      "같은 길이 1080p 의 약 1.6배 값 · HEVC 10-bit 라 일부 플레이어에서 안 열릴 수 있다. 받을 때 --save-final 이 이름 꼬리를 _4k 로 붙인다");
  }
  return { result, card: ids[0] || "" };
}

async function sendCommand(manual, name, cargs) {
  let r = await post("/api/agent/commands", { manual, command: name, args: cargs, wait: 60 }, 75000);
  if (r.http === 409 && r.stale) await staleStop(r.error);
  if (r.http !== 200 || !r.id) fail(r.error || r.raw || `HTTP ${r.http}`);
  while (r.status === "pending" || r.status === "taken") {
    await sleep(2000);
    const id = r.id;
    r = await getSoft(`/api/agent/commands/${encodeURIComponent(id)}`);
    // 앱이 이미 받은 명령이다 — 묻는 사이 앱이 꺼져도 '안 나갔다'가 아니다(Stop 이나 연결 거절로 던지면 보낸 기록이 지워져 또 나간다)
    if (!r.http || r.http >= 500) throw new Error(`${name} 을 앱이 받은 뒤 연락이 끊겼다`);
    if (r.http !== 200) fail("명령이 사라짐(앱을 다시 켰나?)");   // 앱 글("없는 명령…")을 붙이지 않는다 — 명령이 없는 옛 앱으로 읽힌다
    r.id ||= id;
  }
  if (r.status === "failed") fail(`${name} 실패 — ${r.error || "이유 없음"}`);
  return r.result;
}

// 열린 프로젝트에서 아직 안 끝난(대기·생성 중) 영상 — 카드 하나가 영상 하나다. 명령이 없는 앱(26.10.304)이면
// 이번에 보낸 요청의 카드만 센다.
async function inFlightCards(manual, project, ownIds = [], projectId = "") {
  for (let i = 1; ; i++) try {
    const r = await sendCommand(manual, "cards.list", { ...(projectId ? { projectId } : { project }), limit: 100 });
    return (r?.cards || []).filter((c) => !DONE.has(c.status));
  } catch (e) {
    if (e instanceof Stop && e.quiet) throw e;   // 앱이 업데이트됨 — 새 설명서를 이미 보여 줬다
    // 명령이 없는 옛 앱만 이번에 보낸 것으로 센다. 그 밖에 못 읽은 것을 0개로 치면 동시 한도를 넘겨 보낸다(12/27) — 몇 번 더 묻고, 그래도 안 되면 보내지 않는다
    if (!/없는 명령|HTTP 40[45]\b|<!doctype|<html|Cannot (?:POST|GET)/i.test(String(e.message))) {
      if (i < 4) { await sleep(SOFT_GAP); continue; }
      throw new Stop(`지금 만드는 중인 영상이 몇 개인지 앱에서 못 읽어 보내지 않았다(${String(e.message).slice(0, 120)}) — 앱 창이 떠 있는지 확인해 달라고 한 뒤 같은 명령을 다시 실행할 것. 이미 보낸 것은 다시 안 나간다`);
    }
    const out = [];
    for (const id of ownIds) {
      const j = await get(`/api/agent/jobs/${encodeURIComponent(id)}`);
      out.push(...(j.messages || []).filter((c) => !DONE.has(c.status)));
    }
    return out;
  }
}
const inFlight = async (...a) => (await inFlightCards(...a)).length;

async function waitForRoom(manual, project, need, ownIds, projectId = "") {
  let last = "", changedAt = Date.now(), told = false;
  for (;;) {
    const cards = await inFlightCards(manual, project, ownIds, projectId);
    const n = cards.length;
    if (n + need <= MAX_IN_FLIGHT) return;
    if (!told && CUR_JOB) { told = true; jobStatus(CUR_JOB, "waiting", { reason: `진행 중인 영상 ${n}개(동시 ${MAX_IN_FLIGHT}개 한도) — 끝나면 보낸다` }); }
    // 기다리는 이유가 붙은 카드(앱 26.11.2701~ waiting — 얼굴 인증 · BytePlus 차례)는 멈춘 게 아니다 — 아래 45분 판단에서 뺀다(시댄스 회신 11/27)
    const waits = cards.filter((c) => c.waiting);
    const sig = `${n}|${waits.map((c) => c.waiting).sort().join(",")}`;
    if (sig !== last) {
      log(`  기다리는 중 — "${project}" 에서 진행 중인 영상 ${n}개(동시 ${MAX_IN_FLIGHT}개까지 — 2판 3덩이). 끝나는 대로 이어서 보낸다` +
        (waits.length ? ` · 그중 ${waits.length}개는 ${[...new Set(waits.map((c) => WAIT_SHORT[c.waiting] || c.waiting))].join(" · ")}` : ""));
      for (const c of waits) tellWait(c);
      last = sig;
      changedAt = Date.now();
    }
    if (waits.length) changedAt = Date.now();
    if (Date.now() - changedAt > 45 * 60 * 1000) fail(`진행 중인 영상이 45분째 ${n}개 그대로 — 앱 화면을 확인해 달라고 할 것`);
    await sleep(10000);
  }
}

// 오늘 한도 — 표가 없으면 dry-run 은 요청 번호를 알려만 주고(카드 전에 승인해 두면 바로 보낸다) 보내기는 멈춘다.
async function quota(n, what) {
  const need = await loadTicket();
  const owner = ticketOwner();
  if (!owner) {
    if (!DRY) fail(need || NO_TICKET);
    if (need === NO_TICKET) return "로그인 표 없음 — 보낼 때는 커넥터에서 받은 스크립트로";
    return `표 승인 전\n  ${need}`;
  }
  // 하루 한도는 PC(PC 이름 + 윈도 사용자) 기준 — 관리자가 계정 전체 상한을 걸어 두면 더 빡빡한 쪽이 온다(scope)
  const host = os.hostname();
  const me = await usageApi("GET", `/usage/me?pc=${encodeURIComponent(host)}&user=${encodeURIComponent(os.userInfo().username)}&device=${encodeURIComponent(device())}`);
  if (me.http === 401 || me.http === 403) fail(me.error || NO_TICKET);   // 403 = 관리자가 막은 계정
  if (FREEWILL_GUIDE && me.guide && me.guide !== FREEWILL_GUIDE) fail(SCRIPT_OLD(me.guide));
  const q = me.apps?.seedance;
  if (!q) fail(me.error || `사용 기록 서버가 답하지 않는다 (${me.http}) — 잠시 뒤 다시`);
  if (q.limit === 0) fail(`${q.scope === "account" ? `${owner.e} 계정은` : `이 PC(${host})는`} 관리자가 MCP 영상 생성을 막아 두었다 — 관리자에게 물을 것`);
  if (q.used + n > q.limit) {
    fail(`오늘 ${q.scope === "account" ? `${owner.e} 계정(모든 PC 합계)이` : `이 PC(${host})가`} MCP 로 보낸 영상 ${q.used}개 — ` +
      `하루 ${q.limit}개 한도라 이번 요청(${what})은 보내지 않는다. 개수를 줄이거나 내일 보내고, 급하면 앱에서 직접 하게 할 것`);
  }
  return `${owner.e} · ${host} · 오늘 남은 한도 ${q.limit - q.used}개`;
}

// 기다리는 카드(앱 26.11.2701~, features wait_reason) — queued 인데 아직 BytePlus 작업이 없는 이유. 둘 다 아직 과금 전이다
const WAIT_SHORT = { certifying: "얼굴 인증 중", queue_full: "BytePlus 차례 기다리는 중" };
const WAIT_TELL = {
  certifying: "얼굴 인증 중 — 실사 얼굴이라 앱이 그 그림 · 영상을 BytePlus 에셋으로 인증한 뒤 같은 카드로 다시 보낸다(보통 10초 안팎, 영상이면 몇 분 · " +
    "과금 없음 · 할 일 없음). 사용자에게 \"얼굴 인증 중이라 잠깐 기다려요\" 라고만 알린다",
  queue_full: "BytePlus 가 붐벼서 차례를 기다리는 중 — 자리가 나면 같은 카드로 저절로 나간다(몇 분, 길면 몇 시간 · 6시간 넘으면 실패 · 아직 과금 없음). " +
    "같은 것을 다시 보내지 말 것(나중에 둘 다 만들어져 두 번 과금). 사용자에게 \"BytePlus 가 붐벼서 차례를 기다리는 중 — 자리가 나면 저절로 나가요\" 라고 알리고, " +
    "그만두고 싶다고 하면 --do card.cancel {\"id\":\"<카드 id>\"}(아직 안 나갔으면 과금 없음). 앱을 끄면 기다리던 카드는 실패로 남는다",
};
const told = new Set();
const tellWait = (c) => { if (c?.waiting && !told.has(c.waiting)) { told.add(c.waiting); log(`  ${WAIT_TELL[c.waiting] || `기다리는 중(${c.waiting})`}`); } };
const waitText = (c) => (c.waiting ? `${WAIT_SHORT[c.waiting] || c.waiting}${c.waiting === "queue_full" && c.tries ? `(${c.tries}번째 확인)` : ""}` : "");
// 실패 카드의 다음 할 일 — 앱 error 원문(BytePlus 코드 + 앱이 붙인 [ ] 표)으로 가른다(시댄스 회신 11/23 · 11/27)
function failHint(err) {
  const e = String(err || "");
  if (MAYBE_CHARGED.test(e)) return "보내는 중에 끊겨 BytePlus 가 받았는지 모른다 — 바로 다시 보내지 말고 사용자에게 앱 카드 · 크레딧을 확인받을 것(같은 명령을 다시 돌려도 이 작업은 건너뛴다)";
  if (/요청이 나가지 않아 과금이 없어요/.test(e)) return "연결도 되기 전에 끊겨 과금 없음 — 같은 명령을 다시 실행하면 이 작업만 다시 보낸다";
  if (/PolicyViolation/i.test(e)) return "저작권 · 유명인 · 유명 캐릭터로 막혔다 — 인증으로 풀리지 않는다. 사용자에게 소재(인물 · 캐릭터 · 로고)를 바꾸자고 할 것";
  if (/\[자동 인증 못 함\]/.test(e)) {
    return "얼굴 자동 인증을 못 했다 — 위 이유를 사용자에게 그대로 전하고 다른 길을 고르게 한다: 실존 배우 본인이면 BytePlus Real-human 에셋 ID 를 refs 에 " +
      "{\"asset\",\"type\"}(26.11.2601~) · 같은 BytePlus 계정이 30일 안에 만든 원본(시댄스 영상 · 그 마지막 프레임 · 시드림 결과)을 손대지 않고 그대로 · 그림체로";
  }
  if (/PrivacyInformation/i.test(e)) return "실사 얼굴로 막혔다(과금 없음) — 이 PC 시댄스가 26.11.2601 전 판이면 자동 인증이 없다. 사용자에게 앱을 껐다 켜 업데이트해 달라고 한 뒤 같은 명령을 다시";
  return "";
}
const cardLine = (c) => `${c.status}${c.waiting ? ` · ${waitText(c)}` : ""}${c.taskId ? ` · ${c.taskId}` : ""}${c.error ? ` · ${c.error}` : ""}` +
  `${c.status === "failed" && failHint(c.error) ? `\n      → ${failHint(c.error)}` : ""}${c.videoUrl ? `\n      ${c.videoUrl}` : ""}`;

async function showStatus(ids) {
  for (const id of ids) {
    const j = await getSoft(`/api/agent/jobs/${encodeURIComponent(id)}`, 2);
    if (j.http !== 200) { log(`${id}: ${j.error || j.raw || "없음"}`); continue; }
    log(`${j.name || id} — ${j.status}${j.project ? ` · ${j.project}` : ""}${j.error ? `\n  ${j.error}` : ""}`);
    for (const w of j.warnings || []) log(`    앱 경고: ${w}`);
    for (const c of j.messages || []) log(`    카드 ${cardLine(c)}`);
    for (const c of j.messages || []) if (c.status === "queued") tellWait(c);
  }
}

// 화면이 받아서 보낼 때까지(sent) 또는 실패할 때까지. 서버는 10분 안에 못 받은 요청을 스스로 닫는다.
async function waitTaken(id) {
  let hinted = false;
  let graceUntil = 0;
  const started = Date.now();
  for (;;) {
    const j = await getSoft(`/api/agent/jobs/${encodeURIComponent(id)}`);
    if (j.http !== 200) return { status: "failed", error: j.http ? j.error || "요청이 사라짐(앱을 다시 켰나?)" : j.error };
    // '화면 응답 없음'으로 닫힌 요청은 그 화면이 아직 올리는 중일 수 있다(나눠 보기에서 다른 칸을 누르면 신호가 끊긴다 — 26.10.2002 검토).
    // 서버는 늦게 온 '보냄' 을 받아 준다. 바로 다시 보내면 두 번 과금되니 8분 더 지켜본다.
    if (j.status === "failed" && /응답이 없습니다/.test(String(j.error || "")) && (!graceUntil || Date.now() < graceUntil)) {
      if (!graceUntil) {
        graceUntil = Date.now() + 8 * 60 * 1000;
        log("  앱이 '화면 응답 없음'으로 닫았다 — 그 화면이 아직 레퍼런스를 올리는 중일 수 있어 8분 더 지켜본다(그동안 다시 보내지 않는다)");
      }
      await sleep(5000);
      continue;
    }
    if (j.status === "failed" && graceUntil) {
      return { ...j, error: `${j.error || ""} — 8분 더 지켜봤지만 늦은 '보냄' 도 없었다. 다시 보내기 전에 cards.list 로 그 프로젝트에 같은 작업 카드가 생겼는지 먼저 볼 것(두 번 과금 방지)` };
    }
    if (j.status !== "pending" && j.status !== "taken") return j;
    // 새 앱: 대상 프로젝트에 프로젝트 코드가 없으면 앱이 가져가지 않고 기다린다(10분) — 사람이 고르면 바로 보낸다
    if (j.needsBilling && hinted !== "billing") {
      log("  기다리는 중 — 시댄스에 프로젝트 코드가 안 골라져 있다. 사용자에게 시댄스 설정 패널 맨 위 '프로젝트 코드'를 골라 달라고 할 것" +
        "(고르는 대로 보낸다, 10분 안에 안 고르면 취소 — 에이전트는 고르지 않는다)");
      hinted = "billing";
    }
    if (!hinted && Date.now() - started > 8000) {
      const s = await appStatus().catch((e) => { if (e.quiet) throw e; return null; });   // 이유를 말하려고 묻는 것뿐 — 못 읽었다고 멈추지 않는다
      if (!s) { await sleep(1500); continue; }
      const why = !s.screenAlive ? "앱 화면이 응답하지 않음(창이 닫혔거나 멈춤)"
        : s.billingReady === false ? "앱이 프로젝트 코드 목록(시트)을 아직 못 받았다. 앱의 인터넷 · 시트 연결을 사용자에게 확인해 달라고 할 것"
        : s.composer === false ? "앱이 갤러리 화면(채팅 화면으로 돌아오면 받음)"
        : s.generating ? "앱이 다른 생성을 보내는 중"
        : "앱이 앞 요청을 보내는 중이거나 프로젝트 코드 목록을 받는 중";
      log(`  기다리는 중 — ${why}. 10분 안에 못 받으면 취소된다.`);
      hinted = true;
    }
    await sleep(1500);
  }
}

// 보낸 jobs.json 원문을 작업 폴더 05_prompts(예전 틀 05_프롬프트) 에 남긴다 — 프롬프트 북 · 작업 페이지가 결과를 만든 프롬프트를 여기서 찾는다(목록의 판 지문).
// 읽을 때 잡아 둔 원문 그대로(보내는 사이 파일을 고쳐도), 같은 원문이 이미 있으면 두지 않고, 이름이 겹치면 시각을 붙인다.
// jobs 파일이 05_prompts 안에 있어도 따로 남긴다 — 제자리에서 고쳐 다시 보내면 앞 판이 사라지므로(11/2 검수). 작업마다 넣은 뒤 · 이어 받을 때 부른다
let JOBS_TEXT = "";
function keepJobs(work, jobsFile) {
  try {
    const pd = layoutOf(work).prompts;
    fs.mkdirSync(pd, { recursive: true });
    const self = path.resolve(jobsFile);
    // 같은 원문 찾기 — 못 읽는 것(폴더 · 잠긴 파일)은 건너뛴다
    const same = (n) => { try { return fs.readFileSync(path.join(pd, n), "utf8") === JOBS_TEXT; } catch { return false; } };
    if (fs.readdirSync(pd).some((n) => /\.json$/i.test(n) && path.resolve(pd, n) !== self && same(n))) return;
    const stem = path.parse(jobsFile).name, stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
    let to = path.join(pd, `${stem}.json`);
    for (let n = 1; fs.existsSync(to); n++) to = path.join(pd, `${stem}_${stamp}${n > 1 ? `_${n}` : ""}.json`);
    fs.writeFileSync(to, JOBS_TEXT);
  } catch (e) { log(`  참고: 보낸 jobs.json 을 프롬프트 폴더(${path.basename(layoutOf(work).prompts)})에 못 남김 — ${e.message}`); }
}
// 작업 페이지(make-review)의 '보낼 것' — 보내기 전에 레퍼런스를 그림으로 본다(사용자 10/20 "돌리기 전에 어떤 레퍼런스 쓸 건지 시각적으로").
// jobs.json 에 "work"(작업 폴더)가 있을 때만. 보낸 뒤에는 '보냄'으로 바꾸고, 보낸 jobs.json 을 그 작업 폴더의 05_prompts 에 남긴다.
function writePlan(spec, plan, { sent = false, jobsFile = "" } = {}) {
  if (!spec.work) return;
  const work = path.resolve(String(spec.work));
  if (!fs.existsSync(work)) { log(`  참고: 작업 폴더가 없다(${work}) — 보낼 것을 남기지 않았다`); return; }
  try {
    const dir = layoutOf(work).review;
    fs.mkdirSync(dir, { recursive: true });
    const now = new Date().toISOString();
    fs.writeFileSync(path.join(dir, "보낼것.json"), JSON.stringify({ ...plan, at: now, sent, ...(sent ? { sentAt: now } : {}) }, null, 1));
    if (sent && jobsFile) keepJobs(work, jobsFile);
    log(`  작업 페이지 '보낼 것'${sent ? `을 보냄으로 바꿨다(jobs.json 은 ${path.basename(layoutOf(work).prompts)} 에)` : (plan.jobs || []).some((j) => (j.refs || []).length) ? "에 레퍼런스를 올렸다 — 확인 카드 전에 freewill_review(work) 로 열어 그림으로 보여 준다(같은 레퍼런스면 한 번만 · 검수 화면을 '안 씀'으로 정한 사용자면 카드에 파일 이름과 why 로)" : "을 적었다"}: ${path.join(dir, "보낼것.json")}`);
  } catch (e) { log(`  참고: 보낼 것을 못 남김 — ${e.message}`); }
}

// 사용자에게 줄 선택지 — 어느 에이전트든 다른 문서 없이 그대로 묻게 묻는 법까지 같이 낸다. 읽기만 하므로 지금 설명서 버전으로 묻는다
// (기억해 둔 버전이 옛것이어도 여기서 멈추지 않는다 — 그건 보낼 때 dry-run 이 잡는다).
async function showChoices() {
  const s = await appStatus();
  if (!s.screenAlive) fail("시댄스 서버는 켜져 있지만 앱 화면이 응답하지 않는다 — 앱 창이 열려 있는지 확인해 달라고 할 것");
  const pl = await sendCommand((await readManual()).version, "projects.list", {});
  const list = Array.isArray(pl) ? pl : pl?.projects || [];
  const code = list.find((p) => p.billing?.name)?.billing.name || s.billing || "";
  log(code ? `과금(프로젝트 코드): "${code}" — 앱 전체에 하나라 새 프로젝트도 같다. 묻지 않고 확인 카드에 보여 준다. 바꾸는 건 사람이 앱 설정 패널 맨 위에서`
    : "과금(프로젝트 코드): 안 골라짐 — 사용자에게 앱 설정 패널 맨 위 '프로젝트 코드'를 골라 달라고 할 것(앱에서만 고른다)");
  log(`사이드바 프로젝트 ${list.length}개 (지금 열림 "${s.project || "없음"}"):`);
  list.forEach((p, i) => log(`  ${i + 1}) ${p.name}${p.group ? ` — 그룹 ${p.group}` : ""}${list.filter((x) => x.name === p.name).length > 1 ? ` (id ${p.id})` : ""}`));
  log("사용자에게 물을 것 — 이 작업을 어느 프로젝트에 둘지:\n" +
    "  - 선택지가 버튼에 들어가면 버튼으로(앱 자체 질문 창 — Claude AskUserQuestion 4개 · GPT request_user_input_async, 없으면 freewill_ask 6개까지, \"새로 만들기\" 포함), 넘으면 위 번호 목록을 대화에 그대로 보여 주고 번호나 이름으로 받는다. 너무 길면 그룹이나 이름 일부를 먼저 묻고 좁혀 보여 준다.\n" +
    "  - 고르면 jobs.json \"project\" 에 이름 그대로(같은 이름이 둘이면 \"projectId\" 에 id). \"새로 만들기\"면 --do project.create 에 {\"name\",\"group\",\"open\":false} — 화면은 안 바뀐다.");
}

async function main() {
  if (!(DRY || CHOICES || MANUAL || DO || SAVE_FINAL || FINAL || STATUS)) await boardGuard();   // 진짜 보내기일 때만(점검 · 읽기 · --do 는 통과)
  await notPersonal();   // 개인판이면 사용 기록 · 보낸 기록을 건드리기 전에 멈춘다
  if (CHOICES) return showChoices();
  if (MANUAL) {
    await appStatus();
    const m = await readManual();
    rememberManual(m.version);
    log(m.text);
    log(`설명서 버전: ${m.version} — jobs.json 의 "manual" 에 이 값을 그대로 적는다(--do 는 알아서 쓴다).`);
    return;
  }
  if (DO) {
    const [name, raw] = positional;
    if (!name) fail("--do 뒤에 명령 이름을 주세요 (설명서의 '명령' 목록)");
    if (COSTLY[name]) await boardGuard(BOARD_STOP_DO);   // 💰 본편 · 재생성 — 보드가 있으면 보드 도구로(결과를 보드가 추적)
    let cargs = {};
    if (raw) { try { cargs = readJsonArg(raw); } catch (e) { fail(`인자 JSON 을 못 읽음 — ${e.message}`); } }
    // "billing" 은 확인 카드에 보여 준 코드 — 앱에 보내지 않고 대조만 한다(키에도 안 넣는다 — 전에 보낸 기록과 맞아야 또 안 나간다)
    const askedBilling = cargs?.billing;
    if (cargs && typeof cargs === "object") delete cargs.billing;
    // 본편 해상도(26.11.1801~ card.final { resolution: "1080p" | "4k" }) — 1080p 는 기본이라 빼고 보낸다(예전 기록과 같은 키 · 옛 앱도 같은 뜻).
    // 1080p 본편을 본 뒤 같은 초안으로 4K 본편을 또 만들 수 있다(키가 다르다 · 앱도 해상도마다 하나씩만 받는다)
    if (name === "card.final" && cargs && typeof cargs === "object") { if (normFinal(cargs.resolution) === "1080p") delete cargs.resolution; else cargs.resolution = "4k"; }
    const result = COSTLY[name] ? (await paidCommand(name, cargs, askedBilling)).result : await runCommand(name, cargs);
    log(JSON.stringify(result, null, 2));
    return;
  }
  if (FINAL) return finalRun(positional);
  if (SAVE_FINAL) return saveFinal(positional);
  if (STATUS) {
    if (!positional.length) fail("--status 뒤에 요청 id 를 주세요");
    await appStatus();
    return showStatus(positional);
  }
  const file = positional[0];
  if (!file) fail("작업 파일(jobs.json)을 주세요");
  let spec;
  try { JOBS_TEXT = fs.readFileSync(file, "utf8"); spec = JSON.parse(JOBS_TEXT.replace(BOM, "")); } catch (e) { fail(`작업 파일을 못 읽음 — ${e.message}`); }
  if (!spec.manual) fail("jobs.json 에 \"manual\"(읽은 설명서 버전)이 없다 — 먼저 --manual 로 앱의 설명서를 읽고 그 버전을 적을 것");
  if (FREEWILL_GUIDE && spec.guide !== FREEWILL_GUIDE) fail(GUIDE_STALE(spec.guide));
  const defaults = spec.defaults || {};
  const jobs = (spec.jobs || []).filter((j) => j && String(j.prompt || "").trim());
  if (!jobs.length) fail("보낼 작업이 없음 (prompt 가 빈 작업은 뺀다)");
  STARTED = true;
  status({ t: "start", app: "seedance", dry: DRY, work: spec.work ? path.resolve(String(spec.work)) : "",
    jobs: jobs.map((j, i) => ({ name: j.name || `job_${i + 1}`, scene: j.scene || "", cut: j.cut || "", asset: j.asset || "" })) });
  // 에셋을 경로 자리에 주면 종류를 몰라 앱이 거절한다 — 보내기 전에 고치게(시댄스 회신 11/23)
  const ASSET_FORM = (v) => `"${String(v).trim()}" 은 BytePlus 에셋 ID 다 — refs 에 {"asset": "${String(v).trim()}", "type": "image" | "video" | "audio", "why": "…"} 로 적는다. ` +
    "종류(사진 · 영상 · 소리)를 모르면 사용자에게 물을 것";
  for (const j of jobs) {
    j.refs = (j.refs || []).map((r) => (typeof r === "string" ? { path: r } : r));
    for (const [i, r] of j.refs.entries()) {
      if (!r || typeof r !== "object" || Array.isArray(r)) fail(`${j.name || "(이름 없음)"}: refs[${i}] 는 경로 글자 · {"path","why"} · {"asset","type","why"} 중 하나다`);
      if (isAsset(r)) {
        if (r.path !== undefined && r.path !== null) fail(`${j.name || "(이름 없음)"}: refs[${i}] 에 path 와 asset 을 같이 적었다 — 하나만`);
        const id = String(r.asset).trim();
        if (!ASSET_ID.test(id)) fail(`${j.name || "(이름 없음)"}: refs[${i}].asset "${id.slice(0, 80)}" 은 BytePlus 에셋 ID 모양이 아니다 — 예: "asset-20260410114236-8cdfz" 또는 "asset://asset-20260410114236-8cdfz"`);
        if (!ASSET_TYPE[r.type]) fail(`${j.name || "(이름 없음)"}: 에셋 ${id} 의 type 이 ${JSON.stringify(r.type ?? null)} — "image" · "video" · "audio" 중 하나로 적는다(모르면 사용자에게 물을 것)`);
        r.asset = id;   // 앱에 주소 그대로 — 파일이 아니라 있는지 보지 않는다
        continue;
      }
      if (looksAsset(r.path)) fail(`${j.name || "(이름 없음)"}: ${ASSET_FORM(r.path)}`);
      if (!r?.path || !fs.existsSync(r.path) || !fs.statSync(r.path).isFile()) fail(`레퍼런스 파일이 없음: ${r?.path}`);
      r.path = path.resolve(r.path);   // 앱 서버는 자기 폴더 기준으로 읽으므로 절대 경로로
    }
    // 첫 · 끝 프레임은 first_frame 을 먼저 — 옛 앱(~26.11.1802)은 role 보다 순서로 첫 프레임을 정한다(거꾸로면 영상도 거꾸로, 앱 실측 11/24)
    const fi = j.refs.findIndex((r) => r.role === "first_frame"), li = j.refs.findIndex((r) => r.role === "last_frame");
    if (li >= 0 && fi > li) j.refs.splice(li, 0, ...j.refs.splice(fi, 1));
  }
  // 작업 폴더(사용자가 알려 준 프로젝트 폴더) — 영상을 씬·컷(또는 에셋 종류) 폴더에 놓는다. 자리를 못 정한 작업이 있으면 보내기 전에 멈춘다.
  const WORKDIR = spec.work ? path.resolve(String(spec.work)) : "";
  if (WORKDIR && path.resolve(path.dirname(file)).toLowerCase() === layoutOf(WORKDIR).prompts.toLowerCase()) {
    log("  참고: jobs.json 은 프롬프트 폴더(05_prompts) 밖에 둘 것 — 이 폴더의 .json 은 모두 보낸 프롬프트로 읽혀, 보내지 않은 초안도 작업 페이지 · 북에 섞인다");
  }
  if (WORKDIR) {
    if (!fs.existsSync(WORKDIR)) fail(`작업 폴더가 없다: ${WORKDIR} — 사용자가 알려 준 프로젝트 폴더인지 확인할 것`);
    const probs = jobs.map((j) => [j, placeOf(spec, j, WORKDIR)]).filter(([, p]) => typeof p === "string");
    if (probs.length) fail(`결과를 놓을 자리를 정할 것 (작업 폴더 ${WORKDIR}):\n${probs.map(([j, p]) => `  - ${j.name || "(이름 없음)"}: ${p}`).join("\n")}`);
    const setFile = layoutOf(WORKDIR).settings;
    if (spec.code && readJsonSafe(setFile).code !== String(spec.code).trim()) {
      fs.mkdirSync(path.dirname(setFile), { recursive: true });
      fs.writeFileSync(setFile, JSON.stringify({ ...readJsonSafe(setFile), code: String(spec.code).trim() }, null, 2));
    }
  }

  // 1) 앱 상태 — 설명서가 그대로인지, 켜져 있는지, 프로젝트·과금이 골라져 있는지, 작성 칸이 있는지
  let s = await appStatus(spec.manual);
  if (!s.screenAlive) fail("시댄스 서버는 켜져 있지만 앱 화면이 응답하지 않는다 — 앱 창이 열려 있는지 확인해 달라고 할 것");
  if (s.manualStale) await staleStop(s.notice || "앱이 업데이트됐다");
  rememberManual(spec.manual);   // 이 버전으로 점검했다 — 이어서 본편 · 재생성(--do)할 때 설명서를 다시 읽으라고 멈추지 않게(12/25)
  // 새 앱(26.10.2002~, features "send-any-project"): 열린 프로젝트를 바꾸지 않고 지정한 프로젝트(projectId)로 보낸다 — 작성 칸·설정·
  // 레퍼런스 칸도 그대로, 카드만 그 프로젝트에 생긴다(사용자 10/20 "탭 이동 없이"). 과금('프로젝트 코드')은 앱 전체에 하나고(26.10.2004~),
  // 코드가 없거나 확인 카드와 다르면 보내지 않고 사람에게 묻는다((가) 과금은 사람만).
  const anyProject = (s.features || []).includes("send-any-project");
  // 에셋 ID 레퍼런스는 26.11.2601~(features asset_refs) — 옛 앱은 { asset } 을 "path 칸이 없다" 로 거절한다
  const assetJobs = jobs.filter((j) => j.refs.some(isAsset));
  if (assetJobs.length && !(s.features || []).includes("asset_refs")) {
    fail(`에셋 ID 레퍼런스(${assetJobs.map((j) => j.name || "(이름 없음)").join(", ")})는 시댄스 26.11.2601 부터 받는다 — 이 PC 앱은 그 전 판이다. ` +
      "사용자에게 앱을 껐다 켜 업데이트해 달라고 할 것(그 전엔 그 그림 · 영상 파일을 경로로)");
  }
  let target = null;   // { id, name, group, billing: { name, id } | null, allowedModels, fourK }
  if (anyProject) {
    let list = [];
    try {
      const pl = await sendCommand(spec.manual, "projects.list", {});
      list = Array.isArray(pl) ? pl : pl?.projects || [];
    } catch (e) {
      if (e instanceof Stop && e.quiet) throw e;
      fail(`시댄스 프로젝트 목록을 못 읽음 — ${e.message}`);
    }
    if (spec.projectId) {
      target = list.find((p) => p.id === spec.projectId);
      if (!target) fail(`시댄스에 id "${spec.projectId}" 프로젝트가 없다(지웠거나 다른 PC) — 사이드바 이름으로 다시 찾을 것`);
    } else if (spec.project) {
      const same = list.filter((p) => p.name === spec.project);
      if (!same.length) {
        fail(`시댄스 사이드바에 "${spec.project}" 프로젝트가 없다 — 이 스크립트 --choices 명단에서 사용자에게 물을 것. 사용자가 "만들어"라고 하면 ` +
          `--do project.create 에 {"name","group","open":false} (화면은 안 바뀐다 — 과금은 앱 전체에 하나라 새로 고를 것 없다)`);
      }
      if (same.length > 1) {
        fail(`"${spec.project}" 프로젝트가 ${same.length}개다(${same.map((p) => `그룹 "${p.group || "없음"}" — id ${p.id}`).join(" · ")}) — 어느 쪽인지 사용자에게 묻고 ` +
          `jobs.json 에 "projectId" 를 적을 것`);
      }
      target = same[0];
    } else {
      target = list.find((p) => p.current) || null;
      if (!target) fail("보낼 프로젝트가 없다 — jobs.json 에 \"project\"(사이드바 이름)를 적을 것. 모르면 이 스크립트 --choices 명단에서 사용자에게 물을 것");
      log(`  참고: jobs.json 에 "project" 가 없어 지금 열린 "${target.name}" 으로 보낸다 — 이 작업용 프로젝트가 따로 있으면 "project" 에 적을 것`);
    }
    if (!target.billing?.name) {
      fail("시댄스에 프로젝트 코드(과금)가 안 골라져 있다 — 사용자에게 시댄스 설정 패널 맨 위 '프로젝트 코드'를 골라 달라고 할 것" +
        "(26.10.2004~ 앱 전체에 하나 · 에이전트가 고르지 않는다). 고른 뒤 dry-run 을 다시 돌려 확인 카드에 그 코드를 보여 준다");
    }
    if (spec.billing && spec.billing !== target.billing.name) {
      fail(`"${target.name}" 프로젝트의 프로젝트 코드는 "${target.billing.name}" — 확인한 "${spec.billing}" 와 다르다. 보내지 않는다 — 사용자에게 어느 쪽인지 확인할 것`);
    }
  }
  // 옛 앱: 사용자가 이 작업용으로 만들어 둔 프로젝트(jobs.json "project")가 안 열려 있으면 연다 — 사이드바 클릭과 같은 앱 명령(project.open).
  // 연 뒤에도 확인 카드의 과금(billing)과 같은지 본다.
  // (10/15 사용자 "프로젝트 세팅이랑 과금 다 정해 주고 탭도 만들어 줬는데 항상 클릭해 줘야 하는 이유는?")
  if (!anyProject && spec.project && spec.project !== s.project) {
    const before = s.project || "없음";
    let names = null;
    try {
      const pl = await sendCommand(spec.manual, "projects.list", {});
      names = (Array.isArray(pl) ? pl : pl?.projects || []).map((p) => p.name);
    } catch (e) {
      if (e instanceof Stop && e.quiet) throw e;   // 앱이 업데이트됨 — 새 설명서를 이미 보여 줬다
      fail(`앱에 열린 프로젝트는 "${before}" — 확인한 "${spec.project}" 와 다르다. 프로젝트를 열어 주는 명령을 못 썼다(${e.message}) — ` +
        `앱이 26.10.305 전이면 사용자가 앱에서 "${spec.project}" 를 열게 할 것`);
    }
    if (!names.includes(spec.project)) fail(`시댄스 사이드바에 "${spec.project}" 프로젝트가 없다 — 이름을 사이드바 그대로 적거나, 새로 만들지 사용자에게 물을 것(지침 6단계 작업 정리)`);
    await sendCommand(spec.manual, "project.open", { project: spec.project });
    s = await appStatus(spec.manual);
    if (s.project !== spec.project) fail(`"${spec.project}" 를 열지 못했다(지금 "${s.project || "없음"}") — 앱 화면을 확인해 달라고 할 것`);
    log(`시댄스에서 "${spec.project}" 프로젝트를 열었다 — 사이드바 클릭과 같음(그전 화면 "${before}")`);
  }
  if (!anyProject) {
    if (!s.project) fail("앱에 열린 프로젝트가 없다 — jobs.json 에 \"project\"(사이드바 이름)를 적으면 스크립트가 연다. 모르면 사용자에게 물을 것");
    if (!s.billing) fail(`시댄스에 과금 프로젝트가 안 골라져 있다 — 사용자에게 앱 설정 패널 맨 위 "프로젝트" 드롭다운에서 골라 달라고 할 것(에이전트가 고르지 않는다)`);
    if (spec.billing && spec.billing !== s.billing) fail(`"${s.project}" 의 과금 프로젝트는 "${s.billing}" — 확인한 "${spec.billing}" 와 다르다. 사용자에게 확인할 것`);
  }
  const project = anyProject ? target.name : spec.project || s.project;
  const billing = anyProject ? target.billing.name : spec.billing || s.billing;
  // 카드에 보여 준 과금 · 프로젝트를 적어 둬야 카드와 보내기 사이에 바뀐 걸 잡는다(안 적으면 그때의 값으로 대조해 그냥 통과한다 — 나노바나나와 같은 규칙)
  if (!DRY && !spec.billing) fail(`jobs.json 에 "billing" 이 없다 — 보내지 않았다. 확인 카드에 보여 준 코드를 그대로 적을 것: "billing": "${billing}"`);
  if (!DRY && !spec.project && !spec.projectId) fail(`jobs.json 에 "project" 가 없다 — 보내지 않았다. 확인 카드에 보여 준 프로젝트를 그대로 적을 것: "project": "${project}"`);
  const allowedModels = anyProject ? target.allowedModels : s.allowedModels;
  // 권한을 묻는 4K(설명서 fourKNeedsGrant — 26.11.1801~ 2.5)를 이 과금 코드로 쓸 수 있나. 못 읽으면 undefined → 막는다
  const fourK = grant4k(anyProject ? target : s);
  log(`프로젝트 "${project}" · 과금 "${billing}" 로 ${jobs.length}건 ${DRY ? "보낼 예정 (dry-run — 아무것도 안 보냄)" : "보냄"} · 설명서 ${spec.manual}` +
    `${anyProject && project !== s.project ? ` — 열린 프로젝트("${s.project || "없음"}")는 그대로 둔다` : ""}`);
  if (Array.isArray(allowedModels)) log(`  이 프로젝트 코드로 쓸 수 있는 모델: ${allowedModels.join(", ") || "(없음)"}`);
  if (!anyProject && s.composer === false) log("  참고: 앱이 갤러리 화면이다 — 채팅 화면으로 돌아와야 받는다");
  if (s.billingReady === false) log("  참고: 앱이 프로젝트 코드 목록(시트)을 아직 못 받아 요청을 가져가지 못한다 — 앱의 인터넷 · 시트 연결을 확인할 것(10분 안에 못 받으면 취소된다)");
  if (s.pending) log(`  참고: 앱이 아직 받지 않은 요청이 ${s.pending}건 있다`);

  // 설정 키는 설명서에서 읽는다 — 앱에 새 설정이 생기면 그대로 넘어간다.
  const manual = await readManual();
  const keys = Object.keys(manual.manual?.settings || {});
  if (!keys.length) fail("설명서에 설정 키가 없다 — 앱을 다시 켜 볼 것");
  const settingsOf = (j) => {
    const out = {};
    for (const k of keys) { const v = j[k] ?? defaults[k]; if (v !== undefined && v !== null) out[k] = v; }
    return out;
  };
  // 앱의 모델 표(설명서) — 이 PC 앱이 받는 값. 모델이 늘어도 이 스크립트를 안 고친다. 못 읽는 옛 앱이면 모델 · 개수만 필수
  const modelsTable = Array.isArray(manual.manual?.models) ? manual.manual.models : [];
  const modelOf = (j) => modelsTable.find((m) => m.id === settingsOf(j).model);
  for (const m of modelsTable) if (m?.draft?.resolution) DRAFT_RES.set(m.id, String(m.draft.resolution));   // 초안 해상도는 설명서대로(2.6 은 480p 가 없다)
  const modeInfo = (j) => modelOf(j)?.modes?.find((m) => m.id === settingsOf(j).mode);
  const gated4k = modelsTable.filter((m) => m.fourKNeedsGrant).map((m) => m.name || m.id);
  if (gated4k.length) log(`  ${gated4k.join(" · ")} 의 4K: ${fourK === true ? "이 과금 코드로 됨" : "이 과금 코드로 안 됨(4K 만 막힌다 — 모델과 다른 해상도는 된다. 크레딧 시트의 4K 허용 칸이 꺼짐)"}`);
  // 본편 해상도 — 초안을 고른 뒤 card.final 로 올릴 해상도(앱엔 안 보낸다). 안 적으면 1080p
  const finalRes = (j) => { const v = j.final ?? defaults.final; return v === undefined || v === null || v === "" ? undefined : String(v).toLowerCase(); };
  // 이 작업이 권한을 묻는 4K 를 쓰나 — 바로 4K 이거나, 초안 → 4K 본편
  const wants4k = (j) => { const st = settingsOf(j); return Boolean(modelOf(j)?.fourKNeedsGrant) && String(st.draft === true ? finalRes(j) : st.resolution) === "4k"; };
  // 앱에 보내는 값 — 마지막 프레임은 고를 일이 드물어 안 적으면 끈 채로 적어 보낸다(프로젝트에 켜 둔 값이 남아 있으면 오디오까지 꺼진다)
  const finalOf = (j) => {
    const st = settingsOf(j);
    if (keys.includes("return_last_frame") && st.return_last_frame === undefined) st.return_last_frame = false;
    return st;
  };
  // 카드 줄 — 앱이 실제로 쓰는 값으로 바꿔 보여 준다(초안은 설명서의 초안 해상도 — 2.5 는 480p, 모드가 고정한 비율 · 길이, 마지막 프레임을 켜면 무음)
  const shownOf = (j) => {
    const st = settingsOf(j), mo = modeInfo(j), m = modelOf(j);
    const shown = { ...st };
    if (st.draft === true) shown.resolution = `${draftRes(st.model)}(초안)`;
    // 본편 해상도를 고를 수 있는 앱(26.11.1801~)이면 어느 쪽으로 올릴지 카드 줄에 — 안 적으면 1080p
    if (st.draft === true && (m?.draft?.finals?.length > 1 || finalRes(j))) shown["본편"] = finalRes(j) === "4k" ? "4K" : finalRes(j) || m?.draft?.final || "1080p";
    if (mo?.ratioLocked) shown.ratio = "adaptive(입력 기준)";
    if (mo?.durationLocked) shown.duration = "자동(입력 기준)";
    // 시댄스만 — HappyWan(알리바바)은 소리와 마지막 프레임을 같이 받는다(앱 설명서 26.12.801)
    if (st.return_last_frame === true && st.generate_audio !== false && m?.provider !== "alibaba") shown.generate_audio = "false(마지막 프레임을 켜면 무음)";
    // 2.5 이후 세대에서 초안이 없는 모델(2.6 · Flash — 앱 26.12.2001 설명서 draft 없음)도 — 2.5 처럼 초안으로 보는 줄 알지 않게
    if (m?.provider === "alibaba" || m?.provider === "minimax" || KLING(st.model) || (m && !m.draft && (SD25UP(st.model) || FLUXV(st.model) || MUSEV(st.model)))) shown["초안"] = "없음(바로 최종)";
    if (KLING(st.model) && klingGen(st.model).major === 3 && st.multi_shot === undefined && st.mode !== "edit_video") shown.multi_shot = "true(기본 — 컷을 스스로 나눔)";
    if (m?.provider === "gemini") {
      shown.generate_audio = "true(늘 들어감 — 못 끈다)";
      delete shown.mode;   // Omni 는 mode 를 쓰지 않는다
      if (["edit", "extend"].includes(st.omniTask)) shown.ratio = "원본 기준";
      if (st.omniTask === "edit") shown.duration = "원본 기준";
    }
    return Object.entries(shown).map(([k, v]) => `${k}=${v}`).join(" ");
  };
  const KINDS_OF = (j, kind) => j.refs.filter((r) => refKind(r) === kind).length;
  // 앱 설정은 과금만 따른다(사용자 11/6) — 안 적은 칸은 프로젝트에 남아 있는 값으로 나가, 같은 카드 줄이 480p 5초가 되기도 1080p 30초가 되기도 한다.
  // 틀린 값도 여기서 멈춘다 — 앱은 작업을 받을 때 하나씩 거절해, 뒤쪽 작업이 걸리면 앞 작업은 이미 나간 뒤다. 이미 보낸 작업은 보지 않는다(값을 적게 하면 키가 바뀌어 또 나간다)
  const OWN = new Set(["name", "prompt", "refs", "prompt_language", "user_format", "scene", "cut", "asset", "covers", "version", "key", "legacy", "nth", "same", "refSig", "final"]);
  // 넣는 파일 — 형식 · 용량 · 크기 · 길이. 앱은 작업을 하나씩 보며 거절해 뒤쪽이 걸리면 앞 작업은 이미 나간 뒤다. 한도는 앱 설명서(files · mediaShape · refSeconds)대로
  const fileProblems = (j) => (modelOf(j) ? refFileProblems(j.refs.filter((r) => !isAsset(r)), { m: modelOf(j), mo: modeInfo(j), files: manual.manual?.files, omniTask: settingsOf(j).omniTask }) : { stop: [], note: [] });
  // 앱이 거절하지 않고 바꾸거나 무시하는 값 — 막지 않고 카드 전에 알린다
  const settingNotes = (j) => {
    const st = settingsOf(j), m = modelOf(j), mo = modeInfo(j), n = [], p = String(j.prompt);
    if (!m) return n;
    const omni = m.provider === "gemini", set = (k) => st[k] !== undefined && st[k] !== "", ratioFixed = mo?.ratioLocked || (omni && ["edit", "extend"].includes(st.omniTask));
    if (ratioFixed && set("ratio") && String(st.ratio) !== "adaptive") n.push(`비율 ${st.ratio} 를 적었지만 이 모드는 넣은 그림 · 영상의 비율로 나온다 — 다른 비율이 필요하면 원본을 그 비율로 먼저 만든다`);
    if ((mo?.durationLocked || (omni && st.omniTask === "edit")) && set("duration") && Number(st.duration) !== -1) n.push(`길이 ${st.duration}초를 적었지만 편집은 원본 길이로 나온다 — 짧게 하려면 원본을 먼저 자른다`);
    if (/^image_to_video/.test(st.mode || "") && mo && !mo.ratioLocked && set("ratio") && String(st.ratio) !== "adaptive") n.push(`첫 프레임인데 비율을 ${st.ratio} 로 정했다 — 그림 비율이 다르면 잘릴 수 있다. 그림을 따르려면 adaptive`);
    if (KLING(st.model) && klingGen(st.model).major === 3) {
      if (!set("multi_shot") && st.mode !== "edit_video") n.push("multi_shot 을 안 적어 켠 채로 나간다 — 모델이 컷을 스스로 나눌 수 있다. 한 컷이면 false(레퍼런스 영상이 있으면 못 끈다)");
      if (st.mode === "edit_video" && st.audio_mode !== "original") n.push("클링 편집에서 audio_mode 가 original 이 아니면 결과에 소리가 없다 — 원본 소리를 살리려면 original");
      if (st.mode === "edit_video") n.push("클링 편집은 duration 을 그대로 보낸다 — 원본 길이(3~15초 정수)에 맞춘다");
    }
    const near = [...new Set([...p.matchAll(/\[\s*(?:image|video|audio)\s*#?\d+\s*\]/gi)].map((x) => x[0]).filter((t) => !/^\[(?:Image|Video|Audio) \d+\]$/.test(t)))];
    if (near.length) n.push(`${near.join(" · ")} 는 앱이 레퍼런스 표기로 못 알아본다 — 대문자 · 한 칸 띄움 그대로 [Image 1] 꼴로`);
    if (["multimodal_reference", "reference_to_video"].includes(omni ? st.omniTask : st.mode)) {
      const miss = ["Image", "Video", "Audio"].flatMap((k) => Array.from({ length: KINDS_OF(j, k) }, (_, i) => `[${k} ${i + 1}]`).filter((t) => !p.includes(t) && !(m.provider === "minimax" && p.includes(`<${k === "Image" ? "Picture" : k} ${/\d+/.exec(t)[0]}>`))));
      if (miss.length) n.push(`넣었는데 본문에서 안 부른 레퍼런스 — ${miss.join(" ")}. 무엇을 가져올지 한 줄씩 쓰거나 뺀다(안 부르면 무시되거나 엉뚱하게 섞인다)`);
    }
    return n;
  };
  const settingProblems = (j) => {
    const st = settingsOf(j), out = [];
    const blank = (k) => keys.includes(k) && (st[k] === undefined || st[k] === "");
    const need = (k, why = "") => { if (blank(k)) out.push(`${k} 를 안 적었다 — 앱 설정을 따르지 않는다${why ? `. ${why}` : ""}`); };
    const allowed = (k, list) => { if (!blank(k) && st[k] !== undefined && list && !list.map(String).includes(String(st[k]))) out.push(`${st.model} 에 안 맞는 ${k} ${st[k]} — 고를 수 있는 값: ${list.join(", ") || "(없음)"}`); };
    for (const k of Object.keys({ ...defaults, ...j })) if (!keys.includes(k) && !OWN.has(k) && (j[k] ?? defaults[k]) != null) { const as = { count: "output_count", audio: "generate_audio", aspect: "ratio" }[k]; out.push(`${k} 는 앱이 받지 않는 칸이다 — ${as && keys.includes(as) ? `시댄스는 ${as} 로 적는다` : "빼거나 프롬프트로(설명서 '설정 키')"}`); }
    need("model");
    if (!st.model) return out;
    if (Array.isArray(allowedModels) && allowedModels.length && !allowedModels.includes(st.model)) out.push(`모델 ${st.model} 은 이 과금 프로젝트에 권한이 없다 — 앱이 막는다. 다른 모델을 사용자에게 물을 것(쓸 수 있는 모델: ${allowedModels.join(", ")})`);
    need("output_count", "한 번에 몇 개인지 적을 것");
    if (!modelsTable.length) return out;
    const m = modelOf(j);
    if (!m) { out.push(`앱에 없는 모델 ${st.model} — 있는 모델: ${modelsTable.map((x) => x.id).join(", ")}`); return out; }
    const omni = m.provider === "gemini", hwModel = m.provider === "alibaba";
    const mo = modeInfo(j);
    if (omni && j.refs.some(isAsset)) out.push("Gemini Omni 는 BytePlus 에셋 ID 레퍼런스를 받지 않는다 — 그 그림 · 영상 파일을 경로로");
    if (hwModel && j.refs.some(isAsset)) out.push("HappyWan 은 BytePlus 에셋 ID 레퍼런스를 받지 않는다(앱도 거절) — 그 그림 · 영상 파일을 경로로(실사 얼굴 인증 없이 원본 그대로 나간다)");
    // MiniMax(H3 · 앱 MiniMax 판, 12/14) — 에셋 ID 없음 · 프롬프트 7000자(앱이 [Image N] 을 reference image N 으로 바꾼 뒤 길이)
    if (m.provider === "minimax") {
      if (j.refs.some(isAsset)) out.push("MiniMax 는 BytePlus 에셋 ID 레퍼런스를 받지 않는다(앱도 거절) — 그 그림 · 영상 파일을 경로로(실사 얼굴 인증 없이 원본 그대로 나간다)");
      const sent = String(j.prompt).replace(/\[(Image|Video|Audio) (\d+)\]/g, (_, k, n) => `reference ${k.toLowerCase()} ${n}`).replace(/\[Start Frame\]/g, "the first frame").replace(/\[End Frame\]/g, "the last frame");
      if (sent.length > 7000) out.push(`MiniMax 프롬프트는 7,000자까지다(앱이 레퍼런스 표기를 바꾼 뒤 ${sent.length.toLocaleString()}자) — 줄일 것`);
    }
    // FLUX Video · Muse Video(12/25 — 앱 26.12.2501 agent-inbox · flux.ts · meta.ts) — 앱이 거절하는 것만. 나머지 한도(길이 · 비율 · 종류마다 개수)는 앱 설명서의 표로 위아래에서 본다
    if (FLUXV(st.model) || MUSEV(st.model)) {
      const who = FLUXV(st.model) ? "FLUX Video" : "Muse Video";
      if (j.refs.some(isAsset)) out.push(`${who} 는 BytePlus 에셋 ID 레퍼런스를 받지 않는다 — 그 그림 · 영상 파일을 경로로`);
      if (/^flux-3\.1-/i.test(st.model) && !m.refTotalMax && j.refs.length > 8) out.push(`FLUX 3.1 Video 레퍼런스는 그림 · 영상 · 소리 합쳐 8개까지다(지금 ${j.refs.length}개 · 공식)`);
      // 없는 모드 — 무엇으로 대신하는지까지(앱은 이 모델에 없는 모드라고만 한다)
      const frames = /^image_to_video/.test(st.mode || ""), noMode = !(m.modes || []).some((x) => x.id === st.mode);
      if (noMode && MUSEV(st.model) && frames) out.push("Muse Video 에는 첫 · 끝 프레임 모드가 없다 — mode 를 multimodal_reference 로 하고 그림을 role 없이 넣은 뒤 본문에 'The shot opens on [Image 1].' 처럼 적는다(seedance-prompting 18절). 화소까지 같은 첫 장면이면 FLUX 3.1 이나 시댄스로");
      else if (noMode && FLUXV(st.model) && (frames || st.mode === "extend_video")) out.push(`FLUX 3.1 Video 에는 ${frames ? "끝 프레임" : "연장"}이 없다 — ${frames ? "첫 프레임만(image_to_video_first) 되거나 시댄스 첫 · 끝 프레임으로" : "시댄스 · 해피완 · Muse 의 연장으로"}`);
      // 편집 길이는 원본(앱이 맞춰 적는다) · 소리는 끌 수 없다 — 다른 값을 적으면 앱이 거절한다
      if (mo?.durationLocked && st.duration !== undefined && st.duration !== "" && Number(st.duration) !== -1) out.push(`${who} 편집은 길이를 정할 수 없다 — 원본 길이를 따른다. duration 을 빼거나 -1 로 적을 것(앱도 거절)`);
      if (st.generate_audio === false) out.push(`${who} 는 소리가 늘 들어간다 — generate_audio 를 true 로 적고, 무음이 필요하면 받은 뒤 소리를 지운다(앱도 거절)`);
    }
    // Kling(4.0 · 4.0 Flash, 12/15 — 앱 클링 판 전) — 프롬프트 한도 8,000토큰을 공식은 글자로 잰다: 영어(ASCII) 글자 / 26000 + 그 밖 글자 / 11000 <= 1(공식 kling-video 10.1).
    // HDR 은 1080p · 4K 에서만(720p 는 SDR). 설정 칸 이름은 앱이 정한다 — 공식 이름 dynamic_range 와 hdr(참/거짓) 둘 다 본다
    if (KLING(st.model)) {
      if (j.refs.some(isAsset)) out.push("클링은 BytePlus 에셋 ID 레퍼런스를 받지 않는다 — 그 그림 · 영상 파일을 경로로");
      // 세대마다 한도가 다르다(공식 API 문서 12/15): 4.0 · Flash 8,000토큰(글자 비율), 3.0 · 3.0 Omni 3,072자(2,500자 권장), O1 · 2.x 2,500자. 4.5 Preview 는 16,000토큰 — 영어 52,000 · 그 밖 22,000 글자 비율(API 문서 12/30)
      const chars = [...String(j.prompt)], en = chars.filter((c) => c.charCodeAt(0) < 128).length, g = klingGen(st.model);
      if (g.major === 4 && (g.minor === 0 || g.minor === 5)) {
        const v45 = g.minor === 5, load = (en / 26000 + (chars.length - en) / 11000) / (v45 ? 2 : 1);
        if (load > 1) out.push(`클링${v45 ? " 4.5" : ""} 프롬프트가 한도(${v45 ? "16,000토큰 — 영어 글자/52,000 + 그 밖 글자/22,000" : "8,000토큰 — 영어 글자/26,000 + 그 밖 글자/11,000"} ≤ 1)를 넘는다(지금 ${load.toFixed(2)}) — 줄일 것`);
      } else if (g.major === 3 && !g.o1 && chars.length > 3072) out.push(`클링 3.0 프롬프트는 3,072자까지다(2,500자 이하 권장, 지금 ${chars.length.toLocaleString()}자) — 줄일 것`);
      else if ((g.o1 || (g.major > 0 && g.major < 3)) && chars.length > 2500) out.push(`클링 ${g.o1 ? "O1" : `${g.major}.${g.minor}`} 프롬프트는 2,500자까지다(지금 ${chars.length.toLocaleString()}자) — 줄일 것`);
      // 3.0 · 3.0 Omni 의 소리 · 멀티샷(앱 src/lib/kling.ts 규칙, 12/25) — 앱도 거절하지만 확인 카드 앞에서 먼저 알린다
      if (g.major === 3 && !g.o1) {
        const hasVideo = st.mode === "multimodal_reference" && j.refs.some((r) => KINDS.Video.test(r.path || "")), isEdit = st.mode === "edit_video";
        const am = st.audio_mode !== undefined && st.audio_mode !== "" ? String(st.audio_mode) : st.generate_audio === true ? "native" : "off";
        const can = isEdit ? ["off", "original"] : hasVideo ? ["off"] : ["off", "native"];
        if (!can.includes(am)) out.push(`클링 3.0 ${isEdit ? "편집은 새 소리를 못 만든다" : hasVideo ? "은 레퍼런스 영상이 있으면 소리를 못 만든다" : "의 소리는 켬 · 끔뿐이다"} — ${can.map((x) => `audio_mode "${x}"`).join(" 또는 ")} 로`);
        if (st.multi_shot !== undefined && typeof st.multi_shot !== "boolean") out.push("multi_shot 은 true / false 다(따옴표 없이)");
        else if (isEdit && st.multi_shot === true) out.push("클링 3.0 편집은 멀티샷이 안 된다 — multi_shot 을 뺄 것");
        else if (hasVideo && st.multi_shot === false) out.push("클링 3.0 은 레퍼런스 영상이 있으면 멀티샷을 끌 수 없다 — multi_shot 을 뺄 것");
      }
      // 3.0 은 HDR 칸이 없고(앱이 거절), 글→영상 · 레퍼런스 비율이 셋뿐이다 — 다른 비율은 앱이 말없이 16:9 로 바꿔 보내 그대로 과금된다(앱 코드 전수 대조 12/25)
      if (g.major === 3 && !g.o1) {
        if (st.dynamic_range !== undefined && st.dynamic_range !== "") out.push(`${st.model} 에는 HDR 칸(dynamic_range)이 없다 — 뺄 것(앱도 거절)`);
        if (["text_to_video", "multimodal_reference"].includes(st.mode) && st.ratio && !KLING3_RATIOS.includes(String(st.ratio))) out.push(`클링 3.0 비율은 ${KLING3_RATIOS.join(" · ")} 뿐이다(지금 ${st.ratio}) — 앱은 거절하지 않고 16:9 로 바꿔 보낸다`);
        if (KINDS_OF(j, "Video") && KINDS_OF(j, "Image") > 4) out.push(`클링 3.0 Omni 는 영상이 있으면 사진 4장까지다(지금 ${KINDS_OF(j, "Image")}장) — 사진을 줄일 것`);
      }
      // 3.0 여러 컷 — "shot 1, 4, 장면; shot 2, 6, 장면;"(공식: 1~6컷 · 컷마다 1초 이상 · 합 = 길이 · 컷마다 512자). 앱은 안 본다
      if (g.major === 3 && !g.o1) {
        const cuts = [...String(j.prompt).matchAll(/\bshot\s+\d+\s*,\s*(\d+(?:\.\d+)?)\s*,\s*([^;]*)/gi)].map((x) => ({ sec: +x[1], len: x[2].trim().length }));
        const total = +cuts.reduce((a, x) => a + x.sec, 0).toFixed(2);
        if (cuts.length > 6) out.push(`클링 컷은 6개까지다(지금 ${cuts.length}개)`);
        if (cuts.length && Number(st.duration) > 0 && total !== Number(st.duration)) out.push(`클링 컷 길이의 합이 ${total}초인데 duration 은 ${st.duration}초다 — 둘을 맞출 것(공식)`);
        if (cuts.some((x) => x.sec < 1)) out.push("클링 컷은 하나에 1초 이상이다");
        if (cuts.some((x) => x.len > 512)) out.push(`클링 컷 설명은 하나에 512자까지다(가장 긴 컷 ${Math.max(...cuts.map((x) => x.len))}자)`);
        if (cuts.length > 1 && st.multi_shot === false) out.push("컷을 나눠 적었는데 multi_shot 이 false 다 — 그러면 컷이 나뉘지 않는다. true 로 하거나 한 컷으로 쓴다");
      }
      const hdrOn = String(st.dynamic_range ?? "").toLowerCase() === "hdr" || st.hdr === true;
      if (g.major !== 3 && hdrOn && !/^(1080p|4k)$/i.test(String(st.resolution ?? ""))) out.push(`HDR 은 1080p · 4K 에서만 된다(지금 ${st.resolution || "해상도 없음"}) — 해상도를 올리거나 HDR 을 끈다`);
    }
    else for (const k of ["audio_mode", "multi_shot"]) if (st[k] !== undefined && st[k] !== "") out.push(`${k} 는 클링에만 있는 칸이다(지금 ${st.model}) — 뺄 것(앱도 거절)${k === "audio_mode" && !omni ? ". 소리는 generate_audio 로" : ""}`);
    // 시댄스 한도(길이 · 레퍼런스 수)를 넘는 작업 — 이 과금 코드에 HappyWan 계열이 있고 그쪽 한도 안이면 그걸로 된다고 같이 알린다
    // (사용자 12/8 "기본은 시댄스 초안 · 30초 넘는 영상처럼 해피완 장점이 부각될 곳에"). 모델을 바꾸는 건 사용자에게 물은 뒤.
    // 기본은 시댄스 — 같은 계열의 다른 모델(예: 2.0 → 2.5)로 되면 그것을 먼저 말하고, 시댄스로 안 될 때만 HappyWan.
    // BytePlus 에셋 ID 가 든 작업은 HappyWan 으로도 안 되므로 권하지 않는다(검토 12/8). 4K 작업은 4K 가 있는 HappyWan(Prime, 앱 26.12.2001~)만.
    const rule4k = fourKRule(m), res4k = st.draft !== true && String(st.resolution ?? "").toLowerCase() === "4k", wants4kAny = res4k || finalRes(j) === "4k";
    const inTable = (x) => !Array.isArray(allowedModels) || !allowedModels.length || allowedModels.includes(x.id);
    const hwAlt = (fits) => {
      if (hwModel || omni) return "";
      const can = (x) => inTable(x) && fits(x);
      const sd = modelsTable.find((x) => x.provider === "byteplus" && x.id !== m.id && can(x));
      if (sd) return ` — 시댄스 ${sd.name || sd.id}(${sd.id})면 된다(이 과금 코드에 있음 — 바꿀지 사용자에게 묻는다)`;
      if (j.refs.some(isAsset)) return "";
      const hw = modelsTable.find((x) => x.provider === "alibaba" && can(x) && (!wants4kAny || fourKRule(x)));
      return hw ? ` — HappyWan 계열(${hw.id})이면 된다(이 과금 코드에 있음 · 초안 없이 바로 최종${wants4kAny ? " · 4K 는 mp4 만" : ""} · 기다림이 길다 · 프롬프트는 13절 틀로 — 바꿀지 사용자에게 묻는다)` : "";
    };
    // 권한 없는 4K — 권한 없이 4K 가 되는 모델(시댄스 2.0 → HappyWan Prime 순)이 이 과금 코드에 있고 길이 안이면 같이 알린다
    const alt4k = () => {
      if (omni || hwModel) return "";
      const d = Number(st.duration), fitsDur = (x) => !(Number.isInteger(d) && d > 0) || (d >= (x.duration?.min ?? 0) && d <= (x.duration?.max ?? Infinity));
      const free4k = (x) => (x.resolutions || []).some((r) => String(r).toLowerCase() === "4k") && !x.fourKNeedsGrant && inTable(x) && fitsDur(x);
      const sd = modelsTable.find((x) => x.provider === "byteplus" && x.id !== m.id && free4k(x));
      const hw0 = j.refs.some(isAsset) ? null : modelsTable.find((x) => x.provider === "alibaba" && fourKRule(x) && free4k(x));
      if (sd) return ` 4K 가 꼭 필요하면 ${sd.name || sd.id}(${sd.id}) 4K 는 권한 없이 된다(이 과금 코드에 있음 — 바꿀지 사용자에게 묻는다${hw0 ? ` · 그다음은 ${hw0.name || hw0.id}` : ""})`;
      if (j.refs.some(isAsset)) return "";
      const hw = modelsTable.find((x) => x.provider === "alibaba" && fourKRule(x) && free4k(x));
      return hw ? ` 4K 가 꼭 필요하면 ${hw.name || hw.id}(${hw.id}) 4K 는 권한 없이 된다(이 과금 코드에 있음 · 바로 최종 · mp4 만 · HDR 도 고를 수 있음 · 기다림이 길다 · 프롬프트는 13절 틀로 — 바꿀지 사용자에게 묻는다)` : "";
    };
    if (omni) { need("omniTask"); allowed("omniTask", (m.tasks || []).map((t) => t.id)); }
    else { need("mode"); allowed("mode", (m.modes || []).map((x) => x.id)); }
    if (m.draft) need("draft", "초안이면 true, 본편이면 false");
    else if (st.draft === true) out.push(`${st.model} 은 초안(draft)이 없다 — draft 를 빼고 resolution 을 적을 것`);
    // 초안이 없는 2.5 이후 세대(2.6 · Flash) · 해피완은 바로 최종으로 나간다 — 앱 시작값(720p)으로 흘러가지 않게, 사용자가 말 안 했으면 1080p(사용자 12/21 — 해피완은 4K 를 말하면 Prime 4K · 클링은 12/30)
    const noDraftHi = !m.draft && (SD25UP(st.model) || m.provider === "alibaba" || KLING(st.model)) && (m.resolutions || []).map(String).includes("1080p");
    if (st.draft !== true) { need("resolution", noDraftHi ? `초안이 없어 바로 최종으로 나간다 — 사용자가 해상도를 말하지 않았으면 1080p(사용자 ${KLING(st.model) ? "12/30" : "12/21"})` : ""); allowed("resolution", m.resolutions); }
    const fin = finalRes(j);
    if (fin !== undefined) {
      const finals = m.draft?.finals || (m.draft?.final ? [m.draft.final] : []);
      if (!m.draft) out.push(`${st.model} 은 초안 → 본편이 없다 — final 을 빼고 resolution 에 적을 것`);
      else if (st.draft !== true) out.push(`final(본편 해상도)은 초안(draft: true)일 때만 — 바로 최종이면 final 을 빼고 resolution 에 적을 것`);
      else if (!finals.map(String).includes(fin)) out.push(`본편 해상도 final 은 ${finals.join(" · ") || "(없음)"} 중 하나다(지금 ${fin})${fin === "4k" ? " — 이 앱엔 4K 본편이 없다(시댄스 26.11.1801~)" : ""}`);
    }
    // 권한을 묻는 4K — 바로 4K 든 초안 → 4K 본편이든 지금 과금 코드에 권한이 있어야 보낸다(초안부터 안 나간다 — 4K 로 못 올릴 초안에 돈을 쓰지 않게)
    if (wants4k(j) && fourK !== true) out.push(NO_4K(billing) + alt4k());
    // Omni 편집은 비율 · 길이, 연장은 비율을 원본에서 가져온다(앱이 지워 보낸다)
    // 비워도 되는 칸이어도 적은 값은 본다 — 앱은 작업 · 모드와 상관없이 검사해 거절한다
    if (!mo?.ratioLocked && !["edit", "extend"].includes(omni ? st.omniTask : "")) need("ratio");
    // 4K 전용 비율(HappyWan Prime 4K 의 DCI 17:9) — 그 모델 · 4K · 그 모드일 때만 더한다. 다른 데서 적으면 앱이 거절하므로 먼저 멈춘다
    const extraRatios = !omni && rule4k?.ratios && res4k && (rule4k.ratios.modes || []).includes(st.mode) ? rule4k.ratios.ratios : [];
    if (!omni && RATIO_4K_ONLY.includes(String(st.ratio)) && !extraRatios.includes(String(st.ratio))) {
      const has = modelsTable.filter((x) => fourKRule(x)?.ratios?.ratios?.includes(String(st.ratio)));
      const where = has.length ? `${has.map((x) => x.name || x.id).join(" · ")} 4K 의 ${(fourKRule(has[0]).ratios.modes || []).join(" · ")} 에서만 된다` : "이 앱의 어느 모델 · 모드에도 없다";
      out.push(`비율 ${st.ratio} 는 ${where}(지금 ${st.model} · ${st.resolution || "해상도 없음"} · ${st.mode || "모드 없음"}) — 앱도 거절한다. ` +
        "16:9(4K 면 UHD 3840×2160) 같은 비율로 정할 것");
    } else allowed("ratio", [...((omni ? manual.manual?.ratios?.omni : manual.manual?.ratios?.seedance) || []), ...extraRatios]);
    // HDR(클링 밖 — 앱 26.12.2001~ HappyWan Prime 4K 만). 앱도 거절하지만 보내기 전에 먼저 멈춘다. 클링 HDR 은 위 클링 점검이 본다
    if (!KLING(st.model) && st.dynamic_range !== undefined && st.dynamic_range !== "") {
      const dr = String(st.dynamic_range).toLowerCase();
      const hdrNames = modelsTable.filter((x) => fourKRule(x)?.hdr).map((x) => `${x.name || x.id} 4K`).join(" · ");
      if (!["sdr", "hdr"].includes(dr)) out.push(`dynamic_range 는 sdr(기본) · hdr 중 하나다(지금 ${st.dynamic_range})`);
      else if (dr === "sdr" && !rule4k?.hdr) out.push(`${st.model} 에는 dynamic_range 칸이 없다 — 뺄 것(안 적어도 SDR 이다 · 앱도 거절)`);
      else if (dr === "hdr" && !rule4k?.hdr) out.push(`${st.model} 에는 HDR 이 없다 — dynamic_range 를 뺄 것(HDR 은 ${hdrNames || "이 앱에 없음"} 만 — 앱도 거절)`);
      else if (dr === "hdr" && !res4k) out.push(`HDR 은 4K 에서만 된다(지금 ${st.resolution || "해상도 없음"}) — resolution 을 "4k" 로 하거나 dynamic_range 를 뺄 것(앱도 거절)`);
    }
    // 그 모드에서 adaptive 를 안 받는 모델(설명서 modes[].noAdaptive — MiniMax 글→영상, 앱 26.12.12~) — 앱이 거절한다
    if (mo?.noAdaptive && String(st.ratio) === "adaptive") out.push(`${st.model} 의 ${st.mode} 는 비율 adaptive 를 받지 않는다 — 16:9 처럼 정할 것(앱도 거절)`);
    if (!mo?.durationLocked && !(omni && st.omniTask === "edit")) need("duration");
    if (st.duration !== undefined && st.duration !== "") {
      const d = Number(st.duration), r = m.duration || {};
      if (!(d === -1 && (r.auto || mo?.durationLocked)) && !(Number.isInteger(d) && d >= r.min && d <= r.max)) out.push(`${st.model} 길이는 ${r.min}~${r.max}초${r.auto ? " 또는 -1(자동)" : ""}이다(지금 ${st.duration})` +
        (Number.isInteger(d) && d > r.max ? hwAlt((x) => d >= (x.duration?.min ?? Infinity) && d <= (x.duration?.max ?? 0)) : ""));
    }
    const oc = manual.manual?.outputCount || { min: 1, max: PER_REQUEST };
    if (!blank("output_count") && !(Number.isInteger(Number(st.output_count)) && Number(st.output_count) >= oc.min && Number(st.output_count) <= oc.max)) out.push(`개수는 ${oc.min}~${oc.max} 이다(지금 ${st.output_count})`);
    // 클링은 audio_mode(native · off · original)로도 적는다(앱 26.12.15~) — 그때는 generate_audio 를 안 적어도 된다
    if (!omni && (st.return_last_frame !== true || hwModel) && !(KLING(st.model) && st.audio_mode !== undefined && st.audio_mode !== "")) need("generate_audio", "소리를 낼지 true / false 로");
    if (omni && st.generate_audio === false) out.push("Omni 는 소리가 늘 들어간다 — generate_audio 칸을 뺄 것(앱은 이 값을 무시하고 소리를 넣는다). 무음이 필요하면 받은 뒤 소리를 지운다");
    if (!omni && !blank("generate_audio") && st.generate_audio !== undefined && typeof st.generate_audio !== "boolean") out.push("generate_audio 는 true / false 다(따옴표 없이)");
    if (st.draft !== undefined && typeof st.draft !== "boolean") out.push("draft 는 true / false 다(따옴표 없이)");
    if (st.return_last_frame === true && (omni || !mo?.returnLastFrame)) out.push("이 모드에서는 마지막 프레임을 따로 받을 수 없다 — return_last_frame 을 뺄 것");
    const formats = (m.outputFormats || []).map((f) => f.id);
    // 기본 형식은 모델마다 — 시댄스는 mov(편집용, 사용자 10/20), HappyWan 은 mp4(mov 는 ProRes 4444 편집 원본이라 1080p 30초 약 1GB · 사용자 12/13 · 앱 26.12.1301)
    if (formats.length) {
      need("output_format", hwModel ? "HappyWan 은 mp4 가 기본 — mov(ProRes 4444 편집용 원본, 1080p 30초 약 1GB)는 사용자가 mov · 편집용 원본을 콕 집어 말했을 때만"
        : "mov(편집용)가 기본, 사용자가 mp4 라고 했을 때만 mp4 — 작업을 시작할 때 한 번 물어 defaults 에 적는다(지침 3단계)");
      allowed("output_format", formats);
      // 4K 에서 형식이 좁아지는 모델(HappyWan Prime 4K 는 mp4 만 — 앱도 거절)
      if (res4k && rule4k?.formats?.length && st.output_format !== undefined && st.output_format !== "" && !rule4k.formats.includes(String(st.output_format)))
        out.push(`${m.name || st.model} 4K 는 ${rule4k.formats.join(" · ")} 로만 나온다(지금 ${st.output_format}) — output_format 을 ${rule4k.formats[0]} 로 할 것`);
    }
    else if (st.output_format !== undefined) out.push(`${st.model} 은 출력 형식을 고를 수 없다 — output_format 을 뺄 것`);
    // 모드와 안 맞는 첫 · 끝 프레임 표시는 앱이 조용히 무시한다 — 일반 레퍼런스로 나가거나 첫 프레임이 되어 그대로 과금된다
    const roles = j.refs.filter((r) => r.role).map((r) => r.role);
    // role 은 첫 · 끝 프레임 표시만 — 앱은 그 밖의 값(reference_image · 오타)을 확인 없이 받고 모드로 다시 정한다(12/3 앱 점검)
    const odd = [...new Set(roles.filter((r) => r !== "first_frame" && r !== "last_frame"))];
    if (odd.length) out.push(`refs 의 role(${odd.join(", ")})은 쓰지 않는 값이다 — role 은 first_frame · last_frame 만(레퍼런스는 role 없이 순서가 [Image N])`);
    const frameMode = omni ? st.omniTask === "image_to_video" : FRAME_MODES.includes(st.mode);
    if (roles.length && !frameMode) out.push(`refs 의 role(${roles.join(", ")})은 첫·끝 프레임 모드에서만 쓰인다 — 지금 ${omni ? st.omniTask : st.mode}. 모드를 바꾸거나 role 을 뺄 것`);
    if (frameMode && !omni && st.mode === "image_to_video_first" && roles.includes("last_frame")) out.push("첫 프레임 모드에 last_frame 을 넣었다 — 앱은 그 그림을 첫 프레임으로 쓴다. image_to_video_first_last 로 바꾸거나 first_frame 으로");
    if (omni && st.omniTask === "image_to_video" && roles.includes("last_frame") && !roles.includes("first_frame")) out.push("Omni 첫 프레임 작업에 last_frame 만 넣었다 — 앱은 그 그림을 첫 프레임으로 쓴다. first_frame 과 같이 두 장으로 하거나 role 을 first_frame 으로");
    if (frameMode && !omni && st.mode === "image_to_video_first_last" && roles.length && !(roles.includes("first_frame") && roles.includes("last_frame"))) out.push("첫·끝 프레임 모드는 first_frame 과 last_frame 을 하나씩 적는다");
    // 레퍼런스 수 — 엘리먼트 @{이름} 도 그림을 붙이므로 그림 수는 넘을 때만 본다
    // 모두 합친 한도(설명서 refTotalMax — MiniMax 12, 앱 26.12.12~) — 종류마다 한도 안이어도 합이 넘으면 앱이 거절한다
    if (m.refTotalMax && j.refs.length > m.refTotalMax) out.push(`${st.model} 레퍼런스는 이미지 · 영상 · 오디오 합쳐 ${m.refTotalMax}개까지다(지금 ${j.refs.length}개)`);
    const caps = omni ? (m.tasks || []).find((t) => t.id === st.omniTask)?.refs : mo?.refs;
    if (caps) for (const [kind, key] of [["Image", "image"], ["Video", "video"], ["Audio", "audio"]]) {
      if (KINDS_OF(j, kind) > (caps[key] ?? 0)) out.push(`이 ${omni ? "작업" : "모드"}는 ${kind} 레퍼런스 ${caps[key] ?? 0}개까지다(지금 ${KINDS_OF(j, kind)}개)` +
        hwAlt((x) => KINDS_OF(j, kind) <= ((x.modes || []).find((o) => o.id === st.mode)?.refs?.[key] ?? 0)));
    }
    // 엘리먼트 @{이름} 도 그림 칸을 쓴다 — 파일 그림과 합쳐 한도를 넘으면 앱이 막는다(library 는 아래에서 읽고, 이 점검은 그 뒤에 불린다)
    if (library && caps) {
      const el = mentions(j).map((n) => library.get(elementKey(n))).filter(Boolean).reduce((a, e) => a + (Number(e.images) || 0), 0), filesN = KINDS_OF(j, "Image");
      if (el && filesN + el > (caps.image ?? 0)) out.push(`그림이 모두 ${filesN + el}장이다(파일 ${filesN} + 엘리먼트 ${el}) — 이 모드는 ${caps.image ?? 0}장까지다. 파일을 줄이거나 엘리먼트 그림을 줄인다`);
    }
    if (hwModel && String(j.prompt).length > 25000) out.push(`HappyWan 프롬프트는 25,000자까지다(지금 ${String(j.prompt).length.toLocaleString()}자 · 공식) — 줄일 것`);
    out.push(...fileProblems(j).stop);
    // 꼭 있어야 하는 레퍼런스 — 앱이 그 작업에서 거절해, 뒤쪽 작업이면 앞 작업은 이미 나간 뒤다
    const least = { image_to_video_first: ["Image", 1], image_to_video_first_last: ["Image", 2], edit_video: ["Video", 1], extend_video: ["Video", 1], edit: ["Video", 1], extend: ["Video", 1], image_to_video: ["Image", 1], reference_to_video: ["Image", 1] }[omni ? st.omniTask : st.mode];
    const byName = /@\{[^}\n]+\}/.test(String(j.prompt));   // 엘리먼트 @{이름} 도 보낼 때 그림을 붙인다
    if (least && KINDS_OF(j, least[0]) < least[1] && !(byName && ["reference_to_video"].includes(st.omniTask))) out.push(`이 ${omni ? "작업" : "모드"}는 ${least[0]} 레퍼런스가 ${least[1]}개 필요하다(지금 ${KINDS_OF(j, least[0])}개)`);
    if (!omni && st.mode === "multimodal_reference" && !byName) {
      const n = { i: KINDS_OF(j, "Image"), v: KINDS_OF(j, "Video"), a: KINDS_OF(j, "Audio") };
      if (n.a && !n.i && !n.v && m.audioOnly === false) out.push(`${st.model} 은 오디오만으로는 못 만든다 — 그림이나 영상을 하나 이상 같이 넣을 것(오디오만으로 되는 건 ${modelsTable.filter((x) => x.audioOnly).map((x) => x.name || x.id).join(" · ") || "이 앱에 없음"})`);
      if (!n.a && !n.i && !n.v && !j.refs.length && (m.provider === "minimax" || KLING(st.model) || FLUXV(st.model) || MUSEV(st.model))) out.push("레퍼런스 모드인데 레퍼런스가 없다 — 넣거나 mode 를 text_to_video 로(앱도 거절)");
    }
    // Omni 1.2(앱 실측 규칙): 첫 · 끝 프레임 두 장이면 10초까지, 결과가 10초를 넘으면 참조 영상 1개, 편집 · 연장은 그림을 안 쓴다
    if (omni && /omni-1\.2/.test(st.model)) {
      const d = Number(st.duration);
      if (st.omniTask === "image_to_video" && KINDS_OF(j, "Image") >= 2 && d > 10) out.push(`첫 · 끝 프레임 두 장이면 10초까지다(지금 ${d}초) — 앱도 거절`);
      if (st.omniTask === "reference_to_video" && KINDS_OF(j, "Video") > 1 && d > 10) out.push(`결과가 10초를 넘으면 참조 영상은 1개까지다(지금 ${d}초 · ${KINDS_OF(j, "Video")}개) — 앱도 거절`);
      if (st.omniTask === "extend" && Number.isFinite(d) && (d < 3 || d > 10)) out.push(`Omni 연장은 한 번에 3~10초를 덧붙인다(지금 ${st.duration}) — 앱은 거절하지 않고 그 안으로 줄여 보낸다`);
    }
    return out;
  };
  // dry-run 에서 먼저 걸리게 — 확인 카드 전에 고친다
  // 사용자가 개인 스킬·자기 프롬프트·다른 형식을 주면(지침 0절) "user_format": true — 사내 쓰는 법 점검은 막지 않고 확인할 것으로만.
  // 앱·BytePlus 가 실패하는 것(표기·바인딩·레퍼런스 수·소수 초)은 그래도 멈춘다.
  const userFormat = (j) => Boolean(j.user_format ?? defaults.user_format ?? spec.user_format);
  const nameOf = (j) => j.name || "(이름 없음)";
  const lints = jobs.map((j) => lintPrompt(j, { mode: j.mode ?? defaults.mode, omniTask: j.omniTask ?? defaults.omniTask, lang: j.prompt_language ?? defaults.prompt_language, model: j.model ?? defaults.model, duration: Number(j.duration ?? defaults.duration) }));
  const problems = jobs.flatMap((j, i) => [...lints[i].hard, ...(userFormat(j) ? [] : lints[i].house)].map((p) => `${nameOf(j)}: ${p}`));
  // 여러 작업을 코드 틀로 찍어내면 목표 문장이 같아진다 — 프롬프트가 통째로 같은(일부러 다시 보내는) 경우와 사용자 형식은 빼고
  const goals = jobs.filter((j) => !userFormat(j)).map((j) => ({ p: String(j.prompt), g: (String(j.prompt).match(/【Generation Goal】([\s\S]*?)(?=【|$)/)?.[1] ?? blocksOf(j.prompt)["SCENE CONTEXT"] ?? "").trim() }));
  const same = goals.filter((x, i) => x.g && goals.some((y, k) => k !== i && y.g === x.g && y.p !== x.p));
  if (same.length) problems.push(`여러 작업의 목표 문장(【Generation Goal】·SCENE CONTEXT)이 똑같다(${same.length}건) — 장면마다 주 대상·주 사건을 그 장면 내용으로 쓴다(공통 문장을 끼워 넣지 않는다)`);
  // 시댄스 2.5 출력 형식은 mov 가 기본, 사용자가 mp4 라고 했을 때만 mp4(사용자 10/20) — 작업을 시작할 때 한 번 묻고 defaults 에 적는다. 점검은 settingProblems 에서
  if (modelsTable.length === 0 && keys.includes("output_format")) {
    for (const j of jobs.filter((x) => /seedance-2-5/.test(x.model ?? defaults.model ?? "") && settingsOf(x).output_format === undefined)) {
      problems.push(`${nameOf(j)}: output_format 이 없다 — 앱 설정을 따르지 않는다. 시댄스 2.5 는 mov(편집용)가 기본이고 사용자가 mp4 라고 했을 때만 mp4 — 작업을 시작할 때 한 번 물어 defaults 에 적는다(지침 3단계)`);
    }
  }
  // 레퍼런스는 넣을 때마다 따져 본다 — 가져올 것 · 같이 끌려올 것과 막는 법을 why 한 줄로(사용자 10/20 "생각 없이 넣지 말고")
  for (const j of jobs) {
    const miss = j.refs.filter((r) => !String(r.why ?? "").trim());
    if (!miss.length) continue;
    const msg = `레퍼런스 ${miss.map(refName).join(", ")} 에 넣는 이유(why)가 없다 — refs 를 {"path","why"}(에셋은 {"asset","type","why"}) 로 적는다: ` +
      `그 그림·영상에서 가져올 것, 같이 끌려올 수 있는 것(다른 인물·글자·구도·그림체, 영상이면 움직임·카메라·속도·컷 리듬)과 막는 법을 한 줄로. ` +
      `이유를 못 쓰면 빼고 글이나 엘리먼트 @{이름} 으로(seedance-prompting 2절)`;
    if (userFormat(j)) log(`  확인: ${nameOf(j)} — ${msg}`);
    else problems.push(`${nameOf(j)}: ${msg}`);
  }
  if (jobs.some(userFormat)) log(`  사용자 형식(user_format) ${jobs.filter(userFormat).length}건 — 사내 쓰는 법 점검은 막지 않고 아래 "확인할 것"으로만 보여 준다`);

  // 어셋 라이브러리 — 인물·장소·소품은 엘리먼트 @{이름} 이 기본(send-seedance 0단계). 지금 프로젝트에 연결된 컬렉션의 엘리먼트를
  // 보여 주고, 프롬프트의 @{이름} 이 거기 있는지 보내기 전에 본다(없으면 앱이 보낼 때 막는다). 프로젝트 하나에 컬렉션은 하나.
  const modeOf = (j) => j.mode ?? defaults.mode;
  // 앱과 같은 판정 — 레퍼런스 · 편집, 그리고 연장은 그 모드가 그림을 받는 모델(2.5)만. 이름은 대소문자 · 공백을 안 가린다(앱의 mentionKey)
  const omniJob = (j) => /^gemini-omni/.test(j.model ?? defaults.model ?? "");
  const elementMode = (j) => omniJob(j) ? (j.omniTask ?? defaults.omniTask) === "reference_to_video" : ["multimodal_reference", "edit_video"].includes(modeOf(j)) || (modeOf(j) === "extend_video" && (modeInfo(j)?.refs?.image ?? 0) > 0);
  const elementKey = (n) => String(n).toLowerCase().replace(/\s+/g, "");
  const mentions = (j) => [...new Set([...String(j.prompt).matchAll(/@\{([^}\n]+)\}/g)].map((m) => m[1].trim()))];
  // 엘리먼트(@{이름})는 앱 기능이라 모드로 갈린다 — 시댄스와 같은 모드를 쓰는 HappyWan · MiniMax · 클링도 같이 본다. Omni 는 작업(omniTask) 으로 — 레퍼런스→영상에서만
  const seedanceJob = (j) => /seedance|happywan|minimax|^kling-|^flux-.*video|^muse-video/i.test(j.model ?? defaults.model ?? "");
  let library = null;
  if (jobs.some((j) => (seedanceJob(j) && (elementMode(j) || mentions(j).length)) || (omniJob(j) && mentions(j).length))) {
    try {
      const raw = await sendCommand(spec.manual, "collections.list", {});
      const bound = (Array.isArray(raw) ? raw : raw?.collections || []).filter((c) => (c.boundTo || []).includes(project));
      library = new Map(bound.flatMap((c) => (c.elements || []).map((e) => [elementKey(e.name), { ...e, collection: c.name }])));
      // 엘리먼트마다 무엇인지(분류 · 설명 · 그림 수)를 보여 준다 — 이름만 보고 엉뚱한 엘리먼트를 부르지 않게(사용자 10/22)
      log(library.size
        ? `  "${project}" 에 연결된 컬렉션 「${bound.map((c) => c.name).join("」「")}」의 엘리먼트 ${library.size}개:\n` +
          [...library.values()].map((e) => `    @{${e.name}} ${elementLabel(e)}`).join("\n")
        : `  "${project}" 에 연결된 엘리먼트 없음 — 다시 쓸 인물·장소·소품은 collection.create → elements.add → collection.bind 뒤 @{이름} 으로(send-seedance 0단계)`);
      const blank = [...library.values()].filter((e) => !String(e.description ?? "").trim());
      if (blank.length) {
        log(`  참고: 설명이 없는 엘리먼트 ${blank.length}개(${blank.slice(0, 6).map((e) => `@{${e.name}}`).join(" ")}${blank.length > 6 ? " …" : ""}) — ` +
          "element.update 로 그림에 무엇이 있는지 한 줄(누구·무엇 · 몇 면 시트 · 그림체 · 언제 판)을 적어 둔다 — 다음 대화도 이름만 보고 맞게 부르게");
      }
    } catch (e) {
      log(`  참고: 어셋 라이브러리를 못 읽음 — ${e.message} (앱 26.10.305 이상이면 --do collections.list)`);
    }
  }
  const mmJob = (j) => /^minimax-/i.test(settingsOf(j).model || "");
  for (const j of jobs) {
    const names = mentions(j);
    if (names.length && omniJob(j) && !elementMode(j)) problems.push(`${nameOf(j)}: 엘리먼트 @{${names[0]}} 는 Omni 에선 레퍼런스→영상(reference_to_video)에서만 된다 — 이 작업에선 그림 파일(refs)로`);
    if (names.length && seedanceJob(j) && !elementMode(j)) {
      problems.push(`${nameOf(j)}: 엘리먼트 @{${names[0]}} 는 레퍼런스→영상 · 영상 편집(2.5 는 연장도) 모드에서만 된다 — 이 모드에선 그림 파일(refs)로`);
    }
    if (library) for (const n of names.filter((n) => !library.has(elementKey(n)))) {
      problems.push(`${nameOf(j)}: @{${n}} 가 "${project}" 에 연결된 컬렉션에 없다 — 이름을 고치거나 elements.add 로 등록(연결된 게 없으면 collection.bind)`);
    }
    // 이미 엘리먼트로 등록된 그림을 파일 [Image N] 으로 또 붙이지 않는다(사용자 10/22 "등록했으면 써먹어야지") — 파일 이름에서
    // 끝의 _A · _B 를 뗀 것이 연결된 컬렉션의 엘리먼트 이름이면 @{이름} 으로. 엘리먼트와 다른 그림을 일부러 쓰면 그 ref 에 "as_file": "이유".
    if (library && elementMode(j) && !mmJob(j)) {
      const byLower = new Map([...library.values()].map((e) => [e.name.toLowerCase(), e]));
      for (const r of j.refs.filter((x) => !x.role && !isAsset(x) && KINDS.Image.test(x.path) && !String(x.as_file ?? "").trim())) {
        const stem = path.basename(r.path).replace(/\.[^.]+$/, "").toLowerCase();
        const e = byLower.get(stem) || byLower.get(stem.replace(/_[a-z]$/, ""));
        if (!e) continue;
        const msg = `${path.basename(r.path)} 는 엘리먼트 @{${e.name}}(${elementLabel(e)}) 로 등록돼 있다 — refs 에서 빼고 그 [Image N] 줄을 ` +
          `@{${e.name}} 줄로 바꾼다(남은 [Image N] 번호는 다시 센다). 엘리먼트와 다른 그림을 일부러 쓰는 거면 그 ref 에 "as_file": "이유"`;
        if (userFormat(j)) log(`  확인: ${nameOf(j)} — ${msg}`);
        else problems.push(`${nameOf(j)}: ${msg}`);
      }
    }
  }
  const notes = jobs.flatMap((j, i) => [
    ...(/seedance/.test(String(j.model ?? defaults.model ?? "")) && (j.mode ?? defaults.mode) === "extend_video" && /\bno (?:dialogue|speech|narration)\b/i.test(String(j.prompt)) ? ["연장에 '대사 없음' 줄이 있다 — 연장은 원본의 소리를 이어받으니 보통 쓰지 않는다(seedance-prompting 8-7). 새 구간에서 일부러 말을 없애는 것이면 그대로"] : []),
    ...logicNotes(j, { model: j.model ?? defaults.model, duration: Number(j.duration ?? defaults.duration), ratio: j.ratio ?? defaults.ratio,
      sound: klingGen(settingsOf(j).model).major >= 4 || (settingsOf(j).audio_mode ? settingsOf(j).audio_mode === "native" : settingsOf(j).generate_audio === true) }),
    ...(userFormat(j) ? lints[i].house.map((h) => `(사내 형식 기준) ${h}`) : []),
    ...settingNotes(j), ...fileProblems(j).note,
    // HappyWan mov = ProRes 4444 편집 원본(1080p 30초 약 1GB, 앱 화면은 재생 사본이 생길 때까지 검게) — 사용자 12/13 'mp4 가 기본'
    ...(/happywan/.test(j.model ?? defaults.model ?? "") && settingsOf(j).output_format === "mov"
      ? ["HappyWan mov 는 ProRes 4444 편집용 원본이다(1080p 30초 약 1GB · 앱 화면에선 재생 사본이 생길 때까지 검게 보인다) — 사용자가 mov · 편집용 원본을 콕 집어 말한 게 아니면 mp4"] : []),
    // MiniMax 는 아직 실측 전(12/14) — 같은 묶음의 첫 MiniMax 작업에 한 번만
    ...(modelOf(j)?.provider === "minimax" && jobs.find((x) => modelOf(x)?.provider === "minimax") === j
      ? ["MiniMax 는 아직 우리 작업으로 실측 전이다 — 사용자가 말한 길이는 줄이지 않는다. 안 말했으면 처음엔 짧게(4~5초) 하나 보내 결과를 보고 이어 갈지 사용자와 정한다(seedance-prompting 14절)"] : []),
    // 클링도 실측 전(12/15) — 같은 묶음의 첫 클링 작업에 한 번만
    ...(KLING(settingsOf(j).model) && jobs.find((x) => KLING(settingsOf(x).model)) === j
      ? ["클링은 아직 우리 작업으로 실측 전이다 — 사용자가 말한 길이는 줄이지 않는다. 안 말했으면 처음엔 짧게(5초 안팎) 하나 보내 결과 · 레퍼런스 표기가 맞게 갔는지 보고 이어 갈지 사용자와 정한다(seedance-prompting 15절)"] : []),
    // FLUX Video · Muse Video 도 실측 전(12/25) — 회사마다 첫 작업에 한 번만
    ...[[FLUXV, "FLUX Video", "17절"], [MUSEV, "Muse Video", "18절"]].filter(([is]) => is(settingsOf(j).model) && jobs.find((x) => is(settingsOf(x).model)) === j)
      .map(([, who, sec]) => `${who} 는 아직 우리 작업으로 실측 전이다 — 사용자가 말한 길이는 줄이지 않는다. 안 말했으면 처음엔 짧게(5초 안팎) 하나 보내 결과 · 레퍼런스 표기가 맞게 갔는지 보고 이어 갈지 사용자와 정한다(seedance-prompting ${sec})`),
    ...(seedanceJob(j) && !mmJob(j) && modeOf(j) === "multimodal_reference" && j.refs.some((r) => !r.role && KINDS.Image.test(r.path))
      ? [`그림 파일 ${j.refs.filter((r) => !r.role && KINDS.Image.test(r.path)).length}장을 [Image N] 으로 붙였다 — 다시 쓸 인물·장소·소품이면 어셋 라이브러리 엘리먼트로 등록해 @{이름} 으로 부른다(send-seedance 0단계)`]
      : []),
    // 레퍼런스 블록(머리 줄 바로 아래, 빈 줄 전까지)의 줄마다 무엇을 가리키는지 묶여 있어야 한다 — 묶지 않은 줄은 그림이 안 붙는다(언급 누락)
    ...(seedanceJob(j) && elementMode(j)
      ? String((blocksOf(j.prompt)["ACTIVE REFERENCES"] ?? blocksOf(j.prompt)["REFERENCES"]) || "").replace(/^\s*\n/, "").split(/\n\s*\n/)[0]
        .split("\n").map((l) => l.trim())
        .filter((l) => l.length > 12 && !/^(?:SHOT|CUT|SEGMENT|Shot|Cut|Segment)\b/.test(l) && !/^The references supply\b/i.test(l) && !/\[(?:Image|Video|Audio) \d+\]|@\{[^}\n]+\}/.test(l))
        .map((l) => `레퍼런스 줄 "${l.slice(0, 50)}…" 이 어떤 그림·엘리먼트인지 묶여 있지 않다 — 엘리먼트면 @{이름}, 파일이면 [Image N] 으로 시작(안 묶으면 그림이 안 붙는다)`)
      : []),
  ].map((n) => `${nameOf(j)}: ${n}`));
  // 같은 그림을 여러 작업에 붙였으면 그건 다시 쓰는 것 — 엘리먼트로(한 번만 알린다)
  const fileUse = new Map();
  for (const j of jobs) if (!mmJob(j)) for (const r of j.refs) if (!r.role && KINDS.Image.test(r.path)) fileUse.set(path.resolve(r.path), (fileUse.get(path.resolve(r.path)) || 0) + 1);
  const reused = [...fileUse].filter(([, n]) => n > 1);
  if (reused.length) {
    notes.push(`여러 작업에 같은 그림 파일 — ${reused.map(([f, n]) => `${path.basename(f)}(${n}개 작업)`).join(" · ")}: ` +
      "다시 쓰는 인물·장소·소품이면 엘리먼트로 등록(elements.add, 설명에 그림 내용 한 줄)해 @{이름} 으로");
  }
  const noteText = notes.length ? `\n  확인할 것 (논리 점검 — references/prompt-logic.md · seedance-quality.md · 맞는 경우면 그대로 둔다):\n${notes.map((n) => `  - ${n}`).join("\n")}` : "";
  if (problems.length) fail(`프롬프트를 고칠 것 (seedance-prompting 0절 '앱에 맞춘 규칙'):\n${problems.map((p) => `  - ${p}`).join("\n")}${noteText}`);
  if (noteText) log(noteText.slice(1));

  // 보낸 기록 — 24시간 안에 같은 것을 보냈으면 다시 보내지 않는다(끊긴 대화가 다시 실행 · 앱을 다시 켬). 안 끝난 것은 이어서 지켜보고 놓는다.
  // 키 = 프로젝트 · 프롬프트(공백 정리) · 설정(글자로) · 레퍼런스(절대 경로) · 작업 폴더 자리. 이름과 --save-to 는 안 본다(받는 곳만 바꿔 다시 실행해도 이어 받기).
  // 같은 것을 일부러 여럿 적었으면 몇 번째인지(#2 …)로 가른다 — 다시 실행해도 같은 순서끼리 짝지어진다
  jobs.forEach((j, i) => { j.name ||= `job_${i + 1}`; });
  // 작업 이름이 겹치면 보내지 않는다 — 보낸 기록 · --again · 결과 파일이 이름으로 가린다(겹치면 --again=이름 이 이미 보낸 것까지 또 보냄, 11/2 재검수)
  const dupNames = [...new Set(jobs.map((j) => j.name).filter((n, i, a) => a.indexOf(n) !== i))];
  if (dupNames.length) fail(`작업 이름이 겹친다: ${dupNames.join(", ")} — 작업마다 다른 이름으로(같은 장면을 일부러 여럿이면 이름 끝에 _2 처럼)`);
  if (AGAIN_ARG) {
    if (!AGAIN.size) fail("--again 은 또 만들 작업 이름과 같이: --again=이름,이름 — 사용자에게 물은 뒤 그 작업만(이름 없이 쓰면 이미 보낸 것까지 또 나간다)");
    const unknown = [...AGAIN].filter((n) => !jobs.some((j) => j.name === n));
    if (unknown.length) fail(`--again 의 작업 이름이 jobs.json 에 없다: ${unknown.join(", ")}`);
  }
  const win = (p) => (process.platform === "win32" ? p.toLowerCase() : p);
  const placeRel = (j) => (WORKDIR ? placeOf(spec, j, WORKDIR).rel : "");
  const hash = (v) => crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 24);
  const seen = {}, seenSame = {};
  for (const j of jobs) {
    // 에셋은 ID · 종류가 곧 내용이다(파일이 없다) — 파일 레퍼런스의 키는 예전과 같다(보낸 기록과 맞게)
    const assetSig = (r) => `asset:${String(r.asset).replace(/^asset:\/\//i, "")}:${ASSET_TYPE[r.type]}`;
    const key = hash([target?.id || project, String(j.prompt).replace(/\s+/g, " ").trim(), Object.entries(settingsOf(j)).map(([k, v]) => [k, String(v)]),
      j.refs.map((r) => [isAsset(r) ? assetSig(r) : win(r.path), r.role || ""]), WORKDIR, placeRel(j)]);
    j.nth = seen[key] = (seen[key] || 0) + 1;
    j.key = `${key}#${j.nth}`;
    j.legacy = hash([target?.id || project, String(j.prompt), settingsOf(j), j.refs.map((r) => [r.path, r.role || ""]), WORKDIR, placeRel(j) || SAVE_TO || ""]);
    j.refSig = hash(j.refs.map((r) => [isAsset(r) ? assetSig(r) : fileSig(r.path), r.role || ""]));
    // 같은 파일에 일부러 여럿 적은 것(컷만 달라도)은 몇 번째인지로 가른다
    const same = hash([billing, String(j.prompt).replace(/\s+/g, " ").trim(), Object.entries(settingsOf(j)).map(([k, v]) => [k, String(v)]).sort(), j.refSig]);
    seenSame[same] = (seenSame[same] || 0) + 1;
    j.same = `${seenSame[same]}:${same}`;
  }
  const toSend = [], resumed = [], already = [], unsure = [], twins = [];
  for (const j of jobs) {
    let e = AGAIN.has(j.name) ? againSent(j) : lastOf(j);   // 또 만들기도 같은 번호로 이미 나갔으면 그 기록을 따른다(이어 받기 · 건너뜀)
    // 경로는 같은데 그림을 새로 저장했으면 다른 작업이다 — 예전엔 "이미 보냄"으로 건너뛰었다
    if (e?.refSig && e.refSig !== j.refSig) { log(`  참고: ${j.name} — 레퍼런스 파일 내용이 바뀌어 새 작업으로 본다`); e = null; }
    if (!e) {
      // 놓을 곳 · 프로젝트만 바꾼 같은 영상은 또 만들지 않는다 — 같은 장면을 일부러 또 만들면 사용자에게 물은 뒤 --again
      const twin = AGAIN.has(j.name) ? null : sameContent(j);
      if (twin) { twins.push({ name: j.name, why: `같은 내용을 ${sentWhen(twin)} 에 "${twin.project}" 프로젝트로 보냈다 — ${twin.note || (["보냄", "끝"].includes(twin.state) ? "카드는 그 프로젝트에 있다" : "그 프로젝트에서 카드를 확인할 것")}` }); continue; }
      const old = AGAIN.has(j.name) ? null : oldLine(j, project);
      if (old) { twins.push({ name: j.name, why: `이름이 같은 작업을 업데이트 전 ${sentWhen(old)} 에 보냈다 — 설정만 적어 다시 돌린 것이면 같은 영상이다. "${old.project}" 프로젝트에서 카드를 확인할 것` }); continue; }
      toSend.push(j);
      continue;
    }
    const app = e.id ? await get(`/api/agent/jobs/${encodeURIComponent(e.id)}`) : null;
    const alive = app?.http === 200;
    let o = alive ? outcome(app) : e.state === "끝" || (e.state === "보냄" && !e.lost && !e.sure) ? null : "모름";
    // 앱을 다시 켜 요청은 사라졌어도 카드 번호를 적어 뒀으면 카드로 찾는다 — 막 켜졌을 때 카드가 안 보여 '모름'으로 적힌 것이 영영 '또 만들기'로만 남지 않게
    if (o === "모름" && !alive && e.cards?.length) {
      const v = await jobView({ id: e.id, name: j.name, cards: e.cards }, spec.manual);
      if (v.http === 200 && v.messages.some((c) => c.status !== "missing" && c.status !== "unknown")) {
        o = outcome(v);
        if (!o && !DRY) ledgerSet(e.rid, { state: "보냄", note: "", lost: false });
      }
    }
    if (e.sure && o !== "모름") { toSend.push(j); continue; }
    if (o === "다시") { if (!DRY) ledgerSet(e.rid, null); toSend.push(j); continue; }
    if (!o && e.noFile && GONE.has(tagOf(e))) { if (!DRY) ledgerSet(e.rid, { state: "끝", note: "파일은 못 받음 — 사용자가 확인하고 한 벌 더" }); toSend.push(j); continue; }
    if (o === "모름" && GONE.has(tagOf(e))) { if (!DRY) ledgerSet(e.rid, null); toSend.push(j); continue; }
    if (o === "모름") { if (!DRY) ledgerSet(e.rid, { lost: true }); unsure.push({ name: j.name, tag: askTag(j, e), why: (alive && app.error) || e.note || "보내는 중에 끊김", ids: [e.id, ...(e.cards || [])] }); continue; }
    if (o === "멈춤") {
      if (!DRY) ledgerSet(e.rid, { state: "끝", note: "앱에서 취소" });
      already.push(`${j.name} — ${sentWhen(e)} 에 보냈는데 사람이 앱에서 취소함`);
      jobStatus(j.name, "skipped", { reason: "이미 보냄 — 사람이 앱에서 취소함" });
      continue;
    }
    // 앱이 화면으로 보냈거나 카드가 있으면 '보냄'으로 — 아직 대기(pending · taken)면 그대로 둔다(앱을 다시 켜면 사라질 수 있다)
    const confirmed = alive && ((app.messages || []).length > 0 || app.status === "sent" || app.status === "done");
    if (confirmed && e.state !== "끝" && (e.state !== "보냄" || e.lost) && !DRY) ledgerSet(e.rid, { state: "보냄", lost: false });
    if (e.state !== "끝" && (alive || e.cards?.length) && (WATCH || WORKDIR)) { resumed.push({ id: e.id, name: j.name, j, st: settingsOf(j), rid: e.rid, cards: e.cards }); continue; }
    jobStatus(j.name, "skipped", { reason: `${e.again && AGAIN.has(j.name) ? "이 '또 만들기'로" : "24시간 안에"} 이미 보냄(${sentWhen(e)})`, ids: [e.id, ...(e.cards || [])] });
    already.push(`${j.name} — ${sentWhen(e)} 에 보냄 · ${e.state === "끝" ? (WORKDIR ? "작업 폴더에 놓았다" : "끝났다")
      : alive ? `상태: --status ${e.id}` : "앱을 다시 켜 여기서는 결과를 못 이어 받는다(앱 카드에서 볼 것)"}`);
  }
  // 또 만들기까지 이미 나간 것을 한 벌 더 만들려면 새 번호가 있어야 한다 — 같은 번호는 '끊긴 뒤 다시 부른 것'으로 본다
  const HOW_AGAIN = AGAIN.size ? `같은 것을 한 벌 더 만들려면 사용자에게 물은 뒤 ${AGAIN_MORE}` : "같은 것을 또 만들려면 사용자에게 물은 뒤 --again=작업 이름";
  if (already.length) log(`  이미 보냄 — 다시 보내지 않는다(${HOW_AGAIN}):\n${already.map((x) => `    ${x}`).join("\n")}`);
  if (resumed.length) log(`  이미 보냄 — 이어서 지켜보고 놓는다: ${resumed.map((x) => x.name).join(", ")}`);
  for (const x of resumed) jobStatus(x.name, "sent", { reason: "전에 보낸 것을 이어서 지켜봄", ids: [x.id, ...(x.cards || [])], resumed: true });
  for (const x of twins) jobStatus(x.name, "skipped", { reason: x.why, ask: x.tag || "" });
  for (const x of unsure) jobStatus(x.name, "unknown", { reason: `앱에 들어갔는지 몰라 다시 보내지 않음 — ${x.why}`, ids: x.ids, ask: x.tag });
  if (already.length || resumed.length || unsure.length || twins.length) log(`  보낼 것 ${toSend.length}건 · 이어 받기 ${resumed.length}건 · 건너뜀 ${already.length + unsure.length + twins.length}건`);
  if (twins.length) {
    // 확인할 곳은 그 기록의 프로젝트다 — 지금 프로젝트에서 찾으면 없으니 "없으면 --again" 으로 두 번 과금된다
    const msg = `또 나가면 두 번 과금될 수 있어 보내지 않는다:\n${twins.map((x) => `    ${x.name} — ${x.why}`).join("\n")}\n` +
      `  일부러 또 만들거나, 프롬프트 · 레퍼런스를 고친 다른 작업이면 사용자에게 물은 뒤 ${askMore(twins)}`;
    if (!DRY && !toSend.length && !resumed.length && !unsure.length) fail(msg);
    log(`  주의: ${msg}`);
    if (!DRY) {
      process.exitCode = 1;
      process.on("exit", () => console.error(`확인할 것 — 또 나갈 뻔해 보내지 않은 작업: ${twins.map((x) => x.name).join(", ")} · 위 '주의' 참고`));
    }
  }
  if (unsure.length) {
    // 그 작업만 보내지 않는다 — 나머지는 보내고, 끝나면 실패 코드로 알린다
    const msg = `앱에 들어갔는지 모르는 요청은 보내지 않는다(다시 보내면 두 번 과금될 수 있다): ${unsure.map((x) => `${x.name}(${x.why})`).join(", ")}\n` +
      `  사용자에게 시댄스 "${project}" 프로젝트에 그 카드가 생겼는지 봐 달라고 할 것(또는 --do cards.list). 카드가 있으면 다시 보내지 않는다 — ` +
      `없으면 사용자 확인 뒤 ${askMore(unsure)}`;
    if (!DRY && !toSend.length && !resumed.length) fail(msg);
    log(`  주의: ${msg}`);
    if (!DRY) {
      process.exitCode = 1;
      process.on("exit", () => console.error(`확인할 것 — 앱에 들어갔는지 모르는 요청(보내지 않음): ${unsure.map((x) => x.name).join(", ")} · 위 '주의' 참고`));
    }
  }
  if (!DRY && !toSend.length && !resumed.length) {
    log(`보낼 것 없음 — 모두 24시간 안에 이미 보냈다(결과는 앱 · 작업 폴더에). ${HOW_AGAIN}`);
    return;
  }
  if (WORKDIR && resumed.length && !DRY) keepJobs(WORKDIR, file);

  const settingBad = toSend.flatMap((j) => settingProblems(j).map((p) => `  - ${j.name}: ${p}`));
  if (settingBad.length) fail(`한 개도 보내지 않았다 — 고칠 것(설명서 '모델' · 카드에 보일 값은 전부 jobs.json 에 적는다. 앱에서 가져오는 건 과금뿐이다. 이미 보낸 작업이 같은 파일에 있으면 defaults 말고 이 작업 줄에):\n${settingBad.join("\n")}`);

  // 한도 — 하루 한도에 걸리면 하나도 보내지 않는다
  const videosOf = (j) => {
    const n = Number(settingsOf(j).output_count);
    return n >= 1 ? Math.min(Math.round(n), PER_REQUEST) : PER_REQUEST;
  };
  const total = toSend.reduce((a, j) => a + videosOf(j), 0);
  // 예상 값(공식 달러) — 표시만 한다. 초당 값 × 길이 × 편수. 표에 없는 모델 · 해상도는 '값 정보 없음'(절대 멈추지 않는다)
  const costOf = (j) => {
    const st = settingsOf(j), p = PRICING?.pricing?.[st.model], mo = modeInfo(j), omni = modelOf(j)?.provider === "gemini";
    if (!p || p.unit !== "per_second") return { text: "값 정보 없음" };
    const res = st.draft === true ? draftRes(st.model) : String(st.resolution ?? "").toLowerCase();
    // 소리를 끄면 낮은 값인 표(클링 3.0 · 2.6 — silentByResolution)
    const soundOff = KLING(st.model) && st.audio_mode ? st.audio_mode === "off" : st.generate_audio === false;
    const silent = soundOff ? rateOf(p.silentByResolution, res) : undefined;
    // FLUX Video(12/25) — 레퍼런스 · 편집이면 그 줄, 이어 만들기(3)면 그 줄, 초안(3)이면 초안 줄. 빠른 판은 앱에서 다른 모델(flux-3.1-video-fast)이고 값표에도 따로 있다. 칸으로 고르는 앱이면 값이 fast · quality 인 칸을 본다(안 적혔으면 quality 값 — 낮게 어림하지 않는다)
    const qual = p.byQuality ? Object.keys(p.byQuality).find((q) => [st.quality, st.speed, st.render_mode].some((v) => String(v ?? "").toLowerCase() === q)) : undefined;
    const special = st.draft === true && p.draftByResolution ? rateOf(p.draftByResolution, res) ?? Number(Object.values(p.draftByResolution)[0])
      : st.mode === "extend_video" && p.extendByResolution ? rateOf(p.extendByResolution, res)
      : p.withRefByResolution && (st.mode === "edit_video" || (st.mode === "multimodal_reference" && j.refs.length)) ? rateOf(p.withRefByQuality?.[qual] || p.withRefByResolution, res)
      : qual ? rateOf(p.byQuality[qual], res) : undefined;
    const rate = silent >= 0 ? silent : special >= 0 ? special : rateOf(p.byResolution, res);
    if (!(rate >= 0)) return { text: `값 정보 없음 (${res || "해상도 없음"} 값이 표에 없다)` };
    const n = videosOf(j), dur = Number(st.duration);
    // 넣은 영상 값 — HappyWan(알리바바)은 넣은 영상도 해상도 표의 초당 값으로(inputVideoByResolution), 시댄스는 최소 소비량 규칙
    const inRate = rateOf(p.inputVideoByResolution, res);
    // 레퍼런스 그림 값 — 작업마다 앞의 몇 장은 무료(MiniMax 5장, freeImages), 그 뒤 장당(refImageUsd). 무료 칸이 없는 표(시드림 등 이미지 모델)는 여기 안 온다
    const extraImg = p.refImageUsd > 0 && p.freeImages >= 0 ? Math.max(0, KINDS_OF(j, "Image") - p.freeImages) : 0;
    const imgUsd = extraImg ? extraImg * p.refImageUsd * n : 0;   // 그림 값이 없는 표(HappyWan 등)는 0 — undefined 를 곱해 NaN 이 되지 않게
    // 넣은 영상이 있으면 초당 값이 바뀌고 과금 초가 느는 표(클링 4.0 — withVideoByResolution: 출력 2배, 넣은 영상이 더 길면 넣은+출력) · HDR 은 출력 초당 더함
    const wv = KINDS_OF(j, "Video") ? rateOf(p.withVideoByResolution, res) : undefined;
    const hdrOn = String(st.dynamic_range ?? "").toLowerCase() === "hdr" || st.hdr === true;
    const hdr = hdrOn ? rateOf(p.hdrByResolution, res) : undefined;
    const tail = [...(st.draft === true ? ["초안 값만 — 본편으로 올리면 따로"] : []),
      ...(wv >= 0 ? [p.withVideoSeconds ? `넣은 영상이 있어 초당 ${usd(wv)} × 출력의 2배(넣은 영상이 출력보다 길면 넣은+출력 — 그만큼 더)` : `레퍼런스 영상이 있어 초당 ${usd(wv)}`]
        : KINDS_OF(j, "Video") ? [inRate >= 0 ? `넣은 영상도 초당 ${usd(inRate)}(길이만큼 더)` : p.withRefByResolution || p.extendByResolution ? "넣은 영상 값은 따로 없음" : "레퍼런스 영상 길이만큼 더(최소 소비량 규칙 있음)"] : []),
      ...(hdr >= 0 ? [`HDR 초당 ${usd(hdr)} 포함`] : []),
      ...(extraImg ? [`그림 ${p.freeImages}장 넘는 ${extraImg}장 × ${usd(p.refImageUsd)}${n > 1 ? ` × ${n}편` : ""} 포함`] : [])].map((t) => ` · ${t}`).join("");
    if (mo?.durationLocked || (omni && st.omniTask === "edit") || !(dur > 0)) {
      // 편집은 원본 길이로 나온다 — 그 파일을 재서 셈한다(12/25 LLM 시험: 합계가 '$0.000' 으로 찍혀 카드에 값을 못 적었다)
      const r0 = mo?.durationLocked || (omni && st.omniTask === "edit") ? j.refs.find((r) => !isAsset(r) && refKind(r) === "Video") : null, src = r0 ? mediaInfo(r0.path).sec : 0;
      if (src > 0) {
        const t = ((wv >= 0 ? wv * (p.withVideoSeconds ? 2 : 1) : rate) + (inRate >= 0 ? inRate : 0) + (hdr >= 0 ? hdr : 0)) * src * n + imgUsd;
        return { usd: t, text: `약 ${usd(t)} 부터 (${res} · 원본 ${+src.toFixed(1)}초 × ${n}편)${tail}`, basis: `${p.basis}${wv >= 0 || inRate >= 0 ? "" : " — 원본 영상이 들어간 값은 따로 안 나와 실제는 더 나올 수 있다"}`, approx: true };
      }
      return { text: `초당 ${usd(wv >= 0 ? wv : rate)} (${res} × ${n}편) · 길이는 입력 영상 기준 — 어림${tail}`, basis: p.basis, approx: true };
    }
    const twice = wv >= 0 && !!p.withVideoSeconds;   // 4.x 꼴만 과금 초 2배 — 3.0 Omni · O1 은 레퍼런스 영상 줄의 초당 값 그대로
    const sec = (wv >= 0 ? wv * (twice ? 2 : 1) : rate) * dur + (hdr >= 0 ? hdr * dur : 0);
    const total = sec * n + imgUsd;
    return { usd: total, text: `약 ${usd(total)}${twice ? " 부터" : ""} (${res} ${dur}초 × ${n}편${silent >= 0 ? " · 소리 끔" : ""})${tail}`, basis: p.basis, ...(twice ? { approx: true } : {}) };
  };
  const costs = new Map();
  if (toSend.length) {
    const q = await quota(total, `최대 ${total}개`);
    log(`  이번 최대 ${total}개 · ${q} · 지금 "${project}" 에서 진행 중 ` +
      `${await inFlight(spec.manual, project, [], target?.id || "")}개 (동시 ${MAX_IN_FLIGHT}개까지 — 2판 3덩이, 넘으면 앞의 것이 끝나는 대로 이어서)`);
  }
  const planJobs = jobs.map((j) => ({ name: j.name || "", model: settingsOf(j).model ?? "", mode: settingsOf(j).mode ?? "", prompt: String(j.prompt),
    refs: j.refs, elements: mentions(j), settings: settingsOf(j), ...(finalRes(j) ? { final: finalRes(j) } : {}), ...(WORKDIR ? { place: placeOf(spec, j, WORKDIR).rel } : {}) }));
  if (DRY) {
    for (const [i, j] of toSend.entries()) {
      const st = settingsOf(j);
      log(`  ${i + 1}. ${j.name || ""} · ${shownOf(j)} · 레퍼런스 ${j.refs.length}개` +
        `${mentions(j).length ? ` · 엘리먼트 ${mentions(j).map((n) => `@{${n}}`).join(" ")}` : ""}`);
      if (PRICING) { const c = costOf(j); costs.set(j, c); log(`     예상 값(공식 달러): ${c.text}`); }
      // 부른 엘리먼트가 무엇인지 — 확인 카드의 '엘리먼트' 줄에 옮긴다
      for (const n of mentions(j)) if (library?.has(elementKey(n))) log(`     @{${n}} = ${elementLabel(library.get(elementKey(n)))}`);
      // 레퍼런스마다 무엇을 왜 — 확인 카드에 그대로 옮긴다
      const seen = {};
      for (const r of j.refs) {
        const kind = refKind(r) || "File";
        seen[kind] = (seen[kind] || 0) + 1;
        log(`     ${r.role || `[${kind} ${seen[kind]}]`} ${refName(r)} — ${String(r.why ?? "").trim() || "(이유 없음)"}`);
      }
      if (j.refs.some(isAsset)) log(`     에셋 ID 는 지금 과금 코드 "${billing}" 의 BytePlus 프로젝트에 등록된 것만 된다 — 다른 팀 에셋이면 앱이 거절한다`);
      if (WORKDIR) {
        const pl = placeOf(spec, j, WORKDIR, st);
        log(`     → 놓을 곳 ${pl.rel}/${placeName(WORKDIR, pl, "V", `.${st.output_format || (modelOf(j) && !modelOf(j).outputFormats?.length ? "mp4" : "mov")}`, j.name, resTail(st))}${videosOf(j) > 1 ? ` 부터 ${videosOf(j)}개` : ""}` +
          `${pl.range ? ` · 범위 ${pl.range}` : ""}${pl.version ? ` · ${pl.version}안` : ""}`);
      }
    }
    if (PRICING && costs.size) {
      const all = [...costs.values()], sum = all.reduce((a, c) => a + (c.usd || 0), 0), known = all.filter((c) => c.usd !== undefined).length;
      log(known ? `  예상 값 합계(공식 달러): 약 ${usd(sum)} (${known}건 계산${known < all.length ? ` · ${all.length - known}건은 길이를 모르거나 값 정보 없음이라 빠졌다` : ""})` : "  예상 값 합계(공식 달러): 못 냄 — 길이를 모르거나 값 정보 없음(무료가 아니다. 사용자가 값을 물으면 '값 모름'으로 답한다)");
      const bases = [...new Set(all.map((c) => c.basis).filter(Boolean))];
      if (bases.length) log(`  값 기준(공식 값표에 적힌 조건 — 위 값은 이 작업의 길이 · 해상도로 셈한 것): ${bases.join(" / ")}`);
    }
    writePlan(spec, { app: "seedance", project, billing, jobs: planJobs });
    return;
  }

  // 2) 하나씩 — 자리가 나면 넣고, 앱이 보낼 때까지 기다린다. 하나라도 실패하면 거기서 멈춘다(같은 실수를 반복하지 않게).
  //    [자리 확인 → 기록 → 넣기 → 앱이 받을 때까지] 는 PC 잠금 안에서 — 같은 PC 의 다른 보내기와 한 요청씩 차례로 넣는다.
  const sent = [];
  const unsent = (from) => toSend.slice(from).map((j) => j.name).join(", ");
  for (const [i, j] of toSend.entries()) {
    const need = videosOf(j);
    const st = settingsOf(j);
    const body = finalOf(j);
    let out = null, posted = "";
    CUR_JOB = j.name;
    while (!out) try {
      await waitForRoom(spec.manual, project, need, sent.map((x) => x.id), target?.id || "");
      out = await withSendLock("seedance", async () => {
        if ((await inFlight(spec.manual, project, sent.map((x) => x.id), target?.id || "")) + need > MAX_IN_FLIGHT) return null;
        // 잠금 안에서 기록을 다시 본다 — 분류한 뒤 같은 명령을 동시에 돌린 다른 실행이 이 작업을 넣었으면 건너뛴다
        const other = sentSince(j);
        if (other) return { skip: other };
        // 권한을 묻는 4K 는 넣기 직전에 다시 묻는다 — 기다리는 사이 시트에서 꺼졌거나 과금 코드가 바뀌었으면 여기서 멈춘다(앱도 받을 때 한 번 더 막는다)
        if (wants4k(j)) {
          const now = await appStatus(spec.manual);
          if (now.billing && now.billing !== billing) return { error: `과금 코드가 "${now.billing}" 로 바뀌었다(확인 카드 "${billing}") — ${j.name} 부터 보내지 않았다. 사용자에게 확인할 것` };
          if (grant4k(now) !== true) return { error: `${j.name}: ${NO_4K(billing)}` };
        }
        let rsv;
        try {
          rsv = await reserve(need, {
            kind: "generate", model: st.model, resolution: st.draft ? `${draftRes(st.model)} 초안` : st.resolution, project, billing, job: j.name,
          });
        } catch (e) {
          if (e instanceof Stop && !e.quiet) return { error: e.message };
          throw e;
        }
        // 넣기 직전에 남긴다 — 여기서 끊기면(앱 답을 못 받음) 다음 실행은 '모름'으로 멈춘다. 못 남기면 보내지 않는다
        let rid;
        jobStatus(j.name, "sending");   // 기다리기는 이 줄이 없으면 '앱에 넣기 전'으로 본다
        try { rid = ledgerAdd({ key: j.key, name: j.name, project, state: "보내는 중", same: j.same, refSig: j.refSig, ...againMark(j) }); }
        catch (e) { await rsv.settle(0); if (e instanceof Stop) return { error: e.message }; throw e; }
        let r;
        try {
          r = await post("/api/agent/jobs", {
            manual: spec.manual, name: j.name, prompt: String(j.prompt), project, billing, ...(target ? { projectId: target.id } : {}),
            settings: body, refs: j.refs,
          });
        } catch (e) {
          if (e instanceof Stop) { ledgerSet(rid, null); await rsv.settle(0); jobStatus(j.name, "failed", { reason: whyStop(e) || "보내지 않았다" }); throw e; }
          if (notSent(e)) { ledgerSet(rid, null); await rsv.settle(0); return { error: `${j.name}: 시댄스가 꺼져 있어 못 넣었다(과금 없음) — 앱을 켜 달라고 한 뒤 같은 명령을 다시 실행할 것` }; }
          // 답을 못 받았다 — 앱은 받았을 수 있다. 실패가 아니라 '확인 못 함'(12/27)
          const error = "앱 답을 못 받음 — 연락이 끊겼다(들어갔을 수 있다)";
          ledgerSet(rid, { state: "모름", note: error });
          return { r: {}, res: { status: "failed", error }, cards: [], rsv, rid, unsure: true };
        }
        if (r.http === 409 && r.stale) { ledgerSet(rid, null); await rsv.settle(0); return { stale: r.error }; }
        if (r.http !== 200 || !r.id) {
          ledgerSet(rid, null);
          await rsv.settle(0);
          return { error: `요청을 못 넣음 (${j.name}): ${r.error || r.raw || r.http}` };
        }
        posted = r.id;
        ledgerSet(rid, { id: r.id });
        jobStatus(j.name, "sending", { ids: [r.id] });   // 앱이 받았다 — 여기서 끊겨도 이 번호로 찾는다
        const res = await waitTaken(r.id);
        const cards = res.messages || [];
        const o = outcome(res);
        ledgerSet(rid, o === "다시" ? null : { state: o === "모름" ? "모름" : o === "멈춤" ? "끝" : "보냄", cards: cards.map((c) => c.id), ...(o ? { note: String(res.error || o).slice(0, 200) } : {}) });
        // 들어갔는지 모르면 무르지 않는다(만들어졌을 수 있다) · 실패 카드는 세지 않는다 — 전부 실패가 기록에 남으면 다시 보낼 때 한도를 두 번 쓴다
        const live = cards.filter((c) => c.status !== "failed").length;
        await rsv.settle(o === "모름" ? need : res.status === "failed" || o === "다시" ? live : (live || (cards.length ? 0 : need)));
        return { r, res, cards, rsv, rid, unsure: o === "모름" };
      });
    } catch (e) {
      // 이 작업에서 멈추더라도 앞에서 보낸 것은 끝까지 지켜보고 받는다 — 여기서 통째로 나가면 만든 영상을 못 받은 채 끝난다(12/27)
      if (e.quiet || (!sent.length && !resumed.length && !posted)) throw e;
      out = posted ? { r: { id: posted }, res: { status: "failed", error: whyStop(e) }, cards: [], unsure: true } : { error: whyStop(e) || "보내지 않았다" };
    }
    if (out.skip) { jobStatus(j.name, "skipped", { reason: "다른 실행이 같은 작업을 넣었다" }); log(`  건너뜀 ${j.name} — 다른 실행이 ${sentWhen(out.skip)} 에 넣었다(같은 명령을 동시에 돌림)`); continue; }
    if (out.stale) {
      jobStatus(j.name, "failed", { reason: "앱 설명서가 바뀌어 넣지 않았다(과금 없음)" });
      if (sent.length) log(`  (그 전까지 ${sent.length}건은 보냈다: ${sent.map((x) => x.name).join(", ")})`);
      await staleStop(out.stale);
    }
    if (out.error) {
      jobStatus(j.name, "failed", { reason: out.error });
      stopStatus(out.error);
      console.error(`멈춤: ${out.error}`);
      console.error(`  ${sent.length}/${toSend.length}건까지 보냄 · 안 보낸 작업: ${unsent(i)}`);
      process.exitCode = 1;
      break;
    }
    const { r, res, cards, rsv, rid } = out;
    if (res.status === "failed") {
      jobStatus(j.name, out.unsure ? "unknown" : "failed", { reason: res.error || "이유 없음", ids: [r.id, ...cards.map((c) => c.id)] });
      const what = out.unsure ? "앱에 들어갔는지 확인 못 함" : "실패";
      stopStatus(`${j.name} ${what} — ${res.error || "이유 없음"}`);
      console.error(`멈춤: ${j.name} ${what} — ${res.error || "이유 없음"}`);
      if (failHint(res.error)) console.error(`  → ${failHint(res.error)}`);
      if (out.unsure) {
        console.error(`  앱에 들어갔을 수 있다 — 다시 보내지 말 것(다시 실행해도 이 작업은 멈춘다). 사용자에게 시댄스 "${project}" 프로젝트에 ` +
          `이 카드가 생겼는지 봐 달라고 하고(또는 --do cards.list), 없으면 사용자 확인 뒤 ${askMore([{ name: j.name, tag: AGAIN.has(j.name) ? tagOf({ rid }) : "" }])}`);
      }
      if (toSend.length - i - 1 > 0) console.error(`  안 보낸 작업: ${unsent(i + 1)}`);
      process.exitCode = 1;
      break;
    }
    sent.push({ id: r.id, name: j.name, j, st, rid, rsv, cards: cards.map((c) => c.id) });
    jobStatus(j.name, "sent", { ids: [r.id, ...cards.map((c) => c.id)] });
    for (const w of res.warnings || []) log(`  앱 경고 ${j.name}: ${w}`);
    for (const c of cards) if (c.billing?.name && c.billing.name !== billing) log(`  확인할 것: ${j.name} 카드 ${c.id} 의 실제 과금 코드가 "${c.billing.name}" 다 — 확인 카드는 "${billing}"`);
    if (WORKDIR) keepJobs(WORKDIR, file);
    log(`  보냄 ${sent.length}/${toSend.length} ${j.name} — 카드 ${cards.length}개${cards.some((c) => c.status === "failed") ? ` (실패 ${cards.filter((c) => c.status === "failed").length})` : ""} · id ${r.id}` +
      ` · 오늘 ${rsv.used - need + (cards.length || need)}/${rsv.limit}개`);
    for (const c of cards) if (c.status === "failed") log(`    카드 ${cardLine(c)}`);
  }
  if (!sent.length && !resumed.length) return;
  if (sent.length) writePlan(spec, { app: "seedance", project, billing, jobs: planJobs }, { sent: true, jobsFile: file });

  // 3) 지켜보기 — 카드 상태만 읽는다(앱 화면이 올려 준 것). 전에 보내 놓고 끊긴 것(resumed)도 같이
  if (!WATCH && !WORKDIR) {
    log(`앱에 생성 중 카드가 떠 있을 것. 나중에 상태: node send-to-seedance.mjs --status ${sent.map((x) => x.id).join(" ")}`);
    return;
  }
  const all = [...resumed, ...sent];
  const deadline = Date.now() + 90 * 60 * 1000;
  const last = new Map();
  const lost = new Map();   // 지켜보는 사이 앱을 다시 켜 작업함에서 사라졌거나 앱이 답하지 않는 것 — 놓지 못했으니 '끝'으로 적지 않는다
  const gone = new Map(), heard = new Map(all.map((x) => [x.id, Date.now()]));   // 사라졌다는 답이 몇 번 이어졌나 · 마지막으로 답을 들은 때
  let open = all.map((x) => x.id);
  while (open.length && Date.now() < deadline) {
    for (const id of [...open]) {
      const x = all.find((y) => y.id === id), j = await jobView(x, spec.manual);
      const cards = j.messages || [];
      // 한 번 못 읽었다고 접지 않는다 — '없다'는 답이 세 번 이어지거나, 10분 동안 아무 답도 없을 때만(12/27)
      // 카드가 하나도 안 보이면(앱을 막 켰을 때) 바로 '없다'로 믿지 않는다 — 네 번 이어질 때만 아래로 내려가 '모름'이 된다
      const none = j.http === 200 && cards.length > 0 && cards.every((c) => c.status === "missing");
      if (none) { gone.set(id, (gone.get(id) || 0) + 1); heard.set(id, Date.now()); if (gone.get(id) < 4) continue; }
      else if (j.http === 200 && !(cards.length && cards.every((c) => c.status === "unknown"))) { gone.delete(id); heard.set(id, Date.now()); }
      else {
        if (j.http && j.http !== 200) gone.set(id, (gone.get(id) || 0) + 1);
        const why = gone.get(id) >= 3 ? "앱을 다시 켜 작업함에서 사라졌다" : Date.now() - heard.get(id) > SILENT_MS ? "앱이 10분째 답하지 않는다" : "";
        if (why) { lost.set(id, why); open = open.filter((y) => y !== id); }
        continue;
      }
      if (cards.length && !x.cards?.length) { x.cards = cards.map((c) => c.id); jobStatus(x.name, "sent", { ids: [id, ...x.cards] }); }
      // 기다리는 이유(얼굴 인증 · BytePlus 차례)도 같이 — 몇 번째 확인인지(tries)는 바뀔 때마다 찍지 않는다
      const line = cards.map((c) => (c.waiting ? `${c.status}(${WAIT_SHORT[c.waiting] || c.waiting})` : c.status)).join(", ");
      if (last.get(id) !== line) { log(`  ${j.name}: ${line || j.status}`); last.set(id, line); for (const c of cards) tellWait(c); }
      if (j.status === "done" || j.status === "failed") open = open.filter((x) => x !== id);
    }
    if (open.length) await sleep(5000);
  }
  if (open.length) log(`아직 안 끝난 요청 ${open.length}건 — 앱 화면에서 계속 진행된다(같은 명령을 다시 실행하면 보내지 않고 이어서 지켜본다)` +
    `${told.has("queue_full") ? ". BytePlus 차례를 기다리는 카드는 자리가 나면 저절로 나간다 — 다시 보내지 말 것" : ""}`);
  // 실패가 아니다 — 앱에서는 만들고 있을 수 있다. 실패로 알리면 다시 만들어 두 번 과금된다(12/27)
  for (const x of all) if (open.includes(x.id) || lost.has(x.id)) {
    ledgerSet(x.rid, { lost: true });
    jobStatus(x.name, "unknown", { reason: open.includes(x.id) ? "90분을 지켜봤는데 아직 만드는 중" : lost.get(x.id), ids: [x.id, ...(x.cards || [])] });
    if (lost.has(x.id)) { console.error(`${x.name} — ${lost.get(x.id)}. 만들어졌을 수 있다 — 다시 만들지 말고 앱 카드를 볼 것(같은 명령을 다시 실행하면 보내지 않고 이어서 본다)`); process.exitCode = 1; }
  }
  await showStatus(all.map((x) => x.id));
  if (WORKDIR) await placeResults(all, spec, WORKDIR);
  else if (SAVE_TO) await saveResults(all, spec.manual);
  // 끝난 것은 '끝'(다시 실행해도 건너뜀) · 확실히 못 만든 것은 기록에서 뺀다(다시 보낼 수 있게) · 안 끝난 것은 그대로(다시 실행하면 이어서)
  let failedCards = 0;
  for (const x of all.filter((x) => !open.includes(x.id) && !lost.has(x.id))) {
    const j = await jobView(x, spec.manual);
    if (j.http !== 200) continue;
    const cards = j.messages || [];
    // 카드를 하나도 못 찾으면 만들었는지 알 수 없다 — '끝'으로 적지 않고 다음 실행에서 묻는다 · 안 끝난 카드가 있으면 그대로 둔다
    if (cards.length && cards.every((c) => c.status === "missing")) {
      ledgerSet(x.rid, { state: "모름", note: "카드를 찾지 못함 — 지웠거나 앱이 아직 못 읽음" });
      jobStatus(x.name, "unknown", { reason: "앱에서 카드를 찾지 못함 — 지웠거나 앱이 아직 못 읽음", ids: [x.id, ...(x.cards || [])] });
      console.error(`${x.name} — 카드를 찾지 못했다(지웠거나 앱이 아직 못 읽음). 놓지 못했다 — 앱을 확인한 뒤 같은 명령을 다시 실행할 것`);
      process.exitCode = 1;
      continue;
    }
    if (!cards.every((c) => DONE.has(c.status) || c.status === "missing")) continue;
    {
      const okN = cards.filter((c) => c.status === "succeeded").length, bad = cards.find((c) => c.status === "failed"), short = cards.length - okN;
      const few = short ? `${cards.length}개 중 ${okN}개만 됨 — ${bad?.error || cards.find((c) => c.status !== "succeeded" && c.error)?.error || "나머지는 앱 카드를 볼 것"}` : "";
      // 만들어졌는데 파일을 못 받았으면 '완료'가 아니다(12/27 넷째) — 새 번호의 '또 만들기'로도 확인 없이 또 나가지 않게 lost 로 적는다. 다시 부르면 이어 받고,
      // 끝내 못 받으면 사용자가 확인한 뒤 그 기록 번호(--gone)로 한 벌 더 만들 수 있다(noFile — 만들어진 것이 확실해 '없다'가 아니어도 받아 준다)
      if (okN && NOT_PLACED.has(x.id)) {
        ledgerSet(x.rid, { lost: true, noFile: true });
        jobStatus(x.name, "unknown", { files: PLACED.get(x.name), ask: askTag(x, readLedger().find((r) => r.rid === x.rid) || {}), ids: [x.id, ...(x.cards || [])], reason: `앱에서 만들어졌는데 파일을 못 받음 — 새로 만들지 않는다(같은 것을 다시 부르면 이어 받는다)${few ? ` · ${few}` : ""}` });
      } else if (okN) jobStatus(x.name, "done", { files: PLACED.get(x.name), short, ...(few ? { reason: few } : (WORKDIR || SAVE_TO ? {} : { reason: "앱 카드에 있다(작업 폴더 · 저장 폴더 없음)" })) });
      else if (bad) jobStatus(x.name, cards.some((c) => MAYBE_CHARGED.test(String(c.error || ""))) ? "unknown" : "failed", { reason: bad.error || "카드가 실패했다" });
    }
    // 받지 못한 영상이 있으면 '끝'으로 적지 않는다 — 다시 실행하면 이어 받는다(예전엔 "놓았다"고 말하고 파일이 없었다)
    // 보내는 중에 끊겨 받았는지 모르는 카드("과금됐을 수 있어요")만 남았으면 '모름' — 다시 실행해도 보내지 않고 확인하라고 한다
    const oc = outcome(j);
    if (!NOT_PLACED.has(x.id)) ledgerSet(x.rid, oc === "다시" ? null : oc === "모름" ? { state: "모름", note: "보내는 중에 끊김 — 과금됐을 수 있음(앱 카드 확인)" } : { state: "끝" });
    failedCards += cards.filter((c) => c.status === "failed" && !CANCELLED.test(String(c.error || ""))).length;   // 사람이 취소한 것은 실패가 아니다
    // 과금됐을 수 있는 실패도 센다(모자라게 세지 않는다)
    if (x.rsv && j.http === 200 && cards.length) await x.rsv.settle(cards.filter((c) => c.status === "succeeded" || (c.status === "failed" && MAYBE_CHARGED.test(String(c.error || "")))).length);
  }
  if (NOT_PLACED.size || failedCards) {
    if (NOT_PLACED.size) console.error(`받지 못한 영상이 있다 — 앱이 다 받은 뒤 같은 명령을 다시 실행하면 이어 받는다(새로 만들지 않는다)`);
    if (failedCards) console.error(`실패한 카드 ${failedCards}개 — 위 '카드' 줄의 이유를 볼 것`);
    process.exitCode = 1;
  }
}

// 그 요청의 지금 상태 — 앱을 다시 켜 작업함에서 사라졌어도 카드는 남아 있으니, 기록해 둔 카드 id 로 읽는다
async function jobView(x, manual) {
  const j = await getSoft(`/api/agent/jobs/${encodeURIComponent(x.id)}`);
  if (j.http === 200 || !x.cards?.length) return j;
  const messages = [];
  for (const id of x.cards) {
    // 정말 없는 카드만 missing — 앱이 막 켜져 명령을 못 받는 순간(503)은 끝나지 않은 것으로 둔다(놓지도 않고 '끝'으로 적을 뻔했다)
    try { messages.push(await sendCommand(manual, "card.get", { id })); }
    catch (e) { if (e instanceof Stop && e.quiet) throw e; messages.push({ id, status: /카드를 찾지 못했습니다/.test(String(e.message)) ? "missing" : "unknown" }); }
  }
  return { http: 200, name: x.name, status: messages.every((c) => DONE.has(c.status) || c.status === "missing") ? "done" : "sent", messages };
}
// 영상 하나를 "받았나 보기 → 받기 → 놓기 → 목록에 적기" 까지 한 실행씩 — 같은 요청을 둘이 지켜보면(도는 중에 다시 부름 · 일부만 나간 뒤 다시 부름)
// 둘 다 '아직 없다'고 보고 같은 영상을 V001 · V002 로 두 벌 놓았다(12/27). 목록은 잠근 뒤에 읽는다
const oneAtATime = (dir, fn) => withSendLock(`place-${crypto.createHash("sha256").update(path.resolve(dir).toLowerCase()).digest("hex").slice(0, 12)}`, fn,
  { say: "  기다리는 중 — 다른 실행이 같은 폴더에 영상을 받고 있다" });
// 받지 못한 영상이 있는 요청 — '끝'으로 적지 않는다(다시 실행하면 이어 받는다)
const NOT_PLACED = new Set();
// 끝난 카드를 받아(card.download — 앱이 다운로드 폴더에 저장한다) 작업 폴더로 옮긴다: <작업 이름>_A.mp4, _B … 같은 이름이 있으면 _2.
// 어느 카드가 어느 파일인지는 그 폴더의 _목록.tsv 에 남긴다(프롬프트 북·검수 페이지가 읽는다).
const safeName = (s) => String(s || "job").replace(/[\\/:*?"<>|]+/g, "_").trim();
async function saveResults(sent, manual) {
  fs.mkdirSync(SAVE_TO, { recursive: true });
  let put = 0, had = 0;
  const list = path.join(SAVE_TO, "_목록.tsv");
  for (const x of sent) {
    const j = await jobView(x, manual);
    const done = (j.messages || []).filter((c) => c.status === "succeeded");
    for (const [k, c] of done.entries()) await oneAtATime(SAVE_TO, async () => {
      // 이미 받은 카드는 건너뛴다(목록의 세 번째 칸이 카드 · 다섯째가 파일)
      const old = (fs.existsSync(list) ? fs.readFileSync(list, "utf8") : "").split(/\r?\n/).map((l) => l.split("\t")).find((l) => l[2] === c.id);
      if (old) { had++; if (old[4] && fs.existsSync(path.join(SAVE_TO, old[4]))) placedAdd(x.name, path.join(SAVE_TO, old[4])); return; }
      let r;
      try { r = await sendCommand(manual, "card.download", { id: c.id }); }
      catch (e) { NOT_PLACED.add(x.id); log(`  못 받음 ${x.name} · 카드 ${c.id} — ${e.message}`); return; }
      const src = r?.path || r?.file || r?.saved;
      if (!src || !fs.existsSync(src)) { NOT_PLACED.add(x.id); log(`  못 받음 ${x.name} · 카드 ${c.id} — 앱이 저장 경로를 안 줬다(큰 파일이면 아직 받는 중일 수 있다)`); return; }
      const take = String.fromCharCode(65 + k);
      const ext = path.extname(src) || ".mp4";
      let dest = path.join(SAVE_TO, `${safeName(x.name)}_${take}${ext}`);
      for (let n = 2; fs.existsSync(dest); n++) dest = path.join(SAVE_TO, `${safeName(x.name)}_${take}_${n}${ext}`);
      try { fs.renameSync(src, dest); } catch { fs.copyFileSync(src, dest); fs.rmSync(src, { force: true }); }
      placedAdd(x.name, dest);
      fs.appendFileSync(list, `${fs.existsSync(list) ? "" : "작업\t테이크\t카드\ttask\t파일\n"}${[x.name, take, c.id, c.taskId || "", path.basename(dest)].join("\t")}\n`);
      put++;
      log(`  저장 ${dest}`);
    });
  }
  log(put ? `영상 ${put}개를 ${SAVE_TO} 로 옮겼다 · 목록 _목록.tsv` : had ? `영상 ${had}개는 이미 받아 뒀다 — 또 받지 않았다` : "옮긴 영상 없음 — 끝난 카드가 없거나 받지 못했다");
}

// 작업 폴더 — 끝난 카드를 받아(card.download) 씬·컷 폴더에 이름 규칙대로 옮긴다: <코드>_S010_C0010_V001_480.mov
// (꼬리는 해상도 — 초안 480(설명서의 초안 해상도) · 본편 1080 · 4k). 어느 카드가 어느 파일인지는 05_prompts/review/목록.tsv 에.
// 검수를 쓰는 작업은 받지 않는다 — 이름만 정해 목록에 "대기"로 적고, 검수 페이지가 앱 주소로 보여 준 뒤 OK·보류만 받는다
// (앱이 그 영상을 못 내주거나 회사 보관소가 없는 앱이면 예전처럼 받는다).
// 초안 해상도 — 앱 설명서의 모델마다 draft.resolution(2.5 는 480p · 2.6 은 480p 가 없다, 12/16). 설명서를 읽으면 채우고, 모르면 480p(옛 앱)
const DRAFT_RES = new Map();
const draftRes = (model) => String(DRAFT_RES.get(model) || "480p").toLowerCase();
const resTail = (st) => { const r = st?.draft ? draftRes(st.model) : String(st?.resolution || ""); return /^(\d+)p$/i.test(r) ? `_${r.replace(/p$/i, "")}` : r ? `_${r}` : ""; };
async function placeResults(sent, spec, work) {
  const remote = await remoteReview(work);
  let held = 0, put = 0, had = 0;
  for (const x of sent) {
    const pl = placeOf(spec, x.j, work, x.st);   // 보내기 전에 확인했다
    const dir = path.join(work, pl.rel);
    const j = await jobView(x, spec.manual);
    const done = (j.messages || []).filter((c) => c.status === "succeeded");
    for (const [k, c] of done.entries()) await oneAtATime(work, async () => {
      const old = readWorkList(work).find((r) => r["카드"] === c.id);   // 이미 놓은 카드는 건너뛰고 그 파일을 알려 준다
      if (old) { const f = path.join(work, ...String(old["폴더"] || "").split("/"), old["파일"] || ""); had++; if (old["파일"] && fs.existsSync(f)) placedAdd(x.name, f); return; }
      const tail = resTail(x.st);
      const row = { 폴더: pl.rel, 작업: x.name, 테이크: String.fromCharCode(65 + k), 모델: x.st?.model || "", 카드: c.id, task: c.taskId || "",
        씬: pl.scene || "", 컷: pl.cut || "", 범위: pl.range || "", 안: pl.version || "", 해상도: tail.slice(1), "받은 시각": new Date().toISOString(),
        프롬프트: takePrint(spec, x.j) };
      const ext = remote && /^[A-Za-z0-9._-]+$/.test(c.taskId || "") ? await mediaExt(c.taskId) : "";
      if (ext) {
        // 번호를 이어 매기도록 한 줄씩 바로 적는다(파일이 없으니 폴더로는 못 센다)
        const name = placeName(work, pl, "V", ext, x.name, tail);
        appendWorkList(work, [{ ...row, 파일: name, 받기: "대기" }]);
        held++;
        log(`  ${pl.rel}/${name} — 받지 않음(앱 주소로 검수)`);
        return;
      }
      fs.mkdirSync(dir, { recursive: true });   // 씬 · 컷 폴더 — 있으면 그대로
      let r;
      try { r = await sendCommand(spec.manual, "card.download", { id: c.id }); }
      catch (e) { NOT_PLACED.add(x.id); log(`  못 받음 ${x.name} · 카드 ${c.id} — ${e.message}`); return; }
      const src = r?.path || r?.file || r?.saved;
      if (!src || !fs.existsSync(src)) { NOT_PLACED.add(x.id); log(`  못 받음 ${x.name} · 카드 ${c.id} — 앱이 저장 경로를 안 줬다(큰 파일이면 아직 받는 중일 수 있다)`); return; }
      const name = placeName(work, pl, "V", path.extname(src) || ".mov", x.name, tail);
      const dest = path.join(dir, name);
      try { fs.renameSync(src, dest); } catch { fs.copyFileSync(src, dest); fs.rmSync(src, { force: true }); }
      appendWorkList(work, [{ ...row, 파일: name }]);
      put++;
      placedAdd(x.name, dest);
      log(`  ${pl.rel}/${name}`);
    });
  }
  if (held) log(`영상 ${held}개는 받지 않았다 — 검수 페이지가 앱 주소로 보여 주고, 저장할 때 OK·보류만 그 자리로 받는다(탈락은 받지 않는다) · 목록 ${path.relative(work, path.join(layoutOf(work).review, "목록.tsv"))}\n` +
    `  에이전트가 볼 접촉 시트: node make-review.mjs "${work}" --sheets`);
  if (put) log(`영상 ${put}개를 작업 폴더에 놓았다 · 목록 ${path.relative(work, path.join(layoutOf(work).review, "목록.tsv"))} — 검수 뒤 OK 는 그 자리, 보류는 보류 폴더, 탈락은 지운다`);
  if (!held && !put) log(had ? `영상 ${had}개는 이미 놓여 있다 — 또 받지 않았다` : "놓은 영상 없음 — 끝난 카드가 없거나 받지 못했다");
}

// 본편(card.final)을 받아 같은 번호로 — ABC_S010_C0010_V001_480.mov → ABC_S010_C0010_V001_1080.mov (4K 본편이면 _4k — 한 초안에 둘 다 있을 수 있다, 26.11.1801~).
// 꼬리는 본편 카드의 실제 해상도(card.get)를 따른다. 카드를 못 읽는 옛 앱이면 1080.
// 새 틀은 04_video_final/<씬>/<컷>(초안은 03_video_draft/<씬>/<컷>), 예전 틀은 초안 옆(컷 폴더). 초안이 보류 폴더에 있었어도 본편은 OK 자리에
async function saveFinal([draft, cardId]) {
  if (!draft || !cardId) fail("쓰는 법: --save-final <초안 파일> <본편 카드 id>");
  const spot = finalSpot(draft);
  startFinal(spot);
  jobStatus(spot.jobName, "sent", { reason: `본편 카드 ${cardId}`, ids: [cardId] });
  return takeFinal(spot, cardId, flag("--wait"));
}
// 본편 올리기 → 기다리기 → 받기를 한 번에(12/27) — 올리기만 앞에서 하고 받기를 따로 맡기면, 그 사이 끊겼을 때 카드 번호를 잃었다.
// 같은 초안 · 해상도 본편이 앱에 이미 있으면 새로 올리지 않고 그것을 이어 받는다(다시 불러도 두 번 과금되지 않는다)
async function finalRun([draft, raw]) {
  if (!draft || !raw) fail("쓰는 법: --final <초안 파일> @인자.json — { \"id\": 초안 카드 id, \"billing\": 과금 코드, \"resolution\"?: \"4k\", \"again\"?: 앞 기록 번호 }");
  await boardGuard(BOARD_STOP_DO);
  let a; try { a = readJsonArg(raw); } catch (e) { fail(`인자 JSON 을 못 읽음 — ${e.message}`); }
  if (!a?.id) fail("인자에 초안 카드 id 가 없다");
  const spot = finalSpot(draft), res = normFinal(a.resolution);
  startFinal(spot);
  jobStatus(spot.jobName, "sending");
  let r;
  try { r = await paidCommand("card.final", { id: a.id, ...(res === "4k" ? { resolution: "4k" } : {}), ...(a.again ? { again: a.again } : {}) }, a.billing, { resume: true }); }
  catch (e) { jobStatus(spot.jobName, e.unsure ? "unknown" : "failed", { reason: whyStop(e) || "앱 설명서가 바뀌어 올리지 않았다", ids: e.ids }); throw e; }   // 모르는 것 말고는 올리기 전에 멈춘 것이다
  if (!r.card) { jobStatus(spot.jobName, "unknown", { reason: "올렸는데 앱이 본편 카드 번호를 안 줬다 — 같은 명령을 다시 실행하면 앱에서 찾아 이어 받는다" }); fail("본편 카드 번호를 못 받음 — 앱 카드를 볼 것(같은 명령을 다시 실행하면 새로 올리지 않고 이어 받는다)"); }
  log(r.seen ? `앱에 이미 있는 본편(카드 ${r.card})을 이어 받는다 — 새로 올리지 않았다(과금 없음)` : `본편 올림 — 카드 ${r.card}(${res})`);
  jobStatus(spot.jobName, "sent", { reason: `${r.seen ? "앱에 이미 있는 " : ""}본편 카드 ${r.card}`, ids: [r.card] });
  return takeFinal(spot, r.card, true);
}
function startFinal({ work, jobName, scene, cut }) {
  STARTED = true; status({ t: "start", app: "seedance", dry: false, work: work || "", jobs: [{ name: jobName, scene, cut, asset: "" }] });
  CUR_JOB = jobName;
}
// 초안 파일 → 본편을 놓을 자리
function finalSpot(draft) {
  const draftPath = path.resolve(draft);
  const work = findWork(path.dirname(draftPath));
  // 받지 않은 초안(목록에 "대기" — 앱 주소로 검수)도 된다: 그 자리 이름으로 본편만 받는다
  const listed = work && readWorkList(work).some((x) => x["파일"] === path.basename(draftPath) && x["받기"] === "대기");
  if (!fs.existsSync(draftPath) && !listed) fail(`초안 파일이 없다: ${draftPath}`);
  const L = work ? layoutOf(work) : null;
  const draftDir = path.dirname(draftPath);
  let dir = [L?.hold, "보류", "hold"].includes(path.basename(draftDir)) ? path.dirname(draftDir) : draftDir;
  // 새 틀: 03_video_draft/<씬>/<컷> → 04_video_final/<씬>/<컷>
  if (L && !L.old) {
    const r = path.relative(work, dir).split(path.sep);
    if (r[0] === KIND_DIR.draft) dir = path.join(work, KIND_DIR.final, ...r.slice(1));
  }
  const stem = path.basename(draftPath, path.extname(draftPath));
  // 보드용 진행 줄 — 작업 이름은 초안 줄의 '작업'(보드가 받기 목록과 맞춘다), 씬 · 컷은 놓을 자리에서
  const jobName = (work && readWorkList(work).find((x) => x["파일"] === path.basename(draftPath))?.["작업"]) || stem;
  const sc = path.relative(work || dir, dir).split(path.sep), scene = sc.find((x) => /^S\d{3}$/.test(x)) || "", cut = sc.find((x) => /^C\d{4}$/.test(x)) || "";
  return { draftPath, work, dir, stem, jobName, scene, cut };
}
async function takeFinal({ draftPath, work, dir, stem, jobName }, cardId, wait) {
  const manual = rememberedManual();
  if (!manual) fail("설명서를 먼저 읽을 것 — node send-to-seedance.mjs --manual");
  // 실패가 아니라 '확인 못 함' — 앱에서는 만들고 있을 수 있다. 다시 부르면 새로 올리지 않고 이어 받는다
  const unknown = (why) => { jobStatus(jobName, "unknown", { reason: why, ids: [cardId] }); fail(`${why} — 다시 올리지 말고 앱 카드를 볼 것(카드 번호로 다시 받을 수 있다: ${cardId})`); };
  let card = null, miss = 0, heard = Date.now();
  const look = async () => {
    try { card = await sendCommand(manual, "card.get", { id: cardId }); miss = 0; heard = Date.now(); }
    catch (e) {
      if (e instanceof Stop && e.quiet) throw e;
      if (/카드를 찾지 못/.test(String(e.message))) { miss++; heard = Date.now(); }   // 앱이 답은 했는데 카드가 없다(지웠거나 번호가 틀림)
    }
  };
  await look();
  if (wait) {   // 본편이 끝날 때까지 — 끝난 뒤에야 받을 수 있다(안 끝났으면 card.download 가 못 준다)
    const until = Date.now() + 6 * 3600e3;
    while (!(card && !miss && DONE.has(card.status))) {
      if (miss >= 4) unknown(`본편 카드 ${cardId} 가 앱에 없다(지웠거나 번호가 틀렸다)`);   // 예전엔 지운 카드도 6시간을 기다렸다(12/27)
      if (Date.now() - heard > SILENT_MS) unknown("앱이 10분째 답하지 않아 본편이 끝났는지 모른다");
      if (Date.now() > until) unknown(`본편 카드 ${cardId} 가 6시간 안에 끝나지 않았다`);
      await sleep(15000);
      await look();
    }
    if (card.status !== "succeeded") {
      const why = `본편이 ${card.status === "failed" ? "실패했다" : `끝났다(${card.status})`}${card.error ? ` — ${card.error}` : ""}`;
      if (MAYBE_CHARGED.test(String(card.error || ""))) unknown(why);
      jobStatus(jobName, "failed", { reason: why, ids: [cardId] });
      fail(why);
    }
  }
  if (card?.draft || card?.settings?.draft) fail(`${cardId} 는 초안 카드다 — 본편 카드 id(card.final 결과의 card)를 줄 것`);
  const tail = resTail({ resolution: card?.settings?.resolution || "1080p" });   // _1080 · _4k
  // 초안 꼬리(_480 · 2.6 처럼 다른 초안 해상도면 그 꼬리)를 본편 꼬리로 바꾼다
  const base = stem.replace(/_(?:\d{3,4}|4k)$/i, "");
  return oneAtATime(work || dir, async () => {
  // 받기 전에 먼저 본다 — 받은 뒤 멈추면 다운로드 폴더에 파일이 남는다. 이 카드를 이미 받아 뒀으면 그 파일로 끝(또 불러도 된다),
  // 다른 카드의 본편이 그 이름이면(다시 만든 것) 덮어쓰지 않고 _2, _3 을 붙인다
  const mine = work && readWorkList(work).find((x) => x["카드"] === String(cardId) && x["파일"] && fs.existsSync(path.join(work, ...String(x["폴더"] || "").split("/"), x["파일"])));
  if (mine) {
    const f = path.join(work, ...String(mine["폴더"] || "").split("/"), mine["파일"]);
    jobStatus(jobName, "done", { files: [f], ids: [cardId] });
    return log(`이 본편은 이미 받아 뒀다: ${f}`);
  }
  const taken = (s) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => path.basename(f, path.extname(f)).toLowerCase() === s.toLowerCase());
  let finalStem = `${base}${tail}`;
  for (let i = 2; taken(finalStem); i++) finalStem = `${base}_${i}${tail}`;
  const r = await sendCommand(manual, "card.download", { id: cardId });
  const src = r?.path || r?.file || r?.saved;
  if (!src || !fs.existsSync(src)) {
    const why = `본편 카드 ${cardId} 를 못 받음 — 아직 안 끝났거나 앱이 저장 경로를 안 줬다`;
    if (wait) unknown(why);   // 만들어지긴 했다 — 실패로 알리지 않는다
    fail(why);
  }
  const ext = path.extname(src) || path.extname(draftPath) || ".mov";
  const dest = path.join(dir, `${finalStem}${ext}`);
  if (fs.existsSync(dest)) fail(`이미 있다: ${dest} — 덮어쓰지 않는다`);
  fs.mkdirSync(dir, { recursive: true });   // 초안을 받지 않았거나 새 틀이면 폴더가 아직 없다
  try { fs.renameSync(src, dest); } catch { fs.copyFileSync(src, dest); fs.rmSync(src, { force: true }); }
  // 작업 폴더를 찾았으면 목록에 남긴다
  if (work) {
    const prev = readWorkList(work).find((x) => x["파일"] === path.basename(draftPath)) || {};
    appendWorkList(work, [{ ...prev, 폴더: path.relative(work, dir).split(path.sep).join("/"), 파일: path.basename(dest), 카드: cardId, task: card?.taskId || "", 해상도: tail.slice(1),
      "받은 시각": new Date().toISOString(), 받기: "" }]);
  }
  jobStatus(jobName, "done", { files: [dest], ids: [cardId] });
  log(`본편을 받아 ${dest} 로 옮겼다`);
  });
}

main().then(() => { if (STARTED) status({ t: "end", ok: !ANY_FAILED && !process.exitCode }); }).catch((e) => {
  stopStatus(whyStop(e) || "앱 설명서가 바뀌어 멈춤 — 출력된 새 설명서를 읽고 jobs.json 의 manual 을 바꿔 다시 실행할 것");
  if (!(e instanceof Stop && e.quiet)) console.error(`멈춤: ${whyStop(e)}`);
  if (STARTED) status({ t: "end", ok: false });
  process.exitCode = 1;
});
