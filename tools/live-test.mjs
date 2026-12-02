#!/usr/bin/env node
// 껍데기(live.mjs · server.mjs) 자동 시험 — 이 PC 안의 가짜 깃허브(127.0.0.1)와 시험용 열쇠로. 진짜 열쇠 · 진짜 저장소는 안 씀.
//   node tools/live-test.mjs
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import http from "node:http"; import crypto from "node:crypto";
import { spawn } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUG = path.join(REPO, "plugins", "freewill-studio");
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
  try { for (const d of fs.readdirSync(path.join(TMP, stateName, "live-server"))) fs.rmSync(path.join(TMP, stateName, "live-server", d, "live-check.json"), { force: true }); } catch {}   // 받는 곳마다 따로 둔 확인 시각도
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
  const env = { ...process.env, FREEWILL_LIVE_TEST: "1", FREEWILL_LIVE_PUB: PUB, FREEWILL_LIVE_RAW: RAW, FREEWILL_LIVE_STATE: path.join(TMP, stateName) };
  delete env.FREEWILL_LIVE_ROOT;   // 진짜 플러그인 뿌리
  const p = spawn(process.execPath, [path.join(PLUG, "board", "server.mjs"), "--port", "7990"], { env, stdio: ["pipe", "pipe", "pipe"] });
  let out = ""; p.stdout.on("data", (c) => (out += c));
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", clientInfo: { name: "live-test" }, capabilities: {} } }) + "\n");
  const t0 = Date.now(); while (!out.includes("\n") && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 50));
  p.kill(); try { return JSON.parse(out.split("\n")[0]).result; } catch { return null; }
}
const realLogic = fs.readFileSync(path.join(PLUG, "board", "logic.mjs"), "utf8");
const MARK = "시험 표식 — 새 채팅에 받은 서버 판";
publish({ "board/logic.mjs": realLogic.replace("작업 폴더의 생성 결과", `${MARK} 작업 폴더의 생성 결과`) }, { seq: Date.now() + 1e9 });
let res = await chat("c1");
ok("새 채팅(서버 새로 띄움) → 받은 서버 판의 안내문", res?.instructions?.includes(MARK), res ? (res.instructions || "").slice(0, 40) : "응답 없음");
publish({ "board/logic.mjs": "export const INSTRUCTIONS = ; // 깨진 판\n" }, { seq: Date.now() + 2e9 });
res = await chat("c2");
ok("받은 판이 깨졌으면 플러그인 판으로 돎(대화 안 막힘)", !!res?.instructions && !res.instructions.includes(MARK) && /프리윌 보드/.test(res.instructions), res ? (res.instructions || "").slice(0, 30) : "응답 없음");
const log2 = fs.readFileSync(path.join(TMP, "c2", "mcp.log"), "utf8");
ok("깨진 판은 기록에 남김", /안 돌아 플러그인 판으로/.test(log2));

srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
const bad = results.filter((x) => !x.ok).length;
console.log(`\n${bad ? "✗" : "✓"} ${results.length - bad} / ${results.length} 통과`); process.exit(bad ? 1 : 0);
