#!/usr/bin/env node
// 실행 중인 나노바나나 앱으로 생성 작업을 보낸다 — 앱 자체의 주소로, 앱이 평소대로 만들고 기록한다.
//
// 앱 코드를 따로 불러와 생성하면(헤드리스) 앱 화면은 아무것도 모른다. 이 스크립트는 앱 자체의 주소로 보낸다.
// 그래서 앱 탭에 진행 표시가 뜨고, 완성되면 그 탭 갤러리에 들어오고, 과금도 앱이 평소대로 기록한다.
//
// 앱 v2026-10-2001 부터(앱이 /api/projects 의 agent_pid 로 알린다): 보낼 탭(pid)과 그 작업의 프롬프트·설정·레퍼런스를
// 한 요청에 실어 보낸다 — 화면의 탭도, 그 탭의 입력칸도 바뀌지 않는다(사용자 10/20 "탭 이동 없이"). 결과는 묶음 id 로 찾는다.
// 그 전 앱: 탭을 지정할 수 없어 정한 탭이 화면에 떠 있을 때 그 탭 입력칸에 넣고 Generate → 입력칸을 원래대로 돌려놓는다
// (탭이 화면에 없으면 사람이 누를 때까지 기다린다). 앱은 작업마다 그 순간의 설정을 스냅샷으로 저장해 각자 제 설정으로 생성된다.
//
// 팀·프로젝트(과금)는 사람이 고른다 — 에이전트가 짐작해 넣지 않는다. 확인 안 된 탭이면 보내지 않고 명단을 내주고, 사용자가 대화에서 고른 값만
// --set-billing 으로 그 탭에 넣는다(사용자 11/4). 앱에서 고르겠다면 탭 옆 "!" · 우클릭(탭을 안 옮기고 고른다).
//
// 읽기에 /api/status 와 /api/events 는 절대 쓰지 않는다 — status 는 읽는 순간 앱의 '창 닫기
// 요청' 신호를 지우고, events 는 꺼내 가는 큐라 앱 화면의 팝업을 가로챈다. 진행 상황은
// /api/projects 의 탭 요약으로 본다.
//
// 로그인과 사용 기록: 작업마다 앱에 넣기 직전에 프리윌 스튜디오 MCP 커넥터에 "누가·어느 PC·무슨 모델·몇 장" 을 남기고
// 하루 한도를 묻는다 — 표(사용 기록용 토큰)가 없거나 커넥터에 닿지 않으면 보내지 않는다. 프롬프트·그림은 보내지 않는다.
// 표는 이 스크립트가 커넥터에서 직접 받아 사용자 폴더에 둔다(12시간): 없으면 "표 승인 필요 — 요청 번호" 를 내고 멈춤 →
// 에이전트가 freewill_ticket(요청 번호) → 같은 명령을 다시 실행하면 받아 간다. 표가 대화에 나오지 않게(아래 loadTicket).
//
// 한도 (MCP 로 보내는 것 — 대량 생성을 생각 없이 돌리는 걸 막는다. 앱에서 직접 만드는 건 막지 않는다):
//   - 앱 전체에서 동시에 진행 중인 이미지 10장까지(사람이 Generate 한 번에 넣는 최대와 같다). 넘으면 앞의 것이
//     끝날 때까지 기다렸다가 다음 작업을 넣는다. 기다리는 동안 탭 입력칸은 사람 것으로 돌려 둔다.
//   - 한 사람 하루 1000장(커넥터가 센다). 넘으면 아무것도 보내지 않고 멈춘다.
//
//   node send-to-nanobanana.mjs jobs.json            보내기
//   node send-to-nanobanana.mjs jobs.json --watch    보내고 끝날 때까지 지켜본 뒤 새 파일 목록(작업별)
//   node send-to-nanobanana.mjs jobs.json --save-to <폴더>
//                                                    지켜본 뒤 새 그림을 그 폴더로 복사(<작업 이름>_A.png · _목록.tsv) —
//                                                    앱 저장 폴더의 원본은 그대로 둔다(옮기면 앱 갤러리에서 사라진다)
//   node send-to-nanobanana.mjs jobs.json --again=a,b
//                                                    24시간 안에 이미 보낸 a · b 를 또 보냄 — 사용자에게 물은 뒤에만(돈이 든다), 또 만들 작업만 이름으로.
//                                                    없으면 이미 보낸 것은 건너뛰고(새 앱은 안 끝난 것을 이어서 지켜보고 놓는다), 앱에 들어갔는지
//                                                    모르는 작업은 보내지 않는다 — 끊긴 뒤 같은 명령을 다시 실행해도 두 번 과금되지 않게
//   node send-to-nanobanana.mjs jobs.json --keep     (옛 앱) 탭 입력값을 되돌리지 않음
//   node send-to-nanobanana.mjs --tab "K" jobs.json  K 탭으로 보냄(jobs.json 의 "tab" 과 같다 — 둘이 다르면 멈춘다). 새 앱은 화면을 안 바꾸고 바로,
//                                                    옛 앱은 K 가 화면에 없으면 사람이 K 를 누를 때까지 기다렸다 이어서 넣는다
//   node send-to-nanobanana.mjs --create-tab "K"     (새 앱, 사용자가 "만들어"라고 했을 때만) 화면을 안 바꾸고 K 탭을 만든다 —
//                                                    새 탭은 과금이 비어 있다. 내주는 명단에서 사용자가 고른다
//   node send-to-nanobanana.mjs --choices            탭 · 팀 · 프로젝트 명단과 묻는 법 — 사용자에게 줄 선택지. 아무것도 안 바꾼다
//   node send-to-nanobanana.mjs --set-billing --tab "K" --team "팀 이름" --project "프로젝트 이름"
//                                                    (새 앱, 사용자가 대화에서 고른 값만) K 탭 과금을 넣는다 — 명단 이름 그대로만 받고, 화면 탭은 안 바뀐다.
//                                                    이미 다른 과금이 골라진 탭은 사용자가 바꾸라고 했을 때만 --change
//   (덧붙임) --no-board 는 윈도 PC 에서 보드를 깔 수 없거나 보드 서버를 켤 수 없을 때 사용자가 그래도 보내라고 했을 때만(12/5 — 보드가 없으면 깔고 새 채팅에서). 환경 변수 FREEWILL_STATUS_FILE(절대 경로)이 있으면
//   진행을 JSON 줄로 덧붙이고(보드용), FREEWILL_FROM_BOARD=1 은 보드가 이 스크립트를 돌릴 때 붙인다(보드 안내 멈춤을 건너뜀)
//
// jobs.json:
//   {
//     "guide": "지침 버전 (freewill_guide(\"start\") 맨 위의 값) — 지침이 바뀌었으면 스크립트가 다시 읽으라고 멈춘다",
//     "tab": "보낼 탭 이름 — 사용자가 이 작업용으로 만들어 둔 탭(팀·프로젝트가 골라져 있어야 한다). 탭이 둘 이상이면 꼭 적는다(비우면 멈춘다).
//             과금은 탭에 달려 있어 한 파일은 한 탭 — 프로젝트(탭)가 여럿이면 탭마다 파일 하나(작업 줄에 tab · billing 을 적으면 멈춘다)",
//     "billing": "확인 카드에 보여 준 과금 — dry-run 의 '과금 A팀 · [00P00]…' 이름 그대로(팀까지). 보낼 때 꼭 적는다. 그 탭 과금과 다르거나 보내는 도중 바뀌면 멈춘다",
//     "work": "작업 폴더(사용자가 알려 준 프로젝트 폴더) — dry-run 이 <작업 폴더>/05_prompts/review/보낼것.json(예전 틀은 _검수) 에 레퍼런스를 남겨
//              작업 페이지의 '보낼 것'에 그림으로 뜨고, 끝나면 결과를 씬 · 컷 폴더에 놓는다(지켜보기를 켜지 않아도 기다렸다 놓는다)",
//     "code": "프로젝트 코드(예: ABC) — 파일 이름 맨 앞. 한 번 적으면 작업 설정(05_prompts/review/settings.json)에 남는다",
//     작업마다 "scene": "S010", "cut": "C0010" → <작업>\02_images\S010\C0010\ABC_S010_C0010_I001.png (번호는 그 컷에서 이어서)
//              또는 "asset": "character|location|prop|reference"(인물 · 로케이션 · 프랍 · 참고도 됨) → <작업>\01_assets\character\<작업 이름>_A.png
//              "version": "A"(A/B안 — 목록에 남김), "covers": "C0010~C0040"(한 장이 여러 컷을 덮으면)
//     "defaults": { "model": "gpt-image-2.6-sunburst", "resolution": "4K", "aspect": "16:9",
//                   "quality": "max", "count": 1 },
//     비운 칸은 앱 탭 값을 따르지 않는다 — 모델은 꼭 적고(비우면 멈춘다), 나머지는 그 모델의 시작 값(해상도 — 앱이 정한 시작 값, 없으면 맨 위 · 품질은 맨 위) · 기본(비율 GPT 1:1 · 그 밖 auto, 1장). dry-run 줄에 나온 값이 그대로 나간다
//     "complexity": GPT Image 2.6 전용(low · medium · high) — defaults 또는 작업마다. 렌더링 전에 얼마나 계획할지, 요금은 같고 비우면 high. 다른 모델에 적으면 멈춘다.
//              한 곳만 고치는 편집은 low(높으면 시키지 않은 곳까지 바꿀 수 있다), 글자 · 복잡한 구도는 high — references/image-prompting.md 1절
//     "output_format": "gif" | "svg" — GPT 2.6 이상, 사용자가 시켰을 때만(앱 v2026-11-0502~). 안 적으면 PNG. GIF 는 "gif_size" · "gif_frames" · "gif_frame_ms", SVG 는 레퍼런스 불가 — references/image-prompting.md 9절
//     FLUX · Recraft · Ideogram · Muse(앱 v2026-12-2501~) 전용 칸 — 그 모델 작업에만 적는다(references/image-prompting.md 11~14절): FLUX "grounding": "off" | "auto" | "force",
//              Recraft "colors": ["#RRGGBB", …](10개까지) · "background_color": "#RRGGBB" · "style_match": "flexible" | "precise"(레퍼런스가 있을 때만), Ideogram "magic_prompt": true.
//              FLUX · Ideogram 은 레퍼런스가 있으면 "resolution": "source"(첫 레퍼런스와 같은 크기). Recraft 벡터 모델은 늘 SVG — output_format 은 안 적는다
//     그 밖의 설정도 앱에 있는 이름이면 그대로 넘어간다 — 앱에 새 옵션이 생겨도 이 스크립트를 안 고친다. 모델은 read-local-apps 의 "계열 SOTA" 표에서
//     "jobs": [
//       { "name": "char_01", "prompt": "...", "refs": [{ "path": "C:/path/a.png", "why": "her face and hair only — the outfit comes from the text" }] },
//       { "name": "loc_01", "prompt": "...", "model": "seedream-5-5-261028", "resolution": "2K" }
//     ]
//   }
// 프롬프트 본문은 영어(그림에 넣을 글자만 따옴표 안에 그 언어로) — 한국어 본문이면 보내지 않는다. 일부러면 "prompt_language": "ko".

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const NB = process.env.FREEWILL_NB_URL || "http://127.0.0.1:5656";
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => { const i = args.indexOf(f); if (i >= 0) return args[i + 1]; const e = args.find((a) => a.startsWith(`${f}=`)); return e ? e.slice(f.length + 1) : null; };
const file = args.find((a, i) => !a.startsWith("--") && !["--tab", "--save-to", "--create-tab", "--team", "--project"].includes(args[i - 1]));
const CREATE_TAB = opt("--create-tab");
const CHOICES = flag("--choices");
const SET_BILLING = flag("--set-billing");
const SAVE_TO = opt("--save-to");
const WATCH = flag("--watch") || Boolean(SAVE_TO);
const KEEP = flag("--keep");
const DRY = flag("--dry-run"); // 앱 연결·탭·팀/프로젝트만 확인하고 아무것도 보내지 않음 (비용 0)
const TAB = opt("--tab");
const SETTING_KEYS = ["model", "aspect", "resolution", "quality", "count", "custom_w", "custom_h", "openai_bg_transparent"];
// 작업 줄에서 스크립트가 쓰는 칸 — 나머지는 앱 설정으로 넘긴다(아래 extrasOf)
const JOB_OWN = new Set(["name", "prompt", "refs", "user_format", "refWhy", "key", "nth", "legacy", "same", "refSig", "prompt_language", "scene", "cut", "asset", "version", "covers"]);
const gpt26Up = (m) => Number(String(m).match(/^gpt-image-(\d+(?:\.\d+)?)/)?.[1] || 0) >= 2.6;   // complexity · GIF · SVG 가 있는 GPT
const isGpt = (m) => /^gpt-image/.test(String(m));
// 회사마다 다른 전용 칸(앱 v2026-12-2501~ vendors.py) — 앱은 설정 답의 vendor_opts 안에 두지만 요청에는 다른 설정과 나란히 적는다
const VENDOR_OPTS = ["grounding", "magic_prompt", "colors", "background_color", "style_match"];
const GIF_DEFAULT = { size: "512x512", frames: 9, ms: 200 };   // 앱 기본과 같은 값 — 늘 적어 보내므로 앱 기본이 바뀌어도 카드와 실제는 같다
// 탭에만 있는 칸 — 에이전트 요청에는 안 쓰인다. 적어 두면 시킨 폴더 · 이름으로 안 나오는데 아무도 모른다(앱은 보낸 뒤에야 ignored 로 알려 준다)
const TAB_ONLY = /^(output_dir|fixed_prompt|prompt_sections|naming_\w+|gallery_columns|ref_limit|quality_chosen|gif_limits)$/;
// 회사 API 이름으로 적기 쉬운 칸 — 알리기만 하면 그 값 없이(비율 · 투명이 빠진 채) 돈이 나간다. 값은 앱의 칸 이름, 빈칸은 앱에 없는 기능. 앱에 그 칸이 생기면 저절로 통과한다
const WRONG_KEY = { aspect_ratio: "aspect", ratio: "aspect", image_size: "resolution", size: "resolution", width: "custom_w", height: "custom_h", n: "count", num_images: "count", format: "output_format",
  background: "openai_bg_transparent", transparent: "openai_bg_transparent", images: "refs", ref_paths: "refs", references: "refs",
  seed: "", negative_prompt: "", mask: "", markup: "", output_compression: "", input_fidelity: "", strength: "", upscale: "" };
// 연결 거부가 아닌 연결 실패는 실행 환경(Codex 샌드박스 등)이 네트워크를 막은 것일 수 있다.
// 보드 서버가 돌릴 때(FREEWILL_FROM_BOARD=1)는 샌드박스 밖이다 — 연결이 끊기면 앱 쪽 문제(12/6 시나리오 QA: "샌드박스가 막는다"고 잘못 안내함)
const BLOCKED = process.env.FREEWILL_FROM_BOARD === "1"
  ? "앱이 답하지 않는다(켜는 중 · 멈춤 · 다른 프로그램이 그 주소를 씀) — 프리윌 도구 서버는 샌드박스 밖에서 돌아 실행 환경 문제가 아니다. 사용자에게 앱 창이 떠 있는지 보고, 멈췄으면 앱을 껐다 켜 달라고 한 뒤 같은 도구를 다시 부를 것"
  : "이 실행 환경이 네트워크를 막고 있다(예: Codex 샌드박스 — network_access 꺼짐). 앱이 켜져 있어도 이렇게 나온다. 네트워크가 허용된 상태(샌드박스 밖, 실행 승인)로 이 명령을 다시 실행할 것";
const MAX_IN_FLIGHT = 10;   // 앱 전체에서 동시에 진행 중인 이미지
const GENERATE_MS = 5 * 60 * 1000;   // /api/generate 답을 기다리는 시간
const SAME_ID_MS = 30 * 60 * 1000;   // 같은 묶음 id 로 묻지 않고 다시 보내도 되는 때 — 앱은 끝난 묶음을 탭당 50개만 기억해, 오래되면 있었던 묶음도 처음 보는 id 가 된다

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
const rateOf = (tbl, res) => { const k = Object.keys(tbl || {}).find((x) => x.toLowerCase() === String(res ?? "").toLowerCase()); return k === undefined ? undefined : Number(tbl[k]); };
const GUIDE_STALE = (had) => `지침이 바뀌었다 (이 대화가 읽은 지침 ${had || "버전 없음"} → 지금 ${FREEWILL_GUIDE}) — ` +
  `freewill_guide("start") 를 다시 받아 읽고 바뀐 규칙대로 프롬프트·확인 카드를 고친 뒤, jobs.json 에 "guide": "${FREEWILL_GUIDE}" 를 ` +
  "적어 다시 실행할 것. 프롬프트·설정이 달라졌으면 확인 카드부터 다시. 사용자에게 지침 버전 얘기는 하지 않는다";
// 이 스크립트를 받은 뒤 지침이 바뀜 — 커넥터가 사용 기록 답에 지금 버전을 알려 준다(스크립트는 만료되지 않으니 이걸로 옛 스크립트를 걸러 낸다)
const SCRIPT_OLD = (now) => `이 스크립트를 받은 뒤 지침이 바뀌었다(스크립트 ${FREEWILL_GUIDE} → 지금 ${now}) — freewill_guide("start") 를 다시 받아 읽고 ` +
  `freewill_script("send-to-nanobanana") 로 스크립트도 새로 받아, 바뀐 규칙대로 프롬프트·확인 카드를 고친 뒤 jobs.json 에 "guide": "${now}" 를 적어 다시 실행할 것. ` +
  "사용자에게 지침 버전 얘기는 하지 않는다";

