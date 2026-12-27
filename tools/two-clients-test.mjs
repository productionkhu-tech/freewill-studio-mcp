// GPT(Codex)와 클로드 둘 다 지침을 다 받는가 — 도구 서버로도, 커넥터로도(요구 R44) — Codex 는 도구 답이 UTF-8 40,000바이트를 넘으면 앞뒤 20,000바이트만 남기고 가운데를 지운다.
// 가짜 홈 · 가짜 앱, 문서는 이 저장소 파일로(네트워크 없음).   node tools/two-clients-test.mjs
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath, pathToFileURL } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ROOT = path.join(REPO, "board-app"), GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate"), CUT = 40000;
const { startGuideLength } = await import(pathToFileURL(path.join(REPO, "sync", "start-len.mjs")).href), start = (await startGuideLength()).text;
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "fw-two-home-")); fs.mkdirSync(path.join(HOME, "Documents")); process.env.USERPROFILE = HOME; process.env.HOME = HOME;
const APPS = path.join(HOME, "apps.mjs"); fs.writeFileSync(APPS, "console.log(JSON.stringify({ apps: { nanobanana: { running: true }, seedance: { running: true } }, models: [] }));\n");
globalThis.__fwFile = (rel) => (rel === "scripts/read-local-apps.mjs" ? APPS : path.join(ROOT, rel));
let session = {}; globalThis.__fwSession = () => session; const as = (name) => { session = { client: { info: { name } } }; };
const read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
globalThis.fetch = async (u) => { const f = path.join(REPO, decodeURIComponent(String(u).split("?")[0].split("/main/")[1] || "")); if (!fs.existsSync(f)) throw new Error("네트워크 없음(시험)"); return new Response(read(f)); };
process.chdir(HOME);
const L = await import(pathToFileURL(path.join(ROOT, "board", "logic.mjs")).href), GPT = "codex-mcp-client", CLAUDE = "claude-code";
const out = [], ok = (c, name, why = "") => out.push(`${c ? "✓" : "✗"} ${name}${c ? "" : `\n    ${String(why).slice(0, 1500)}`}`), bytes = (x) => Buffer.byteLength(typeof x === "string" ? x : JSON.stringify(x));
const all = async (who, a) => { as(who); const ts = []; let max = 0; for (let p = 1; p < 15; p++) { const r = await L.callTool("freewill_models", { ...a, ...(p > 1 ? { part: p } : {}) }); max = Math.max(max, bytes(r)); ts.push(r.content[0].text); if (!/이어서 freewill_models\(/.test(ts.at(-1).slice(-300))) break; } return { ts, max }; };
// 받은 글에서 안내 줄을 빼고 본문 줄만 — 나누는 자리만 다르고 내용은 같아야 한다
const lines = (ts) => ts.join("\n").split("\n").map((l) => l.trim().replace(/^\(1\/\d+ 부분[^)]*\) /, "")).filter((l) => l && l !== "---" && !/^\((?:\d+\/\d+ — |끝\))/.test(l));

const models = Object.entries(JSON.parse(read(path.join(GEN, "models.json"))).models), big = [], lost = []; let cells = 0, more = 0, was = 0;
for (const [id, m] of models) for (const mode of /seedance/.test(id) ? ["", "text_to_video", "multimodal_reference", "edit_video"] : [""]) for (const guide of m.kind === "video" ? ["need", "quality"] : ["need"]) {
  const a = { model: id, guide, ...(mode ? { mode } : {}) }, g = await all(GPT, a), c = await all(CLAUDE, a); cells++; more += g.ts.length; was += c.ts.length;
  if (g.max > CUT) big.push(`${id} ${mode} ${guide}: ${g.max}`);
  const got = new Set(lines(g.ts)), miss = lines(c.ts).filter((l) => !got.has(l)); if (miss.length) lost.push(`${id} ${mode} ${guide}: ${miss[0].slice(0, 80)}`);
}
ok(cells > 60 && !big.length, "GPT: 어느 모델 · 모드 · 품질 규칙도 잘리지 않는 크기로 옴", `${cells}칸 · ${big.slice(0, 8).join("\n")}`);
ok(!lost.length, "GPT: 잘게 나눠도 클로드가 받는 글과 같은 내용", lost.slice(0, 8).join("\n"));
ok(was < more && more < was * 2.2, "클로드: 지금처럼 한 번에 많이 받아 되풀이가 늘지 않음", `GPT ${more}번 · 클로드 ${was}번`);

