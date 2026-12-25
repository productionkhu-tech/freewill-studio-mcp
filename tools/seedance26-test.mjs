// 시댄스 2.6 · 2.6 Flash 도입 준비 시험(12/16) — 요구 대장 R29.
//   node tools/seedance26-test.mjs
// 1) 저장소: 추천표(앱에 있으면 2.6 이 계열 SOTA) · 계열 SOTA 줄 · 공식 가이드(2.6 전용이 없어 2.5 공식 스킬 — 나오면 저절로 바뀜) · 값 · 사내 쓰는 법 16절
// 2) 보내기 점검: 가짜 시댄스 앱(2.6 이 든 설명서 · 상태 · 프로젝트 목록만 답함)에 send-to-seedance.mjs --dry-run.
//    2.6 은 480p 가 없어 초안 해상도를 앱 설명서에서 읽는다 — 카드 · 예상 값 · 놓을 곳(초안 폴더 · 꼬리)이 설명서를 따르는지, 2.5 는 그대로 480p 인지.
//    진짜 앱 · 돈 · 사용자 폴더 · 사용 기록은 안 건드린다(가짜 집 · 가짜 임시 폴더 · 작업 폴더도 시험 폴더 안 — R16).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const TMP = path.join(os.tmpdir(), `fw-sd26-${process.pid}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const out = []; const ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 900).replace(/\n/g, "\n    ")}`}`);
const read = (p) => fs.readFileSync(p, "utf8").replace(/\r/g, "");
const imp = (p) => import(new URL(`file:///${path.join(REPO, p).replace(/\\/g, "/")}`).href);
const S26 = "dreamina-seedance-2-6-261215", F26 = "dreamina-seedance-2-6-flash-261215", S25 = "dreamina-seedance-2-5-260628", F25 = "dreamina-seedance-2-5-flash-261115", S20 = "dreamina-seedance-2-0-260128";

// ------------------------------------------------------------------ 1) 저장소
const models = JSON.parse(read(path.join(GEN, "models.json")));
const tierN = (t) => ({ sota: 0, recommended: 1, other: 2 })[t] ?? 3;
const video = Object.entries(models.models).filter(([, m]) => m.kind === "video").sort(([, a], [, b]) => tierN(a.tier) - tierN(b.tier) || (a.rank ?? 99) - (b.rank ?? 99));
const M = models.models;
const ranks = video.map(([, m]) => m.rank);
ok(video[0]?.[0] === S25 && video[1]?.[0] === S26 && M[S26].tier === "sota" && M[S25].tier === "sota" && /영상 기본 추천/.test(M[S25].summary) && /콕 집었을 때만/.test(M[S26].summary) && /1080p 바로 최종/.test(M[S26].summary) &&
  models.rules.some((r) => /영상 기본 추천은 Seedance 2\.5/.test(r) && /일단은 시댄스는 2\.5 가 디폴트/.test(r) && /별표/.test(r)) && M[F26]?.tier === "recommended" && M[F26].app === "seedance" &&
  new Set(ranks).size === ranks.length && /480p 없음/.test(M[S26].summary) && /앱 목록에 없으면 권하지 않는다/.test(M[S26].summary) && /앱 목록에 없으면 권하지 않는다/.test(M[F26].summary) &&
  M[S25].useFor.includes("480p 초안") && !M[F26].useFor.includes("4K") && M[F26].useFor.includes("1080p"),
  "추천: 시댄스 기본은 2.5(사용자 12/21 — 초안 → 본편) · 2.6 은 콕 집었을 때만 1080p 바로 최종 · 2.6 Flash 는 선택지(1080p 됨 · 4K 없음) · 순위가 겹치지 않음",
  JSON.stringify(video.slice(0, 4).map(([id, m]) => [id, m.tier, m.rank])));
