#!/usr/bin/env node
// 작업 페이지 — 작업 하나에 HTML 하나. <작업 폴더>/<작업 이름>.html 하나를 계속 고쳐 쓴다(사용자 10/20 "html 늘려 가면 피곤함 — 한 html 에서 목차").
// 목차: 한눈에(폴더마다 OK·보류·미정·새로) · 검수(컷마다 테이크 — OK·보류·탈락·메모) · 보낼 것(다음에 보낼 작업의 레퍼런스 그림) · 기록(회차마다 피드백) · 프롬프트.
// 검수는 로컬 서버 주소로 연다(--serve) — 저장을 누르면 그 자리에서 파일을 OK/·보류/·탈락/ 으로 옮기고 회차를 남긴다(JSON 내려받기 없음, 사용자 10/20).
// 서버는 작업마다 하나 — 이미 떠 있으면 그 주소를 다시 쓴다. 45분 동안 아무도 안 열면 스스로 꺼진다.
// 페이지를 파일로 열었을 때 서버가 떠 있으면 그 주소로 넘어가고, 꺼져 있으면 저장은 다운로드 폴더의 JSON 으로 받아 --apply 로 반영한다.
// 씬·컷 배치(사용자 10/21 — 보내기 스크립트가 _검수/목록.tsv 에 적은 작업): OK 는 컷 폴더 바로 아래 그대로, 보류는 그 안 보류/,
// 탈락은 지운다("다운받을 이유가 없음" — 우리 사본만 지우고 앱 원본은 앱에 남는다). 예전 판(폴더마다 _목록.tsv · OK/ · 탈락/)은
// 그대로 읽고 옮긴다(예전 저장본의 "NG" 는 탈락으로 읽는다).
// 받지 않은 영상(목록의 받기 "대기" — 사용자 10/30 "검수하려고 다 받다 보니 용량이 꽉 참"): 검수 서버가 앱 주소(/api/media/<task>)를
// 이어 주어 재생하고, 저장할 때 OK·보류만 그 자리로 받는다. 탈락은 받은 적이 없으니 지울 것도 없다(앱 원본은 앱 · 회사 보관소에 남는다).
//
//   node make-review.mjs <작업 폴더> [--title "작업 이름"] [--force]   → <작업 폴더>/<작업 이름>.html 을 다시 쓴다
//   node make-review.mjs <작업 폴더> --serve                         → 저장되는 주소(작업마다 하나). 꺼져 있으면 띄울 명령 한 줄을 알려 준다
//                                                                    (이 스크립트는 다른 프로그램을 실행하지 않는다 — 커넥터 통신 검사)
//   node make-review.mjs <작업 폴더> --sheets [all]                  → 에이전트가 볼 접촉 시트(0.5초 간격) ffmpeg 명령 — 볼 것(미정 · 보류)만,
//                                                                    all 이면 전부. 받지 않은 영상은 앱 주소에서 바로 읽고, 시트는 임시 폴더
//                                                                    한 곳(%TEMP%\freewill-review)에만 — 7일 지난 시트는 돌릴 때마다 지운다
//   node make-review.mjs <작업 폴더> --apply <저장본.json>              → (파일로 연 페이지의 저장본) 분류대로 옮김 · 회차 · 페이지 다시
//   node make-review.mjs [<작업 폴더>] --review on|off|status          → 검수를 켜고 끔(폴더를 주면 그 작업만, 안 주면 이 PC 사용자의 모든 작업)
//   node make-review.mjs [<작업 폴더>] --book on|off|status            → 프롬프트 북 OK 한 것만(on — OK 를 저장할 때마다 05_prompts 의
//                                                                    「<작업 이름> 프롬프트 북.html」을 사내 양식으로 — 이 스크립트는 05_prompts/review/북.json 을 쓰고 make-prompt-book --work 가 그린다)
//                                                                    / 만들지 않음(off)
//
// 폴더(11/9 새 틀): 01_assets/<종류> · 02_images/<씬>/<컷> · 03_video_draft/<씬>/<컷> · 04_video_final/<씬>/<컷> · 05_prompts(북 · 보낸 jobs) · 05_prompts/review(목록 ·
//       회차 · 설정 · 서버). 보류는 그 폴더 안 hold/. 예전 틀(_검수 · 씬/컷 폴더 · 보류/)과 그보다 앞선 종류 폴더 판(폴더마다 _목록.tsv · OK/ · 보류/ ·
//       탈락/)도 그대로 읽는다 — 틀은 아래 layoutOf 가 작업 폴더를 보고 정한다.
// 보낼 것: 보내기 스크립트가 jobs.json 의 "work" 로 <검수 폴더>/보낼것.json 을 남기면 그 레퍼런스를 그림으로 보여 준다
//          (사용자 10/20 "돌리기 전에 어떤 레퍼런스 쓸 건지 시각적으로").
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const USAGE = "쓰는 법: node make-review.mjs <작업 폴더> [--title \"작업 이름\"] [--force] | <작업 폴더> --serve | <작업 폴더> --board-json | <작업 폴더> --sheets [all] | " +
  "<작업 폴더> --apply <저장본.json> | [<작업 폴더>] --review on|off|status | [<작업 폴더>] --book on|off|status (폴더를 주면 그 작업만, 안 주면 이 PC 사용자의 모든 작업)";
const argv = process.argv.slice(2);
let work = "", title = "", applyFile = "", reviewArg = "", bookArg = "", sheets = "", force = false, serve = false, child = false, childPort = 0, boardJson = false;
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--title") title = argv[++i] || "";
  else if (argv[i] === "--sheets") sheets = argv[i + 1] === "all" ? (i++, "all") : "todo";
  else if (argv[i] === "--apply") applyFile = argv[++i] || "";
  else if (argv[i] === "--review") reviewArg = argv[++i] || "status";
  else if (argv[i] === "--book") bookArg = argv[++i] || "status";
  else if (argv[i] === "--force") force = true;
  else if (argv[i] === "--serve") serve = true;
  else if (argv[i] === "--board-json") boardJson = true;
  else if (argv[i] === "--server-child") child = true;
  else if (argv[i] === "--port") childPort = Number(argv[++i]) || 0;
  else if (argv[i] === "-h" || argv[i] === "--help") { console.log(USAGE); process.exit(0); }
  else if (!work) work = argv[i];
}
if (!((reviewArg || bookArg) && !work) && (!work || !fs.existsSync(work) || !fs.statSync(work).isDirectory())) { console.error(USAGE); process.exit(2); }
if (work) work = path.resolve(work);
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
const L = layoutOf(work || ".");
const REVIEW_DIR = L.review;
const HOLD = L.hold;   // 보류 폴더 이름 — 새 틀 hold, 예전 틀 보류 (상태 이름은 그대로 "보류")
const MASTER = L.old ? path.join(work, "_컷목록.tsv") : path.join(REVIEW_DIR, "컷목록.tsv");
const ROUNDS = path.join(REVIEW_DIR, "회차.json");
const PLAN = path.join(REVIEW_DIR, "보낼것.json");
const SERVER_FILE = path.join(REVIEW_DIR, "서버.json");
const WORK_SETTINGS = L.settings;
const WORK_LIST = path.join(REVIEW_DIR, "목록.tsv");   // 씬·컷 배치의 목록(보내기 스크립트가 쓴다)
const ME_SETTINGS = path.join(os.homedir(), ".freewill-studio", "settings.json");
const STATUSES = ["OK", "보류", "탈락"];
const VIDEO = /\.(mp4|mov|m4v|webm)$/i;
const MEDIA = /\.(png|jpe?g|webp|gif|svg|mp4|mov|m4v|webm)$/i;
const IDLE_MS = 45 * 60 * 1000;
const SD = process.env.FREEWILL_SD_URL || "http://127.0.0.1:3000";   // 시댄스 앱 — 받지 않은 영상은 여기서 읽는다
const SHEET_DIR = path.join(os.tmpdir(), "freewill-review");          // 접촉 시트는 여기 한 곳(7일 지나면 지움)
const TASK_ID = /^[A-Za-z0-9._-]+$/;

// 이 PC 의 검수 서버 주소 — 포트는 URL 이 숫자로만 받는다(글자를 이어 붙여 다른 곳을 가리키지 못하게)
function local(port, p = "") {
  const u = new URL("http://127.0.0.1:1/");
  u.port = String(port);
  return new URL(p, u).href;
}

// ---------- 읽기 ----------
const BOM = new RegExp("^" + String.fromCharCode(0xfeff));
const readText = (p) => fs.readFileSync(p, "utf8").replace(BOM, "");
const readJson = (p) => { try { return JSON.parse(readText(p)); } catch { return {}; } };
function readTsv(p) {
  const lines = readText(p).split(/\r?\n/).filter((l) => l.trim());
  const head = (lines.shift() || "").split("\t");
  return lines.map((l) => Object.fromEntries(l.split("\t").map((v, i) => [head[i] || `c${i}`, v])));
}
const rel = (p) => path.relative(work, p).split(path.sep).join("/");
// 씬·컷 배치인가 — 그러면 OK 는 제자리, 보류는 보류/, 탈락은 지운다
const isFlat = () => !L.old || fs.existsSync(WORK_LIST) || Boolean(readJson(WORK_SETTINGS).code);
// 지난 회차까지 정한 상태(마지막 것) — 씬·컷 배치에선 OK 와 미정이 같은 자리라 기록으로 가른다
function decidedStatus() {
  const m = new Map();
  for (const r of readRounds()) for (const [k, v] of Object.entries(r.takes || {})) m.set(k, v?.status || "");
  return m;
}

// 작업 이름 = 페이지 파일 이름. 한 번 정하면 작업 설정(05_prompts/review/settings.json · 예전 틀 _작업설정.json)에 남겨 다음에도 같은 파일을 고친다.
function workTitle() {
  const saved = work ? readJson(WORK_SETTINGS).title : "";
  const t = (title || saved || path.basename(work || "")).replace(/[\\/:*?"<>|]/g, " ").trim() || "작업";
  if (work && title && title !== saved) fs.mkdirSync(path.dirname(WORK_SETTINGS), { recursive: true });
  if (work && title && title !== saved) fs.writeFileSync(WORK_SETTINGS, JSON.stringify({ ...readJson(WORK_SETTINGS), title: t }, null, 2));
  return t;
}

// 지금 그 파일이 어디 있는지 — 받은 자리(미정) · OK/ · 보류/ · 탈락/ (예전 판의 _후보/<폴더>/ 도 탈락으로 본다)
function locate(folder, file, decided = null) {
  const base = path.join(work, folder);
  const here = decided && decided.get(`${folder}/${file}`) === "OK" ? "OK" : "";
  const spots = [[path.join(base, file), here], [path.join(base, "OK", file), "OK"], [path.join(base, HOLD, file), "보류"],
    [path.join(base, "탈락", file), "탈락"], [path.join(work, "_후보", folder, file), "탈락"]];
  const hit = spots.find(([p]) => fs.existsSync(p));
  return hit ? { abs: hit[0], status: hit[1] } : null;
}

// _목록.tsv 가 있는 폴더 — 01_에셋/인물 처럼 종류별 하위 폴더까지(OK/·보류/·탈락/ 과 _로 시작하는 폴더는 건너뜀)
function listFolders(dir = work, depth = 0, out = []) {
  if (depth > 4) return out;
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith("_") || d.name.startsWith(".") || STATUSES.includes(d.name) || d.name === "hold") continue;
    const p = path.join(dir, d.name);
    if (fs.existsSync(path.join(p, "_목록.tsv"))) out.push(rel(p));
    listFolders(p, depth + 1, out);
  }
  return out.sort();
}