// 시작 지침은 짧아서(요구 R45) GPT 도 커넥터에서 한 번에 받는다 — 대화가 요약돼 안 보이면 이 도구로도 통째로 다시
const st = await all(GPT, { guide: "start" }), GL = read(path.join(GEN, "GUIDE.md")).split("\n").map((l) => l.trim()).filter((l) => l && l !== "---"), stGot = new Set(lines(st.ts));
ok(bytes(start) <= 35000 && st.ts.length === 1 && st.max <= CUT && GL.every((l) => stGot.has(l)), "GPT: 시작 지침을 한 번에 다 받음", `${bytes(start)}바이트 · ${st.ts.length}부분 · ${GL.find((l) => !stGot.has(l))}`);
const ar = await all(GPT, { guide: "app-rules" }), AR = read(path.join(GEN, "references", "app-rules.md")).split("\n").map((l) => l.trim()).filter(Boolean), arGot = new Set(lines(ar.ts));
ok(ar.max <= CUT && AR.filter((l) => l !== "---").every((l) => arGot.has(l)), "GPT: 앱 규칙도 잘리지 않고 다 옴", `${ar.max} · ${AR.find((l) => !arGot.has(l))}`);

as(GPT); const n1 = (await L.callTool("freewill_apps", {})).structuredContent.next; as(CLAUDE); const n2 = (await L.callTool("freewill_apps", {})).structuredContent.next;
ok(JSON.stringify(n1) === JSON.stringify(n2) && n1.tool === "freewill_models" && /tokens truncated/.test(L.INSTRUCTIONS) && /guide="app-rules"/.test(L.INSTRUCTIONS), "첫 도구가 GPT 에게도 군말 없이 다음 도구만 · 잘리는 글 받는 법은 연결 안내에", JSON.stringify([n1, n2]));