const rule = models.rules.find((r) => /^Seedance 2\.6/.test(r)) || "";
ok(/480p 가 없다/.test(rule) && /초안이 없다\(앱 설명서 — 바로 최종/.test(rule) && /기본 추천이 아니다 — 사용자가 2\.6 을 콕 집었을 때만/.test(rule) && /1080p 로 바로 최종/.test(rule) && /sd25-pe/.test(rule) && /16절/.test(rule) && /allowedModels/.test(rule) && /2\.5 480p 초안 → 2\.5 본편/.test(rule) &&
  models.rules.some((r) => /2\.6 · Flash 는 초안이 없다/.test(r)) && models.rules.some((r) => /2\.6 은 초안이 없어 늘 해상도를 정해 바로 최종/.test(r)) && !models.rules.some((r) => /2\.6 초안/.test(r)) && !models.rules.some((r) => /기본은 초안 480p/.test(r)),
  "추천: 2.6 다른 점 규칙 한 줄(초안 없음 — 실제 앱 26.12.2001 · 480p 없음 · 2.5 공식 스킬 · 16절 · 앱 목록에 없으면 안 권함)", rule);
// 공식 소개 원페이저(12/17) — 2.6 은 전 과정 주력, 2.6 Flash 로 콘티 안을 비교하고 고른 안을 2.6 으로(다시 만드는 것 — 같은 테이크를 키우는 초안과 다르다)
ok(/전 과정 주력/.test(M[S26].summary) && M[F26].useFor.includes("콘티 비교") && /콘티 안을 빨리 비교하고 고른 안을 2\.6 으로 최종/.test(M[F26].summary) && /테이크가 바뀐다/.test(M[F26].summary) &&
  /2\.5 480p 초안 → 2\.5 본편/.test(rule) && /2\.6 Flash — 앱에 있을 때, 없으면 2\.5 Flash\)로 비교 → 고른 안을 2\.6 으로 다시/.test(rule) && /테이크가 바뀐다/.test(rule) && /초안이 없다/.test(M[S26].summary),
  "추천: 2.6 Flash 는 공식 권장 흐름(콘티 안 비교 → 고른 안을 2.6 으로 다시) · 2.6 은 전 과정 주력 · 여러 안을 볼 때 길 둘(2.6 은 초안 없음)", JSON.stringify({ s26: M[S26].summary, f26: M[F26].summary }));
const { sotaParts } = await imp("sync/app-tables.js");
const fam = sotaParts([S25, F25, S26, F26, S20, "happywan"]);
ok(fam[0] === `Seedance \`${S26}\`(빠른 것 \`${F26}\`)` || fam[0] === `Seedance \`${S26}\` · 빠른 것 \`${F26}\``, "계열: 시댄스 SOTA 줄은 2.6 · 빠른 것 2.6 Flash(이름의 버전으로 저절로)", fam.join(" · "));

