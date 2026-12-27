// 두 번 과금 · 상태 오보 시험(12/27) — 진짜 보내기 스크립트를 가짜 앱 · 가짜 커넥터에 돌리고, 보내는 도중 강제로 끈 뒤 같은 명령을 다시 실행해 앱에 몇 번 나갔는지 센다.
//   node tools/resend-test.mjs [스크립트 폴더]      (폴더를 주면 그 스크립트로 — 옛 판이 걸리는지 볼 때)
// 진짜 앱 · 커넥터 · 사용자 폴더 · 돈은 안 건드린다(R16). 운영 스크립트에 시험용 스위치를 두지 않으려고, 자식 프로세스에 미리 읽히는 파일(--import)로
// 커넥터 주소만 가로채고 기다리는 시간을 줄인다. 시계까지 빨리 감는 것은 '10분 무응답'뿐(그 밖에서 감으면 앞 실행의 기록이 미래 시각이 된다).
// 묶음마다 가짜 앱 · 가짜 집을 따로 두고 한꺼번에 돌린다.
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
const calm = () => Object.assign(A, { hold: false, slow: 0, drop: "", flaky: 0, listFail: 0, silent: false, gone: false, refuse: 0, stuck: false });   // 못되게 굴 것 — 시험마다 켠다
calm();
const mkCard = (x) => { const id = `card-${++A.n}`, c = { id, taskId: `task-${A.n}`, status: "running", created: new Date().toISOString(), project: "시험", billing: { name: CODE, id: "b1" }, settings: {}, ...x }; A.cards.set(id, c); return c; };
const finish = (c, status = "succeeded") => { c.status = status; };
const ripe = () => { for (const c of A.cards.values()) if (!A.hold && c.status === "running" && Date.now() - +new Date(c.created) > (A.slow || 60)) finish(c); };
const command = (name, a) => {
  if (name === "projects.list") return { projects: [{ id: "p1", name: "시험", group: "", billing: { name: CODE, id: "b1" }, allowedModels: [SD25], fourK: true, fourK25: true, current: true, shown: true }] };
  if (name === "collections.list") return { collections: [] };
  if (name === "cards.list") { if (A.listFail > 0) { A.listFail--; throw new Error("화면이 답하지 않습니다"); } return { cards: [...A.cards.values()].reverse() }; }
  if (name === "billing.list") return { projects: [{ name: CODE, allow4k25: true }] };
  const c = A.cards.get(a.id); if (!c) throw new Error(`카드를 찾지 못했습니다: ${a.id}`);
  if (name === "card.get") return c;
  if (name === "card.download") { const p = path.join(DL, `${c.id}.mov`); fs.writeFileSync(p, `영상 ${c.id}`); return { path: p }; }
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
    const b = await bodyOf(q); let r; try { r = { status: "done", result: command(b.command, b.args || {}) }; } catch (e) { r = { status: "failed", error: e.message }; }
    if (A.die === b.command) { A.die = ""; answer(a, 200, { ok: true, id: "c1", status: "taken" }); a.on("finish", () => { sd.close(); setTimeout(() => sd.closeAllConnections(), 5); }); return; }   // 받았다고 답한 뒤 앱이 꺼짐
    if (A.drop === "final" && b.command === "card.final") { A.drop = ""; return q.socket.destroy(); }
    return answer(a, 200, { ok: true, id: "c1", ...r });
  }
  if (p === "/api/agent/jobs" && q.method === "POST") {
    const b = await bodyOf(q); A.last = b;
    if (A.refuse) { await sleep(A.refuse); return answer(a, 400, { ok: false, error: "지금은 이 설정을 받을 수 없습니다" }); }   // 한참 뒤에 거절
    A.posts++; if (A.stuck) { A.stuck = false; A.listFail = 1e9; }   // 첫 작업이 들어간 뒤로 목록을 못 읽음
    const j = { id: `job-${++A.n}`, name: b.name, cards: [] }; A.jobs.set(j.id, j);
    const go = () => { if (A.hold) return setTimeout(go, 20); j.cards.push(mkCard({ settings: { ...b.settings, resolution: "480p", draft: true } }).id); }; go();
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
const N = { batches: new Map(), made: 0, n: 0 }, calmN = () => Object.assign(N, { hold: false, drop: false, flaky: 0, listFail: 0, listOk: 0, gone: false }); calmN();
const nb = await listen(async (q, a) => {
  const u = new URL(q.url, "http://x"), p = u.pathname;
  for (const b of N.batches.values()) if (!N.hold && !b.images.length && Date.now() - b.at > 60) { const f = path.join(DL, `${b.id}.png`); fs.writeFileSync(f, `그림 ${b.id}`); b.images = [f]; }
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
    const b = await bodyOf(q), id = b.batch_id || `b-${++N.n}`, dup = N.batches.has(id); if (!dup) { N.made++; N.batches.set(id, { id, at: Date.now(), images: [] }); }
    if (N.drop) { N.drop = false; N.dead = N.old; return q.socket.destroy(); }
    return answer(a, 200, { ok: true, batch_id: id, pid: "p1", duplicate: dup });
  }
  if (p === "/api/batch") { if (N.flaky > 0) { N.flaky--; return q.socket.destroy(); } const b = !N.gone && N.batches.get(u.searchParams.get("batch_id")); if (!b) return answer(a, 404, { ok: false, error: "no_such_batch" });
    const d = b.images.length; return answer(a, 200, { ok: true, done: d, failed: 0, cancelled: 0, count: 1, finished: d === 1, images: b.images, errors: [] }); }
  if (p === "/api/gallery") return answer(a, 200, { items: N.gone ? [] : [...N.batches.values()].filter((b) => !u.searchParams.get("batch_id") || b.id === u.searchParams.get("batch_id")).flatMap((b) => b.images.map((filepath) => ({ filepath, model: GP }))) });
  answer(a, 200, {});
});
return { N, calmN, url: `http://127.0.0.1:${nb.address().port}` };
};

