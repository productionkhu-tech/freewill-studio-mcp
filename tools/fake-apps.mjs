// 가짜 시댄스 · 나노바나나 · 커넥터 — 보내기 시험들이 같이 쓴다(resend-test · report-test). 진짜 앱 · 커넥터 · 사용자 폴더 · 돈은 안 건드린다(R16).
// 부르는 시험의 첫 인자가 폴더면 그 폴더의 보내기 스크립트로 돌린다(옛 판이 걸리는지 볼 때). 묶음(bench)마다 가짜 앱 · 가짜 집이 따로라 한꺼번에 돌려도 안 섞인다.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os"; import crypto from "node:crypto";
import { spawn } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), SCRIPTS = process.argv[2] ? path.resolve(process.argv[2]) : path.join(REPO, "plugins", "freewill-studio", "scripts");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-resend-")); process.on("exit", () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {} });
const out = [], ok = (c, s, why = "") => { out.push(!!c); console.log(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 1800).replace(/\n/g, "\n    ")}`}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(20); } return false; };

const PRE = path.join(TMP, "pre.mjs");
fs.writeFileSync(PRE, `const S = Number(process.env.FAKE_SPEED) || 1, st = globalThis.setTimeout, now = Date.now.bind(Date), t0 = now(), f0 = globalThis.fetch;
globalThis.setTimeout = (f, ms = 0, ...a) => st(f, ms / S, ...a); if (process.env.FAKE_CLOCK) Date.now = () => Math.round(t0 + (now() - t0) * S);
let n = 0;
globalThis.fetch = async (u, o) => { const s = String(u?.url || u); if (/^http:\\/\\/127\\.0\\.0\\.1[:/]/.test(s)) return f0(u, o);
  const p = new URL(s).pathname; if (p === "/usage/me") return Response.json({ ok: true, apps: { seedance: { used: 1, limit: 500 }, nanobanana: { used: 1, limit: 500 } } });
  if (p === "/usage") return Response.json({ ok: true, id: "u" + process.pid + "-" + ++n, used: 1, limit: 500 }); if (p === "/usage/settle") return Response.json({ ok: true });
  throw new Error("시험에서 바깥에 나가려 함: " + s); };\n`);
const NODE_OPTIONS = `--import=${pathToFileURL(PRE).href}`;
const dlDir = () => fs.mkdtempSync(path.join(TMP, "dl-"));   // 받은 파일 자리는 묶음마다 — 카드 번호가 같아(card-6) 한 자리면 서로 지운다
const answer = (res, code, b, type = "application/json") => { res.writeHead(code, { "Content-Type": type }); res.end(typeof b === "string" ? b : JSON.stringify(b)); };
const listen = async (fn) => { for (;;) { const s = http.createServer(fn); await new Promise((r) => s.listen(0, "127.0.0.1", r)); try { await (await fetch(`http://127.0.0.1:${s.address().port}/ping`)).text(); return s; } catch { s.close(); } } };
const bodyOf = (q) => new Promise((r) => { let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => { try { r(JSON.parse(b || "{}")); } catch { r({}); } }); });

// ------------------------------------------------------------------ 가짜 시댄스 — 카드 · 본편(초안 하나에 같은 해상도 하나) · 상태
const VERSION = "26.12.2101-test", SD25 = "dreamina-seedance-2-5-260628", mode = (id, image, video, audio) => ({ id, name: id, refs: { image, video, audio }, ratioLocked: false, durationLocked: false, returnLastFrame: false });
const FEATURES = ["send-any-project", "agent_model_defaults", "asset_refs", "wait_reason", "card_flags"], CODE = "시험 코드";
const manual = { app: "seedance", appVersion: "26.12.2101", version: VERSION, features: FEATURES, ratios: { seedance: ["16:9", "9:16"], omni: ["16:9"] }, outputCount: { min: 1, max: 3 },
  settings: Object.fromEntries(["model", "mode", "ratio", "duration", "resolution", "output_count", "generate_audio", "draft", "output_format"].map((k) => [k, k])),
  models: [{ id: SD25, name: "Seedance 2.5", provider: "byteplus", guide: "sd25-pe", needsGrant: false, duration: { min: 4, max: 30, auto: true }, resolutions: ["480p", "720p", "1080p", "4k"], fourKNeedsGrant: false, defaults: { resolution: "480p", ratio: "16:9", duration: 5 },
    draft: { defaultOn: true, resolution: "480p", final: "1080p", finals: ["1080p", "4k"] }, outputFormats: [{ id: "mov", label: "mov", isDefault: true }, { id: "mp4", label: "mp4", isDefault: false }], modes: [mode("text_to_video", 0, 0, 0), mode("multimodal_reference", 30, 10, 10)], tasks: null, notes: [] }] };