// 공식 가이드 — 서버(board/logic.mjs guideTopicsFor)가 고르는 방식 그대로
const sources = JSON.parse(read(path.join(REPO, "sync", "sources.json")));
const versions = read(path.join(GEN, "official", "VERSIONS.md"));
const topicsFor = (id) => {
  const rows = versions.split("\n"), start = rows.findIndex((l) => /^\| 앱 모델 ID/.test(l)), got = [];
  for (const l of start < 0 ? [] : rows.slice(start + 2)) {
    if (!l.startsWith("|")) break;
    const [pat, top] = l.split("|").slice(1, 3).map((c) => [...c.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
    if ((pat || []).some((p) => /^[\w.*-]{1,60}$/.test(p) && new RegExp(p, "i").test(id))) for (const t of top || []) if (/^official:/.test(t)) got.push(t.replace("official:", ""));
  }
  return [...new Set(got)].sort().join(",");
};
const route = (sources.routes || []).find((r) => r.families.includes("seedance-2-6"));
// 동기화가 새 공식 스킬의 계열을 짐작하는 함수(sync.mjs inferFamilies)를 원문에서 꺼내 돌린다 — sd26-pe 가 나오면 seedance-2-6 이 되어 위 줄이 저절로 빠진다
const syncSrc = read(path.join(REPO, "sync", "sync.mjs"));
const fnAt = syncSrc.indexOf("function inferFamilies(s) {"), fnEnd = syncSrc.indexOf("\n}\n", fnAt);
const inferFamilies = new Function(`${syncSrc.slice(fnAt, fnEnd + 2)}\nreturn inferFamilies;`)();
const want = { [S26]: "sd25-pe/<앱 mode>", [F26]: "sd25-pe/<앱 mode>", [S25]: "sd25-pe,sd25-pe/<앱 mode>", [F25]: "sd25-pe,sd25-pe/<앱 mode>", [S20]: "sd2-pe" };
const gotT = Object.fromEntries(Object.keys(want).map((id) => [id, topicsFor(id)]));
ok(route && route.guides.join() === "official:sd25-pe/<앱 mode>" && route.families.every((p) => /^[\w.*-]{1,60}$/.test(p)) && /sd26-pe/.test(route.note) && /일단 2\.5 처럼/.test(route.note) &&
  !sources.docs.some((d) => /seedance-2-6/.test(d.url || "")) &&
  Object.entries(want).every(([id, w]) => gotT[id] === w) && inferFamilies({ name: "sd26-pe", description: "Seedance 2.6 prompt" }).includes("seedance-2-6") &&
  sources.watch.some((w) => /arkdocs-en/.test(w.source) && w.adopt === true),
  "공식 가이드: 2.6 은 2.5 공식 스킬(sd25-pe 모드별)로 — 2.6 공식 스킬(sd26-pe)이 나오면 감시가 붙이고 이 길은 저절로 빠짐 · 2.0 은 그대로", JSON.stringify(gotT));

// 값 — 추천표에 적은 모델이라 앱 배포 전에도 동기화가 미리 받는다(BytePlus 값표에 2.6 줄이 있다, 12/16)
const pricing = JSON.parse(read(path.join(GEN, "official", "pricing.json")));
const P = pricing.models || pricing.pricing || pricing;
const res = (id) => Object.keys(P[id]?.byResolution || {}).map((r) => r.toLowerCase()).sort().join(",");
ok(P[S26]?.unit === "per_second" && res(S26) === "1080p,4k,720p" && /^1080p(,480p)?,720p$/.test(res(F26)) && P[S26].byResolution["720p"] > P[S25].byResolution["720p"] &&
  P[F26].byResolution["720p"] < P[S26].byResolution["720p"],
  "값: 2.6 · 2.6 Flash 값이 추천표만으로 미리 붙음(2.6 은 480p 없음 · Flash 는 4K 없음, 480p 는 12/25 값표에 새로 생김 · 2.6 이 2.5 보다 조금 비쌈)", JSON.stringify({ [S26]: P[S26]?.byResolution, [F26]: P[F26]?.byResolution }));

const sp = read(path.join(GEN, "references", "seedance-prompting.md"));
const s16 = sp.slice(sp.indexOf("## 16. 시댄스 2.6"));
ok(/^시댄스\(2\.0 · 2\.5 · 2\.6\) 영상 프롬프트/m.test(sp) && /프롬프트는 일단 2\.5 처럼 쓴다\(사용자 12\/21\)/.test(s16) && !/설명서는 아직 없다/.test(s16) && /\*\*시댄스 2\.6 은 16절\*\*/.test(sp) && sp.includes("## 16. 시댄스 2.6") &&
  /이 문서 1~12절\(모드별은 8절\)을 그대로 쓴다/.test(s16) && /sd26-pe/.test(s16) && /720p · 1080p · 4K \(480p 없음\)/.test(s16) && /초안이 없다 · 480p 가 없다/.test(s16) && /\*\*없음 — 바로 최종\*\*\(앱 26\.12\.2001 설명서\)/.test(s16) && !/초안 모드 있음/.test(s16) &&
  /480p 초안으로 싸게 많이 보고 같은 테이크를 키우는 흐름이면 2\.5/.test(s16) && /2\.6 Flash 는 1080p 가 된다/.test(s16) && /공식 수치\(12\/25\)로는 2\.6 이 2\.5 와 같다/.test(s16) && /그림 10 · 영상 5 · 소리 5/.test(s16) && /아직 실측 전/.test(s16),
  "사내 쓰는 법: 영상 16절(2.5 틀 그대로 · 480p 없음 · 초안 없음(실제 앱) · 2.6 Flash 1080p · 한도는 설명서 · 실측 전)", s16.slice(0, 400));
ok(/공식 소개 원페이저\(12\/17\)/.test(s16) && /2\.6 Flash 로 콘티 안을 빨리 비교 → 고른 안을 2\.6 으로 최종/.test(s16) && /3840×2160/.test(s16) && /1920×1080/.test(s16) &&
  /여러 안을 빨리 볼 때 길이 둘/.test(s16) && !/2\.6 초안 → 2\.6 본편/.test(s16) && /공식 견본 프롬프트는 줄글이다/.test(s16) && /보내기 점검은 블록을 강요하지 않고/.test(s16) && /\[Image N\]/.test(s16) &&
  /점검은 그대로 둔다/.test(s16) && /사용자에게 묻는다/.test(s16),
  "사내 쓰는 법: 16절 공식 원페이저(권장 흐름 · 가장 큰 화면 · 여러 안 길 둘 · 견본은 줄글 · 구도 점검은 실측 뒤 사용자에게)", s16.slice(0, 1200));

// ------------------------------------------------------------------ 2) 가짜 시댄스 앱(2.6 이 든 설명서 — 초안 해상도는 시험용 720p: 2.6 의 실제 초안 해상도는 아직 모른다)
const VERSION = "26.12.1601-test";
const mode = (id, image, vid, aud, extra = {}) => ({ id, name: id, refs: { image, video: vid, audio: aud }, ratioLocked: false, durationLocked: false, returnLastFrame: false, ...extra });
const sdModes = [mode("text_to_video", 0, 0, 0), mode("multimodal_reference", 30, 10, 10), mode("extend_video", 0, 3, 0)];
const fmt = [{ id: "mov", label: "mov", isDefault: true }, { id: "mp4", label: "", isDefault: false }];
const sdModel = (id, name, resolutions, draft) => ({ id, name, provider: "byteplus", guide: "sd25-pe", needsGrant: false, duration: { min: 4, max: 30, auto: true },
  resolutions, fourKNeedsGrant: false, defaults: { resolution: resolutions[0], ratio: "16:9", duration: 5 }, draft, outputFormats: fmt, modes: sdModes, tasks: null, notes: [] });
const sd26 = sdModel(S26, "Seedance 2.6", ["720p", "1080p", "4k"], { defaultOn: true, resolution: "720p", final: "1080p", finals: ["1080p", "4k"] });
const sd25 = sdModel(S25, "Seedance 2.5", ["480p", "720p", "1080p", "4k"], { defaultOn: true, resolution: "480p", final: "1080p", finals: ["1080p", "4k"] });
const sd20 = { ...sdModel(S20, "Seedance 2.0", ["480p", "720p", "1080p"], null), guide: "sd2-pe", duration: { min: 4, max: 15, auto: true } };
const FEATURES = ["send-any-project", "agent_model_defaults", "asset_refs", "wait_reason", "card_flags"];
const manual = { app: "seedance", appVersion: "26.12.1601", version: VERSION, features: FEATURES, ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] },
  outputCount: { min: 1, max: 3 }, settings: Object.fromEntries(["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format"].map((k) => [k, k])),
  models: [sd26, sd25, sd20] };
