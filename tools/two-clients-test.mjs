// GPT(Codex)와 클로드 둘 다 지침을 다 받는가(요구 R44) — Codex 는 도구 답이 UTF-8 40,000바이트를 넘으면 앞뒤 20,000바이트만 남기고 가운데를 지운다.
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
const lines = (ts) => ts.join("\n").split("\n").map((l) => l.trim()).filter((l) => l && l !== "---" && !/^\((?:\d+\/\d+ — |끝\))/.test(l));

const models = Object.entries(JSON.parse(read(path.join(GEN, "models.json"))).models), big = [], lost = []; let cells = 0, more = 0, was = 0;
for (const [id, m] of models) for (const mode of /seedance/.test(id) ? ["", "text_to_video", "multimodal_reference", "edit_video"] : [""]) for (const guide of m.kind === "video" ? ["need", "quality"] : ["need"]) {
  const a = { model: id, guide, ...(mode ? { mode } : {}) }, g = await all(GPT, a), c = await all(CLAUDE, a); cells++; more += g.ts.length; was += c.ts.length;
  if (g.max > CUT) big.push(`${id} ${mode} ${guide}: ${g.max}`);
  const got = new Set(lines(g.ts)), miss = lines(c.ts).filter((l) => !got.has(l)); if (miss.length) lost.push(`${id} ${mode} ${guide}: ${miss[0].slice(0, 80)}`);
}
ok(cells > 60 && !big.length, "GPT: 어느 모델 · 모드 · 품질 규칙도 잘리지 않는 크기로 옴", `${cells}칸 · ${big.slice(0, 8).join("\n")}`);
ok(!lost.length, "GPT: 잘게 나눠도 클로드가 받는 글과 같은 내용", lost.slice(0, 8).join("\n"));
ok(was < more && more < was * 2.2, "클로드: 지금처럼 한 번에 많이 받아 되풀이가 늘지 않음", `GPT ${more}번 · 클로드 ${was}번`);

// 시작 지침은 커넥터가 한 번에 준다 — GPT 에서 사라지는 가운데가 guide="start" 에 다 들어 있나(앞뒤로 넉넉히 3,000바이트씩 더 잘린다고 보고)
const st = await all(GPT, { guide: "start" }), b = Buffer.from(start), gone = b.subarray(CUT / 2 - 3000, b.length - CUT / 2 + 3000).toString("utf8").split("\n").slice(1, -1), guide = new Set(read(path.join(GEN, "GUIDE.md")).split("\n")), have = new Set(st.ts.join("\n").split("\n"));
const hole = gone.filter((l) => l.trim() && guide.has(l) && !have.has(l) && !/MODEL_GUIDES/.test(l));
ok(st.max <= CUT && gone.length > 50 && !hole.length, "GPT: 시작 지침에서 잘리는 가운데를 따로 다 받음", `사라지는 ${gone.length}줄 가운데 못 받는 것 ${hole.length}줄\n${hole.slice(0, 5).join("\n")}`);
const ar = await all(GPT, { guide: "app-rules" }), AR = read(path.join(GEN, "references", "app-rules.md")).split("\n").map((l) => l.trim()).filter(Boolean), arGot = new Set(lines(ar.ts));
ok(ar.max <= CUT && AR.filter((l) => l !== "---").every((l) => arGot.has(l)), "GPT: 앱 규칙도 잘리지 않고 다 옴", `${ar.max} · ${AR.find((l) => !arGot.has(l))}`);

as(GPT); const n1 = (await L.callTool("freewill_apps", {})).structuredContent.next; await L.callTool("freewill_models", { guide: "start" }); const n2 = (await L.callTool("freewill_apps", {})).structuredContent.next; as(CLAUDE); const n3 = (await L.callTool("freewill_apps", {})).structuredContent.next;
ok(n1.args?.guide === "start" && !n2.args && !n3.args && /tokens truncated/.test(L.INSTRUCTIONS), "첫 도구가 GPT 에게만, 대화에 한 번 빠진 단계를 받으라고 알림", JSON.stringify([n1, n2, n3]));

process.chdir(os.tmpdir()); fs.rmSync(HOME, { recursive: true, force: true });
console.log(out.join("\n")); const pass = out.filter((l) => l.startsWith("✓")).length; console.log(`${pass} / ${out.length}`); process.exit(pass === out.length ? 0 : 1);