const fakeSd = async () => {
const DL = dlDir();
const A = { jobs: new Map(), cards: new Map(), posts: 0, finals: 0, regens: 0, n: 0 };
const calm = () => Object.assign(A, { hold: false, slow: 0, drop: "", flaky: 0, listFail: 0, silent: false, gone: false, refuse: 0, stuck: false, dlSlow: 0, dlFail: 0, badLast: "", clash: false, hideFinals: false, getFail: false });   // 못되게 굴 것 — 시험마다 켠다
calm();
const mkCard = (x) => { const id = `card-${++A.n}`, c = { id, taskId: `task-${A.n}`, status: "running", created: new Date().toISOString(), project: "시험", billing: { name: CODE, id: "b1" }, settings: {}, ...x }; A.cards.set(id, c); return c; };
const finish = (c, status = "succeeded") => { c.status = status; };
const ripe = () => { for (const c of A.cards.values()) if (!A.hold && c.status === "running" && Date.now() - +new Date(c.created) > (A.slow || 60)) finish(c); };
const command = (name, a) => {
  if (name === "projects.list") return { projects: [{ id: "p1", name: "시험", group: "", billing: { name: CODE, id: "b1" }, allowedModels: [SD25], fourK: true, fourK25: true, current: true, shown: true }] };
  if (name === "collections.list") return { collections: [] };
  if (name === "cards.list") { if (A.listFail > 0) { A.listFail--; throw new Error("화면이 답하지 않습니다"); } if (A.clash) throw new Error('이름이 "시험" 인 프로젝트가 2개입니다 — projectId 로 지정하세요');   // 이름이 같은 프로젝트가 둘
    return { cards: [...A.cards.values()].reverse().filter((c) => !(A.hideFinals && c.finalOf)) }; }   // hideFinals = 본편이 최근 100개 밖
  if (name === "billing.list") return { projects: [{ name: CODE, allow4k25: true }] };
  const c = A.cards.get(a.id); if (!c) throw new Error(`카드를 찾지 못했습니다: ${a.id}`);
  if (name === "card.get") { if (A.getFail && c.finalOf) throw new Error("앱이 바빠 카드를 못 읽었습니다"); return c; }
  if (name === "card.download") { if (A.dlFail > 0) { A.dlFail--; throw new Error("영상을 내려받지 못했습니다"); } const p = path.join(DL, `${c.id}.mov`); fs.writeFileSync(p, `영상 ${c.id}`); return { path: p }; }
  if (name === "card.final") {
    const res = a.resolution || "1080p"; if ([...A.cards.values()].some((x) => x.finalOf === c.taskId && x.settings.resolution === res && x.status !== "failed")) throw new Error(`이 Draft로 만든 ${res} 본편이 이미 있습니다`);
    A.finals++; const f = mkCard({ finalOf: c.taskId, settings: { ...c.settings, draft: false, resolution: res } }); return { card: f.id, project: f.project, billing: f.billing };
  }
  if (name === "card.regenerate") { A.regens++; const f = mkCard({ settings: { ...c.settings } }); return { cards: [f.id], project: f.project, billing: f.billing }; }
  throw new Error(`없는 명령: ${name}`);
};
const jobShow = (j) => ({ ok: true, id: j.id, name: j.name, project: "시험", status: j.cards.length ? (j.cards.every((id) => ["succeeded", "failed"].includes(A.cards.get(id)?.status)) ? "done" : "sent") : "taken", messages: j.cards.map((id) => A.cards.get(id)).filter(Boolean) });
const sd = await listen(async (q, a) => {
  const u = new URL(q.url, "http://x"), p = u.pathname; ripe();
  if (p === "/ping") return answer(a, 200, {});
  if (A.silent) return;   // 답하지 않는다(연결은 붙어 있음)
  if (p === "/api/team") return answer(a, 200, { known: true, team: "시험팀" });
  if (p === "/api/agent/manual") return answer(a, 200, { ok: true, version: VERSION, manual, text: "# 가짜 설명서" });
  if (p === "/api/agent/status") return answer(a, 200, { ok: true, screenAlive: true, project: "시험", billing: CODE, allowedModels: [SD25], fourK: true, fourK25: true, generating: 0, billingReady: true, composer: true, pending: 0, features: FEATURES, manualVersion: VERSION, manualStale: false });
  if (p === "/api/agent/commands" && q.method === "POST") {
    const b = await bodyOf(q); if (A.dlSlow && b.command === "card.download") { A.downloads = (A.downloads || 0) + 1; await sleep(A.dlSlow); }   // 큰 영상은 받는 데 한참 걸린다
    let r; try { r = { status: "done", result: command(b.command, b.args || {}) }; } catch (e) { r = { status: "failed", error: e.message }; }
    if (A.die === b.command) { A.die = ""; answer(a, 200, { ok: true, id: "c1", status: "taken" }); a.on("finish", () => { sd.close(); setTimeout(() => sd.closeAllConnections(), 5); }); return; }   // 받았다고 답한 뒤 앱이 꺼짐
    if (A.drop === "final" && b.command === "card.final") { A.drop = ""; return q.socket.destroy(); }
    return answer(a, 200, { ok: true, id: "c1", ...r });
  }
  if (p === "/api/agent/jobs" && q.method === "POST") {
    const b = await bodyOf(q); A.last = b;
    if (A.refuse) { await sleep(A.refuse); return answer(a, 400, { ok: false, error: "지금은 이 설정을 받을 수 없습니다" }); }   // 한참 뒤에 거절
    A.posts++; if (A.stuck) { A.stuck = false; A.listFail = 1e9; }   // 첫 작업이 들어간 뒤로 목록을 못 읽음
    const j = { id: `job-${++A.n}`, name: b.name, cards: [] }; A.jobs.set(j.id, j);
    const go = () => { if (A.hold) return setTimeout(go, 20); const n = Math.max(1, +b.settings?.output_count || 1);
      for (let i = 0; i < n; i++) j.cards.push(mkCard({ settings: { ...b.settings, resolution: "480p", draft: true }, ...(A.badLast && i === n - 1 ? { status: "failed", error: A.badLast } : {}) }).id); }; go();
    if (A.drop === "job") { A.drop = ""; return q.socket.destroy(); }
    return answer(a, 200, { ok: true, id: j.id });
  }
  const m = p.match(/^\/api\/agent\/jobs\/(.+)$/);
  if (m) { if (A.flaky > 0) { A.flaky--; return q.socket.destroy(); } const j = !A.gone && A.jobs.get(decodeURIComponent(m[1])); return j ? answer(a, 200, jobShow(j)) : answer(a, 404, { error: "요청을 찾지 못했습니다" }); }
  answer(a, 404, { error: "없음" });
});
const port = sd.address().port;
return { A, calm, mkCard, finish, url: `http://127.0.0.1:${port}`, up: () => new Promise((r) => sd.listen(port, "127.0.0.1", r)) };
};

