#!/usr/bin/env node
// 껍데기(live.mjs · server.mjs) 자동 시험 — 이 PC 안의 가짜 깃허브(127.0.0.1)와 시험용 열쇠로. 진짜 열쇠 · 진짜 저장소는 안 씀.
//   node tools/live-test.mjs
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import http from "node:http"; import crypto from "node:crypto";
import { spawn } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUG = path.join(REPO, "board-app");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-live-test-"));
const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const PUB = publicKey.export({ type: "spki", format: "der" }).toString("base64");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const results = []; const ok = (name, cond, note = "") => { results.push({ name, ok: !!cond, note }); console.log(`${cond ? "✓" : "✗"} ${name}${note ? " — " + note : ""}`); };

// 가짜 깃허브: SITE 폴더를 그대로 내줌(down 이면 연결 끊음)
const SITE = path.join(TMP, "site"); let down = false;
const srv = http.createServer((req, res) => { if (down) return req.socket.destroy(); const p = path.join(SITE, decodeURIComponent(req.url.split("?")[0])); if (!p.startsWith(SITE) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); } res.end(fs.readFileSync(p)); });
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const RAW = `http://127.0.0.1:${srv.address().port}/`;

const { signText } = await import(pathToFileURL(path.join(PLUG, "board", "live.mjs")).href);
function publish(files, { seq = Date.now(), shell = 1, tamper } = {}) {   // files: { rel: 내용 }
  fs.rmSync(SITE, { recursive: true, force: true });
  const hashes = {};
  for (const [k, v] of Object.entries(files)) { const p = path.join(SITE, k); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, v); hashes[k] = sha(Buffer.from(v)); }
  const m = { seq, shell, files: hashes }; m.sig = crypto.sign(null, Buffer.from(signText(m)), privateKey).toString("base64");
  if (tamper) tamper(m);
  fs.mkdirSync(path.join(SITE, "board"), { recursive: true }); fs.writeFileSync(path.join(SITE, "board", "live.json"), JSON.stringify(m)); return m;
}
// 가짜 플러그인 뿌리(받은 판이 없을 때 쓰는 판)
const ROOT = path.join(TMP, "plugin");
fs.mkdirSync(path.join(ROOT, "board"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "board", "logic.mjs"), "export const WHO = 'bundled';\n");
fs.writeFileSync(path.join(ROOT, "board", "live.json"), JSON.stringify({ seq: 1000, shell: 1, files: {} }));
let n = 0;
async function fresh(stateName) {   // 환경을 맞추고 live.mjs 를 새로 불러옴(모듈 맨 위에서 환경을 읽으니까)
  Object.assign(process.env, { FREEWILL_LIVE_TEST: "1", FREEWILL_LIVE_PUB: PUB, FREEWILL_LIVE_RAW: RAW, FREEWILL_LIVE_ROOT: ROOT, FREEWILL_LIVE_STATE: path.join(TMP, stateName) });
  try { fs.rmSync(path.join(TMP, stateName, "live-check.json"), { force: true }); } catch {}
  return import(`${pathToFileURL(path.join(PLUG, "board", "live.mjs")).href}?n=${++n}`);
}
const who = async (L) => (await import(`${pathToFileURL(L.resolve("board/logic.mjs")).href}?w=${++n}`)).WHO;