const ALLOWED = [S26, S25, S20];
let FOURK25 = true;   // 4K 권한(크레딧 시트) — 실제 앱 모양 시험에서 끈다
const project = () => ({ id: "p1", name: "시험", group: "", billing: { name: "시험 코드", id: "b1" }, allowedModels: ALLOWED, fourK: true, fourK25: FOURK25, current: true, shown: true });
const json = (res, code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "GET" && u.pathname === "/api/team") return json(res, 200, { known: true, team: "시험팀" });   // 앱 읽기(read-local-apps)가 켜짐을 보는 곳
  if (req.method === "GET" && u.pathname === "/api/agent/manual") return json(res, 200, { ok: true, version: VERSION, manual, text: "# 가짜 설명서" });
  if (req.method === "GET" && u.pathname === "/api/agent/status") return json(res, 200, { ok: true, screenAlive: true, project: "시험", billing: "시험 코드", allowedModels: ALLOWED,
    fourK: true, fourK25: FOURK25, generating: 0, billingReady: true, composer: true, pending: 0, features: FEATURES, manualVersion: VERSION, manualStale: false });
  if (req.method === "POST" && u.pathname === "/api/agent/commands") {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
      const { command } = JSON.parse(b || "{}");
      const result = command === "projects.list" ? { projects: [project()] } : command === "collections.list" ? { collections: [] } : command === "cards.list" ? { cards: [] } : {};
      json(res, 200, { ok: true, id: "c1", status: "done", result });
    });
    return;
  }
  if (req.method === "POST" && u.pathname === "/api/agent/jobs") return json(res, 500, { error: "시험 서버는 보내기를 받지 않는다" });   // dry-run 만 — 혹시 나가면 실패로 드러나게
  json(res, 404, { error: "없음" });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const SD = `http://127.0.0.1:${server.address().port}`;