let token = "";
const log = (...m) => console.log(...m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 채팅 안 보드용 진행 파일 — FREEWILL_STATUS_FILE(절대 경로)이 있을 때만 JSON 한 줄씩 덧붙인다. 없으면 아무것도 안 하고, 쓰기가 실패해도 멈추지 않는다
const STATUS_FILE = process.env.FREEWILL_STATUS_FILE || "";
function status(o) { if (!STATUS_FILE) return; try { fs.appendFileSync(STATUS_FILE, JSON.stringify({ ...o, at: new Date().toISOString() }) + "\n"); } catch {} }
// 살아 있다는 표시(12/27 넷째) — 진행 파일의 고친 시각을 30초마다 새로 한다. 차례를 오래 기다리는 보내기를 '끊김 · 과금 없음'으로 알리지 않게
if (STATUS_FILE) (function beat(first) { if (!first) try { const t = new Date(); fs.utimesSync(STATUS_FILE, t, t); } catch {} setTimeout(beat, 30000).unref(); })(true);
let STARTED = false, ANY_FAILED = false, CUR_JOB = "";
// state "unknown" = 확인 못 함(앱에 들어갔을 수 있거나 아직 만드는 중인데 더 못 지켜봄) — '실패'와 다르다. 실패로 알리면 다시 만들어 두 번 과금된다(12/27)
// ids = 이 작업으로 보낸 묶음 번호 — 기다리기가 이름이 아니라 이 번호로 결과를 찾는다(같은 이름으로 두 번 보내면 앞 결과를 뒤 것으로 알렸다, 12/27)
// resumed = 전에 보낸 것을 이어 받음(새로 나간 돈 없음) · ask = 사용자 확인 뒤 다시 보낼 때 쓸 기록 번호 — 멈춤 글은 600자에서 잘려, 작업이 여럿이면 번호가 없어졌다(12/27 셋째 검토)
// short = 됐는데 모자란 개수(2개 중 1개만 · 4장 중 3장만) — '완료'로만 알리면 모자란 줄 모른다(12/27 넷째 검토). 까닭은 reason 에
const jobStatus = (name, state, { files, reason, ids, resumed, ask, short } = {}) => {
  if (DRY || !STATUS_FILE) return;
  if (state === "failed" || state === "unknown") ANY_FAILED = true;
  status({ t: "job", name, state, ...(files?.length ? { files } : {}), ...(ids?.filter(Boolean).length ? { ids: ids.filter(Boolean) } : {}), ...(reason ? { reason: String(reason).slice(0, 200) } : {}), ...(resumed ? { resumed: true } : {}), ...(ask !== undefined ? { ask } : {}), ...(short > 0 ? { short } : {}) });
};
const stopStatus = (m) => status({ t: "stop", reason: String(m ?? "").slice(0, 600) });
// 이 PC 에 프리윌 도구 서버(등록 이름 freewill-tools — 12/21 전엔 freewill-board · 12/8 부터 채팅 안 결과 보드는 없음)가 깔린 윈도 PC 에서는 이 스크립트를 명령으로 직접 돌려 보내지 않는다 —
// 보내기는 도구(freewill_estimate → 확인 카드 → freewill_send)로: 견적 번호 그대로 나가고 · 대화마다 작업이 안 섞이고 · 기다리기(freewill_wait)가 추적한다.
// 12/5 다른 PC 에서 서버가 꺼져 GPT 대화에 도구가 안 붙자 옛 안내("도구가 없으면 --no-board")대로 명령으로 보냈다. 이제: 서버가 켜져 있으면 --no-board 도
// 안 통하고 "새 채팅에서 다시"로 멈춘다. 꺼져 있으면 아무것도 안 보내고 에이전트에게 켜는 명령(로그인 때 켜는 시작프로그램)과 할 말을 준다 —
// 이 스크립트는 다른 프로그램을 실행하지 않는다(커넥터 스크립트 검사). --no-board 는 서버가 꺼져 있고 켤 수도 없는데 사용자가 그래도 보내라고 했을 때만.
const BOARD_ASK = "사용자에게 \"새 채팅에서 같은 요청을 한 번 더 해 주세요\"라고만 말하고 멈춘다(새 채팅엔 프리윌 도구가 붙는다 — GPT 는 새 채팅에도 안 붙으면 트레이에서 앱을 껐다 켠 뒤). " +
  "명령으로 직접 보내지 않는다 — --no-board 는 도구 서버가 켜져 있으면 안 통한다.";
const BOARD_INSTALL = "이 PC 엔 프리윌 도구(이 PC 의 도구 서버)가 아직 없다 — 아무것도 안 보냈다. 확인 카드 · 보내기 · 기다리기는 이 도구로 하니 먼저 깐다(묻지 않음 — 팀 기본): " +
  "freewill_script(\"install-board\") 로 받은 설치 스크립트를 그 안내대로 한 번 실행(Node · ffmpeg 가 없으면 알아서 받음 · Codex 는 네트워크 허용으로). " +
  "깔리면 사용자에게 \"프리윌 도구를 깔았어요 — Claude 는 새 채팅, GPT 는 트레이에서 앱을 한 번 껐다 켠 뒤 새 채팅에서 같은 요청을 다시 해 주세요\"라고만. " +
  "설치가 안 되고 사용자가 그래도 지금 보내라고 하면 그때만 같은 명령 끝에 --no-board.";
const BOARD_STOP = "이 PC 엔 프리윌 도구가 있어요 — 보내기는 도구 freewill_send 로 한다(견적 번호 그대로 · 대화마다 작업이 안 섞임 · 결과는 앱 화면에서). 확인은 freewill_estimate(돈 안 듦). " +
  "이 대화에 freewill_send 도구가 없으면(도구가 이 대화에 안 붙음) " + BOARD_ASK;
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

// 보낸 기록(사용자 11/2 "나노바나나도 똑같이") — 끊긴 대화가 같은 명령을 다시 돌리거나 앱을 다시 켜도 같은 그림을 또 만들지 않게
// 작업마다 사용자 폴더에 남긴다: 앱에 넣기 직전 '보내는 중' → 묶음 id 와 '보냄' → 결과까지 봤으면 '끝'.
// 24시간 안에 같은 것(탭·프롬프트·설정·레퍼런스·놓을 곳 — 이름은 안 본다)을 다시 보내면 보냄·끝은 건너뛰고(새 앱은 안 끝난 것을
// 이어서 지켜보고 놓는다), 앱에 들어갔는지 모르는 것은 멈춘다(이쪽이 만든 묶음 id 면 앱이 안 꺼진 동안은 같은 id 로 다시 보낸다 — 두 번 안 만든다).
// 다 실패한 묶음은 값이 안 나간 게 확실할 때만 기록에서 빼서 다시 보낸다 — 그 밖에는 묻는다. 형식으로 짐작하지 않는다.
// 일부러 또 만들 때만 --again=<작업 이름,…> — 돈이 드니 사용자에게 물은 뒤, 또 만들 작업만 이름으로. 이름 없는 --again 은 받지 않는다
// (파일 안의 이미 보낸 작업까지 또 나가므로 — 11/2 검수).
const AGAIN_ARG = args.find((a) => a === "--again" || a.startsWith("--again="));
const AGAIN = new Set((AGAIN_ARG || "").slice(8).split(",").map((s) => s.trim()).filter(Boolean));
// 또 만들기의 번호(12/27) — 보낸 기록에 같이 남겨, 끊긴 뒤 같은 요청을 다시 불러도 이미 나간 작업은 또 보내지 않는다(전에는 --again 이면 기록을 아예 안 봐
// 끊겼다 다시 부르면 전부 또 나갔다). 도구(freewill_send)는 견적 번호를 준다. 안 주면 24시간 안에 --again 으로 보낸 같은 작업을 찾는다.
// 그 뒤로 한 벌 더 만들려면 새 번호(--again-id=2, 도구면 새 견적)로 — 그래야 '다시 부른 것'과 '또 만들라는 것'이 갈린다
const AGAIN_ID = (args.find((a) => a.startsWith("--again-id=")) || "").slice(11).trim();
const AGAIN_MORE = "--again=작업 이름 --again-id=새번호";
const RUN_AT = Date.now();
const LEDGER = path.join(os.homedir(), ".freewill-studio", "nanobanana-sent.json");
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
      `사용자에게 알리고, 마지막 정상본(${LEDGER}.bak)으로 바꿔 놓을지 정하게 할 것 — 그 사이 보낸 것이 빠졌을 수 있으니 앱 갤러리를 먼저 확인`);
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
// 작업의 마지막 기록 — 11/2 낮 판 기록(같은 작업이 같은 키로 여러 줄)은 몇 번째인지로 짝짓는다(11/4 뒤엔 없어도 됨)
const lastOf = (j) => { const l = readLedger(); return l.filter((x) => x.key === j.key).pop() || l.filter((x) => x.key === j.legacy)[j.nth - 1]; };
// 이 '또 만들기'로 이미 보낸 기록 — 번호를 줬으면 그 번호, 안 줬으면 24시간 안의 --again 기록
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
// 탭 이름 · 놓을 곳만 바뀌어도 같은 그림이 또 나가지 않게 — 내용(과금 · 프롬프트 · 설정 · 레퍼런스 파일 내용)이 같은 기록을 찾는다(탭 이름은 저장할 때도 바뀐다)
const sameContent = (j) => readLedger().filter((x) => x.same === j.same).pop();
// 못 읽으면 멈춘다 — 빈 값으로 두면 "내용이 바뀐 새 작업"이 되어 또 나간다(백신 · 편집 프로그램이 잠깐 잡고 있을 때)
const fileSig = (fp) => { try { return crypto.createHash("sha256").update(fs.readFileSync(fp)).digest("hex").slice(0, 16); } catch (e) { throw new Stop(`레퍼런스 파일을 못 읽어 보내지 않았다(${path.basename(fp)} — ${e.code || e.message}) — 다른 프로그램이 잡고 있으면 닫은 뒤 같은 명령을 다시 실행할 것`); } };
// 업데이트 전에 보낸 줄(내용 지문이 없다) — 그 뒤 모델을 적어 키가 바뀌면 같은 작업인지 알 수 없으니, 이름이 같으면 묻는다. 24시간이면 사라진다
const oldLine = (j, tabName) => readLedger().filter((x) => !x.same && x.name === j.name && x.tab === tabName).pop();

