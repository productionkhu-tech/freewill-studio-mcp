// GitHub 에서 못 받을 때도 커넥터가 시작 지침을 주는가 — 시간 제한 · 마지막으로 잘 받은 사본 · 지침 버전(12/27). 12/27 까지는 파일 하나만 503 이어도
// freewill_start 전체가 실패했고, 하나가 멈추면 답이 오지 않았다. 가짜 GitHub(이 저장소 파일) · 가짜 KV · 가짜 시계라 네트워크 없이 몇 초.
//   node tools/connector-fallback-test.mjs [커넥터 폴더]      폴더를 주면 그 코드로 본다(고치기 전 코드가 걸리는지 볼 때)
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath, pathToFileURL } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), FROM = path.resolve(process.argv[2] || path.join(REPO, "connector"));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-fallback-")); process.on("exit", () => fs.rmSync(TMP, { recursive: true, force: true }));
const out = [], ok = (c, name, why = "") => out.push(`${c ? "✓" : "✗"} ${name}${c ? "" : `\n    ${String(why).slice(0, 900)}`}`);
const GEN = "plugins/freewill-studio/skills/freewill-generate/", GUIDE = `${GEN}GUIDE.md`, ASSETS = `${GEN}references/assets.md`, SEND = "plugins/freewill-studio/scripts/send-to-nanobanana.mjs";

// ------------------------------------------------------------------ 가짜 시계 — 할 일이 다 멈추면 가장 이른 타이머로 건너뛴다. 타이머도 없으면 '영영 안 옴'
const real = setTimeout; let now = Date.now(), timers = [];
Date.now = () => now;
globalThis.setTimeout = (f, ms = 0, ...a) => { const t = { at: now + ms, f: () => f(...a) }; timers.push(t); return t; };
globalThis.clearTimeout = (t) => { timers = timers.filter((x) => x !== t); };
const run = async (p) => {
  const t0 = now; let r = null; p.then((v) => { r = { v }; }, (e) => { r = { v: { error: String(e) } }; });
  for (let idle = 0; ; idle++) {
    await new Promise((go) => real(go, 2));
    if (r) return { v: r.v, sec: (now - t0) / 1000 };
    if (idle < 5) continue;
    if (timers.length) { const t = timers.reduce((a, b) => (b.at < a.at ? b : a)); clearTimeout(t); now = Math.max(now, t.at); t.f(); idle = 0; } else if (idle > 250) return { v: { hung: true }, sec: Infinity };
  }
};