const HOME = path.join(TMP, "home"); fs.mkdirSync(HOME, { recursive: true });
const FAKE_TEMP = path.join(TMP, "temp"); fs.mkdirSync(FAKE_TEMP, { recursive: true });
const WORK = path.join(TMP, "work"); fs.mkdirSync(path.join(WORK, "05_prompts", "review"), { recursive: true });
const catalog = path.join(TMP, "catalog.json");
// 값은 시험용 고정 값(초당) — 공식 값이 바뀌어도 이 시험은 그대로
const per = (byResolution) => ({ vendor: "BytePlus", kind: "video", unit: "per_second", currency: "USD", byResolution, basis: "시험" });
fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: models.models,
  pricing: { [S26]: per({ "720p": 0.244, "1080p": 0.603, "4k": 0.972 }), [S25]: per({ "480p": 0.103, "720p": 0.231, "1080p": 0.569, "4k": 0.914 }), [S20]: per({ "480p": 0.07, "720p": 0.15, "1080p": 0.37 }) } }));
let n = 0;
const dry = (jobs, extra = {}) => new Promise((done) => {
  const f = path.join(TMP, `jobs_${++n}.json`);
  fs.writeFileSync(f, JSON.stringify({ manual: VERSION, project: "시험", billing: "시험 코드", defaults: { output_format: "mov" }, jobs, ...extra }, null, 2));
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-seedance.mjs"), f, "--dry-run"], {
    env: { ...process.env, FREEWILL_SD_URL: SD, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "AppData"), TEMP: FAKE_TEMP, TMP: FAKE_TEMP, TMPDIR: FAKE_TEMP,
      FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog },
  });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c));
  const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(o); });
});
// 2.5 공식 틀(sd25-pe)로 쓴 프롬프트 — 끝 상태가 빠진 것
const TPL = "【Generation Goal】Generate a florist opening her shop after the rain. The core subject is the florist, and the principal event is her setting out the sign.\n" +
  "【Event Script】At the start she unlocks the door. Principal event: she carries a wooden sign outside and sets it on the wet pavement.\n" +
  "【Camera】A 35mm lens at eye level, slow push-in. Soft overcast light.\n【Sound】Light rain from the awning, a soft acoustic guitar.";
const job = (extra = {}) => ({ name: "a", model: S26, mode: "text_to_video", ratio: "16:9", duration: 5, output_count: 1, generate_audio: true, prompt: TPL, ...extra });
const cost = (x) => `$${x.toFixed(x < 0.1 ? 3 : 2)}`;

let t = await dry([job({ draft: false, resolution: "1080p" }), job({ name: "b", model: S20, draft: false, resolution: "720p", prompt: TPL })]);
ok(/a: 【Event Script】 에 끝 상태가 없다/.test(t) && /a: 대사 없는 장면 제약이 없다/.test(t) && !/b: 【Event Script】 에 끝 상태가 없다/.test(t),
  "점검: 2.6 에도 2.5 공식 틀 점검(끝 상태 · 대사 없는 장면) — 2.0 에는 안 붙음(회귀)", t);
t = await dry([job({ mode: "extend_video", ratio: "adaptive", draft: false, resolution: "1080p",
  refs: [{ path: (fs.writeFileSync(path.join(TMP, "v1.mp4"), "x"), path.join(TMP, "v1.mp4")), why: "시험용 — 이어 붙일 원본, 이 영상의 인물 · 장소를 그대로 잇는다" }],
  prompt: "Extend [Video 1] forward. The florist turns the sign to OPEN and steps back inside; at the end she stands behind the counter, smiling. No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text." })]);