function scan() {
  const takes = [];
  const dec = isFlat() ? decidedStatus() : null;
  // 씬·컷 배치 — 목록 한 곳(_검수/목록.tsv)
  if (fs.existsSync(WORK_LIST)) {
    const seen = new Set();
    for (const r of readTsv(WORK_LIST)) {
      const folder = r["폴더"], file = r["파일"];
      if (!folder || !file || seen.has(`${folder}/${file}`)) continue;
      seen.add(`${folder}/${file}`);
      const base = { key: `${folder}/${file}`, folder, cut: r["작업"] || file, take: r["테이크"] || "", card: r["카드"] || "", task: r["task"] || "",
        model: r["모델"] || "", file, video: VIDEO.test(file), range: r["범위"] || "", version: r["안"] || "", res: r["해상도"] || "", prompt: r["프롬프트"] || "",
        at: r["받은 시각"] || "" };
      const where = locate(folder, file, dec);
      if (where) { takes.push({ ...base, abs: where.abs, status: where.status }); continue; }
      // 받지 않은 영상 — 앱 주소로 본다. 탈락으로 고른 것은 받을 일이 없어 목록에서 뺀다. 받은 뒤 없어진 것(사람이 지움)도 뺀다
      const d = dec?.get(base.key) || "";
      if (r["받기"] !== "대기" || !TASK_ID.test(base.task) || d === "탈락") continue;   // 탈락으로 지웠거나 사람이 옮김
      takes.push({ ...base, abs: path.join(work, folder, ...(d === "보류" ? [HOLD] : []), file), status: d, remote: true });
    }
  }
  for (const folder of listFolders()) {
    const seen = new Set();
    for (const r of readTsv(path.join(work, folder, "_목록.tsv"))) {
      const file = r["파일"];
      if (!file || seen.has(file)) continue;
      seen.add(file);
      const where = locate(folder, file, dec);
      if (!where) continue;   // 사람이 지웠거나 다른 데로 옮김
      takes.push({ key: `${folder}/${file}`, folder, cut: r["작업"] || file, take: r["테이크"] || "", card: r["카드"] || "", task: r["task"] || "",
        model: r["모델"] || "", file, abs: where.abs, status: where.status, video: VIDEO.test(file) });
    }
  }
  return takes;
}

// 폴더 이름을 사람 말로 — 02_images/S010/C0010 → 이미지 · S010 · C0010, 01_assets/character → 에셋 · 인물, (예전 틀) 01_에셋/인물 → 에셋 · 인물, S010/C0010 → S010 · C0010
const LABEL = { assets: "에셋", images: "이미지", video_draft: "초안 영상", video_final: "본편 영상", prompts: "프롬프트", source: "원본",
  character: "인물", location: "로케이션", prop: "프랍", reference: "참고" };
const folderLabel = (f) => f.split("/").map((s) => { const b = s.replace(/^\d+_/, ""); return LABEL[b] || b.replace(/_/g, " "); }).join(" · ");
// 씬 · 컷 결과 폴더인가(에셋이 아니라) — 새 틀 02_images/S010/C0010 · 03_video_draft/S010/C0010 …, 예전 틀 S010/C0010
const isCutFolder = (f) => /(^|\/)S\d{3}(\/|$)/.test(String(f));
// 북에서 한 컷으로 묶을 자리 — 새 틀의 본편(04_video_final/S010/C0010)은 초안(03_video_draft/S010/C0010)과 같은 컷 칸에(예전 틀은 같은 컷 폴더라 그대로)
const unitOf = (f) => (L.old ? f : String(f).replace(/^04_video_final\//, "03_video_draft/"));
// 00_ 로 시작하는 폴더(원본 · 비교 영상)는 보기만 — 고를 것(OK · 보류 · 탈락)이 아니라 '볼 것'에 세지 않는다(10/22 "검수판이 엉망")
const viewOnly = (folder) => /^00_/.test(String(folder).split("/")[0]);
// 테이크 이름 — 씬·컷 배치는 파일 번호(I003 · V001_480), 에셋은 파일 끝 글자(hero_C → C — 묶음마다 A 부터 다시 세는 테이크 대신), 예전 판은 A · B
const takeLabel = (t) => (/_([IV]\d{3}(?:_[0-9A-Za-z]+)?)\.[^.]+$/.exec(t.file) || /_([A-Z](?:_\d+)?)\.[^.]+$/.exec(t.file) || [])[1] || t.take || t.file;
// 본편 꼬리 — 초안(_480)에서 card.final 로 올린 영상(send-to-seedance --save-final 이 붙인다: 1080p → _1080 · 4K → _4k)
const FINAL_TAIL = /_(1080|4k)\.[^.]+$/i;

// 판 지문 — 프롬프트 글(공백 정리) · 주요 설정 · 레퍼런스 파일 이름. 보내기 스크립트가 목록의 '프롬프트' 칸에 같은 식으로 적는다(jobs.json 원문 기준, 11/2)
const PRINT_KEYS = ["model", "mode", "ratio", "aspect", "duration", "resolution", "quality"];
const takePrint = (spec, j) => crypto.createHash("sha256").update(JSON.stringify([
  String(j.prompt ?? "").replace(/\s+/g, " ").trim(),
  ...PRINT_KEYS.map((k) => String(j[k] ?? spec.defaults?.[k] ?? "")),
  (j.refs || []).map((r) => path.basename(String(typeof r === "string" ? r : r?.path || r?.asset || "")).toLowerCase()),
])).digest("hex").slice(0, 12);
// 11/2 낮 판이 남긴 지문(프롬프트 글만) — 그때 받은 줄도 찾게
const promptOnly = (p) => crypto.createHash("sha256").update(String(p ?? "").replace(/\s+/g, " ").trim()).digest("hex").slice(0, 12);
// 보낸 jobs.json 들(05_prompts · 예전 틀 05_프롬프트, 파일 시각 순) — 작업 이름 → 프롬프트·설정(마지막에 보낸 것).
// byKey 는 '작업 이름#판 지문' → 그 판 — 같은 이름으로 고쳐 다시 보낸 판마다(11/2 "같은 컷 OK 여러 개면?").
// 이름 없는 작업은 보내기 스크립트처럼 프롬프트 있는 작업 순번으로 job_N
function readPrompts() {
  const map = new Map();
  map.byKey = new Map();
  map.missing = new Map();
  map.ambiguous = new Set();
  const dir = L.prompts;
  if (!fs.existsSync(dir)) return map;
  const files = fs.readdirSync(dir).filter((n) => /\.json$/i.test(n)).map((n) => ({ n, t: fs.statSync(path.join(dir, n)).mtimeMs }))
    .sort((a, b) => a.t - b.t || a.n.localeCompare(b.n)).map((x) => x.n);
  for (const f of files) {
    try {
      const spec = JSON.parse(readText(path.join(dir, f)));
      (spec.jobs || []).filter((j) => j && String(j.prompt || "").trim()).forEach((j, i) => {
        const name = j.name || `job_${i + 1}`;
        const print = takePrint(spec, j);
        const p = map.byKey.get(`${name}#${print}`) || { name, print, prompt: String(j.prompt), file: f,
          model: j.model ?? spec.defaults?.model ?? "", mode: j.mode ?? spec.defaults?.mode ?? "",
          duration: j.duration ?? spec.defaults?.duration ?? "", ratio: j.ratio ?? j.aspect ?? spec.defaults?.ratio ?? spec.defaults?.aspect ?? "",
          refs: (j.refs || []).map((r) => (typeof r === "string" ? r : r?.path || r?.asset || "")).filter(Boolean),
          elements: [...new Set([...String(j.prompt).matchAll(/@\{([^}\n]+)\}/g)].map((m) => m[1].trim()))] };
        map.set(name, p);
        map.byKey.set(`${name}#${print}`, p);
        // 11/2 낮 판 지문(글만) — 같은 글을 설정만 바꾼 판이 둘이면 어느 판인지 모르니 잇지 않는다
        const legacy = `${name}#${promptOnly(j.prompt)}`;
        if (map.ambiguous.has(legacy)) return;
        if (map.byKey.has(legacy) && map.byKey.get(legacy) !== p) { map.byKey.delete(legacy); map.ambiguous.add(legacy); }
        else map.byKey.set(legacy, p);
      });
    } catch {}
  }
  return map;
}
// 이 테이크를 만든 판 — 지문이 없는 예전 줄은 그 작업 이름으로 마지막에 보낸 것. 지문은 있는데 그 판 사본이 프롬프트 폴더에 없으면
// '사본 없음'(마지막 것을 말없이 대신 붙이지 않는다 — 11/2 검수)
const NO_COPY = `이 결과를 만든 프롬프트 사본이 ${path.basename(L.prompts)} 에 없다`;
const promptFor = (prompts, t) => {
  if (!t.prompt) return prompts.get(t.cut);
  const key = `${t.cut}#${t.prompt}`;
  if (prompts.byKey.has(key)) return prompts.byKey.get(key);
  if (!prompts.missing.has(key)) {
    const why = prompts.ambiguous.has(key) ? "같은 글을 설정만 바꿔 보낸 판이 둘이라 이 결과의 판을 가릴 수 없다(11/2 낮 기록)" : NO_COPY;
    prompts.missing.set(key, { name: t.cut, print: t.prompt, missing: true, why, prompt: "", refs: [], elements: [] });
  }
  return prompts.missing.get(key);
};
// 한 컷(작업)의 판들 — 검수 페이지와 북이 같게 묶고 같은 번호를 붙인다(11/2 재검수). ver = 판 지문(지문 없는 예전 줄은 "").
// 판 순서는 그 판 결과를 처음 받은 시각(목록의 '받은 시각' — 파일 시각과 무관), 예전 결과는 맨 앞. 번호는 그 컷의 모든 테이크로 센다(OK 만이 아니라)
function versionsOf(prompts, list) {
  const verOf = (t) => (t.prompt ? promptFor(prompts, t).print : "");
  // 판마다 처음 받은 때 — 목록 전체(탈락으로 지운 줄까지)에서 [시각, 목록 차례]. 시각이 없거나 못 읽으면 맨 뒤, 같으면 목록 차례
  if (!prompts.seen) {
    prompts.seen = new Map();
    if (fs.existsSync(WORK_LIST)) readTsv(WORK_LIST).forEach((r, i) => {
      const t = { cut: r["작업"] || r["파일"], prompt: r["프롬프트"] || "" };
      const k = `${t.cut}\n${verOf(t)}`, ms = Date.parse(r["받은 시각"] || ""), at = [Number.isNaN(ms) ? Infinity : ms, i];
      const o = prompts.seen.get(k);
      if (!o || at[0] < o[0] || (at[0] === o[0] && at[1] < o[1])) prompts.seen.set(k, at);
    });
  }
  const pos = (v) => prompts.seen.get(`${list[0]?.cut}\n${v}`) || [Infinity, Infinity];
  const cmp = (x, y) => (x === y ? 0 : x < y ? -1 : 1);
  const vers = [...new Set(list.map(verOf))].sort((a, b) => (!a ? -1 : !b ? 1 : cmp(pos(a)[0], pos(b)[0]) || cmp(pos(a)[1], pos(b)[1])));
  const hashed = vers.filter(Boolean);
  const tag = (v) => (vers.length < 2 ? "" : v ? `프롬프트 ${hashed.indexOf(v) + 1}` : "예전 결과");
  const promptOf = (v) => (v ? promptFor(prompts, list.find((t) => verOf(t) === v)) : prompts.get(list[0]?.cut));
  return { verOf, vers, tag, promptOf };
}
// 채팅 안 보드(board/server.mjs)가 읽는 모델 — 읽기만 한다(파일 · 회차 · 설정을 바꾸지 않음). 고른 결과는 보드가 저장본으로 만들어 --apply 로 넣는다.
// 테이크마다 key(저장본 키) · 폴더 · 씬 · 컷 · 테이크 이름 · 상태 · 새로 · 받은 시각 · 만든 프롬프트(판 지문으로 찾은 것).
function boardModel() {
  const scanned = scan().filter((t) => !viewOnly(t.folder) && t.status !== "탈락");
  const prompts = readPrompts();
  const rounds = readRounds();
  const before = new Set(rounds.length ? rounds[rounds.length - 1].keys || [] : []);
  const takes = scanned.map((t) => {
    const p = promptFor(prompts, t);
    const at = Date.parse(t.at || "") || (!t.remote && fs.existsSync(t.abs) ? Math.round(fs.statSync(t.abs).mtimeMs) : 0);
    return { key: t.key, folder: t.folder, label: folderLabel(t.folder), scene: /(?:^|\/)(S\d{3})(?:\/|$)/.exec(t.folder)?.[1] || "",
      cutNo: /(?:^|\/)(C\d{4})(?:\/|$)/.exec(t.folder)?.[1] || "", job: t.cut, take: takeLabel(t), file: t.file, abs: t.abs, status: t.status,
      video: !!t.video, remote: !!t.remote, task: t.task || "", at, res: t.res || "", model: t.model || "", version: t.version || "",
      isNew: rounds.length > 0 && !before.has(t.key),
      prompt: !p ? null : p.missing ? { why: p.why } : { text: p.prompt, model: p.model, mode: p.mode, duration: p.duration, ratio: p.ratio, refs: p.refs, file: p.file } };
  });
  return { work, name: path.basename(work), title: readJson(WORK_SETTINGS).title || path.basename(work), round: rounds.length + 1,
    flat: isFlat(), hold: HOLD, sd: SD, takes };
}
const OLD_NOTE = "받은 기록에 판 지문이 없는 예전 결과 — 이 이름으로 마지막에 보낸 프롬프트를 붙임(다를 수 있음)";

// 지난 검수 회차 — 저장할 때마다 하나씩 쌓인다. 회차 기록이 없던 예전 판은 _컷목록.tsv 를 1차로 읽는다.
// 회차 = { n, at, file(저장본 이름), keys(그때 있던 테이크), takes{키:{status, memo}}, cuts{컷:메모} }
function readRounds() {
  const r = readJson(ROUNDS);
  if (Array.isArray(r.rounds)) return r.rounds;
  if (!fs.existsSync(MASTER)) return [];
  const takes = {}, cuts = {}, keys = [];
  for (const row of readTsv(MASTER)) {
    const key = `${row["폴더"]}/${path.basename(row["파일"] || "")}`;
    keys.push(key);
    takes[key] = { status: row["상태"] === "미정" ? "" : row["상태"] || "", memo: row["메모"] || "" };
    if (row["컷 메모"]) cuts[`${row["폴더"]}/${row["컷"]}`] = row["컷 메모"];
  }
  return [{ n: 1, at: fs.statSync(MASTER).mtime.toISOString(), file: "_컷목록.tsv", keys, takes, cuts }];
}

// 검수 화면을 쓸지 — 사용자가 처음 한 번 고른 것(10/22 "극 초반부에 물어보기 — 검수를 안 하는 사람도 있다")을 기억한다.
// 작업 폴더의 작업 설정(05_prompts/review/settings.json · 예전 틀 _작업설정.json)이 먼저, 없으면 이 PC 사용자의 ~/.freewill-studio/settings.json. 둘 다 없으면 아직 안 정한 것 —
// 켬으로 치되 에이전트가 사용자에게 물어 남기게 알린다.
const ASK_REVIEW = "검수 화면을 쓸지 아직 안 정함 — 이 대화에서 아직 안 물었으면 한 번 묻는다(이미 물었는데 답이 없었으면 다시 묻지 않고 이번만 켬) (\"결과를 검수 화면에서 볼까요? 늘 쓰기 / 안 쓰기\") → " +
  "freewill_prefs(set: review)(그 도구가 없으면 make-review --review on|off) 로 남기면 다음부터 묻지 않는다";
// 프롬프트 북도 같은 식으로 처음 한 번 고른다(10/22 "프롬프트북이랑 검수 둘다 처음에 선택") — OK 한 것만 / 만들지 않음
// (11/2 "'넘길 때만' 말이 애매함 — 만들지 않음 vs OK 한 것만이면 됨, 모든 프롬프트 저장은 필요 없음")
const ASK_BOOK = "프롬프트 북을 아직 안 정함 — 이 대화에서 아직 안 물었으면 한 번 묻는다(이미 물었으면 다시 묻지 않고 이번엔 끔) (\"프롬프트 북(사내 양식 HTML)을 만들까요? " +
  "OK 한 것만 — OK 를 저장할 때마다 그 컷의 프롬프트·설정·결과를 채움 / 만들지 않음\") → freewill_prefs(set: book)(그 도구가 없으면 make-review --book on|off) 로 남기면 다음부터 묻지 않는다";
function userChoice(w, key) {
  const here = w ? readJson(layoutOf(w).settings)[key] : undefined;
  const mine = readJson(ME_SETTINGS)[key];
  if (typeof here === "boolean") return { on: here, from: `이 작업 설정(${path.relative(w, layoutOf(w).settings)})` };
  if (typeof mine === "boolean") return { on: mine, from: "이 PC 사용자 설정(~/.freewill-studio/settings.json)" };
  return { on: key === "review", from: "아직 안 정함", unset: true };   // 검수는 켬으로, 북은 끔(만들지 않음)으로 친다
}
const reviewSetting = (w) => userChoice(w, "review");
const bookSetting = (w) => userChoice(w, "book");
function setChoice(w, key, on) {
  const file = w ? layoutOf(w).settings : ME_SETTINGS;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ ...readJson(file), [key]: on, [`${key}_set_at`]: new Date().toISOString() }, null, 2));
  return file;
}