// 1) 서명 맞는 새 판 → 받아서 씀
publish({ "board/logic.mjs": "export const WHO = 'live-A';\n" }, { seq: 2000 });
let L = await fresh("s1"); let r = await L.refresh(3000); L.pin();
ok("서명 맞는 새 판 → 받아서 그 판을 씀", (await who(L)) === "live-A", r);
// 2) 1분 안에 또 물으면 안 물음(새 채팅이 몰려도 깃허브에 안 몰림)
r = await L.refresh(3000); ok("1분 안 다시 확인 안 함", r === "방금 확인함", r);
// 3) 인터넷 끊김 → 전에 받은 판 그대로
down = true; L = await fresh("s1"); r = await L.refresh(1500); L.pin(); down = false;
ok("인터넷 없음 → 전에 받은 판 그대로", (await who(L)) === "live-A", r);
// 4) 서명 위조(내용 바꿔치기 + 서명은 옛것) → 안 씀
publish({ "board/logic.mjs": "export const WHO = 'evil';\n" }, { seq: 3000, tamper: (m) => { m.sig = crypto.sign(null, Buffer.from("다른 글"), privateKey).toString("base64"); } });
L = await fresh("s2"); r = await L.refresh(3000); L.pin();
ok("서명이 안 맞으면 안 씀(플러그인 판)", (await who(L)) === "bundled", r);
// 5) 다른 열쇠로 서명 → 안 씀
{ const other = crypto.generateKeyPairSync("ed25519").privateKey; publish({ "board/logic.mjs": "export const WHO = 'evil2';\n" }, { seq: 3100, tamper: (m) => { m.sig = crypto.sign(null, Buffer.from(signText(m)), other).toString("base64"); } }); }
L = await fresh("s3"); r = await L.refresh(3000); L.pin();
ok("남의 열쇠로 서명하면 안 씀", (await who(L)) === "bundled", r);
// 6) 서명은 맞는데 파일 내용이 다름(퍼지는 중 · 바꿔치기) → 안 씀
publish({ "board/logic.mjs": "export const WHO = 'live-B';\n" }, { seq: 3200 }); fs.writeFileSync(path.join(SITE, "board", "logic.mjs"), "export const WHO = 'swapped';\n");
L = await fresh("s4"); r = await L.refresh(3000); L.pin();
ok("파일 내용이 서명과 다르면 안 씀", (await who(L)) === "bundled", r);
// 7) 새 껍데기를 요구하는 판 → 지금 판
publish({ "board/logic.mjs": "export const WHO = 'needs-shell-2';\n" }, { seq: 3300, shell: 2 });
L = await fresh("s5"); r = await L.refresh(3000); L.pin();
ok("새 껍데기를 요구하면 안 씀", (await who(L)) === "bundled", r);
// 8) 플러그인 판보다 옛 판 → 플러그인 판
publish({ "board/logic.mjs": "export const WHO = 'old';\n" }, { seq: 500 });
L = await fresh("s6"); r = await L.refresh(3000); L.pin();
ok("플러그인보다 옛 판이면 안 씀", (await who(L)) === "bundled", r);
// 9) 플러그인 밖 경로를 노린 판 → 안 씀
publish({ "board/logic.mjs": "export const WHO = 'x';\n" }, { seq: 3400, tamper: (m) => { m.files["../../evil.mjs"] = "0".repeat(64); m.sig = crypto.sign(null, Buffer.from(signText(m)), privateKey).toString("base64"); } });
L = await fresh("s7"); r = await L.refresh(3000); L.pin();
ok("플러그인 밖 경로(../)가 든 판은 안 씀", (await who(L)) === "bundled" && !fs.existsSync(path.join(TMP, "evil.mjs")), r);

// 10~11) 진짜 server.mjs — 새 채팅처럼 띄워서 initialize: 받은 판의 안내문이 나오는지 · 받은 판이 깨졌으면 플러그인 판으로 도는지
async function chat(stateName) {
  const env = { ...process.env, FREEWILL_LIVE_TEST: "1", FREEWILL_LIVE_PUB: PUB, FREEWILL_LIVE_RAW: RAW, FREEWILL_LIVE_STATE: path.join(TMP, stateName), USERPROFILE: path.join(TMP, "home"), HOME: path.join(TMP, "home") };   // 서버 속 기록(mcp.log)도 진짜 홈에 안 남게(R16)
  delete env.FREEWILL_LIVE_ROOT;   // 진짜 플러그인 뿌리
  const p = spawn(process.execPath, [path.join(PLUG, "board", "server.mjs"), "--port", "7990"], { env, stdio: ["pipe", "pipe", "pipe"] });
  let out = ""; p.stdout.on("data", (c) => (out += c));
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", clientInfo: { name: "live-test" }, capabilities: {} } }) + "\n");
  const t0 = Date.now(); while (!out.includes("\n") && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 50));
  p.kill(); try { return JSON.parse(out.split("\n")[0]).result; } catch { return null; }
}
const realLogic = fs.readFileSync(path.join(PLUG, "board", "logic.mjs"), "utf8");
const MARK = "시험 표식 — 새 채팅에 받은 서버 판";
publish({ "board/logic.mjs": realLogic.replace("프리윌 도구 — 이 PC 의", `${MARK} 프리윌 도구 — 이 PC 의`) }, { seq: Date.now() + 1e9 });
let res = await chat("c1");
ok("새 채팅(서버 새로 띄움) → 받은 서버 판의 안내문", res?.instructions?.includes(MARK), res ? (res.instructions || "").slice(0, 40) : "응답 없음");
publish({ "board/logic.mjs": "export const INSTRUCTIONS = ; // 깨진 판\n" }, { seq: Date.now() + 2e9 });
res = await chat("c2");
ok("받은 판이 깨졌으면 플러그인 판으로 돎(대화 안 막힘)", !!res?.instructions && !res.instructions.includes(MARK) && /프리윌 도구/.test(res.instructions), res ? (res.instructions || "").slice(0, 30) : "응답 없음");
const log2 = fs.readFileSync(path.join(TMP, "c2", "mcp.log"), "utf8");
ok("깨진 판은 기록에 남김", /안 돌아 플러그인 판으로/.test(log2));