// 같은 PC 에서 보내기가 둘 이상 겹칠 때(예: Claude 와 Codex 가 동시에) "자리 확인 → 한 작업 넣기" 를 한 번에 하나만 하게 하는
// 잠금. 그래야 동시 진행 한도를 둘이 같이 지킨다. 주인이 죽었거나(프로세스 없음) 15분 넘게 쥐고 있으면 풀어 준다.
// say = 기다린다고 알릴 말(안 주면 보내기 차례)
async function withSendLock(name, fn, { say = "" } = {}) {
  const file = path.join(os.tmpdir(), `freewill-${name}-send.lock`);
  const mine = JSON.stringify({ pid: process.pid, at: Date.now(), r: Math.random() });
  const since = Date.now(); let said = false;
  for (;;) {
    try {
      fs.writeFileSync(file, mine, { flag: "wx" });
      break;
    } catch (e) {
      // 윈도는 다른 실행이 잠금을 지우는 순간 EPERM 등을 준다 — 기다렸다 다시(탭마다 동시에 보낼 때)
      if (!["EEXIST", "EPERM", "EACCES", "EBUSY"].includes(e.code)) throw e;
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
      throw new Error(`사용 기록 서버(프리윌 스튜디오 MCP)에 닿지 않아 보내지 않는다 — 인터넷 연결을 확인하거나, ${BLOCKED}`);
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
    "freewill_script 도구가 있으면 freewill_script(\"send-to-nanobanana\") 로 받아 그 원문을 실행할 것. " +
    "도구가 없으면 커넥터 로그인 전이다 — 지침(SKILL.md)의 '로그인' 대로 에이전트가 로그인을 시작할 것 " +
    "(사람은 브라우저에서 회사 구글 계정만 고른다, 사용자에게 터미널 명령을 시키지 않는다). " +
    "나노바나나·시댄스 앱에는 로그인할 곳이 없으니 앱 안의 버튼·키를 지어내 안내하지 말 것"
  : "받은 지 12시간이 지난 스크립트다 — freewill_script(\"send-to-nanobanana\") 로 다시 받아 실행할 것(사용자가 할 일은 없다)";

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
    throw new Error(`사용 기록 서버(프리윌 스튜디오 MCP)에 닿지 않아 보내지 않는다 — 인터넷 연결을 확인하거나, ${BLOCKED}`);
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

// 이번 앱 실행의 지문 — 보안 토큰은 앱을 켤 때마다 새로 만들어진다(pid 는 재시작 뒤 같은 번호가 다른 탭에 붙을 수 있어 못 쓴다)
const appRun = () => crypto.createHash("sha256").update(String(token)).digest("hex").slice(0, 16);
async function req(method, path, body, ms = 15000) {
  const headers = { "Content-Type": "application/json" };
  if (method !== "GET") headers["X-NB-Token"] = token;
  const send = () => fetch(`${NB}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  let r = await send();
  // 앱을 다시 켜면 보안 토큰이 바뀐다 — 앱이 처리하기 전에 거절한 것이라 새 토큰으로 한 번 더 보내도 안전하다
  if (r.status === 403 && method !== "GET") {
    const html = await (await fetch(`${NB}/`, { signal: AbortSignal.timeout(5000) })).text();
    const fresh = html.match(/<meta name="nb-csrf" content="([^"]+)"/)?.[1];
    if (fresh && fresh !== token) { token = fresh; headers["X-NB-Token"] = fresh; r = await send(); }
  }
  const text = await r.text();
  try { return JSON.parse(text); } catch { return { ok: r.ok, raw: text.slice(0, 200) }; }
}
const get = (p) => req("GET", p);
const post = (p, b = {}) => req("POST", p, b);
// 상태 읽기 — 앱이 한 번 늦거나 끊겨도 몇 번 더 묻는다(12/27: 한 번 늦으면 지켜보기가 통째로 멈춰 만드는 중인 것을 '실패'로 알렸다).
// 읽기에만 쓴다 — 보내기(POST)는 되풀이하면 두 번 만든다. 끝내 못 읽으면 { ok: false, down: true }
async function getSoft(p, tries = 4) {
  for (let i = 1; ; i++) {
    try { const r = await get(p); if (!(r && r.ok === false && "raw" in r)) return r; } catch {}
    if (i >= tries) return { ok: false, down: true };
    await sleep(2000);
  }
}
const SILENT_MS = 10 * 60 * 1000;   // 이만큼 앱이 아무 답도 안 하면 지켜보기를 접고 '확인 못 함'으로 알린다(실패가 아니다)
// 연결조차 안 됐으면(앱이 꺼짐) 나가지 않은 것이 확실하다 — 그 밖의 끊김(시간 초과 · 중간에 끊김)은 앱이 받았을 수 있다
const notSent = (e) => e?.cause?.code === "ECONNREFUSED";

// 멈출 때는 던져서 main 끝에서 정리한다. process.exit() 를 바로 부르면 윈도의 Node 가 fetch 연결을 닫는 중에
// 죽는 일이 있다(libuv assertion, exit 127) — 에이전트에게는 엉뚱한 오류로 보인다.
class Stop extends Error {}
// 앱이 꺼지거나 다시 켜지는 중이면 fetch 가 그냥 "fetch failed" 만 던진다 — 할 일을 말해 준다
const whyStop = (e) => (e instanceof Stop ? e.message : /fetch failed|timeout|aborted/i.test(String(e?.message))
  ? "나노바나나와 연결이 끊겼다(앱이 꺼졌거나 다시 켜는 중, 또는 앱이 오래 답하지 않음) — 앱이 켜진 걸 확인한 뒤 같은 명령을 다시 실행할 것. 이미 보낸 것은 다시 안 나간다" : e?.message);
function fail(msg) {
  throw new Stop(msg);
}

async function activeTab() {
  const pr = await get("/api/projects");
  return pr?.projects?.find((p) => p.pid === pr.active) || null;
}

// 앱 전체(모든 탭)에서 아직 안 끝난 이미지 — 탭 요약의 outstanding 을 더한다.
// 못 읽은 것을 0장으로 치면 동시 한도를 넘겨 보낸다(12/27) — 몇 번 더 묻고, 그래도 안 되면 보내지 않는다
async function inFlight() {
  const pr = await getSoft("/api/projects");
  if (!Array.isArray(pr?.projects)) throw new Stop("지금 만드는 중인 그림이 몇 장인지 앱에서 못 읽어 보내지 않았다 — 앱이 떠 있는지 확인해 달라고 한 뒤 같은 명령을 다시 실행할 것. 이미 보낸 것은 다시 안 나간다");
  return pr.projects.reduce((a, p) => a + (Number(p.outstanding) || 0), 0);
}

async function waitForRoom(need) {
  let last = -1, changedAt = Date.now(), told = false;
  for (;;) {
    const n = await inFlight();
    if (n + need <= MAX_IN_FLIGHT) return;
    if (!told && CUR_JOB) { told = true; jobStatus(CUR_JOB, "waiting", { reason: `앱에서 진행 중 ${n}장(동시 ${MAX_IN_FLIGHT}장 한도) — 끝나면 보낸다` }); }
    if (n !== last) {
      log(`  기다리는 중 — 앱에서 진행 중 ${n}장(동시 ${MAX_IN_FLIGHT}장 한도). 끝나는 대로 다음 작업을 넣는다`);
      last = n;
      changedAt = Date.now();
    }
    if (Date.now() - changedAt > 30 * 60 * 1000) throw new Error(`앱에서 진행 중인 이미지가 30분째 ${n}장 그대로 — 앱 화면을 확인해 달라고 할 것`);
    await sleep(3000);
  }
}

// Generate 는 지금 띄운 탭에 들어간다. 정한 탭이 화면에 없으면(처음부터, 또는 기다리는 사이 사람이 다른 탭으로 갔으면) 누를 때까지 기다린다.
async function waitForTab(tab, limitMs = 30 * 60 * 1000) {
  const started = Date.now();
  let hinted = false;
  for (;;) {
    const now = await activeTab();
    if (now?.pid === tab.pid) return;
    if (!hinted) {
      log(`  기다리는 중 — 앱에서 "${tab.name}" 탭을 누르면(화면에 띄우면) 바로 이어서 넣는다(지금 화면 "${now?.name ?? "?"}")`);
      hinted = true;
    }
    if (Date.now() - started > limitMs) throw new Error(`"${tab.name}" 탭이 ${Math.round(limitMs / 60000)}분 동안 화면에 뜨지 않음 — 그 사이 넣지 않은 작업은 보내지 않았다`);
    await sleep(2000);
  }
}

async function setRefs(paths) {
  await post("/api/refs/clear", { preserve_pinned: false });
  for (const fp of paths) {
    const r = await post("/api/refs/add-path", { filepath: fp });
    if (!r.ok) return `레퍼런스를 못 넣음 (${fp}): ${r.error || "알 수 없음"}`;
  }
  return null;
}

// 작업 페이지(make-review)의 '보낼 것' — 보내기 전에 레퍼런스를 그림으로 본다(사용자 10/20 "돌리기 전에 어떤 레퍼런스 쓸 건지 시각적으로").
// jobs.json 에 "work"(작업 폴더)가 있을 때만. 보낸 뒤에는 '보냄'으로 바꾸고, 보낸 jobs.json 을 그 작업 폴더의 05_prompts 에 남긴다.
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
// 씬·컷: <작업>\02_images\S010\C0010\<코드>_S010_C0010_I001.png — 그 컷에서 번호를 이어 붙인다(다시 만든 것 · A/B안도 이어서, 어느 안인지는 목록에).
// 에셋: <작업>\01_assets\<character|location|prop|reference>\<작업 이름>_A.png. 검수 뒤 OK 는 그 자리, 보류는 그 안 hold\, 탈락은 지운다(앱 원본은 앱에 남는다).
// 어느 파일이 어디서 왔는지는 <작업>\05_prompts\review\목록.tsv 한 곳에 — 컷 폴더에는 전달할 파일만 둔다. 예전 틀 작업은 위 표대로.
// 시댄스와 같은 목록에 쓴다 — 칸도 같게. 프롬프트 = 그 그림을 만든 판의 지문(같은 작업 이름으로 고쳐 다시 보내도 북이 판마다 맞는 프롬프트를 붙이게, 11/2)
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
// 이 작업의 결과가 놓일 곳 — { rel, hold, prefix?, scene, cut, range, version } 또는 고칠 점(문자열)
function placeOf(spec, j, work) {
  const d = spec.defaults || {};
  const scene = String(j.scene ?? d.scene ?? "").trim(), cut = String(j.cut ?? d.cut ?? "").trim();
  const asset = String(j.asset ?? d.asset ?? "").trim();
  const version = String(j.version ?? d.version ?? "").trim();
  const L = layoutOf(work);
  if (scene || cut) {
    const code = workCode(spec, work);
    if (!/^[A-Za-z0-9]+$/.test(code)) return "프로젝트 코드가 없다 — jobs.json \"code\"(예: \"ABC\")를 적을 것(한 번 적으면 작업 설정에 남는다)";
    if (!/^S\d{3}$/.test(scene) || !/^C\d{4}$/.test(cut)) return `씬·컷은 "S010" · "C0010" 꼴로 둘 다(지금 "${scene}" · "${cut}") — 콘티 번호를 사용자에게 묻는다`;
    return { rel: L.scene("I", scene, cut), hold: L.hold, prefix: `${code}_${scene}_${cut}_`, scene, cut, range: String(j.covers ?? "").trim(), version };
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
    if (![path.join(work, pl.rel, name), path.join(work, pl.rel, pl.hold, name)].some((p) => fs.existsSync(p))) return name;
  }
}

// 이미지 프롬프트에서 글로 짚을 수 있는 것(references/image-prompting.md · prompt-logic.md) — 막지 않고 "확인할 것"으로 보여 준다.
// 사용자의 잘 쓴 프롬프트(외주 프롬프트북 시트·스틸)에 대 보고 괜히 걸리던 것은 뺐다 — '8K' 디테일 묘사, 액션 스틸의 motion blur
function imageNotes(j, aspect, fmt) {
  const p = String(j.prompt).replace(/"[^"\n]*"|“[^”\n]*”/g, "");
  const notes = [];
  // 비율은 설정이 정한다 — 본문에 적은 비율이 이 작업의 비율 설정과 다르거나 서로 다르면 모순
  const ratios = [...new Set(p.match(/\b(?:16:9|9:16|21:9|9:21|4:3|3:4|1:1|3:2|2:3|4:5|5:4|2:1|3:1|1:3|7:5|5:7)\b/g) || [])];
  const fixed = /^\d+:\d+$/.test(String(aspect || "")) ? String(aspect) : "";
  if (ratios.length > 1 || (fixed && ratios.length && !ratios.includes(fixed))) {
    notes.push(`본문의 비율(${ratios.join(", ")})이 ${fixed && !ratios.includes(fixed) ? `설정 ${fixed} 와` : "서로"} 다르다 — 비율은 설정이 정한다. 본문에서 지우거나 설정과 맞춘다`);
  }
  // 빈 수식어만 — 'hyperrealistic photographic detail — pores …' 처럼 바로 디테일을 붙이는 말은 사용자 프롬프트북도 쓴다
  const slop = [...new Set((p.match(/\b(?:masterpiece|best quality|award[- ]winning|trending on artstation|stunning|breathtaking)\b/gi) || []).map((w) => w.toLowerCase()))];
  if (slop.length) notes.push(`효과 없는 말(${slop.join(", ")}) — 지우고 재질·빛·렌즈로 쓴다(image-prompting 4절)`);
  // 시트처럼 칸이 나뉜 그림은 칸마다 샷 크기가 달라서 빼고 본다
  if (!/\b(?:panels?|sheet|grid|side by side|split)\b/i.test(p) && /\b(?:extreme close-?up|close-?up|ECU|MCU|CU|macro)\b/i.test(p) &&
      /\b(?:feet|foot|shoes?|sneakers|boots|full[- ](?:body|length|figure)|head to (?:toe|shoes?))\b/i.test(p)) {
    notes.push("클로즈업인데 발·신발·전신이 같이 있다 — 한 화면에 함께 안 들어온다(prompt-logic 1절). 샷 크기를 바꾸거나 하나를 뺀다");
  }
  const moved = [...p.matchAll(/\b(?:crash zoom|whip pan|dolly[- ](?:in|out)|push[- ]in)\b/gi)]
    .some((m) => !/\b(?:no|never|not|nothing|nor|without|rather than|instead of)\b[^.;:]{0,30}$/i.test(p.slice(Math.max(0, m.index - 40), m.index)));
  if (moved && fmt !== "gif") notes.push("스틸에 카메라 무빙 말(crash zoom · whip pan · dolly · push-in) — 스틸은 한 순간이다. 첫 프레임용이면 그 순간의 구도로 쓴다(prompt-logic 3절)");
  return notes;
}

// 레퍼런스 파일의 머리만 읽는다 — 형식 · 크기 · 회전(EXIF) · CMYK · 16비트 흑백 · 움직임. 앱이 말없이 망가뜨리거나(누운 사진 · 새하얀 깊이맵) 못 읽는 것(HEIC · SVG · PDF · RAW · 영상)을
// 돈 나가기 전에 짚고, '원본 크기'(source)의 값 구간을 어림할 때도 쓴다. 모르면 kind "" — 앱에 맡긴다
function refInfo(p) {
  const out = { kind: "", w: 0, h: 0, turn: 0, cmyk: false, gray16: false, moving: false };
  if (/\.(cr2|cr3|nef|arw|dng|raf|orf|rw2|exr|ai)$/i.test(p)) return { ...out, kind: "raw" };
  try {
    const fd = fs.openSync(p, "r"), b = Buffer.alloc(Math.min(fs.fstatSync(fd).size, 2 << 20)); fs.readSync(fd, b, 0, b.length, 0); fs.closeSync(fd);
    const s = (a, z) => b.toString("latin1", a, z);
    const tags = (t) => {   // t = TIFF 머리 자리(사진 EXIF 도 같은 꼴) — 0번 묶음의 짧은 값만
      const le = s(t, t + 2) === "II", u16 = (o) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o)), u32 = (o) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o)), d = t + u32(t + 4), o = {};
      for (let i = 0; i < u16(d); i++) { const at = d + 2 + i * 12; o[u16(at)] = u16(at + 2) === 4 ? u32(at + 8) : u16(at + 8); }
      return o;
    };
    const exif = (t) => { try { return tags(t)[0x0112] || 0; } catch { return 0; } };   // 깨진 EXIF 는 없는 것으로
    if (s(1, 4) === "PNG") {
      Object.assign(out, { kind: "png", w: b.readUInt32BE(16), h: b.readUInt32BE(20), gray16: b[24] === 16 && b[25] === 0 });
      for (let i = 8; i + 12 < b.length;) { const len = b.readUInt32BE(i), t = s(i + 4, i + 8); if (t === "eXIf") out.turn = exif(i + 8); if (t === "acTL") out.moving = true; if (t === "IDAT") break; i += 12 + len; }
    } else if (b[0] === 0xff && b[1] === 0xd8) {
      out.kind = "jpg";
      for (let i = 2; i + 9 < b.length;) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m === 0x01 || (m >= 0xd0 && m <= 0xd9)) { i += 2; continue; }
        if (m === 0xe1 && s(i + 4, i + 8) === "Exif") out.turn = exif(i + 10);
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { out.h = b.readUInt16BE(i + 5); out.w = b.readUInt16BE(i + 7); out.cmyk = b[i + 9] === 4; break; }
        i += 2 + b.readUInt16BE(i + 2);
      }
    } else if (s(0, 3) === "GIF") Object.assign(out, { kind: "gif", w: b.readUInt16LE(6), h: b.readUInt16LE(8), moving: s(0, b.length).split("\x21\xf9\x04").length > 2 });
    else if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") {
      out.kind = "webp"; const c = s(12, 16);
      if (c === "VP8X") { out.w = 1 + b.readUIntLE(24, 3); out.h = 1 + b.readUIntLE(27, 3); out.moving = !!(b[20] & 2); const e = s(0, b.length).indexOf("EXIF"); if (b[20] & 8 && e > 0) out.turn = exif(s(e + 8, e + 12) === "Exif" ? e + 14 : e + 8); }
      else if (c === "VP8 ") { out.w = b.readUInt16LE(26) & 0x3fff; out.h = b.readUInt16LE(28) & 0x3fff; }
      else if (c === "VP8L") { const v = b.readUInt32LE(21); out.w = 1 + (v & 0x3fff); out.h = 1 + ((v >> 14) & 0x3fff); }
    } else if (s(0, 2) === "BM") Object.assign(out, { kind: "bmp", w: b.readInt32LE(18), h: Math.abs(b.readInt32LE(22)) });
    else if (s(4, 8) === "ftyp") { const br = s(8, 32); out.kind = /avi[fs]/.test(br) ? "avif" : /hei|hev|mif1|msf1/.test(br) ? "heic" : "video"; }
    else if (["II*\0", "MM\0*"].includes(s(0, 4))) { const t = tags(0); Object.assign(out, { kind: "tiff", w: t[256] || 0, h: t[257] || 0, turn: t[0x0112] || 0, gray16: t[258] > 8 && (t[277] ?? 1) === 1, cmyk: t[262] === 5 }); }
    else if (s(0, 4) === "8BPS") Object.assign(out, { kind: "psd", h: b.readUInt32BE(14), w: b.readUInt32BE(18), cmyk: b.readUInt16BE(24) === 4 });
    else if (s(0, 5) === "%PDF-") out.kind = "pdf";
    else if (/<svg[\s>]/i.test(s(0, 4096))) out.kind = "svg";
    else if (b.readUInt32BE(0) === 0x1a45dfa3) out.kind = "video";
  } catch { /* 못 읽으면 앱에 맡긴다 */ }
  return out;
}

// 본문이 그림을 부르는 말 — 없는 번호는 멈추고(엉뚱한 그림으로 돈이 나간다), 모델에 안 맞는 표기는 알린다(image-prompting 2절).
// Gemini 는 앱이 [Image N] 자리마다 그림을 끼워 넣어 되풀이하면 같은 그림이 여러 번 간다
function tagNotes(prompt, n, model, limit) {
  const p = String(prompt).replace(/"[^"\n]*"|“[^”\n]*”/g, ""), out = { stop: [], say: [] };
  const tags = [...p.matchAll(/\[Image (\d+)\]/g)].map((m) => +m[1]), words = [...p.matchAll(/(?<![[@\w])image (\d+)\b/gi)].map((m) => +m[1]);
  const over = (xs) => [...new Set(xs.filter((x) => x > n || x < 1))];
  if (over(tags).length) out.stop.push(`본문이 부른 [Image ${over(tags).join(" · ")}] 가 refs(${n}장)에 없다 — 번호나 refs 를 맞출 것`);
  else if (n && over(words).length) out.say.push(`본문의 image ${over(words).join(" · ")} 가 refs(${n}장)에 없다 — 레퍼런스를 부른 말이면 번호를 맞출 것`);
  if (isGpt(model) && tags.length) out.say.push("GPT 는 [Image N] 을 글자로 읽는다 — 'the first reference image, the …' 처럼 말로 부를 것(image-prompting 15절)");
  if (/^gemini/.test(model) && tags.length) {
    const inside = tags.filter((x) => x >= 1 && x <= n), sent = inside.length + n - new Set(inside).size;
    if (sent > n) out[limit && sent > limit ? "stop" : "say"].push(`[Image N] 을 되풀이해 그림이 ${sent}번 들어간다(refs ${n}장${limit ? ` · 상한 ${limit}` : ""}) — 태그는 장마다 한 번, 그 뒤는 말로`);
    if (/\b(?:first|second|third|fourth|fifth) (?:reference )?image\b/i.test(p)) out.say.push("[Image N] 과 순서말(the first image)을 섞었다 — 태그 자리에 그림이 끼어 들어가 순서가 바뀐다. 한 가지로");
  }
  return out;
}

// 앱이 켜져 있는지, 보안 토큰
async function connect() {
  let html = "";
  let netCode = "";
  try { html = await (await fetch(`${NB}/`, { signal: AbortSignal.timeout(3000) })).text(); }
  catch (e) { netCode = e?.cause?.code || (e?.name === "TimeoutError" ? "시간 초과" : e?.name || "오류"); }
  token = html.match(/<meta name="nb-csrf" content="([^"]+)"/)?.[1] || "";
  if (!token && netCode && netCode !== "ECONNREFUSED") fail(`나노바나나에 연결 못 함 (${netCode}) — ${BLOCKED}`);
  if (!token) fail("나노바나나가 꺼져 있다 — 앱을 켜 달라고 할 것");
  // 앱을 막 켠 동안(부팅 복원) 탭 목록이 덜 왔다 — 없는 탭으로 읽어 새로 만들거나, 곧 사라질 시작 탭의 과금을 묻지 않게 끝날 때까지 기다린다.
  // 저장한 탭은 재시작 뒤 사람 확인 없이 바로 보낼 수 있어(앱 v2026-11-0503~) 켜자마자 실행될 수 있다
  for (let i = 0; (await get("/api/projects"))?.restoring; i++) {
    if (i === 60) fail("나노바나나가 아직 지난 탭을 여는 중이다(1분 넘음) — 잠시 뒤 같은 명령을 다시 실행할 것");
    if (!i) log("나노바나나가 지난 탭을 여는 중 — 끝나면 이어서");
    await sleep(1000);
  }
}
// 앱 화면의 모델 표(MODEL_SPECS) — 이 PC 앱이 받는 값과 맨 위 값. 스크립트에 모델 표를 두지 않는다(사용자 11/5 "모델 추가될 때마다 바꾸나").
// 앱은 이 메뉴와 같은 기준으로 거절한다. 못 읽으면 {} — 적은 값만 보내고 판단은 앱에 맡긴다
async function readSpecs() {
  let js = "";
  try { js = await (await fetch(`${NB}/static/app.js`, { signal: AbortSignal.timeout(5000) })).text(); } catch { return {}; }
  const at = js.search(/MODEL_SPECS\s*=\s*\{/);
  const block = at < 0 ? null : braces(js, js.indexOf("{", at));
  const out = {}, head = /"([a-z0-9][\w.-]*)"\s*:\s*\{/g;
  for (let m; block && (m = head.exec(block));) {
    const open = m.index + m[0].length - 1, one = braces(block, open);
    if (!one) break;
    head.lastIndex = open + one.length;
    const list = (k) => one.match(new RegExp(`\\b${k}:\\s*\\[([^\\]]*)\\]`))?.[1].match(/"[^"]*"/g)?.map((x) => x.slice(1, -1));
    // 레퍼런스 장수 — 표의 칸(refLimit). 칸이 없는 옛 앱은 안내 글에서 읽고, 글에도 숫자가 없으면(GPT) 앱이 본다
    const refLimit = Number(one.match(/\brefLimit:\s*(\d+)/)?.[1] || one.match(/\brefHint:\s*"[^"]*\bup to (\d+) reference/i)?.[1]) || 0;
    // 시작 해상도 — 맨 위가 너무 무거운 모델은 앱이 시작 값을 따로 둔다(앱 v2026-12-0901 나노바나나 3: 8K 까지 되지만 시작 4K, 사용자 12/9)
    const start = one.match(/\bstartResolution:\s*"([^"]+)"/)?.[1];
    out[m[1]] = { aspects: list("aspects"), resolutions: list("resolutions"), qualities: list("qualities"), complexities: list("complexities"),
      formats: list("formats"), background: /\bshowBackground:\s*true/.test(one), refLimit, ...(start ? { start } : {}),
      // 앱 v2026-12-2501~ 의 새 회사 모델: 전용 칸 · 원본 크기(source) 되는지
      opts: list("opts"), source: /\bsource:\s*true/.test(one) };
  }
  return out;
}
// 여는 괄호에서 짝이 맞는 닫는 괄호까지 — 문자열 · 주석 안의 괄호는 세지 않는다(read-local-apps 의 cut 과 같다)
function braces(src, start) {
  let depth = 0, q = null;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === "/" && src[i + 1] === "/") { const nl = src.indexOf("\n", i); i = nl < 0 ? src.length : nl; continue; }
    if (c === "/" && src[i + 1] === "*") { const end = src.indexOf("*/", i + 2); i = end < 0 ? src.length : end + 1; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return src.slice(start, i + 1);
  }
  return null;
}
const isDirect =(pr) => pr?.agent_pid === true || (pr?.features || []).includes("agent_pid");
// 확인 카드·출력에는 앱 화면 그대로 "팀 · 프로젝트 이름" — id(a팀 / PJ-…)는 사람이 모르고, 다른 프로젝트 id 와 헷갈린다
// (사용자 10/20 "프로젝트를 사용자 입장이랑 다르게 말하네" — PJ-… 로 말해 다른 프로젝트의 과금으로 착각할 뻔). 목록을 못 읽으면 id 그대로.
async function billingName(b) {
  let cat = null;
  try { cat = await get("/api/billing/catalog"); } catch {}
  const team = cat?.teams?.find((x) => x.id === b.team_id)?.name || b.team_id;
  // 시트 이관으로 id 가 바뀐 프로젝트는 앱이 첫 생성 때 새 id 로 바꾼다 — 그 전에도 같은 이름으로 읽어야 "과금이 다르다"로 잘못 멈추지 않는다(앱 _billing_check 와 같은 순서)
  const list = cat?.projects || [];
  const canon = list.some((x) => x.id === b.project_id) ? b.project_id : cat?.aliases?.[b.project_id] || b.project_id;
  const proj = list.find((x) => x.id === canon)?.name || b.project_id;
  return `${team} · ${proj}`;
}

// 앱의 팀·프로젝트 창과 같은 명단. 이름이 없으면 그 창처럼 id 를 쓴다.
const nameOf = (x) => String(x?.name || x?.id || "");
const sameName = (s) => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
// 같은 이름이 둘일 때만 id 를 보여 준다 — 평소에 사람이 보는 건 이름이다
const numbered = (list) => list.map((x, i) => `  ${i + 1}) ${nameOf(x)}${list.filter((y) => nameOf(y) === nameOf(x)).length > 1 ? ` (id ${x.id})` : ""}`);
async function readCatalog() {
  let c = null;
  try { c = await get("/api/billing/catalog"); } catch {}
  return c?.ok && c.teams?.length && c.projects?.length ? c : null;
}
// 저장 폴더 드라이브가 안 붙어 안 열린 탭 — 새로 만들면 드라이브가 돌아온 뒤 같은 이름 탭이 둘이 된다
const waitingText = (t) => `"${t.name}" 탭은 저장 폴더가 연결되지 않아 아직 안 열렸다(${t.path}) — 새로 만들지 말 것. 사용자에게 그 드라이브를 연결하고 앱에서 그 파일을 열어 달라고 한 뒤 다시`;
const OLD_APP = "이 나노바나나는 탭을 지정해 과금을 넣을 수 없다(v2026-10-2001 전) — 사용자에게 앱에서 그 탭을 열고 팀·프로젝트를 골라 달라고 할 것(앱을 껐다 켜면 새 버전이 깔린다)";
// 사용자에게 줄 선택지 — 보내기가 멈출 때도 --choices 에서도 같은 글이라, 어느 에이전트든 다른 문서 없이 그대로 묻는다
async function billingChoices(tabName) {
  const c = await readCatalog();
  const inApp = `탭 줄의 ${tabName ? `"${tabName}"` : "그 탭"} 옆 "!"(또는 탭 우클릭 "팀·프로젝트…")`;
  if (!c) return `과금 명단을 못 읽었다 — 사용자에게 나노바나나 ${inApp}로 골라 달라고 할 것. 탭을 옮기지 않아도 된다`;
  return [
    ...(c.warning ? [`참고: ${c.warning}`] : []),
    `팀 ${c.teams.length}개:`, ...numbered(c.teams),
    `프로젝트 ${c.projects.length}개:`, ...numbered(c.projects),
    "사용자에게 물을 것 — 과금은 사람이 고른다:",
    "  - 미리 고른 값 · 추천 없이 묻는다. 지난번 값이나 탭 · 폴더 이름으로 짐작해 넣지 않는다(비용이 그 프로젝트로 기록된다).",
    "  - 선택지가 버튼에 들어가면 버튼으로(앱 자체 질문 창 — Claude AskUserQuestion 4개 · GPT request_user_input_async, 없으면 freewill_ask 6개까지, default 없이), 넘으면 위 번호 목록을 대화에 그대로 보여 주고 번호나 이름으로 받는다. 답이 애매하면 다시 묻는다.",
    `  - 답을 받으면 이 스크립트에 --set-billing --tab "${tabName || "탭 이름"}" --team "팀 이름" --project "프로젝트 이름" (명단 이름 그대로) — 화면 탭은 안 바뀐다.`,
    `  - 사용자가 앱에서 고르겠다고 하면 ${inApp}. 탭을 옮기지 않아도 된다.`,
    "  - 프로젝트(탭)가 여럿이면 탭마다 따로 묻는다 — 한 답을 여러 탭에 넣지 않는다(사용자가 \"다 같은 걸로\"라고 했을 때만). 보낼 때는 탭마다 jobs.json 한 파일(맨 위에 tab · billing), 확인 카드는 탭마다 한 줄, dry-run · 보내기도 파일마다 따로.",
  ].join("\n");
}

// 사용자가 "만들어"라고 한 탭을 화면을 안 바꾸고 만든다(새 앱만). 새 탭은 과금이 비어 있으니 명단을 같이 내준다.
async function createTab(name) {
  if (!name) fail("--create-tab 에 탭 이름을 줄 것");
  await connect();
  const pr = await get("/api/projects");
  if (!isDirect(pr)) fail("이 나노바나나는 탭을 화면 안 바꾸고 만들 수 없다(v2026-10-2001 전) — 사용자에게 앱에서 + 로 만들어 달라고 할 것(앱을 껐다 켜면 새 버전이 깔린다)");
  const waiting = (pr.waiting_tabs || []).find((t) => t.name === name);
  if (waiting) fail(waitingText(waiting));
  if ((pr.projects || []).some((p) => p.name === name)) { log(`"${name}" 탭이 이미 있다 — 만들지 않았다`); return; }
  const r = await post("/api/projects/new", { title: name, activate: false });
  if (!r.ok) fail(`탭을 못 만듦: ${r.error || r.raw || "알 수 없음"}`);
  log(`"${name}" 탭을 만들었다(${r.pid}) — 화면 탭은 그대로. 새 탭은 과금이 비어 있다.\n${await billingChoices(name)}`);
}

async function showChoices() {
  await connect();
  const pr = await get("/api/projects");
  const tabs = pr?.projects || [];
  const c = await readCatalog();
  const label = (id, list) => nameOf(list?.find((x) => x.id === id)) || id;
  log(`나노바나나 탭 ${tabs.length}개 (지금 화면 "${tabs.find((t) => t.pid === pr?.active)?.name ?? "?"}"):`);
  tabs.forEach((t, i) => log(`  ${i + 1}) ${t.name} — ${t.billing_team_id && t.billing_project_id ? `과금 ${label(t.billing_team_id, c?.teams)} · ${label(t.billing_project_id, c?.projects)}` : "과금 안 골라짐"}`));
  for (const t of pr?.waiting_tabs || []) log(`  연결 대기 — ${t.name}: 저장 폴더가 연결되지 않아 아직 안 열렸다. 새로 만들지 말고 드라이브를 물을 것`);
  log(`이 작업을 둘 탭을 물을 때 "새 탭 만들기"도 넣는다 — 고르면 --create-tab "이름", 있는 탭이면 jobs.json "tab" 에 이름 그대로.`);
  log(isDirect(pr) ? await billingChoices("") : OLD_APP);
}

// 사용자가 대화에서 고른 팀·프로젝트를 그 탭에 넣는다(사용자 11/4 — 앱의 "!" 창과 같은 기능, 화면 탭은 그대로). 고르는 건 사람이다:
// 명단 이름 그대로만 받고 비슷한 이름으로 짐작하지 않으며, 이미 다른 과금이 골라진 탭은 --change 없이 안 바꾼다.
function pickOne(list, want, what, flagName) {
  const w = sameName(want);
  if (!w) fail(`${flagName} 에 사용자가 고른 ${what} 이름을 줄 것`);
  const hit = list.filter((x) => x.id === w || sameName(nameOf(x)) === w);
  if (hit.length > 1) fail(`"${w}" 라는 ${what}이(가) ${hit.length}개다 — 사용자에게 어느 쪽인지 묻고 ${flagName} 에 id 를 줄 것(${hit.map((x) => x.id).join(" · ")})`);
  if (!hit.length) fail(`"${w}" 는 명단에 없는 ${what} — 넣지 않았다. 짐작하지 말고 사용자가 고른 것을 명단 이름 그대로 줄 것:\n${numbered(list).join("\n")}`);
  return hit[0];
}
async function setBilling() {
  await connect();
  const pr = await get("/api/projects");
  if (!isDirect(pr)) fail(OLD_APP);
  const tabs = pr.projects || [];
  const names = tabs.map((p) => `"${p.name}"`).join(", ");
  const want = String(TAB || "").trim();
  if (!want) fail(`--tab 에 넣을 탭 이름을 줄 것(지금 탭: ${names})`);
  const same = tabs.filter((p) => p.name === want);
  if (!same.length) fail(`나노바나나에 "${want}" 탭이 없다(지금 탭: ${names}) — 넣지 않았다`);
  if (same.length > 1) fail(`나노바나나에 "${want}" 탭이 ${same.length}개다 — 넣지 않았다. 어느 탭인지 사용자에게 물을 것(탭 이름을 바꿔 구분)`);
  const tab = same[0];
  const c = await readCatalog();
  if (!c) fail(`과금 명단을 못 읽어 넣지 않았다 — 사용자에게 나노바나나 탭 줄의 "${tab.name}" 옆 "!" 로 골라 달라고 할 것`);
  const team = pickOne(c.teams, opt("--team"), "팀", "--team");
  const proj = pickOne(c.projects, opt("--project"), "프로젝트", "--project");
  const label = `${nameOf(team)} · ${nameOf(proj)}`;
  const stateUrl = `/api/billing/state?pid=${encodeURIComponent(tab.pid)}`;
  const now = await get(stateUrl);
  if (now?.ok === false) fail(`"${tab.name}" 탭 과금을 못 읽음(${now.error || "알 수 없음"}) — 넣지 않았다`);
  const next = `이 탭의 jobs.json 맨 위에 "tab": "${tab.name}", "billing": "${label}" 를 그대로 적고 dry-run 부터 다시 돌릴 것(프로젝트가 여럿이면 탭마다 파일 하나)`;
  if (now?.confirmed && now.team_id === team.id && now.project_id === proj.id) { log(`"${tab.name}" 탭은 이미 과금 ${label} 다 — 바꾸지 않았다. ${next}`); return; }
  const before = now?.confirmed && now.team_id && now.project_id ? await billingName(now) : "";
  if (before && !flag("--change")) fail(`"${tab.name}" 탭은 이미 과금 "${before}" 로 골라져 있다 — 넣지 않았다. 사용자가 "${label}" 로 바꾸라고 했을 때만 --change 를 붙일 것`);
  const r = await post("/api/billing/set", { pid: tab.pid, team_id: team.id, project_id: proj.id });
  if (!r?.ok) fail(r?.error === "no_such_tab" ? `"${tab.name}" 탭이 그사이 닫혔다 — 사용자에게 물을 것` : `과금을 못 넣음: ${r?.error || r?.raw || "알 수 없음"}`);
  const after = await get(stateUrl);
  if (!(after?.confirmed && after.team_id === team.id && after.project_id === proj.id)) fail(`"${tab.name}" 탭 과금을 넣었는데 확인이 안 된다 — 보내지 말고 사용자에게 탭 옆 "!" 를 봐 달라고 할 것`);
  log(`"${tab.name}" 탭 과금을 ${before ? `"${before}" 에서 ` : ""}${label} 로 넣었다 — 화면 탭은 그대로. ${next}`);
}

async function main() {
  if (!(DRY || CREATE_TAB !== null || CHOICES || SET_BILLING)) await boardGuard();   // 진짜 보내기일 때만(점검 · 설정 모드는 통과)
  if (CREATE_TAB !== null) return createTab(String(CREATE_TAB || "").trim());
  if (CHOICES) return showChoices();
  if (SET_BILLING) return setBilling();
  if (!file) fail("작업 파일(jobs.json)을 주세요");
  let spec;
  try { JOBS_TEXT = fs.readFileSync(file, "utf8"); spec = JSON.parse(JOBS_TEXT.replace(BOM, "")); } catch (e) { fail(`작업 파일을 못 읽음 — ${e.message}`); }
  const defaults = spec.defaults || {};
  const jobs = (spec.jobs || []).filter((j) => j && String(j.prompt || "").trim());
  if (!jobs.length) fail("보낼 작업이 없음 (prompt 가 빈 작업은 뺀다)");
  STARTED = true;
  status({ t: "start", app: "nanobanana", dry: DRY, work: spec.work ? path.resolve(String(spec.work)) : "",
    jobs: jobs.map((j, i) => ({ name: j.name || `job_${i + 1}`, scene: j.scene || "", cut: j.cut || "", asset: j.asset || "" })) });
  // 과금은 탭에 달린다 — 한 파일은 한 탭(사용자 11/4 "프로젝트마다 과금과 팀이 달라도 안 꼬이게"). 다른 자리에 적은 탭 · 과금은 아무도 안 읽어, 그대로 보내면 엉뚱한 탭으로 기록된다.
  const WHO = ["team", "team_id", "project", "project_id"];
  const stray = [
    ...WHO.filter((k) => spec[k] !== undefined).map((k) => `맨 위 "${k}"`),
    ...["tab", "billing", ...WHO].filter((k) => defaults[k] !== undefined).map((k) => `defaults 의 "${k}"`),
    ...(spec.jobs || []).flatMap((j) => ["tab", "billing", ...WHO].filter((k) => j?.[k] !== undefined).map((k) => `${j.name || "(이름 없음)"} 의 "${k}"`)),
  ];
  if (stray.length) fail(`탭 · 과금을 적은 자리가 틀렸다(${stray.join(", ")}) — 보내지 않았다. 과금은 탭에 달려 있어 한 jobs.json 은 탭 하나다: 맨 위에 "tab" 과 "billing" 만 적고, 프로젝트(탭)가 여럿이면 탭마다 파일을 나눌 것`);
  if (FREEWILL_GUIDE && spec.guide !== FREEWILL_GUIDE) fail(GUIDE_STALE(spec.guide));
  // refs 는 {"path","why"} — why 는 그 그림에서 가져올 것과 같이 끌려올 수 있는 것을 어떻게 막는지 한 줄(사용자 10/20 "생각 없이 넣지 말고")
  for (const j of jobs) {
    const list = (j.refs || []).map((r) => (typeof r === "string" ? { path: r } : r || {}));
    j.refs = list.map((r) => r.path);
    j.refWhy = list.map((r) => String(r.why ?? "").trim());
    for (const fp of j.refs) if (!fp || !fs.existsSync(fp)) fail(`레퍼런스 파일이 없음: ${fp}`);
  }
  // 작업 폴더(사용자가 알려 준 프로젝트 폴더) — 결과를 씬 · 컷(또는 에셋 종류) 폴더에 놓는다. 자리를 못 정한 작업이 있으면 보내기 전에 멈춘다.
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
  const noWhy = jobs.flatMap((j) => j.refs.filter((_, i) => !j.refWhy[i]).map((fp) => `${j.name || "(이름 없음)"}: ${path.basename(fp)}`));
  if (noWhy.length) fail(`레퍼런스마다 넣는 이유(why)를 적을 것 — refs 를 {"path","why"} 로: 그 그림에서 가져올 것(얼굴·옷·공간·소품·구도)과 ` +
    `같이 끌려올 수 있는 것(다른 인물·글자·구도·그림체·조명)을 어떻게 막는지 한 줄. 이유를 못 쓰면 빼고 글로 쓴다(image-prompting 2절)\n` +
    noWhy.map((x) => `  - ${x}`).join("\n"));

  // 1) 앱이 켜져 있는지, 보안 토큰
  await connect();

  // 2) 어느 탭으로 들어가는지, 팀·프로젝트가 골라져 있는지.
  if (TAB && spec.tab && String(TAB) !== String(spec.tab)) fail(`--tab "${TAB}" 와 jobs.json 의 "tab" "${spec.tab}" 이 다르다 — 보내지 않았다. 어느 탭인지 확인하고 하나로 맞출 것`);
  const want = TAB || String(spec.tab || "");
  const pr0 = await get("/api/projects");
  const tabs0 = pr0?.projects || [];
  if (!want && tabs0.length > 1) {
    fail(`jobs.json 에 "tab" 이 없는데 앱에 탭이 ${tabs0.length}개다(${tabs0.map((p) => `"${p.name}"`).join(", ")}) — 보내지 않았다. 화면 탭으로 보내면 엉뚱한 과금으로 기록될 수 있다. ` +
      `--choices 로 어느 탭인지 물어 "tab" 에 적을 것`);
  }
  // 새 앱(v2026-10-2001~, agent_pid): 탭을 pid 로 지정해 보낸다 — 화면 탭도 그 탭 입력칸도 안 바뀐다(사용자 10/20 "탭 이동 없이")
  const direct = isDirect(pr0);
  // 앱이 지원한다고 알릴 때만 쓴다 — 옛 앱은 batch_id · check_only 를 모르고 그대로 생성해 돈이 나간다
  const feats = new Set(pr0?.features || []);
  let tab = tabs0.find((p) => p.pid === pr0?.active) || null;
  if (!tab) fail("지금 탭을 알 수 없음");
  const screenTab = tab.name;
  let billing = null;
  if (direct) {
    if (want) {
      const same = tabs0.filter((p) => p.name === want);
      const waiting = (pr0.waiting_tabs || []).find((t) => t.name === want);
      if (!same.length && waiting) fail(waitingText(waiting));
      if (!same.length) {
        fail(`나노바나나에 "${want}" 탭이 없다(지금 탭: ${tabs0.map((p) => `"${p.name}"`).join(", ")}) — 이름을 확인하거나, 사용자에게 ` +
          `그 탭을 만들어 달라고 할 것. 사용자가 "만들어"라고 하면 --create-tab "${want}" 로 만든다(화면은 안 바뀐다). ` +
          `저장 폴더가 네트워크 · 외장 드라이브면 아직 안 붙어 탭이 안 열린 것일 수 있다 — 만들기 전에 사용자에게 물을 것(붙은 뒤 앱을 다시 켜면 돌아와 같은 이름이 둘이 된다)`);
      }
      if (same.length > 1) fail(`나노바나나에 "${want}" 탭이 ${same.length}개다 — 어느 탭인지 사용자에게 물을 것(탭 이름을 바꿔 구분)`);
      tab = same[0];
    } else {
      log(`  참고: jobs.json 에 "tab" 이 없어 지금 화면 탭 "${tab.name}" 으로 보낸다 — 이 작업용 탭이 따로 있으면 "tab" 에 적을 것`);
    }
    billing = await get(`/api/billing/state?pid=${encodeURIComponent(tab.pid)}`);
    if (!(billing?.ok !== false && billing?.confirmed && billing.team_id && billing.project_id)) {
      fail(`"${tab.name}" 탭의 팀·프로젝트가 비었거나 명단에서 빠져 보내지 않았다(저장한 탭은 앱을 다시 켜도 유지된다 — 새 탭 · 저장 전 탭만 비어 있다).\n${await billingChoices(tab.name)}`);
    }
  } else if (want && tab.name !== want) {
    // 옛 앱: 생성(/api/generate)·레퍼런스 기능이 화면에 떠 있는 탭에만 들어간다 — 탭을 지정하는 칸이 없다. 탭 전환 API 는 있지만
    // 앱 화면은 바깥에서 바뀐 걸 모른다(사람이 누를 때만 화면을 다시 그린다). 몰래 바꾸면 화면엔 옛 탭이 보이는데 그 상태로 친 글·넣은
    // 그림이 다른 탭으로 들어간다. 그래서 바꾸지 않고, 정한 탭이 화면에 없으면 사람이 누를 때까지 기다린다.
    const tabs = (await get("/api/projects"))?.projects || [];
    const target = tabs.find((p) => p.name === want);
    if (!target) fail(`나노바나나에 "${want}" 탭이 없다(지금 탭: ${tabs.map((p) => `"${p.name}"`).join(", ")}) — 이름을 확인하거나 앱에서 만들어 달라고 할 것`);
    if (!(target.billing_team_id && target.billing_project_id)) fail(`"${want}" 탭에 팀·프로젝트가 안 골라져 있다 — 앱에서 그 탭을 열고 고르게 할 것`);
    if (DRY) {
      billing = { team_id: target.billing_team_id, project_id: target.billing_project_id };
      tab = target;
    } else {
      log(`"${want}" 탭이 화면에 떠 있어야 넣을 수 있다(앱의 생성 기능은 화면에 떠 있는 탭에만 들어간다) — 지금 화면은 "${screenTab}" 탭`);
      await waitForTab(target, 10 * 60 * 1000);
      tab = await activeTab();
    }
  }
  if (!direct) {
    billing = billing || await get("/api/billing/state");
    if (!(billing?.project_id && billing.confirmed !== false)) fail(`"${tab.name}" 탭에 팀·프로젝트가 안 골라져 있다 — 앱에서 먼저 고르게 할 것`);
  }
  const billLabel = await billingName(billing);
  // 확인 카드에 보여 준 과금(jobs.json "billing" — dry-run 의 "과금 …" 이름)과 지금 그 탭 과금이 다르면 보내지 않는다.
  // 카드와 보내기 사이에 사람이 탭 과금을 바꾸면 카드와 다른 곳으로 기록된다(10/20 한 탭의 과금이 그사이 다른 프로젝트로 바뀐 일).
  // 프로젝트 id 만으로는 대조하지 않는다 — 같은 프로젝트를 팀만 달리 고른 탭이 있을 수 있다(11/4).
  if (spec.billing && sameName(spec.billing) !== sameName(billLabel)) {
    if (!(await readCatalog())) fail(`과금 명단을 못 읽어 "${tab.name}" 탭 과금이 카드의 "${spec.billing}" 와 같은지 확인하지 못했다 — 보내지 않았다. 잠시 뒤 같은 명령을 다시 실행할 것`);
    fail(`"${tab.name}" 탭의 과금이 지금 "${billLabel}" — 확인 카드의 "${spec.billing}" 와 다르다. 보내지 않는다 — 사용자에게 어느 쪽이 맞는지 묻고 카드를 다시`);
  }
  if (!spec.billing && !DRY) fail(`jobs.json 에 "billing" 이 없다 — 보내지 않았다. 확인 카드에 보여 준 이 탭 과금을 그대로 적을 것: "billing": "${billLabel}"`);
  log(`탭 "${tab.name}" · 과금 ${billLabel} 로 ${jobs.length}건 ${DRY ? "보낼 예정 (dry-run — 아무것도 안 보냄)" : "보냄"}` +
    `${direct && tab.name !== screenTab ? ` — 화면 탭("${screenTab}")은 그대로 둔다` : ""}`);
  if (DRY && !direct && tab.name !== screenTab) {
    log(`  참고: 지금 화면은 "${screenTab}" 탭 — 보낼 때 "${tab.name}" 탭이 화면에 없으면 사용자에게 그 탭을 한 번 눌러 달라고 하고 기다린다(누르면 바로 이어서 넣는다)`);
  }
  // 따옴표 안(화면 글자)을 뺀 글. 숫자 바로 뒤의 " 는 인치다(27" monitor) — 여는 따옴표로 세면 짝이 밀려 멀쩡한 한글 화면 글자가 본문으로 보였다(12/27 넷째).
  // 이미 열린 따옴표를 닫는 것("Route 66")은 통째로 먼저 잡히므로 그대로다
  const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
  const noQuotes = (s, dq = /\d"(?![ㄱ-ㅎㅏ-ㅣ가-힣])|"[^"\n]*"/g) => s.replace(dq, (m) => (m[0] === '"' ? "" : m)).replace(/“[^”\n]*”|‘[^’\n]*’|「[^」\n]*」|『[^』\n]*』/g, "");
  // 작은따옴표 안의 한글 화면 글자('영업중') — 여는 것은 띄어쓰기 · 문장 부호 뒤일 때만. 아포스트로피(baker's · boys' · '90s)에 안 속게
  const noSingle = (s) => s.replace(/(^|[\s([{,:;—–-])'(?!\d0s\b)((?:[^'\n]|(?<=[A-Za-z])'(?=[a-z]))+)'(?![A-Za-z])/gm, (m, a, t) => (HANGUL.test(t) ? a : m));
  // 프롬프트 본문은 영어 — 따옴표 안(그림 속 글자)만 그 언어로. 일부러 한국어면 "prompt_language": "ko" (시댄스와 같은 규칙)
  const korean = jobs.filter((j) => (j.prompt_language ?? defaults.prompt_language) !== "ko" &&
    HANGUL.test(noSingle(noQuotes(String(j.prompt).replace(/\\"/g, "").replace(/“[^”]*”/g, ""), /\d"(?![ㄱ-ㅎㅏ-ㅣ가-힣])|"(?:[^"\n]|\n(?!\n))*"/g))));
  if (korean.length) {
    fail(`프롬프트를 고칠 것 (image-prompting 1절 '늘 지키는 것'): ${korean.map((j) => j.name || "(이름 없음)").join(", ")} — ` +
      "본문이 한국어다. 영어로 쓴다(그림에 넣을 글자만 따옴표 안에 그 언어로). 사용자용 한국어 요약은 확인 카드에");
  }

  // 3) 이번에 넣을 장수와 한도 — 하루 한도에 걸리면 하나도 보내지 않는다
  // 탭 값은 어떤 칸이 앱에 있는지 · GIF 한도를 볼 때만 쓴다 — 보낼 값에는 섞지 않는다(아래 settingsOf)
  const base = await get(direct ? `/api/settings?pid=${encodeURIComponent(tab.pid)}` : "/api/settings");
  const specs = await readSpecs();
  // jobs.json 설정은 스크립트 칸을 뺀 전부를 앱으로 넘긴다 — 앱에 새 옵션이 생겨도 스크립트를 안 고치게(사용자 11/5, complexity 가 말없이 빠졌던 일).
  // 앱 설정에 없는 이름은 앱이 무시하므로 알린다(오타이거나 옛 앱)
  const extrasOf = (j) => [...new Set([...Object.keys(defaults), ...Object.keys(j)])].filter((k) => !JOB_OWN.has(k) && !SETTING_KEYS.includes(k) && (j[k] ?? defaults[k]) != null).sort();
  const notInApp = [...new Set(jobs.flatMap(extrasOf))].filter((k) => !(k in (base || {})) && !(k in (base?.vendor_opts || {})));
  if (notInApp.length) log(`  확인할 것: ${notInApp.map((k) => `"${k}"`).join(", ")} — 이 앱의 설정에 없어 앱이 무시한다. 오타면 고치고, 새 옵션이면 앱을 껐다 켜 업데이트, 아니면 뺄 것`);
  const fourK = jobs.filter((j) => /^4k$/i.test(String(j.resolution ?? defaults.resolution ?? ""))).map((j) => j.name);
  if (fourK.length) log(`  확인할 것: ${fourK.slice(0, 6).join(", ")}${fourK.length > 6 ? ` 외 ${fourK.length - 6}개` : ""} — 4K 다. 사용자가 4K 라고 말한 게 아니면 2K 로(send-nanobanana 1번)`);
  // 다른 모델의 표기가 섞였나 — 이미지는 막지 않고 알림만(따옴표 안 글자는 그대로 나올 글이라 안 본다)
  for (const j of jobs) {
    const id = String(j.model ?? defaults.model ?? ""), p = String(j.prompt ?? "").replace(/"[^"\n]*"|“[^”\n]*”|「[^」\n]*」/g, ""), mix = [];
    if (id && !/^seedream/i.test(id) && /<(?:point|bbox)>/i.test(p)) mix.push("<point> · <bbox> 는 시드림의 표기다");
    if ((p.match(/^[ \t]*(?:\*\*)?(?:SCENE CONTEXT|ACTIVE REFERENCES|DECISIVE RULES|POSITIVE LOCKS|LOCATION MAP|FIRST FRAME \/ BLOCKING|OPTICS|PERFORMANCE)(?:\*\*)?[ \t]*(?::.*)?$/gm) || []).length >= 2) mix.push("SCENE CONTEXT · OPTICS 같은 머리말은 시댄스(영상)의 틀이다");
    if (mix.length && !(j.user_format ?? defaults.user_format ?? spec.user_format)) log(`  확인할 것: ${j.name} — 다른 모델의 틀이 섞였다: ${mix.join(" · ")}. 이 모델의 절대로 고친다(image-prompting)`);
  }
  const countOf = (j) => Math.max(1, Math.round(Number(j.count ?? defaults.count ?? 1) || 1));
  // 이 작업으로 보낼 값 전부 — 카드 · 작업 페이지 · 사용 기록 · 전송이 모두 이것을 본다. 비운 칸은 탭이 아니라 그 모델의 맨 위 · 기본
  // (사용자 11/5 "앱에서 설정한 파라미터가 MCP 오염되는 건 별로", "미디엄으로 갇히는 건 너무 위험" — 앱 v2026-11-0503 의 규칙과 같다).
  // 값을 늘 적어 보내므로 탭 값을 쓰는 옛 앱에서도 카드와 실제가 같다. 장수는 한도 · 사용 기록과 맞아야 해서 표를 못 읽어도 늘 적는다.
  const isVector = (m) => specs[m]?.resolutions?.join() === "SVG";   // Recraft 벡터 — 결과가 늘 .svg
  const settingsOf = (j) => {
    const s = {};
    for (const k of [...SETTING_KEYS, ...extrasOf(j)]) {
      const v = j[k] ?? defaults[k];
      if (v !== undefined && v !== null && v !== "") s[k] = v;
    }
    s.count = countOf(j);
    if (s.openai_bg_transparent !== undefined) s.openai_bg_transparent = !["false", "0", "no", "off"].includes(String(s.openai_bg_transparent).trim().toLowerCase());
    if (typeof s.magic_prompt === "string") s.magic_prompt = !["false", "0", "no", "off"].includes(s.magic_prompt.trim().toLowerCase());
    if (typeof s.colors === "string") s.colors = s.colors.split(/[\s,]+/).filter(Boolean);
    if (isVector(s.model)) delete s.output_format;   // 벡터 모델은 늘 SVG — 형식 칸이 없다
    if (s.output_format === "gif") { s.gif_size ??= GIF_DEFAULT.size; s.gif_frames ??= GIF_DEFAULT.frames; s.gif_frame_ms ??= GIF_DEFAULT.ms; }
    const sp = specs[s.model];
    if (!sp?.resolutions || !sp.aspects) return s;
    s.resolution ??= sp.start && sp.resolutions.includes(sp.start) ? sp.start : sp.resolutions.at(-1);   // 앱의 시작 값(startResolution), 없으면 맨 위
    s.aspect ??= isGpt(s.model) && !j.refs.length ? "1:1" : "auto";   // GPT 의 auto 는 레퍼런스가 없으면 크기를 OpenAI 에 맡겨 해상도가 버려진다
    // 품질을 비우면 맨 위(사용자 11/5 "미디엄으로 갇히는 건 너무 위험") — GPT max · high, Ideogram high, FLUX quality(목록의 끝). 앱도 v2026-12-2502 부터 같다
    if (sp.qualities) s.quality ??= ["max", "high"].find((q) => sp.qualities.includes(q)) ?? sp.qualities.at(-1);
    else delete s.quality;   // 품질 칸이 없는 모델 — defaults 의 값이 기록에만 남아 고른 값처럼 보이지 않게
    if (sp.complexities) s.complexity ??= "high";
    if (sp.formats) s.output_format ??= "png";
    if (sp.background) s.openai_bg_transparent ??= false;
    return s;
  };
  // 사용 기록 · 보낸 줄의 크기 — GIF 는 프레임 크기, custom 은 픽셀이 곧 크기다(1K · 2K · 4K 가 아니다)
  const sizeOf = (s) => (s.output_format === "gif" ? String(s.gif_size) : s.aspect === "custom" ? `${s.custom_w}x${s.custom_h}` : String(s.resolution ?? ""));
  // GIF · SVG 는 시켰을 때만(사용자 11/5) — 안 적으면 PNG. 틀린 값은 카드 전에 멈춘다(한도는 앱이 알려 준 표로)
  // 벡터 모델은 형식 칸이 없어 여기서는 png 로 보고(GIF · SVG 점검에 안 걸리게), 파일 이름만 extOf 로 .svg
  const modelOf = (j) => j.model ?? defaults.model;
  const fmtOf = (j) => (isVector(modelOf(j)) ? "png" : j.output_format ?? defaults.output_format ?? "png");
  const extOf = (j) => (isVector(modelOf(j)) ? "svg" : fmtOf(j));
  const namesOf = (list) => list.map((j) => j.name || "(이름 없음)").join(", ");
  const fancy = jobs.filter((j) => fmtOf(j) !== "png");
  if (fancy.length && !("output_format" in (base || {}))) fail(`${namesOf(fancy)}: 이 PC 나노바나나는 GIF · SVG 를 못 만든다(v2026-11-0502 전) — 앱을 껐다 켜면 새 버전이 깔린다. 그대로 보내면 PNG 로 나와 값만 치른다`);
  const svgRefs = jobs.filter((j) => fmtOf(j) === "svg" && j.refs.length);
  if (svgRefs.length) fail(`${namesOf(svgRefs)}: SVG 는 레퍼런스를 넣을 수 없다 — refs 를 빼고 글로 쓰거나, 형식을 png · gif 로`);
  const gifOf = (j) => { const s = settingsOf(j); return { size: String(s.gif_size), frames: Number(s.gif_frames), ms: Number(s.gif_frame_ms) }; };
  const strayGif = jobs.filter((j) => fmtOf(j) !== "gif" && ["gif_size", "gif_frames", "gif_frame_ms"].some((k) => (j[k] ?? defaults[k]) != null));
  if (strayGif.length) fail(`${namesOf(strayGif)}: gif_ 설정이 있는데 output_format 이 gif 가 아니다 — "output_format": "gif" 를 적거나 gif_ 칸을 뺄 것`);
  const lim = base?.gif_limits;
  if (lim) {
    for (const j of jobs.filter((x) => fmtOf(x) === "gif")) {
      const g = gifOf(j), most = lim.sizes?.[g.size], who = j.name || "(이름 없음)";
      if (!most) fail(`${who}: GIF 크기 ${g.size} 는 안 된다 — 고를 수 있는 크기: ${(lim.order || Object.keys(lim.sizes || {})).join(", ")}`);
      if (g.frames < lim.min_frames || g.frames > most) fail(`${who}: GIF ${g.size} 는 ${lim.min_frames}~${most} 프레임이다(지금 ${g.frames})`);
      if (g.ms < lim.frame_ms?.[0] || g.ms > lim.frame_ms?.[1]) fail(`${who}: GIF 프레임당 시간은 ${lim.frame_ms.join("~")}ms 다(지금 ${g.ms})`);
    }
  }
  const notes = jobs.flatMap((j) => imageNotes(j, settingsOf(j).aspect, fmtOf(j)).map((n) => `${j.name || "(이름 없음)"}: ${n}`));
  if (notes.length) log(`  확인할 것 (references/image-prompting.md · prompt-logic.md · 맞는 경우면 그대로 둔다):\n${notes.map((n) => `  - ${n}`).join("\n")}`);
  const big = jobs.find((j) => countOf(j) > MAX_IN_FLIGHT);
  if (big) fail(`한 작업은 ${MAX_IN_FLIGHT}장까지 — "${big.name || ""}" 은 ${countOf(big)}장. 작업을 나눠서 적을 것`);

  // 보낸 기록 — 24시간 안에 같은 것을 보냈으면 다시 보내지 않는다(끊긴 대화가 다시 실행 · 앱을 다시 켬). 새 앱은 안 끝난 것을 이어서 지켜보고 놓는다.
  // 키 = 탭 · 프롬프트(공백 정리) · 설정(글자로) · 레퍼런스(절대 경로) · 작업 폴더 자리. 이름과 --save-to 는 안 본다(받는 곳만 바꿔 다시 실행해도 이어 받기).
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
  // 스크립트 칸이 아닌 설정은 적었을 때만 키에 넣는다 — 안 적은 작업의 키가 그대로여야 전에 보낸 것을 또 보내지 않는다
  const seen = {}, seenSame = {};
  for (const j of jobs) {
    const key = hash([tab.name, String(j.prompt).replace(/\s+/g, " ").trim(),
      [...SETTING_KEYS, ...extrasOf(j)].map((k) => { const v = j[k] ?? defaults[k]; return v === undefined || v === null ? null : String(v); }),
      j.refs.map((p) => win(path.resolve(p))), WORKDIR, placeRel(j)]);
    j.nth = seen[key] = (seen[key] || 0) + 1;
    j.key = `${key}#${j.nth}`;
    j.legacy = hash([tab.name, String(j.prompt), [...SETTING_KEYS, ...extrasOf(j)].map((k) => j[k] ?? defaults[k] ?? null), j.refs.map((p) => path.resolve(p)), WORKDIR, placeRel(j) || SAVE_TO || ""]);
    j.refSig = hash(j.refs.map((p) => fileSig(p)));
    // 과금은 이름으로 — 시트 이관으로 id 가 바뀌어도 같은 과금이다. 같은 파일에 일부러 여럿 적은 것(컷만 달라도)은 몇 번째인지로 가른다
    const same = hash([billLabel, String(j.prompt).replace(/\s+/g, " ").trim(), [...SETTING_KEYS, ...extrasOf(j)].map((k) => { const v = j[k] ?? defaults[k]; return v === undefined || v === null ? null : String(v); }), j.refSig]);
    seenSame[same] = (seenSame[same] || 0) + 1;
    j.same = `${seenSame[same]}:${same}`;
  }
  const encPid = encodeURIComponent(tab.pid);
  // 전에 보낸 묶음이 지금 어떤지 — "끝" · "보냄"(만드는 중이거나 아직 안 놓음) · "다시"(그림 0장으로 끝남) · "멈춤"(사람이 앱에서 멈춤) · "모름" · "옛"(묶음 id 없는 옛 앱)
  const stateOf = async (e) => {
    if (!e.id) return e.state === "끝" || (e.state === "보냄" && !e.lost) ? "옛" : "모름";
    const b = await get(`/api/batch?pid=${encPid}&batch_id=${encodeURIComponent(e.id)}`);
    e.batch = b?.ok ? b : null;
    if (b?.ok) return !b.finished ? "보냄" : !b.done ? (b.cancelled ? "멈춤" : "다시") : e.state === "끝" ? "끝" : "보냄";
    // 앱을 다시 켜 집계가 사라졌으면 갤러리의 batch_id 로 — 그림이 있으면 만든 것, 없으면 들어갔는지 모른다
    const items = (await get(`/api/gallery?pid=${encPid}&strict=1&batch_id=${encodeURIComponent(e.id)}`))?.items || [];
    if (e.state === "끝") return "끝";
    if (items.length) return "보냄";
    // 이쪽이 만든 id 이고, 앱이 받았다는 답을 못 봤고, 그 사이 앱이 안 꺼졌으면 — 앱이 없다고 한 것이 사실이니 같은 id 로 다시 보내도 두 번 안 만든다.
    // 앱이 받았다고 확인한 줄('보냄')이나 재시작을 건넌 줄은 묻는다: 앱은 재시작 전 묶음을 기억하지 못해 새로 만들고, 그때 돌던 장은 값이 나갔을 수 있다
    // 오래된 줄도 묻는다 — 앱이 켜진 채로도 묶음 50개가 지나면 집계에서 빠져, 그림 없는 실패 묶음을 새로 만든다
    if (e.own && feats.has("caller_batch_id") && ["보내는 중", "모름"].includes(e.state) && e.run === appRun() && Date.now() - e.at < SAME_ID_MS) return "같은 id";
    // 묶음 id 까지 받았는데 집계도 그림도 없다 = 앱을 다시 켜 대기 중이던 것이 사라졌을 수 있다(앱은 큐를 되살리지 않는다)
    if (!e.note) e.note = "앱을 다시 켜 사라졌을 수 있다";
    return "모름";
  };
  // 그 묶음에서 값이 안 나간 게 확실한가 · 사람에게 보여 줄 말(달러 없이 장수만)
  const batchFree = (b) => Boolean(b) && "billed_failed" in b && !b.billed_failed && !b.billing_unknown;
  const costLine = (b) => (b && "billed_failed" in b ? `값이 나간 실패 ${b.billed_failed}장 · 나갔는지 모르는 것 ${b.billing_unknown}장` : "값이 나갔는지 이 앱은 알려 주지 않는다");
  const toSend = [], resumed = [], already = [], unsure = [], twins = [];
  for (const j of jobs) {
    let e = AGAIN.has(j.name) ? againSent(j) : lastOf(j);   // 또 만들기도 같은 번호로 이미 나갔으면 그 기록을 따른다(이어 받기 · 건너뜀)
    // 경로는 같은데 그림을 새로 저장했으면 다른 작업이다 — 예전엔 "이미 보냄"으로 건너뛰었다
    if (e?.refSig && e.refSig !== j.refSig) { log(`  참고: ${j.name} — 레퍼런스 파일 내용이 바뀌어 새 작업으로 본다`); e = null; }
    if (!e) {
      // 탭 이름 · 놓을 곳만 바꾼 같은 그림은 또 만들지 않는다 — 같은 장면을 일부러 또 만들면 사용자에게 물은 뒤 --again
      const twin = AGAIN.has(j.name) ? null : sameContent(j);
      if (twin) { twins.push({ name: j.name, why: `같은 내용을 ${sentWhen(twin)} 에 "${twin.tab}" 탭으로 보냈다 — ${twin.note || (["보냄", "끝"].includes(twin.state) ? "그림은 그 탭 갤러리에 있다" : "그 탭 갤러리에서 확인할 것")}(탭 이름이 그 뒤 바뀌었을 수 있다)` }); continue; }
      const old = AGAIN.has(j.name) ? null : oldLine(j, tab.name);
      if (old) { twins.push({ name: j.name, why: `이름이 같은 작업을 업데이트 전 ${sentWhen(old)} 에 보냈다 — 설정만 적어 다시 돌린 것이면 같은 그림이다. "${old.tab}" 탭 갤러리에서 확인할 것` }); continue; }
      toSend.push(j);
      continue;
    }
    const st = await stateOf(e);
    if (e.sure && st !== "모름") { toSend.push(j); continue; }
    // 전부 실패한 작업을 묻지 않고 다시 보내도 되는 건 값이 안 나간 게 확실할 때뿐이다 — 형식으로 짐작하지 않는다(제미나이는 이미지 없는 응답도 청구, 시간 초과는 아무도 모른다).
    // 앱이 돈 칸을 안 주면(옛 앱) 모르는 것이니 묻는다
    if ((st === "모름" || (st === "다시" && !batchFree(e.batch))) && GONE.has(tagOf(e))) { if (!DRY) ledgerSet(e.rid, null); toSend.push(j); continue; }
    if (st === "다시" && !batchFree(e.batch)) { twins.push({ name: j.name, tag: askTag(j, e), why: `${sentWhen(e)} 에 보낸 것이 전부 실패했다. ${costLine(e.batch)}` }); continue; }
    if (st === "다시") { if (!DRY) ledgerSet(e.rid, null); toSend.push(j); continue; }
    if (st === "같은 id") { j.reuse = e; toSend.push(j); continue; }
    if (st === "모름") { if (!DRY) ledgerSet(e.rid, { lost: true }); unsure.push({ name: j.name, tag: askTag(j, e) }); jobStatus(j.name, "unknown", { reason: `앱에 들어갔는지 몰라 다시 보내지 않음${e.note ? ` — ${e.note}` : ""}`, ids: [e.id], ask: askTag(j, e) }); continue; }
    if (st === "멈춤") {
      if (!DRY) ledgerSet(e.rid, { state: "끝", note: "앱에서 멈춤" });
      already.push(`${j.name} — ${sentWhen(e)} 에 보냈는데 앱에서 멈춘 묶음(그림 0장)`);
      jobStatus(j.name, "skipped", { reason: "이미 보냄 — 앱에서 멈춘 묶음(그림 0장)" });
      continue;
    }
    if (st === "보냄" && (e.state !== "보냄" || e.lost) && !DRY) ledgerSet(e.rid, { state: "보냄", lost: false });   // 앱이 받은 걸 확인 — '모름'으로 굳지 않게
    if (st === "보냄" && direct && (WATCH || WORKDIR)) { resumed.push({ j, id: e.id, model: j.model ?? defaults.model ?? base.model, rid: e.rid }); continue; }
    jobStatus(j.name, "skipped", { reason: `${e.again && AGAIN.has(j.name) ? "이 '또 만들기'로" : "24시간 안에"} 이미 보냄(${sentWhen(e)})`, ids: [e.id] });
    already.push(`${j.name} — ${sentWhen(e)} 에 보냄 · ${e.note ? e.note : st === "끝" ? (WORKDIR ? "작업 폴더에 놓았다" : "끝났다") : `"${tab.name}" 탭 갤러리에서 볼 것`}`);
  }
  // 또 만들기까지 이미 나간 것을 한 벌 더 만들려면 새 번호가 있어야 한다 — 같은 번호는 '끊긴 뒤 다시 부른 것'으로 본다
  const HOW_AGAIN = AGAIN.size ? `같은 것을 한 벌 더 만들려면 사용자에게 물은 뒤 ${AGAIN_MORE}` : "같은 것을 또 만들려면 사용자에게 물은 뒤 --again=작업 이름";
  if (already.length) log(`  이미 보냄 — 다시 보내지 않는다(${HOW_AGAIN}):\n${already.map((x) => `    ${x}`).join("\n")}`);
  if (resumed.length) log(`  이미 보냄 — 이어서 지켜보고 놓는다: ${resumed.map((x) => x.j.name).join(", ")}`);
  for (const x of resumed) jobStatus(x.j.name, "sent", { reason: "전에 보낸 것을 이어서 지켜봄", ids: [x.id], resumed: true });
  for (const x of twins) jobStatus(x.name, "skipped", { reason: x.why, ask: x.tag || "" });
  if (already.length || resumed.length || unsure.length || twins.length) log(`  보낼 것 ${toSend.length}건 · 이어 받기 ${resumed.length}건 · 건너뜀 ${already.length + unsure.length + twins.length}건`);
  if (twins.length) {
    // 확인할 곳은 그 기록의 탭이다 — 지금 탭에서 찾으면 없으니 "없으면 --again" 으로 두 번 과금된다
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
    const msg = `앱에 들어갔는지 모르는 작업은 보내지 않는다(다시 보내면 두 번 과금될 수 있다): ${unsure.map((x) => x.name).join(", ")}\n` +
      `  사용자에게 나노바나나 "${tab.name}" 탭 갤러리에 그 그림이 생겼는지(만드는 중인지) 봐 달라고 할 것. 있으면 다시 보내지 않는다 — 없으면 사용자 확인 뒤 ${askMore(unsure)}`;
    if (!DRY && !toSend.length && !resumed.length) fail(msg);
    log(`  주의: ${msg}`);
    if (!DRY) {
      process.exitCode = 1;
      process.on("exit", () => console.error(`확인할 것 — 앱에 들어갔는지 모르는 작업(보내지 않음): ${unsure.map((x) => x.name).join(", ")} · 위 '주의' 참고`));
    }
  }
  if (!DRY && !toSend.length && !resumed.length) {
    log(`보낼 것 없음 — 모두 24시간 안에 이미 보냈다(결과는 앱 갤러리 · 작업 폴더에). ${HOW_AGAIN}`);
    return;
  }
  if (WORKDIR && resumed.length && !DRY) keepJobs(WORKDIR, file);

  // 앱이 거절할 값은 한 장도 나가기 전에 — 앱은 작업을 받을 때 하나씩 거절해서, 뒤쪽 작업이 걸리면 앞 작업은 이미 나간 뒤 멈춘다.
  // 이미 보낸 작업은 보지 않는다(모델을 적으라고 시키면 키가 바뀌어 같은 것이 또 나간다)
  const problemsOf = (j) => {
    const s = settingsOf(j), out = [], sp = specs[s.model];
    const bad = (k, allowed) => out.push(`${s.model} 에 안 맞는 ${k} ${s[k]} — ${allowed?.length ? `고를 수 있는 값: ${allowed.join(", ")}` : "이 모델에는 없는 설정이다. 빼거나 그 설정이 있는 모델로"}`);
    if (!s.model) out.push(`모델을 안 적었다 — read-local-apps 의 계열 SOTA 표에서 골라 "model" 에 적을 것(탭 모델을 따르지 않는다)`);
    else if (Object.values(specs).some((x) => x.resolutions) && !sp) out.push(`이 PC 나노바나나에 ${s.model} 이 없다 — read-local-apps 의 계열 SOTA 표에서 고를 것. 새 모델이면 앱을 껐다 켜 업데이트`);
    for (const k of extrasOf(j).filter((x) => TAB_ONLY.test(x))) out.push(`${k} 는 탭 설정이라 MCP 요청에는 안 쓰인다 — 뺄 것(받을 곳은 "work" · --save-to)`);
    for (const k of extrasOf(j).filter((x) => x in WRONG_KEY && notInApp.includes(x))) out.push(WRONG_KEY[k]
      ? `"${k}" 는 앱에 없는 칸이다 — "${WRONG_KEY[k]}" 로 적을 것${/^custom_/.test(WRONG_KEY[k]) ? '("aspect": "custom" 과 함께)' : ""}`
      : `"${k}" 는 앱에 없는 기능이다 — 뺄 것(대신 하는 법은 image-prompting 2절 '앱에 없는 것')`);
    const c = j.count ?? defaults.count;
    if (c !== undefined && c !== null && c !== "" && !(Number.isInteger(Number(c)) && Number(c) >= 1)) out.push(`장수 ${c} — ${MAX_IN_FLIGHT} 이하의 자연수로`);
    if (s.aspect === "custom") {
      if (!(Number(s.custom_w) >= 16 && Number(s.custom_h) >= 16)) out.push(`비율 custom 은 custom_w · custom_h 를 둘 다 16 이상으로 적는다 — 앱이 크기를 짐작하지 않는다`);
    } else if (s.custom_w !== undefined || s.custom_h !== undefined) out.push(`custom_w · custom_h 를 적었는데 비율이 custom 이 아니다 — 크기가 안 쓰인다. "aspect": "custom" 을 적거나 크기를 뺄 것`);
    if (sp?.resolutions && sp.aspects) {
      if (!sp.aspects.includes(String(s.aspect))) bad("aspect", sp.aspects);
      const freeSize = s.aspect === "custom" && !isGpt(s.model);   // 시드림 · 새 회사 모델의 custom 은 해상도를 보지 않는다
      if (s.resolution === "source" && sp.source && !freeSize) {
        if (!j.refs.length) out.push(`해상도 source(원본 크기)는 레퍼런스가 있을 때만 — ${sp.resolutions.join(", ")} 중에서 고를 것`);
        else if (s.aspect !== "auto") out.push(`해상도 source 는 첫 레퍼런스의 비율까지 따른다 — "aspect" 를 빼거나 auto 로(지금 ${s.aspect})`);
      } else if (!freeSize && !sp.resolutions.includes(s.resolution === "0.5K" ? "512px" : String(s.resolution))) bad("resolution", [...sp.resolutions, ...(sp.source && j.refs.length ? ["source"] : [])]);
      if (sp.qualities && !sp.qualities.includes(String(s.quality))) bad("quality", sp.qualities);
      if (s.complexity !== undefined && !sp.complexities?.includes(String(s.complexity))) bad("complexity", sp.complexities);
      if (s.output_format !== undefined && !(sp.formats || ["png"]).includes(String(s.output_format))) bad("output_format", sp.formats || ["png"]);
      if (s.openai_bg_transparent && !sp.background) bad("openai_bg_transparent", []);
      if (Object.values(specs).some((x) => x.opts)) for (const k of VENDOR_OPTS) if (s[k] !== undefined && !(Array.isArray(s[k]) && !s[k].length) && !sp.opts?.includes(k)) bad(k, []);
      if (s.style_match !== undefined && sp.opts?.includes("style_match") && !j.refs.length) out.push(`style_match 는 레퍼런스 그림체를 얼마나 따를지다 — refs 가 없으면 뺄 것`);
      if (sp.refLimit && j.refs.length > sp.refLimit) out.push(`${s.model} 은 레퍼런스 ${sp.refLimit}장까지다(지금 ${j.refs.length}장)`);
    }
    const dup = j.refs.map((p) => win(path.resolve(p))).find((p, i, a) => a.indexOf(p) !== i);
    for (const [i, p] of j.refs.entries()) {
      const r = refInfo(p), who = `[Image ${i + 1}] ${path.basename(p)}`, no = { heic: "HEIC", svg: "SVG", pdf: "PDF", video: "영상", raw: "RAW · EXR · AI" }[r.kind];
      if (no) out.push(`${who} — 앱이 ${no} 파일을 못 읽는다. PNG 로 바꿔 넣을 것(image-prompting 2절 '넣는 파일')`);
      else if (r.turn >= 2 && r.turn <= 8) out.push(`${who} — 사진의 회전 정보(EXIF ${r.turn})를 앱이 버려 누운 채로 간다. 세운 PNG 로 다시 저장해 넣을 것(image-prompting 2절 '넣는 파일')`);
      if (r.gray16) out.push(`${who} — 16비트 흑백(깊이맵 · 스캔)은 앱에서 새하얗게 나간다. 8비트 PNG 로 바꿔 넣을 것(image-prompting 2절 '넣는 파일')`);
      if (r.w * r.h > 178_956_970) out.push(`${who} — ${Math.round(r.w * r.h / 1e6)}백만 화소는 앱이 못 연다. 줄여 넣을 것`);
    }
    out.push(...tagNotes(j.prompt, j.refs.length, s.model, sp?.refLimit).stop);
    if (dup) out.push(`같은 레퍼런스 파일을 두 번 넣었다 — ${path.basename(dup)}. 앱이 거절한다`);
    return out;
  };
  const directError = (gr, j, i) => {
    const who = j.name || `job_${i + 1}`;
    if (gr.needs_billing) return `"${tab.name}" 탭의 팀·프로젝트를 앱이 다시 골라 달라고 한다(${gr.error || ""}) — 이 스크립트 --choices 로 명단을 받아 사용자에게 물을 것`;
    if (gr.error === "no_such_tab") return `"${tab.name}" 탭이 그사이 닫혔다 — 사용자에게 물을 것`;
    if (gr.error === "svg_no_refs") return `${who}: SVG 는 레퍼런스를 넣을 수 없다 — refs 를 빼고 글로 쓰거나, 형식을 png · gif 로`;
    // 숫자 칸(count · custom_w …)은 [최소, 최대]로, 색은 글("1-10 colors as #RRGGBB")로, 레퍼런스 장수는 숫자로 온다. 까닭(detail)이 있으면 그 글이 가장 정확하다
    if (/^bad_/.test(String(gr.error || ""))) {
      const a = gr.allowed, list = Array.isArray(a) ? a : a || a === 0 ? [a] : [];
      return `${who}: ${gr.model || ""} 에 안 맞는 ${gr.field}${gr.detail ? ` — ${gr.detail}` : ""} — ${list.length ? `고를 수 있는 값: ${list.length === 2 && list.every((x) => typeof x === "number") ? list.join("~") : list.join(", ")}` : gr.hint || (gr.detail ? "고쳐서 다시" : "이 모델에는 없는 설정이다. 빼거나 그 설정이 있는 모델로")}`;
    }
    if (gr.error === "prompt_too_long") return `${who}: 프롬프트가 ${gr.given}자 — ${gr.model || "이 모델"} 은 ${gr.limit}자까지다. 줄일 것`;
    if (gr.error === "unknown_model") return `${who}: 이 PC 나노바나나에 ${gr.model} 이 없다 — read-local-apps 의 계열 SOTA 표에서 고를 것. 새 모델이면 앱을 껐다 켜 업데이트`;
    if (gr.error === "ref_limit") return `${who}: 이 모델은 레퍼런스 ${gr.limit}장까지(${gr.given}장 보냄)`;
    if (gr.error === "ref_unreadable") return `${who}: 레퍼런스 ${gr.index}번을 앱이 못 읽음 — ${gr.path}${gr.detail ? ` (${gr.detail})` : ""}. PNG 나 JPG 로 바꿔 넣을 것(image-prompting 2절 '넣는 파일')`;
    if (gr.error === "ref_duplicate") return `${who}: 레퍼런스 ${gr.index}번이 ${gr.same_as}번과 같은 그림 — 하나만`;
    return `Generate 실패 (${who}): ${gr.error || gr.raw || "알 수 없음"}`;
  };
  // 앱에 보낼 몸통 — 값 검사와 실제 보내기가 같은 것을 쓴다
  const requestOf = (j) => {
    const settings = settingsOf(j);
    // 안 적으면 PNG — 모델 표를 못 읽어 settingsOf 가 못 채웠어도 옛 앱은 탭 형식을 따르는데, GIF · SVG 는 시켰을 때만이다
    if (gpt26Up(settings.model) && "output_format" in base && !settings.output_format) settings.output_format = "png";
    return { pid: tab.pid, prompt: String(j.prompt), settings, ref_paths: j.refs.map((p) => path.resolve(p)) };
  };
  const problems = toSend.flatMap((j) => problemsOf(j).map((p) => `  - ${j.name}: ${p}`));
  // 앱에 값 검사만 시킨다(아무것도 안 만든다) — 실제로 나갈 값을 카드에 보여 주고, 앱만 아는 거절을 한 장도 나가기 전에 잡는다. 지원하는 앱에만
  const checked = new Map();
  if (direct && feats.has("check_only") && !problems.length) {
    for (const j of toSend) {
      const r = await req("POST", "/api/generate", { ...requestOf(j), check_only: true }, GENERATE_MS);
      if (r?.check_only === true && r.ok) checked.set(j.name, r);
      else if (!r?.ok) problems.push(`  - ${directError(r, j, 0)}`);
      else fail(`앱이 값 검사 요청에 맞지 않는 답을 했다(${JSON.stringify(r).slice(0, 120)}) — 생성됐을 수 있어 멈춘다. 사용자에게 "${tab.name}" 탭 갤러리를 봐 달라고 할 것`);
    }
  }
  if (problems.length) fail(`한 장도 보내지 않았다 — 고칠 것(defaults 값이 어느 작업의 모델과 안 맞으면 그 작업 줄에 따로 적거나 비운다. 비우면 그 모델의 시작 값(대개 맨 위). 이미 보낸 작업이 같은 파일에 있으면 defaults 말고 이 작업 줄에):\n${problems.join("\n")}`);

  const total = toSend.reduce((a, j) => a + countOf(j), 0);
  const need = await loadTicket();   // 표가 없으면 요청 번호 — dry-run 은 알려만 주고(카드 전에 승인해 두면 바로 보낸다) 보내기는 멈춘다
  const owner = ticketOwner();
  let quota = need === NO_TICKET ? "로그인 표 없음 — 보낼 때는 커넥터에서 받은 스크립트로" : "표 승인 전(아래)";
  if (owner) {
    // 하루 한도는 PC(PC 이름 + 윈도 사용자) 기준 — 관리자가 계정 전체 상한을 걸어 두면 더 빡빡한 쪽이 온다(scope)
    const host = os.hostname();
    const me = await usageApi("GET", `/usage/me?pc=${encodeURIComponent(host)}&user=${encodeURIComponent(os.userInfo().username)}&device=${encodeURIComponent(device())}`);
    if (me.http === 401 || me.http === 403) fail(me.error || NO_TICKET);   // 403 = 관리자가 막은 계정
    if (FREEWILL_GUIDE && me.guide && me.guide !== FREEWILL_GUIDE) fail(SCRIPT_OLD(me.guide));
    const q = me.apps?.nanobanana;
    if (!q) fail(me.error || `사용 기록 서버가 답하지 않는다 (${me.http}) — 잠시 뒤 다시`);
    if (q.limit === 0) fail(`${q.scope === "account" ? `${owner.e} 계정은` : `이 PC(${host})는`} 관리자가 MCP 이미지 생성을 막아 두었다 — 관리자에게 물을 것`);
    if (q.used + total > q.limit) {
      fail(`오늘 ${q.scope === "account" ? `${owner.e} 계정(모든 PC 합계)이` : `이 PC(${host})가`} MCP 로 보낸 이미지 ${q.used}장 — ` +
        `하루 ${q.limit}장 한도라 이번 ${total}장은 보내지 않는다. 장수를 줄이거나 내일 보내고, 급하면 앱에서 직접 만들게 할 것`);
    }
    quota = `${owner.e} · ${host} · 오늘 남은 한도 ${q.limit - q.used}장`;
  } else if (!DRY) {
    fail(need || NO_TICKET);
  }
  log(`  이번 ${total}장 · ${quota} · 지금 앱에서 진행 중 ${await inFlight()}장 ` +
    `(동시 ${MAX_IN_FLIGHT}장까지 — 넘으면 앞의 것이 끝나야 다음 작업을 넣는다)`);
  if (!owner && need && need !== NO_TICKET) log(`  ${need}`);
  // 확인 카드 · 작업 페이지에 옮길 설정 — 나갈 값 그대로. 앱에 새 옵션이 생기면 여기에도 저절로 뜬다
  const modeOf = (j) => {
    const s = settingsOf(j), g = s.output_format === "gif";
    const size = g ? `GIF ${s.gif_size} · ${s.gif_frames}프레임 · 프레임당 ${s.gif_frame_ms}ms(${((Number(s.gif_frames) * Number(s.gif_frame_ms)) / 1000).toFixed(1)}초)`
      : s.aspect === "custom" ? `custom ${s.custom_w}x${s.custom_h}` : `${s.resolution === "source" ? "원본 크기(첫 레퍼런스)" : s.resolution ?? "해상도 앱 기본"} · ${s.aspect ?? "비율 앱 기본"}`;
    const shown = new Set(["output_format", "gif_size", "gif_frames", "gif_frame_ms", "complexity"]);
    return [size, ...(s.output_format === "svg" ? ["SVG(레퍼런스 없음 · 배경 투명 · 약 1분 이상)"] : []), ...(s.quality ? [`품질 ${s.quality}`] : []),
      ...(s.complexity ? [`complexity ${s.complexity}`] : []), ...(s.openai_bg_transparent ? ["투명 배경"] : []),
      ...extrasOf(j).filter((k) => !shown.has(k)).map((k) => `${k} ${[s[k] ?? j[k] ?? defaults[k]].flat().join(" ")}`)].join(" · ");
  };
  // 작업 페이지의 '보낼 것' — 작업마다 모델·레퍼런스(그림으로 뜬다)
  const planOf = () => ({ app: "nanobanana", tab: tab.name, billing: billLabel,
    jobs: jobs.map((j) => ({ name: j.name || "", model: j.model ?? defaults.model ?? base.model, mode: modeOf(j),
      prompt: String(j.prompt), refs: j.refs.map((p, k) => ({ path: path.resolve(p), why: j.refWhy[k] })),
      ...(WORKDIR ? { place: placeOf(spec, j, WORKDIR).rel } : {}) })) });
  // 예상 값(공식 달러) — 표시만 한다. 장당 값 × 장수(+ 레퍼런스 그림 값). 표에 없는 모델 · 해상도는 '값 정보 없음'(절대 멈추지 않는다)
  const costs = new Map();
  const costOf = (j) => {
    const s = settingsOf(j), p = PRICING?.pricing?.[s.model], n = countOf(j);
    if (!p) return { text: "값 정보 없음" };
    if (p.unit === "per_mtok") return { text: "공식 값은 토큰 단가만 공개 — 장당 값 없음", basis: p.basis };
    if (s.output_format === "gif" || s.output_format === "svg") return { text: `값 정보 없음 (${s.output_format} 는 장당 값표가 없다)` };
    const ref = j.refs.length ? Number(p.refImageUsd || 0) * j.refs.length + Number(p.refOnceUsd || 0) : 0;   // refOnceUsd — 장수와 상관없이 한 번(Recraft 그림체)
    const refTxt = ref ? ` + 레퍼런스 ${j.refs.length}장` : "";
    if (p.unit === "per_image" && p.pixelTiers) {
      // 출력 총 픽셀 구간으로 값이 갈린다 — custom 은 가로 × 세로, 그 밖은 해상도(1K = 1024² 면적)에서 어림
      const m = /^(\d+(?:\.\d+)?)k$/i.exec(String(s.resolution ?? "")), px512 = /^512/.test(String(s.resolution ?? ""));
      // 앱이 실제로 보낼 크기를 알면 그것으로. 4K 는 1:1 로 셈하면 표를 넘는다 — 앱은 3840×2160(8.3백만 화소) 안에서 보낸다(12/25)
      const real = /^(\d+)x(\d+)$/.exec(String(checked.get(j.name)?.sends?.size || ""));
      const px = s.aspect === "custom" ? Number(s.custom_w) * Number(s.custom_h) : real ? real[1] * real[2] : m ? Math.min((Number(m[1]) * 1024) ** 2, Number(m[1]) === 4 ? 3840 * 2160 : Infinity) : px512 ? 512 ** 2 : NaN;
      if (!(px > 0)) return { text: "값 어림 불가 (출력 픽셀 수를 모른다)", basis: p.basis };
      const cap = (t) => (t.maxPixels == null ? Infinity : Number(t.maxPixels));   // null = 마지막 구간(상한 없음)
      const tier = [...p.pixelTiers].sort((a, b) => cap(a) - cap(b)).find((t) => px <= cap(t));
      if (!tier) return { text: `값 정보 없음 (한 장이 약 ${Math.round(px / 1e6)}백만 화소 — 공식 값 표의 가장 큰 구간보다 크다)`, basis: p.basis };
      return { usd: (Number(tier.usd) + ref) * n, text: `약 ${usd((Number(tier.usd) + ref) * n)} (${s.resolution ?? ""} ${s.aspect ?? ""} 약 ${(px / 1e6).toFixed(1)}백만 화소 구간 × ${n}장${refTxt}) — 어림`, basis: p.basis, approx: true };
    }
    if (p.unit !== "per_image") return { text: "값 정보 없음" };
    if (p.perImageUsd != null && !p.byResolution) { const one = Number(p.perImageUsd) + ref; return { usd: one * n, text: `약 ${usd(one * n)} (장당 ${usd(Number(p.perImageUsd))} × ${n}장${refTxt})`, basis: p.basis }; }   // 해상도와 무관한 장당 값
    // 품질마다 값이 다른 표(FLUX fast · quality, Ideogram low · medium · high — 레퍼런스가 있으면 다른 표). custom · 원본 크기는 총 픽셀로 구간을 고른다
    const byQ = (j.refs.length && p.withRefByQuality) || p.byQuality, tbl = byQ ? byQ[s.quality] : p.byResolution;
    if (byQ && !tbl) return { text: `값 정보 없음 (품질 ${s.quality ?? "없음"} 값이 표에 없다)`, basis: p.basis };
    let res = s.resolution, guess = "";
    if (p.tierPixels && (s.aspect === "custom" || res === "source")) {
      const sent = /^(\d+)x(\d+)$/.exec(String(checked.get(j.name)?.sends?.size || ""));
      const px = sent ? sent[1] * sent[2] : s.aspect === "custom" ? Number(s.custom_w) * Number(s.custom_h) : (({ w, h }) => w * h)(refInfo(j.refs[0]));
      if (!(px > 0)) return { text: "값 어림 불가 (첫 레퍼런스 크기를 못 읽어 구간을 모른다)", basis: p.basis };
      const t = Object.entries(p.tierPixels).filter(([k]) => rateOf(tbl, k) >= 0).sort((a, b) => a[1] - b[1]);
      res = (p.tierPick === "nearest" ? [...t].sort((a, b) => Math.abs(a[1] - px) - Math.abs(b[1] - px))[0] : t.find(([, m]) => px <= m) || t.at(-1))?.[0];
      guess = ` 구간 · 약 ${(px / 1e6).toFixed(1)}백만 화소`;
    }
    const rate = rateOf(tbl, res);
    if (!(rate >= 0)) return { text: `값 정보 없음 (${res ?? "해상도 없음"} 값이 표에 없다)`, basis: p.basis };
    const one = rate + ref;
    return { usd: one * n, text: `약 ${usd(one * n)} (${byQ ? `${s.quality} · ` : ""}${res}${guess} ${n}장${refTxt})${p.approx || guess ? " — 어림" : ""}`, basis: p.basis };
  };
  if (DRY) {
    log(Object.values(specs).some((x) => x.resolutions) ? "  설정: 아래 줄의 값을 그대로 보낸다 — 앱 탭의 값은 쓰지 않는다. 비운 칸은 그 모델의 시작 값(해상도 — 앱이 정한 시작 값, 대개 맨 위 · 품질은 맨 위) · 기본(비율 GPT 1:1 · 그 밖 auto, 레퍼런스가 있으면 그 비율 · 1장)"
      : "  설정: 앱의 모델 표를 못 읽어 적은 값만 보낸다 — 비운 칸은 앱이 정한다");
    // 기본 high 는 편집에서 시키지 않은 곳까지 바꿀 수 있다(공식 가이드 · 11/5)
    const cxLoose = toSend.filter((j) => (settingsOf(j).complexity || gpt26Up(settingsOf(j).model)) && (j.complexity ?? defaults.complexity) == null && j.refs.length);
    if (cxLoose.length) log(`  확인할 것: ${cxLoose.map((j) => j.name).join(", ")} — complexity 를 안 적어 high 로 간다. 한 곳만 고치는 편집이면 low, 글자 · 복잡한 구도는 high 로 적을 것(references/image-prompting.md 1절)`);
    // SVG 는 맨 위(4K · max)로 가면 비싸고 3분 넘게 걸린다 — 값을 정하게 한다
    const svgLoose = toSend.filter((j) => fmtOf(j) === "svg" && (j.resolution ?? defaults.resolution) == null);
    if (svgLoose.length) log(`  확인할 것: ${svgLoose.map((j) => j.name).join(", ")} — SVG 해상도를 안 적어 시작 값(${settingsOf(svgLoose[0]).resolution ?? "앱 기본"})로 간다. 4K max 는 비싸고 3분 넘게 걸린다 — 사용자가 말하지 않았으면 "resolution": "1K" 로 적을 것`);
    // 적은 값이 안 먹히거나 앱이 고치는 조합 — 틀린 값은 아니라서 멈추지 않고 알린다
    for (const j of toSend) {
      const s = settingsOf(j), asked = j.aspect ?? defaults.aspect, say = (t) => log(`  확인할 것: ${j.name} — ${t}`);
      if (/^muse-image/.test(s.model) && s.aspect === "auto" && !j.refs.length) say("비율 auto · 레퍼런스 없음이면 크기도 모델이 정한다(값은 같다). 크기가 중요하면 비율을 적을 것");
      if (s.aspect === "auto" && !j.refs.length && !isGpt(s.model) && !/^muse-image/.test(s.model)) say("비율을 안 적었고 레퍼런스도 없다 — 대개 정사각이거나 모델이 정한다. 가로 · 세로가 중요하면 비율을 적을 것");
      if ((j.quality ?? defaults.quality) != null && specs[s.model]?.resolutions && !specs[s.model].qualities) say("이 모델엔 품질 칸이 없다 — 적은 quality 는 안 쓰인다");
      for (const t of tagNotes(j.prompt, j.refs.length, s.model, specs[s.model]?.refLimit).say) say(t);
      for (const p of j.refs) if (!refInfo(p).kind) say(`${path.basename(p)} — 파일 머리를 못 읽어 형식 · 크기 · 방향을 못 쟀다. 열리는 그림인지 보고, 안 열리면 PNG 로 다시 저장해 넣는다`);
      const heads = j.refs.map(refInfo), mp = heads.reduce((a, r) => a + r.w * r.h, 0) / 1e6;
      heads.forEach((r, i) => {
        if (r.cmyk) say(`[Image ${i + 1}] 은 인쇄용 CMYK 라 앱에서 색이 바뀐다. sRGB PNG 로 바꿔 넣을 것`);
        if (r.moving) say(`[Image ${i + 1}] 은 움직이는 그림이라 첫 장만 간다. 다른 장면이면 그 프레임을 뽑아 넣을 것`);
      });
      if (/^(gpt|gemini)/.test(s.model) && mp > 40) say(`레퍼런스가 합쳐 약 ${Math.round(mp)}백만 화소 — 이 모델은 앱이 줄이지 않아 회사가 거절할 수 있다. 긴 변 4096px 안쪽으로 줄여 넣을 것`);
      if (/^recraft/.test(s.model) && j.refs.length) say("Recraft 는 레퍼런스의 그림체만 따라간다 — 인물 · 제품을 그대로 옮기지 않으니 무엇을 그릴지 프롬프트에 다 적을 것. 그대로 옮겨야 하면 다른 모델로");
      if (/^ideogram/.test(s.model) && /"[^"\n]*[^\u0000-\u024f\u2000-\u206f"][^"\n]*"|“[^”\n]*[^\u0000-\u024f\u2000-\u206f][^”\n]*”/.test(String(j.prompt))) say("Ideogram 은 영어 밖 글자(한글 등)를 틀리거나 빠뜨릴 수 있다(공식 문서). 짧은 제목은 받은 뒤 한 글자씩 볼 것, 한글이 많으면 GPT 계열이 먼저다");
      if (isGpt(s.model) && s.aspect === "auto" && !j.refs.length && s.output_format !== "gif") say(`비율 auto · 레퍼런스 없음이면 크기를 OpenAI 가 정해 해상도(${s.resolution})가 무시된다. 크기가 중요하면 비율을 적을 것`);
      if (s.output_format === "gif" && asked && asked !== "auto") {
        const [w, h] = String(s.gif_size).split("x").map(Number), [a, b] = String(asked).split(":").map(Number);
        if (Math.abs(w / h - a / b) > 0.05) say(`GIF 는 비율 설정을 안 쓴다 — ${asked} 라고 적어도 ${s.gif_size} 로 나간다. 그 비율이면 gif_size 로`);
      }
      const c = checked.get(j.name);
      if (c?.custom_changed) say(`custom ${s.custom_w}x${s.custom_h} — 앱이 ${c.sends?.size} 로 고쳐 보낸다(모델 한도). 비율이 달라질 수 있으니 카드에 보여 줄 것`);
      else if (s.aspect === "custom" && !c) say(`custom ${s.custom_w}x${s.custom_h} — 모델 한도(배수 · 픽셀 범위, references/app-rules.md)를 벗어나면 앱이 말없이 크기를 고친다. 한도 안인지 볼 것`);
      if (c?.ignored?.length) say(`앱이 쓰지 않는 칸: ${c.ignored.join(", ")} — 오타거나 이 앱에 없는 옵션이다. 그 값 없이 나간다`);
    }
    for (const [i, j] of toSend.entries()) {
      log(`  ${i + 1}. ${j.name || ""} · ${settingsOf(j).model} · ${modeOf(j)} · ×${countOf(j)} · 레퍼런스 ${j.refs.length}장${j.reuse ? " · 끊긴 요청을 같은 묶음 id 로 다시(이미 들어갔으면 새로 안 만든다)" : ""}`);
      if (PRICING) { const c = costOf(j); costs.set(j, c); log(`     예상 값(공식 달러): ${c.text}`); }
      const sends = checked.get(j.name)?.sends;
      if (sends) log(`     앱이 보낼 값: ${Object.entries(sends).map(([k, v]) => `${k} ${typeof v === "object" ? JSON.stringify(v) : v}`).join(" · ")}`);
      j.refs.forEach((p, k) => log(`     [Image ${k + 1}] ${path.basename(p)} — ${j.refWhy[k]}`));   // 확인 카드에 그대로 옮긴다
      if (WORKDIR) {
        const pl = placeOf(spec, j, WORKDIR);
        log(`     → 놓을 곳 ${pl.rel}/${placeName(WORKDIR, pl, "I", `.${extOf(j)}`, j.name)}${countOf(j) > 1 ? ` 부터 ${countOf(j)}장` : ""}${pl.range ? ` · 범위 ${pl.range}` : ""}${pl.version ? ` · ${pl.version}안` : ""}`);
      }
    }
    if (PRICING && costs.size) {
      const all = [...costs.values()], sum = all.reduce((a, c) => a + (c.usd || 0), 0), known = all.filter((c) => c.usd !== undefined).length;
      log(known ? `  예상 값 합계(공식 달러): 약 ${usd(sum)} (${known}건 계산${known < all.length ? ` · ${all.length - known}건은 값 정보 없음 · 장당 값 없음이라 빠졌다` : ""})` : "  예상 값 합계(공식 달러): 못 냄 — 값 정보 없음(무료가 아니다. 사용자가 값을 물으면 '값 모름'으로 답한다)");
      const bases = [...new Set(all.map((c) => c.basis).filter(Boolean))];
      if (bases.length) log(`  값 기준: ${bases.join(" / ")}`);
    }
    writePlan(spec, planOf(), {});
    return;
  }

  // 4) 작업마다 — 같은 PC 의 다른 보내기(예: Claude 와 Codex 가 동시에)와 겹치지 않게 PC 잠금 안에서 한 작업씩 넣는다.
  //    그래서 동시 10장 한도를 둘이 같이 지킨다.
  //    새 앱: [자리 확인 → 기록 → 탭 pid 와 그 작업의 값을 한 요청으로] — 화면 탭·입력칸은 건드리지 않는다. 결과는 묶음 id 로.
  //    옛 앱: [자리·탭 확인 → 기록 → 입력칸 담아 두기 → 레퍼런스·설정·프롬프트 → Generate → 입력칸 되돌리기] — 서로의 입력칸을
  //    덮지 않고, 작업 사이에는 탭이 늘 사람 것이다.
  const enc = encodeURIComponent(tab.pid);
  const galleryBefore = direct ? null : new Set(((await get(`/api/gallery?pid=${enc}`))?.items || []).map((i) => i.filepath));
  // 넣기 직전에 그 탭 · 그 과금이 그대로인지 다시 본다 — 앞 작업을 기다리는 사이 과금이 바뀌거나 앱을 다시 켜면(pid 가 다른 탭이 될 수 있다)
  // 확인 카드 · 사용 기록과 앱 과금이 어긋난다(11/4 시험: 30장이 옛 과금 10 · 새 과금 20 으로 갈렸는데 사용 기록은 전부 옛 과금).
  async function checkTabUnchanged() {
    const now = await get(`/api/billing/state?pid=${enc}`);
    const again = "나머지는 보내지 않는다 — 사용자에게 물은 뒤 dry-run 부터 다시(이미 보낸 것은 다시 안 나간다)";
    if (now?.ok === false) throw new Error(`"${tab.name}" 탭이 보내는 사이 닫혔거나 앱이 다시 켜졌다. ${again}`);
    if (now?.tab !== undefined && now.tab !== tab.name) throw new Error(`"${tab.name}" 탭이 보내는 사이 "${now.tab}" 가 됐다(이름을 바꿨거나 앱이 다시 켜져 다른 탭이 됐다) — "tab" 을 확인할 것. ${again}`);
    if (!now?.confirmed) throw new Error(`"${tab.name}" 탭의 팀·프로젝트 확인이 보내는 사이 풀렸다. --choices 로 명단을 받아 다시 고르게 할 것. ${again}`);
    if (now.team_id === billing.team_id && now.project_id === billing.project_id) return;
    // 시트 이관으로 앱이 옛 id 를 새 id 로 바꾼 것이면 같은 과금이다
    if (now.team_id === billing.team_id && (await readCatalog())?.aliases?.[billing.project_id] === now.project_id) return;
    throw new Error(`"${tab.name}" 탭 과금이 보내는 사이 "${billLabel}" 에서 "${await billingName(now)}" 로 바뀌었다. ${again}`);
  }
  // 새 앱 — 탭(pid)과 그 작업의 프롬프트·설정·레퍼런스를 한 요청으로. 장수(count)는 늘 보낸다(한도·기록과 맞춘다).
  // 잠금 안에서 기록을 다시 본다 — 분류한 뒤 같은 명령을 동시에 돌린 다른 실행이 이 작업을 넣었으면 건너뛴다
  const otherSent = sentSince;
  async function sendDirect(j, i, need) {
    if ((await inFlight()) + need > MAX_IN_FLIGHT) return false;
    await checkTabUnchanged();
    const other = otherSent(j);
    if (other) return { skip: other };
    const body = requestOf(j);
    const settings = body.settings;
    settings.count = need;
    const model = settings.model, resolution = sizeOf(settings);
    const rsv = await usageApi("POST", "/usage", {
      app: "nanobanana", n: need, model, resolution, job: j.name || `job_${i + 1}`,
      billing: `${billing.team_id} / ${billing.project_id}`, project: tab.name, pc: os.hostname(), user: os.userInfo().username, device: device(),
    });
    if (!rsv.ok) throw new Error(rsv.error || `사용 기록을 남기지 못함 (${rsv.http})`);
    // 묶음 id 를 이쪽에서 만들어 보내기 전에 적어 둔다 — 끊겨도 같은 id 로 물어보고 다시 보낼 수 있다(앱은 한 id 로 두 번 만들지 않는다). 지원하는 앱에만
    const batchId = feats.has("caller_batch_id") ? (j.reuse?.id || crypto.randomUUID()) : "";
    if (batchId) body.batch_id = batchId;
    // 넣기 직전에 남긴다 — 앱 답을 못 받고 끊기면 다음 실행은 '모름'으로 멈춘다(이쪽이 만든 id 면 같은 id 로 다시). 못 남기면 보내지 않는다
    let rid = j.reuse?.rid;
    try {
      if (rid) ledgerSet(rid, { state: "보내는 중", run: appRun() });
      else rid = ledgerAdd({ key: j.key, name: j.name, tab: tab.name, state: "보내는 중", same: j.same, refSig: j.refSig, ...againMark(j), ...(batchId ? { id: batchId, own: true, usage: rsv.id, run: appRun() } : {}) });
    } catch (e) { await usageApi("POST", "/usage/settle", { id: rsv.id, n: 0 }).catch(() => {}); throw e; }
    jobStatus(j.name, "sending", { ids: [batchId] });   // 여기서 끊겨도 이 번호로 찾는다
    let gr = { ok: false }, answered = false;
    try {
      for (let attempt = 0; attempt < 12; attempt++) {
        answered = false;
        // 레퍼런스를 다시 인코딩하느라 4K 12장이면 30초 가까이 걸린다 — 먼저 끊으면 앱은 만드는데 이쪽은 안 보낸 줄 안다(11/5 시험)
        gr = await req("POST", "/api/generate", body, GENERATE_MS);
        answered = true;
        if (gr.ok || !/Queue full|Stopping previous batch/i.test(String(gr.error || ""))) break;
        await sleep(5000); // 큐가 차 있으면 자리가 날 때까지 기다린다
      }
    } catch (e) {
      if (notSent(e)) answered = true;   // 연결이 안 됐으니 나가지 않았다 — 거절과 같다
      else e.unsure = true;
      throw e;
    } finally {
      // 답을 못 받았으면 무르지 않는다 — 앱은 만들고 있을 수 있다
      if (!gr.ok && answered) await usageApi("POST", "/usage/settle", { id: rsv.id, n: 0 }).catch(() => {});
      // 같은 id 로 다시 보내면 사용 기록은 한 줄만 남긴다 — 이미 있었으면(duplicate) 지난 줄, 아니면 이번 줄
      if (j.reuse?.usage && !gr.duplicate) await usageApi("POST", "/usage/settle", { id: j.reuse.usage, n: 0 }).catch(() => {});
      ledgerSet(rid, gr.ok
        ? { id: gr.batch_id || batchId, state: "보냄", note: undefined, ...(batchId ? { usage: gr.duplicate ? j.reuse?.usage : rsv.id } : {}), ...(j.reuse && !gr.duplicate ? { at: Date.now() } : {}) }   // 새로 만들었으면 24시간을 다시 센다
        : answered ? null : { state: "모름", note: "앱 답을 못 받음", ...(batchId ? { usage: rsv.id } : {}) });
    }
    if (!gr.ok) throw new Error(directError(gr, j, i));
    if (gr.duplicate) {
      await usageApi("POST", "/usage/settle", { id: rsv.id, n: 0 }).catch(() => {});
      log(`  ${j.name} — 이미 들어가 있던 묶음이다. 새로 만들지 않고 이어서 본다`);
    }
    if (gr.ignored?.length) log(`  확인할 것: ${j.name} — 앱이 쓰지 않은 칸: ${gr.ignored.join(", ")} (오타거나 이 앱에 없는 옵션 — 그 값 없이 나갔다)`);
    return { model, resolution, rsv: gr.duplicate ? { ...rsv, id: j.reuse?.usage } : rsv, batch_id: gr.batch_id || batchId, pid: gr.pid, rid, need, duplicate: gr.duplicate };
  }
  let refNoted = false;
  const restoreTab = async (snap, refsTouched) => {
    const before = snap.settings;
    const restore = { pid: tab.pid, fixed_prompt: before.fixed_prompt ?? "", prompt_sections: before.prompt_sections ?? [] };
    for (const k of SETTING_KEYS) if (before[k] !== undefined) restore[k] = before[k];
    await post("/api/settings", restore);
    if (!refsTouched) return;
    await post("/api/refs/clear", { preserve_pinned: false });
    for (const r of snap.refs.filter((r) => !r.empty && r.path)) await post("/api/refs/add-path", { filepath: r.path });
    if (!refNoted && snap.refs.some((r) => r.empty || r.pinned)) {
      log("  참고: 탭의 레퍼런스는 되돌렸지만 비어 있던 칸(번호 구멍)은 메워지고, 고정(핀)은 다시 걸어야 한다");
      refNoted = true;
    }
  };

  // 한 작업 넣기(잠금 안). 그사이 자리가 찼거나 탭이 바뀌었으면 false — 잠금을 풀고 다시 기다린다.
  async function sendOne(j, i, need) {
    if ((await inFlight()) + need > MAX_IN_FLIGHT) return false;
    if ((await activeTab())?.pid !== tab.pid) return false;
    const other = otherSent(j);
    if (other) return { skip: other };
    const snap = { settings: await get("/api/settings"), refs: (await get("/api/refs"))?.refs || [] };
    const values = { ...settingsOf(j), count: need };   // 탭에 잠깐 넣는 값 — 장수까지 적어야 탭 Count 로 나가지 않는다
    const model = values.model, resolution = sizeOf(values);
    // 사용 기록 + 하루 한도 — 앱에 넣기 전에. 앱이 안 받으면 아래에서 무른다.
    const rsv = await usageApi("POST", "/usage", {
      app: "nanobanana", n: need, model, resolution, job: j.name || `job_${i + 1}`,
      billing: `${billing.team_id} / ${billing.project_id}`, project: tab.name, pc: os.hostname(), user: os.userInfo().username, device: device(),
    });
    if (!rsv.ok) throw new Error(rsv.error || `사용 기록을 남기지 못함 (${rsv.http})`);
    const refs = j.refs || [];
    const refsTouched = refs.length > 0 || snap.refs.some((r) => !r.empty);
    let gr = { ok: false }, rid = "", answered = false;
    try {
      if (refsTouched) {
        const err = await setRefs(refs);
        if (err) throw new Error(err);
      }
      const s = { pid: tab.pid, fixed_prompt: "", prompt_sections: [String(j.prompt)], ...values };
      const sr = await post("/api/settings", s);
      if (!sr.ok) throw new Error(`설정을 못 넣음: ${sr.error || sr.raw || "알 수 없음"}`);
      jobStatus(j.name, "sending");   // 기다리기는 이 줄이 없으면 '앱에 넣기 전'으로 본다
      rid = ledgerAdd({ key: j.key, name: j.name, tab: tab.name, state: "보내는 중", same: j.same, refSig: j.refSig, ...againMark(j) });
      for (let attempt = 0; attempt < 12; attempt++) {
        answered = false;
        gr = await req("POST", "/api/generate", {}, GENERATE_MS);
        answered = true;
        const e = String(gr.error || "");
        if (gr.ok || !/Queue full|Stopping previous batch/i.test(e)) break;
        await sleep(5000); // 큐가 차 있으면 자리가 날 때까지 기다린다
      }
    } catch (e) {
      if (rid && !answered) { if (notSent(e)) answered = true; else e.unsure = true; }
      throw e;
    } finally {
      if (!gr.ok && (answered || !rid)) await usageApi("POST", "/usage/settle", { id: rsv.id, n: 0 }).catch(() => {});   // 답을 못 받았으면 무르지 않는다(만들고 있을 수 있다)
      // 옛 앱은 묶음 id 가 없다 — 보냈다는 것만 남긴다(다시 실행하면 건너뛰기만)
      if (rid) ledgerSet(rid, gr.ok ? { state: "보냄" } : answered ? null : { state: "모름", note: "앱 답을 못 받음" });
      // 되돌리다 난 오류가 위의 '확인 못 함'을 덮지 않게 — 여기서는 알리기만 한다
      if (!KEEP) await restoreTab(snap, refsTouched).catch((e) => log(`  참고: 탭의 설정 · 레퍼런스를 되돌리지 못했다(${e.message}) — 사용자에게 탭을 한 번 봐 달라고 할 것`));
    }
    if (gr.needs_billing) throw new Error("앱이 팀·프로젝트를 다시 골라 달라고 함");
    if (!gr.ok) throw new Error(`Generate 실패 (${j.name || i + 1}): ${gr.error || gr.raw || "알 수 없음"}`);
    return { model, resolution, rsv, rid };
  }

  let sent = 0;
  const passed = new Set();   // 들어갔거나 다른 실행이 넣어 건너뛴 작업 — 멈췄을 때 '안 보낸 작업'에서 뺀다
  const sentJobs = resumed.map((b) => b.j);   // 지켜보고 놓을 작업 — 전에 보내 놓고 끊긴 것(새 앱)부터
  const batches = resumed.map((b, k) => ({ ...b, k }));   // 새 앱 — 작업마다 묶음 id
  try {
    for (const [i, j] of toSend.entries()) {
      const need = countOf(j);
      let done = false;
      CUR_JOB = j.name;
      while (!done) {
        await waitForRoom(need);
        if (!direct) await waitForTab(tab);
        done = await withSendLock("nanobanana", () => (direct ? sendDirect(j, i, need) : sendOne(j, i, need)));
      }
      passed.add(j.name);
      if (done.skip) { jobStatus(j.name, "skipped", { reason: "다른 실행이 같은 작업을 넣었다" }); log(`  건너뜀 ${j.name} — 다른 실행이 ${sentWhen(done.skip)} 에 넣었다(같은 명령을 동시에 돌림)`); continue; }
      if (WORKDIR) keepJobs(WORKDIR, file);
      j.sentRid = done.rid;   // 옛 앱은 묶음 id 가 없어 기록 번호만
      if (direct) batches.push({ j, k: sentJobs.length, id: done.batch_id, pid: done.pid, model: done.model, rid: done.rid, rsv: done.rsv });
      sentJobs.push(j);
      sent++;
      jobStatus(j.name, "sent", { ids: [done.batch_id] });
      log(`  보냄 ${sent}/${toSend.length} ${j.name} · ${done.model} ${done.resolution} ×${need} · 오늘 ${done.rsv.used}/${done.rsv.limit}장`);
      await sleep(250);
    }
  } catch (e) {
    // 앱 답을 못 받고 끊긴 것은 실패가 아니라 '확인 못 함' — 앱은 만들고 있을 수 있다
    if (CUR_JOB) jobStatus(CUR_JOB, e.unsure ? "unknown" : "failed", { reason: e.unsure ? "앱 답을 못 받음 — 들어갔을 수 있다. 다시 만들지 말고 앱 갤러리를 볼 것" : whyStop(e) });
    stopStatus(whyStop(e));
    console.error(`멈춤: ${whyStop(e)}`);
    if (sent < toSend.length) {
      console.error(`  ${sent}/${toSend.length}건까지 들어감 · 안 보낸 작업: ${toSend.filter((j) => !passed.has(j.name)).map((j) => j.name).join(", ")}`);
    }
    process.exitCode = 1;
  }
  if (sent && !KEEP && !direct) log(`  "${tab.name}" 탭 입력칸은 작업마다 원래대로 돌려놓았다`);
  if (sent && direct) log(`  "${tab.name}" 탭으로 보냈다 — 화면 탭("${screenTab}")과 그 탭의 입력칸은 그대로`);
  if (!sentJobs.length) return;
  if (sent) writePlan(spec, planOf(), { sent: true, jobsFile: file });
  // 결과까지 본 묶음은 '끝'(다시 실행해도 건너뜀) · 그림 0장은 값이 안 나간 게 확실할 때만 기록에서 뺀다(그 밖에는 다시 실행하면 묻는다) · 안 끝난 것은 그대로(다시 실행하면 이어서)
  const markDone = () => {
    for (const b of batches) {
      // 전부 실패 — 값이 안 나간 게 확실할 때만 기록을 지워 다시 보낼 수 있게. 그 밖에는 남겨 두고 다시 실행하면 묻는다
      if (b.res?.finished) ledgerSet(b.rid, b.res.done ? { state: "끝" } : b.res.cancelled ? { state: "끝", note: "앱에서 멈춤" } : batchFree(b.res) ? null : { state: "끝", note: `전부 실패 — ${costLine(b.res)}` });
    }
  };

  // 6) 지켜보기
  if (!WATCH && !WORKDIR) {
    log(`앱 "${tab.name}" 탭에 ${sent}건 분량이 진행 중일 것. 끝나면 그 탭 갤러리에 들어온다.`);
    return;
  }
  let cut = "";   // 옛 앱 — 끝을 못 보고 지켜보기를 접은 까닭
  let groups = [], other = [], last = "";   // groups[k] = 그 작업의 그림 [{ filepath, model }]
  const deadline = Date.now() + 60 * 60 * 1000;
  if (direct) {
    // 새 앱 — 묶음마다 /api/batch(완료·실패·취소·끝남). 앱을 다시 켜 집계가 사라졌으면 갤러리의 batch_id 로 찾는다.
    // 한 번 못 읽었다고 접지 않는다 — 앱이 '없다'고 세 번 이어 답하거나, 10분 동안 아무 답도 없을 때만(12/27)
    for (const b of batches) { b.miss = 0; b.heard = Date.now(); }
    while (Date.now() < deadline) {
      let all = true, done = 0, failed = 0, count = 0;
      for (const b of batches) {
        if (b.lost) continue;
        // 같은 id 로 다시 보내면 묶음은 다른 탭에 있을 수 있다 — 앱이 알려 준 탭으로 묻는다
        const r = await getSoft(`/api/batch?pid=${encodeURIComponent(b.pid || tab.pid)}&batch_id=${encodeURIComponent(b.id)}`);
        if (!r?.ok) {
          if (!r?.down) { b.miss++; b.heard = Date.now(); }
          if (b.miss >= 3) b.lost = "앱을 다시 켜 집계가 사라졌다";
          else if (Date.now() - b.heard > SILENT_MS) b.lost = "앱이 10분째 답하지 않는다";
          if (b.lost) b.res = null; else all = false;   // 옛 집계를 버린다 — 그 뒤에 나온 그림은 갤러리에서 찾는다
          continue;
        }
        b.miss = 0; b.heard = Date.now();
        b.res = r;
        done += r.done; failed += r.failed + r.cancelled; count += r.count;
        if (!r.finished) all = false;
      }
      const line = `  진행 ${done}/${count}${failed ? ` · 실패·취소 ${failed}` : ""}`;
      if (line !== last) { log(line); last = line; }
      if (all) break;
      await sleep(4000);
    }
    for (const b of batches) {
      let files = b.res?.images;
      if (!files) files = ((await getSoft(`/api/gallery?pid=${encodeURIComponent(b.pid || tab.pid)}&strict=1&batch_id=${encodeURIComponent(b.id)}`))?.items || []).map((x) => x.filepath);
      groups[b.k] = (files || []).map((filepath) => ({ filepath, model: b.model }));
      for (const e of b.res?.errors || []) log(`  ${b.j.name || `job_${b.k + 1}`} 실패 이유: ${e}`);
      // 끝난 묶음은 값이 나간 장수로 사용 기록을 맞춘다(모르는 것은 나간 것으로) — 값이 안 나간 실패 · 취소가 하루 한도를 깎지 않게. 돈 칸이 없는 옛 앱은 나온 장수로. 30분 지난 것은 커넥터가 안 받는다 — 무시
      const usedN = b.res && "billed" in b.res ? b.res.billed + b.res.billing_unknown : b.res?.done;
      if (b.res?.finished && b.rsv?.id && usedN !== countOf(b.j)) await usageApi("POST", "/usage/settle", { id: b.rsv.id, n: usedN }).catch(() => {});
      if (b.res?.finished && (b.res.billed_failed || b.res.billing_unknown)) log(`  ${b.j.name || `job_${b.k + 1}`} — ${costLine(b.res)}`);
    }
  } else {
    // 옛 앱 — 탭 요약만 읽고, 새로 들어온 그림을 프롬프트·모델로 작업에 나눈다
    let heard = Date.now();
    cut = "60분을 지켜봤는데 아직 만드는 중";
    while (Date.now() < deadline) {
      const pr = await getSoft("/api/projects");
      if (pr?.down) { if (Date.now() - heard > SILENT_MS) { cut = "앱이 10분째 답하지 않는다"; break; } continue; }
      heard = Date.now();
      const t = pr?.projects?.find((p) => p.pid === tab.pid);
      if (!t) { cut = "앱을 다시 켰거나 탭이 닫혔다"; break; }
      const line = `  진행 ${t.done}/${t.total}${t.failed ? ` · 실패 ${t.failed}` : ""} · 남음 ${t.outstanding}`;
      if (line !== last) { log(line); last = line; }
      if (!t.generating && !t.outstanding) { cut = ""; break; }
      await sleep(4000);
    }
    const after = (await getSoft(`/api/gallery?pid=${enc}`))?.items || [];
    const fresh = after.filter((i) => !galleryBefore.has(i.filepath));
    // 모델이 같은 작업이 여럿이면 파일 이름만으로는 어느 작업 것인지 모른다. 같은 프롬프트를 모델만 바꿔 보낸 작업은 모델로 가른다.
    const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
    const jobOf = (i) => {
      const same = sentJobs.filter((j) => norm(j.prompt) === norm(i.prompt));
      return same.length > 1 ? same.find((j) => (j.model ?? defaults.model ?? base.model) === i.model) || same[0] : same[0];
    };
    groups = sentJobs.map((j) => fresh.filter((i) => jobOf(i) === j));
    other = fresh.filter((i) => !jobOf(i));
  }
  log(`새로 들어온 이미지 ${groups.reduce((a, g) => a + (g?.length || 0), 0)}장 — 작업별:`);
  const short = [];
  for (const [k, j] of sentJobs.entries()) {
    log(`  ${j.name || `job_${k + 1}`} — ${(groups[k] || []).length}/${countOf(j)}장`);
    for (const i of groups[k] || []) log(`    ${i.filepath}`);
    if ((groups[k] || []).length < countOf(j)) short.push(`${j.name || `job_${k + 1}`} ${(groups[k] || []).length}/${countOf(j)}장`);
  }
  // 모자라면 실패 코드로 — 코드만 보는 쪽이 성공으로 알지 않게
  if (short.length && !(direct && batches.some((b) => b.res && !b.res.finished))) {
    process.exitCode = 1;
    process.on("exit", () => console.error(`확인할 것 — 장수가 모자란 작업: ${short.join(", ")} · 위 '실패 이유'를 볼 것`));
  }
  if (other.length) {
    log(`  어느 작업인지 모름 ${other.length}장 — 그사이 사람이 이 탭에서 만든 것일 수 있다`);
    for (const i of other) log(`    ${i.filepath}`);
  }

  // 보드용 진행 파일 — 작업별 결과(놓은 파일 · 없으면 앱 저장 폴더의 원본)와 실패. 끝을 못 본 묶음은 '확인 못 함'(실패가 아니다 — 다시 만들면 두 번 과금된다)
  const placedFiles = new Map();
  const reportJobs = () => {
    for (const [k, j] of sentJobs.entries()) {
      const name = j.name || `job_${k + 1}`, b = batches.find((x) => x.j === j);
      const placed = placedFiles.get(name) || [];
      const files = placed.length ? placed : (groups[k] || []).map((i) => path.resolve(i.filepath));
      const n = countOf(j), ids = [b?.id];
      const why = direct ? (b?.res?.finished ? "" : b?.lost || "60분을 지켜봤는데 아직 만드는 중") : cut;
      if (files.length && (files.length >= n || !why)) jobStatus(name, "done", { files, ids, ...(files.length < n ? { short: n - files.length, reason: `${n}장 중 ${files.length}장만 들어옴 — ${(b?.res?.errors || []).join(" / ") || (b?.res?.cancelled ? "앱에서 멈춤" : "까닭은 앱 화면에서 볼 것")}` } : {}) });
      else if (why) {
        if (!files.length) ledgerSet(b?.rid || j.sentRid, { lost: true });   // 그림이 하나라도 왔으면 앱이 만든 것이 확실하다 — 그때는 새 번호로 한 벌 더 나간다
        jobStatus(name, "unknown", { files, ids, reason: `${why}${files.length ? ` — 지금까지 ${files.length}/${n}장` : ""}` });
      }
      else jobStatus(name, "failed", { reason: (b?.res?.errors || []).join(" / ") || (b?.res?.cancelled ? "앱에서 멈춤" : "그림이 한 장도 안 들어왔다") });
    }
  };
  // 놓기는 폴더마다 한 실행씩 — 같은 요청을 둘이 지켜보면 둘 다 '아직 없다'고 보고 같은 그림을 두 벌 놓았다(12/27). 목록은 잠근 뒤에 읽는다
  const oneAtATime = (dir, fn) => withSendLock(`place-${crypto.createHash("sha256").update(path.resolve(dir).toLowerCase()).digest("hex").slice(0, 12)}`, fn,
    { say: "  기다리는 중 — 다른 실행이 같은 폴더에 그림을 놓고 있다" });
  const keepOld = (name, f) => { if (fs.existsSync(f)) placedFiles.set(name, [...(placedFiles.get(name) || []), f]); };   // 이미 놓은 그림 — 그 자리를 알려 준다
  // 작업 폴더 — 씬·컷(또는 에셋 종류) 폴더에 이름 규칙대로 복사한다. 앱 저장 폴더의 원본은 그대로 둔다(옮기면 앱 갤러리에서 사라진다).
  if (WORKDIR) {
    const rows = []; let had = 0;
    await oneAtATime(WORKDIR, () => {
    const have = new Map(readWorkList(WORKDIR).filter((x) => x["원본"]).map((x) => [x["원본"], path.join(WORKDIR, ...String(x["폴더"] || "").split("/"), x["파일"] || "")]));   // 끊긴 뒤 이어서 놓을 때 이미 놓은 그림은 건너뛴다
    for (const [k, j] of sentJobs.entries()) {
      const pl = placeOf(spec, j, WORKDIR);   // 보내기 전에 확인했다
      const dir = path.join(WORKDIR, pl.rel);
      fs.mkdirSync(dir, { recursive: true });   // 씬 · 컷 폴더 — 있으면 그대로
      for (const [t, i] of (groups[k] || []).entries()) {
        if (have.has(i.filepath)) { had++; keepOld(j.name || `job_${k + 1}`, have.get(i.filepath)); continue; }
        if (!fs.existsSync(i.filepath)) { log(`  못 옮김 — 원본이 없음: ${i.filepath}`); continue; }
        const name = placeName(WORKDIR, pl, "I", path.extname(i.filepath) || ".png", j.name);
        fs.copyFileSync(i.filepath, path.join(dir, name));
        placedFiles.set(j.name || `job_${k + 1}`, [...(placedFiles.get(j.name || `job_${k + 1}`) || []), path.join(dir, name)]);
        have.set(i.filepath, path.join(dir, name));   // 같은 실행에서 같은 그림을 두 번 놓지 않게
        rows.push({ 폴더: pl.rel, 파일: name, 작업: j.name || `job_${k + 1}`, 테이크: String.fromCharCode(65 + t), 모델: i.model || "", 원본: i.filepath, 카드: batches.find((x) => x.j === j)?.id || "",   // 나노바나나는 카드 칸에 묶음 번호
          씬: pl.scene || "", 컷: pl.cut || "", 범위: pl.range || "", 안: pl.version || "", "받은 시각": new Date().toISOString(), 프롬프트: takePrint(spec, j) });
        appendWorkList(WORKDIR, rows.slice(-1));   // 놓자마자 적는다 — 몰아서 적으면 도중에 꺼졌을 때 다시 돌려 또 놓는다
        log(`  ${pl.rel}/${name}`);
      }
    }
    });
    log(rows.length ? `그림 ${rows.length}장을 작업 폴더에 놓았다(앱 원본은 그대로) · 목록 ${path.relative(WORKDIR, path.join(layoutOf(WORKDIR).review, "목록.tsv"))} — 검수 뒤 OK 는 그 자리, 보류는 보류 폴더, 탈락은 지운다`
      : had ? `그림 ${had}장은 이미 놓여 있다 — 또 놓지 않았다` : "놓은 그림 없음");
    reportJobs();
    markDone();
    return;
  }
  // --save-to(작업 폴더 없이): 그 폴더로 복사한다 — <작업 이름>_A.png, _B … 같은 이름이 있으면 _2. 어느 파일이 어디서 왔는지는 _목록.tsv 에.
  if (SAVE_TO) {
    const safe = (s) => String(s || "job").replace(/[\\/:*?"<>|]+/g, "_").trim();
    fs.mkdirSync(SAVE_TO, { recursive: true });
    const rows = []; let had = 0;
    const list = path.join(SAVE_TO, "_목록.tsv");
    await oneAtATime(SAVE_TO, () => {
    const have = new Map((fs.existsSync(list) ? fs.readFileSync(list, "utf8") : "").split("\n").map((l) => l.split("\t")).filter((l) => l[3]).map((l) => [l[3], path.join(SAVE_TO, l[4] || "")]));
    for (const [k, j] of sentJobs.entries()) {
      for (const [t, i] of (groups[k] || []).entries()) {
        if (have.has(i.filepath)) { had++; keepOld(j.name || `job_${k + 1}`, path.resolve(have.get(i.filepath))); continue; }   // 끊긴 뒤 이어서 — 이미 복사한 그림
        if (!fs.existsSync(i.filepath)) { log(`  못 옮김 — 원본이 없음: ${i.filepath}`); continue; }
        const name = safe(j.name || `job_${k + 1}`), take = String.fromCharCode(65 + t), ext = path.extname(i.filepath) || ".png";
        let dest = path.join(SAVE_TO, `${name}_${take}${ext}`);
        for (let n = 2; fs.existsSync(dest); n++) dest = path.join(SAVE_TO, `${name}_${take}_${n}${ext}`);
        fs.copyFileSync(i.filepath, dest);
        placedFiles.set(j.name || `job_${k + 1}`, [...(placedFiles.get(j.name || `job_${k + 1}`) || []), path.resolve(dest)]);
        rows.push([j.name || `job_${k + 1}`, take, i.model || "", i.filepath, path.basename(dest)].join("\t"));
      }
    }
    if (rows.length) fs.appendFileSync(list, `${fs.existsSync(list) ? "" : "작업\t테이크\t모델\t원본\t파일\n"}${rows.join("\n")}\n`);
    });
    log(rows.length ? `그림 ${rows.length}장을 ${SAVE_TO} 로 복사했다(앱 원본은 그대로) · 목록 _목록.tsv` : had ? `그림 ${had}장은 이미 복사해 뒀다 — 또 복사하지 않았다` : "복사한 그림 없음");
  }
  reportJobs();
  markDone();
}

main().then(() => { if (STARTED) status({ t: "end", ok: !ANY_FAILED && !process.exitCode }); }).catch((e) => {
  stopStatus(whyStop(e));
  console.error(`멈춤: ${whyStop(e)}`);
  if (STARTED) status({ t: "end", ok: false });
  process.exitCode = 1;
});