ok(/a: 연장인데 '같은 대상 하나' 문장이 없다/.test(t), "점검: 2.6 연장에도 '같은 대상 하나' 문장(2.5 공식 틀)", t);

const OKP = TPL.replace("on the wet pavement.", "on the wet pavement. At the end she stands beside the sign, hands on her apron, the door open behind her.") + "\nNo dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.";
const place = { work: WORK, code: "ABC" };
t = await dry([job({ draft: true, scene: "S010", cut: "C0010", prompt: OKP })], place);
ok(/resolution=720p\(초안\)/.test(t) && !/480p\(초안\)/.test(t) && t.includes(`약 ${cost(0.244 * 5)} (720p 5초 × 1편)`) &&
  /→ 놓을 곳 03_video_draft\/S010\/C0010\/ABC_S010_C0010_V001_720\.mov/.test(t),
  "점검: 2.6 초안은 설명서의 초안 해상도로 — 카드 · 예상 값 · 놓을 곳(초안 폴더 · 꼬리 _720)", t);
t = await dry([job({ model: S25, draft: true, scene: "S010", cut: "C0020", prompt: OKP })], place);
ok(/resolution=480p\(초안\)/.test(t) && t.includes(`약 ${cost(0.103 * 5)} (480p 5초 × 1편)`) && /→ 놓을 곳 03_video_draft\/S010\/C0020\/ABC_S010_C0020_V001_480\.mov/.test(t),
  "점검: 2.5 초안은 그대로 480p(회귀 — 카드 · 값 · _480 · 초안 폴더)", t);
t = await dry([job({ draft: false, resolution: "1080p", scene: "S010", cut: "C0030", prompt: OKP }), job({ name: "c", model: S20, draft: false, resolution: "480p", scene: "S010", cut: "C0040", prompt: OKP })], place);
ok(/→ 놓을 곳 04_video_final\/S010\/C0030\/ABC_S010_C0030_V001_1080\.mov/.test(t) && /→ 놓을 곳 03_video_draft\/S010\/C0040\/ABC_S010_C0040_V001_480\.mov/.test(t),
  "점검: 바로 최종은 04_video_final · 초안 아닌 480p 는 예전처럼 03_video_draft(회귀)", t);
// 공식 견본(원페이저 12/17)처럼 줄글로 쓴 프롬프트 — 끝 상태 · 대사 없는 장면 제약이 글 안에 있으면 블록 없이도 나간다
const PROSE = "A 5-second, 16:9 live-action shot of a florist opening her shop after the rain. Only one florist appears throughout: a woman in her thirties with short black hair and a green apron.\n\n" +
  "She unlocks the glass door, carries a wooden sign outside and sets it on the wet pavement while the camera slowly pushes in at eye level. " +
  "At the end she stands beside the sign, hands on her apron, the door open behind her.\n\n" +
  "Sound: light rain dripping from the awning and her footsteps on wet stone. No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.";
t = await dry([job({ draft: false, resolution: "1080p", scene: "S010", cut: "C0050", prompt: PROSE })], place);
ok(!/멈춤:/.test(t) && !/【/.test(PROSE) && /→ 놓을 곳 04_video_final\/S010\/C0050\/ABC_S010_C0050_V001_1080\.mov/.test(t),
  "점검: 2.6 은 줄글 프롬프트(공식 견본 모양)도 통과 — 블록을 강요하지 않음", t);