// ------------------------------------------------------------------ 가짜 GitHub · KV
const disk = new Map(), read = (rel) => { if (!disk.has(rel)) { const f = path.join(REPO, rel); disk.set(rel, fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n") : null); } return disk.get(rel); };
let web = () => null, calls = [], cut = 0;   // web(경로, 몇 번째) — null 이면 저장소 파일 그대로
globalThis.fetch = (u, o = {}) => {
  const rel = decodeURIComponent(String(u).split("/main/")[1] || ""), nth = calls.filter((c) => c.rel === rel).length + 1; calls.push({ rel, o });
  const w = web(rel, nth); if (w === HANG) return new Promise((_, no) => o.signal?.addEventListener("abort", () => { cut++; no(new Error("끊김")); }));
  if (typeof w === "number") return Promise.resolve(new Response("", { status: w }));
  const t = w ?? read(rel); return Promise.resolve(t === null ? new Response("404: Not Found", { status: 404 }) : new Response(t));
};
const HANG = Symbol(), HTML = "<!DOCTYPE html>\n<html><title>Sign in</title></html>", only = (rels, v) => (rel, nth) => ([].concat(rels).includes(rel) ? (typeof v === "function" ? v(nth) : v) : null), all = (v) => () => v;
const newKV = (seed = {}) => { const m = new Map(Object.entries(seed)), kv = { m, puts: [], broken: false, copy: () => { const k = newKV(); for (const [a, b] of m) k.m.set(a, b); return k; },
  get: async (k) => { if (kv.broken) throw new Error("KV"); return m.get(k)?.value ?? null; }, getWithMetadata: async (k) => { if (kv.broken) throw new Error("KV"); return { value: m.get(k)?.value ?? null, metadata: m.get(k)?.metadata ?? null }; },
  put: async (k, value, o = {}) => { kv.puts.push(k); if (kv.broken) throw new Error("KV"); m.set(k, { value, metadata: o.metadata ?? null }); } }; return kv; };

// 새 워커(다른 데이터센터 · 다시 뜬 것) — 모듈 기억이 비어 있게 폴더째 새로
let n = 0; const quiet = console.error; console.error = () => {};
const worker = async (kv) => {
  const dir = path.join(TMP, String(++n)), stub = path.join(dir, "node_modules", "@cloudflare", "workers-oauth-provider"); fs.mkdirSync(stub, { recursive: true });
  for (const f of fs.readdirSync(FROM)) if (/\.m?js$/.test(f)) fs.copyFileSync(path.join(FROM, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}'); fs.writeFileSync(path.join(stub, "package.json"), '{"type":"module","main":"index.js"}'); fs.writeFileSync(path.join(stub, "index.js"), "export class OAuthProvider {}\nexport class AuthorizationError extends Error {}\n");
  const M = await import(pathToFileURL(path.join(dir, "mcp.js")).href), env = kv ? { OAUTH_KV: kv } : {};
  const tool = async (name, args = {}) => {
    calls = []; cut = 0; const late = [];
    const { v, sec } = await run(M.mcpHandler.fetch(new Request("https://x/mcp", { method: "POST", headers: { "user-agent": "Claude-User" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) }), env, { props: { email: "a@example.com" }, waitUntil: (p) => late.push(p) }).then((r) => r.json()));
    const asked = calls.filter((c) => !/\/scripts\//.test(c.rel)).length, r = v.result || {}; if (late.length) await run(Promise.all(late));
    return { sec, asked, hung: !!v.hung, bad: r.isError === true, sc: "structuredContent" in r, text: r.content?.[0]?.text || JSON.stringify(v) };
  };
  return { start: () => tool("freewill_start"), guide: (topic) => tool("freewill_guide", { topic }), script: (name) => tool("freewill_script", { name }), usage: () => run(M.currentGuide(env).catch(() => null)) };
};
const ver = (t) => (t.match(/지침 버전 `([0-9a-f]{10})`/) || [])[1] || "", inScript = (t) => (t.match(/^const FREEWILL_GUIDE = "(.*)";$/m) || [])[1], brief = (r) => `${r.hung ? "영영 안 옴" : `${r.sec}초`} · ${r.bad ? "실패" : "답"} · ${r.text.slice(0, 200)}`;
const starts = [], start = async (w) => { const r = await w.start(); starts.push(r); return r; };

// ------------------------------------------------------------------ 1) 정상
const LOGIN = { "token:u:g:t": { value: "비밀", metadata: null }, "freewill:state:1": { value: "{}", metadata: null } }, KV = newKV(LOGIN), w1 = await worker(KV), good = await start(w1), V = ver(good.text), tries = calls.slice();
ok(!good.bad && V && /GitHub 최신본/.test(good.text) && !/사본/.test(good.text.slice(0, 300)) && good.sec === 0 && good.asked === 17 && tries.every((c) => JSON.stringify(c.o.cf) === '{"cacheTtl":300,"cacheEverything":true}' && !c.o.cache), "정상: 시작 지침이 지금처럼 최신본 · 버전과 함께, 받는 수 · 캐시도 그대로", `${good.asked}번 · ${brief(good)}`);
const mine = [...KV.m.keys()].filter((k) => k.startsWith("freewill:repo:"));
ok(mine.length >= 17 && KV.puts.every((k) => k.startsWith("freewill:repo:")) && KV.m.get(`freewill:repo:${GUIDE}`)?.value === read(GUIDE) && KV.m.has(`freewill:repo:${SEND}`) && Object.entries(LOGIN).every(([k, v]) => KV.m.get(k) === v), "사본: 받은 지침과 보내기 스크립트를 따로 둔 이름에만 두고 로그인 값은 안 건드림", `${mine.length}개 · ${KV.puts.slice(0, 3)}`);
KV.puts.length = 0; await w1.start(); await (await worker(KV)).start(); ok(mine.length && !KV.puts.length, "사본: 바뀐 게 없으면 새로 뜬 워커도 KV 에 쓰지 않음(하루 1천 번을 로그인과 같이 쓴다)", KV.puts.join(", "));
const sGood = await w1.script("send-to-nanobanana"); ok(inScript(sGood.text) === V, "정상: 보내기 스크립트에 시작 지침과 같은 버전", inScript(sGood.text));

// ------------------------------------------------------------------ 2) 파일 하나를 못 받음
for (const [name, v] of [["503", 503], ["404", 404], ["웹 화면(200)", HTML], ["빈 글(200)", "\n"], ["멈춤", HANG]]) {
  const kv = KV.copy(), w = await worker(kv); web = only(ASSETS, v); const r = await start(w), left = cut, s = await w.script("send-to-nanobanana"), u = await (await worker(kv)).usage();
  ok(r.text === good.text && r.sec <= 20 && inScript(s.text) === V && u.v === V && u.sec < 15 && (v !== HANG || left === 2) && kv.m.get(`freewill:repo:${ASSETS}`)?.value === read(ASSETS), `하나 ${name}: 시작 지침 · 버전 · 스크립트가 평소와 똑같고 60초 안(사용 기록은 스크립트가 기다리는 15초 안)`, `${brief(r)}\n${inScript(s.text) ?? s.text.slice(0, 200)} · ${u.v?.hung ? "영영 안 옴" : u.v} ${u.sec}초 · 끊음 ${left}`);
}
for (const [name, v] of [["503", 503], ["웹 화면(200)", HTML]]) {
  web = only(GUIDE, v); const r = await start(await worker(KV.copy()));
  ok(!r.bad && ver(r.text) === V && !/최신본/.test(r.text) && /마지막으로 받아 둔 사본/.test(r.text.slice(0, 200)) && !/Sign in/.test(r.text) && r.text.split("\n").slice(1).join("\n") === good.text.split("\n").slice(1).join("\n"), `시작 지침 글이 ${name}: 사본으로 주고 최신본이라고 하지 않음(한 줄만 다름)`, brief(r));
}
web = only(ASSETS, (nth) => (nth === 1 ? 503 : null)); const again = await start(await worker(newKV()));
ok(again.text === good.text && calls.find((c, i) => c.rel === ASSETS && calls.slice(0, i).some((x) => x.rel === ASSETS))?.o.cache === "no-store", "한 번만 실패: 캐시를 거치지 않고 한 번 더 받아 평소와 같음", brief(again));
web = only(ASSETS, 503); const kv0 = newKV(), w0 = await worker(kv0), r0 = await start(w0), s0 = await w0.script("send-to-nanobanana"), l0 = await w0.script("read-local-apps"), u0 = await w0.usage();
ok(!r0.bad && !ver(r0.text) && /버전을 지금은 못 셌다/.test(r0.text) && r0.text.endsWith(good.text.slice(-3000)), "하나 503 · 사본 없음: 시작 지침은 주고 버전은 지어내지 않음", brief(r0));
ok(s0.bad && !/```js/.test(s0.text) && u0.v === null && !l0.bad && /```js/.test(l0.text), "하나 503 · 사본 없음: 버전을 못 채운 보내기 스크립트는 안 줌(비면 옛 지침도 통과) · 버전과 상관없는 스크립트는 줌", `${s0.text.slice(0, 200)}\n${JSON.stringify(u0)}\n${l0.text.slice(0, 200)}`);
web = () => null; const back = await start(w0); ok(back.text === good.text, "풀리면: 바로 평소 글 · 버전으로 돌아옴", brief(back));

// ------------------------------------------------------------------ 3) 다 못 받음
for (const [name, v] of [["503", 503], ["멈춤", HANG]]) {
  web = all(v); const w = await worker(KV.copy()), r = await start(w), r2 = await start(w), s = await w.script("send-to-nanobanana"), u = await (await worker(KV.copy())).usage();
  ok(!r.bad && ver(r.text) === V && /받아 둔 사본/.test(r.text) && r.sec < 40 && r2.text === r.text && r2.sec < 5, `모두 ${name} · 사본 있음: 사본으로 시작하고 두 번째부터는 기다리지 않음`, `${brief(r)}\n두 번째 ${brief(r2)}`);
  ok(inScript(s.text) === V && /사본/.test(s.text.split("```")[0]) && u.v === V && u.sec < 15, `모두 ${name} · 사본 있음: 보내기 스크립트 · 사용 기록의 버전이 같아 보내기가 안 막힘`, `${s.text.slice(0, 200)} · ${JSON.stringify(u)}`);
  const e = await start(await worker(newKV())); ok(e.bad && /못 받음/.test(e.text) && /GUIDE\.md/.test(e.text) && e.sec < 40, `모두 ${name} · 사본 없음: 60초 안에 무엇을 못 받았는지 답함`, brief(e));
}
web = all(HTML); const h = newKV(), eh = await start(await worker(h)); ok(eh.bad && !/Sign in/.test(eh.text) && !h.puts.length, "모두 웹 화면(200): 지침이라고 주지 않고 사본으로 두지도 않음", `${brief(eh)} · ${h.puts.length}`);
web = () => null; const b = newKV(); b.broken = true; const rb = await start(await worker(b)); ok(rb.text === good.text, "KV 가 고장 · 쓰기 한도 초과: 평소 답은 그대로", brief(rb));

// ------------------------------------------------------------------ 4) 지침이 바뀜
const old = read(GUIDE), next = `${old}\n새 규칙 한 줄.\n`, kv = KV.copy(), w = await worker(kv); disk.set(GUIDE, next); const r1 = await start(w), V2 = ver(r1.text);
ok(V2 && V2 !== V && kv.puts.length === 1 && kv.m.get(`freewill:repo:${GUIDE}`).value === next, "바뀌면: 버전이 바뀌고 바뀐 파일만 한 번 씀", `${V} → ${V2} · ${kv.puts}`);
disk.set(GUIDE, old); await (await worker(kv)).start(); web = all(503); const r4 = await start(await worker(kv)); web = () => null;
ok(ver(r4.text) === V2 && r4.text.includes("새 규칙 한 줄."), "바뀐 직후: 다른 곳의 늦은 캐시가 준 옛 글로 새 사본을 덮지 않음", brief(r4));
now += 20 * 60e3; await (await worker(kv)).start(); ok(kv.m.get(`freewill:repo:${GUIDE}`)?.value === old, "정말 되돌린 것이면: 늦은 캐시가 끝난 뒤 사본도 따라감");
disk.set(GUIDE, next); web = only(GUIDE, (nth) => (nth > 1 ? 503 : null)); const r5 = await start(await worker(KV.copy()));
ok(ver(r5.text) === V2 && r5.text.includes("새 규칙 한 줄."), "버전을 센 글과 준 글이 어긋나지 않음(새 버전에 옛 지침이 실리지 않게)", brief(r5));
disk.set(GUIDE, old);

ok(starts.length > 15 && !starts.some((r) => r.sc), "시작 지침 답에 structuredContent 없음(있으면 Claude Code 가 글을 버린다)");
console.error = quiet; console.log(out.join("\n")); const pass = out.filter((l) => l.startsWith("✓")).length; console.log(`${pass} / ${out.length}`); process.exit(pass === out.length ? 0 : 1);