// ------------------------------------------------------------------ 가짜 나노바나나 — 묶음(부르는 쪽이 준 번호면 두 번 안 만든다) · 갤러리
const GP = "gemini-3-pro-image", SPECS = `const MODEL_SPECS = {\n  "${GP}": { resolutions: ["1K","2K","4K"], aspects: ["auto","1:1","16:9"], refLimit: 14 },\n};\nconst SOTA_MODELS = ["${GP}"];`;
const fakeNb = async () => {
const DL = dlDir();
const N = { batches: new Map(), made: 0, n: 0 }, calmN = () => Object.assign(N, { hold: false, drop: false, flaky: 0, listFail: 0, listOk: 0, gone: false, few: 0 }); calmN();
const nb = await listen(async (q, a) => {
  const u = new URL(q.url, "http://x"), p = u.pathname;
  for (const b of N.batches.values()) if (!N.hold && !b.images.length && Date.now() - b.at > 60) { b.images = Array.from({ length: Math.max(1, b.count - N.few) }, (_, i) => { const f = path.join(DL, `${b.id}${i ? `_${i}` : ""}.png`); fs.writeFileSync(f, `그림 ${b.id} ${i}`); return f; }); }   // few = 덜 나온 장수
  const open = [...N.batches.values()].filter((b) => !b.images.length).length;
  if (p === "/ping") return answer(a, 200, {});
  if (N.dead) return q.socket.destroy();
  if (p === "/") return answer(a, 200, '<meta name="nb-csrf" content="tok">', "text/html");
  if (p === "/static/app.js") return answer(a, 200, SPECS, "text/javascript");
  if (p === "/api/projects") { if (N.listOk > 0) N.listOk--; else if (N.listFail > 0) { N.listFail--; return q.socket.destroy(); }
    return answer(a, 200, { projects: [{ pid: "p1", name: "시험탭", outstanding: open }], active: "p1", features: N.old ? [] : ["agent_pid", "caller_batch_id"], restoring: false }); }
  if (p === "/api/billing/state") return answer(a, 200, { ok: true, confirmed: true, tab: "시험탭", team_id: "t1", project_id: "pj1" });
  if (p === "/api/billing/catalog") return answer(a, 200, { teams: [{ id: "t1", name: "시험팀" }], projects: [{ id: "pj1", name: "시험프로젝트" }] });
  if (p === "/api/refs") return answer(a, 200, { refs: [] });
  if (p === "/api/settings" && q.method === "POST") return answer(a, 200, { ok: true });
  if (p === "/api/settings") return answer(a, 200, { model: GP, resolution: "1K", aspect: "auto", quality: "medium", count: 1, output_format: "png", openai_bg_transparent: false });
  if (p === "/api/generate") {
    const b = await bodyOf(q), id = b.batch_id || `b-${++N.n}`, dup = N.batches.has(id); if (!dup) { N.made++; N.batches.set(id, { id, at: Date.now(), images: [], count: Math.max(1, +(b.count ?? b.settings?.count) || 1) }); }
    if (N.drop) { N.drop = false; N.dead = N.old; return q.socket.destroy(); }
    return answer(a, 200, { ok: true, batch_id: id, pid: "p1", duplicate: dup });
  }
  if (p === "/api/batch") { if (N.flaky > 0) { N.flaky--; return q.socket.destroy(); } const b = !N.gone && N.batches.get(u.searchParams.get("batch_id")); if (!b) return answer(a, 404, { ok: false, error: "no_such_batch" });
    const d = b.images.length, bad = d ? b.count - d : 0; return answer(a, 200, { ok: true, done: d, failed: bad, cancelled: 0, count: b.count, finished: d > 0, images: b.images, errors: bad ? ["안전 필터에 걸림"] : [] }); }
  if (p === "/api/gallery") return answer(a, 200, { items: N.gone ? [] : [...N.batches.values()].filter((b) => !u.searchParams.get("batch_id") || b.id === u.searchParams.get("batch_id")).flatMap((b) => b.images.map((filepath) => ({ filepath, model: GP }))) });
  answer(a, 200, {});
});
return { N, calmN, url: `http://127.0.0.1:${nb.address().port}` };
};