// 실제 앱 모양(시댄스 26.12.2001 설명서 — 2.6 은 draft 가 없고 4K 는 권한) — 초안을 적으면 멈추고, 바로 최종은 카드에 '초안 없음', 권한 없는 4K 는 멈춤
sd26.draft = null; sd26.fourKNeedsGrant = true; FOURK25 = false;
const tDraft = await dry([job({ draft: true, prompt: OKP })]);
const tFinal = await dry([job({ resolution: "1080p", scene: "S010", cut: "C0060", prompt: OKP })], place);
const t4k = await dry([job({ resolution: "4k", prompt: OKP })]);
const tNoRes = await dry([job({ prompt: OKP })]);
sd26.draft = { defaultOn: true, resolution: "720p", final: "1080p", finals: ["1080p", "4k"] }; sd26.fourKNeedsGrant = false; FOURK25 = true;
ok(/dreamina-seedance-2-6-261215 은 초안\(draft\)이 없다/.test(tDraft) && !/멈춤:/.test(tFinal) && /초안=없음\(바로 최종\)/.test(tFinal) && !/draft 를 안 적었다/.test(tFinal) &&
  /→ 놓을 곳 04_video_final\/S010\/C0060\/ABC_S010_C0060_V001_1080\.mov/.test(tFinal) && /4K 권한이 없다/.test(t4k) && /F열 '4K 허용'/.test(t4k) &&
  /resolution 를 안 적었다 — 앱 설정을 따르지 않는다\. 초안이 없어 바로 최종으로 나간다 — 사용자가 해상도를 말하지 않았으면 1080p/.test(tNoRes),
  "점검: 2.6 실제 앱 모양(26.12.2001 — 초안 없음 · 카드에 '초안 없음' · 바로 최종 04_video_final · 4K 는 과금 코드 권한 · 해상도 없으면 멈추고 1080p 안내)", `${tDraft}\n----\n${tFinal}\n----\n${t4k}\n----\n${tNoRes}`);

// 앱 읽기(read-local-apps) — 별표 · 이름 버전으로는 시댄스 계열 최고가 2.6 이어도, 추천표 1순위(2.5)를 기본이라고 같이 적는다(사용자 12/21)
const rlaOut = await new Promise((done) => {
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs")], {
    env: { ...process.env, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "AppData"), LOCALAPPDATA: path.join(HOME, "AppData", "Local"), TEMP: FAKE_TEMP, TMP: FAKE_TEMP, TMPDIR: FAKE_TEMP,
      FREEWILL_NB_URL: "http://127.0.0.1:1", FREEWILL_SD_URL: SD, FREEWILL_CATALOG_FILE: catalog },
  });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c));
  const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(o); });
});
const famLine = rlaOut.split("\n").find((l) => /계열 SOTA/.test(l) && /Seedance: `/.test(l)) || "";
ok(famLine.includes(`Seedance: \`${S26}\``) && famLine.includes(`기본 추천은 \`${S25}\`(추천표 1순위`),
  "앱 읽기: 계열 SOTA 줄이 2.6 이어도 기본 추천은 추천표 1순위 2.5 라고 같이 적음(사용자 12/21)", famLine || rlaOut.slice(0, 1500));

// 본편 받기(--save-final) — 초안 꼬리가 480 이 아니어도(2.6) 본편 꼬리로 바꾼다. 앱 카드가 있어야 돌아서 원문으로 본다(동작은 final-board-test 가 2.5 꼴로 본다)
const send = read(path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-seedance.mjs"));
const stemRe = /const finalStem = \/_\(\?:\\d\{3,4\}\|4k\)\$\/i\.test\(stem\) \? stem\.replace\(\/_\(\?:\\d\{3,4\}\|4k\)\$\/i, tail\)/;
const swap = (stem, tail) => (/_(?:\d{3,4}|4k)$/i.test(stem) ? stem.replace(/_(?:\d{3,4}|4k)$/i, tail) : `${stem}${tail}`);
ok(stemRe.test(send) && swap("ABC_S010_C0010_V001_720", "_1080") === "ABC_S010_C0010_V001_1080" && swap("ABC_S010_C0010_V001_480", "_4k") === "ABC_S010_C0010_V001_4k" &&
  swap("ABC_S010_C0010_V001", "_1080") === "ABC_S010_C0010_V001_1080" && /const SD25UP = /.test(send) && !/\/seedance-2-5\/\.test\(model/.test(send),
  "본편 받기: 초안 꼬리(_480 · _720 …)를 본편 꼬리로 · 2.5 전용 점검은 '2.5 이후 세대'로", "");

server.close();
fs.rmSync(TMP, { recursive: true, force: true });
console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