// ---------- 적용 ----------
// 열려 있는 파일(재생 중인 영상)이 있으면 Windows 는 옮기기를 막는다 — 잠깐씩 기다리며 다시, 끝내 안 되면 그대로 두고 알린다(복사본을 남기지 않는다)
function moveFile(from, to) {
  for (let i = 0; i < 6; i++) {
    try { fs.renameSync(from, to); return true; } catch (e) {
      if (e.code === "EXDEV") { fs.copyFileSync(from, to); fs.rmSync(from, { force: true }); return true; }
      const until = Date.now() + 150 * (i + 1);
      while (Date.now() < until) { /* 잠깐 */ }
    }
  }
  return false;
}

function removeFile(p) {
  for (let i = 0; i < 6; i++) {
    try { fs.rmSync(p, { force: true }); if (!fs.existsSync(p)) return true; } catch {}
    const until = Date.now() + 150 * (i + 1);
    while (Date.now() < until) { /* 잠깐 */ }
  }
  return false;
}

// 받지 않은 영상을 앱에서 받아 그 자리에 — 다 받은 뒤에만 이름을 붙인다(도중에 끊기면 반쪽 파일이 남지 않게). 실패하면 이유를 던진다
async function fetchTake(t, target) {
  const signal = AbortSignal.timeout(10 * 60 * 1000);   // 받는 동안 전체 — 멈춰 버리면 저장이 끝나지 않으니
  let r;
  try { r = await fetch(`${SD}/api/media/${encodeURIComponent(t.task)}?ext=${encodeURIComponent(path.extname(t.file))}`, { signal }); }
  catch (e) { throw new Error(`앱에 닿지 않음(${e.cause?.code || e.name}) — 시댄스 앱이 켜져 있는지 보고 다시 저장`); }
  if (!r.ok || !r.body) { await r.body?.cancel().catch(() => {}); throw new Error(`앱이 영상을 안 줌(HTTP ${r.status}) — 시댄스 앱이 켜져 있는지 보고 다시 저장`); }
  const want = Number(r.headers.get("content-length")) || 0;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const part = `${target}.part`;
  const fd = fs.openSync(part, "w");
  let got = 0;
  try {
    const reader = r.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      fs.writeSync(fd, value);
      got += value.length;
    }
  } catch (e) { fs.closeSync(fd); fs.rmSync(part, { force: true }); throw new Error(`받다가 끊김 — ${e.message}`); }
  fs.closeSync(fd);
  if (!got || (want && got !== want)) { fs.rmSync(part, { force: true }); throw new Error(`받은 크기가 다름(${got}/${want})`); }
  fs.renameSync(part, target);
}
// 목록의 받기 "대기" → "받음" — 받은 뒤 사람이 지우면 다시 받지 않게
function markReceived(keys) {
  if (!keys.length || !fs.existsSync(WORK_LIST)) return;
  const lines = readText(WORK_LIST).split(/\r?\n/);
  const head = lines[0].split("\t");
  const [fi, ni, gi] = ["폴더", "파일", "받기"].map((h) => head.indexOf(h));
  if (gi < 0) return;
  const want = new Set(keys);
  const out = lines.map((l, i) => {
    if (!i || !l.trim()) return l;
    const c = l.split("\t");
    if (c[gi] !== "대기" || !want.has(`${c[fi]}/${c[ni]}`)) return l;
    c[gi] = "받음";
    return c.join("\t");
  });
  fs.writeFileSync(WORK_LIST, out.join("\n"));
}

async function apply(saved, savedName) {
  const flat = isFlat();
  const takes = scan();
  const byKey = new Map(takes.map((t) => [t.key, t]));
  const live = takes.filter((t) => !viewOnly(t.folder)).map((t) => t.key);   // 저장 전에 폴더에 있던 테이크(이번에 지운 탈락도 포함)
  const moved = [], stuck = [], failed = [], received = [], okCards = [], roundTakes = {};
  for (const [key, d] of Object.entries(saved.takes || {})) {
    const t = byKey.get(key);
    if (!t || viewOnly(t.folder)) continue;
    const raw = d?.status === "NG" ? "탈락" : d?.status;   // 예전 저장본
    const status = STATUSES.includes(raw) ? raw : "";
    if (t.remote) {
      // 받지 않은 영상 — OK · 보류만 이제 받는다. 탈락 · 미정은 받지 않는다. 못 받으면 고른 것은 남기고 다음 저장 때 다시
      t.status = status;
      if (status === "OK" || status === "보류") {
        const target = path.join(work, t.folder, ...(status === "보류" ? [HOLD] : []), t.file);
        try { await fetchTake(t, target); moved.push(`${status}(받음) ← ${key}`); received.push(key); t.abs = target; t.remote = false; }
        catch (e) { failed.push(`${key} — ${e.message}`); }
      }
    } else if (flat && status === "탈락") {
      // 탈락은 지운다 — 우리 사본만(앱 원본은 앱에 남는다). 열려 있으면 못 지우고 알린다
      if (removeFile(t.abs)) { moved.push(`탈락(지움) ← ${key}`); t.status = "탈락"; }
      else stuck.push(key);
    } else {
      // 씬 · 컷 배치(새 틀 · 예전 틀): OK · 미정은 그 컷 폴더 바로 아래, 보류는 hold/(예전 틀 보류/) — 그보다 앞선 판: 상태 이름 폴더
      const target = flat ? path.join(work, t.folder, ...(status === "보류" ? [HOLD] : []), t.file)
        : status ? path.join(work, t.folder, status, t.file) : path.join(work, t.folder, t.file);
      if (path.resolve(target) !== path.resolve(t.abs)) {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        if (moveFile(t.abs, target)) { moved.push(`${status || "미정"} ← ${key}`); t.abs = target; t.status = status; }
        else stuck.push(key);
      } else t.status = status;
    }
    // 같은 묶음에 OK 가 있어 페이지가 '고르지 않음'으로 탈락시킨 것(auto) — 메모가 없으면 이유를 남긴다
    const memo = String(d?.memo || "").trim() || (d?.auto && status === "탈락" ? "고르지 않음 — 같은 묶음에 OK" : "");
    if (status || memo) roundTakes[key] = { status: t.status, memo };
    if (t.status === "OK" && t.card) okCards.push(t.card);
  }
  markReceived(received);
  // 이번 회차를 쌓는다 — 같은 저장본을 또 적용하거나(저장 시각), 바로 앞 회차와 고른 것 · 메모가 똑같으면(저장을 연달아 누름 —
  // 10/22 0.3초 사이 세 번 들어가 같은 회차가 셋 생김) 회차를 늘리지 않는다
  const rounds = readRounds();
  const cuts = Object.fromEntries(Object.entries(saved.cuts || {}).map(([k, v]) => [k, String(v || "").trim()]).filter(([, v]) => v));
  // 바뀐 게 없나 — 저장 전에 있던 테이크마다 상태가 앞 회차와 같고 새로 적은 메모가 없으면(예전에 지운 탈락은 목록에 없어 안 본다)
  const last = rounds[rounds.length - 1];
  const sameTake = (a, b) => (a?.status || "") === (b?.status || "") && (!b?.memo || b.memo === a?.memo);
  const unchanged = last && live.every((k) => sameTake(last.takes?.[k], roundTakes[k])) &&
    Object.entries(cuts).every(([k, v]) => last.cuts?.[k] === v);
  const dup = rounds.find((r) => (saved.saved_at ? r.at === saved.saved_at : r.file === savedName)) || (unchanged ? last : null);
  if (!dup) {
    rounds.push({ n: rounds.length + 1, at: saved.saved_at || new Date().toISOString(), file: savedName, keys: takes.filter((t) => !viewOnly(t.folder)).map((t) => t.key), takes: roundTakes, cuts });
    fs.mkdirSync(REVIEW_DIR, { recursive: true });
    fs.writeFileSync(ROUNDS, JSON.stringify({ rounds }, null, 1));
  }
  // _컷목록.tsv 의 메모는 회차를 통틀어 가장 최근에 적은 것
  const latest = (pick) => [...rounds].reverse().map(pick).find(Boolean) || "";
  const rows = takes.map((t) => [t.folder, t.cut, t.take, t.status || "미정", rel(t.abs), t.card, t.task,
    latest((r) => r.takes?.[t.key]?.memo).replace(/\s+/g, " "), latest((r) => r.cuts?.[`${t.folder}/${t.cut}`]).replace(/\s+/g, " ")].join("\t"));
  fs.writeFileSync(MASTER, `폴더\t컷\t테이크\t상태\t파일\t카드\ttask\t메모\t컷 메모\n${rows.join("\n")}\n`);
  return { moved, stuck, failed, okCards, takes, round: dup ? dup.n : rounds.length, dup: !!dup };
}