// ------------------------------------------------------------------ 돌리기
const rec = JSON.parse(fs.readFileSync(path.join(REPO, "plugins/freewill-studio/skills/freewill-generate/models.json"), "utf8").replace(/^\uFEFF/, "")), catalog = path.join(TMP, "catalog.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: rec.rules, recommend: rec.models, pricing: {} }));
const CLEAN = { ...process.env };   // 도구 서버 시험이 이 프로세스의 환경을 바꾸기 전 것
let seq = 0;
// 묶음 하나의 자리 — 가짜 앱 둘과 가짜 집(보낸 기록 · 표가 거기 남는다)
const bench = async (name) => {
  const S1 = await fakeSd(), N1 = await fakeNb(), HOME = path.join(TMP, `home-${name}`), TEMP = path.join(TMP, `temp-${name}`);
  for (const d of [path.join(HOME, ".freewill-studio"), path.join(HOME, "Documents"), TEMP]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(HOME, ".freewill-studio", "ticket.json"), JSON.stringify({ ticket: `${Buffer.from(JSON.stringify({ e: "test@example.com", x: Date.now() + 30 * 864e5 })).toString("base64url")}.sig`, account: "test@example.com" }));
  const ENV = { FREEWILL_SD_URL: S1.url, FREEWILL_NB_URL: N1.url, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "A"), LOCALAPPDATA: path.join(HOME, "L"), TEMP, TMP: TEMP, TMPDIR: TEMP, NODE_OPTIONS, FREEWILL_FROM_BOARD: "1", FREEWILL_CATALOG_FILE: catalog };
const start = (script, args, { speed = 40, clock = "" } = {}) => {
  const S = path.join(TMP, `st${++seq}.jsonl`), p = spawn(process.execPath, [path.join(SCRIPTS, script), ...args], { env: { ...CLEAN, ...ENV, FREEWILL_STATUS_FILE: S, FAKE_SPEED: String(speed), FAKE_CLOCK: clock } });
  const r = { p, text: "", code: null }; p.stdout.on("data", (c) => (r.text += c)); p.stderr.on("data", (c) => (r.text += c));
  const t = setTimeout(() => p.kill("SIGKILL"), 60000); r.end = new Promise((d) => p.on("close", (code) => { clearTimeout(t); r.code = code; d(r); }));
  r.file = S; r.lines = () => { try { return fs.readFileSync(S, "utf8").trim().split("\n").map((l) => JSON.parse(l)); } catch { return []; } };
  r.state = (n) => r.lines().filter((x) => x.t === "job" && (!n || x.name === n)).pop() || {};
  return r;
};
const run = (...a) => start(...a).end;
  await run(V, ["--manual"]);   // 설명서 버전을 기억해 둔다(본편 명령이 본다)
  return { ...S1, ...N1, HOME, ENV, start, run };
};
const work = (name) => { const w = path.join(TMP, name); fs.mkdirSync(path.join(w, "05_prompts", "review"), { recursive: true }); return w; };
const PROMPT = "【Generation Goal】Generate a florist opening her shop after the rain. The core subject is the florist, and the principal event is her setting out the sign.\n" +
  "【Event Script】At the start she unlocks the door. Principal event: she carries a wooden sign outside and sets it on the wet pavement. At the end she stands beside the sign, the door open behind her.\n" +
  "【Camera】A 35mm lens at eye level, slow push-in. Soft overcast light.\n【Sound】Light rain from the awning. No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.";