// 12~14) 공유 보드 서버 — 대화마다 판 고정(12/6 사용자 "업데이트하면 원래 채팅 보드가 애매하게 바뀌며 오류"):
// 대화 A 를 판 하나로 시작 → 판 둘을 올리고 대화 B 시작 → A 는 끝까지 판 하나(도구 목록과 안 어긋남), B 는 판 둘
{
  const HOMED = path.join(TMP, "dhome"); fs.mkdirSync(HOMED, { recursive: true });
  const STD = path.join(HOMED, ".freewill-studio", "board");
  const denv = { ...process.env, USERPROFILE: HOMED, HOME: HOMED, FREEWILL_DAEMON_NOREG: "1", FREEWILL_DAEMON_PORTS: "47996,47997", FREEWILL_LIVE_TEST: "1", FREEWILL_LIVE_PUB: PUB, FREEWILL_LIVE_RAW: RAW, FREEWILL_LIVE_STATE: STD };
  delete denv.FREEWILL_LIVE_ROOT;   // 진짜 플러그인 뿌리
  const mark = (t) => realLogic.replace('description: "최근 작업 폴더 목록(', `description: "${t} 최근 작업 폴더 목록(`);
  const SEQ1 = Date.now() + 3e9;   // 판 번호 = 서명 시각 — 두 판 사이를 실제처럼 가깝게(일주일 넘게 벌어지면 옛 판 폴더가 정리된다)
  publish({ "board/logic.mjs": mark("판-하나") }, { seq: SEQ1 });
  const dp = spawn(process.execPath, [path.join(PLUG, "board", "daemon.mjs")], { env: denv, stdio: "ignore" });
  let conf = null; for (let i = 0; i < 80 && !conf; i++) { await new Promise((r) => setTimeout(r, 150)); try { conf = JSON.parse(fs.readFileSync(path.join(STD, "daemon.json"), "utf8")); } catch {} }
  const base = `http://127.0.0.1:${conf?.port}`;
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`${base}/health`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 150)); }
  // 켜지면서 받기 시작한 판 하나를 다 받을 때까지 기다린다 — 받는 중에 대화를 열면 설치된 판으로 시작한다(PC 가 바쁠 때만 떨어지던 까닭)
  for (let i = 0; i < 60; i++) { try { if (Number((await (await fetch(`${base}/health`)).json()).live?.live) === SEQ1) break; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  const H = { "Content-Type": "application/json", "X-Freewill-Board": conf?.token || "" };
  const rpc = async (body, sid) => { const r = await fetch(`${base}/mcp`, { method: "POST", headers: { ...H, ...(sid ? { "Mcp-Session-Id": sid } : {}) }, body: JSON.stringify(body) }); return { sid: r.headers.get("mcp-session-id"), j: await r.json().catch(() => null) }; };
  const start = async (name) => (await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name, version: "1" } } })).sid;
  const ver = async (sid) => { const t = (await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" }, sid)).j?.result?.tools?.find((x) => x.name === "freewill_works"); return /판-하나/.test(t?.description || "") ? "판-하나" : /판-둘/.test(t?.description || "") ? "판-둘" : `?(${(t?.description || "없음").slice(0, 12)})`; };
  try {
    const A = await start("대화-A"); const a1 = await ver(A);
    publish({ "board/logic.mjs": mark("판-둘") }, { seq: SEQ1 + 60000 }); fs.rmSync(path.join(STD, "live-check.json"), { force: true });
    const B = await start("대화-B"); const b1 = await ver(B), a2 = await ver(A);
    ok("공유 서버: 대화 A 를 판 하나로 시작", a1 === "판-하나", a1);
    ok("공유 서버: 새 판을 올린 뒤 새 대화 B 는 판 둘", b1 === "판-둘", b1);
    ok("공유 서버: 대화 A 는 끝까지 판 하나 — 다른 대화가 새 판을 받아도 안 바뀜(도구 목록과 안 어긋남)", a2 === "판-하나", `A 다시 → ${a2}`);
  } finally { try { dp.kill(); } catch {} }
}
// 15~17) 화면 짝 맞추기(12/6): 서명된 설치 묶음과 app.js · app.css 가 둘 다 맞을 때만 바꿔 끼운다 — 한쪽만 새것이면 지금 화면 그대로
{
  const HOMEU = path.join(TMP, "uhome"); fs.mkdirSync(HOMEU, { recursive: true });
  const siteUi = (files, { tamper } = {}) => {   // board/app.js · app.css · install.json 을 가짜 깃허브에(install 의 해시는 files 대로)
    const hashes = {}; for (const [k, v] of Object.entries(files)) hashes[k] = sha(Buffer.from(v));
    const m = { seq: Date.now(), files: hashes }; const text = `freewill-install\n${m.seq}\n` + Object.keys(m.files).sort().map((k) => `${k} ${m.files[k]}`).join("\n");
    m.sig = crypto.sign(null, Buffer.from(text), privateKey).toString("base64"); if (tamper) tamper(m);
    fs.mkdirSync(path.join(SITE, "board"), { recursive: true }); fs.writeFileSync(path.join(SITE, "board", "install.json"), JSON.stringify(m));
  };
  const put = (rel, v) => fs.writeFileSync(path.join(SITE, rel), v);
  Object.assign(process.env, { USERPROFILE: HOMEU, HOME: HOMEU, FREEWILL_LIVE_TEST: "1", FREEWILL_LIVE_PUB: PUB, FREEWILL_UI_RAW: `${RAW}board/` });
  const LG = await import(`${pathToFileURL(path.join(PLUG, "board", "logic.mjs")).href}?ui=${++n}`);
  const UI = path.join(HOMEU, ".freewill-studio", "board", "live-ui"), read = (f) => { try { return fs.readFileSync(path.join(UI, f), "utf8"); } catch { return null; } };
  const J1 = "// board-app level 1\nconst A = 1;\n", C1 = ".a{color:red}\n", J2 = "// board-app level 1\nconst B = 2;\n", C2 = ".b{color:blue}\n";
  siteUi({ "board/app.js": J1, "board/app.css": C1 }); put("board/app.js", J1); put("board/app.css", C1);
  let e1 = null; try { await LG.pullUi(); } catch (e) { e1 = e.message; }
  ok("화면 짝: 서명된 묶음과 둘 다 맞으면 바꿔 끼움", !e1 && read("app.js") === J1 && read("app.css") === C1, e1 || "판 1");
  siteUi({ "board/app.js": J2, "board/app.css": C2 }); put("board/app.js", J2);   // 깃허브가 js 만 새것 · css 는 아직 옛것
  let e2 = null; try { await LG.pullUi(); } catch (e) { e2 = e.message; }
  ok("화면 짝: 한쪽만 새것(퍼지는 중)이면 지금 화면 그대로 — 새 js · 옛 css 로 안 섞임", !!e2 && read("app.js") === J1 && read("app.css") === C1, (e2 || "바뀜!").slice(0, 50));
  put("board/app.css", C2); siteUi({ "board/app.js": J2, "board/app.css": C2 }, { tamper: (m) => { m.sig = crypto.sign(null, Buffer.from("다른 글"), privateKey).toString("base64"); } });
  let e3 = null; try { await LG.pullUi(); } catch (e) { e3 = e.message; }
  ok("화면 짝: 서명이 틀리면 안 바꿈", !!e3 && read("app.js") === J1, (e3 || "바뀜!").slice(0, 40));

  // 19) 새 PC 설치(12/9, 요구 R24): install-board.ps1 의 자가 점검이 찾는 도구가 지금 서버 도구 목록에 있어야 한다 —
  // 12/8 보드 도구(freewill_board)를 빼고 점검은 그대로 둬서 그 뒤 새 설치가 모두 "board server did not start" 로 실패했다(이미 깐 PC 는 설치를 다시 안 돌려 몰랐다)
  const ps1 = fs.readFileSync(path.join(PLUG, "install", "install-board.ps1"), "utf8");
  const need = [...ps1.matchAll(/t\.includes\("([\w-]+)"\)/g)].map((m) => m[1]);
  const names = (LG.TOOLS || []).map((t) => t.name);
  ok("새 PC 설치: 설치 자가 점검이 찾는 도구가 지금 서버 도구 목록에 있음", need.length > 0 && names.length > 0 && need.every((x) => names.includes(x)), `찾는 것 ${need.join(",")} · 서버 도구 ${names.length}개`);
}

srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
const bad = results.filter((x) => !x.ok).length;
console.log(`\n${bad ? "✗" : "✓"} ${results.length - bad} / ${results.length} 통과`); process.exit(bad ? 1 : 0);