// OK 영상 카드 — 앱에서도 채택(★). 인자는 JSON 파일로(Windows PowerShell 은 명령줄의 큰따옴표를 깨뜨린다)
function starHints(okCards) {
  return okCards.map((id, i) => {
    const argFile = path.join(REVIEW_DIR, `_star_${i + 1}.json`);
    fs.writeFileSync(argFile, JSON.stringify({ id, on: true }));
    return `node send-to-seedance.mjs --do card.star "@${argFile}"`;
  });
}

// ---------- 그리기 ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const when = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// 그림·영상 주소 — 서버로 열면 /f/…(작업 폴더 안) · /r/…(보낼 것의 바깥 레퍼런스), 파일로 열면 상대 경로 · file 주소
function mediaUrl(abs, served) {
  const inside = !path.relative(work, abs).startsWith("..") && !path.isAbsolute(path.relative(work, abs));
  if (served) return inside ? `/f/${rel(abs).split("/").map(encodeURIComponent).join("/")}` : `/r/${Buffer.from(abs).toString("base64url")}`;
  return inside ? rel(abs).split("/").map(encodeURIComponent).join("/") : pathToFileURL(abs).href;
}
// 테이크 주소 — 받지 않은 영상은 앱에서: 서버로 열면 /m/<task>(검수 서버가 이어 줌), 파일로 열면 앱 주소 그대로
function takeUrl(t, served) {
  if (!t.remote) return mediaUrl(t.abs, served);
  const q = `?ext=${encodeURIComponent(path.extname(t.file))}`;
  return served ? `/m/${encodeURIComponent(t.task)}${q}` : `${SD}/api/media/${encodeURIComponent(t.task)}${q}`;
}

// 보낼 것 — 엘리먼트 @{이름} 은 작업 폴더의 에셋(_목록.tsv 의 작업 이름이 같은 것, OK 먼저)으로 그림을 찾는다
function elementPicture(takes, name) {
  const mine = takes.filter((t) => t.cut === name && !t.video && t.status !== "탈락");
  return (mine.find((t) => t.status === "OK") || mine[0])?.abs || "";
}

function render(served) {
  const pageTitle = workTitle();
  const scanned = scan();
  const takes = scanned.filter((t) => !viewOnly(t.folder));
  const views = scanned.filter((t) => viewOnly(t.folder));
  const prompts = readPrompts();
  const rounds = readRounds();
  const plan = readJson(PLAN);
  const round = rounds.length + 1;                       // 지금 하는 회차
  const before = new Set(rounds.length ? rounds[rounds.length - 1].keys || [] : []);
  const isNew = (t) => rounds.length > 0 && !before.has(t.key);
  const folders = [...new Set(takes.map((t) => t.folder))];
  const fid = (f) => `f${folders.indexOf(f)}`;

  // 한눈에 — 폴더마다 무엇이 몇 개, 지금 볼 것이 어디 있는지
  // OK 가 있는 묶음의 미정 테이크는 '고르지 않음'(페이지가 탈락으로 표시, 저장하면 정리) — 볼 것에 세지 않는다.
  // 새로 받은 테이크는 빼고(다시 만든 판을 보기도 전에 정리하지 않게)
  const okGroups = new Set(takes.filter((t) => t.status === "OK").map((t) => `${t.folder}/${t.cut}`));
  const unpicked = (t) => !t.status && !isNew(t) && okGroups.has(`${t.folder}/${t.cut}`);
  const counts = (list) => ({ OK: list.filter((t) => t.status === "OK").length, 보류: list.filter((t) => t.status === "보류").length,
    탈락: list.filter((t) => t.status === "탈락").length, 미정: list.filter((t) => !t.status && !unpicked(t)).length, 새로: list.filter(isNew).length,
    고르지않음: list.filter(unpicked).length });
  const overview = folders.map((f) => {
    const c = counts(takes.filter((t) => t.folder === f));
    const todo = c.새로 + c.미정 + c.보류;
    return `<tr><td><a href="#${fid(f)}">${esc(folderLabel(f))}</a><span class="path">${esc(f)}</span></td><td class="ok">${c.OK}</td><td class="hold">${c.보류}</td>` +
      `<td>${c.미정}</td><td class="new">${c.새로 || ""}</td><td class="drop">${c.탈락}${c.고르지않음 ? ` <span class="path">+고르지 않음 ${c.고르지않음}</span>` : ""}</td>` +
      `<td>${todo ? `<b>볼 것 ${todo}</b>` : c.고르지않음 ? "저장하면 끝" : "끝"}</td></tr>`;
  }).join("") + [...new Set(views.map((t) => t.folder))].map((f) =>
    `<tr><td><a href="#보기만">${esc(folderLabel(f))}</a><span class="path">${esc(f)}</span></td><td colspan="5" class="path">보기만 ${views.filter((t) => t.folder === f).length}개</td><td></td></tr>`).join("");

  // 검수 — 컷마다 테이크, 지난 피드백은 읽기 전용으로
  const takeHist = (key) => rounds.filter((r) => r.takes?.[key]?.memo).map((r) =>
    `<div class="hist"><b>${r.n}차 · ${esc(when(r.at))}</b> ${esc(r.takes[key].status || "미정")} — ${esc(r.takes[key].memo)}</div>`).join("");
  const cutHist = (ckey, mine) => rounds.filter((r) => r.cuts?.[ckey]).map((r) => {
    const after = mine.filter((t) => !(r.keys || []).includes(t.key)).map((t) => t.take || t.file);
    return `<div class="past"><b>${r.n}차 피드백 · ${esc(when(r.at))}</b> ${esc(r.cuts[ckey])} <span class="${after.length ? "done" : "todo"}">${
      after.length ? `→ 그 뒤 새 테이크 ${esc(after.join(" · "))}` : "→ 아직 새 테이크 없음"}</span></div>`;
  }).join("");
  const review = folders.map((folder) => {
    const cuts = [...new Set(takes.filter((t) => t.folder === folder).map((t) => t.cut))];
    return `<section class="folder" id="${fid(folder)}"><h3>${esc(folderLabel(folder))}<span class="path">${esc(folder)}</span></h3>${cuts.map((cut) => {
      const mine = takes.filter((t) => t.folder === folder && t.cut === cut).sort((a, b) => a.take.localeCompare(b.take));
      const p = prompts.get(cut);
      const ver = versionsOf(prompts, mine);   // 고쳐 다시 보냈으면 판마다 — 북과 같은 묶음 · 번호
      const ckey = `${folder}/${cut}`;
      const fresh = mine.filter(isNew).length;
      return `<article class="cut" data-cut="${esc(ckey)}">
<div class="cut-head"><h4>${esc(cut)}</h4>${p ? `<span class="chip">${esc([p.model, p.mode].filter(Boolean).join(" · "))}</span>` : ""}<span class="chip">${mine.length}개</span>${fresh ? `<span class="chip new">새 테이크 ${fresh}</span>` : ""}</div>
${cutHist(ckey, mine)}
<div class="takes">${mine.map((t) => `<div class="take" data-key="${esc(t.key)}" data-status="${esc(t.status)}" data-new="${isNew(t) ? 1 : ""}">
${t.video ? `<video src="${takeUrl(t, served)}" preload="metadata" muted playsinline></video>` : `<img src="${takeUrl(t, served)}" alt="${esc(t.key)}" loading="lazy">`}
<div class="tf"><b>${esc(takeLabel(t))}${isNew(t) ? `<span class="newb">새로</span>` : ""}${t.version ? ` <span class="chip">${esc(t.version)}안</span>` : ""}${t.range ? ` <span class="chip">${esc(t.range)}</span>` : ""}${t.remote ? ` <span class="chip" title="아직 받지 않음 — 저장할 때 OK·보류만 받는다">앱</span>` : ""}</b><span class="seg">${STATUSES.map((s) => `<button type="button" data-s="${s}">${s}</button>`).join("")}</span></div>
${takeHist(t.key)}<textarea class="memo" placeholder="${round > 1 ? `${round}차 메모` : "이 테이크 메모"}"></textarea></div>`).join("")}</div>
<textarea class="cmemo" placeholder="${round > 1 ? `${round}차 컷 메모 — 이번에 고칠 것` : "이 컷 메모 — 무엇을 고칠지"}"></textarea>
${ver.vers.map((v) => {
  const sp = ver.promptOf(v);
  if (!sp) return "";
  const who = ver.vers.length > 1 ? ` ${ver.tag(v).replace(/^프롬프트 /, "")} — ${mine.filter((t) => ver.verOf(t) === v).map(takeLabel).join(" · ")}` : "";
  return `<details><summary>보낸 프롬프트${esc(who)}</summary><pre>${esc(sp.missing ? `(${sp.why})` : `${!v && ver.vers.length > 1 ? `(${OLD_NOTE})\n` : ""}${sp.prompt}`)}</pre></details>`;
}).join("")}
</article>`;
    }).join("")}</section>`;
  }).join("");

  // 보낼 것 — 다음에 보낼 작업마다 레퍼런스 그림(파일 · 엘리먼트)
  const planJobs = Array.isArray(plan.jobs) ? plan.jobs : [];
  const planHtml = planJobs.length ? `<p class="intro">${esc(plan.app === "seedance" ? "시댄스" : "나노바나나")} · ${esc([plan.project || plan.tab, plan.billing].filter(Boolean).join(" · "))} · ${esc(when(plan.at))} — ` +
    `${plan.sent ? `<b>보냄</b>(${esc(when(plan.sentAt))})` : "<b>보내기 전</b> — 이 레퍼런스가 맞는지 보고 아니면 말해 달라"}</p>` + planJobs.map((j) => {
    const refs = (j.refs || []).map((r) => {
      const p = typeof r === "string" ? r : r.path;
      const role = typeof r === "string" ? "" : r.role || "";
      const why = typeof r === "string" ? "" : String(r.why || "").trim();
      // BytePlus 에셋 ID(시댄스 26.11.2601~) — 이 PC 에 파일이 없다. ID 와 종류만
      if (r && typeof r === "object" && r.asset) {
        return `<figure class="ref"><div class="miss">BytePlus 에셋<br>${esc(String(r.type || ""))}</div>` +
          `<figcaption><b>${esc(String(r.asset).replace(/^asset:\/\//i, ""))}</b>${role ? ` · ${esc(role)}` : ""}<span class="why${why ? "" : " nowhy"}">${why ? esc(why) : "넣는 이유가 없다"}</span></figcaption></figure>`;
      }
      const ok = p && fs.existsSync(p);
      // 그림 밑에 넣는 이유(why) — 무엇을 가져오고 무엇이 끌려오지 않게 했는지(사용자 10/20 "생각 없이 넣지 말고")
      return `<figure class="ref">${ok ? (VIDEO.test(p) ? `<video src="${mediaUrl(path.resolve(p), served)}" preload="metadata" muted></video>` : `<img src="${mediaUrl(path.resolve(p), served)}" loading="lazy" alt="">`) : `<div class="miss">파일 없음</div>`}` +
        `<figcaption><b>${esc(path.basename(p || ""))}</b>${role ? ` · ${esc(role)}` : ""}<span class="why${why ? "" : " nowhy"}">${why ? esc(why) : "넣는 이유가 없다"}</span></figcaption></figure>`;
    }).join("");
    const els = (j.elements || []).map((n) => {
      const pic = elementPicture(takes, n);
      return `<figure class="ref el">${pic ? `<img src="${mediaUrl(pic, served)}" loading="lazy" alt="">` : `<div class="miss">앱 라이브러리</div>`}<figcaption>@{${esc(n)}}</figcaption></figure>`;
    }).join("");
    return `<article class="job"><div class="cut-head"><h4>${esc(j.name || "")}</h4><span class="chip">${esc([j.model, j.mode].filter(Boolean).join(" · "))}</span>` +
      `${j.place ? `<span class="chip">→ ${esc(j.place)}</span>` : ""}<span class="chip">레퍼런스 ${(j.refs || []).length + (j.elements || []).length}개</span></div>` +
      `<div class="refs">${refs + els || `<div class="none">레퍼런스 없음 — 글로만</div>`}</div>` +
      (j.prompt ? `<details><summary>프롬프트</summary><pre>${esc(j.prompt)}</pre></details>` : "") + `</article>`;
  }).join("") : `<p class="intro">보낼 작업이 없다 — 보내기 스크립트를 jobs.json 의 "work" 로 dry-run 하면 여기에 레퍼런스가 그림으로 뜬다.</p>`;

  // 기록 — 회차마다 그 회차에 바뀐 것만(최근 것 먼저). 저장본은 그때까지 고른 것을 모두 담고 있어 그대로 보이면 회차마다 같은 줄이 되풀이된다
  const seenState = {};
  const logRounds = rounds.map((r) => {
    const changed = Object.entries(r.takes || {}).filter(([k, v]) => {
      const p = seenState[k];
      return !p || p.status !== v.status || (v.memo && v.memo !== p.memo);
    });
    for (const [k, v] of Object.entries(r.takes || {})) seenState[k] = v;
    return { r, changed };
  });
  const logHtml = rounds.length ? [...logRounds].reverse().map(({ r, changed }) => {
    const cutLines = Object.entries(r.cuts || {}).map(([k, v]) => `<li><b>${esc(k)}</b> — ${esc(v)}</li>`).join("");
    const takeLines = changed.map(([k, v]) => `<li><span class="st st-${esc(v.status || "미정")}">${esc(v.status || "미정")}</span> ${esc(k)}${v.memo ? ` — ${esc(v.memo)}` : ""}</li>`).join("");
    return `<article class="round"><h4>${r.n}차 · ${esc(when(r.at))}</h4>${cutLines ? `<ul>${cutLines}</ul>` : ""}${takeLines ? `<ul class="takes-log">${takeLines}</ul>` : ""}` +
      `${cutLines || takeLines ? "" : `<p class="intro">바뀐 것 없음</p>`}</article>`;
  }).join("") : `<p class="intro">아직 검수 기록이 없다.</p>`;
  // 원본 · 비교 — 보기만(고르지 않는다)
  const viewHtml = views.length ? `<section class="viewonly" id="보기만"><h3>원본 · 비교 — 보기만<span class="path">${esc([...new Set(views.map((t) => t.folder))].join(" · "))}</span></h3>` +
    `<div class="takes">${views.map((t) => `<div class="vtake">${t.video ? `<video src="${mediaUrl(t.abs, served)}" preload="metadata" muted playsinline controls></video>`
      : `<img src="${mediaUrl(t.abs, served)}" alt="${esc(t.key)}" loading="lazy">`}<div class="tf"><b>${esc(t.cut)}${t.version ? ` <span class="chip">${esc(t.version)}안</span>` : ""}</b><span class="path">${esc(t.file)}</span></div></div>`).join("")}</div></section>` : "";

  // 프롬프트 — 보낸 작업마다(같은 이름으로 고쳐 다시 보낸 판도 따로)
  const promptHtml = prompts.size ? [...new Set(prompts.byKey.values())].map((p) =>
    `<details class="pr"><summary><b>${esc(p.name)}</b> <span class="chip">${esc([p.model, p.mode].filter(Boolean).join(" · "))}</span> <span class="path">${esc(p.file)}</span></summary><pre>${esc(p.prompt)}</pre></details>`).join("")
    : `<p class="intro">${esc(path.basename(L.prompts))} 에 보낸 jobs.json 이 없다.</p>`;

  const server = served ? null : readJson(SERVER_FILE);
  const data = JSON.stringify({ work: path.basename(work), title: pageTitle, round, filter: rounds.length ? "볼 것" : "전체", served: !!served,
    serverUrl: server?.port ? local(server.port) : "" });
  const nav = [["한눈에", "한눈에"], ["검수", "검수"], ["보낼것", "보낼 것"], ["기록", "기록"], ["프롬프트", "프롬프트"]]
    .map(([id, label]) => `<a href="#${id}">${label}</a>`).join("");
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(pageTitle)}</title><style>${CSS}</style></head><body>
<header><div class="bar"><h1>${esc(pageTitle)}</h1><nav>${nav}</nav><span class="count" id="count"></span>
<span class="filters">${[...(rounds.length ? ["볼 것"] : []), "전체", ...(rounds.length ? ["새로"] : []), "미정", ...STATUSES].map((f) => `<button type="button" data-f="${f}">${f}</button>`).join("")}</span>
<button type="button" id="play">OK 이어서 보기</button><span id="saved"></span><button type="button" id="save">${served ? "저장" : "저장(파일)"} (Ctrl+S)</button></div></header>
<main>
<section id="한눈에"><h2>한눈에</h2><table class="ov"><thead><tr><th>폴더</th><th>OK</th><th>보류</th><th>미정</th><th>새로</th><th>탈락</th><th></th></tr></thead><tbody>${overview || `<tr><td colspan="7">받은 결과가 없다 — 보내기 스크립트에 jobs.json 의 "work"(이 작업 폴더)와 작업마다 씬 · 컷(또는 에셋 종류)을 적으면 여기에 놓는다.</td></tr>`}</tbody></table>
<p class="intro">${round}차 검수 — 테이크마다 <b>OK</b>(쓸 것) · <b>보류</b>(다시 볼 것) · <b>탈락</b>(안 쓸 것)을 고르고 메모를 적은 뒤 저장한다.
한 묶음에서 OK 를 고르면 나머지는 <b>고르지 않음</b>(탈락)으로 표시되고 저장할 때 정리된다 — 남길 건 보류로.
${served ? (isFlat() ? "저장하면 그 자리에서 OK 는 제자리에 그대로, 보류는 보류 폴더로 옮겨지고 탈락은 지워진다(앱 원본은 앱에 남는다). 기록에도 남는다." +
  (scanned.some((t) => t.remote) ? " <b>앱</b> 표시는 아직 받지 않은 영상이다 — 앱에서 바로 재생하고, 저장할 때 OK · 보류만 그 자리로 받는다(탈락은 받지 않는다)." : "")
  : "저장하면 그 자리에서 파일이 폴더 안 OK/ · 보류/ · 탈락/ 으로 옮겨지고 기록에 남는다.") :"이 페이지는 파일로 열려 있어 저장하면 다운로드 폴더에 JSON 이 생긴다 — 에이전트에게 '검수 페이지 열어 줘'라고 하면 바로 저장되는 주소로 열어 준다."}