const jobsFile = (o) => { const f = path.join(TMP, `jobs${++seq}.json`); fs.writeFileSync(f, JSON.stringify(o)); return f; };
const video = (w, names, prompt = PROMPT, x = {}) => jobsFile({ manual: VERSION, project: "시험", billing: CODE, work: w, code: "FW", defaults: { output_format: "mov", model: SD25, mode: "text_to_video", ratio: "16:9", duration: 5, output_count: 1, generate_audio: true, draft: true },
  jobs: names.map((name, i) => ({ name, scene: "S010", cut: `C00${i + 1}0`, prompt: `${prompt.replace("opening her shop", `opening shop ${name}`)}\nTake ${name}.`, ...x })) });
const image = (w, names) => jobsFile({ tab: "시험탭", billing: "시험팀 · 시험프로젝트", work: w, code: "FW", jobs: names.map((name, i) => ({ name, scene: "S010", cut: `C00${i + 1}0`, model: GP, prompt: `A quiet kitchen at dawn, soft window light from the left, take ${name}` })) });
const V = "send-to-seedance.mjs", I = "send-to-nanobanana.mjs", again = (n, id) => [`--again=${n}`, `--again-id=${id}`], tail = (r) => `${r.text.slice(-900)}\n${JSON.stringify(r.lines().slice(-4))}`;
const kill = async (r) => { r.p.kill("SIGKILL"); await r.end; };
export { REPO, SCRIPTS, TMP, out, ok, sleep, until, VERSION, SD25, CODE, GP, bench, work, PROMPT, jobsFile, video, image, V, I, again, tail, kill };
export const nextSeq = () => ++seq;
// 묶음을 한꺼번에 돌리고 센다
export const finish = async (parts) => {
  await Promise.all(parts.map((f) => f().catch((e) => ok(false, "시험이 멈춤", e.stack))));
  process.chdir(os.tmpdir());
  console.log(`\n${out.filter(Boolean).length} / ${out.length}`);
  process.exit(out.every(Boolean) ? 0 : 1);
};