// ------------------------------------------------------------------ 도구 서버가 없는 곳(맥 · 웹) — 커넥터에서 바로 받을 때. Cloudflare 패키지는 빈 껍데기로
const CONN = path.join(HOME, "conn"), STUB = path.join(CONN, "node_modules", "@cloudflare", "workers-oauth-provider"); fs.mkdirSync(STUB, { recursive: true });
for (const f of fs.readdirSync(path.join(REPO, "connector"))) if (/\.m?js$/.test(f)) fs.copyFileSync(path.join(REPO, "connector", f), path.join(CONN, f));
fs.writeFileSync(path.join(CONN, "package.json"), '{"type":"module"}'); fs.writeFileSync(path.join(STUB, "package.json"), '{"type":"module","main":"index.js"}');
fs.writeFileSync(path.join(STUB, "index.js"), "export class OAuthProvider {}\nexport class AuthorizationError extends Error {}\n");
const { mcpHandler } = await import(pathToFileURL(path.join(CONN, "mcp.js")).href);
const UA = { gpt: "codex-mcp-client/0.173.0", web: "openai-mcp/1.0.0", none: "", chat: "Claude-User", code: "claude-code/2.1.355 (cli)" };
const rpc = async (ua, method, params) => (await (await mcpHandler.fetch(new Request("https://x/mcp", { method: "POST", headers: { "content-type": "application/json", "user-agent": UA[ua] }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), {}, { props: {} })).json()).result;
// Claude Code · Codex 는 답에 structuredContent 가 있으면 그것만 모델에 주고 글을 버린다 — 글이 그 안에도 없으면 '안 보이는 답'이다(12/25 — 시작 지침이 진짜 Claude Code 에 한 글자도 안 갔는데 이 시험은 글만 봐서 몰랐다)
const hidden = [], seen = (what, r) => { const t = r.content?.[0]?.text || ""; if (r.structuredContent && !JSON.stringify(r.structuredContent).includes(JSON.stringify(t.trim().split("\n")[0].trim().slice(0, 120)).slice(1, -1))) hidden.push(`${what}: 글 ${t.length}자가 structuredContent 에 없다`); };
const pages = async (ua, topic) => { const ts = []; let max = 0; for (let p = 1; p < 40; p++) { const r = await rpc(ua, "tools/call", topic ? { name: "freewill_guide", arguments: { topic, part: p } } : { name: "freewill_start", arguments: { part: p } }); if (r.isError) return { err: r.content[0].text }; seen(`커넥터 ${topic || "freewill_start"}`, r); max = Math.max(max, bytes(r)); ts.push(r.content[0].text); const m = r.content[0].text.match(/\((\d+)\/(\d+) 부분[^\n]*\)$/); if (!m || m[1] === m[2]) break; } return { ts, max }; };
const plain = (ts) => ts.map((t) => t.replace(/^\(\d+\/\d+ 부분 — 이 앱은[^\n]*\n(?:부분\(part\) 번호[^\n]*\n)?\n/, "").replace(/\n\n---\n\(\d+\/\d+ 부분[^\n]*\)$/, "")).join("\n");
const live = new Set(Object.entries(JSON.parse(read(path.join(REPO, "sync", "official.lock.json"))).skills).filter(([, v]) => v.live).map(([n]) => `official:${n}`));   // 원문에서 바로 받는 공식 문서는 네트워크가 있어야 해서 뺀다
const topics = (await rpc("gpt", "tools/list", {})).tools.find((t) => t.name === "freewill_guide").inputSchema.properties.topic.enum.filter((t) => !live.has(t)), fat = [], gap = [], old = [], bigC = [];
for (const t of ["", ...topics]) {
  const g = await pages("gpt", t), c = await pages("chat", t); if (g.err || c.err) { gap.push(`${t}: ${g.err || c.err}`); continue; }
  if (g.max > CUT) fat.push(`${t || "freewill_start"}: ${g.max}`);
  if (t !== "models" && plain(g.ts) !== plain(c.ts)) gap.push(`${t || "freewill_start"}: 이어 붙인 글이 다르다`);   // models 는 받은 시각이 적힌다
  if (c.ts.some((x) => x.length > 36300) || c.ts.some((x) => /이 앱은 한 번에/.test(x))) old.push(t);
  if (g.ts.length > Math.ceil(bytes(plain(c.ts)) / 35000) + 1) bigC.push(`${t}: ${g.ts.length}부분`);
}
as(CLAUDE); for (const [n, a] of [["freewill_apps", {}], ["freewill_models", { model: "gpt-image-2", guide: "need" }], ["freewill_prefs", {}], ["freewill_works", {}], ["freewill_estimate", { app: "seedance", jobs: { jobs: [] } }]]) seen(`도구 ${n}`, await L.callTool(n, a));
const lsrc = read(path.join(REPO, "board-app", "board", "logic.mjs"));   // 도구 서버의 모든 답은 글을 message 에도 넣는 한 곳(text)을 지난다
ok(topics.length > 100 && !hidden.length && (lsrc.match(/content: \[\{ type: "text"/g) || []).length === 1 && /structuredContent: \{ message: msg, \.\.\.sc \}/.test(lsrc), "보이는 답: 시작 지침도 도구 답도 글이 사라지지 않음(structuredContent 만 보여 주는 앱에서도)", [...new Set(hidden)].slice(0, 6).join("\n"));
ok(topics.length > 100 && !fat.length, "커넥터 GPT: 모든 지침의 모든 부분이 잘리지 않는 크기", `${topics.length}개 · ${fat.slice(0, 8).join("\n")}`);
ok(!gap.length && !bigC.length, "커넥터 GPT: 나눈 부분을 이으면 클로드가 받는 글과 똑같고 쓸데없이 잘게 나누지 않음", [...gap, ...bigC].slice(0, 8).join("\n"));
const s1 = await pages("gpt", ""), s2 = await pages("chat", ""), s3 = await pages("code", ""), s4 = await pages("web", ""), s5 = await pages("none", "");
ok(!old.length && s2.ts.length === 1 && s3.ts.length === 1 && [s1, s4, s5].every((x) => x.ts.length === 1 && x.ts[0] === s2.ts[0]),
  "커넥터: 시작 지침을 클로드 · GPT · 모르는 프로그램 모두 같은 글로 한 번에", `${old.slice(0, 5)} · ${[s1, s2, s3, s4, s5].map((x) => x.ts.length)}`);
// 맨 위에 적어 준 부분 번호가 그 절이 정말 든 부분인가 — 문서의 '읽을 곳' 표는 36,000자 기준 번호라 GPT 에게는 이것이 대신한다
const nope = [];
for (const t of ["seedance-prompting", "image-prompting", "seedance-quality"]) {
  const { ts } = await pages("gpt", t), map = (ts[0].match(/부분\(part\) 번호 — [^:]*: ([^\n]*)/) || [])[1] || "", at = map.split(" / ").map((x) => x.replace(/^\d+ = /, ""));
  if (at.length !== ts.length || ts.some((x) => !x.includes(map))) { nope.push(`${t}: 부분 ${ts.length} · 안내 ${at.length}`); continue; }
  ts.forEach((x, i) => { const b = plain([x]), said = new Set(); for (const m of at[i].replace(/\([^)]*\)/g, "").matchAll(/(\d+)(?:~(\d+))?절/g)) for (let k = +m[1]; k <= +(m[2] || m[1]); k++) said.add(k);
    const heads = [...b.matchAll(/^## (\d+)\. /gm)].map((m) => +m[1]); for (const h of heads) if (!said.has(h)) nope.push(`${t} ${i + 1}부분: ${h}절이 안내에 없다`);
    for (const k of said) if (!heads.includes(k) && !(i && Math.min(...heads, 99) > k)) nope.push(`${t} ${i + 1}부분: 안내의 ${k}절이 없다`);
    const subs = [...b.matchAll(/^\*\*(\d+-\d+)\. /gm)].map((m) => m[1]); if (subs.length && !(at[i].includes(subs[0]) && at[i].includes(subs.at(-1)))) nope.push(`${t} ${i + 1}부분: ${subs[0]}~${subs.at(-1)} 이 안내에 없다`); });
}
ok(!nope.length, "커넥터 GPT: 맨 위 부분 번호 안내가 실제로 그 절이 든 부분과 같음", nope.slice(0, 8).join("\n"));

process.chdir(os.tmpdir()); fs.rmSync(HOME, { recursive: true, force: true });
console.log(out.join("\n")); const pass = out.filter((l) => l.startsWith("✓")).length; console.log(`${pass} / ${out.length}`); process.exit(pass === out.length ? 0 : 1);