${rounds.length ? ` 지난 ${rounds.length}회차의 메모는 컷 아래 <b>지난 피드백</b>으로 옮겨 두었고 입력칸은 이번 ${round}차 것만 적는다. 처음엔 <b>볼 것</b>(새로 · 미정 · 보류)만 보인다.` : ""}</p></section>
<section id="검수"><h2>검수</h2>${review || "<p class=\"intro\">받은 컷이 없다.</p>"}${viewHtml}</section>
<section id="보낼것"><h2>보낼 것</h2>${planHtml}</section>
<section id="기록"><h2>기록</h2>${logHtml}</section>
<section id="프롬프트"><h2>프롬프트</h2>${promptHtml}</section>
</main>
<div id="lb"><button type="button" class="x">닫기</button><div class="stage"></div><div class="cap"></div></div>
<script type="application/json" id="rv-data">${data.replace(/</g, String.fromCharCode(92) + "u003c")}</script>
<script>${JS}</script></body></html>`;
}

// 파일 페이지 — <작업 폴더>/<작업 이름>.html 하나. 예전 판의 _검수/검수.html 은 지운다(같은 도구가 만든 것)
function writePage() {
  const html = render(false);
  const file = path.join(work, `${workTitle()}.html`);
  fs.writeFileSync(file, html);
  const old = path.join(REVIEW_DIR, "검수.html");
  if (fs.existsSync(old)) fs.rmSync(old, { force: true });
  if (bookSetting(work).on) writeBook();
  return file;
}

// 프롬프트 북 데이터 — OK 가 나온 것(컷 · 에셋 · 이미지 · 영상)을 사내 프롬프트 북(make-prompt-book) 형식으로 <검수 폴더>/북.json 에 쓴다
// (10/22 "OK 될 때마다 · 사내 양식으로"). HTML 은 make-prompt-book --work 가 05_prompts(예전 틀 05_프롬프트) 에 그린다 — 이 스크립트는 다른 프로그램을
// 실행하지 않아서(커넥터 통신 검사) 에이전트가 이어서 돌린다. 검수를 안 쓰면 받은 것 모두가 OK 다. 에셋은 레퍼런스, 씬 · 컷은 컷으로.
const BOOK_DATA = path.join(REVIEW_DIR, "북.json");
const BOOK_CMD = () => `node make-prompt-book.mjs --work "${work}"`;
function writeBook() {
  const reviewOn = reviewSetting(work).on;
  const all = scan().filter((t) => !viewOnly(t.folder));
  const ok = all.filter((t) => !t.remote && (reviewOn ? t.status === "OK" : t.status !== "탈락"));   // 아직 못 받은 OK 는 받은 뒤에
  const prompts = readPrompts();
  const rounds = readRounds();
  const memos = (t) => rounds.map((r) => r.takes?.[t.key]?.memo).filter(Boolean);
  const CAT = { 인물: "character", 로케이션: "location", 프랍: "prop", character: "character", location: "location", prop: "prop" };
  const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined && v !== null));
  // 판마다 칸 — 같은 판(프롬프트 · 설정 · 레퍼런스가 같음)의 OK 는 한 칸에, 고쳐 다시 보낸 판은 따로. 결과 옆에는 그 결과를 만든 프롬프트(11/2).
  // 칸 id 는 판 지문으로 고정(OK 상태가 바뀌어도 북의 체크가 그 판에 남게), '프롬프트 n' 은 처음 받은 차례로 제목에만(검수 페이지와 같음).
  // 지문 없는 예전 결과는 예전 id 그대로
  const cutsOf = [...new Map(ok.map((t) => [`${unitOf(t.folder)}/${t.cut}`, { folder: unitOf(t.folder), cut: t.cut }])).values()]
    .sort((a, b) => a.folder.localeCompare(b.folder) || a.cut.localeCompare(b.cut));
  const refs = [], cuts = [];
  // 에셋 그림 → 그 판의 레퍼런스 id — 컷이 쓴 바로 그 그림의 판으로 잇는다(경로 먼저, 없으면 파일 이름). OK 가 아닌 에셋 그림이면 잇지 않는다
  const refIdByPath = new Map(), refIdByName = new Map();
  const assetFiles = new Set([...all.filter((t) => !isCutFolder(t.folder)).map((t) => t.file),   // 탈락으로 지운 에셋 그림도(목록에 남은 줄)
    ...(fs.existsSync(WORK_LIST) ? readTsv(WORK_LIST).filter((r) => r["폴더"] && !isCutFolder(r["폴더"])).map((r) => r["파일"] || "") : [])]
    .filter(Boolean).map((f) => path.basename(f).toLowerCase()));
  const refName = (r) => {
    const b = path.basename(r).toLowerCase(), stem = path.basename(r).replace(/\.[^.]+$/, "");
    return refIdByPath.get(path.resolve(r).toLowerCase()) || refIdByName.get(b) || (assetFiles.has(b) ? stem : stem.replace(/_[A-Z]$/, ""));
  };
  for (const c of cutsOf) {
    const ver = versionsOf(prompts, all.filter((t) => unitOf(t.folder) === c.folder && t.cut === c.cut));
    for (const v of ver.vers) {
      const takes = ok.filter((t) => unitOf(t.folder) === c.folder && t.cut === c.cut && ver.verOf(t) === v);
      if (!takes.length) continue;
      const g = ver.promptOf(v);
      const p = g?.missing ? null : g;
      const tag = ver.tag(v);
      const note = g?.missing ? `${g.why} — 프롬프트를 붙이지 않음` : !v && tag ? OLD_NOTE : "";
      const sfx = v ? v.slice(0, 6) : "";
      if (!isCutFolder(c.folder)) {
        // 에셋은 이름을 그대로 둔다(칩에 보이는 이름) — 몇 번째 판인지는 역할 칸에
        const id = `${c.folder}/${c.cut}${sfx ? `#${sfx}` : ""}`;
        for (const t of takes) { refIdByPath.set(t.abs.toLowerCase(), id); refIdByName.set(path.basename(t.file).toLowerCase(), id); }
        refs.push(clean({ id, name: c.cut, category: CAT[c.folder.split("/").pop()] || "", role: tag ? `${folderLabel(c.folder)} · ${tag}` : folderLabel(c.folder),
          model: p?.model || takes[0].model, prompt: p?.prompt, note, images: takes.map((t) => t.abs) }));
        continue;
      }
      cuts.push(clean({ id: `${c.folder.split("/").join("_")}_${c.cut}${sfx ? `_${sfx}` : ""}`, title: tag ? `${c.cut} · ${tag}` : c.cut,
        group: folderLabel(c.folder).replace(/^초안 영상/, "영상"),
        settings: p ? clean({ model: p.model, mode: p.mode, ratio: p.ratio, duration: p.duration }) : takes[0].model ? { model: takes[0].model } : undefined,
        refs: p ? [...p.elements, ...p.refs.map(refName)] : undefined,
        prompt: p?.prompt,
        // 본편 = 초안에서 올린 것(꼬리 _1080 · _4k — 한 초안에 둘 다 있을 수 있다, 시댄스 26.11.1801~)
        results: takes.filter((t) => !FINAL_TAIL.test(t.file)).map((t) => ({ file: t.abs, label: takeLabel(t), adopted: true })),
        finals: takes.filter((t) => FINAL_TAIL.test(t.file)).map((t) => ({ file: t.abs, label: `${takeLabel(t)} 본편` })),
        memo: [...(note ? [note] : []), ...takes.flatMap(memos)] }));
    }
  }
  fs.mkdirSync(REVIEW_DIR, { recursive: true });
  fs.writeFileSync(BOOK_DATA, JSON.stringify({ id: path.basename(work), title: workTitle(), subtitle: `채택 ${ok.length}개`, refs, cuts }, null, 1));
  return `프롬프트 북 데이터(사내 양식) — 채택 ${ok.length}개 · 컷 ${cuts.length} · 에셋 ${refs.length} → 북 갱신: ${BOOK_CMD()}`;
}

const CSS = `
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#f5f6f8;color:#16181d;font:15px/1.55 "Pretendard GOV","Pretendard","Malgun Gothic",system-ui,sans-serif;word-break:keep-all}
header{position:sticky;top:0;z-index:5;background:#fffffff2;border-bottom:1px solid #e3e6eb}
.bar{max-width:1500px;margin:0 auto;padding:10px 20px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
h1{font-size:17px;margin:0}nav{display:flex;gap:10px}nav a{color:#2f4fb8;text-decoration:none;font-size:13px}.count{color:#5b616e;font-size:13px;flex:1}
.filters button,#play{border:1px solid #d5d9e0;background:#fff;border-radius:6px;padding:4px 10px;font:inherit;font-size:13px;cursor:pointer}
.filters button.on{background:#16181d;color:#fff;border-color:#16181d}
#save{background:#2f6fed;color:#fff;border:0;border-radius:6px;padding:8px 16px;font:inherit;font-weight:600;cursor:pointer}#saved{font-size:12px;color:#1f8a4c}
main{max-width:1500px;margin:0 auto;padding:16px 20px 60px}.intro{color:#5b616e;max-width:960px}
main>section{scroll-margin-top:64px;margin-bottom:28px}main>section>h2{font-size:18px;margin:18px 0 8px}
.ov{border-collapse:collapse;background:#fff;border:1px solid #e3e6eb;border-radius:6px;font-size:14px}.ov th,.ov td{padding:6px 12px;border-bottom:1px solid #eef0f3;text-align:right}
.ov th:first-child,.ov td:first-child{text-align:left}.ov a{color:#16181d;font-weight:600;text-decoration:none}.ok{color:#1f8a4c}.hold{color:#c98a00}.drop{color:#9aa0aa}.new{color:#2f6fed}
.path{color:#9aa0aa;font-size:12px;margin-left:8px;font-weight:400}
.folder h3{font-size:15px;margin:22px 0 8px;border-bottom:1px solid #e3e6eb;padding-bottom:4px;scroll-margin-top:64px}
.cut,.job,.round{background:#fff;border:1px solid #e3e6eb;border-radius:6px;padding:14px;margin:12px 0}
.cut-head{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.cut-head h4,.round h4{margin:0 0 8px;font-size:16px}
.chip{font-size:12px;color:#5b616e;background:#eef1f6;border-radius:999px;padding:1px 8px}.chip.new{background:#e6efff;color:#1f4fb8}
.newb{font-size:11px;font-weight:700;color:#fff;background:#2f6fed;border-radius:999px;padding:1px 7px;margin-left:6px}
.takes{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.take{border:2px solid #e3e6eb;border-radius:6px;overflow:hidden;background:#fafbfc}
.take[data-status="OK"]{border-color:#1f8a4c}.take[data-status="보류"]{border-color:#c98a00}.take[data-status="탈락"]{border-color:#c62828;opacity:.7}
.take img,.take video{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#111;cursor:zoom-in}
.tf{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;gap:8px}
.seg{display:inline-flex;border:1px solid #d5d9e0;border-radius:6px;overflow:hidden}
.seg button{border:0;background:#fff;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer;border-right:1px solid #e3e6eb}.seg button:last-child{border-right:0}
.take[data-status="OK"] .seg [data-s="OK"]{background:#1f8a4c;color:#fff}.take[data-status="보류"] .seg [data-s="보류"]{background:#c98a00;color:#fff}
.take[data-status="탈락"] .seg [data-s="탈락"]{background:#c62828;color:#fff}
.take[data-auto="1"] .tf b::after{content:" · 고르지 않음(저장하면 정리)";font-weight:400;font-size:12px;color:#c62828}
.viewonly h3,.folder h3{font-size:15px;margin:22px 0 8px;border-bottom:1px solid #e3e6eb;padding-bottom:4px;scroll-margin-top:64px}
.vtake{border:1px solid #e3e6eb;border-radius:6px;overflow:hidden;background:#fafbfc}.vtake img,.vtake video{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#111}
textarea{width:100%;border:1px solid #e3e6eb;border-radius:6px;padding:6px 10px;font:inherit;font-size:13px;resize:vertical;min-height:38px}
.take textarea{border-width:1px 0 0;border-radius:0}.cmemo{margin-top:10px}
details{margin-top:8px}summary{cursor:pointer;color:#5b616e;font-size:13px}pre{white-space:pre-wrap;background:#f3f5f8;border-radius:6px;padding:10px;font-size:12px}
.past{background:#f6f7f9;border-left:3px solid #9aa3b2;border-radius:6px;padding:6px 10px;margin:0 0 10px;font-size:13px;color:#3d434f}
.past b,.hist b{color:#16181d;font-weight:600}.past .done{color:#1f8a4c}.past .todo{color:#c98a00}
.hist{font-size:12px;color:#5b616e;padding:5px 10px;border-top:1px dashed #e3e6eb;background:#f6f7f9}
.refs{display:flex;gap:10px;flex-wrap:wrap}.ref{margin:0;width:180px}.ref img,.ref video{width:180px;height:120px;object-fit:contain;background:#111;border-radius:6px;display:block}
.ref figcaption{font-size:12px;color:#3d434f;margin-top:4px;word-break:break-all}.ref.el figcaption{color:#1f4fb8;font-weight:600}
.ref .why{display:block;color:#3d434f;word-break:keep-all;margin-top:2px}.ref .nowhy{color:#c62828;font-weight:600}
.miss{width:180px;height:120px;border:1px dashed #c8ccd4;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#9aa0aa;font-size:12px}.none{color:#9aa0aa;font-size:13px}
.round ul{margin:4px 0 0;padding-left:18px;font-size:13px}.takes-log{color:#5b616e}.st{font-weight:600}.st-OK{color:#1f8a4c}.st-보류{color:#c98a00}.st-탈락{color:#c62828}
.pr{background:#fff;border:1px solid #e3e6eb;border-radius:6px;padding:8px 12px;margin:8px 0}
.hide{display:none}
#lb{position:fixed;inset:0;background:#0b0c0ef2;display:none;z-index:9;flex-direction:column}#lb.on{display:flex}
#lb .stage{flex:1;display:flex;align-items:center;justify-content:center;padding:12px;min-height:0}#lb .stage>*{max-width:100%;max-height:100%}
#lb .cap{color:#e8eaee;text-align:center;padding:8px 0 16px}#lb .x{position:absolute;top:10px;right:14px;background:#ffffff22;color:#fff;border:1px solid #ffffff44;border-radius:6px;padding:6px 12px;cursor:pointer}
@media (max-width:700px){.takes{grid-template-columns:1fr}.bar{gap:8px}}
`;

const JS = `
var D=JSON.parse(document.getElementById('rv-data').textContent);var KEY='rv:'+D.work+':'+D.round;
if(!D.served&&D.serverUrl){fetch(D.serverUrl+'api/ping',{mode:'no-cors'}).then(function(){location.replace(D.serverUrl)}).catch(function(){})}
var S;try{S=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){S=null}
if(!S){S={takes:{},cuts:{}};document.querySelectorAll('.take').forEach(function(t){S.takes[t.dataset.key]={status:t.dataset.status||'',memo:''}})}
function keep(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
var filter=D.filter||'전체';
function want(t,d){if(filter==='전체')return true;if(filter==='볼 것')return t.dataset.new==='1'||!d.status||d.status==='보류';if(filter==='새로')return t.dataset.new==='1';if(filter==='미정')return !d.status;return d.status===filter}
// 한 묶음(컷 · 에셋)에 OK 가 있으면 고르지 않은 테이크는 탈락으로 표시해 둔다(저장하면 정리) — OK 를 골라 저장했는데
// 나머지가 '볼 것'으로 남지 않게(사용자 10/22). 남길 건 보류로 바꾸면 된다. OK 가 없어지면 되돌린다.
function prune(c){var ts=c.querySelectorAll('.take'),ok=false;
 ts.forEach(function(t){if((S.takes[t.dataset.key]||{}).status==='OK')ok=true});
 ts.forEach(function(t){var d=S.takes[t.dataset.key];if(!d||t.dataset.new==='1')return;if(ok&&!d.status){d.status='탈락';d.auto=1}else if(!ok&&d.auto){d.status='';delete d.auto}})}
function paint(){var n={OK:0,'보류':0,'탈락':0,'미정':0},fresh=0,auto=0;
 document.querySelectorAll('.take').forEach(function(t){var d=S.takes[t.dataset.key]||{status:''};t.dataset.status=d.status||'';t.dataset.auto=d.auto?'1':'';if(d.auto)auto++;n[d.status||'미정']++;if(t.dataset.new==='1')fresh++;
  t.classList.toggle('hide',!want(t,d))});
 document.querySelectorAll('.cut').forEach(function(c){c.classList.toggle('hide',!c.querySelector('.take:not(.hide)'))});
 document.querySelectorAll('.folder').forEach(function(f){f.classList.toggle('hide',!f.querySelector('.cut:not(.hide)'))});
 document.getElementById('count').textContent=D.round+'차 · '+(D.round>1?'새로 '+fresh+' · ':'')+'OK '+n.OK+' · 보류 '+n['보류']+' · 탈락 '+n['탈락']+(auto?'(고르지 않음 '+auto+')':'')+' · 미정 '+n['미정'];
 document.querySelectorAll('.filters button').forEach(function(b){b.classList.toggle('on',b.dataset.f===filter)})}
document.querySelectorAll('.take').forEach(function(t){var k=t.dataset.key;S.takes[k]=S.takes[k]||{status:t.dataset.status||'',memo:''};
 var m=t.querySelector('.memo');if(S.takes[k].memo)m.value=S.takes[k].memo;m.addEventListener('input',function(){S.takes[k].memo=m.value;keep()});
 t.querySelectorAll('.seg button').forEach(function(b){b.addEventListener('click',function(){S.takes[k].status=S.takes[k].status===b.dataset.s?'':b.dataset.s;delete S.takes[k].auto;prune(t.closest('.cut'));keep();paint()})});
 var media=t.querySelector('img,video');media.addEventListener('click',function(){open(k)})});
document.querySelectorAll('.cut').forEach(function(c){prune(c);var m=c.querySelector('.cmemo');if(S.cuts[c.dataset.cut])m.value=S.cuts[c.dataset.cut];m.addEventListener('input',function(){S.cuts[c.dataset.cut]=m.value;keep()})});
document.querySelectorAll('.filters button').forEach(function(b){b.addEventListener('click',function(){filter=b.dataset.f;paint()})});
var stamp=function(d){var z=function(x){return String(x).padStart(2,'0')};return d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+z(d.getSeconds())};
var saving=false;   // 저장은 한 번에 하나 — Ctrl+S 를 누르고 있거나 연달아 누르면 같은 회차가 여러 개 생겼다(10/22)
function save(){if(saving)return;var d=new Date();var out={page:'검수',work:D.work,round:D.round,saved_at:d.toISOString(),takes:S.takes,cuts:S.cuts};var note=document.getElementById('saved');
 if(D.served){
  saving=true;document.getElementById('save').disabled=true;
  document.querySelectorAll('video').forEach(function(v){v.pause();v.removeAttribute('src');v.load()});
  note.textContent=document.querySelector('.chip[title]')?'저장하는 중… (OK · 보류 영상을 앱에서 받는 중)':'저장하는 중…';
  fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json','X-Review':'1'},body:JSON.stringify(out)}).then(function(r){return r.json()}).then(function(j){
   if(!j.ok)throw new Error(j.error||'저장 실패');try{localStorage.removeItem(KEY)}catch(e){}
   note.textContent=(j.dup?'바뀐 것 없음 — '+j.round+'차 그대로':j.round+'차 저장됨 — 옮기거나 받은 파일 '+j.moved+'개')+(j.stuck?' · 못 옮김 '+j.stuck+'개(열려 있음)':'')+(j.failed?' · 못 받음 '+j.failed+'개(시댄스 앱을 켜고 다시 저장)':'');
   if(j.failed)note.style.color='#c62828';setTimeout(function(){location.reload()},j.failed?5000:900)
  }).catch(function(e){saving=false;document.getElementById('save').disabled=false;note.textContent='저장 실패 — '+e.message;note.style.color='#c62828'});return}
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}));
 a.download=D.work+'_검수_'+stamp(d)+'.json';document.body.appendChild(a);a.click();a.remove();
 note.textContent='다운로드에 저장함 — 에이전트에게 저장했다고 알려 주세요'}
document.getElementById('save').addEventListener('click',save);
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(!e.repeat)save()}});
if(D.served)setInterval(function(){fetch('/api/ping').catch(function(){})},60000);
var lb=document.getElementById('lb'),stage=lb.querySelector('.stage'),cap=lb.querySelector('.cap'),list=[],cur=0,chain=false;
function visible(){return Array.prototype.slice.call(document.querySelectorAll('.take:not(.hide)')).map(function(t){return t.dataset.key})}
function show(i){cur=(i+list.length)%list.length;var t=document.querySelector('.take[data-key="'+CSS.escape(list[cur])+'"]');var src=t.querySelector('img,video').getAttribute('src');
 stage.innerHTML='';var el;if(t.querySelector('video')){el=document.createElement('video');el.controls=true;el.autoplay=true;el.src=src;el.onended=function(){if(chain&&cur<list.length-1)show(cur+1)}}else{el=document.createElement('img');el.src=src}
 stage.appendChild(el);cap.textContent=list[cur]+' · '+((S.takes[list[cur]]||{}).status||'미정');lb.classList.add('on')}
function open(k){chain=false;list=visible();show(Math.max(0,list.indexOf(k)))}
document.getElementById('play').addEventListener('click',function(){list=Object.keys(S.takes).filter(function(k){return S.takes[k].status==='OK'&&document.querySelector('.take[data-key="'+CSS.escape(k)+'"] video')});if(!list.length)return;chain=true;show(0)});
lb.querySelector('.x').addEventListener('click',function(){lb.classList.remove('on');stage.innerHTML=''});
document.addEventListener('keydown',function(e){if(!lb.classList.contains('on'))return;if(e.key==='Escape'){lb.classList.remove('on');stage.innerHTML=''}else if(e.key==='ArrowRight')show(cur+1);else if(e.key==='ArrowLeft')show(cur-1)});
paint();
`;

// ---------- 서버 ----------
const TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm" };
const streams = new Set();

function sendFile(req, res, abs) {
  if (!abs || !MEDIA.test(abs) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) { res.writeHead(404); return res.end(); }
  const size = fs.statSync(abs).size;
  const type = TYPES[path.extname(abs).toLowerCase()] || "application/octet-stream";
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  let start = 0, end = size - 1, code = 200;
  if (m) {
    start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2] || 0));
    end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start > end || start >= size) { res.writeHead(416, { "Content-Range": `bytes */${size}` }); return res.end(); }
    code = 206;
  }
  res.writeHead(code, { "Content-Type": type, ...(type === "image/svg+xml" ? { "Content-Security-Policy": "sandbox" } : {}), "Accept-Ranges": "bytes", "Content-Length": end - start + 1, "Cache-Control": "no-store",
    ...(code === 206 ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}) });
  const s = fs.createReadStream(abs, { start, end });
  streams.add(s);
  s.on("close", () => streams.delete(s));
  s.pipe(res);
}

// 앱에서 받은 그대로 흘려보낸다 — 파일로 남기지 않는다. 보는 쪽이 끊으면 앱 쪽도 끊는다
async function relayMedia(req, res, task, ext) {
  let up;
  const ac = new AbortController();
  const slow = setTimeout(() => ac.abort(), 60 * 1000);   // 앱이 답을 시작할 때까지만 — 재생이 멈춰 있는 동안은 끊지 않는다
  try {
    up = await fetch(`${SD}/api/media/${encodeURIComponent(task)}${/^\.[A-Za-z0-9]{1,5}$/.test(ext) ? `?ext=${ext}` : ""}`,
      { headers: req.headers.range ? { Range: req.headers.range } : {}, signal: ac.signal });
  } catch { res.writeHead(502); return res.end(); }
  finally { clearTimeout(slow); }
  if (!(up.ok || up.status === 206) || !up.body) { await up.body?.cancel().catch(() => {}); res.writeHead(up.status === 404 ? 404 : 502); return res.end(); }
  const head = { "Cache-Control": "no-store" };
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) { const v = up.headers.get(h); if (v) head[h] = v; }
  res.writeHead(up.status, head);
  const reader = up.body.getReader();
  let gone = false;
  res.on("close", () => { gone = true; reader.cancel().catch(() => {}); });
  try {
    while (!gone) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!res.write(value)) await new Promise((r) => {
        const go = () => { res.off("drain", go); res.off("close", go); r(); };
        res.on("drain", go); res.on("close", go);
      });
    }
  } catch {}
  res.end();
}

function runServer(port) {
  let lastHit = Date.now();
  const srv = http.createServer((req, res) => {
    lastHit = Date.now();
    const host = String(req.headers.host || "");
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) { res.writeHead(403); return res.end(); }
    const u = new URL(req.url, "http://127.0.0.1:1");
    const json = (o, code = 200) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(o)); };
    try {
      if (req.method === "GET" && u.pathname === "/") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        return res.end(render(true));
      }
      if (req.method === "GET" && u.pathname === "/api/ping") return json({ ok: true, work: path.basename(work), title: workTitle(), pid: process.pid });
      if (req.method === "GET" && u.pathname.startsWith("/f/")) {
        const p = path.resolve(work, ...u.pathname.slice(3).split("/").map(decodeURIComponent));
        if (path.relative(work, p).startsWith("..") || path.isAbsolute(path.relative(work, p))) { res.writeHead(403); return res.end(); }
        return sendFile(req, res, p);
      }
      if (req.method === "GET" && u.pathname.startsWith("/r/")) {
        // 보낼 것의 바깥 레퍼런스 — 보낼것.json 에 적힌 파일만
        const p = Buffer.from(u.pathname.slice(3), "base64url").toString();
        const listed = (readJson(PLAN).jobs || []).some((j) => (j.refs || []).some((r) => { const f = typeof r === "string" ? r : r?.path; return Boolean(f) && path.resolve(f) === path.resolve(p); }));
        if (!listed) { res.writeHead(403); return res.end(); }
        return sendFile(req, res, p);
      }
      if (req.method === "POST" && u.pathname === "/api/save") {
        // 다른 사이트가 몰래 보내지 못하게 — 이 페이지만 붙이는 머리글(브라우저는 다른 출처의 이 머리글을 막는다)
        if (req.headers["x-review"] !== "1") return json({ ok: false, error: "forbidden" }, 403);
        let body = "";
        req.on("data", (c) => { body += c; if (body.length > 5e6) req.destroy(); });
        req.on("end", () => {
          try {
            const saved = JSON.parse(body || "{}");
            for (const s of streams) s.destroy();   // 재생 중인 영상을 놓아야 옮길 수 있다
            const name = `저장_${String(saved.saved_at || new Date().toISOString()).replace(/[:.]/g, "-")}.json`;
            apply(saved, name).then((r) => {
              if (!r.dup) { fs.mkdirSync(REVIEW_DIR, { recursive: true }); fs.writeFileSync(path.join(REVIEW_DIR, name), JSON.stringify(saved, null, 1)); }
              writePage();
              const stars = starHints(r.okCards);
              console.log(`${r.round}차 저장${r.dup ? "(바뀐 것 없음 — 회차 그대로)" : ""} — 옮기거나 받은 파일 ${r.moved.length}개${r.stuck.length ? ` · 못 옮김 ${r.stuck.length}개` : ""}` +
                `${r.failed.length ? ` · 못 받음 ${r.failed.length}개\n  ${r.failed.join("\n  ")}` : ""}`);
              json({ ok: true, round: r.round, dup: r.dup, moved: r.moved.length, stuck: r.stuck.length, failed: r.failed.length, stars });
            }).catch((e) => json({ ok: false, error: e.message }, 500));
          } catch (e) { json({ ok: false, error: e.message }, 500); }
        });
        return;
      }
      if (req.method === "GET" && u.pathname.startsWith("/m/")) {
        // 받지 않은 영상 — 앱 주소를 이어 준다(목록에 있는 task 만). 탐색(Range)도 그대로 넘긴다
        const task = decodeURIComponent(u.pathname.slice(3));
        if (!TASK_ID.test(task) || !(fs.existsSync(WORK_LIST) && readTsv(WORK_LIST).some((r) => r.task === task))) { res.writeHead(403); return res.end(); }
        return void relayMedia(req, res, task, u.searchParams.get("ext") || "");
      }
      res.writeHead(404); res.end();
    } catch (e) { json({ ok: false, error: e.message }, 500); }
  });
  srv.listen(port, "127.0.0.1", () => {
    fs.mkdirSync(REVIEW_DIR, { recursive: true });
    fs.writeFileSync(SERVER_FILE, JSON.stringify({ port, pid: process.pid, started: new Date().toISOString() }, null, 2));
    writePage();
    console.log(`검수 서버 — ${local(port)}`);
  });
  srv.on("error", (e) => { console.error(`서버를 못 띄움 — ${e.message}`); process.exit(1); });
  const stop = () => {
    try { if (readJson(SERVER_FILE).pid === process.pid) fs.rmSync(SERVER_FILE, { force: true }); } catch {}
    process.exit(0);
  };
  setInterval(() => { if (Date.now() - lastHit > IDLE_MS) stop(); }, 60 * 1000).unref();
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

async function ping(port, ms = 1200) {
  try {
    const r = await fetch(local(port, "api/ping"), { signal: AbortSignal.timeout(ms) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
const portFree = (port) => new Promise((resolve) => {
  const s = http.createServer().once("error", () => resolve(false)).once("listening", () => s.close(() => resolve(true)));
  s.listen(port, "127.0.0.1");
});

// 작업마다 서버 하나 — 떠 있으면 그 주소. 아니면 작업 경로로 정해지는 포트(18600~18899)에서 빈 곳을 골라 띄울 명령을 돌려준다.
// 이 스크립트는 다른 프로그램을 실행하지 않는다(커넥터 통신 검사) — 띄우는 명령은 에이전트가 돌린다.
// Windows 는 explorer 를 거쳐 숨은 창으로 띄운다 — 에이전트 도구가 바로 띄운 프로세스는 그 대화가 끝날 때 같이 꺼진다(사내 메모 '두뇌 서버는 탐색기로').
async function serverPlan() {
  const was = readJson(SERVER_FILE);
  if (was.port && (await ping(was.port))?.work === path.basename(work)) return { port: was.port, live: true };
  const start = parseInt(crypto.createHash("sha1").update(work.toLowerCase()).digest("hex").slice(0, 6), 16) % 300;
  let port = 0;
  for (let i = 0; i < 300 && !port; i++) { const p = 18600 + ((start + i) % 300); if (await portFree(p)) port = p; }
  if (!port) throw new Error("빈 포트가 없다(18600~18899)");
  const args = [process.execPath, fileURLToPath(import.meta.url), work, "--server-child", "--port", String(port)];
  const direct = args.map((s) => `"${s}"`).join(" ");
  if (process.platform !== "win32") return { port, launch: `nohup ${direct} >/dev/null 2>&1 &`, direct };
  // 숨은 창으로 — VBScript 의 Run(…, 0). 한글 경로라 UTF-16(BOM) 으로 쓴다
  const vbs = path.join(os.tmpdir(), `freewill-review-${crypto.createHash("sha1").update(work).digest("hex").slice(0, 10)}.vbs`);
  const line = args.map((s) => `""${s}""`).join(" ");
  fs.writeFileSync(vbs, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(`CreateObject("WScript.Shell").Run "${line}", 0, False\r\n`, "utf16le")]));
  return { port, launch: `explorer.exe "${vbs}"`, direct };
}

// ---------- 접촉 시트 ----------
// 에이전트가 영상을 보는 법 — 0.5초 간격 시트(칸 하나 = 0.5초, 한 줄 6칸 = 3초). 이 스크립트는 ffmpeg 를 실행하지 않는다(커넥터 통신 검사) —
// 명령을 찍어 주고 에이전트가 돌린다. 받지 않은 영상은 앱 주소에서 필요한 만큼만 읽어 영상 파일이 남지 않는다.
// 시트는 임시 폴더 한 곳 — 7일 지난 것은 돌릴 때마다 지운다(작업 폴더에는 두지 않는다).
function pruneSheets(days = 7) {
  const cut = Date.now() - days * 864e5;
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) { walk(p); try { if (!fs.readdirSync(p).length) fs.rmdirSync(p); } catch {} }
      else if (/\.(png|jpe?g)$/i.test(d.name) && fs.statSync(p).mtimeMs < cut) fs.rmSync(p, { force: true });
    }
  };
  try { walk(SHEET_DIR); } catch {}
}
// ffmpeg 이 PATH 에 없고 보드 설치가 받아 둔 것(~/.freewill-studio/runtime/ffmpeg)이 있으면 그 자리로 찍는다(여기선 실행하지 않고 파일만 본다)
function ffmpegCmd() {
  const exe = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  for (const d of (process.env.PATH || "").split(path.delimiter)) { try { if (d && fs.existsSync(path.join(d, exe))) return "ffmpeg"; } catch {} }
  const rt = path.join(os.homedir(), ".freewill-studio", "runtime", "ffmpeg", exe);
  return fs.existsSync(rt) ? `"${rt}"` : "ffmpeg";
}
function printSheets(all) {
  pruneSheets();
  const dir = path.join(SHEET_DIR, `${path.basename(work).replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 40)}-${crypto.createHash("sha1").update(work.toLowerCase()).digest("hex").slice(0, 6)}`);
  fs.mkdirSync(dir, { recursive: true });
  const prompts = readPrompts();
  const list = scan().filter((t) => t.video && !viewOnly(t.folder) && (all || !t.status || t.status === "보류"));
  if (!list.length) { console.log(`시트를 뽑을 영상이 없다${all ? "" : "(볼 것 — 미정 · 보류 — 없음. 전부는 --sheets all)"}`); return; }
  const ff = ffmpegCmd();
  console.log(`접촉 시트 ${list.length}개 — 아래 명령을 돌리고 시트를 열어 본다(칸 하나 = 0.5초, 한 줄 = 3초). 시트 폴더: ${dir}`);
  for (const t of list) {
    const sec = Number(promptFor(prompts, t)?.duration) || 15;
    const rows = Math.min(20, Math.max(1, Math.ceil((sec * 2) / 6)));
    const src = t.remote ? `${SD}/api/media/${encodeURIComponent(t.task)}?ext=${encodeURIComponent(path.extname(t.file))}` : t.abs;
    const out = path.join(dir, `${path.basename(t.file, path.extname(t.file))}.png`);
    console.log(`${ff} -v error -y -i "${src}" -vf "fps=2,scale=480:-1,tile=6x${rows}" -frames:v 1 "${out}"`);
  }
  if (ff !== "ffmpeg") console.log("(ffmpeg 는 보드 설치가 받아 둔 것 — PowerShell 에서는 줄 맨 앞에 & 를 붙여 돌린다)");
  if (list.some((t) => t.remote)) console.log(`(앱 주소는 시댄스 앱이 켜져 있어야 읽힌다. ffmpeg 가 없으면 앱이 장면 한 장씩 준다: ${SD}/api/media/<task>/frame?t=<초>)`);
}

// ---------- 실행 ----------
async function main() {
  if (reviewArg) {
    // "검수 빼" · "검수 다시 켜" — 한 번 들은 건 파일에 남겨 다음 대화·다른 에이전트도 따른다
    if (!["on", "off", "status"].includes(reviewArg)) { console.error(USAGE); process.exit(2); }
    if (reviewArg !== "status") {
      const file = setChoice(work, "review", reviewArg === "on");
      console.log(`검수 ${reviewArg === "on" ? "켬" : "끔"} — ${work ? "이 작업만" : "이 PC 사용자의 모든 작업"} (${file})`);
    }
    const s = reviewSetting(work);
    console.log(s.unset ? `지금: ${ASK_REVIEW}`
      : `지금: 검수 ${s.on ? "켜짐" : "꺼짐"} · ${s.from}${s.on ? "" : " — 결과는 폴더에 받기만 하고 검수 페이지·검수 회차는 만들지 않는다"}`);
    if (!bookArg) return;
  }
  if (bookArg) {
    if (!["on", "off", "status"].includes(bookArg)) { console.error(USAGE); process.exit(2); }
    if (bookArg !== "status") {
      const file = setChoice(work, "book", bookArg === "on");
      console.log(`프롬프트 북 ${bookArg === "on" ? "OK 한 것만" : "만들지 않음"} — ${work ? "이 작업만" : "이 PC 사용자의 모든 작업"} (${file})`);
      if (work && bookArg === "on") console.log(`  ${writeBook()}`);
    }
    const b = bookSetting(work);
    console.log(b.unset ? `지금: ${ASK_BOOK}` : `지금: 프롬프트 북 ${b.on ? `OK 한 것만(OK 를 저장할 때마다 ${path.basename(L.prompts)} 에 다시 씀)` : "만들지 않음(사용자가 직접 만들어 달라고 할 때만 make-prompt-book)"} · ${b.from}`);
    return;
  }
  if (boardJson) return void console.log(JSON.stringify(boardModel()));
  if (child) return runServer(childPort);
  if (sheets) return printSheets(sheets === "all");
  if (applyFile) {
    let saved;
    try { saved = JSON.parse(readText(applyFile)); } catch (e) { console.error(`저장본을 못 읽음 — ${e.message}`); process.exit(1); }
    if (saved.work && saved.work !== path.basename(work)) console.log(`참고: 저장본의 작업(${saved.work})과 폴더 이름(${path.basename(work)})이 다르다 — 파일 이름이 같은 것만 옮긴다`);
    const r = await apply(saved, path.basename(applyFile));
    fs.mkdirSync(REVIEW_DIR, { recursive: true });
    const keepCopy = path.join(REVIEW_DIR, path.basename(applyFile));
    if (path.resolve(keepCopy) !== path.resolve(applyFile)) fs.copyFileSync(applyFile, keepCopy);
    const page = writePage();
    const n = (s) => r.takes.filter((t) => (t.status || "") === s).length;
    console.log(`${r.round}차 분류 적용${r.dup ? "(이미 적용한 저장본 — 회차는 그대로)" : ""} — OK ${n("OK")} · 보류 ${n("보류")} · 탈락 ${n("탈락")} · 미정 ${n("")} · 옮기거나 받은 파일 ${r.moved.length}개${r.stuck.length ? ` · 못 옮김 ${r.stuck.length}개(열려 있음)` : ""}`);
    for (const m of r.moved) console.log(`  ${m}`);
    if (r.failed.length) console.log(`못 받음 ${r.failed.length}개 — 고른 것은 남겼다. 시댄스 앱을 켜고 같은 저장본으로 --apply 를 다시 돌린다:\n  ${r.failed.join("\n  ")}`);
    console.log(`_컷목록.tsv · 작업 페이지를 새로 썼다(이번 메모는 다음 회차에 '지난 피드백'으로 보인다): ${page}`);
    const stars = starHints(r.okCards);
    if (stars.length) { console.log(`OK 카드 ${stars.length}개 — 앱에서 채택(★)을 켠다(과금 없음):`); for (const s of stars) console.log(`  ${s}`); }
    return;
  }
  const s = reviewSetting(work);
  if (!s.on && !force) {
    console.log(`검수가 꺼져 있다(${s.from}) — 페이지를 만들지 않는다. 결과는 폴더에 받은 그대로 둔다. 이번만 만들려면 --force, 다시 켜려면 --review on`);
    if (bookSetting(work).on) console.log(writeBook());   // 검수를 안 써도 북은 늘 — 받은 것 모두가 OK
    return;
  }
  if (s.unset) console.log(`참고: ${ASK_REVIEW}`);
  if (bookSetting(work).unset) console.log(`참고: ${ASK_BOOK}`);
  const page = writePage();
  const takes = scan().filter((t) => !viewOnly(t.folder));
  const rounds = readRounds().length;
  const fresh = rounds ? takes.filter((t) => !new Set(readRounds()[rounds - 1].keys || []).has(t.key)).length : 0;
  const summary = `${rounds + 1}차 작업 페이지 — 컷 ${new Set(takes.map((t) => `${t.folder}/${t.cut}`)).size}개 · 테이크 ${takes.length}개` +
    `${rounds ? ` (새로 ${fresh}개 · 지난 피드백 ${rounds}회차는 읽기 전용으로)` : ""}`;
  const bookHint = bookSetting(work).on ? `\n  프롬프트 북(사내 양식) — 검수를 저장한 뒤마다 묻지 않고 갱신: ${BOOK_CMD()}` : "";
  if (!serve) {
    const was = readJson(SERVER_FILE);
    const live = was.port && (await ping(was.port))?.work === path.basename(work);
    console.log(`${summary} → ${page}${live ? `\n  검수 서버가 떠 있다 — 저장되는 주소: ${local(was.port)}` : ""}${bookHint}`);
    return;
  }
  const sv = await serverPlan();
  const url = local(sv.port);
  const opener = process.platform === "win32" ? `explorer.exe "${url}"` : `${process.platform === "darwin" ? "open" : "xdg-open"} "${url}"`;
  if (sv.live) {
    console.log(`${summary}\n  저장되는 주소(작업마다 하나 — 떠 있음): ${url}\n  열기: ${opener}\n  파일: ${page}${bookHint}`);
    return;
  }
  console.log(`${summary}\n  검수 서버가 꺼져 있다 — 아래 '띄우기'를 돌린 뒤 --serve 를 한 번 더 돌려 떠 있는지 확인하고 주소를 연다(사용자 PC 의 창은 뜨지 않는다)\n` +
    `  띄우기: ${sv.launch}\n  (그래도 안 뜨면 이 명령을 백그라운드로 — 이 대화가 끝나면 같이 꺼진다: ${sv.direct})\n` +
    `  주소(뜨면): ${url}\n  파일: ${page}${bookHint}`);
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