// ------------------------------------------------------------------ 돌리기
const rec = JSON.parse(fs.readFileSync(path.join(REPO, "plugins/freewill-studio/skills/freewill-generate/models.json"), "utf8").replace(/^\uFEFF/, "")), catalog = path.join(TMP, "catalog.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: rec.rules, recommend: rec.models, pricing: {} }));
const CLEAN = { ...process.env };   // 8)이 이 프로세스의 환경을 바꾸기 전 것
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
  r.lines = () => { try { return fs.readFileSync(S, "utf8").trim().split("\n").map((l) => JSON.parse(l)); } catch { return []; } };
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
const parts = [];
// 1) 시댄스 — '또 만들기' 도중 강제로 끄고 같은 명령을 다시
parts.push(async () => {
  const { A, calm, mkCard, finish, N, calmN, start, run } = await bench("sd1");
  const w = work("sd1"), f = video(w, ["a"]);
  const r1 = await run(V, [f]); ok(r1.state("a").state === "done" && A.posts === 1, "시댄스: 보내고 받기까지 됨(시험 바탕)", tail(r1));
  A.hold = true; const k = start(V, [f, ...again("a", "q1")]); await until(() => A.posts === 2); await until(() => k.lines().some((x) => x.ids?.length)); await kill(k); A.hold = false;
  const r2 = await run(V, [f, ...again("a", "q1")]); const n2 = A.posts, r3 = await run(V, [f, ...again("a", "q1")]);
  ok(n2 === 2 && A.posts === 2 && r2.state("a").state === "done" && r3.code === 0, "시댄스 또 만들기: 보내는 중 강제 종료 → 같은 명령 재실행해도 또 안 나가고 이어 받음", `보낸 횟수 ${n2} → ${A.posts}\n${tail(r2)}`);
  const r4 = await run(V, [f, ...again("a", "q2")]); ok(A.posts === 3 && r4.state("a").state === "done", "시댄스 또 만들기: 새 번호(새 견적)로는 한 벌 더 나감", `${A.posts}\n${tail(r4)}`);
});
// 2) 시댄스 — 앱 답을 못 받고 끊김
parts.push(async () => {
  const { A, calm, mkCard, finish, N, calmN, start, run } = await bench("sd2");
  const w = work("sd2"), f = video(w, ["b"]), n = A.posts; A.drop = "job";
  const r1 = await run(V, [f]), r2 = await run(V, [f]);
  ok(A.posts === n + 1 && r1.state("b").state === "unknown" && r2.state("b").state === "unknown", "시댄스 답을 못 받음: 실패가 아니라 확인 못 함 · 다시 실행해도 또 안 나감", `${A.posts - n}회\n${tail(r1)}\n${tail(r2)}`);
});
// 3) 시댄스 — 지켜보기: 앱이 몇 번 늦어도 끝까지, 오래 조용하면 확인 못 함
parts.push(async () => {
  const { A, calm, mkCard, finish, N, calmN, start, run } = await bench("sd3");
  const w = work("sd3"), f = video(w, ["c"]), n = A.posts; A.slow = 1500; const p = start(V, [f]); await until(() => p.state("c").state === "sent"); A.flaky = 2; const r = await p.end;
  ok(r.state("c").state === "done" && A.posts === n + 1 && A.flaky === 0, "시댄스 지켜보기: 앱 답이 한두 번 끊겨도 실패로 알리지 않고 끝까지", tail(r)); calm();
  const f2 = video(w, ["c2"]); A.hold = false; A.slow = 1e9; const q = start(V, [f2], { speed: 400, clock: "1" }); await until(() => q.state("c2").state === "sent"); A.flaky = 1e9; const r2 = await q.end; calm();
  ok(r2.state("c2").state === "unknown" && !r2.lines().some((x) => x.state === "failed"), "시댄스 지켜보기: 10분 넘게 조용하면 실패가 아니라 확인 못 함", tail(r2));
  const r3 = await run(V, [f2]); ok(r3.state("c2").state === "done", "시댄스 지켜보기: 확인 못 한 뒤 다시 실행하면 새로 안 만들고 이어 받음", tail(r3));
});
// 4) 진행 중 개수를 못 읽으면 보내지 않는다
parts.push(async () => {
  const { A, calm, mkCard, finish, N, calmN, start, run } = await bench("cnt");
  const w = work("sd4"), f = video(w, ["d"]), n = A.posts; A.listFail = 1e9; const r = await run(V, [f]); calm();
  ok(A.posts === n && /못 읽어 보내지 않았다/.test(r.text), "시댄스 진행 중 개수: 못 읽으면 0개로 치지 않고 보내지 않음", `${A.posts - n}회\n${tail(r)}`);
  const m = N.made, g = image(work("nb0"), ["d"]); N.listOk = 0; const p = start(I, [g]); await until(() => p.lines().length > 0); N.listFail = 1e9; const r2 = await p.end; calmN();
  ok(N.made === m && !r2.lines().some((x) => ["sent", "done"].includes(x.state)), "나노바나나 진행 중 장수: 못 읽으면 보내지 않음", `${N.made - m}회\n${tail(r2)}`);
});
// 5) 나노바나나 — 또 만들기 강제 종료 · 답을 못 받음 · 지켜보기
parts.push(async () => {
  const { A, calm, mkCard, finish, N, calmN, start, run } = await bench("nb1");
  const w = work("nb1"), f = image(w, ["a"]), n = N.made;
  const r1 = await run(I, [f]); ok(r1.state("a").state === "done" && N.made === n + 1, "나노바나나: 보내고 받기까지 됨(시험 바탕)", tail(r1));
  N.hold = true; const k = start(I, [f, ...again("a", "q1")]); await until(() => N.made === n + 2); await until(() => k.state("a").state === "sent", 5000); await kill(k); N.hold = false;
  const r2 = await run(I, [f, ...again("a", "q1")]); ok(N.made === n + 2 && r2.state("a").state === "done", "나노바나나 또 만들기: 보낸 뒤 강제 종료 → 같은 명령 재실행해도 또 안 만들고 이어 받음", `${N.made - n}회\n${tail(r2)}`);
  await run(I, [f, ...again("a", "q1")]); const n3 = N.made, r2b = await run(I, [f, ...again("a", "q2")]); ok(n3 === n + 2 && N.made === n + 3, "나노바나나 또 만들기: 끝난 뒤 또 불러도 안 나가고, 새 번호로는 한 벌 더", `${n3 - n} → ${N.made - n}\n${tail(r2b)}`);
  const g = image(w, ["b"]), m = N.made; N.drop = true; const r3 = await run(I, [g]); const r4 = await run(I, [g]);
  ok(N.made === m + 1 && r3.state("b").state === "unknown" && r4.state("b").state === "done", "나노바나나 답을 못 받음: 확인 못 함 · 다시 실행하면 같은 묶음을 이어 받음(두 번 안 만듦)", `${N.made - m}회\n${tail(r3)}\n${tail(r4)}`);
  const h = image(w, ["c"]); N.hold = true; const p = start(I, [h]); await until(() => p.state("c").state === "sent"); N.flaky = 2; await until(() => N.flaky === 0); N.hold = false; const r5 = await p.end;
  ok(r5.state("c").state === "done", "나노바나나 지켜보기: 앱 답이 한두 번 끊겨도 끝까지", tail(r5));
  const i = image(w, ["e"]); N.hold = true; const p2 = start(I, [i]); await until(() => p2.state("e").state === "sent"); N.gone = true; const r6 = await p2.end; calmN();
  ok(r6.state("e").state === "unknown", "나노바나나 지켜보기: 앱을 다시 켜 묶음이 사라지면 실패가 아니라 확인 못 함", tail(r6));
});
// 6) 본편 — 한 번에 올리고 받기 · 끊김 · 지운 카드
parts.push(async () => {
  const { A, calm, mkCard, finish, N, calmN, start, run } = await bench("fin");
  const w = work("fin"), dir = path.join(w, "03_video_draft", "S010", "C0010"); fs.mkdirSync(dir, { recursive: true });
  const draftOf = (n) => { const f = path.join(dir, `FW_S010_C0010_V00${n}_480.mov`); fs.writeFileSync(f, "초안"); const c = mkCard({ status: "succeeded", settings: { model: SD25, resolution: "480p", draft: true } });
    const arg = path.join(TMP, `fin${++seq}.json`); fs.writeFileSync(arg, JSON.stringify({ id: c.id, billing: CODE })); return { f, c, args: ["--final", f, `@${arg}`], out: path.join(w, "04_video_final", "S010", "C0010", `FW_S010_C0010_V00${n}_1080.mov`) }; };
  const a = draftOf(1); let n = A.finals; const r1 = await run(V, a.args); ok(A.finals === n + 1 && r1.lines().some((x) => x.state === "done") && fs.existsSync(a.out), "본편: 올리기 → 기다리기 → 받기 한 번에", tail(r1));
  const r1b = await run(V, a.args); ok(A.finals === n + 1 && r1b.lines().some((x) => x.state === "done"), "본편: 다시 불러도 또 올리지 않고 받아 둔 것을 알려 줌", tail(r1b));
  const b = draftOf(2); n = A.finals; A.hold = true; const k = start(V, b.args); await until(() => A.finals === n + 1); await until(() => k.lines().some((x) => x.state === "sent"), 3000); await kill(k); A.hold = false;
  const r2 = await run(V, b.args); ok(A.finals === n + 1 && fs.existsSync(b.out) && r2.lines().some((x) => x.state === "done"), "본편: 기다리다 강제 종료 → 다시 부르면 새로 올리지 않고 이어 받음", `${A.finals - n}회\n${tail(r2)}`);
  const c = draftOf(3); n = A.finals; A.drop = "final"; const r3 = await run(V, c.args), r4 = await run(V, c.args);
  ok(A.finals === n + 1 && r3.lines().some((x) => x.state === "unknown") && !r3.lines().some((x) => x.state === "failed") && fs.existsSync(c.out), "본편: 카드 번호를 못 받고 끊김 → 확인 못 함 · 다시 부르면 앱에서 그 본편을 찾아 받음", `${A.finals - n}회\n${tail(r3)}\n${tail(r4)}`);
  const d = draftOf(4); n = A.finals; A.hold = true; const p = start(V, d.args); await until(() => p.lines().some((x) => x.state === "sent")); for (const [id, x] of A.cards) if (x.finalOf === d.c.taskId) A.cards.delete(id); const t0 = Date.now(), r5 = await p.end; calm();
  ok(r5.lines().some((x) => x.state === "unknown") && Date.now() - t0 < 15000, "본편: 앱에서 지운 카드를 6시간 기다리지 않고 확인 못 함으로 알림", tail(r5));
  const r6 = await run(V, d.args), key = r6.text.match(/"again": "([^"]+)"/)?.[1]; ok(A.finals === n + 1 && key, "본편: 24시간 안에 올린 것이 사라졌으면 묻고 멈춤(또 올릴 번호를 알려 줌)", `${A.finals - n}회\n${tail(r6)}`);
  const arg = path.join(TMP, "again.json"); fs.writeFileSync(arg, JSON.stringify({ id: d.c.id, billing: CODE, again: key || "x" })); await run(V, ["--final", d.f, `@${arg}`]); const n7 = A.finals;
  for (const [id, x] of A.cards) if (x.finalOf === d.c.taskId) A.cards.delete(id); await run(V, ["--final", d.f, `@${arg}`]);
  ok(n7 === n + 2 && A.finals === n + 2, "본편: 그 번호로 한 번만 더 올라가고, 같은 번호를 또 줘도 안 올라감", `${n7 - n} → ${A.finals - n}`);
});
// 6-2) 독립 검토(12/27)가 찾은 길 — 받은 뒤 앱이 꺼짐 · 사람이 취소 · 지난 번호 · 여러 작업 · 앱을 막 켰을 때
const ONE = { model: SD25, resolution: "480p", draft: true }, argOf = (o) => { const f = path.join(TMP, `arg${++seq}.json`); fs.writeFileSync(f, JSON.stringify(o)); return `@${f}`; };
const draftIn = (b, w) => { const dir = path.join(w, "03_video_draft", "S010", "C0010"), f = path.join(dir, "FW_S010_C0010_V001_480.mov"); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, "초안"); return { f, c: b.mkCard({ status: "succeeded", settings: ONE }) }; };
const movs = (w) => { const d = path.join(w, "03_video_draft"); return fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).filter((x) => /mov$/.test(x)).length : 0; };
parts.push(async () => {
  const b = await bench("regen"), c = b.mkCard({ status: "succeeded", settings: ONE }), go = () => b.run(V, ["--do", "card.regenerate", argOf({ id: c.id, billing: CODE })]);
  b.A.die = "card.regenerate"; const r1 = await go(); await b.up(); const r2 = await go();
  ok(b.A.regens === 1 && /들어갔는지 모른다/.test(r1.text) && /이미 보냈다\(앱에 들어갔는지 모름/.test(r2.text), "재생성: 앱이 받은 뒤 꺼지면 확인 못 함 · 같은 명령을 다시 해도 또 안 나감", `${b.A.regens}회\n${tail(r1)}\n${tail(r2)}`);
});
parts.push(async () => {
  const b = await bench("do"), d = draftIn(b, work("do")), r = await b.run(V, ["--do", "card.final", argOf({ id: d.c.id, billing: CODE })]);
  ok(b.A.finals === 1 && r.code === 0, "본편: --do card.final 도 그대로 됨", tail(r));
});
for (const [k, error] of [["취소", "사용자가 작업을 취소했습니다."], ["보내는 순간 취소", "대기열에서 다시 보내는 순간에 취소했어요 — 이미 받아졌으면 카드가 저절로 이어지고 과금돼요."]]) parts.push(async () => {
  const id = `cut${k.length}`, b = await bench(id), d = draftIn(b, work(id)), go = (x) => ["--final", d.f, argOf({ id: d.c.id, billing: CODE, ...x })];
  b.A.hold = true; const p = b.start(V, go()); await until(() => p.lines().some((x) => x.state === "sent")); const f = [...b.A.cards.values()].find((x) => x.finalOf); Object.assign(f, { status: "failed", error }); await p.end; b.A.hold = false;
  const r = await b.run(V, go()), n = b.A.finals; await b.run(V, go({ again: f.id }));
  ok(n === 1 && /사람이 앱에서 취소했다/.test(r.text) && b.A.finals === 2, `본편: 사람이 앱에서 취소한 것(${k})은 묻고 멈춤 · 다시 하라고 할 때만`, `${n} → ${b.A.finals}\n${tail(r)}`);
});
parts.push(async () => {
  const b = await bench("used"), d = draftIn(b, work("used")), go = (x) => b.run(V, ["--final", d.f, argOf({ id: d.c.id, billing: CODE, ...x })]);
  const F = b.mkCard({ finalOf: d.c.taskId, status: "failed", error: "과금됐을 수 있어요", settings: { ...ONE, resolution: "1080p" }, created: new Date(Date.now() - 60000).toISOString() });
  await go(); const n0 = b.A.finals; await go({ again: F.id }); const n1 = b.A.finals; for (const [id, x] of b.A.cards) if (x.finalOf && id !== F.id) b.A.cards.delete(id); const r = await go({ again: F.id });
  ok(n0 === 0 && n1 === 1 && b.A.finals === 1, "본편: 한 번 쓴 번호는 새 본편을 지운 뒤에도 또 안 통함", `${n0} → ${n1} → ${b.A.finals}\n${tail(r)}`);
});
parts.push(async () => {
  const b = await bench("late"), d = draftIn(b, work("late")), go = () => b.run(V, ["--final", d.f, argOf({ id: d.c.id, billing: CODE })]);
  b.A.drop = "final"; await go(); for (const [id, x] of b.A.cards) if (x.finalOf) b.A.cards.delete(id); const r = await go();
  ok(b.A.finals === 1 && r.lines().some((x) => x.state === "unknown") && !r.lines().some((x) => x.state === "failed"), "본편: 확인 못 한 뒤 카드가 아직 안 보일 때 다시 불러도 실패라고 하지 않음", tail(r));
});
parts.push(async () => {
  const b = await bench("two"), w = work("two"), f = video(w, ["a", "b"]); Object.assign(b.A, { slow: 800, stuck: true }); const r = await b.run(V, [f]), n = b.A.posts, got = movs(w); b.calm(); await b.run(V, [f]);
  ok(n === 1 && got === 1 && r.state("a").state === "done" && b.A.posts === 2, "여러 작업: 둘째를 못 넣어도 이미 보낸 첫 작업은 끝까지 지켜보고 받음", `${n} → ${b.A.posts} · 파일 ${got}\n${tail(r)}`);
});
parts.push(async () => {
  const b = await bench("back"), w = work("back"), f = video(w, ["a"]); b.A.slow = 1e9; const p = b.start(V, [f]); await until(() => /a: running/.test(p.text)); b.A.gone = true; const keep = [...b.A.cards]; b.A.cards.clear(); const r = await p.end;
  for (const [k, v] of keep) b.A.cards.set(k, v); b.A.slow = 0; const r2 = await b.run(V, [f]);
  ok(r.state("a").state === "unknown" && b.A.posts === 1 && r2.state("a").state === "done", "앱을 막 켜 카드가 안 보였던 작업: 다시 실행하면 새로 안 만들고 카드로 찾아 이어 받음", `${b.A.posts}회\n${tail(r)}\n${tail(r2)}`);
});
parts.push(async () => {
  const b = await bench("oldnb"), f = image(work("oldnb"), ["a"]); Object.assign(b.N, { old: true, drop: true }); const r = await b.run(I, [f]);
  ok(b.N.made === 1 && r.state("a").state === "unknown", "옛 나노바나나: 보낸 뒤 앱이 꺼져도 실패가 아니라 확인 못 함", tail(r));
});
// 6-3) 둘째 검토(12/27) — '또 만들기'가 확인 못 함인 채 새 번호로 또 부름 · 차례(잠금)를 기다리다 끊김
const goneOf = (r) => r.text.match(/--gone=([0-9a-f]{8})/)?.[1] || "";
parts.push(async () => {
  const b = await bench("open"), f = video(work("open"), ["a"]), go = (id, ...x) => b.run(V, [f, ...again("a", id), ...x]);
  await b.run(V, [f]); b.A.drop = "job"; await go("q1"); const r = await go("q2"), n = b.A.posts, tag = goneOf(r), r2 = await go("q2", `--gone=${tag}`), n2 = b.A.posts; await go("q2", `--gone=${tag}`); const n3 = b.A.posts; await go("q3");
  ok(n === 2 && r.state("a").state === "unknown" && tag && n2 === 3 && r2.state("a").state === "done" && n3 === 3 && b.A.posts === 4, "시댄스 또 만들기: 확인 못 한 채면 새 번호로 불러도 멈추고, 앱에 없다고 확인하면(--gone) 한 번만 더", `${n} → ${n2} → ${n3} → ${b.A.posts} · ${tag}\n${tail(r)}\n${tail(r2)}`);
});
parts.push(async () => {
  const b = await bench("open2"), f = video(work("open2"), ["a"]), go = (id) => b.run(V, [f, ...again("a", id)]);
  b.A.hold = true; const k = b.start(V, [f, ...again("a", "q1")]); await until(() => k.lines().some((x) => x.ids?.length)); await kill(k); b.A.hold = false;
  const r = await go("q2"), n = b.A.posts; await go("q2"); const n2 = b.A.posts; await go("q3");
  ok(n === 1 && r.state("a").state === "done" && n2 === 1 && b.A.posts === 2, "시댄스 또 만들기: 끊긴 것이 앱에 있으면 새 번호로 불러도 이어 받고, 그 뒤 새 번호는 한 벌 더", `${n} → ${n2} → ${b.A.posts}\n${tail(r)}`);
});
parts.push(async () => {
  const b = await bench("opennb"), f = image(work("opennb"), ["a"]), go = (id, ...x) => b.run(I, [f, ...again("a", id), ...x]); Object.assign(b.N, { old: true, drop: true });
  await go("q1"); b.N.dead = false; const r = await go("q2"), n = b.N.made, tag = goneOf(r), r2 = await go("q2", `--gone=${tag}`), n2 = b.N.made; await go("q2", `--gone=${tag}`);
  ok(n === 1 && r.state("a").state === "unknown" && tag && n2 === 2 && b.N.made === 2, "나노바나나 또 만들기: 확인 못 한 채면 새 번호로 불러도 멈추고, 앱에 없다고 확인하면 한 번만 더", `${n} → ${n2} → ${b.N.made} · ${tag}\n${tail(r)}\n${tail(r2)}`);
});
parts.push(async () => {
  const b = await bench("lock"), lock = path.join(b.ENV.TEMP, "freewill-seedance-send.lock"), hold = () => fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, at: Date.now() })), c = b.mkCard({ status: "succeeded", settings: ONE });
  hold(); const r = await b.start(V, ["--do", "card.regenerate", argOf({ id: c.id, billing: CODE })], { clock: "1" }).end;
  ok(b.A.regens === 0 && r.code !== 0 && /20초를 기다리다 멈췄다 — 보내지 않았다\(과금 없음\)/.test(r.text), "재생성: 다른 대화가 넣는 중이면 20초만 기다리고 안 나간 채 멈춤(도구가 60초에 끊기지 않게)", tail(r));
  const d = draftIn(b, work("lock")), p = b.start(V, ["--final", d.f, argOf({ id: d.c.id, billing: CODE })], { clock: "1" }); hold(); await until(() => p.lines().some((x) => x.state === "waiting")); fs.rmSync(lock, { force: true }); await p.end;
  const s = p.lines().filter((x) => x.t === "job").map((x) => x.state), i = s.indexOf("waiting"); ok(b.A.finals === 1 && i >= 0 && s[i + 1] === "sending", "본편: 차례를 기다린 뒤 올리기 직전에 '넣는 중'을 다시 적음(끊겨도 '안 들어감'으로 단정하지 않게)", s.join(" → "));
});
// 6-4) 셋째 검토(12/27) — '확인 못 함'이라고 알린 것은 기록에도 남아, 새 번호로도 확인 없이 안 나간다
parts.push(async () => {
  const b = await bench("lostnb"), f = image(work("lostnb"), ["a"]), go = (id, ...x) => b.run(I, [f, ...again("a", id), ...x]);
  b.N.hold = true; const p = b.start(I, [f, ...again("a", "q1")]); await until(() => p.state("a").state === "sent"); b.N.gone = true; const r = await p.end; b.N.hold = false;
  const r2 = await go("q2"), n = b.N.made, tag = goneOf(r2); b.N.gone = false; b.N.batches.clear(); const r3 = await go("q2", `--gone=${tag}`), n2 = b.N.made; await go("q2", `--gone=${tag}`);
  ok(r.state("a").state === "unknown" && n === 1 && r2.state("a").state === "unknown" && tag && n2 === 2 && r3.state("a").state === "done" && b.N.made === 2, "나노바나나 또 만들기: 앱을 다시 켜 사라진 뒤에는 새 번호로도 묻고, 없다고 확인하면 한 번만", `${n} → ${n2} → ${b.N.made} · ${tag}\n${tail(r)}\n${tail(r2)}\n${tail(r3)}`);
});
for (const [k, script, file] of [["나노바나나", I, image], ["시댄스", V, video]]) parts.push(async () => {   // 보냄으로 적힌 뒤 지켜보던 쪽이 꺼지고 앱도 다시 켜짐 — '확인 못 함'이라고 알릴 틈이 없었다
  const id = script === I ? "rebootnb" : "rebootsd", b = await bench(id), f = file(work(id), ["a"]), go = (q, ...x) => b.run(script, [f, ...again("a", q), ...x]), made = () => (script === I ? b.N.made : b.A.posts);
  b.N.hold = true; b.A.slow = 1e9; const p = b.start(script, [f, ...again("a", "q1")]); await until(() => p.state("a").state === "sent"); await kill(p); await sleep(200);
  const alive = await b.run(script, [f, ...again("a", "q2"), "--dry-run"]);
  b.N.hold = false; b.A.slow = 0; b.N.batches.clear(); b.A.jobs.clear(); b.A.cards.clear();
  const r = await go("q2"), n = made(), tag = goneOf(r), r2 = await go("q3"), n2 = made(), r3 = await go("q3", `--gone=${tag}`), n3 = made(); await go("q3", `--gone=${tag}`);
  ok(/보낼 예정/.test(alive.text) && !/앱에 들어갔는지 모르는/.test(alive.text) && n === 1 && r.state("a").state === "unknown" && tag && n2 === 1 && r2.state("a").state === "unknown" && n3 === 2 && r3.state("a").state === "done" && made() === 2, `${k} 또 만들기: 앞 것이 앱에 보이면 새 번호는 한 벌 더, 안 보이면 새 번호로도 먼저 물음`, `${n} → ${n2} → ${n3} → ${made()} · ${tag}\n${tail(alive)}\n${tail(r)}\n${tail(r3)}`);
});
parts.push(async () => {
  const b = await bench("lostsd"), f = video(work("lostsd"), ["a"]), go = (id) => b.run(V, [f, ...again("a", id)]);
  b.A.slow = 1e9; const p = b.start(V, [f, ...again("a", "q1")], { speed: 400, clock: "1" }); await until(() => p.state("a").state === "sent"); b.A.flaky = 1e9; const r = await p.end; b.calm(); b.A.slow = 0; b.finish([...b.A.cards.values()].at(-1));
  const led = path.join(b.HOME, ".freewill-studio", "seedance-sent.json"); fs.writeFileSync(led, JSON.stringify(JSON.parse(fs.readFileSync(led, "utf8")).map((x) => ({ ...x, at: Date.now() - 1000 }))));   // 빨리 돌린 시계로 적힌 때를 지금으로
  const r2 = await go("q2"), n = b.A.posts, r3 = await go("q3");
  ok(r.state("a").state === "unknown" && n === 1 && r2.lines().some((x) => x.resumed) && r2.state("a").state === "done" && b.A.posts === 2, "시댄스 또 만들기: 끝을 못 보고 확인 못 함이라고 한 뒤 새 번호로 부르면 새로 안 만들고 이어 받고, 그 뒤에는 한 벌 더", `${n} → ${b.A.posts}\n${tail(r2)}\n${tail(r3)}`);
});
// 7) 멀쩡한 프롬프트를 막던 검사 둘 · 막아야 할 것은 그대로
parts.push(async () => {
  const { A, calm, mkCard, finish, N, calmN, start, run } = await bench("lint");
  const w = work("lint"), img = path.join(TMP, "r.png"); fs.writeFileSync(img, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAIAAAB7GkOtAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAABJRU5ErkJggg==", "base64"));
  const dry = (prompt, x = {}) => run(V, [video(w, ["p"], prompt, x), "--dry-run"]), ref = { mode: "multimodal_reference", refs: [{ path: img, why: "시험용 — 가게 간판의 재질만" }] };
  const swap = (s) => PROMPT.replace("At the start she", s), R = PROMPT.replace("The core subject", "[Image 1] defines the shop sign: keep its wood grain only. The core subject");
  const [age, late, code, no, yes] = await Promise.all([dry(swap("A man in his 40s to 50s waits. She")), dry(swap("Women in their early 20s to 30s wait. She")), dry(swap("40s to 50s: she")),
    dry(R.replace("Soft overcast", "Do not copy the framing of [Image 1]. Soft overcast"), ref), dry(R.replace("Soft overcast", "Copy the framing of [Image 1]. Soft overcast"), ref)]);
  const pass = (r) => r.code === 0 && !/고칠 것/.test(r.text);
  ok(pass(age) && pass(late), "프롬프트 검사: 나이대(in his 40s to 50s)를 50초 타임코드로 읽지 않음", tail(age) + tail(late));
  ok(!pass(code) && /타임코드가 50초까지 간다/.test(code.text), "프롬프트 검사: 진짜 타임코드가 길이를 넘으면 그대로 멈춤", tail(code));
  ok(pass(no), "프롬프트 검사: '구도를 베끼지 말라'는 말을 구도 복사로 읽지 않음", tail(no));
  const lean = await Promise.all(["Do not change the framing of [Image 1].", "Never deviate from the composition of [Image 1].", "Shot without cuts and matching the framing of [Image 1].", "The camera does not move and keeps the framing of [Image 1]."].map((s) => dry(R.replace("Soft overcast", `${s} Soft overcast`), ref)));
  const span = await Promise.all(["In 20s-30s she", "Then in 20-30s she"].map((s) => dry(swap(s))));
  ok(lean.every((r) => /구도를 레퍼런스 그림에 맡겼다/.test(r.text)) && span.every((r) => /타임코드가 30초까지 간다/.test(r.text)), "프롬프트 검사: 부정어가 섞였어도 구도를 맡긴 말 · in 뒤의 진짜 타임코드는 그대로 멈춤", [...lean, ...span].map((r) => r.text.slice(-200)).join("\n"));
  ok(!pass(yes) && /구도를 레퍼런스 그림에 맡겼다/.test(yes.text), "프롬프트 검사: 구도를 그림에 맡기면 그대로 멈춤", tail(yes));
});
// 8) 도구 서버까지 — 보내기 도중 프로세스가 죽어도 '실패'가 아니라 '확인 못 함', 같은 견적으로 다시 부르면 또 안 나감, 같은 이름 두 번을 섞지 않음
if (!process.argv[2]) parts.push(async () => {
  const { A, finish, HOME, ENV } = await bench("board");
  Object.assign(process.env, ENV); process.env.FAKE_SPEED = "20"; delete process.env.FREEWILL_CATALOG_FILE; delete process.env.FREEWILL_FROM_BOARD;
  const lib = path.join(REPO, "board-app"); globalThis.__fwFile = (rel) => (rel.startsWith("scripts/") ? path.join(SCRIPTS, path.basename(rel)) : path.join(lib, rel));
  process.chdir(HOME); process.argv.push("--http-only"); const L = await import(pathToFileURL(path.join(lib, "board", "logic.mjs")).href);
  const T = (r) => r?.content?.[0]?.text || "", w = work("board"), spec = (name, x = {}) => ({ manual: VERSION, project: "시험", billing: CODE, work: w, code: "FW", defaults: { output_format: "mov", model: SD25, mode: "text_to_video", ratio: "16:9", duration: 5, output_count: 1, generate_audio: true, draft: true }, jobs: [{ name, scene: "S010", cut: "C0010", prompt: `${PROMPT}\nBoard take ${name}.`, ...x }] });
  const none = await L.callTool("freewill_wait", { work: w, timeout_seconds: 0 }); ok(none.structuredContent?.none === true && !none.structuredContent.all_terminal && !none.structuredContent.poll_after_seconds, "기다리기: 보낸 것이 없으면 '다 끝남'이 아니라 없음", T(none));
  const e1 = await L.callTool("freewill_estimate", { app: "seedance", jobs: spec("x") }), quote = e1.structuredContent?.quote || T(e1).match(/q[a-z0-9]{12,}/)?.[0]; let n = A.posts;
  A.hold = true; const p1 = L.callTool("freewill_send", { app: "seedance", quote }); await until(() => A.posts === n + 1, 30000);
  const sendsAt = (at) => { const d = path.join(at, "05_prompts"); const all = []; const walk = (x) => { for (const f of fs.readdirSync(x, { withFileTypes: true })) f.isDirectory() ? walk(path.join(x, f.name)) : f.name.endsWith(".json") && all.push(path.join(x, f.name)); }; walk(d); for (const f of all) { try { const j = JSON.parse(fs.readFileSync(f, "utf8")); if (Array.isArray(j) && j[0]?.pid) return j; } catch {} } return []; }, list = () => sendsAt(w);
  await until(() => list().length > 0); const s1 = list().at(-1); await sleep(400); try { process.kill(s1.pid, "SIGKILL"); } catch {} const r1 = await p1; A.hold = false;
  const w1 = await L.callTool("freewill_wait", { work: w, send: s1.id, timeout_seconds: 0 }), j1 = w1.structuredContent?.sends?.[0]?.jobs?.[0];
  ok(j1?.state === "unknown" && /새로 만들지 않는다/.test(T(w1)), "도구 서버: 보내는 중 죽으면 실패가 아니라 확인 못 함 · 새로 만들지 말라고", `${T(r1).slice(0, 300)}\n${JSON.stringify(j1)}`);
  const r2 = await L.callTool("freewill_send", { app: "seedance", quote }), w2 = await L.callTool("freewill_wait", { work: w, send: r2.structuredContent?.send?.id, timeout_seconds: 20 });
  ok(A.posts === n + 1 && /완료 1/.test(T(w2)), "도구 서버: 같은 견적 번호로 다시 부르면 또 안 나가고 이어 받음", `${A.posts - n}회\n${T(r2).slice(0, 300)}\n${T(w2).slice(0, 300)}`);
  n = A.posts; const r3 = await L.callTool("freewill_send", { app: "seedance", quote, again: "x" }), w3 = await L.callTool("freewill_wait", { work: w, send: r3.structuredContent?.send?.id, timeout_seconds: 20 }), r4 = await L.callTool("freewill_send", { app: "seedance", quote, again: "x" });
  ok(/새로 만들지 않음/.test(T(r4)) && /한 벌 더 만들려면/.test(T(r4)) && !/다 됨/.test(T(r4)), "도구 서버: 이미 보내 건너뛴 것을 '다 됨'이라고 하지 않고 한 벌 더 만드는 법을 알려 줌", T(r4).slice(0, 500));
  const w1b = await L.callTool("freewill_wait", { work: w, send: s1.id, timeout_seconds: 0 }), wAll = await L.callTool("freewill_wait", { work: w, timeout_seconds: 0 });
  ok(/완료 1/.test(T(w1b)) && !/확인 못 함/.test(T(w1b)) && !/확인 못 함/.test(T(wAll)) && !/건너뜀 [1-9]/.test(T(wAll)), "기다리기: 이어 받아 끝난 것은 옛 '확인 못 함'이 안 남음", `${T(w1b).slice(0, 300)}\n${T(wAll).slice(0, 400)}`);
  ok(A.posts === n + 1 && /완료 1/.test(T(w3)), "도구 서버: 또 만들기를 같은 견적으로 두 번 불러도 한 벌만 나감", `${A.posts - n}회\n${T(r3).slice(0, 300)}\n${T(r4).slice(0, 300)}`);
  // 같은 이름으로 둘을 거의 같이 — 첫 결과를 둘째의 '완료'로 알리지 않는다
  A.slow = 1e9; const e5 = await L.callTool("freewill_estimate", { app: "seedance", jobs: spec("same", { cut: "C0020" }) }), q5 = e5.structuredContent?.quote || T(e5).match(/q[a-z0-9]{12,}/)?.[0], s5 = await L.callTool("freewill_send", { app: "seedance", quote: q5 });
  const s6 = await L.callTool("freewill_send", { app: "seedance", quote: q5, again: "same" }), cards = [...A.cards.values()].slice(-2); finish(cards[0]); A.slow = 1e9;
  const id5 = s5.structuredContent?.send?.id, id6 = s6.structuredContent?.send?.id, w5 = await L.callTool("freewill_wait", { work: w, send: id5, timeout_seconds: 25 }), w6 = await L.callTool("freewill_wait", { work: w, send: id6, timeout_seconds: 0 });
  ok(/완료 1/.test(T(w5)) && w6.structuredContent?.sends?.[0]?.jobs?.[0]?.state === "sent", "기다리기: 같은 이름을 두 번 보냈을 때 첫 결과를 둘째의 완료로 알리지 않음", `${T(w5).slice(0, 200)}\n${T(w6).slice(0, 300)}`);
  for (const c of A.cards.values()) if (c.status === "running") finish(c); await L.callTool("freewill_wait", { work: w, send: id6, timeout_seconds: 25 });
  const all = await L.callTool("freewill_wait", { work: w, timeout_seconds: 0 }); ok(all.structuredContent?.sends?.every((s) => s.counts && !s.jobs?.some((j) => j.state === "done")) && T(all).length < 6000, "기다리기: send 없이 부르면 끝난 것은 개수만 짧게", `${T(all).length}자\n${T(all).slice(0, 500)}`);
  // 한참 뒤 거절 — '보냄'이라고 하지 않는다
  A.refuse = 1500; const q7 = (await L.callTool("freewill_estimate", { app: "seedance", jobs: spec("late", { cut: "C0030" }) })).structuredContent?.quote, r7 = await L.callTool("freewill_send", { app: "seedance", quote: q7 }); A.refuse = 0;
  ok(r7.structuredContent?.send?.failed && /보내지 못함/.test(T(r7)), "도구 서버: 앱이 늦게 거절해도 '보냄'이라고 하지 않음", T(r7).slice(0, 400));
  // 정해진 문장은 견적에서만 — 보낼 때는 견적 글자 그대로, 견적 없이 보내면 넣지 않는다. 고쳐서 대사가 생기면 넣은 문장을 뺀다
  const quotes = () => JSON.parse(fs.readFileSync(path.join(HOME, ".freewill-studio", "board", "quotes.json"), "utf8")), promptOf = (q) => quotes()[q]?.jobs?.jobs?.[0]?.prompt || "", LINE = "No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.";
  const bare = `${PROMPT.replace(` ${LINE}`, "").replaceAll("sign", "crate")}\nQuiet take.`, q8 = (await L.callTool("freewill_estimate", { app: "seedance", jobs: spec("line", { cut: "C0040", prompt: bare, no_dialogue: true }) })).structuredContent?.quote;
  A.slow = 0; const r8 = await L.callTool("freewill_send", { app: "seedance", quote: q8 }), sent = String(A.last?.prompt || ""); await L.callTool("freewill_wait", { work: w, send: r8.structuredContent?.send?.id, timeout_seconds: 25 });
  n = A.posts; const r9 = await L.callTool("freewill_send", { app: "seedance", jobs: spec("line2", { cut: "C0050", prompt: bare.replace("Quiet", "Calm"), no_dialogue: true }) });
  ok(promptOf(q8) === `${bare}\n${LINE}` && sent === promptOf(q8) && !/정해진 문장/.test(T(r9)), "정해진 문장: 견적에서만 넣고, 보낼 때는 견적 글자 그대로", `${promptOf(q8).slice(-160)}\n${sent.slice(-160)}\n${T(r9).slice(0, 300)}`);
  const q10 = (await L.callTool("freewill_estimate", { app: "seedance", base: q8, edits: [{ find: "Quiet take.", replace: "She says to the street in Korean: {문 열었어요}" }] })).structuredContent?.quote;
  const q11 = (await L.callTool("freewill_estimate", { app: "seedance", base: q8, edits: [{ find: "Quiet take.", replace: "Slow take." }] })).structuredContent?.quote;
  ok(q10 && !promptOf(q10).includes("No dialogue") && promptOf(q11) === promptOf(q8).replace("Quiet", "Slow"), "정해진 문장: 고쳐서 대사가 생기면 도구가 넣었던 '대사 없음'을 뺌", `${promptOf(q10).slice(-200)}\n${promptOf(q11).slice(-200)}`);
  const q12 = (await L.callTool("freewill_estimate", { app: "seedance", base: q8, jobs: { jobs: [{ name: "line", prompt: `${bare.replace("Quiet take.", "A neon sign glows.")}\n${LINE}` }] } })).structuredContent?.quote, e13 = await L.callTool("freewill_estimate", { app: "seedance", jobs: spec("line3", { cut: "C0070", prompt: bare.replace("Quiet take.", "She explains the bouquet to a customer.") }) });
  ok(promptOf(q12).split(LINE).length === 2 && !promptOf(e13.structuredContent?.quote).includes(LINE) && /no_dialogue: true/.test(T(e13)), "정해진 문장: 안 적으면 짐작해 넣지 않고 한 칸만 더하면 된다고 알리며, 쓴 쪽이 직접 적은 문장은 안 지움", `${promptOf(q12).slice(-200)}\n${T(e13).slice(0, 900)}`);
  // 견적 번호 없이 또 만들기 — 칸 순서만 바꿔 다시 불러도 한 벌
  const flip = (v) => (Array.isArray(v) ? v.map(flip) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).reverse().map((k) => [k, flip(v[k])])) : v), J = spec("same", { cut: "C0020" }); n = A.posts;
  const f1 = await L.callTool("freewill_send", { app: "seedance", jobs: J, again: "same" }); await L.callTool("freewill_wait", { work: w, send: f1.structuredContent?.send?.id, timeout_seconds: 25 }); const f2 = await L.callTool("freewill_send", { app: "seedance", jobs: flip(J), again: "same" });
  ok(A.posts === n + 1, "도구 서버: 견적 없이 또 만들기를 칸 순서만 바꿔 다시 불러도 한 벌만 나감", `${A.posts - n}회\n${T(f1).slice(0, 300)}\n${T(f2).slice(0, 300)}`);
  // 확인 못 한 채 새 견적으로 또 만들기 — 도구 말로 막고, 앱에 없다고 확인했을 때만(set.gone)
  const est = async () => (await L.callTool("freewill_estimate", { app: "seedance", jobs: spec("lost", { cut: "C0060" }) })).structuredContent?.quote, qa = await est(), qb = await est(); n = A.posts; A.drop = "job";
  await L.callTool("freewill_send", { app: "seedance", quote: qa, again: "lost" }); const g1 = await L.callTool("freewill_send", { app: "seedance", quote: qb, again: "lost" }), tag = T(g1).match(/set\.gone="([0-9a-f]{8})"/)?.[1], n1 = A.posts;
  const g2 = await L.callTool("freewill_send", { app: "seedance", quote: qb, again: "lost", set: { gone: tag } });
  ok(n1 === n + 1 && tag && !/--gone|--again/.test(T(g1)) && A.posts === n + 2, "도구 서버: 확인 못 한 또 만들기는 새 견적으로도 안 나가고, set.gone 으로 확인하면 한 번만", `${n1 - n} → ${A.posts - n}\n${T(g1).slice(0, 700)}\n${T(g2).slice(0, 300)}`);
  await L.callTool("freewill_wait", { work: w, send: g2.structuredContent?.send?.id, timeout_seconds: 25 }); const gAll = await L.callTool("freewill_wait", { work: w, timeout_seconds: 0 });
  ok(!/확인 못 함/.test(T(gAll).split("\n")[0]), "기다리기: 앱에 없다고 확인하고 다시 받은 뒤에는 옛 '확인 못 함'이 안 남음", T(gAll).slice(0, 600));
  // 여럿이 한꺼번에 확인 못 함 — 멈춤 글이 잘려도 번호는 다 온다 · 앞 것을 이어 받은 것을 '한 벌 더 보냄'이라고 하지 않는다
  const w8 = work("board8"), names = Array.from({ length: 6 }, (_, i) => `S010_C0${i + 10}0_florist_shop`), many = { ...spec("x"), work: w8, jobs: names.map((name, i) => ({ name, scene: "S010", cut: `C0${i + 10}0`, prompt: `${PROMPT.replace("opening her shop", `opening shop ${name}`)}\nBoard take ${name}.` })) }, est8 = async () => (await L.callTool("freewill_estimate", { app: "seedance", jobs: many })).structuredContent?.quote;
  const kill8 = async () => { try { process.kill(sendsAt(w8).at(-1).pid, "SIGKILL"); } catch {} await sleep(300); }, send8 = (quote, x = {}) => L.callTool("freewill_send", { app: "seedance", quote, again: names.join(","), ...x });
  const h1 = await est8(); n = A.posts; A.slow = 1e9; await send8(h1); await until(() => A.posts === n + 6, 30000); await sleep(1500); await kill8();
  A.gone = true; A.cards.clear(); await L.callTool("freewill_wait", { work: w8, send: (await send8(h1)).structuredContent?.send?.id, timeout_seconds: 40 });
  const k2 = await send8(h1), tags = T(k2).match(/set\.gone="([0-9a-f,]+)"/)?.[1]?.split(",") || [], before = A.posts; A.gone = false; A.jobs.clear(); A.slow = 0; const k3 = await send8(h1, { set: { gone: tags.join(",") } }); await L.callTool("freewill_wait", { work: w8, send: k3.structuredContent?.send?.id, timeout_seconds: 40 });
  ok(before === n + 6 && new Set(tags).size === 6 && T(k2).includes(`again="${names.join(",")}"`) && A.posts === before + 6, "도구 서버: 확인 못 한 작업이 여럿이어도 다시 보낼 번호가 잘리지 않고 다 옴", `${before - n} → ${A.posts - before} · 번호 ${tags.length}\n${T(k2).slice(0, 1800)}\n${T(k3).slice(0, 300)}`);
  // 앱에는 들어갔는데 이쪽이 끊긴 또 만들기 → 새 견적으로 '한 벌 더' — 앞 것을 이어 받았을 뿐인데 '보냄'이라고 하지 않는다
  const w9 = work("board9"), one = async () => (await L.callTool("freewill_estimate", { app: "seedance", jobs: { ...spec("keep"), work: w9 } })).structuredContent?.quote, u1 = await one(), u2 = await one(); n = A.posts; A.hold = true; A.slow = 6000;
  const up = L.callTool("freewill_send", { app: "seedance", quote: u1, again: "keep" }); await until(() => A.posts === n + 1, 20000); await sleep(600); try { process.kill(sendsAt(w9).at(-1).pid, "SIGKILL"); } catch {} await up; A.hold = false;
  const k4 = await L.callTool("freewill_send", { app: "seedance", quote: u2, again: "keep" }), k5 = await L.callTool("freewill_wait", { work: w9, send: k4.structuredContent?.send?.id, timeout_seconds: 25 });
  ok(A.posts === n + 1 && /새로 만들지 않음/.test(T(k4)) && /이어 받음 1/.test(T(k4)) && /한 벌 더 만들려면/.test(T(k4)) && !/보냄 — /.test(T(k4)) && /완료 1/.test(T(k5)) && /이어 받은 것/.test(T(k5)), "도구 서버: 앞의 또 만들기를 이어 받은 것을 '보냄'이라고 하지 않고 새로 나간 것이 없다고 말함", `${A.posts - n}\n${T(k4).slice(0, 700)}\n${T(k5).slice(0, 300)}`);
  // 9) 정해진 문장 — 쓴 쪽이 적었을 때만 넣고, 그래도 어긋나는 말이 보이면 안 넣는다
  const m = { model: SD25, mode: "text_to_video", noDialogue: true }, mm = { ...m, noMusic: true }, setLine = (p, o) => L.setLine(p, o).line;
  ok(/^No dialogue or narration/.test(setLine("A florist opens her shop.\nSound: soft guitar.", m)) && !setLine(PROMPT, m) && !setLine("She says {문 열었어요}. No subtitles.", m) && !setLine("A florist opens her shop.", { ...m, mode: "edit_video" }) && !setLine("A florist opens her shop.", { ...m, model: "happywan" }) &&
    /no BGM/.test(setLine("A florist opens her shop. No music.", mm)) && !setLine("A florist opens her shop.", { ...m, noDialogue: false }) && !setLine('A title card reads "OPEN".', m), "정해진 문장: 대사 없음 · 무음 문장이 빠진 것만 채움(대사 · 편집 · 다른 모델 · 화면 글자는 그대로)");
  const leave = ["A lighthouse at dusk.\n【Chapter One】 fades in at the lower centre at 1s and holds to 3s.", 'A lighthouse at dusk. The title "Chapter One" fades in at the lower centre.', "The subtitle appears at the bottom of the frame in time with the line.", 'A lighthouse. Text overlay: "SALE 50%" in the lower third.',
    'Two friends at a bar. Mina: "Let\'s go."', 'He mutters "not again" and turns.', "He mutters under his breath and turns.", "She tells him the story again.", 'A city at night. Voiceover, calm female: "The city never sleeps."', 'They say "cheers" and drink.', "The host greets the camera: “Welcome back.”", "她低声说：“别走。” 他停下脚步。", "她走过石桥，水面反光。", "彼女が「行かないで」とつぶやく。",
    "Mina is singing a lullaby to the baby.", "The crowd chants the anthem.", "Mina sings on screen, in Korean: {천천히 걸어도 돼} No background music.", "0-3s no music, only rain. From 3s a solo cello enters, quiet. No dialogue or narration. No subtitles.", "No score for the first two seconds, then a slow theme rises. No dialogue. No subtitles.", "She bites into an apple and laughs.", "A neon sign flickers above the bar.", "【Chapter One】\nA lighthouse at dusk.", "Extend [Video 1] forward. The door opens.",
    "She explains the bouquet to a customer at the counter.", "She is on the phone with her mother, upset.", "She slurps noodles from a bowl.", "End card with the brand name in white.", "He apologizes, then thanks them.", "He takes a drag and exhales.", "A cat meows at the closed door."];
  const put = ["A woman walks along a pier at dusk, wind in her coat.\nSound: waves, distant gulls.", "【Generation Goal】\nA red car crosses a desert road.\n【Sound】Wind and tyres on gravel."], hush = ["Rain on a tin roof, a cat asleep. No music.", "Waves and wind, no background music. No dialogue, no subtitles."], loud = ["A busker plays accordion. No background music.", "No music until she opens the door. Rain.", "She explains the plan to him. No music."];
  const bad = [...leave.filter((p) => setLine(p, m)), ...loud.filter((p) => setLine(p, mm)), ...put.filter((p) => !/^No dialogue/.test(setLine(p, m))), ...hush.filter((p) => !/no BGM\. No dialogue/.test(setLine(p, mm))), ...(/spoken lines/.test(setLine("She whispers {괜찮아} in Korean. No music.", { ...m, noDialogue: false, noMusic: true })) ? [] : ["{대사} + 음악 없음"])];
  ok(!bad.length, "정해진 문장: 대사 · 노래 · 화면 글자 · 입 연기 · 부분 무음이 비치면 안 넣음", bad.join("\n"));
});
await Promise.all(parts.map((f) => f().catch((e) => ok(false, "시험이 멈춤", e.stack))));
process.chdir(os.tmpdir());
console.log(`\n${out.filter(Boolean).length} / ${out.length}`);
process.exit(out.every(Boolean) ? 0 : 1);
