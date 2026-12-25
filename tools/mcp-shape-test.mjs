// 병목 없는 모양을 지키는가(요구 R43) — 도구 수 · 글 양 · 동시 한도 · 기다리기 · 견적. 가짜 홈, 네트워크 없음.
//   node tools/mcp-shape-test.mjs
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath, pathToFileURL } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ROOT = path.join(REPO, "board-app");
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "fw-shape-home-")); fs.mkdirSync(path.join(HOME, "Documents")); process.env.USERPROFILE = HOME; process.env.HOME = HOME;
const APPS = path.join(HOME, "apps.mjs"); fs.writeFileSync(APPS, "console.log(JSON.stringify({ apps: { nanobanana: { running: true }, seedance: { running: true } }, models: [], inApp: true, model: { app: 'seedance' } }));\n");
globalThis.__fwFile = (rel) => (rel === "scripts/read-local-apps.mjs" ? APPS : path.join(ROOT, rel));
const session = {}; globalThis.__fwSession = () => session;
let offline = false, tries = 0;
globalThis.fetch = async (u) => { tries++; const f = path.join(REPO, decodeURIComponent(String(u).split("?")[0].split("/main/")[1] || "")); if (offline || !fs.existsSync(f)) throw new Error("네트워크 없음(시험)"); return new Response(fs.readFileSync(f, "utf8")); };
process.chdir(HOME);
const L = await import(pathToFileURL(path.join(ROOT, "board", "logic.mjs")).href), src = fs.readFileSync(path.join(ROOT, "board", "logic.mjs"), "utf8");
const out = [], ok = (c, name, why = "") => out.push(`${c ? "✓" : "✗"} ${name}${c ? "" : `\n    ${String(why).slice(0, 1200)}`}`);
const T = L.TOOLS, by = (n) => T.find((t) => t.name === n), size = JSON.stringify(T).length;

ok(T.length <= 15 && size <= 20000 && L.INSTRUCTIONS.length <= 2000, "크기: 도구 15개 · 정의 2만 자 · 안내 2,000자 안", `도구 ${T.length} · 정의 ${size} · 안내 ${L.INSTRUCTIONS.length}`);
const bad = T.filter((t) => !/^freewill_[a-z]+$/.test(t.name) || !t.title || !t.annotations || !(t.description?.length > 80 && t.description.length < 1200) || t.inputSchema?.type !== "object").map((t) => t.name);
ok(!bad.length, "도구: 이름은 freewill_ · 제목 · 주석 · 설명이 다 있음", bad.join(", "));

const cap = (f) => +(fs.readFileSync(path.join(REPO, "plugins", "freewill-studio", "scripts", f), "utf8").match(/^const MAX_IN_FLIGHT = (\d+);/m)?.[1] || 0);
const c = (await L.callTool("freewill_apps", {})).structuredContent?.concurrency;
ok(c && c.nanobanana === cap("send-to-nanobanana.mjs") && c.seedance === cap("send-to-seedance.mjs") && c.note.includes(`${c.nanobanana}장`) && c.note.includes(`${c.seedance}개`), "한도: 시작 응답의 동시 생성 수가 보내기 스크립트와 같음", JSON.stringify(c));
ok(/최대 45초/.test(by("freewill_wait").description) && /poll_after_seconds: \d+/.test(src), "기다리기: 한 번에 45초까지 · 다음에 부를 때를 알림", by("freewill_wait").description);
const no = await L.callTool("freewill_send", { app: "seedance", quote: "q없는번호" });
ok(by("freewill_send").inputSchema.properties.quote && no.isError && /견적 번호를 모름/.test(no.content[0].text), "견적: 보내기는 견적 번호를 받음", no.content?.[0]?.text);

// GitHub 가 막힌 때 — 사본을 낡게 만들고 두 번 부른다
const ask = () => L.callTool("freewill_models", { model: "kling-4.0", guide: "15" }), dir = path.join(HOME, ".freewill-studio", "board");
const a = await ask(), old = Date.now() / 1000 - 3600; for (const f of fs.readdirSync(dir).filter((f) => /\.md$|^catalog\.json$/.test(f))) fs.utimesSync(path.join(dir, f), old, old);
offline = true; tries = 0; const b = await ask(), t1 = tries, d = await ask(), t2 = tries - t1, body = (r) => r.content[0].text.includes("## 15. ");
ok(body(a) && body(b) && body(d) && t1 > 0 && t2 === 0, "막힘: GitHub 가 안 되면 옛 사본으로 바로 답하고 1분은 다시 안 감", `${body(a)} ${body(b)} ${body(d)} · 간 횟수 ${t1} → ${t2}`);
tries = 0; await L.callTool("freewill_apps", {}); const c1 = tries; await L.callTool("freewill_apps", {}); const c2 = tries - c1;
ok(c1 > 0 && c2 === 0, "막힘: 추천표 · 값도 1분은 다시 안 감(도구마다 5초씩 기다리지 않게)", `간 횟수 ${c1} → ${c2}`);

process.chdir(os.tmpdir()); fs.rmSync(HOME, { recursive: true, force: true });
console.log(out.join("\n")); const n = out.filter((l) => l.startsWith("✓")).length; console.log(`${n} / ${out.length}`); process.exit(n === out.length ? 0 : 1);
