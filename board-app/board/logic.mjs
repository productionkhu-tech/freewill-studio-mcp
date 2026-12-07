// 프리윌 보드의 실제 동작 — server.mjs 가 부를 때마다 새로 읽는다(고쳐도 대화를 다시 열 필요 없음).
// 읽기: make-review.mjs --board-json(작업 폴더를 읽기만) · 반영: make-review.mjs --apply(검수 페이지 저장과 같음).
// 화면(ui://freewill/board.html)이 데이터 · 그림을 받는 세 길:
//   A. 화면 → 이 PC 그림 서버 직접(흉내 호스트) · R. 화면 → resources/read(Codex) · C. 도구 결과 _meta(Claude Code — 썸네일 + 앞 6초 미리보기)
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";

// 이 파일은 플러그인 안에서도, 껍데기가 받아 둔 자리(~/.freewill-studio/board/live-server/<판>)에서도 돈다 — 파일 자리는 늘 껍데기에게 묻는다
const ROOT = globalThis.__fwRoot || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // 플러그인 뿌리
const HERE = path.join(ROOT, "board");                                                                   // 플러그인의 board 폴더(설치 자리 · 개발 저장소 판별)
const F = (rel) => (globalThis.__fwFile ? globalThis.__fwFile(rel) : path.join(ROOT, rel));            // 받은 판에 있으면 그것, 아니면 플러그인 것
const MR = F("scripts/make-review.mjs");
const STATE = path.join(os.homedir(), ".freewill-studio", "board");   // 마지막 작업 · 고르던 것 · 기록(사람이 열 일 없음)
const CACHE = path.join(os.tmpdir(), "freewill-board");               // 썸네일 · 미리보기 · 보기용 영상(7일 지나면 지움)
export const UI = "ui://freewill/board.html";
export const port = () => globalThis.__fwPort || 7961;
// 이 PC 주소는 비밀 열쇠가 든 앞머리(/k/<열쇠>/)로만 받는다(12/3) — 아무 웹 페이지나 127.0.0.1 로 보드 기능을 부르지 못하게.
// 열쇠는 공유 보드 서버(daemon.mjs)가 daemon.json 의 것을 넣어 주고(다시 켜도 같음), 대화마다 뜨는 옛 서버는 켤 때마다 새로.
// 화면은 받은 server(= origin) 뒤에 길을 붙여 쓰므로 그대로 된다. 흉내 호스트 · 자동 점검(--http-only)만 열쇠 없이.
// 대화마다 뜨는 옛 서버도 PC 에 하나인 열쇠를 쓴다(12/3 — 서버가 다시 켜지면 열쇠가 바뀌어 채팅 위 보드가 404 로 '만드는 중'에 멈췄다). 흉내 호스트는 새로.
const KEY = (globalThis.__fwKey ||= (() => {
  if (process.argv.includes("--http-only")) return crypto.randomBytes(12).toString("hex");
  const f = path.join(STATE, "board-key.json");
  try { const k = JSON.parse(fs.readFileSync(f, "utf8")).key; if (/^[0-9a-f]{24}$/.test(k)) return k; } catch {}
  const k = crypto.randomBytes(12).toString("hex");
  try { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(f, JSON.stringify({ key: k }), { mode: 0o600 }); } catch {}
  return k;
})());
const DEVSIM = process.argv.includes("--http-only");
export const host = () => `http://127.0.0.1:${port()}`;
export const origin = () => `${host()}/k/${KEY}`;
// 대화별 상태 — 공유 보드 서버는 대화(MCP 세션)마다 작업 폴더 · 읽어 둔 모델 · 상대(Claude · Codex)가 따로다(globalThis.__fwSession 이 그 대화 것을 준다).
// 대화마다 뜨는 옛 서버엔 그게 없어 한 벌(SHARED)을 쓴다. 테이크 표 · 레퍼런스 · ffmpeg 줄 · 기록은 서버 하나에 한 벌.
const SHARED = (globalThis.__fw ||= { work: "", model: null, modelAt: 0, byId: new Map(), refs: new Map(), inflight: new Map(), slots: 0, queue: [], hits: [], swept: 0 });
const PER = new Set(["work", "model", "modelAt", "allTakes", "autoWork", "quotes", "appCalls"]);   // appCalls = 이 대화의 화면이 서버 도구를 부를 수 있음이 확인됨(12/8)   // quotes = 이 대화의 견적 번호(12/6)   // autoWork = 이 대화에서 freewill_send 가 만든 기본 작업 폴더   // allTakes = 반영이 찾는 그 작업의 테이크 전부(대화마다 작업이 다르니 따로)
const sess = () => { try { return globalThis.__fwSession?.() || SHARED; } catch { return SHARED; } };
const G = new Proxy(SHARED, { get: (t, k) => (PER.has(k) ? sess()[k] : t[k]), set: (t, k, v) => { (PER.has(k) ? sess() : t)[k] = v; return true; } });

export const note = (s) => { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "mcp.log"), `${new Date().toISOString().slice(0, 19)} ${s}\n`); } catch {} };
const readJson = (p, d = {}) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const sha = (s, n = 12) => crypto.createHash("sha1").update(String(s)).digest("hex").slice(0, n);
export const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".mov": "video/quicktime",
  ".m4v": "video/mp4", ".webm": "video/webm", ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript; charset=utf-8" };
// ---------- 보드 화면은 우리가 내려준다(힉스필드 같은 원격 MCP 처럼) — 고치면 다음 보드부터 바로, 앱 다시 켜기 · 플러그인 업데이트 없이 ----------
// 받는 것은 화면 코드(app.js · app.css) 둘뿐이고, 이 PC 에서 실행하지 않는다 — 글자로 실어 보내면 호스트의 막힌 칸(iframe) 안에서만 돈다.
// 파일을 옮기거나 지우는 도구(freewill_board_apply)와 설정 도구는 화면이 못 부른다(모델 전용). 화면이 서버보다 새 기능을 요구하면(level) 들어 있는 화면을 쓴다.
// 못 받으면(오프라인 등) 받아 둔 화면 → 플러그인에 든 화면. 개발 중인 저장소에서 띄우면(.git 있음) 받지 않고 이 폴더 화면.
export const SERVER_LEVEL = 6;   // 화면이 기대하는 서버 기능 단계 — 서버에 화면이 쓰는 새 도구 · 데이터가 생기면 올리고, app.js 첫 줄 level 도 같이
const UI_RAW = (process.env.FREEWILL_LIVE_TEST === "1" && process.env.FREEWILL_UI_RAW) || "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/board-app/board/";   // 시험 모드에서만 가짜 주소(live.mjs 와 같은 방식)
const UI_LIVE = path.join(STATE, "live-ui");
const DEV_CHECKOUT = fs.existsSync(path.join(HERE, "..", "..", ".git")) || process.env.FREEWILL_BOARD_LIVE === "0";
const levelOf = (js) => Number((/board-app level (\d+)/.exec(String(js).slice(0, 300)) || [])[1] || 1);
export async function pullUi() {   // 내보냄 — 시험(tools/live-test.mjs)이 짝 맞추기를 본다
  // 5분 단위 꼬리표(?v=) — 같은 5분 안엔 사무실 70명이 한 사본을 나눠 받아 깃허브에 거의 안 닿고, 깃허브 CDN 이 옛 사본을 오래 붙들어도
  // (12/4 live.json gzip 사본이 12시간 넘게 옛것) 5분 뒤엔 새 열쇠라 새로 받는다
  const v = Math.floor(Date.now() / 300e3);
  const get = async (f) => {
    const r = await fetch(`${UI_RAW}${f}?v=${v}`, { signal: AbortSignal.timeout(5000), redirect: "error" });
    if (!r.ok) throw new Error(`${f} HTTP ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer()); if (!b.length || b.length > 2e6) throw new Error(`${f} 크기 이상`); return b;
  };
  const [mb, jb, cb] = await Promise.all([get("install.json"), get("app.js"), get("app.css")]);
  // 짝 맞추기(12/6 사용자 "업데이트하면 애매하게 바뀌며 오류"): 깃허브는 올린 직후 파일마다 따로 늦게 바뀐다 — 새 app.js 에 옛 app.css 처럼
  // 짝이 어긋난 채 받지 않게, 서명된 설치 묶음(install.json)의 해시와 둘 다 맞을 때만 바꿔 끼운다. 아니면 지금 화면 그대로(5분 뒤 다시)
  const m = JSON.parse(mb.toString("utf8"));
  if (!verifyInstall(m)) throw new Error("설치 묶음 서명이 안 맞음 — 지금 화면 그대로");
  const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
  if (sha(jb) !== m.files?.["board/app.js"] || sha(cb) !== m.files?.["board/app.css"]) throw new Error("화면 짝(app.js · app.css)이 서명된 묶음과 다름 — 깃허브가 아직 퍼뜨리는 중, 지금 화면 그대로");
  const js = jb.toString("utf8"), css = cb.toString("utf8");
  if (levelOf(js) > SERVER_LEVEL) throw new Error(`새 화면이 더 새 서버를 요구(${levelOf(js)} > ${SERVER_LEVEL}) — 플러그인이 업데이트될 때까지 들어 있는 화면`);
  fs.mkdirSync(UI_LIVE, { recursive: true });
  for (const [f, t] of [["app.css", css], ["app.js", js]]) { const p = path.join(UI_LIVE, f); if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== t) writeAtomic(p, t); }   // css 먼저 · js 나중(readUi 는 js 시각을 본다)
}
async function freshUi(wait = 0) {   // 5분에 한 번까지 — 보드를 띄울 때 최대 wait ms 기다린다
  if (DEV_CHECKOUT) return;
  if (!G.uiJob && Date.now() - (G.uiAt || 0) > 5 * 60e3) {
    G.uiAt = Date.now();
    G.uiJob = pullUi().catch((e) => note(`화면 최신판 못 받음(받아 둔 화면 · 플러그인 화면으로): ${e.message}`)).finally(() => { G.uiJob = null; });
  }
  if (wait && G.uiJob) await Promise.race([G.uiJob, new Promise((r) => setTimeout(r, wait))]);
}
function readUi() {   // 받아 둔 화면이 플러그인 화면보다 새것이고 이 서버로 돌 수 있으면 그것, 아니면 플러그인 화면
  const local = { js: fs.readFileSync(path.join(HERE, "app.js"), "utf8"), css: fs.readFileSync(path.join(HERE, "app.css"), "utf8"), from: "플러그인" };
  if (DEV_CHECKOUT) return { ...local, from: "개발 폴더" };
  try {
    const pj = path.join(UI_LIVE, "app.js"), pc = path.join(UI_LIVE, "app.css");
    if (fs.statSync(pj).mtimeMs < fs.statSync(path.join(HERE, "app.js")).mtimeMs) return local;
    const js = fs.readFileSync(pj, "utf8"), css = fs.readFileSync(pc, "utf8");
    if (levelOf(js) <= SERVER_LEVEL) return { js, css, from: "저장소" };
  } catch {}
  return local;
}
const APP_VER = (u = readUi()) => crypto.createHash("sha1").update(u.js).update(u.css).digest("hex").slice(0, 7);
const UI_VER = () => Math.round(fs.statSync(F("board/board.html")).mtimeMs / 1000).toString(36);
const srvInfo = () => { try { return globalThis.__fwLive?.() || null; } catch { return null; } };   // { using · live · bundled · shell · dev } — 화면의 판 정보 · 버그 제보에   // 버그 제보에 서버 판 — 어느 서버 판이 돌았는지
const app = () => { const u = readUi(); return { js: u.js, css: u.css, ver: APP_VER(u), from: u.from, level: SERVER_LEVEL, srv: srvInfo() }; };
const client = () => String((sess().client || globalThis.__fwClient)?.info?.name || "");
const isCodex = () => /codex|openai|chatgpt/i.test(client());
// ---------- 껍데기 스스로 바꾸기(12/4) ----------
// 껍데기(live · server · daemon)는 설치 스크립트로만 바뀌었다 — 그래서 12/4 받기 주소 고침(꼬리표)이 이미 설치한 PC 엔 안 갔다
// (사용자 12/4 "깃허브 업데이트 안 된 게 너무 큼"). 설치 스크립트와 같은 확인(서명된 install.json · 파일마다 SHA256)을 거친 껍데기만,
// SHELL 번호가 이 PC 것과 같을 때만(속과 주고받는 게 그대로) 바꿔 끼운다. 도는 보드 서버는 옛 껍데기를 그대로 쓰고 다음에 켜질 때
// (Windows 로그인 · 설치)부터 새 껍데기. 설치 스크립트로 깐 자리(~/.freewill-studio/board-app)만 · 6시간에 한 번까지.
const APP_RAW = "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/board-app/";
const INSTALL_PUB = (process.env.FREEWILL_LIVE_TEST === "1" && process.env.FREEWILL_LIVE_PUB) || "MCowBQYDK2VwAyEAwBFy75LSFxn2MtAul9JnvTSFfWthCGUox4DSUWUExaw=";   // live.mjs 의 공개 열쇠와 같다(시험 모드에서만 시험 열쇠)
const SHELL_FILES = ["board/live.mjs", "board/server.mjs", "board/daemon.mjs"];
const shellNo = (t) => Number((/export const SHELL = (\d+)/.exec(String(t)) || [])[1] || 0);
// 서명된 설치 묶음(install.json)인가 — install-board.ps1 · sign-live.mjs 와 같은 글로 확인. 껍데기 바꾸기 · 화면 받기(pullUi)가 같이 쓴다
function verifyInstall(m) {
  try {
    if (!m || !m.files || typeof m.sig !== "string") return false;
    const signed = `freewill-install\n${m.seq}\n` + Object.keys(m.files).sort().map((k) => `${k} ${m.files[k]}`).join("\n");
    return crypto.verify(null, Buffer.from(signed), crypto.createPublicKey({ key: Buffer.from(INSTALL_PUB, "base64"), format: "der", type: "spki" }), Buffer.from(m.sig, "base64"));
  } catch { return false; }
}
export async function upgradeShell() {
  if (DEV_CHECKOUT || DEVSIM || process.env.FREEWILL_LIVE_TEST === "1") return "건너뜀";
  if (path.resolve(HERE).toLowerCase() !== path.join(os.homedir(), ".freewill-studio", "board-app", "board").toLowerCase()) return "설치 자리 아님";
  const stamp = path.join(STATE, "shell-check.json"), st = readJson(stamp);
  if (st.v === 2 && Date.now() < (st.next || 0)) return "방금 확인함";   // v 없는 기록(12/4 첫 판 — 옛 묶음을 보고 6시간 막아 버림)은 무시
  const later = (ms) => { try { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(stamp, JSON.stringify({ v: 2, at: Date.now(), next: Date.now() + ms })); } catch {} };
  later(6 * 3600e3);
  try {
    const v = Math.floor(Date.now() / 120e3), sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
    const get = async (rel) => { const r = await fetch(`${APP_RAW}${rel}?v=${v}`, { signal: AbortSignal.timeout(15000), redirect: "error" }); if (!r.ok) throw new Error(`${rel} HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
    const m = JSON.parse((await get("board/install.json")).toString("utf8"));
    if (!verifyInstall(m)) throw new Error("설치 묶음 서명이 안 맞음 — 안 씀");
    // 올린 직후 몇 분은 깃허브가 파일마다 따로 늦게 바뀐다(12/4: live.json 은 새것 · install.json 은 옛것). 설치 묶음은 같은 서명 때 서버 판보다
    // 늦게 서명되니(seq 가 더 큼) 지금 도는 서버 판보다 옛것이면 아직 안 퍼진 것 — 10분 뒤 다시
    // 바닥 = 지금 도는 서버 판 · 설치 때 받은 판(board/live.json) · 마지막으로 바꿔 끼운 묶음 — 이보다 옛 묶음으로는 절대 안 바꾼다(되돌리기 방지)
    const applied = path.join(STATE, "shell-applied.json");
    const floor = Math.max(Number(srvInfo()?.live || 0), Number(readJson(path.join(ROOT, "board", "live.json")).seq || 0), Number(readJson(applied).seq || 0));
    if (floor && !(Number(m.seq) >= floor)) {
      later(10 * 60e3); const t = setTimeout(() => { upgradeShell().catch(() => {}); }, 10 * 60e3 + 5000); t.unref?.();
      note(`껍데기 확인 미룸 — 설치 묶음(${m.seq})이 이 PC 판(${floor})보다 옛것(깃허브가 아직 퍼뜨리는 중) · 10분 뒤 다시`); return "아직 옛 묶음";
    }
    const todo = SHELL_FILES.filter((rel) => { if (!/^[0-9a-f]{64}$/.test(m.files?.[rel] || "")) return false; try { return sha(fs.readFileSync(path.join(ROOT, rel))) !== m.files[rel]; } catch { return false; } });
    if (!todo.length) return "껍데기 최신";
    const got = [];
    for (const rel of todo) { const b = await get(rel); if (sha(b) !== m.files[rel]) throw new Error(`${rel} 내용이 서명과 다름(아직 퍼지는 중일 수 있음)`); got.push([rel, b]); }
    // 속과 주고받는 번호(SHELL)가 올라갔으면 새 속 · 새 설치 묶음이 같이 필요하다 — 그건 설치 스크립트 몫
    const cur = shellNo(fs.readFileSync(path.join(ROOT, "board", "live.mjs"), "utf8")), nl = got.find(([rel]) => rel === "board/live.mjs");
    const next = nl ? shellNo(nl[1].toString("utf8")) : cur;
    if (!cur || next !== cur) { note(`껍데기 바꾸기 건너뜀 — SHELL ${cur} → ${next}(설치 스크립트를 다시 돌려야)`); return "SHELL 다름"; }
    for (const [rel, b] of got) { const p = path.join(ROOT, rel), tmp = `${p}.${process.pid}.tmp`; fs.writeFileSync(tmp, b); try { fs.copyFileSync(p, `${p}.bak`); } catch {} fs.renameSync(tmp, p); }
    try { fs.writeFileSync(applied, JSON.stringify({ seq: m.seq, at: new Date().toISOString(), files: todo })); } catch {}
    note(`껍데기 바꿈(${todo.join(" · ")}, 설치 묶음 ${m.seq}) — 보드 서버가 다시 켜질 때부터`);
    return "바꿈";
  } catch (e) { note(`껍데기 확인 못 함(그대로): ${e.message || e}`); return "실패"; }
}
// 서버 속 판마다 처음 불릴 때 뒤에서 한 번(대화는 안 막음) — 판이 바뀌면 같은 데몬 안에서도 다시 본다(12/4 첫 판은 데몬당 한 번이라 놓침)
if (globalThis.__fwShellUp !== import.meta.url) { globalThis.__fwShellUp = import.meta.url; const t = setTimeout(() => { upgradeShell().catch(() => {}); }, 8000); t.unref?.(); }

// ---------- GPT(Codex) 잠수함 업데이트 ----------
const SELF_EVERY = 12 * 3600e3;
function codexExe() {
  const cands = [];
  if (process.env.CODEX_EXE) cands.push(process.env.CODEX_EXE);
  if (process.platform === "win32") {
    const bin = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "OpenAI", "Codex", "bin");
    try { for (const d of fs.readdirSync(bin)) { const p = path.join(bin, d, "codex.exe"); if (fs.existsSync(p)) cands.push(p); } } catch {}
    cands.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  } else for (const p of ["/Applications/Codex.app/Contents/Resources/codex", "/usr/local/bin/codex", "/opt/homebrew/bin/codex"]) if (fs.existsSync(p)) cands.push(p);
  return cands[0] || "";
}
export function selfUpdate() {
  try {
    if (!isCodex() || DEV_CHECKOUT) return;
    // 설치 자리: <CODEX_HOME>/plugins/cache/<마켓>/<플러그인>/<판>/board
    const parts = HERE.split(path.sep); const i = parts.lastIndexOf("cache"); if (i < 0 || parts.length < i + 4) return;
    const market = parts[i + 1], plugin = parts[i + 2], ver = parts[i + 3];
    const f = path.join(STATE, "selfupdate.json"), last = readJson(f);
    if (Date.now() - (last.at || 0) < SELF_EVERY) return;
    const exe = codexExe(); if (!exe) return note("잠수함 업데이트: Codex 실행 파일을 못 찾음");
    fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(f, JSON.stringify({ at: Date.now(), from: ver }));
    const run = (args) => new Promise((ok) => { const p = spawn(exe, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }); let out = ""; p.stdout.on("data", (c) => (out += c)); p.stderr.on("data", (c) => (out += c)); p.on("close", (code) => ok({ code, out })); p.on("error", (e) => ok({ code: -1, out: String(e.message || e) })); setTimeout(() => { try { p.kill(); } catch {} }, 120000); });
    (async () => {
      const u = await run(["plugin", "marketplace", "upgrade", market]);
      const home = process.env.CODEX_HOME || path.join(os.homedir(), ".codex");
      const snap = readJson(path.join(home, ".tmp", "marketplaces", market, "plugins", plugin, ".codex-plugin", "plugin.json"));
      const newer = snap.version && snap.version !== ver;
      note(`잠수함 업데이트: ${market} 새로 받음(${u.code}) · 지금 ${ver} · 저장소 ${snap.version || "?"}${newer ? " → 설치" : " — 그대로"}`);
      if (newer) { const a = await run(["plugin", "add", `${plugin}@${market}`]); note(`잠수함 업데이트: ${plugin} ${snap.version} 설치 ${a.code === 0 ? "됨(다음 GPT 대화부터)" : "실패 " + a.out.slice(0, 160)}`); }
    })().catch((e) => note(`잠수함 업데이트 실패: ${e.message || e}`));
  } catch (e) { note(`잠수함 업데이트 실패: ${e.message || e}`); }
}

export const INSTRUCTIONS = [
  "프리윌 보드 — 작업 폴더의 생성 결과(이미지 · 영상)를 채팅 안 검수 보드로 띄운다. 생성 · 과금 없음.",
  "1) 사용자가 결과를 보거나 검수하려 하면(결과 보여 줘 · 검수하자 · 뭐 나왔어 · 보드) 검수 페이지 대신 freewill_board 를 부른다. 보내기 스크립트로 받은 결과를 알릴 때도 보드로 보여 준다.",
  "   work 는 비워도 된다(이 대화 폴더 · 마지막 작업에서 찾음). 작업이 여럿이라고 돌아오면 사용자에게 묻는다. 씬을 말하면 scene 에, 특정 테이크만이면 ids 에. '지난번 · 다른 작업'인데 작업 폴더를 모르면 freewill_works 로 최근 작업을 보고 고른다.",
  "2) 보드에서 사용자가 '채팅으로 보내기'를 누르면 '[검수 N회차] …' 글이 온다 → freewill_board_apply(text=그 글 그대로)로 반영하고 결과를 짧게 알린다. 글에 없는(안 고른) 테이크는 그대로 둔다 — 따로 묻지 않는다. '메모' 줄은 안 고르고 메모만 남긴 것.",
  "   보드는 현장 말로 고른다 — OK(쓸 것) · KEEP(보류) · NG(안 씀 · 탈락). 반영 = 검수 페이지 저장과 같다: OK 제자리, KEEP 은 hold/ 로, NG 는 탈락(우리 사본만 지움 — 앱 원본은 앱에 남음), 받지 않은 영상은 OK · KEEP 만 받는다.",
  "   메모 없는 NG 는 버리고 끝(묻지 않음) · 메모 없는 KEEP 은 그대로. NG · KEEP 에 고칠 점 메모가 있으면 보낸 것 자체가 다시 만들기 승인 — 묻지 말고 같은 설정 · 과금으로 메모를 반영해 바로 다시 만든다(반영 결과에 '다시 만들 것'으로 나옴). 과금이 비었거나 설정을 바꿔야 할 때만 묻는다.",
  "3) '… 를 다음 컷 레퍼런스로 써 줘 — id X' → freewill_board_take(id=X)로 파일 경로를 받아 다음 작업의 레퍼런스로 쓴다.",
  "4) '… 폴더 열어 줘 — id X' → board_reveal_take(id=X). '… 원본 받아 줘 — id X' → board_save(id=X). '… 원본으로 보여 줘 — id X' → freewill_board(work, ids=[X])(그 테이크만 원본으로 이 보드에 — 25MB 넘는 파일이면 board_open). '… 전체 길이로 보여 줘 — id X' → board_open(id=X).",
  "5) 보드는 스스로 채팅에 글을 보내지 않는다. 사용자가 보드에서 고르기만 하고 다음 일을 시키면, 짐작하지 말고 '채팅으로 보내기'를 먼저 눌러 달라고 한다.",
  "6) 화면(보드)이 안 보이는 환경(CLI 등)이면 요약을 글로 알리고 보드 결과의 page 주소를 준다(브라우저에서 같은 보드 — 거기서 '채팅으로 보내기'를 누르면 글이 복사되니 이 대화에 붙여 넣으라고).",
  "7) 이미지 · 영상 결과가 나오면 보드는 늘 띄운다(아이데이션 중엔 안 띄움) — 단 한 번: 보내기(freewill_send · freewill_final) · 기다리기(freewill_wait)는 화면 없이 돌고, 결과 보드는 다 끝난 뒤 freewill_board 로 한 번(여러 번 나눠 보냈으면 다 끝난 뒤 마지막에 한 번만). 사용자가 '보드 띄우지 마'처럼 늘 끄라고 하면 freewill_board_auto(on=false), 다시 켜라면 on=true.",
  "8) 보드는 판(회차) 단위 — 피드백을 보내 반영되면 그 판은 끝(고른 것 · 안 고른 것 모두 — 채팅 위 옛 보드는 그 상태로 멈춤). 다음 보드엔 그 뒤에 새로 나온 것만 보인다. 새 결과가 아직 없으면 '새 결과를 기다리는 중'. 사용자가 '지난 것도 · 전체'라고 할 때만 freewill_board(all=true).",
  "9) 이 안내가 플러그인 스킬(freewill-board) 글과 다르면 이 안내가 최신이다(서버는 새 채팅마다 최신 판을 받는다). 사용자에게 플러그인 업데이트 · 앱 다시 켜기를 시키지 않는다.",
  "10) 사용자가 '앞으로 · 늘' 작업 폴더(둘 자리) · 영상 출력 형식(mov · mp4)을 정하면 freewill_prefs(set) 로 저장한다 — 다른 메모리 · 설정 파일 말고. 새 대화마다 freewill_apps 의 prefs 로 돌아오니 다시 묻지 않는다.",
  "11) 선택지는 어느 권한에서든 버튼으로 받는다 — 선택 창(freewill_ask)이 '바로 닫혔다 · 못 띄운다'고 돌아오거나 GPT 권한이 '전체 액세스'면 번호로 글로 묻지 말고 freewill_choose(같은 인자)로 채팅 안 버튼 카드를 띄우고 그 턴을 끝낸다. 사용자가 누르면 고른 답이 채팅 글로 온다.",
].join("\n");

// ---------- 작업 폴더 ----------
const isWork = (w) => !!w && (fs.existsSync(path.join(w, "05_prompts", "review")) || fs.existsSync(path.join(w, "_검수")));
function findWork(start) {
  let w = path.resolve(String(start || ""));
  for (let i = 0; i < 6; i++) { if (isWork(w)) return w; const up = path.dirname(w); if (up === w) break; w = up; }
  return "";
}
function useWork(arg) {
  if (arg) {
    const w = findWork(arg);
    if (!w) return { error: `작업 폴더가 아님(또는 없음): ${arg} — 05_prompts/review(예전 틀 _검수)가 있는 폴더를 준다` };
    G.work = w; if (!process.argv.includes("--http-only")) try { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(path.join(STATE, "last.json"), JSON.stringify({ work: w, at: new Date().toISOString() })); } catch {}
    return { work: w };
  }
  // 안 알려 주면: 이 대화의 폴더(또는 그 위)가 작업 폴더 → 이 서버가 이번에 연 작업 → 마지막에 연 작업 → 이 대화 폴더 아래의 작업(하나뿐일 때)
  const here = findWork(process.cwd());
  if (here) return useWork(here);
  const w = G.work || readJson(path.join(STATE, "last.json")).work;
  if (w && isWork(w)) { G.work = w; return { work: w }; }
  const found = worksUnder(process.cwd());
  if (found.length === 1) return useWork(found[0]);
  return { error: found.length ? `작업 폴더가 여럿 — 사용자에게 어느 작업인지 묻고 work 로 준다: ${found.slice(0, 6).join(" | ")}`
    : "작업 폴더를 모름 — freewill_works 로 최근 작업을 보고(또는 사용자에게 묻고) freewill_board(work=<작업 폴더 절대 경로>)로 한 번 알려 준다(다음부터 기억)" };
}
function markShown() {   // 이 작업의 보드를 지금 띄웠음 — 훅이 '새 결과인데 보드를 안 띄움'을 가릴 때 본다
  if (!G.work) return;
  const f = path.join(STATE, "shown.json");
  try { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(f, JSON.stringify({ ...readJson(f), [path.resolve(G.work)]: Date.now() })); } catch {}
}
// 결과가 마지막으로 들어온 때(받기 목록 파일의 수정 시각)
const resultsAt = (w) => { for (const f of [path.join(w, "05_prompts", "review", "목록.tsv"), path.join(w, "_검수", "목록.tsv")]) try { return fs.statSync(f).mtimeMs; } catch {} return 0; };
// freewill_board 를 work 없이 불렀을 때만: 이 대화 폴더 · 이 서버가 연 작업 · 마지막에 연 작업 · 이 대화 폴더 아래 작업 중 결과가 가장 최근에 들어온 것.
// 12/3 사용자 PC — 새 작업(강아지)을 만들고 work 없이 불러 예전 작업(portrait-study)이 떴다('이 서버가 연 작업 · 마지막 작업'이 먼저였음).
// 고르기 · 저장처럼 이미 연 보드에 붙는 일(useWork())은 그대로 — 검수 중에 다른 작업으로 옮겨 가면 안 된다.
function guessWork() {
  const seen = new Set(), list = [];
  for (const w of [findWork(process.cwd()), G.work, readJson(path.join(STATE, "last.json")).work, ...worksUnder(process.cwd())]) {
    if (!w || !isWork(w)) continue; const p = path.resolve(w), k = p.toLowerCase(); if (seen.has(k)) continue; seen.add(k); list.push(p);
  }
  if (!list.length) return useWork();   // 예전 안내(작업 폴더를 모름 · 여럿)
  list.sort((a, b) => resultsAt(b) - resultsAt(a));
  return { ...useWork(list[0]), guessed: list.length };
}
function worksUnder(root, depth = 0, out = []) {   // 대화 폴더 아래의 작업 폴더(최근에 결과가 들어온 것 먼저)
  if (depth > 3 || out.length > 40) return out;
  let ds = []; try { ds = fs.readdirSync(root, { withFileTypes: true }); } catch { return out; }
  for (const d of ds) {
    if (!d.isDirectory() || /^[._]|^node_modules$/.test(d.name)) continue;
    const p = path.join(root, d.name);
    if (isWork(p)) out.push(p); else worksUnder(p, depth + 1, out);
  }
  if (depth) return out;
  return out.sort((a, b) => resultsAt(b) - resultsAt(a));
}
// 작업 폴더 읽기 — 비동기(공유 서버를 안 멈춘다). 같은 작업을 동시에 부르면 자식 프로세스 하나를 같이 기다린다(작업 폴더별).
// 결과는 부른 대화(G)에 넣는다 — 기다리는 사이에도 대화 문맥(AsyncLocalStorage)은 이어진다.
const MODEL_FLIGHT = new Map();
async function model(work = G.work, force = false) {
  if (!work) return null;
  if (!force && G.model && G.model.work === work && Date.now() - G.modelAt < 1500) return G.model;
  let job = !force && MODEL_FLIGHT.get(work);
  if (!job) {
    job = (async () => {
      const r = await runAsync([MR, work, "--board-json"], { timeout: 60000, maxBuffer: 256e6 });
      if (r.status !== 0) throw new Error(`make-review 읽기 실패: ${String(r.stderr || r.error?.message || r.error || "").trim().slice(0, 300)}`);
      return JSON.parse(r.stdout);
    })();
    MODEL_FLIGHT.set(work, job);
    const clear = () => { if (MODEL_FLIGHT.get(work) === job) MODEL_FLIGHT.delete(work); };
    job.then(clear, clear);
  }
  const m = await job;
  G.model = m; G.modelAt = Date.now(); return m;
}

// ---------- 그림 · 영상(이 PC 의 ffmpeg — 한 번 만들면 임시 폴더에 둔다) ----------
// ffmpeg · ffprobe — 보드 설치가 받아 둔 것(~/.freewill-studio/runtime/ffmpeg, 이 PC 에 없을 때만 받음)이 있으면 그것, 아니면 PATH 의 것
const FFX = (n) => { const p = path.join(os.homedir(), ".freewill-studio", "runtime", "ffmpeg", process.platform === "win32" ? `${n}.exe` : n); return fs.existsSync(p) ? p : n; };
const ENC = (s) => encodeURIComponent(s);
const srcOf = (m) => (m.remote ? `${m.sd || "http://127.0.0.1:3000"}/api/media/${ENC(m.task)}?ext=${ENC(path.extname(m.file))}` : m.abs);
const keyOf = (m) => { if (m.remote) return sha(`task:${m.task}`, 16); try { const s = fs.statSync(m.abs); return sha(`${m.abs}|${s.size}|${s.mtimeMs}`, 16); } catch { return sha(m.abs, 16); } };
async function slot(fn) {   // 한 번에 ffmpeg 넷까지
  if (G.slots >= 4) await new Promise((r) => G.queue.push(r));
  G.slots++; try { return await fn(); } finally { G.slots--; G.queue.shift()?.(); }
}
function ffmpeg(args, ms = 180000) {
  return new Promise((res) => {
    const p = spawn(FFX("ffmpeg"), ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    let err = ""; p.stderr.on("data", (d) => (err += d)); const to = setTimeout(() => p.kill(), ms);
    p.on("close", (code) => { clearTimeout(to); res({ code, err }); }); p.on("error", (e) => { clearTimeout(to); res({ code: -1, err: String(e.message || e) }); });
  });
}
// 썸네일 · 보기용을 못 만든 원본(깨진 파일) — 보드가 '파일을 못 읽음'으로 보이게(12/8 넓은 QA: 0바이트 · 깨진 파일이 까만 칸으로만 보였다)
const BROKEN_SRC = (globalThis.__fwBroken ||= new Map());   // 경로 → 그때의 수정 시각(파일을 바꿔 넣으면 다시 봄)
const mtimeOf = (p) => { try { return fs.statSync(p).mtimeMs; } catch { return -1; } };
const isBroken = (p) => { try { const st = fs.statSync(p); return st.size === 0 || BROKEN_SRC.get(path.resolve(p)) === st.mtimeMs; } catch { return false; } };
async function ensure(out, args) {   // out 이 없으면 ffmpeg 로 만든다(같은 것을 동시에 두 번 만들지 않음)
  if (fs.existsSync(out) && fs.statSync(out).size > 0) return out;
  if (G.inflight.has(out)) return G.inflight.get(out);
  const job = slot(async () => {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const tmp = out.replace(/(\.\w+)$/, `.part${process.pid}$1`);
    const r = await ffmpeg([...args, tmp]);
    if (r.code === 0 && fs.existsSync(tmp) && fs.statSync(tmp).size > 0) { try { fs.renameSync(tmp, out); } catch {} }
    else { try { fs.unlinkSync(tmp); } catch {} note(`ffmpeg 실패 ${path.basename(out)}: ${r.err.trim().slice(0, 160)}`); const src = args[args.indexOf("-i") + 1];
      // 파일 자체가 깨졌다는 ffmpeg 말일 때만(ffmpeg 가 없거나 · 시간 초과 · 잠깐 실패면 표시하지 않음 — 12/8 시험에서 ffmpeg 가 없으니 전부 '못 읽음'이 됨)
      if (src && !/^https?:/.test(src) && r.code > 0 && /Invalid (data found|PNG signature|JPEG)|inflate returned error|error while decoding|moov atom not found|could not find codec|End of file|does not contain any stream|Error opening input/i.test(r.err)) BROKEN_SRC.set(path.resolve(src), mtimeOf(src)); }
    return fs.existsSync(out) ? out : null;
  });
  G.inflight.set(out, job); try { return await job; } finally { G.inflight.delete(out); }
}
// 카드 그림 — 긴 변 480px · 화질 5(12/3 사용자 "화질이 왜 이리 안 좋아": 320px · 7 이라 고해상도 화면에서 늘려 보여 뿌옜다). 새 이름 자리(t2)라 옛 작은 것을 안 쓴다
const thumbOf = (m) => ensure(path.join(CACHE, "t2", keyOf(m) + ".jpg"), [...(m.video ? ["-ss", "0.4"] : []), "-i", srcOf(m), "-frames:v", "1", "-vf", "scale='if(gt(iw,ih),min(480,iw),-2)':'if(gt(iw,ih),-2,min(480,ih))'", "-q:v", "5"]);
const largeOf = (m) => ensure(path.join(CACHE, "lg3", keyOf(m) + ".jpg"), ["-i", srcOf(m), "-frames:v", "1", "-vf", "scale='min(1280,iw)':-2", "-q:v", "3"]);   // 12/8 화질 5→3(Claude 크게 보기는 이것뿐)
const hiOf = (m) => ensure(path.join(CACHE, "hi", keyOf(m) + ".jpg"), ["-i", srcOf(m), "-frames:v", "1", "-vf", "scale='min(2560,iw)':-2", "-q:v", "2"]);   // 크게 보기 고화질(필요할 때 한 장씩)
const fullOf = (m) => ensure(path.join(CACHE, "fv", keyOf(m) + ".mp4"), ["-i", srcOf(m), "-vf", "scale='min(960,iw)':-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "24",
  "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"]);   // 크게 보기 영상 — 전체 길이(필요할 때 한 편씩)
const viewOf = (m) => ensure(path.join(CACHE, "vw", keyOf(m) + ".mp4"), ["-i", srcOf(m), "-vf", "scale='min(1280,iw)':-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "24",
  "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"]);
const previewOf = (m) => ensure(path.join(CACHE, "pv2", keyOf(m) + ".mp4"), ["-i", srcOf(m), "-t", "6", "-vf", "scale='min(640,iw)':-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",   // 12/8 480·31 → 640·28
  "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart"]);
const refThumbOf = (p) => ensure(path.join(CACHE, "rf", sha(p, 16) + ".jpg"), ["-i", p, "-frames:v", "1", "-vf", "scale=240:-2", "-q:v", "7"]);
async function originalOf(m) {   // 받기 — 받은 파일은 그대로, 받지 않은 영상은 앱에서 한 번 받아 임시 폴더에
  if (!m.remote) return fs.existsSync(m.abs) ? m.abs : null;
  const out = path.join(CACHE, "orig", keyOf(m) + path.extname(m.file));
  if (fs.existsSync(out)) return out;
  const r = await fetch(srcOf(m)); if (!r.ok) throw new Error(`앱에서 못 받음(HTTP ${r.status}) — 시댄스 앱이 켜져 있어야 한다`);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); return out;
}
// 화면이 부르는 그림 주소(th/<id>.jpg · vw/<id>.mp4 · lg/<id>.jpg · rf/<id>.jpg) → 이 PC 파일
export async function safeMedia(rel) {
  const m = /^(th|vw|lg|rf|pv)\/([a-z0-9]+)\.(jpg|mp4)$/.exec(String(rel || ""));
  if (!m) return null;
  if (m[1] === "rf") { const p = G.refs.get(m[2]); return p && fs.existsSync(p) ? refThumbOf(p) : null; }
  if (!G.byId.size && G.work) await data();
  const t = G.byId.get(m[2]); if (!t) return null;
  return m[1] === "th" ? thumbOf(t) : m[1] === "lg" ? largeOf(t) : m[1] === "pv" ? previewOf(t) : t.video ? viewOf(t) : null;
}

// Codex 는 <video> 로 가는 길을 다 막는다(12/2 확인) — 화면이 직접 푼다(WebCodecs → canvas, 소리 WebAudio).
// 보기용 영상(H.264 · faststart)에서 샘플 위치표(ffprobe) + avcC + 소리(m4a)를 한 묶음으로. 다시 인코딩 없음.
async function codecOf(p) {
  const r = await runAsyncExe(FFX("ffprobe"), ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=profile,level", "-of", "json", p], { timeout: 30000 });
  let x = {}; try { x = JSON.parse(r.stdout || "{}").streams?.[0] || {}; } catch {}
  const pi = { Baseline: 0x42, "Constrained Baseline": 0x42, Main: 0x4d, High: 0x64 }[x.profile] ?? 0x64, cf = x.profile === "Constrained Baseline" ? 0xe0 : 0;
  return "avc1." + [pi, cf, x.level > 0 ? x.level : 40].map((n) => n.toString(16).padStart(2, "0")).join("");
}
export async function wcPack(rel) {
  const src = await safeMedia(rel); if (!src || !/\.mp4$/.test(src)) return null;
  const cache = src.replace(/\.mp4$/, ".wc.json");
  if (fs.existsSync(cache) && fs.statSync(cache).mtimeMs >= fs.statSync(src).mtimeMs) return fs.readFileSync(cache, "utf8");
  const pr = await runAsyncExe(FFX("ffprobe"), ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height:packet=pts_time,size,pos,flags:format=duration",
    "-show_packets", "-of", "json", src], { maxBuffer: 128e6, timeout: 120000 });
  let j; try { j = JSON.parse(pr.stdout); } catch { return null; }
  const vs = j.streams?.[0]; if (!vs || vs.codec_name !== "h264") return null;
  const buf = fs.readFileSync(src);
  let i = -1; do { i = buf.indexOf("avcC", i + 1); } while (i >= 4 && buf[i + 4] !== 1);
  if (i < 4) return null;
  const desc = buf.subarray(i + 4, i - 4 + buf.readUInt32BE(i - 4));
  const samples = (j.packets || []).map((p) => [+p.pos, +p.size, +p.pts_time, String(p.flags).includes("K") ? 1 : 0]).filter((s) => s[0] >= 0);
  const aout = src.replace(/\.mp4$/, ".m4a");
  if (!fs.existsSync(aout)) await ffmpeg(["-i", src, "-vn", "-c:a", "copy", aout]);
  const audio = fs.existsSync(aout) && fs.statSync(aout).size > 0 ? fs.readFileSync(aout).toString("base64") : null;
  const out = JSON.stringify({ codec: await codecOf(src), description: desc.toString("base64"), width: vs.width, height: vs.height, duration: +j.format?.duration || 0, samples, data: buf.toString("base64"), audio });
  fs.writeFileSync(cache, out); return out;
}

// ---------- 보드 데이터 ----------
export const idOf = (key) => "t" + sha(`${G.work}\n${key}`, 10);
const picksFile = () => path.join(STATE, "picks", sha(G.work, 12) + ".json");
const prettyModel = (s) => String(s || "").replace(/^dreamina-/, "").replace(/-\d{6}$/, "").replace(/^seedance-(\d)-(\d)/i, "Seedance $1.$2");
const IMG = /\.(png|jpe?g|webp)$/i;
const sceneOrder = (s) => (/^S\d{3}$/.test(s) ? `1${s}` : `0${s}`);   // 에셋 먼저, 씬은 번호 순
export async function data(work = G.work, opts = {}) {
  const m = await model(work); if (!m) return null;
  if (G.work !== work) return data(G.work, opts);   // 기다리는 사이 이 대화의 작업이 바뀌었으면 지금 작업으로(idOf · picks 가 G.work 를 본다)
  const picks = new Map((readJson(picksFile()).picks || []).map((p) => [p[0], p]));
  G.byId = new Map(); G.refs = new Map();
  const takes = m.takes.map((x) => {
    const id = idOf(x.key); G.byId.set(id, { ...x, sd: m.sd });
    const parts = x.label.split(" · ");
    const scene = x.scene || parts[0] || "기타", cut = x.cutNo || parts.slice(1).join(" ") || x.job || "—";
    const p = x.prompt && !x.prompt.why ? x.prompt : null;
    const refs = (p?.refs || []).filter((r) => IMG.test(r) && fs.existsSync(r)).slice(0, 6).map((r) => { const rid = sha(r, 16); G.refs.set(rid, r); return { name: path.basename(r), why: "", thumb: `rf/${rid}.jpg` }; });
    const t = { id, scene, cut, kind: x.video ? "video" : "image", take: x.take, brief: [x.label, x.job && x.job !== cut ? x.job : ""].filter(Boolean).join(" · "),
      file: x.file, path: x.abs, state: x.status === "OK" ? "ok" : x.status === "보류" ? "hold" : "new", saved: x.status === "OK" ? "ok" : x.status === "보류" ? "hold" : "new", memo: "", at: x.at || 0, isNew: x.isNew, remote: x.remote,
      ...(!x.remote && x.abs && isBroken(x.abs) ? { broken: true } : {}),
      thumb: `th/${id}.jpg`, ...(x.video ? { play: `vw/${id}.mp4` } : { large: `lg/${id}.jpg` }),
      spec: { model: prettyModel(p?.model || x.model), res: /^\d+$/.test(x.res) ? `${x.res}p` : x.res, ratio: p?.ratio || "", dur: p?.duration ? `${p.duration}초` : "", record: p?.file || "" },
      prompt: p?.text || (x.prompt?.why ? `(${x.prompt.why})` : ""), refs };
    const k = picks.get(id); if (k && ["new", "ok", "hold", "redo"].includes(k[1])) { t.state = k[1]; t.memo = k[2] || ""; }
    return t;
  }).sort((a, b) => sceneOrder(a.scene).localeCompare(sceneOrder(b.scene)) || String(a.cut).localeCompare(String(b.cut)) || String(a.take).localeCompare(String(b.take)));
  // 같은 '씬 컷 테이크' 이름이 여럿이면(예: 시드림 시트 A · GPT 시트 A) 모델 → 작업 이름 → 번호를 붙여 구별한다(12/2 — 이름이 겹쳐 반영이 안 되고 에이전트가 짐작함)
  const shortModel = (m) => /seedream/i.test(m) ? "Seedream" : /gpt/i.test(m) ? "GPT" : /gemini|nano|banana/i.test(m) ? "Nano Banana" : /seedance/i.test(m) ? "Seedance" : String(m || "").slice(0, 16);
  const keyOf = (t) => `${t.scene} ${t.cut} ${t.take}`;
  const extras = [(t) => shortModel(t.spec?.model), (t) => G.byId.get(t.id)?.job || "", (t, i) => `#${i + 1}`];
  for (const add of extras) {
    const groups = new Map(); for (const t of takes) { const k = keyOf(t); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
    let any = false;
    for (const g of groups.values()) if (g.length > 1) g.forEach((t, i) => { const x = add(t, i); if (x) { t.take = `${t.take} · ${x}`; any = true; } });
    if (!any) break;
  }
  G.allTakes = takes;   // 반영(parsePicks)은 전체에서 찾는다 — 채팅 위 옛 보드에서 보내도
  // 새 판: 반영(회차)이 한 번이라도 있으면 그 뒤에 새로 나온 테이크만(지난 회차에 본 것 — 고른 것 · 안 고른 것 모두 — 은 빼고). 처음 판은 전부.
  // 12/8 사용자 "셀렉한 게 보드에 나오는 건 진짜 심각 · 셀렉한 건 끝난 거고 새로 요청한 거에서 고르는 것" — 12/3 에 "반영하자마자 보드가 비었다"를 고치며
  // 지난 회차까지 다 보이게 바꿨던 것을 되돌림. 반영한 그 보드는 채팅 위에서 그 상태로 멈추고(board_data 회차 비교), 새 결과가 없으면 화면이 '새 결과를 기다리는 중'.
  // 지난 회차까지 보려면 all(사용자가 '전체 · 지난 것도'라고 할 때) · 테이크를 집어 보면(ids) 전부에서 찾는다. + 보내는 중인 작업('만드는 중' · '실패' 카드)
  const shown = [...(m.round > 1 && !opts.all ? takes.filter((t) => t.isNew) : takes), ...pendingTakes(m.takes)];
  const version = sha(shown.map((t) => `${t.id}:${t.state}`).join("|"), 12);
  const pend = shown.filter((t) => t.state === "running" || t.state === "failed").length;
  return { work: m.name, title: m.title, round: m.round, scenes: {}, takes: shown, seen: Math.max(0, takes.length - (shown.length - pend)), version };
}
// 화면 전용 짐(_meta — 모델에겐 안 감): 썸네일 전부 · 큰 그림(이미지, 40개) · 미리보기 영상(앞 6초 — Claude 처럼 영상 길이 막힌 곳에만, 볼 것 먼저 24개)
// ---------- 보내기 = 보드(12/3 사용자 "힉스필드처럼 — 만들면 보드가 무조건 뜨고, 대화 둘 · GPT/Claude 를 같이 써도 안 섞이게") ----------
// 보내기 스크립트(받은 판 scripts/send-to-*.mjs — 커넥터가 주는 것과 같은 파일)를 이 서버가 돌린다. freewill_send 결과에 보드 화면이 붙어 있어
// 보내는 순간 그 작업의 보드가 뜨고('만드는 중' 카드), 결과가 오면 채워진다. 에이전트가 보드를 따로 부르거나 작업 폴더를 챙길 일이 없다 —
// 작업 폴더 · 코드 · 씬/컷이 없으면 여기서 채운다(문서\프리윌 작업\날짜_주제). 보드 하나는 늘 자기가 보낸 작업에 묶인다(짐작 없음).
const SEND = { nanobanana: "scripts/send-to-nanobanana.mjs", seedance: "scripts/send-to-seedance.mjs" };
const SEND_DIR = (w) => path.join(w, "05_prompts", "review", "보내기");   // 보낸 기록(목록.json) · 진행(<id>.jsonl) · 스크립트 출력(<id>.log)
// 이만큼 지나도 끝 소식이 없으면 '실패(시간 초과)' — 스크립트가 죽은 뒤 그 PID 를 다른 프로그램이 다시 써도 영원히 '만드는 중'이 되지 않게(검토 12/3)
const MAXAGE = { nanobanana: 75 * 60e3, seedance: 6 * 3600e3 };
const localStamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-");
const writeAtomic = (f, s) => { const t = `${f}.${process.pid}.${crypto.randomBytes(3).toString("hex")}.tmp`; fs.writeFileSync(t, s); fs.renameSync(t, f); };   // 같이 읽는 쪽이 반쯤 쓴 파일을 보지 않게
// 공유 보드 서버는 여러 대화가 같이 쓴다 — 오래 걸리는 자식 프로세스를 기다리며 서버를 멈추지 않게 비동기로, 시간이 지나면 끈다
function runAsyncExe(exe, args, { cwd, env, timeout = 120000, maxBuffer = 64e6 } = {}) {
  return new Promise((res) => {
    let out = "", err = "", done = false, timedOut = false, p;
    const fin = (code, e) => { if (done) return; done = true; clearTimeout(to); res({ status: timedOut ? null : code, stdout: out, stderr: err, error: timedOut ? Object.assign(new Error("시간 초과"), { code: "ETIMEDOUT" }) : e }); };
    const kill = () => { try { p.kill(); } catch {} };
    const to = setTimeout(() => { timedOut = true; kill(); setTimeout(() => fin(null), 2000).unref?.(); }, timeout);   // 안 죽어도 2초 뒤엔 돌려준다
    try { p = spawn(exe, args, { cwd, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { return fin(-1, e); }
    p.stdout.setEncoding("utf8"); p.stderr.setEncoding("utf8");
    p.stdout.on("data", (d) => { out += d; if (out.length > maxBuffer) { err += "\n(출력이 너무 큼)"; kill(); } });
    p.stderr.on("data", (d) => { if (err.length < 1e6) err += d; });
    p.on("close", (c) => fin(c)); p.on("error", (e) => fin(-1, e));
  });
}
const runAsync = (args, o) => runAsyncExe(process.execPath, args, o);
// 문서 폴더(OneDrive 로 옮겨졌어도 — 한글 경로라 reg 출력(OEM 코드 페이지) 대신 PowerShell 을 UTF-8 로) — 없으면 사용자 폴더. 한 번 읽고 기억
let DOCS = "";
async function docsDir() {
  if (DOCS && fs.existsSync(DOCS)) return DOCS;
  if (process.platform === "win32") {
    const r = await new Promise((res) => {
      let o = ""; const p = spawn("powershell", ["-NoProfile", "-NonInteractive", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8; [Environment]::GetFolderPath('MyDocuments')"], { windowsHide: true });
      const to = setTimeout(() => { try { p.kill(); } catch {} }, 8000);
      p.stdout.on("data", (d) => { o += d; }); p.on("close", () => { clearTimeout(to); res(o.trim()); }); p.on("error", () => { clearTimeout(to); res(""); });
    });
    if (r && fs.existsSync(r)) return (DOCS = r);
  }
  const d = path.join(os.homedir(), "Documents"); return (DOCS = fs.existsSync(d) ? d : os.homedir());
}
const slug = (s) => String(s || "").replace(/[\\/:*?"<>|\x00-\x1f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40).replace(/[. ]+$/, "") || "작업";   // 윈도는 끝의 점 · 빈칸을 지운다
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
// 사용자 취향(12/6 — 매그니픽 account_defaults 처럼): 대화마다 다시 묻던 것만 저장한다 — 새 작업을 둘 자리 · 시댄스 2.5 출력 형식.
// 과금 · 탭은 저장하지 않는다(사람이 매번 고름 — 사내 규칙). 이 PC 사용자 설정이라 다음 대화에도 따른다
const PREF_KEYS = { workRoot: "새 작업 폴더를 만들 자리(절대 경로)", videoFormat: "시댄스 2.5 출력 형식 — mov(편집용) · mp4" };
const prefsFile = () => path.join(STATE, "prefs.json");
const readPrefs = () => Object.fromEntries(Object.entries(readJson(prefsFile()) || {}).filter(([k, v]) => k in PREF_KEYS && v !== "" && v != null));
const workRootOf = (docs) => { const r = readPrefs().workRoot; return r && path.isAbsolute(String(r)) ? String(r) : path.join(docs, "프리윌 작업"); };
function autoWork(title, docs) {   // 이 대화에서 이미 만든 기본 작업 폴더면 이어서, 아니면 새로(같은 이름이 있으면 -2, -3 — 다른 대화와 안 섞이게)
  if (G.autoWork && isWork(G.autoWork)) return G.autoWork;
  const base = path.join(workRootOf(docs), `${today()}_${slug(title)}`);   // 둘 자리 = 저장된 취향, 없으면 문서\프리윌 작업
  let w = base; for (let i = 2; fs.existsSync(w); i++) w = `${base}-${i}`;
  fs.mkdirSync(path.join(w, "05_prompts", "review"), { recursive: true });
  G.autoWork = w; return w;
}
const tsvRows = (w) => { for (const f of [path.join(w, "05_prompts", "review", "목록.tsv"), path.join(w, "_검수", "목록.tsv")]) { try { const [h, ...rows] = fs.readFileSync(f, "utf8").replace(/\r/g, "").split("\n").filter(Boolean); const k = h.split("\t"); return rows.map((r) => Object.fromEntries(r.split("\t").map((v, i) => [k[i], v]))); } catch {} } return []; };
// jobs.json 내용을 받아 빈 칸을 채운다: 작업 폴더 · 코드 · 이름 · 씬/컷(에셋이 아닌데 둘 다 없으면 S010 의 다음 컷부터 10 단위). 동기(await 없음) —
// 부르는 쪽이 기다릴 것(문서 폴더 · 값표)을 먼저 끝내고 부르므로, 같이 들어온 다른 보내기와 컷 · 목록이 섞이지 않는다.
function prepJobs(app, jobs, title, docs) {
  if (!SEND[app]) return { error: "app 은 \"nanobanana\"(이미지) 또는 \"seedance\"(영상)" };
  if (!fs.existsSync(F(SEND[app]))) return { error: "이 보드 판에 보내기 스크립트가 없음(받는 중이었거나 옛 판) — 아무것도 안 보냄. 사용자에게 새 채팅에서 같은 요청을 다시 해 달라고(새 채팅이면 보드가 새 판을 받음). 보드 없이 명령으로 보내지 않는다" };
  if (!jobs || typeof jobs !== "object" || !Array.isArray(jobs.jobs) || !jobs.jobs.length) return { error: "jobs 는 jobs.json 내용 그대로 — { \"defaults\": {…}, \"jobs\": [ { \"name\", \"prompt\", … } ] }, 작업 하나 이상" };
  const j = JSON.parse(JSON.stringify(jobs)), filled = [];
  let work = "";
  if (j.work) {
    if (!path.isAbsolute(String(j.work))) return { error: `work 는 절대 경로로: ${j.work}` };
    work = findWork(j.work) || path.resolve(String(j.work));
    // 없는 절대 경로면 만든다(12/6 GPT 실사용 — "작업 폴더가 없음"에 막혀 셸로 폴더를 만들다 또 오류). 못 만들면 그때 오류
    if (!fs.existsSync(work)) { try { fs.mkdirSync(work, { recursive: true }); filled.push(`작업 폴더를 새로 만듦 ${work}`); } catch (e) { return { error: `작업 폴더를 못 만듦: ${j.work} (${e.code || e.message}) — 비우면 이 도구가 기본 자리에 만든다` }; } }
    fs.mkdirSync(path.join(work, "05_prompts", "review"), { recursive: true });
  } else { work = autoWork(title || j.title || j.jobs[0]?.name, docs); filled.push(`작업 폴더 ${work}`); }
  j.work = work;
  if (!j.code) { const c = readJson(path.join(work, "05_prompts", "review", "settings.json")).code; j.code = c || "FW"; if (!c) filled.push(`코드 ${j.code}`); }
  const names = new Set();   // 이름이 없거나 겹치면 붙인다(진행 기록 · 카드가 이름으로 맞춰진다)
  j.jobs.forEach((x, i) => { let n = String(x.name || "").trim() || `${app}_${i + 1}`; while (names.has(n)) n = `${n}_${i + 1}`; if (n !== x.name) filled.push(`이름 ${n}`); x.name = n; names.add(n); });
  const used = new Set(tsvRows(work).filter((r) => (r["씬"] || "S010") === "S010").map((r) => r["컷"]));
  for (const x of j.jobs) if (x.scene || x.cut) used.add(x.cut);
  // 최근 보낸 것(12시간)이 잡아 둔 컷은 비워 두고, 같은 이름 작업을 다시 보내면(멈춘 뒤 다시 · 다시 만들기) 그 컷을 그대로 쓴다
  const prev = new Map();
  for (const s of sendsOf(work)) if (Date.now() - s.at < 12 * 3600e3) for (const x of s.jobs || []) if (x.scene === "S010" && x.cut) { used.add(x.cut); if (x.name) prev.set(x.name, x.cut); }
  for (const x of j.jobs) if (!x.scene && !x.cut && !x.asset && prev.has(x.name)) { x.scene = "S010"; x.cut = prev.get(x.name); }
  let n = 0; const next = () => { do { n += 10; } while (used.has(`C${String(n).padStart(4, "0")}`)); const c = `C${String(n).padStart(4, "0")}`; used.add(c); return c; };
  const auto = [];
  for (const x of j.jobs) if (!x.scene && !x.cut && !x.asset) { x.scene = "S010"; x.cut = next(); auto.push(`${x.name}→S010 ${x.cut}`); }
  if (auto.length) filled.push(`씬/컷 ${auto.join(", ")}`);
  // 05_prompts 바로 아래의 .json 은 '보낸 프롬프트'로 읽혀 작업 페이지 · 북에 섞인다(보내기 스크립트 경고) — 보낸 기록 폴더에 둔다
  fs.mkdirSync(SEND_DIR(work), { recursive: true });
  const file = path.join(SEND_DIR(work), `jobs_${String(j.code).toLowerCase()}_${localStamp()}-${crypto.randomBytes(2).toString("hex")}.json`);
  fs.writeFileSync(file, JSON.stringify(j, null, 2));
  return { work, file, jobs: j, filled };
}
// 공식 값 · 추천표(커넥터가 스크립트에 넣는 FREEWILL_CATALOG 와 같은 모양 — sync/catalog-schema.md) — 보드가 돌릴 땐 파일로 넘긴다(한 시간 기억)
const RAW_BASE = "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/plugins/freewill-studio/skills/freewill-generate/";
async function catalogFile() {
  const f = path.join(STATE, "catalog.json");
  try { if (Date.now() - fs.statSync(f).mtimeMs < 3600e3) return f; } catch {}
  try {
    const get = async (p) => { const r = await fetch(`${RAW_BASE}${p}?v=${Math.floor(Date.now() / 300e3)}`, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };   // 5분 꼬리표 — 위 pullUi 와 같은 까닭
    const [rec, pr] = await Promise.all([get("models.json"), get("official/pricing.json")]);
    const c = { at: new Date().toISOString(), rules: rec.rules || [], recommend: rec.models || {}, pricing: pr.models || {}, pricingUpdated: pr.updated || "", pricingSources: pr.sources || {}, missing: pr.missing || [] };
    fs.mkdirSync(STATE, { recursive: true }); writeAtomic(f, JSON.stringify(c)); return f;
  } catch { return fs.existsSync(f) ? f : ""; }
}
const envWith = (cat, extra = {}) => ({ ...process.env, FREEWILL_FROM_BOARD: "1", ...(cat ? { FREEWILL_CATALOG_FILE: cat } : {}), ...extra });
const tail = (s, n = 3500) => (s.length > n ? "…" + s.slice(-n) : s);
// 확인(돈 안 듦): 스크립트 --dry-run 을 그대로 돌려 출력을 준다
// 추천 1순위(12/6 — 매그니픽 '모델 자동' 처럼): 그 앱 · 종류에서 등급 sota → 낮은 rank. freewill_models 와 같은 순서
const tierOrder = (t) => ({ sota: 0, recommended: 1, other: 2 })[t] ?? 3;
function topModel(a, app) {
  const kind = app === "seedance" ? "video" : "image";
  const ms = (a?.models || []).filter((m) => m.app === app && m.kind === kind && m.tier && m.id);
  ms.sort((x, y) => tierOrder(x.tier) - tierOrder(y.tier) || (x.rank ?? 99) - (y.rank ?? 99));
  return ms[0] || null;
}
async function estimate(app, jobs, title) {
  const docs = await docsDir(), cat = await catalogFile();
  // 모델을 안 말했으면 추천 1순위로 · 시댄스 2.5 출력 형식이 비면 저장된 취향으로 — 채운 것은 filled 에 적어 카드에 보이게(말한 값은 절대 안 바꿈)
  const pre = [];
  let jj = jobs;
  if (jobs && typeof jobs === "object" && Array.isArray(jobs.jobs)) {
    jj = JSON.parse(JSON.stringify(jobs));
    if (!jj.defaults?.model && !jj.jobs.some((x) => x?.model)) {
      const top = topModel(await readApps().catch(() => null), app);
      if (top) { (jj.defaults ||= {}).model = top.id; pre.push(`모델 ${top.name || top.id}(추천 1순위 — 모델을 말하지 않아서, 바꾸려면 jobs 의 model 로 다시)`); }
    }
    const fmt = readPrefs().videoFormat;
    if (app === "seedance" && fmt && !jj.defaults?.output_format && /2[-.]5/.test(String(jj.defaults?.model || ""))) { (jj.defaults ||= {}).output_format = fmt; pre.push(`출력 형식 ${fmt}(저장된 취향)`); }
  }
  const p = prepJobs(app, jj, title, docs); if (p.error) return p;
  p.filled = [...pre, ...p.filled];
  const r = await runAsync([F(SEND[app]), p.file, "--dry-run"], { cwd: p.work, env: envWith(cat), timeout: 120000 });
  // 견적 번호(12/6 — 힉스필드 quote_ref): 보낼 땐 이 번호만 — 모델이 jobs(프롬프트 전부)를 다시 적지 않고, 확인 카드와 다른 값이 나가지 않는다. 이 대화에만 · 6시간
  const quote = `q${Date.now().toString(36)}${crypto.randomBytes(4).toString("hex")}`;
  (G.quotes ||= new Map()).set(quote, { app, jobs: p.jobs, at: Date.now() });
  for (const [k, v] of G.quotes) if (Date.now() - v.at > QUOTE_AGE) G.quotes.delete(k);
  keepQuote(quote, { app, jobs: p.jobs, at: Date.now() });
  return { ...p, quote, ok: r.status === 0, out: tail(`${r.stdout || ""}${r.stderr ? `\n${r.stderr}` : ""}${r.error ? `\n${r.error.message}` : ""}`.trim()) };
}
const QUOTE_AGE = 6 * 3600e3;
// 스크립트 말(명령줄 --again=이름)을 보드 도구 말로(12/6 시나리오 QA — 보드에선 freewill_send 의 again 인자)
const boardTalk = (s) => String(s ?? "").replace(/--again=작업 이름/g, 'freewill_send 의 again="작업 이름"').replace(/--again=([^\s)"']*[^\s)"'.,])/g, 'freewill_send 의 again="$1"').replace(/--again\b/g, "freewill_send 의 again");
// 견적은 파일에도(12/6 시나리오 QA) — 대화 연결이 새로 붙으면(GPT 대화 이어 하기 · 앱 다시 켜기 · 보드 서버 다시 켜짐) 세션 상태가 비어
// '견적 번호를 모름'으로 멈췄다. 번호는 그 대화만 아는 무작위 값이라 다른 대화가 못 쓴다. 6시간 · 최근 200개만.
const QUOTES_FILE = () => path.join(STATE, "quotes.json");
function keepQuote(id, q) {
  try {
    const all = Object.entries(readJson(QUOTES_FILE())).filter(([, v]) => Date.now() - (v?.at || 0) < QUOTE_AGE);
    all.push([id, q]);
    fs.mkdirSync(STATE, { recursive: true }); writeAtomic(QUOTES_FILE(), JSON.stringify(Object.fromEntries(all.slice(-200))));
  } catch {}
}
const savedQuote = (id) => { const q = readJson(QUOTES_FILE())[id]; return q && q.app && q.jobs ? q : null; };
// 보낼 jobs — 견적 번호면 그 견적의 jobs 그대로 + 확인 카드 값(set: billing · tab · project · manual 만), 아니면 받은 jobs(예전 방식)
function quotedJobs(app, jobs, quote, set) {
  if (!quote) return { jobs };
  const q = G.quotes?.get(String(quote)) || savedQuote(String(quote));
  if (!q || Date.now() - q.at > QUOTE_AGE) return { error: `견적 번호를 모름: ${quote} — 6시간 안에 낸 견적만 된다. freewill_estimate 를 다시 부르고(돈 안 듦) 새 번호로 보낸다` };
  if (q.app !== app) return { error: `견적 번호 ${quote} 는 ${q.app} 견적이다 — app 을 맞춘다` };
  const j = JSON.parse(JSON.stringify(q.jobs));
  for (const k of ["billing", "tab", "project", "projectId", "manual"]) if (set && set[k] !== undefined && set[k] !== "") j[k] = set[k];
  return { jobs: j };
}
const listFile = (w) => path.join(SEND_DIR(w), "목록.json");
const sendsOf = (w) => { try { const a = JSON.parse(fs.readFileSync(listFile(w), "utf8")); return Array.isArray(a) ? a : []; } catch { return []; } };
const statusOf = (w, id) => { try { return fs.readFileSync(path.join(SEND_DIR(w), `${id}.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
const alive = (pid) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const sendEnded = (s, st) => st.some((x) => x.t === "end" || x.t === "stop") || !alive(s.pid) || Date.now() - s.at > (MAXAGE[s.app] || 6 * 3600e3);
// 보내기(돈 듦 — 확인 카드 뒤): 스크립트를 뒤에서 돌리고(대화가 닫혀도 끝까지), 첫 소식(들어감 · 기다림 · 멈춤)이나 25초까지 기다렸다 돌아온다
async function send(app, jobs, title, again) {
  const docs = await docsDir(), cat = await catalogFile();   // 기다릴 것은 먼저 — 아래는 await 없이 목록에 적고 띄운다(같이 들어온 보내기와 컷이 안 겹치게)
  const p = prepJobs(app, jobs, title, docs); if (p.error) return p;
  const dir = SEND_DIR(p.work);
  const id = `${localStamp()}-${crypto.randomBytes(3).toString("hex")}`;
  const stat = path.join(dir, `${id}.jsonl`), log = path.join(dir, `${id}.log`);
  const d0 = p.jobs.defaults || {};
  const entry = { id, app, at: Date.now(), pid: 0, file: p.file, jobs: p.jobs.jobs.map((x) => ({ name: x.name || "", scene: x.scene || "", cut: x.cut || "", asset: x.asset || "", prompt: String(x.prompt || "").slice(0, 2000),
    model: x.model || d0.model || "", res: x.resolution || d0.resolution || "", ratio: x.aspect || x.ratio || d0.aspect || d0.ratio || "", dur: x.duration || d0.duration || "", count: +(x.count || d0.count || 1) || 1 })) };
  const fd = fs.openSync(log, "a");
  let child;
  try { child = spawn(process.execPath, [F(SEND[app]), p.file, ...(again ? [`--again=${again}`] : [])], { cwd: p.work, env: envWith(cat, { FREEWILL_STATUS_FILE: stat }), detached: true, stdio: ["ignore", fd, fd], windowsHide: true }); }
  finally { fs.closeSync(fd); }
  entry.pid = child.pid || 0;
  writeAtomic(listFile(p.work), JSON.stringify([...sendsOf(p.work), entry].slice(-30), null, 1));
  let exit = null; child.on("exit", (c) => { exit = c ?? -1; }); child.on("error", (e) => { exit = -1; try { fs.appendFileSync(log, `\n${e.message}\n`); } catch {} }); child.unref();
  const t0 = Date.now(); let st = [];
  while (Date.now() - t0 < 25000) {
    await new Promise((r) => setTimeout(r, 400));
    st = statusOf(p.work, id);
    if (exit !== null || st.some((x) => x.t === "stop" || x.t === "end" || (x.t === "job" && x.state !== "waiting"))) break;
  }
  // 이미지는 결과까지 기다렸다 보드를 띄운다(12/3 사용자 "만드는 중은 없어도 돼 — 저럴 거면") — 그 안에 다 끝나면 '만드는 중' 카드 없이 결과 보드.
  // 단 38초까지(보내고부터) — Claude 는 도구 한 번에 60초가 넘으면 끊어 보드 대신 '실패' 줄이 됐다(12/5 사용자 "한 채팅에 모드가 2개노" — 2분 기다리던 보내기 셋이 다 끊김).
  // 안 끝났으면 '만드는 중' 보드로 돌아가고 에이전트가 freewill_wait → freewill_board 로 결과 보드를 한 번 더(영상은 처음부터 그렇게)
  const names = p.jobs.jobs.map((j) => j.name);
  const allDone = (s) => { const last = new Map(); for (const x of s) if (x.t === "job") last.set(x.name, x.state); return s.some((x) => x.t === "end" || x.t === "stop") || names.every((n) => ["done", "failed", "skipped"].includes(last.get(n))); };
  const budget = app === "nanobanana" ? 38000 : 0;
  while (Date.now() - t0 < budget && exit === null && !allDone(st)) { await new Promise((r) => setTimeout(r, 1500)); st = statusOf(p.work, id); }
  const stop = st.find((x) => x.t === "stop");
  let out = ""; try { out = fs.readFileSync(log, "utf8"); } catch {}
  const failed = !!stop || (exit !== null && exit !== 0 && !st.some((x) => x.t === "job" && (x.state === "sent" || x.state === "done")));
  return { ...p, id, failed, finished: allDone(st), stop: stop?.reason || (failed ? tail(out, 1500) : ""), out: tail(out), status: st };
}
// ---------- 앱 기능 명령 · 본편 · 과금(12/3 사용자 "본편 · 재생성 · 과금 고르기도 도구로") ----------
// 명령줄 큰따옴표가 PowerShell 에서 깨지므로 인자는 늘 임시 파일(@경로)로
function argsFile(o) { const d = path.join(os.tmpdir(), "freewill-board", "args"); fs.mkdirSync(d, { recursive: true }); const f = path.join(d, `${localStamp()}-${crypto.randomBytes(3).toString("hex")}.json`); fs.writeFileSync(f, JSON.stringify(o || {})); return f; }
async function scriptRun(app, argv, timeout = 180000) {
  if (!fs.existsSync(F(SEND[app]))) return { status: -1, out: "이 보드 판에 보내기 스크립트가 없음 — 새 대화에서 다시" };
  const r = await runAsync([F(SEND[app]), ...argv], { env: envWith(await catalogFile()), timeout });
  return { status: r.status, stdout: r.stdout || "", out: `${r.stdout || ""}${r.stderr ? `\n${r.stderr}` : ""}${r.error ? `\n${r.error.message}` : ""}`.trim() };
}
// 출력 끝의 JSON(스크립트가 마지막에 찍는 결과) — 줄 머리의 '{' 부터 끝까지를 뒤에서부터 시험
const lastJson = (out) => { let i = out.length; while ((i = out.lastIndexOf("{", i - 1)) >= 0) { if (i === 0 || out[i - 1] === "\n") { try { return JSON.parse(out.slice(i)); } catch {} } if (i === 0) break; } return null; };
// 뒤에서 오래 도는 일(본편 기다렸다 받기)을 보내기와 같은 목록 · 진행 줄로 — 보드 카드 · freewill_wait 가 그대로 추적
function track(work, app, argv, jobs, cat) {
  const dir = SEND_DIR(work); fs.mkdirSync(dir, { recursive: true });
  const id = `${localStamp()}-${crypto.randomBytes(3).toString("hex")}`, stat = path.join(dir, `${id}.jsonl`), log = path.join(dir, `${id}.log`);
  const fd = fs.openSync(log, "a"); let child;
  try { child = spawn(process.execPath, [F(SEND[app]), ...argv], { cwd: work, env: envWith(cat, { FREEWILL_STATUS_FILE: stat }), detached: true, stdio: ["ignore", fd, fd], windowsHide: true }); }
  finally { fs.closeSync(fd); }
  child.on("error", (e) => { try { fs.appendFileSync(log, `\n${e.message}\n`); } catch {} }); child.unref();
  writeAtomic(listFile(work), JSON.stringify([...sendsOf(work), { id, app, at: Date.now(), pid: child.pid || 0, file: "", jobs }].slice(-30), null, 1));
  return id;
}
// 보내는 중인 작업 → 카드: 결과가 아직 안 들어온 작업은 '만드는 중', 앱이 실패했거나 스크립트가 결과 없이 끝났으면 '실패'
function pendingTakes(takes) {
  if (!G.work) return [];
  const out = [], now = Date.now(), seenJob = new Set();   // 같은 이름 작업은 가장 최근 보낸 것만(멈춘 뒤 다시 보내면 옛 '실패' 카드는 빠진다)
  for (const s of sendsOf(G.work).slice().reverse()) {
    if (now - s.at > 12 * 3600e3) continue;
    const newer = new Set(seenJob); for (const j of s.jobs) if (j.name) seenJob.add(j.name);
    const st = statusOf(G.work, s.id), last = new Map();
    for (const x of st) if (x.t === "job" && x.name) last.set(x.name, x);
    const ended = sendEnded(s, st);
    const stop = st.find((x) => x.t === "stop");
    // 표 승인으로 멈춤 = 에이전트가 바로 승인받고 같은 것을 다시 보낸다(사용자에게 안 묻는 단계) — '실패'가 아니라 '승인 받는 중'.
    // 12/5 Claude 에선 보드가 그 순간 모습으로 굳어 빨간 '실패 21'이 남았다. 10분 넘게 다시 안 보내면 그때 실패로
    const approval = !!stop && !!ticketRecovery(stop.reason) && now - s.at < 10 * 60e3;   // 에이전트가 바로 승인받을 수 있을 때만(이 PC 가 낸 번호)
    s.jobs.forEach((j, i) => {
      if (j.name && newer.has(j.name)) return;
      // 이 보낸 것 뒤에 받은 것만(make-review 는 받은 시각을 ms 로 준다) · 본편처럼 놓일 자리가 정해진 일은 그 폴더만 — 같은 작업 이름의 초안 · 앞 본편을 세지 않게
      const got = takes.filter((x) => x.job === j.name && (typeof x.at === "number" ? x.at : Date.parse(x.at) || 0) >= s.at && (!j.folder || String(x.folder || "").startsWith(j.folder))).length;
      const js = last.get(j.name);
      if (got >= (j.count || 1) || js?.state === "skipped") return;
      if (js?.state === "done" && (got || now - Date.parse(js.at) > 120000)) return;   // 놓았는데 목록에 늦게 잡히는 동안만 '받는 중'
      if (approval && js?.state !== "done" && js?.state !== "failed") {
        out.push({ id: `run-${s.id}-${i}`, scene: j.asset ? "에셋" : j.scene || "S010", cut: j.asset ? j.name : j.cut || "—", kind: s.app === "seedance" ? "video" : "image",
          take: "승인 받는 중", brief: j.name, file: "", path: "", state: "running", saved: "new", memo: "", at: new Date(s.at).toISOString(), isNew: true,
          thumb: "", spec: { model: prettyModel(j.model), res: j.res || "", ratio: j.ratio || "", dur: j.dur ? `${j.dur}초` : "", record: "" }, prompt: j.prompt || "", refs: [],
          wait: "사용 승인 받는 중 — 곧 다시 보내요", hint: "" });
        return;
      }
      const failed = js?.state === "failed" || (ended && js?.state !== "done");
      const why = js?.state === "failed" ? js.reason || "앱이 실패로 알림" : stop ? String(stop.reason).split("\n")[0].slice(0, 200) : "결과 없이 끝남";
      const mins = Math.max(0, Math.round((now - s.at) / 60000));
      out.push({ id: `run-${s.id}-${i}`, scene: j.asset ? "에셋" : j.scene || "S010", cut: j.asset ? j.name : j.cut || "—", kind: s.app === "seedance" ? "video" : "image",
        take: failed ? "실패" : "만드는 중", brief: j.name, file: "", path: "", state: failed ? "failed" : "running", saved: "new", memo: "", at: new Date(s.at).toISOString(), isNew: true,
        thumb: "", spec: { model: prettyModel(j.model), res: j.res || "", ratio: j.ratio || "", dur: j.dur ? `${j.dur}초` : "", record: "" }, prompt: j.prompt || "", refs: [],
        wait: failed ? "" : js?.state === "done" ? "받는 중" : js?.state === "waiting" ? `차례 기다리는 중 · ${mins}분째` : `${s.app === "seedance" ? "시댄스" : "나노바나나"}에서 만드는 중 · ${mins}분째`,
        hint: failed ? `${why} — 기록: 05_prompts\\review\\보내기\\${s.id}.log` : "" });
    });
  }
  return out;
}

// ---------- 단계 도구(12/3 — 힉스필드 · 매그니픽처럼 단계마다 도구 하나, 결과에 '다음 도구' · '막히면 바로 부를 도구') ----------
// 표 승인이 필요하면 스크립트가 요청 번호를 낸다 → 커넥터 freewill_ticket(request) 을 바로 부르고 같은 도구를 다시(사용자에게 묻지 않음)
const ticketRecovery = (text) => {   // 스크립트가 낸 '표 승인 필요' 줄이고, 그 번호가 이 PC 의 ticket-ask.json 것일 때만(출력에 섞인 남의 번호를 승인하지 않게 — 검토 12/3)
  const m = String(text || "").match(/^\s*표 승인 필요 — freewill_ticket 도구를 request "([0-9a-f]{4}(?:-[0-9a-f]{4})+)"/im); if (!m) return null;
  const ask = readJson(path.join(os.homedir(), ".freewill-studio", "ticket-ask.json"));
  if (!ask?.code || String(ask.code).toLowerCase() !== m[1].replace(/-/g, "").toLowerCase()) return null;
  return { tool: "freewill_ticket", args: { request: m[1] }, then: "같은 도구를 같은 인자로 다시", note: "묻지 말고 바로 — 표는 스크립트가 이 PC 에 받아 둔다" };
};
// 보낸 것 하나의 작업별 상태(보내기 스크립트의 진행 기록 + 프로세스가 살아 있는지)
function sendStates(work, s, rows = tsvRows(work)) {
  const st = statusOf(work, s.id), last = new Map();
  for (const x of st) if (x.t === "job" && x.name) last.set(x.name, x);
  const stop = st.find((x) => x.t === "stop"), ended = sendEnded(s, st), timedOut = !st.some((x) => x.t === "end" || x.t === "stop") && Date.now() - s.at > (MAXAGE[s.app] || 6 * 3600e3);
  const jobs = s.jobs.map((j) => {
    const js = last.get(j.name);
    const got = rows.filter((r) => r["작업"] === j.name && (Date.parse(r["받은 시각"]) || 0) >= s.at && (!j.folder || String(r["폴더"] || "").startsWith(j.folder)));
    let state = js?.state || (ended ? "failed" : "sending");
    if (got.length >= (j.count || 1)) state = "done";   // 결과가 받기 목록에 들어왔으면 끝(진행 기록에 done 이 없어도 — 다시 보내 돈을 또 쓰지 않게)
    if ((state === "sent" || state === "waiting" || state === "sending") && ended) state = "failed";
    const reason = state === "failed" ? js?.reason || (timedOut ? "시간 초과 — 끝 소식이 없음(앱 화면에서 확인)" : stop ? String(stop.reason || "").split("\n")[0].slice(0, 240) : "결과 없이 끝남") : undefined;
    const files = js?.files?.length ? js.files : got.map((r) => path.join(work, ...String(r["폴더"] || "").split("/"), r["파일"] || ""));
    return { name: j.name, scene: j.scene || undefined, cut: j.cut || undefined, asset: j.asset || undefined, state, ...(files.length ? { files } : {}), ...(reason ? { reason } : {}) };
  });
  return { id: s.id, app: s.app, at: new Date(s.at).toISOString(), ended, stop: stop ? String(stop.reason || "").slice(0, 600) : undefined, jobs };
}
const TERMINAL = new Set(["done", "failed", "skipped"]);
// 기다리기(jobs_wait · creations_wait 처럼): 보낸 것이 다 끝나거나 시간이 될 때까지(최대 45초 — Claude 는 도구 한 번에 60초가 넘으면 끊는다, 12/5) — 끝나지 않았으면 poll_after_seconds 뒤 다시
async function waitSends(work, id, timeoutSec) {
  const t0 = Date.now(), until = t0 + Math.min(45, Math.max(0, Number.isFinite(+timeoutSec) ? +timeoutSec : 40)) * 1000;
  const pick = () => sendsOf(work).filter((s) => (id ? s.id === id : Date.now() - s.at < 12 * 3600e3));
  if (id && !pick().length) return { error: `이 작업에 그 보낸 것(send ${id})이 없음 — freewill_send 결과의 work · send.id 그대로` };
  let out;
  for (;;) {
    const rows = tsvRows(work);
    out = pick().map((s) => sendStates(work, s, rows));
    if (!id) {   // 같은 이름 작업을 다시 보냈으면 옛 것은 빼고(보드 카드와 같게)
      const seen = new Set();
      for (const s of [...out].reverse()) { s.jobs = s.jobs.filter((j) => !(j.name && seen.has(j.name))); for (const j of s.jobs) if (j.name) seen.add(j.name); }
      out = out.filter((s) => s.jobs.length);
    }
    const all = out.every((s) => s.jobs.every((j) => TERMINAL.has(j.state)));
    if (all || Date.now() >= until) return { sends: out, all_terminal: all };
    await new Promise((r) => setTimeout(r, 1500));
  }
}
// 모델 → 읽을 프롬프트 지침(topic): 사내 형식(이미지 image-prompting · 영상 seedance-prompting) + 공식 가이드 표(official/VERSIONS.md — 매일 동기화)의 맞는 줄
async function guideTopicsFor(id, kind) {
  const f = path.join(STATE, "versions.md");
  let md = "";
  try { if (Date.now() - fs.statSync(f).mtimeMs < 3600e3) md = fs.readFileSync(f, "utf8"); } catch {}
  if (!md) try { const r = await fetch(`${RAW_BASE}official/VERSIONS.md?v=${Math.floor(Date.now() / 300e3)}`, { signal: AbortSignal.timeout(5000) }); if (r.ok) { md = await r.text(); fs.mkdirSync(STATE, { recursive: true }); writeAtomic(f, md); } } catch { try { md = fs.readFileSync(f, "utf8"); } catch {} }
  const out = [{ topic: kind === "video" ? "seedance-prompting" : "image-prompting", why: "사내 형식(먼저 — 사용자가 다른 형식을 말하면 그쪽)" }];
  const rows = md.split("\n"); const start = rows.findIndex((l) => /^\| 앱 모델 ID/.test(l));
  for (const l of start < 0 ? [] : rows.slice(start + 2)) {
    if (!l.startsWith("|")) break;
    const [pat, top] = l.split("|").slice(1, 3).map((c) => [...c.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
    if ((pat || []).some((p) => /^[\w.*-]{1,60}$/.test(p) && (() => { try { return new RegExp(p, "i").test(id); } catch { return id.includes(p); } })()))
      for (const t of top || []) if (/^official:/.test(t)) out.push({ topic: t, why: /<앱 mode>/.test(t) ? "<앱 mode> 를 고른 모드 id 로(그 모드 절만)" : "공식 가이드" });
  }
  return out;
}
// 앱 상태 · 모델 — read-local-apps --json(커넥터가 주는 것과 같은 스크립트의 사본) 을 돌린다
async function readApps(extra = []) {
  const f = F("scripts/read-local-apps.mjs");
  if (!fs.existsSync(f)) return { error: "이 보드 판에 앱 읽기 스크립트가 없음 — 새 대화에서 다시(급하면 freewill_script(\"read-local-apps\") 를 명령으로)" };
  const r = await runAsync([f, "--json", ...extra], { env: envWith(await catalogFile()), timeout: 90000 });
  try { return JSON.parse(String(r.stdout || "").trim()); } catch { return { error: `앱 읽기 실패: ${String(r.stderr || r.stdout || r.error?.message || "").slice(0, 400)}` }; }
}

async function boardMedia(d, heavy = true, { single = false } = {}) {   // heavy=false: 썸네일만(미리보기 · 큰 그림은 화면이 board_heavy 로)
  // 응답 하나에 싣는 그림 · 영상은 합쳐 CAP 까지 — 12/8 실측: Claude 는 16MB 가 넘는 도구 응답을 아예 못 읽는다(보드 자체가 안 뜸).
  // 화면 코드 · 보드 데이터 몫을 남기고 11MB(데이터 주소 글자 수 기준).
  // 테이크 하나('원본으로 보기')는 화면 코드 · 데이터가 작아 13.5MB 까지(16MB 한도에 여유 2MB 넘게 — 12/8 실제 Claude 로 확인)
  const CAP = (single ? 13.5 : 11) * 1024 * 1024; let used = 0;
  const thumbs = {}, previews = {}, originals = [];
  const put = (map, k, u) => { if (!u) return false; const old = map[k]?.length || 0; if (used - old + u.length > CAP) return false; map[k] = u; used += u.length - old; return true; };
  const tm = await withDeadline(d.takes.filter((t) => t.thumb), (t) => safeMedia(t.thumb), 60000);
  for (const [t, p] of tm) put(thumbs, t.thumb, dataUrl(p, "image/jpeg"));
  for (const t of d.takes) for (const r of t.refs || []) if (!thumbs[r.thumb]) { const p = await safeMedia(r.thumb).catch(() => null); put(thumbs, r.thumb, dataUrl(p, "image/jpeg")); }
  if (heavy && !isCodex()) {
    const order = (a, b) => (a.state === "ok") - (b.state === "ok") || (b.at || 0) - (a.at || 0);   // 볼 것 · 새것 먼저
    const usable = d.takes.filter((x) => !x.broken && x.state !== "running" && x.state !== "failed").sort(order);
    const vids = usable.filter((t) => t.kind === "video" && t.play), imgs = usable.filter((t) => t.kind === "image" && t.large);
    // 1) 원본(12/8 사용자 "1080p 면 그거 원본으로 보드에서 봐야지") — Claude 화면은 서버에서 더 받을 길이 없어(화면 → 서버 도구가 안 옴 · 이 PC 주소 막힘)
    //    첫 결과에 싣는다: 크게 보기 자리(큰 그림 · 영상 칸)를 원본으로. 결과가 몇 개뿐인 보드(6개 이하)거나 테이크 하나(single — '원본으로 보기')일 때.
    //    그대로 안 들어가면 원본 해상도 그대로 용량만 맞춰 다시 압축(영상 1080p 는 1080p 로 · 그림은 고화질 JPEG) — 'ORIG'(원본) · 'RES'(원본 해상도)
    const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".mp4": "video/mp4", ".mov": "video/mp4", ".m4v": "video/mp4", ".webm": "video/webm" };
    if (single || usable.length <= 6) {
      const cand = usable.slice(0, 6).map((t) => ({ t, m: G.byId.get(t.id) })).filter((x) => x.m && !x.m.remote && x.m.abs);
      // 한 테이크 몫 — 그림은 4MB 까지만(고화질 JPEG 면 충분), 남는 것은 영상끼리 나눠 가짐(1080p 영상이 덜 깎이게)
      const room = CAP - used, IMG_MAX = 4 * 1024 * 1024 * 1.34;
      const sizeOf = (x) => { try { return fs.statSync(x.m.abs).size; } catch { return 0; } };
      const imgNeed = cand.filter((x) => x.t.kind === "image").reduce((a, x) => a + Math.min(IMG_MAX, sizeOf(x) * 1.34 || IMG_MAX), 0);   // 그림이 실제로 쓸 만큼만
      const nVid = cand.filter((x) => x.t.kind === "video").length;
      const vidShare = Math.floor(Math.max(0, room - imgNeed) / Math.max(1, nVid));
      const shareOf = (t) => (t.kind === "image" ? IMG_MAX : vidShare);
      // 다시 압축은 시간이 걸린다 — Claude 는 한 번 부름에 60초에서 끊으니 25초 안에 된 것만(나머지는 뒤에서 계속 만들어 다음 번엔 바로)
      const made = await withDeadline(cand, async ({ t, m }) => {
        const mime = MIME[path.extname(m.abs).toLowerCase()]; let size = 0; try { size = fs.statSync(m.abs).size; } catch { return null; }
        const share = shareOf(t); if (mime && size && size * 1.34 <= share) return { p: m.abs, mime, how: "원본" };
        const p = await fitOf(m, t.kind, Math.floor(share / 1.37)); return p ? { p, mime: t.kind === "video" ? "video/mp4" : "image/jpeg", how: "원본 해상도" } : null;
      }, 25000);
      for (const x of cand) { const r = made.get(x); if (!r) continue; const { t } = x;
        if (put(t.kind === "video" ? previews : thumbs, t.kind === "video" ? t.play : t.large, dataUrl(r.p, r.mime))) originals.push({ id: t.id, how: r.how }); }
    }
    // 2) 나머지는 미리보기(영상 앞 6초 640) · 큰 그림(1280) — 남은 몫 안에서
    const done = new Set(originals.map((o) => o.id));
    const pm = await withDeadline(vids.filter((t) => !done.has(t.id)).slice(0, 24), (t) => previewOf(G.byId.get(t.id)), 40000);
    for (const [t, p] of pm) put(previews, t.play, dataUrl(p, "video/mp4"));
    const lm = await withDeadline(imgs.filter((t) => !done.has(t.id)).slice(0, 40), (t) => safeMedia(t.large), 40000);
    for (const [t, p] of lm) put(thumbs, t.large, dataUrl(p, "image/jpeg"));
  }
  return { thumbs, previews, originals: originals.map((o) => o.id), originalHow: Object.fromEntries(originals.map((o) => [o.id, o.how])) };
}
// 원본 해상도 그대로 용량만 맞춘 것(12/8) — Claude 응답 한도(16MB) 안에 1080p 를 1080p 로. 영상은 길이로 비트레이트를 정하고, 그림은 고화질 JPEG
async function fitOf(m, kind, bytes) {
  const src = srcOf(m); if (!src) return null;
  if (kind === "image") return ensure(path.join(CACHE, "fit", `${keyOf(m)}.jpg`), ["-i", src, "-frames:v", "1", "-q:v", "2"]);
  const pr = await runAsyncExe(FFX("ffprobe"), ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", src], { timeout: 20000 }).catch(() => null);
  const dur = Math.max(1, parseFloat(String(pr?.stdout || "").trim()) || 10);
  const kbps = Math.max(800, Math.floor((bytes * 8 / dur) / 1000 * 0.9) - 96);   // 소리 96k 몫을 빼고 10% 여유
  return ensure(path.join(CACHE, "fit", `${keyOf(m)}_${kbps}.mp4`), ["-i", src, "-c:v", "libx264", "-preset", "veryfast", "-b:v", `${kbps}k`, "-maxrate", `${Math.floor(kbps * 1.2)}k`, "-bufsize", `${kbps * 2}k`,
    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"]);
}
const summary = (d) => {
  const n = (s) => d.takes.filter((t) => t.state === s).length;
  return `검수 보드 — ${d.title} ${d.round}회차 · ${d.takes.length}개(영상 ${d.takes.filter((t) => t.kind === "video").length} · 이미지 ${d.takes.filter((t) => t.kind === "image").length}) · 볼 것 ${n("new") + n("hold")} · OK ${n("ok")}${n("running") ? ` · 만드는 중 ${n("running")}` : ""}${n("failed") ? ` · 실패 ${n("failed")}(카드에 까닭)` : ""}${d.seen ? ` · 지난 판(반영 끝)에 본 ${d.seen}개는 뺌 — 새로 나온 것만` : ""}`;
};
const dataUrl = (p, mime) => (p && fs.existsSync(p) ? `data:${mime};base64,${fs.readFileSync(p).toString("base64")}` : null);
async function withDeadline(list, fn, ms) {   // 시간 안에 된 것만 — 나머지는 뒤에서 계속 만들어 다음 번에 싣는다
  const out = new Map(); const end = Date.now() + ms;
  await Promise.race([Promise.all(list.map(async (x) => { const r = await fn(x).catch(() => null); if (r && Date.now() < end) out.set(x, r); })), new Promise((r) => setTimeout(r, ms))]);
  return out;
}

// ---------- 고른 결과 반영(make-review --apply) ----------
const STATE_OF = { OK: "OK", KEEP: "보류", NG: "탈락", 보류: "보류", 다시: "탈락", 탈락: "탈락", 메모: "" };   // 메모 = 안 고르고 메모만(미정 그대로, 메모는 회차 기록에)   // 보드는 현장 말(OK · KEEP · NG), 예전 글도 받음
function parsePicks(text, d) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const head = /\[검수\s*(\d+)\s*회차\]/.exec(lines[0] || ""); if (!head) return { error: "'[검수 N회차]' 로 시작하는 보드 글이 아님" };
  // 줄마다 "<씬> <컷> <테이크> · <OK|보류|다시>[ — 메모]" — 보드 표시 이름이 긴 것부터 맞춘다(이름에 빈칸이 있어도)
  const names = (G.allTakes || d.takes).map((t) => ({ t, s: `${t.scene} ${t.cut} ${t.take}` })).sort((a, b) => b.s.length - a.s.length);
  const out = [], miss = [], dup = [], said = [];
  for (const line of lines.slice(1)) {
    const hit = names.filter((n) => line.startsWith(n.s + " · "));
    const m = hit.length ? new RegExp(`^ · (OK|KEEP|NG|보류|다시|탈락|메모)(?: — (.*))?$`).exec(line.slice(hit[0].s.length)) : null;
    // 테이크 줄 꼴이 아닌 문장(보낼 글 창에서 덧붙인 말 — GPT QA 12/2 "이거로 가자 저장할까")은 '못 찾은 줄'이 아니라 사용자 말로 따로 넘긴다
    if (!hit.length && !/ · (OK|KEEP|NG|보류|다시|탈락|메모)\b/.test(line)) { said.push(line); continue; }
    if (!hit.length || !m) { miss.push(line); continue; }
    const same = hit.filter((h) => h.s === hit[0].s);
    if (same.length > 1) { dup.push(line); continue; }
    out.push({ t: hit[0].t, status: STATE_OF[m[1]], redo: STATE_OF[m[1]] === "탈락", memo: (m[2] || "").trim() });
  }
  return { round: +head[1], picks: out, miss, dup, said };
}
async function apply(text, force) {
  const work = G.work, d = await data(work); if (!d) return { error: "작업 폴더를 모름" };
  const r = parsePicks(text, d); if (r.error) return r;
  const stale = r.round < d.round;   // 반영한 뒤 보드를 그대로 두고 고쳐 다시 보낸 글 — 그대로 넣는다(같은 고른 것은 바뀌는 게 없고 회차도 안 늘어남)
  r.picks = r.picks.filter((p) => p.status || p.memo);   // '메모' 인데 내용이 없으면 뺀다
  if (!r.picks.length) return { error: `반영할 줄을 못 찾음${r.miss.length ? ` — 모르는 줄: ${r.miss.slice(0, 3).join(" / ")}` : ""}${r.said.length ? ` — 덧붙인 말(사용자 말로 답할 것): ${r.said.join(" / ")}` : ""}` };
  const takes = {}, cuts = {};
  for (const p of r.picks) {
    const x = G.byId.get(p.t.id); if (!x) continue;
    takes[x.key] = { status: p.status, memo: p.memo };
    if (p.redo && p.memo) cuts[`${x.folder}/${x.job}`] = `NG: ${p.memo}`;   // 다시 만들 때 볼 컷 메모(다음 회차의 '지난 피드백')
  }
  const at = new Date().toISOString();
  const file = path.join(STATE, "saved", `보드_${at.replace(/[:.]/g, "-")}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ page: "검수", from: "board", work: d.work, round: d.round, saved_at: at, takes, cuts }, null, 1));
  const run = await runAsync([MR, work, "--apply", file], { timeout: 600000 });
  const outText = `${run.stdout || ""}${run.stderr ? `\n${run.stderr}` : ""}`.trim();
  note(`반영 ${r.picks.length}개 → ${run.status} ${outText.split("\n")[0]}`);
  if (run.status === 0) { try { fs.unlinkSync(picksFile()); } catch {} G.modelAt = 0; MODEL_FLIGHT.delete(work); markShown(); }   // 반영으로 목록이 바뀐 건 '새 결과'가 아님
  // 다시 만들 것 = NG · KEEP 에 고칠 점 메모가 있는 것(보낸 것이 곧 다시 만들기 승인) · 버림 = 메모 없는 NG(묻지 않음)
  const remake = r.picks.filter((p) => (p.status === "탈락" || p.status === "보류") && p.memo).map((p) => {
    const x = G.byId.get(p.t.id) || {}; const pr = x.prompt && !x.prompt.why ? x.prompt : null;
    // 보낸 값 그대로(12/6 시나리오 QA — 기록 파일 이름만 줘서 에이전트가 셸로 파일을 뒤지다 막힘): 그 작업 하나만 남긴 jobs 를 같이 준다
    const rec = pr?.file ? [path.join(work, "05_prompts", pr.file), path.join(SEND_DIR(work), pr.file)].find((f) => fs.existsSync(f)) || "" : "";
    let sentJobs = null;
    if (rec) {
      const spec = readJson(rec, null), jj = (spec?.jobs || []).filter((j) => j && String(j.prompt || "").trim()).find((j, i) => (j.name || `job_${i + 1}`) === x.job);
      if (jj) { const { jobs: _all, ...rest } = spec; sentJobs = { ...rest, work, jobs: [jj] }; }
    }
    return { take: `${p.t.scene} ${p.t.cut} ${p.t.take}`, pick: p.status === "탈락" ? "NG" : "KEEP", memo: p.memo, job: x.job || "", folder: x.folder || "", record: rec || pr?.file || "",
      model: pr?.model || x.model || "", app: x.kind === "video" ? "seedance" : "nanobanana", ...(sentJobs ? { sentJobs } : {}) };
  });
  const dropped = r.picks.filter((p) => p.status === "탈락" && !p.memo).map((p) => `${p.t.scene} ${p.t.cut} ${p.t.take}`);
  return { ok: run.status === 0, stale, text: outText, n: r.picks.length, miss: r.miss, dup: r.dup, said: r.said, remake, dropped };
}

// ---------- 다운로드 폴더 ----------
let DL_DIR = null;
let DL_JOB = null;
async function downloadsDir() {
  if (DL_DIR) return DL_DIR;
  if (process.platform === "win32") {
    DL_JOB ||= runAsyncExe("powershell", ["-NoProfile", "-Command", "(New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path"], { timeout: 8000 });
    try { const r = await DL_JOB; const p = String(r.stdout || "").trim(); if (p && fs.existsSync(p)) DL_DIR = p; } catch {}
  }
  return (DL_DIR ||= path.join(os.homedir(), "Downloads"));
}
async function saveToDownloads(src, name) {
  const dir = await downloadsDir(); fs.mkdirSync(dir, { recursive: true });
  const ext = path.extname(name), base = path.basename(name, ext); let out = base + ext, n = 1;
  while (fs.existsSync(path.join(dir, out))) out = `${base} (${n++})${ext}`;   // 덮어쓰지 않음
  fs.copyFileSync(src, path.join(dir, out)); return { dir, name: out, path: path.join(dir, out) };
}
const openSystem = (target) => {
  try {
    if (process.platform === "win32") spawn("explorer.exe", [target], { detached: true, stdio: "ignore" }).unref();
    else spawn(process.platform === "darwin" ? "open" : "xdg-open", [target], { detached: true, stdio: "ignore" }).unref();
  } catch {}
};

// ---------- 도구 ----------
const APP_ONLY = { ui: { visibility: ["app"] } }, BOTH = { ui: { visibility: ["model", "app"] } }, MODEL_ONLY = { ui: { visibility: ["model"] } };   // 반영(파일 옮기기 · 지우기) · 설정은 화면이 못 부름
const obj = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
export const TOOLS = [
  // 선택 카드(12/6 사용자 "무슨 권한이든 당연히 옵션이") — GPT '전체 권한'은 MCP 선택 창(freewill_ask)을 띄우지 않고 저절로 닫는다.
  // 같은 질문을 채팅 안 카드의 버튼으로: 누르면 답이 채팅 글로 온다(GPT 는 바로 들어감 · Claude 는 입력칸). 돈 · 파일 안 건드림.
  { name: "freewill_choose", title: "선택 카드(버튼)",
    description: "확인 카드(\"이대로 생성할까요?\")나 선택지 질문을 채팅 안 버튼 카드로 띄운다 — 사용자가 누르면 고른 답이 이 대화에 글로 온다. " +
      "freewill_ask(선택 창)가 '바로 닫혔다 · 못 띄운다'고 돌아오면(GPT 권한 '전체 액세스' 등) 번호로 글로 묻지 말고 같은 인자로 이것을 부른 뒤 그 턴을 끝내고 답을 기다린다. " +
      "Claude 는 자체 질문 도구(AskUserQuestion)를 쓴다. 질문 1~4개, 질문마다 선택지 2~6개(multi 면 여러 개), 자유 입력이 필요하면 note.",
    inputSchema: obj({ message: { type: "string", description: "카드 위에 보일 글 — 확인 카드 요약 또는 질문 설명" },
      questions: { type: "array", minItems: 1, maxItems: 4, items: { type: "object", properties: {
        title: { type: "string", description: "질문 — 예: \"이대로 생성할까요?\"" },
        options: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 6, description: "선택지 글 그대로 — 예: [\"생성\", \"고치기\", \"취소\"]" },
        default: { type: "string", description: "미리 골라 둘 선택지(선택)" }, multi: { type: "boolean", description: "여러 개 고르기(선택)" } }, required: ["title", "options"] } },
      note: { type: "string", description: "자유 입력 칸 제목(선택) — 예: \"고칠 점\"" } }, ["message", "questions"]),
    annotations: { readOnlyHint: true, openWorldHint: false },
    get _meta() { const u = `${UI}?v=${UI_VER()}`; return { ui: { resourceUri: u }, "ui/resourceUri": u, "openai/outputTemplate": u }; } },
  { name: "freewill_board", title: "프리윌 보드",
    description: "작업 폴더의 생성 결과(이미지 · 영상)를 채팅 안 검수 보드로 띄운다 — 씬 · 컷 번호대로 카드, OK · KEEP · NG 고르기, 받기, 레퍼런스로. " +
      "사용자가 보드 · 검수 · 결과 보기를 원하면 부른다. 고른 결과는 사용자가 보드의 '채팅으로 보내기'를 누를 때만 이 대화에 '[검수 N회차] …' 글로 온다(→ freewill_board_apply). 생성 · 과금 없음.",
    inputSchema: obj({ work: { type: "string", description: "늘 준다 — 이 대화에서 결과를 받은(또는 사용자가 말한) 작업 폴더 절대 경로(05_prompts/review 가 있는 폴더, 그 안 아무 폴더도 됨). 비우면 결과가 가장 최근에 들어온 작업을 띄우는데, 다른 대화의 작업일 수 있다" },
      scene: { type: "string", description: "이 씬만(예: S030 또는 S030,S040). 비우면 전부" },
      ids: { type: "array", items: { type: "string" }, description: "이 테이크들만(보드 글 · freewill_board_take 의 id — '아까 그 컷만 다시 보여 줘'). 비우면 전부" },
      all: { type: "boolean", description: "지난 회차(반영 끝난 것)까지 다 — 사용자가 '지난 것도 · 전체 보여 줘'라고 할 때만. 비우면 반영 뒤 새로 나온 것만" } }),
    annotations: { readOnlyHint: true, openWorldHint: false },
    get _meta() { const u = `${UI}?v=${UI_VER()}`; return { ui: { resourceUri: u }, "ui/resourceUri": u, "openai/outputTemplate": u }; } },
  // 지난 작업 찾기(12/6 타사 비교 검수 — 힉스필드 show_generations · 매그니픽 creations_list 처럼 지난 결과를 찾는 길). 화면 없음 — 고르면 freewill_board 로
  { name: "freewill_works", title: "지난 작업 찾기",
    description: "최근 작업 폴더 목록(이름 · 결과 수 · 이미지/영상 · 마지막 결과 시각)을 준다 — 사용자가 '지난번 · 그때 · 다른 작업 · 어제 만든 거' 결과를 보자고 하는데 작업 폴더를 모를 때. " +
      "사용자가 말한 것이 분명하면 바로 freewill_board(work), 아니면 이름 · 날짜로 골라 달라고 한다(경로는 보이지 않는다). 돈 안 듦 · 화면 없음.",
    inputSchema: obj({ limit: { type: "number", description: "몇 개까지(1~20, 기본 8)" } }),
    annotations: { readOnlyHint: true, openWorldHint: false } },
  // 취향(12/6 타사 비교 검수 — 매그니픽 account_defaults_get/set 처럼). 화면 없음
  { name: "freewill_prefs", title: "취향 저장(다시 안 묻게)",
    description: "기본값 기억하기('앞으로 · 늘 · 기본으로 …') — 대화마다 다시 묻던 것을 이 PC 사용자 설정으로 저장 · 읽는다: 새 작업을 둘 자리(workRoot) · 시댄스 2.5 출력 형식(videoFormat mov · mp4). 다른 메모리 기능 말고 이것으로. " +
      "저장된 값은 freewill_apps 결과의 prefs 에도 실리니 그게 있으면 다시 묻지 않는다. 사용자가 '앞으로 늘 …' 하고 정하면 set 으로 저장, '다시 물어 줘'면 clear. " +
      "과금 · 탭은 저장하지 않는다(사람이 매번 고름). set · clear 없이 부르면 지금 값만. 돈 안 듦 · 화면 없음.",
    inputSchema: obj({ set: { type: "object", description: "저장할 값만", properties: { workRoot: { type: "string", description: "새 작업 폴더를 만들 자리(절대 경로)" }, videoFormat: { type: "string", enum: ["mov", "mp4"] } } },
      clear: { type: "array", items: { type: "string", enum: ["workRoot", "videoFormat"] }, description: "지울 것(다시 묻게)" } }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  // 단계 도구(12/3 — 힉스필드 get_preferences · models_explore · jobs_wait, 매그니픽 account_defaults · models_list · creations_wait 처럼). 결과는 데이터 + 다음 도구.
  { name: "freewill_apps", title: "1단계 · 이 PC 앱 상태",
    description: "이미지 · 영상을 만들기 전에 한 번(대화마다) 부른다 — 이 PC 의 나노바나나(이미지) · 시댄스(영상)가 켜져 있는지, 버전(업데이트), 나노바나나 탭과 탭마다 과금, 시댄스 프로젝트 · 과금 코드와 쓸 수 있는 모델, " +
      "보낼 수 있는지(sendable), 보드 상태를 데이터로 준다. 꺼져 있으면 켜 달라고 하고, 과금이 안 골라졌으면 짐작하지 말고 사용자에게 묻는다(명단은 notes). 돈 안 듦 · 아무것도 안 바꿈. 다음: freewill_models.",
    inputSchema: obj({}), annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: "freewill_models", title: "2단계 · 모델 고르기",
    description: "이 PC 앱에 실제로 있는 모델과 추천(등급 sota → 낮은 rank 가 먼저, useFor · summary 가 고르는 이유), 공식 값을 준다. 사용자가 모델을 말 안 했으면 이 순서대로 고르고, 말한 모델이 없으면 지어내지 말고 알린다. " +
      "model 을 주면 그 모델 하나의 사양 전체(비율 · 해상도 · 레퍼런스 한도 · 길이 · 모드)와 따를 프롬프트 지침 이름 — 프롬프트를 쓰기 전에 그 지침을 freewill_guide 로 읽는다. 돈 안 듦. 다음: freewill_estimate.",
    inputSchema: obj({ app: { type: "string", enum: ["nanobanana", "seedance"], description: "한 앱만(비우면 둘 다)" }, kind: { type: "string", enum: ["image", "video"], description: "이미지만 · 영상만" },
      model: { type: "string", description: "이 모델 하나의 사양 전체(앱 모델 ID)" }, all: { type: "boolean", description: "추천 밖 모델까지 전부(기본은 추천 · 상위만)" } }),
    annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: "freewill_wait", title: "6단계 · 다 될 때까지 기다리기",
    description: "freewill_send 로 보낸 것이 끝날 때까지 기다린다(최대 45초, 화면 없음) — 작업별 상태(done · failed · skipped · 아직), 놓인 파일, 실패 까닭, all_terminal. 끝나지 않았으면 poll_after_seconds 뒤 다시 부른다 — " +
      "느리다고 다시 보내지 않는다. all_terminal 이면 freewill_board(work) 로 결과 보드를 한 번 띄우고 몇 개 왔는지 · 실패 까닭만 짧게 — 이 대화에서 더 보낼 게 남았으면 다 보내고 다 끝난 뒤 마지막에 한 번만. 실패한 작업만 다시 만들려면 같은 jobs(그 작업만)로 freewill_estimate → freewill_send.",
    inputSchema: obj({ work: { type: "string", description: "작업 폴더(freewill_send 결과의 work)" }, send: { type: "string", description: "보낸 것 id(freewill_send 결과의 send.id) — 비우면 이 작업에서 최근 12시간에 보낸 것 전부" },
      timeout_seconds: { type: "number", description: "기다릴 최대 초(0~45, 기본 40). 0 = 지금 상태만" } }, ["work"]),
    annotations: { readOnlyHint: true, openWorldHint: false } },
  // 보내기 = 화면 붙음(12/3) — 힉스필드의 '값 어림 → Generate' 짝. 12/6 부터 보내기는 화면 없음(힉스필드 batch 처럼), 결과 보드는 다 끝난 뒤 freewill_board 로 한 번(사용자 "마지막 보드만")
  { name: "freewill_estimate", title: "4단계 · 보내기 전 확인(돈 안 듦)",
    description: "나노바나나(이미지) · 시댄스(영상)로 보내기 전 확인 — 돈이 들지 않는다. jobs 는 jobs.json 내용 그대로. 작업 폴더(work) · 코드(code) · 씬/컷이 없으면 이 도구가 채운다" +
      "(문서\\프리윌 작업\\날짜_주제 — 저장된 취향의 둘 자리가 있으면 거기, 코드 FW, S010 의 다음 컷) — 사용자가 프로젝트 폴더 · 코드를 말했으면 그걸 넣는다. " +
      "모델을 말하지 않았으면 그 앱의 추천 1순위로 채운다(filled 에 적음 — 카드에 보여 준다). 앱 상태 · 과금(탭 · 프로젝트) · 모델 · 예상 값 · 레퍼런스 검사 결과를 주니 " +
      "그걸로 확인 카드를 보여 주고, 사용자가 보내라고 하면 freewill_send(app, quote=결과의 견적 번호) — jobs 를 다시 적지 않는다(카드 값 중 jobs 에 없는 과금 · 탭 등은 set 에). " +
      "카드에서 사용자가 바꾼 게 있으면 jobs 를 고쳐 이 도구를 다시(새 번호). 이 PC 에 이 도구가 있으면 보내기 스크립트를 명령으로 직접 돌리지 않는다.",
    inputSchema: obj({ app: { type: "string", enum: ["nanobanana", "seedance"], description: "nanobanana = 이미지, seedance = 영상" },
      jobs: { type: "object", description: "jobs.json 내용 그대로 — { \"defaults\": {…}, \"jobs\": [ { \"name\", \"prompt\", \"refs\", … } ], \"tab\" · \"billing\" · \"manual\" … } (앱별 칸은 send-nanobanana · send-seedance 지침). " +
        "같은 프롬프트 · 설정으로 여러 장(변형)이면 작업 하나에 count 를 늘린다 — 같은 작업을 여러 개로 나누지 않는다(12/6 — 매그니픽 방식)" },
      title: { type: "string", description: "작업 폴더가 없을 때 새로 만들 폴더의 짧은 주제(예: 강아지 시안)" } }, ["app", "jobs"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false } },
  { name: "freewill_send", title: "5단계 · 앱으로 보내기",
    description: "확인 카드에서 사용자가 보내라고 한 뒤에만 부른다(돈이 든다). 나노바나나 · 시댄스로 보낸다 — 화면은 띄우지 않는다(이미지는 40초 안쪽까지 결과를 기다려 상태를 돌려준다). " +
      "결과 보드는 다 끝난 뒤 freewill_board(work) 로 딱 한 번 — 여러 번 나눠 보내면 다 보내고 다 끝난 뒤 마지막에 한 번만(보낼 때마다 띄우지 않는다). 안 끝났으면 next 대로 freewill_wait 로 기다린 뒤. " +
      "결과를 링크 목록으로 다시 늘어놓지 않는다. 보낼 것은 quote(freewill_estimate 가 준 견적 번호)로 — 견적한 jobs 그대로 나가고, 프롬프트를 다시 적지 않는다(힉스필드 quote_ref 방식). " +
      "견적 번호가 없을 때만 jobs 를 통째로(그 도구가 채운 work · code 그대로). " +
      "보내지 못하면(표 승인 · 과금 · 설명서 바뀜 · 검사 실패 등) 까닭과 할 일이 결과 글에 온다 — 그대로 한 뒤 다시 부른다. " +
      "이 도구가 시간 초과 · 연결 오류로 끝나 결과를 모르면 이미 보냈을 수 있다 — 다시 보내기 전에 freewill_wait(work) 로 먼저 확인한다(12/6 — 힉스필드 방식, 돈이 두 번 나가지 않게).",
    inputSchema: obj({ app: { type: "string", enum: ["nanobanana", "seedance"], description: "nanobanana = 이미지, seedance = 영상" },
      quote: { type: "string", description: "freewill_estimate 결과의 견적 번호(q…) — 이걸 주면 jobs 는 안 준다" },
      set: { type: "object", description: "확인 카드 값 중 견적 jobs 에 없는 것만 — billing · tab · project · manual", properties: { billing: { type: "string" }, tab: { type: "string" }, project: { type: "string" }, manual: { type: "string" } } },
      jobs: { type: "object", description: "견적 번호가 없을 때만 — 보낼 jobs.json 내용(확인 카드 값까지 채운 것)" },
      title: { type: "string", description: "작업 폴더가 없을 때 새로 만들 폴더의 짧은 주제" },
      again: { type: "string", description: "24시간 안에 이미 보낸 작업을 또 보낼 때만, 사용자에게 물은 뒤 — 작업 이름을 쉼표로(돈이 또 든다)" } }, ["app"]),
    // 화면 없음(12/6 사용자 "마지막 보드만 뜨는 게 맞다 — 힉스필드 · 매그니픽도 그렇지 않니"): 힉스필드도 여러 개는 generate_*_batch · jobs_wait 가
    // 화면 없이 돌고 show_generation_by_ids(다 끝난 뒤 한 번)만 화면이다. 우리도 보내기 · 기다리기는 화면 없이, 결과 보드(freewill_board)만 마지막에 하나
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "freewill_final", title: "7단계 · 시댄스 본편 올리기(💰)",
    description: "고른 초안(480p)을 본편(1080p · 4K)으로 — 💰 확인 카드에서 사용자가 하라고 한 뒤에만. 화면 없이 올리고, 끝나면 04_video_final 의 같은 씬 · 컷에 같은 번호(_1080 · _4k)로 놓인다(뒤에서 기다렸다 받음) — 결과 보드는 다 끝난 뒤 freewill_board 로 한 번. " +
      "draft = 보드 카드의 초안 파일 절대 경로(03_video_draft\\S010\\C0010\\…_480.mov — 받지 않은 초안은 그 자리 경로). billing = 실제 과금 코드(초안을 만든 코드 — 모르면 billing 없이 부르면 알려 준다: 확인 카드에 보여 주고 적어서 다시). " +
      "여러 개는 3개씩 올리고 끝난 걸 본 뒤 다음. 다음: freewill_wait.",
    inputSchema: obj({ draft: { type: "string", description: "초안 파일 절대 경로" }, billing: { type: "string", description: "확인 카드에 보여 준 과금 코드 이름 그대로" },
      resolution: { type: "string", enum: ["1080p", "4k"], description: "기본 1080p. 4k 는 사용자가 말했을 때만(그 코드에 2.5 4K 권한이 있어야)" },
      card: { type: "string", description: "초안 카드 id(비우면 받기 목록에서 찾는다)" } }, ["draft"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },   // 화면 없음(12/6) — 결과 보드는 다 끝난 뒤 freewill_board 로 한 번
  { name: "freewill_seedance", title: "시댄스 앱 기능 명령",
    description: "시댄스 앱에서 버튼으로 하던 일 — 앱 설명서의 '명령' 이름 그대로(collections.list · collection.create · elements.add · element.update · collection.bind · projects.list · project.create · " +
      "cards.list · card.get · card.star · card.download · card.cancel · billing.list …). command \"manual\" 이면 설명서와 그 버전(jobs.json manual). 결과는 JSON. " +
      "💰 card.regenerate(재생성 — 늘 1편)는 확인 카드 뒤에만, args 에 billing(모르면 빼고 부르면 알려 줌). 본편(card.final)은 freewill_final. 지우기 명령은 없다 — 사용자에게 앱에서 지우라고. project.create 는 사용자가 \"만들어\" 할 때만.",
    inputSchema: obj({ command: { type: "string", description: "명령 이름(설명서의 '명령') 또는 manual" }, args: { type: "object", description: "명령 인자(JSON) — 설명서 그대로" } }, ["command"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "freewill_billing", title: "과금 · 탭 고르기",
    description: "과금(팀 · 프로젝트)과 보낼 곳 — 짐작하지 않고 사용자가 고르게. action list: 나노바나나 탭 · 팀 · 프로젝트 명단 / 시댄스 사이드바 프로젝트 · 지금 과금 코드와 묻는 법(사용자에게 줄 선택지). " +
      "action set(나노바나나만): 사용자가 대화에서 고른 값을 명단 이름 그대로 그 탭에 넣는다 — 이미 다른 과금이 골라진 탭은 사용자가 바꾸라고 했을 때만 change:true. " +
      "action create_tab(나노바나나만): 사용자가 \"만들어\"라고 했을 때만 — 새 탭은 과금이 비어 있으니 이어서 list → 고르게 → set. 시댄스 과금 코드는 사람이 앱 설정 패널 맨 위에서 고른다(이 도구로 못 바꿈).",
    inputSchema: obj({ app: { type: "string", enum: ["nanobanana", "seedance"] }, action: { type: "string", enum: ["list", "set", "create_tab"] },
      tab: { type: "string", description: "나노바나나 탭 이름" }, team: { type: "string", description: "명단의 팀 이름 그대로" }, project: { type: "string", description: "명단의 프로젝트 이름 그대로" },
      change: { type: "boolean", description: "이미 골라진 과금을 바꿀 때만(사용자가 바꾸라고 했을 때)" } }, ["app", "action"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false } },
  { name: "freewill_board_apply", title: "보드 고른 것 반영",
    description: "보드에서 사용자가 '채팅으로 보내기'를 눌러 온 '[검수 N회차] …' 글을 작업 폴더에 반영한다(검수 페이지 저장과 같음): OK 제자리 · KEEP(보류) hold/ · NG = 탈락(우리 사본만 지움, 앱 원본은 남음) · 받지 않은 영상은 OK · KEEP 만 받음 · 회차 기록. " +
      "그 글이 왔을 때만, 받은 글을 그대로 text 에 넣어 부른다.",
    inputSchema: obj({ text: { type: "string", description: "보드가 보낸 글 전체('[검수 N회차]' 로 시작)" }, work: { type: "string", description: "비우면 보드를 연 작업" },
      force: { type: "boolean", description: "이미 지난 회차 글을 그래도 넣을 때만 true" } }, ["text"]),
    annotations: { destructiveHint: true, idempotentHint: true, openWorldHint: false }, _meta: MODEL_ONLY },
  { name: "freewill_board_take", title: "보드 테이크 정보",
    description: "보드 글에 나온 id(예: '— id t1a2b3c4d5e')의 파일 경로 · 프롬프트 · 설정을 돌려준다. '다음 컷 레퍼런스로' 요청을 받았을 때 쓴다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), annotations: { readOnlyHint: true }, _meta: BOTH },
  // 주석(12/6 타사 비교 검수): 주석이 없으면 MCP 규칙상 '지우는 · 바깥과 통하는 도구'로 간주돼 GPT 가 부를 때마다 승인을 묻는다.
  // 하는 일 그대로 단다 — 받기는 다운로드 폴더에 사본만(같은 이름이면 (1) 을 붙여 절대 덮어쓰지 않음), 보기 · 열기는 읽기만, 설정 · 임시 저장은 덮어써도 같음
  { name: "board_save", title: "원본 받기", description: "보드 테이크(id)의 원본을 이 PC 의 다운로드 폴더에 복사한다(받지 않은 영상은 시댄스 앱에서 받아서). 보드의 '받기' · '원본 받아 줘' 글에 쓴다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }, _meta: BOTH },
  { name: "board_open", title: "전체 길이로 보기", description: "보드 테이크(id)를 이 PC 의 브라우저에서 전체 길이로 연다. '전체 길이로 보여 줘' 글에 쓴다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), annotations: { readOnlyHint: true, openWorldHint: false }, _meta: BOTH },
  { name: "board_reveal_take", title: "폴더 열기", description: "보드 테이크(id)의 파일이 있는 폴더를 이 PC 탐색기에서 연다(그 파일을 골라 둔 채). 보드의 '폴더 열기' · '폴더 열어 줘' 글에 쓴다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), annotations: { readOnlyHint: true }, _meta: BOTH },
  { name: "freewill_board_auto", title: "결과 나오면 보드 자동으로 띄우기 켜고 끄기",
    description: "이미지 · 영상 결과가 나오면 보드를 늘 띄울지. 사용자가 '보드 띄우지 마'처럼 늘 끄라고 하면 on=false, 다시 켜라면 on=true. 이 PC 사용자 설정에 남아 다음 대화에도 따른다.",
    inputSchema: obj({ on: { type: "boolean" } }, ["on"]), annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }, _meta: MODEL_ONLY },
  { name: "board_reveal", title: "받은 파일 폴더 열기(화면 전용)", description: "보드가 받은 파일을 탐색기에서 보여 줄 때 쓴다. 에이전트는 부르지 않는다.",
    inputSchema: obj({ name: { type: "string" } }, ["name"]), annotations: { readOnlyHint: true, openWorldHint: false }, _meta: APP_ONLY },
  { name: "board_pick", title: "고르던 것 저장(화면 전용)", description: "보드에서 고르던 것을 이 PC 에 잠시 저장한다(반영 아님). 에이전트는 부르지 않는다.",
    inputSchema: obj({ picks: { type: "array" } }, ["picks"]), annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }, _meta: APP_ONLY },
  { name: "board_media", title: "크게 보기 고화질(화면 전용)", description: "보드에서 크게 볼 때 그 테이크 하나를 고화질로 준다(이미지 2560px · 영상 전체 길이). 에이전트는 부르지 않는다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), annotations: { readOnlyHint: true }, _meta: APP_ONLY },
  { name: "board_data", title: "보드 데이터(화면 전용)", description: "보드 화면이 새로 도착한 결과를 확인할 때 쓴다. 에이전트는 부르지 않는다.",
    inputSchema: obj({ work: { type: "string" }, have: { type: "array", items: { type: "string" } }, round: { type: "number" }, light: { type: "boolean" } }), annotations: { readOnlyHint: true }, _meta: APP_ONLY },
  { name: "board_heavy", title: "미리보기 받기(화면 전용)", description: "보드 화면이 뜬 뒤 미리보기 영상 · 큰 그림을 몇 개씩 받는다(대화 기록을 가볍게). 에이전트는 부르지 않는다.",
    inputSchema: obj({ ids: { type: "array", items: { type: "string" } } }, ["ids"]), annotations: { readOnlyHint: true }, _meta: APP_ONLY },
];
// Claude Code 는 structuredContent 가 있으면 그것만 모델에 주고 글(content)은 버린다(12/4 CLI QA — estimate 의 '멈춤: 나노바나나가 꺼져 있다' ·
// 확인 카드에 쓸 스크립트 출력이 Claude 에 통째로 안 갔다). 그래서 글을 structuredContent.message 에도 넣는다 — 글 끝에 structuredContent JSON 을
// 그대로 붙인 도구(apps · models · wait)는 그 앞부분만, 글이 JSON 뿐이면 안 넣는다.
const text = (t, extra = {}) => {
  const sc = extra.structuredContent;
  if (sc && typeof sc === "object" && !Array.isArray(sc) && sc.message === undefined) {
    const js = JSON.stringify(sc), msg = (t.endsWith(js) ? t.slice(0, -js.length) : t).trim();
    if (msg) extra = { ...extra, structuredContent: { message: msg, ...sc } };
  }
  return { content: [{ type: "text", text: t }], ...extra };
};
const fail = (t) => text(t, { isError: true });
const savePicks = (picks) => { fs.mkdirSync(path.dirname(picksFile()), { recursive: true }); fs.writeFileSync(picksFile(), JSON.stringify({ at: new Date().toISOString(), picks }, null, 1)); };

export async function callTool(name, args = {}) {
  note(`tools/call ${name} ${client()}`);
  if (name === "freewill_estimate") {
    let r; try { r = await estimate(String(args.app || ""), args.jobs, args.title); } catch (e) { return fail(String(e.message || e)); }
    if (r.error) return fail(r.error);
    const head = [`작업 폴더: ${r.work}`, `견적 번호: ${r.quote} — 보낼 땐 freewill_send(app, quote="${r.quote}") 만(jobs 를 다시 적지 않는다 · 카드에서 바꾼 게 있으면 jobs 를 고쳐 이 도구를 다시)`,
      r.filled.length ? `이 도구가 채움 — ${r.filled.join(" · ")}` : ""].filter(Boolean).join("\n");
    const recovery = r.ok ? null : ticketRecovery(r.out);
    const next = r.ok ? { tool: "freewill_send", when: "확인 카드를 보여 주고 사용자가 보내라고 하면", args: { app: String(args.app || ""), quote: r.quote },
      set: "카드에서 정한 과금 · 탭 · 프로젝트 · 설명서 버전이 jobs 에 없으면 set 에(billing · tab · project · manual)" } : null;
    return text(`${r.ok ? "확인 끝(아무것도 안 보냄)" : recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 이 도구를 다시` : "확인에서 멈춤 — 아래 까닭대로 고친 뒤 다시 확인"}\n${head}\n\n${boardTalk(r.out)}`,
      { structuredContent: { ok: r.ok, quote: r.quote, work: r.work, code: r.jobs.code, file: r.file, filled: r.filled, ...(next ? { next } : {}), ...(recovery ? { recovery } : {}) } });
  }
  if (name === "freewill_apps") {
    const a = await readApps(); if (a.error) return fail(a.error);
    const sends = G.work ? sendsOf(G.work).filter((s) => Date.now() - s.at < 12 * 3600e3).map((s) => sendStates(G.work, s)).filter((s) => s.jobs.some((j) => !TERMINAL.has(j.state))) : [];
    const { models: _m, rules: _r, ...lean } = a;   // 모델 목록은 freewill_models 로(이 결과를 가볍게)
    const prefs = readPrefs();   // 저장된 취향(12/6) — 있으면 그 항목은 다시 묻지 않는다
    const sc = { ...lean, modelCount: (a.models || []).length, chat: { work: G.work || null, autoWork: G.autoWork || null, sending: sends.length ? sends.map((s) => ({ id: s.id, app: s.app, jobs: s.jobs.length })) : undefined },
      prefs, prefsNote: Object.keys(prefs).length ? "저장된 취향 — 이 항목(둘 자리 · 출력 형식)은 다시 묻지 않는다. 바꾸라면 freewill_prefs" : "저장된 취향 없음 — 새 작업 때 둘 자리 · 출력 형식을 묻고, '앞으로 늘'이면 freewill_prefs(set)", next: { tool: "freewill_models" } };
    const nb = a.apps?.nanobanana, sd = a.apps?.seedance;
    const line = [`나노바나나 ${nb?.running ? `켜짐 ${nb.version || ""}${nb.updateAvailable ? " ⬆" : ""}` : "꺼짐"}`, `시댄스 ${sd?.running ? `켜짐 ${sd.version || ""}${sd.updateAvailable ? " ⬆" : ""}` : "꺼짐"}`].join(" · ");
    return text(`${line}\n${JSON.stringify(sc)}`, { structuredContent: sc });
  }
  if (name === "freewill_models") {
    const a = await readApps(args.model ? ["--model", String(args.model)] : []); if (a.error) return fail(a.error);
    if (args.model) {
      const guides = a.model?.app ? await guideTopicsFor(String(args.model), a.model.kind) : [];
      const sc = { ...a, ...(guides.length ? { promptGuides: guides } : {}), next: { tool: "freewill_guide", args: { topic: guides[1]?.topic || guides[0]?.topic || "start" }, then: "프롬프트를 쓰고 freewill_estimate" } };
      return text(JSON.stringify(sc), { structuredContent: sc });
    }
    let ms = (a.models || []).filter((m) => (!args.app || m.app === args.app) && (!args.kind || m.kind === args.kind));
    const total = ms.length, tierN = (t) => ({ sota: 0, recommended: 1, other: 2 })[t] ?? 3;
    ms.sort((x, y) => (x.kind || "").localeCompare(y.kind || "") || tierN(x.tier) - tierN(y.tier) || (x.rank ?? 99) - (y.rank ?? 99));
    if (!args.all) { const per = new Map(); ms = ms.filter((m) => { const k = `${m.app}:${m.kind}`; const n = per.get(k) || 0; if (m.tier === "other" && n >= 3) return false; if (n >= 8) return false; per.set(k, n + 1); return true; }); }
    // 앱이 꺼져 있으면 목록이 비어 온다 — 12/4 CLI QA 에서 Codex 가 웹 검색으로 값을 찾다 틀렸다. 빈 까닭과 갈 곳(추천 · 공식 값 = freewill_guide models)을 준다
    const off = ["nanobanana", "seedance"].filter((k) => (!args.app || args.app === k) && a.apps?.[k] && !a.apps[k].running).map((k) => (k === "nanobanana" ? "나노바나나" : "시댄스"));
    const empty = !total ? { why: `${off.length ? `${off.join(" · ")} 꺼짐 — ` : ""}이 PC 앱에서 모델을 못 읽었다. 사용자에게 앱을 켜 달라고 하고, 그동안 추천 · 값은 freewill_guide("models")(공식 값표) — 웹에서 값을 찾지 않는다`,
      next: { tool: "freewill_guide", args: { topic: "models" } } } : {};
    const sc = { models: ms.map(({ specs, ...m }) => m), shown: ms.length, total, rules: a.rules || [], instruction: a.instruction || "등급 sota → 낮은 rank 순. 사용자가 말한 모델이 없으면 지어내지 말 것.", next: { tool: "freewill_models", args: { model: "<고른 모델 ID>" }, then: "freewill_estimate" }, ...empty };
    return text(JSON.stringify(sc), { structuredContent: sc });
  }
  if (name === "freewill_wait") {
    const wk = path.isAbsolute(String(args.work || "")) ? findWork(String(args.work)) : ""; if (!wk) return fail(`작업 폴더가 아님: ${args.work || "(비어 있음)"} — freewill_send 결과의 work(절대 경로) 그대로`);
    const r = await waitSends(wk, args.send ? String(args.send) : "", args.timeout_seconds); if (r.error) return fail(r.error);
    const jobs = r.sends.flatMap((s) => s.jobs), n = (st) => jobs.filter((j) => j.state === st).length;
    // 다 끝나면 결과 보드를 한 번(힉스필드 jobs_wait → show_generation_by_ids 처럼) — 보내기는 진행 카드만(12/5), 결과 보드는 이것 하나
    const sc = { ...r, ...(r.all_terminal ? { next: { tool: "freewill_board", args: { work: wk }, say: "결과 보드를 한 번 띄우고, 몇 개 왔는지 · 실패 까닭만 짧게 — 이 대화에서 더 보낼 게 남았으면 다 보내고 다 끝난 뒤 마지막에 한 번만" } } : { poll_after_seconds: 20 }) };
    const head = r.sends.length ? `${r.all_terminal ? "다 끝남" : "아직 도는 중"} — 완료 ${n("done")} · 실패 ${n("failed")} · 건너뜀 ${n("skipped")} · 남음 ${jobs.length - n("done") - n("failed") - n("skipped")}` : "이 작업에 최근 보낸 것이 없음";
    return text(`${head}\n${JSON.stringify(sc)}`, { structuredContent: sc });
  }
  if (name === "freewill_send") {
    if (!args.quote && !args.jobs) return fail("quote(freewill_estimate 가 준 견적 번호) 또는 jobs 를 준다 — 견적 번호면 jobs 를 다시 적지 않는다");
    const qj = quotedJobs(String(args.app || ""), args.jobs, args.quote, args.set); if (qj.error) return fail(qj.error);
    let r; try { r = await send(String(args.app || ""), qj.jobs, args.title, args.again ? String(args.again) : ""); } catch (e) { return fail(String(e.message || e)); }
    if (r.error) return fail(r.error);
    useWork(r.work);
    const sent = r.status.filter((x) => x.t === "job" && (x.state === "sent" || x.state === "done")).length, waiting = r.status.filter((x) => x.t === "job" && x.state === "waiting").length;
    const done = r.status.filter((x) => x.t === "job" && x.state === "done").length, bad = r.status.filter((x) => x.t === "job" && x.state === "failed").length;
    // 12/5 사용자 "여러 작업 걸었는데 최종적으로 보드가 뜨는 게 아니라 보드가 여러 개" — 12/6 부터 보내기는 화면 없음(옛 대화에 남은 화면만 진행 카드로 그림), 결과 보드는 다 끝난 뒤 freewill_board 로 한 번
    const ONCE = "결과 보드는 freewill_board(work) 로 한 번 — 이 대화에서 더 보낼 게 남았으면 다 보낸 뒤 마지막에 한 번만(보낼 때마다 띄우지 않는다)";
    const lead = r.failed ? `보내지 못함 — 아래 까닭대로 한 뒤 freewill_send 를 다시 부른다(진행 카드에 까닭).\n${boardTalk(r.stop)}`
      : r.finished ? `다 됨 — ${r.jobs.jobs.length}개 작업 · 완료 ${done}${bad ? ` · 실패 ${bad}` : ""}. ${ONCE}. 링크로 늘어놓지 말고 몇 개 왔는지 · 실패 까닭만 짧게.`
      : `보냄 — ${r.jobs.jobs.length}개 작업${sent ? ` · 앱에 들어감 ${sent}` : ""}${waiting ? ` · 차례 기다림 ${waiting}` : ""}, 아직 만드는 중. freewill_wait 로 기다린 뒤 다 끝나면 ${ONCE}.`;
    const recovery = r.failed ? ticketRecovery(r.stop) : null;
    const nextSc = r.failed ? (recovery ? { recovery } : {}) : r.finished ? { next: { tool: "freewill_board", args: { work: r.work }, note: ONCE } }
      : { next: { tool: "freewill_wait", args: { work: r.work, send: r.id }, then: { tool: "freewill_board", args: { work: r.work } }, note: ONCE } };
    const entry = sendsOf(r.work).find((s) => s.id === r.id), js = entry ? sendStates(r.work, entry).jobs : [];
    const cnt = (k) => js.filter((j) => j.state === k).length, total = r.jobs.jobs.length;
    const card = { kind: "send", app: String(args.app || ""), title: path.basename(r.work), total, done: cnt("done"), failed: recovery ? 0 : cnt("failed"),
      approval: !!recovery, why: r.failed && !recovery ? String(r.stop || "").split("\n").map((l) => l.trim()).filter(Boolean)[0]?.slice(0, 160) || "" : "", finished: !!r.finished && !r.failed };
    return showBoard(`${recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 같은 freewill_send 를 다시.\n` : ""}${lead}\n작업 폴더: ${r.work}${r.filled.length ? ` (이 도구가 채움 — ${r.filled.join(" · ")})` : ""}`,
      { send: { id: r.id, failed: r.failed, stop: r.failed ? String(r.stop).slice(0, 600) : "" }, ...nextSc }, args, { card });
  }
  if (name === "freewill_seedance") {
    const cmd = String(args.command || "").trim(); if (!cmd) return fail("command 를 준다 — 앱 설명서의 '명령' 이름, 또는 manual");
    if (cmd === "card.final") return fail("본편은 freewill_final 로 — 보드가 '본편 만드는 중'을 띄우고 끝나면 04_video_final 에 놓는다");
    let af = "";
    const argv = cmd === "manual" ? ["--manual"] : ["--do", cmd, ...(args.args && typeof args.args === "object" && Object.keys(args.args).length ? [`@${(af = argsFile(args.args))}`] : [])];
    const r = await scriptRun("seedance", argv); if (af) try { fs.rmSync(af, { force: true }); } catch {}
    const recovery = r.status === 0 ? null : ticketRecovery(r.out);
    const head = r.status === 0 ? `${cmd} 끝` : recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 같은 명령을 다시` : `${cmd} 멈춤 — 아래 까닭대로(과금 코드를 물으면 확인 카드에 보여 주고 args 에 billing 을 적어 다시)`;
    return text(`${head}\n${tail(r.out, 30000)}`, { ...(r.status === 0 || recovery ? {} : { isError: true }), structuredContent: { ok: r.status === 0, ...(lastJson(r.stdout) ? { result: lastJson(r.stdout) } : {}), ...(recovery ? { recovery } : {}) } });
  }
  if (name === "freewill_billing") {
    const app = String(args.app || ""), action = String(args.action || "");
    if (!SEND[app]) return fail("app 은 nanobanana 또는 seedance");
    let argv;
    if (action === "list") argv = ["--choices"];
    else if (app === "seedance") return fail("시댄스 과금 코드는 사람이 앱 설정 패널 맨 위('프로젝트 코드')에서 고른다 — 비어 있으면 그렇게 안내한다(사이드바 프로젝트는 jobs.json project 에)");
    else if (action === "set") { if (!args.tab || !args.team || !args.project) return fail("set 은 tab · team · project 가 다 필요 — list 명단 이름 그대로, 사용자가 고른 값만"); argv = ["--set-billing", "--tab", String(args.tab), "--team", String(args.team), "--project", String(args.project), ...(args.change ? ["--change"] : [])]; }
    else if (action === "create_tab") { if (!args.tab) return fail("create_tab 은 tab(새 탭 이름)이 필요"); argv = ["--create-tab", String(args.tab)]; }
    else return fail("action 은 list · set · create_tab");
    const r = await scriptRun(app, argv, 90000);
    return text(`${r.status === 0 ? `${app} ${action} 끝` : `${app} ${action} 멈춤`}\n${tail(r.out, 20000)}`, { ...(r.status === 0 ? {} : { isError: true }), structuredContent: { ok: r.status === 0, next: action === "list" ? { say: "명단을 선택지로 보여 주고 사용자가 고르게(짐작하지 않음)" } : action === "create_tab" ? { tool: "freewill_billing", args: { app, action: "list" } } : { tool: "freewill_estimate" } } });
  }
  if (name === "freewill_final") {
    const draft = String(args.draft || "");
    if (!path.isAbsolute(draft)) return fail("draft 는 초안 파일 절대 경로 — 보드 카드의 파일(03_video_draft\\S010\\C0010\\…_480.mov)");
    const work = findWork(path.dirname(draft)); if (!work) return fail(`초안이 작업 폴더 안에 없음: ${draft}`);
    const row = tsvRows(work).find((r) => r["파일"] === path.basename(draft));
    const card = String(args.card || row?.["카드"] || ""); if (!card) return fail("초안 카드 id 를 모름 — card 를 준다(freewill_seedance cards.list 로 찾는다)");
    const res = String(args.resolution || "1080p").toLowerCase() === "4k" ? "4k" : "1080p";
    const af = argsFile({ id: card, ...(res === "4k" ? { resolution: "4k" } : {}), ...(args.billing ? { billing: String(args.billing) } : {}) });
    const r = await scriptRun("seedance", ["--do", "card.final", `@${af}`]); try { fs.rmSync(af, { force: true }); } catch {}
    if (r.status !== 0) {
      const recovery = ticketRecovery(r.out);
      return text(`${recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 같은 freewill_final 다시` : "본편 못 올림 — 아래 까닭대로(과금 코드를 알려 주면 확인 카드에 보여 주고 billing 을 적어 다시)"}\n${tail(r.out, 3000)}`,
        { ...(recovery ? {} : { isError: true }), structuredContent: { ok: false, ...(recovery ? { recovery } : {}) } });
    }
    const js = lastJson(r.stdout) || {};
    const finalId = String(js.card?.id || js.id || js.cards?.[0]?.id || (typeof js.card === "string" ? js.card : "") || "");
    if (!finalId) return text(`본편은 올렸는데 결과에서 본편 카드 id 를 못 읽음 — freewill_seedance cards.list 로 찾아 받는다\n${tail(r.out, 2000)}`, { structuredContent: { ok: true, result: js } });
    const parts = path.relative(work, path.dirname(draft)).split(path.sep);
    const scene = parts.find((x) => /^S\d{3}$/.test(x)) || "", cut = parts.find((x) => /^C\d{4}$/.test(x)) || "";
    // 새 틀은 본편이 04_video_final/<씬>/<컷> 에 놓인다 — 그 폴더에 들어온 것만 본편으로 센다(예전 틀은 초안 옆이라 폴더로 못 가름)
    const folder = parts[0] === "03_video_draft" && scene && cut ? `04_video_final/${scene}/${cut}` : "";
    const jobs = [{ name: row?.["작업"] || path.basename(draft, path.extname(draft)), scene, cut, asset: "", ...(folder ? { folder } : {}),
      prompt: "", model: row?.["모델"] || "", res, ratio: "", dur: "", count: 1 }];
    const id = track(work, "seedance", ["--save-final", draft, finalId, "--wait"], jobs, await catalogFile());
    useWork(work);
    return showBoard(`본편 올림 — 카드 ${finalId}(${res}). 끝나면 04_video_final 에 같은 번호로 놓인다(뒤에서 기다렸다 받음). freewill_wait 로 기다린 뒤 결과 보드는 freewill_board(work) 로 한 번 — 본편을 여럿 올리면 다 끝난 뒤 마지막에 한 번만.`,
      { final: { card: finalId, send: id }, next: { tool: "freewill_wait", args: { work, send: id }, then: { tool: "freewill_board", args: { work } }, note: "본편이 다 끝나면 결과 보드를 한 번" } }, {},
      { card: { kind: "final", app: "seedance", title: path.basename(work), total: 1, done: 0, failed: 0, approval: false, why: "", finished: false } });
  }
  if (name === "freewill_prefs") {
    const cur = readPrefs(), set = args.set && typeof args.set === "object" ? args.set : {}, clear = Array.isArray(args.clear) ? args.clear.map(String) : [];
    if (set.workRoot !== undefined) {
      const r = String(set.workRoot || "").trim();
      if (!path.isAbsolute(r)) return fail(`workRoot 는 절대 경로로(예: D:\\작업\\프리윌): ${r || "(비어 있음)"}`);
      try { fs.mkdirSync(r, { recursive: true }); } catch (e) { return fail(`그 자리에 폴더를 못 만듦: ${r} — ${e.message}`); }
      cur.workRoot = path.resolve(r);
    }
    if (set.videoFormat !== undefined) { const f = String(set.videoFormat).toLowerCase(); if (!["mov", "mp4"].includes(f)) return fail("videoFormat 은 mov 또는 mp4"); cur.videoFormat = f; }
    for (const k of clear) delete cur[k];
    const changed = set.workRoot !== undefined || set.videoFormat !== undefined || clear.length;
    if (changed) { fs.mkdirSync(STATE, { recursive: true }); writeAtomic(prefsFile(), JSON.stringify(cur, null, 1)); }
    const lines = Object.keys(PREF_KEYS).map((k) => `${PREF_KEYS[k]}: ${cur[k] ?? "(저장 안 됨 — 새 작업 때 묻는다)"}`);
    return text(`${changed ? "저장함" : "지금 취향"}\n${lines.join("\n")}`, { structuredContent: { prefs: cur, saved: !!changed } });
  }
  if (name === "freewill_works") {
    const docs = await docsDir(), seen = new Set(), list = [];
    const add = (w) => { if (!w || !isWork(w)) return; const p = path.resolve(w), k = p.toLowerCase(); if (seen.has(k)) return; seen.add(k); list.push(p); };
    add(G.work); add(readJson(path.join(STATE, "last.json")).work); add(findWork(process.cwd()));
    for (const w of [...worksUnder(workRootOf(docs)), ...worksUnder(path.join(docs, "프리윌 작업")), ...worksUnder(process.cwd())]) add(w);
    list.sort((a, b) => resultsAt(b) - resultsAt(a));
    const n = Math.min(20, Math.max(1, Math.round(Number(args.limit) || 8)));
    const when = (ms) => (ms ? new Date(ms).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "결과 없음");
    const works = list.slice(0, n).map((w) => {
      const rows = tsvRows(w), cnt = (re) => rows.filter((r) => re.test(String(r["파일"] || ""))).length, at = resultsAt(w);   // 확장자로 센다 — 에셋(01_assets)도 이미지 · 영상이다(12/6 실물: 인물 시트 163개가 이미지 0 으로 나옴)
      return { name: path.basename(w), work: w, results: rows.length, images: cnt(/\.(jpe?g|png|webp|gif|bmp|tiff?)$/i), videos: cnt(/\.(mp4|mov|webm|m4v|avi|mkv)$/i), last: at ? new Date(at).toISOString() : null, current: !!G.work && path.resolve(G.work) === w };
    });
    const sc = { works, shown: works.length, total: list.length, next: { tool: "freewill_board", args: { work: "<고른 작업의 work>" }, say: "말한 작업이 분명하면 바로 띄우고, 아니면 이름 · 날짜로 골라 달라고(경로는 보이지 않는다)" } };
    const lines = works.map((w, i) => `${i + 1}. ${w.name} — 결과 ${w.results}개(이미지 ${w.images} · 영상 ${w.videos}) · 마지막 ${when(w.last ? Date.parse(w.last) : 0)}${w.current ? " · 지금 대화의 작업" : ""}`);
    return text(`${works.length ? `최근 작업 ${works.length}개${list.length > works.length ? `(모두 ${list.length}개 중)` : ""}\n${lines.join("\n")}` : "작업 폴더를 못 찾음 — 사용자에게 작업 폴더를 묻는다"}`, { structuredContent: sc });
  }
  if (name === "freewill_choose") {
    const qs = (Array.isArray(args.questions) ? args.questions : []).filter((q) => q && String(q.title || "").trim() && Array.isArray(q.options) && q.options.filter((o) => String(o ?? "").trim()).length >= 2).slice(0, 4)
      .map((q) => ({ title: String(q.title), options: q.options.map((o) => String(o ?? "").trim()).filter(Boolean).slice(0, 6), ...(q.default ? { default: String(q.default) } : {}), ...(q.multi ? { multi: true } : {}) }));
    if (!qs.length) return fail("questions 는 1~4개 — 질문마다 title 과 options(2~6개)");
    const choice = { message: String(args.message || "").slice(0, 4000), questions: qs, ...(String(args.note || "").trim() ? { note: String(args.note).trim() } : {}) };
    await freshUi(3000); const ui = app();
    return text(`선택 카드를 띄웠다(버튼) — 사용자가 고르면 답이 이 대화에 글로 온다(예: "${qs[0].options[0]}"). 이 턴은 여기서 끝내고 기다린다 — 같은 질문을 글 · 번호로 다시 묻지 않는다.`,
      { structuredContent: { choice }, _meta: { "freewill/ui": ui.ver, "freewill/app": ui } });
  }
  if (name === "freewill_board") {
    // 작업 폴더가 아닌 폴더(12/6 시나리오 QA — GPT 가 대화 폴더(cwd)를 work 로 넣어 오류)면: 그 아래 작업이 하나면 그것, 아니면 work 를 안 준 것처럼
    let given = args.work, notWork = false;
    if (given && !findWork(given) && fs.existsSync(String(given)) && fs.statSync(String(given)).isDirectory()) { const u = worksUnder(String(given)); given = u.length === 1 ? u[0] : ""; notWork = true; }
    const w = given ? useWork(given) : guessWork(); if (w.error) return fail(w.error);
    const guess = w.guessed || notWork ? `(${notWork ? "준 폴더가 작업 폴더가 아니라" : "work 를 안 줘서"} ${w.guessed ? "결과가 가장 최근에 들어온 작업" : "그 아래 작업"}을 띄움: ${path.basename(G.work)} — 이 대화에서 결과를 받은 작업이 아니면 freewill_board(work=<그 작업 폴더>)로 다시 띄운다)` : "";
    return showBoard(guess, {}, args);
  }
  return otherTool(name, args);
}
// 이 작업(G.work)의 보드 — freewill_board 는 보드, freewill_send · freewill_final 은 opts.card(상태 요약 — 12/6 부터 화면 없는 도구라 모델에게만, 옛 대화에 남은 화면은 진행 카드로 그림).
// 카드도 보드 데이터는 실어 둔다(진단 · 시험) — 그림(썸네일 · 미리보기)만 안 싣고, '보드 띄웠음'으로 세지 않는다
async function showBoard(lead, extraSC, args = {}, opts = {}) {
  {
    const all = !!args.all || (Array.isArray(args.ids) && args.ids.length > 0);   // 지난 회차까지(사용자가 말할 때) · 집어 본 테이크
    let d; try { d = await data(G.work, { all }); } catch (e) { return fail(String(e.message || e)); }
    if (args.scene) { const want = new Set(String(args.scene).split(/[,\s]+/).filter(Boolean).map((s) => s.toUpperCase())); d.takes = d.takes.filter((t) => want.has(String(t.scene).toUpperCase())); }
    if (Array.isArray(args.ids) && args.ids.length) { const want = new Set(args.ids.map(String)); d.takes = d.takes.filter((t) => want.has(String(t.id))); }   // 이 테이크들만(12/6)
    const uiReady = freshUi(3000);
    // 가볍게(12/3): 대화 기록에 실리는 이 결과엔 썸네일만. 미리보기 영상 · 큰 그림은 화면이 뜬 뒤 board_heavy 로 따로 받는다(기록에 안 남음).
    // 보드 하나가 1.2MB(영상 11개 기준, 80% 가 미리보기)였다. 화면이 그걸 할 줄 알 때(6단계 화면)만 — 아니면 예전처럼 다 싣는다.
    // 12/8 사용자 "화질이 왜 이래" — 실제 Claude 화면은 서버 도구를 못 불러(기록상 34번 모두 0회) 가볍게면 큰 그림이 영영 안 와 썸네일(480px)이 늘어나 보였다.
    // 그래서 가볍게는 이 대화의 화면이 도구를 부를 수 있음이 확인됐을 때만(board_heavy · board_media · board_data 가 한 번이라도 옴)
    const light = !isCodex() && !!G.appCalls && levelOf(readUi().js) >= 6;
    const { thumbs, previews, originals = [], originalHow = {} } = opts.card ? { thumbs: {}, previews: {} } : await boardMedia(d, !light, { single: Array.isArray(args.ids) && args.ids.length === 1 });
    if (!opts.card) markShown();   // 훅(대답 끝낼 때 검사)이 '보드 띄웠음'으로 본다
    await uiReady; const ui = app(); note(`${opts.card ? "진행 카드" : "보드 화면"} ${ui.ver}(${ui.from})${light ? " · 가볍게" : ""}`);
    const s = summary(d);
    // 보내기 · 본편(opts.card) 결과는 가볍게(12/6 타사 비교 검수 — 힉스필드 기다리기 응답은 필요한 칸만 약 3KB): 모델이 읽는 칸엔 상태 · 다음 도구만 —
    // 보드 요약 · 브라우저 주소(열쇠 포함) · 보드용 안내문은 보드(freewill_board) 결과에만. _meta 엔 화면 코드만(옛 대화에 남은 화면이 진행 카드를 그리게), 보드 데이터 · 그림은 안 실음
    if (opts.card) return text(`${lead ? `${lead}\n` : ""}이 도구는 화면을 띄우지 않는다 — 결과 보드는 다 끝난 뒤 freewill_board 로 한 번.`, {
      structuredContent: { work: G.work, round: d.round, ...extraSC, card: opts.card.kind, sendCard: opts.card },
      _meta: { "freewill/ui": ui.ver, "freewill/app": ui } });
    return text(`${lead ? `${lead}
` : ""}${s}. 사용자가 보드에서 고르고 '채팅으로 보내기'를 누르면 결과가 이 대화로 온다(그때 freewill_board_apply).`, {
      // page = 브라우저에서 혼자 여는 같은 보드(12/4 CLI QA — 화면 없는 CLI 에서 Codex · Claude 둘 다 server(그림 받는 앞머리, 페이지 아님 → 404)를 '보드 주소'로 줬다)
      structuredContent: { summary: s, work: G.work, round: d.round, ...(all ? { all: true } : {}), server: origin(), page: `${origin()}/board.html?work=${encodeURIComponent(G.work)}`, ...extraSC,
        ifNoBoard: "화면(보드)이 안 보이는 환경(CLI 등)이면 요약을 글로 알리고 page 주소를 준다 — 브라우저에서 같은 보드가 열리고, 거기서 고른 뒤 '채팅으로 보내기'를 누르면 글이 복사되니 이 대화에 붙여 넣으라고(server 는 그림 받는 주소라 열어도 안 보임)" },
      _meta: { "freewill/board": d, "freewill/thumbs": thumbs, "freewill/previews": previews, "freewill/originals": originals, "freewill/originalHow": originalHow, "freewill/ui": ui.ver, "freewill/app": ui, ...(light ? { "freewill/lazy": true } : {}) } });
  }
}
async function otherTool(name, args) {   // 보드 · 보내기 밖의 도구들
  if (name === "freewill_board_apply") {
    if (args.work) { const w = useWork(args.work); if (w.error) return fail(w.error); } else if (useWork().error) return fail("작업 폴더를 모름 — work 를 준다");
    let r; try { r = await apply(args.text, !!args.force); } catch (e) { return fail(String(e.message || e)); }
    if (r.error) return fail(r.error);
    const tail = [r.miss?.length ? `못 찾은 줄 ${r.miss.length}: ${r.miss.slice(0, 5).join(" / ")}` : "", r.dup?.length ? `이름이 겹쳐 건너뜀 ${r.dup.length}: ${r.dup.slice(0, 5).join(" / ")} — 어느 테이크인지 짐작해서 정하지 말 것. 사용자에게 보드를 다시 띄워(이제 이름이 구별됨) 다시 보내 달라고 한다` : "",
      r.dropped?.length ? `버림(메모 없는 NG) ${r.dropped.length}개: ${r.dropped.slice(0, 6).join(" · ")} — 묻지 않고 끝` : "",
      r.said?.length ? `사용자가 덧붙인 말: "${r.said.join(" / ")}" — 검수 줄이 아니라 사용자 말이다. 반영과 별도로 이 말에 답한다(묻는 말이면 답하고, 시키는 일이면 한다)` : "",
      r.remake?.length ? `다시 만들 것 ${r.remake.length}개 — 사용자가 NG · KEEP 에 고칠 점을 적어 보냈다. 보낸 것 자체가 다시 만들기 승인이니 묻지 말고 바로 만든다:\n` +
        r.remake.map((m) => `  - ${m.take}(${m.pick}) "${m.memo}" — 작업 ${m.job}${m.record ? ` · 보낸 기록 ${m.record}` : ""} · 폴더 ${m.folder}` +
          (m.sentJobs ? `\n    보낸 값(이 작업만 — 파일을 찾지 않는다. prompt 만 메모대로 고쳐 freewill_estimate(app="${m.app}", jobs=아래) → freewill_send(app, quote)): ${JSON.stringify(m.sentJobs)}` : "")).join("\n") +
        "\n  그 작업의 보낸 기록(jobs.json)과 같은 모델 · 설정 · 탭/과금 · 장수로, 프롬프트에 메모만 반영해 보낸다(확인 카드 생략). 과금이 비었거나 메모대로 하려면 설정 · 모델을 바꿔야 할 때만 묻는다. 메모가 고칠 점이 아니라 그냥 남긴 말이면 만들지 않는다." : "", r.stale ? "참고: 지난 회차 보드에서 보낸 글 — 바뀐 것만 반영됨" : ""].filter(Boolean).join("\n");
    return text(`${r.ok ? "반영함" : "반영 실패"} — ${r.n}개\n${r.text}${tail ? `\n${tail}` : ""}`, { structuredContent: { ok: r.ok, n: r.n, remake: r.remake, dropped: r.dropped }, ...(r.ok ? {} : { isError: true }) });
  }
  if (["freewill_board_take", "board_save", "board_open", "board_reveal_take"].includes(name)) {
    if (!G.byId.size) { if (useWork().error) return fail("작업 폴더를 모름"); await data(); }
    const id = String(args.id || "").replace(/^id\s*/, "").trim(), x = G.byId.get(id);
    if (!x) return fail(`모르는 id: ${id} — 보드를 다시 열어 본다`);
    if (name === "freewill_board_take") {
      const p = x.prompt && !x.prompt.why ? x.prompt : null;
      return text([`${x.label} ${x.take} — ${x.status || "미정"}${x.remote ? " · 아직 받지 않음(앱에 있음)" : ""}`, `파일: ${x.remote ? `(받지 않음) ${x.abs}` : x.abs}`,
        p ? `설정: ${[prettyModel(p.model), p.mode, p.ratio, p.duration ? `${p.duration}초` : ""].filter(Boolean).join(" · ")} · 보낸 기록 ${p.file}` : "", p ? `프롬프트:\n${p.text}` : ""].filter(Boolean).join("\n"),
        { structuredContent: { id, key: x.key, path: x.abs, remote: x.remote, task: x.task || undefined, status: x.status } });
    }
    if (name === "board_reveal_take") {   // 받은 파일은 그 파일을 골라 둔 채, 아직 앱에만 있는 영상은 그 컷 폴더(없으면 작업 폴더)
      const dir = path.join(G.work, x.folder), there = !x.remote && fs.existsSync(x.abs);
      const target = there ? x.abs : fs.existsSync(dir) ? dir : G.work;
      if (process.platform === "win32") try { spawn("explorer.exe", there ? [`/select,${target}`] : [target], { detached: true, stdio: "ignore" }).unref(); } catch {}
      else openSystem(there ? path.dirname(target) : target);
      const note2 = there ? "탐색기에서 열었음" : "아직 앱에만 있는 영상 — 그 컷 폴더를 열었음(OK · 보류로 반영하면 여기로 받아짐)";
      return text(note2, { structuredContent: { ok: true, note: note2, path: target } });
    }
    if (name === "board_save") {
      let src; try { src = await originalOf(x); } catch (e) { return fail(String(e.message || e)); }
      if (!src) return fail("원본 없음");
      const r = await saveToDownloads(src, x.file); note(`받기 ${r.path}`);
      return text(`다운로드 폴더에 저장: ${r.name}`, { structuredContent: { saved: true, name: r.name, dir: r.dir } });
    }
    openSystem(`${origin()}/view/${x.video ? `vw/${id}.mp4` : `lg/${id}.jpg`}`);
    return text("이 PC 의 브라우저에서 열었음", { structuredContent: { ok: true } });
  }
  if (name === "freewill_board_auto") {
    const f = path.join(os.homedir(), ".freewill-studio", "settings.json"), on = args.on !== false;
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify({ ...readJson(f), board: on, board_set_at: new Date().toISOString() }, null, 2));
    return text(on ? "결과가 나오면 보드를 늘 띄움(켬)" : "결과가 나와도 보드를 저절로 띄우지 않음(끔) — '보드 띄워 줘'라고 하면 그때만", { structuredContent: { board: on } });
  }
  if (name === "board_reveal") {
    const p = path.join(await downloadsDir(), path.basename(String(args.name || "")));
    if (!fs.existsSync(p)) return fail("파일 없음");
    if (process.platform === "win32") try { spawn("explorer.exe", [`/select,${p}`], { detached: true, stdio: "ignore" }).unref(); } catch {}
    else openSystem(path.dirname(p));
    return text("폴더 열었음", { structuredContent: { ok: true } });
  }
  if (name === "board_pick") { if (useWork().error) return fail("작업 폴더를 모름"); savePicks(args.picks || []); return text(`저장 ${args.picks?.length ?? 0}건`, { structuredContent: { saved: args.picks?.length ?? 0 } }); }
  // 화면이 부를 수 있는 호스트(가볍게를 써도 됨) — 대화(세션)가 있을 때만 남긴다(개발 서버처럼 세션 없는 곳에선 한 탭의 기록이 다른 탭 · 시험에 번지지 않게)
  if (["board_media", "board_heavy", "board_data"].includes(name) && globalThis.__fwSession?.()) G.appCalls = true;
  if (name === "board_media") {
    const x = G.byId.get(String(args.id || "")); if (!x) return fail("모르는 id — 보드를 다시 열어 본다");
    const video = !!x.video;
    let p; try { p = await (video ? fullOf(x) : hiOf(x)); } catch (e) { return fail(`고화질 못 만듦: ${String(e.message || e).slice(0, 120)}`); }
    const size = fs.statSync(p).size; if (size > 24 * 1024 * 1024) return fail("너무 큼 — 미리보기로 봄");
    const u = dataUrl(p, video ? "video/mp4" : "image/jpeg"); if (!u) return fail("못 읽음");
    return text("고화질", { structuredContent: { ok: true, video, bytes: size }, _meta: { "freewill/media": u } });
  }
  if (name === "board_heavy") {   // 화면이 뜬 뒤 몇 개씩 — 미리보기 영상(앞 6초) · 큰 그림. 도구 결과가 대화 기록에 안 남아 기록이 가볍다
    const thumbs = {}, previews = {};
    if (!isCodex()) {
      if (args.work && !G.work) useWork(String(args.work));
      const ids = new Set((Array.isArray(args.ids) ? args.ids : []).slice(0, 12).map(String));
      let takes = (G.allTakes || []).filter((t) => ids.has(t.id));
      if (takes.length < ids.size && G.work) { try { await data(); takes = (G.allTakes || []).filter((t) => ids.has(t.id)); } catch {} }
      const vids = takes.filter((t) => t.kind === "video"), imgs = takes.filter((t) => t.kind === "image" && t.large);
      for (const [t, p] of await withDeadline(vids, (t) => previewOf(G.byId.get(t.id)), 60000)) { const u = dataUrl(p, "video/mp4"); if (u) previews[t.play] = u; }
      for (const [t, p] of await withDeadline(imgs, (t) => safeMedia(t.large), 60000)) { const u = dataUrl(p, "image/jpeg"); if (u) thumbs[t.large] = u; }
    }
    return text(`미리보기 ${Object.keys(previews).length} · 큰 그림 ${Object.keys(thumbs).length}`, { _meta: { "freewill/thumbs": thumbs, "freewill/previews": previews } });
  }
  if (name === "board_data") {
    // 이 보드가 띄운 작업이 아니면(같은 대화에서 다른 작업 보드를 새로 띄움) 바꾸지 않는다 — 옛 보드는 거기서 멈춤
    if (args.work && G.work && path.resolve(String(args.work)) !== path.resolve(G.work)) return text("다른 작업", { structuredContent: { stale: true } });
    if (args.work && !G.work) { const w = useWork(String(args.work)); if (w.error) return fail(w.error); }   // 서버가 새로 켜졌으면 이 보드의 작업으로(마지막 작업으로 짐작하지 않음)
    if (useWork().error) return fail("작업 폴더를 모름");
    const d = await data(G.work, { all: !!args.all }), have = new Set(Array.isArray(args.have) ? args.have : []);
    if (args.round && d.round !== args.round) return text("지난 판", { structuredContent: { stale: true, round: d.round } });   // 이 보드 뒤에 반영(새 판)이 있었음 — 옛 보드는 멈춤
    const fresh = d.takes.filter((t) => !have.has(t.id)).slice(0, 40);
    const media = fresh.length ? await boardMedia({ ...d, takes: fresh }, !args.light) : { thumbs: {}, previews: {} };
    return text("보드 데이터", { structuredContent: { board: d }, _meta: { "freewill/thumbs": media.thumbs, "freewill/previews": media.previews } });
  }
  // 옛 대화가 이 판에 없는 도구를 부름(보드가 업데이트되며 도구가 바뀜 — 12/6) — 오류 대신 할 일을 준다
  return fail(`이 보드 판에 없는 도구: ${name} — 보드가 업데이트되며 도구가 바뀌었다(이 대화의 도구 목록이 옛것). 사용자에게 새 채팅에서 같은 요청을 다시 해 달라고 한다`);
}

// ---------- 리소스(화면이 호스트를 거쳐 읽는 길 — Codex) ----------
export const TEMPLATES = [
  { uriTemplate: "freewill://media/{file}", name: "보드 그림 · 영상", mimeType: "application/octet-stream" },
  { uriTemplate: "freewill://wc/{file}", name: "보드 영상(화면이 직접 푸는 묶음)", mimeType: "application/json" },
  { uriTemplate: "freewill://board/state", name: "보드 상태", mimeType: "application/json" },
];
const b64json = (s) => JSON.parse(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
export async function readResource(uri) {
  uri = String(uri || "");
  if (uri.startsWith(UI)) return [{ ...resource(), uri }];
  if (uri === "freewill://board/state") { if (useWork().error) return null; return [{ uri, mimeType: "application/json", text: JSON.stringify(await data()) }]; }
  let m = /^freewill:\/\/media\/(.+)$/.exec(uri);
  if (m) { const p = await safeMedia(decodeURIComponent(m[1])); return p ? [{ uri, mimeType: MIME[path.extname(p).toLowerCase()] || "application/octet-stream", blob: fs.readFileSync(p).toString("base64") }] : null; }
  m = /^freewill:\/\/wc\/(.+)$/.exec(uri);
  if (m) { const j = await wcPack(decodeURIComponent(m[1])); return j ? [{ uri, mimeType: "application/json", text: j }] : null; }
  m = /^freewill:\/\/report\/([A-Za-z0-9_-]+)$/.exec(uri);   // 보드가 스스로 남기는 진단 한 줄
  if (m) { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "report.jsonl"), JSON.stringify({ at: new Date().toISOString(), client: client(), ...b64json(m[1]) }) + "\n"); } catch {} return [{ uri, mimeType: "application/json", text: "{\"ok\":true}" }]; }
  m = /^freewill:\/\/pick\/([A-Za-z0-9_-]+)$/.exec(uri);   // 도구를 못 부르는 화면의 고르던 것 저장 — 읽기 한 번 = 저장 한 번
  if (m) { if (useWork().error) return null; const picks = b64json(m[1]); savePicks(picks); return [{ uri, mimeType: "application/json", text: JSON.stringify({ saved: picks.length }) }]; }
  return null;
}
export const resource = () => {
  const dom = [host(), `http://localhost:${port()}`];
  return { uri: UI, mimeType: "text/html;profile=mcp-app", text: fs.readFileSync(F("board/board.html"), "utf8"),
    _meta: { ui: { csp: { connectDomains: dom, resourceDomains: dom }, prefersBorder: false },
      "openai/widgetCSP": { connect_domains: dom, resource_domains: dom }, "openai/widgetPrefersBorder": false } };
};

// ---------- 그림 서버(127.0.0.1) — 흉내 호스트 · 전체 길이 보기 · 받기 링크 ----------
const cors = (req) => ({ "Access-Control-Allow-Origin": req.headers.origin || "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range", "Access-Control-Allow-Private-Network": "true", "Cross-Origin-Resource-Policy": "cross-origin", Vary: "Origin" });
function sendFile(req, res, p, extra = {}) {
  const size = fs.statSync(p).size, type = MIME[path.extname(p).toLowerCase()] || "application/octet-stream";
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (m) { const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : size - 1;
    res.writeHead(206, { ...cors(req), ...extra, "Content-Type": type, "Content-Range": `bytes ${a}-${b}/${size}`, "Accept-Ranges": "bytes", "Content-Length": b - a + 1 });
    return fs.createReadStream(p, { start: a, end: b }).pipe(res); }
  res.writeHead(200, { ...cors(req), ...extra, "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" });
  fs.createReadStream(p).pipe(res);
}
const body = async (req) => { let b = ""; for await (const c of req) b += c; return b; };
function sweep() {   // 임시 폴더의 7일 지난 그림 · 영상은 지운다(하루 한 번)
  if (Date.now() - G.swept < 864e5) return; G.swept = Date.now();
  for (const d of ["th", "t2", "lg", "vw", "pv", "rf", "orig"]) { const dir = path.join(CACHE, d); if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); try { if (Date.now() - fs.statSync(p).mtimeMs > 7 * 864e5) fs.unlinkSync(p); } catch {} } }
}
export async function serve(req, res) {
  sweep();
  let u = new URL(req.url, host());
  const pre = `/k/${KEY}`;
  if (u.pathname === pre || u.pathname.startsWith(pre + "/")) {
    u = new URL(u.pathname.slice(pre.length) + u.search, host());
    // 앞머리만 연 주소(옛 결과의 server 를 '보드 주소'로 받은 사람 — 12/4 CLI QA) → 브라우저 보드로
    if (u.pathname === "/") { res.writeHead(302, { Location: `${pre}/board.html${G.work ? `?work=${encodeURIComponent(G.work)}` : ""}` }); return res.end(); }
  } else if (!DEVSIM) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("없는 주소"); }
  G.hits.push({ at: Date.now(), m: req.method, p: u.pathname, origin: req.headers.origin || "" }); if (G.hits.length > 300) G.hits.shift();
  if (req.method === "OPTIONS") { res.writeHead(204, cors(req)); return res.end(); }
  const json = (o, s = 200) => { res.writeHead(s, { ...cors(req), "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(o)); };
  const page = (f, csp) => { res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "text/html; charset=utf-8", "Cache-Control": "no-cache", ...(csp ? { "Content-Security-Policy": csp } : {}) }); res.end(fs.readFileSync(f, "utf8")); };
  if (u.pathname === "/api/board") { if (u.searchParams.get("work")) useWork(u.searchParams.get("work")); return useWork().error ? json({ error: "작업 폴더를 모름" }, 404) : json(await data()); }
  if (u.pathname === "/api/hits") return json(G.hits.slice(-80));
  const mm = /^\/((?:th|vw|lg|rf|pv)\/[a-z0-9]+\.(?:jpg|mp4))$/.exec(u.pathname);
  if (mm) { const p = await safeMedia(mm[1]); return p ? sendFile(req, res, p) : json({ error: "없음" }, 404); }
  if (u.pathname.startsWith("/dl/")) {   // 받기 링크 — 시스템 브라우저가 이 주소를 연다
    const x = G.byId.get(decodeURIComponent(u.pathname.slice(4))); let p = null; try { p = x && (await originalOf(x)); } catch {}
    return p ? sendFile(req, res, p, { "Content-Disposition": `attachment; filename*=UTF-8''${ENC(x.file)}` }) : json({ error: "원본 없음" }, 404);
  }
  if (u.pathname.startsWith("/view/")) {   // 전체 길이로 보기 — 시스템 브라우저에서 한 장
    const rel = decodeURIComponent(u.pathname.slice(6)); if (!/^(vw|lg)\/[a-z0-9]+\.(mp4|jpg)$/.test(rel)) return json({ error: "없음" }, 404);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(`<!doctype html><meta charset="utf-8"><title>프리윌 보드</title><body style="margin:0;background:#000;display:grid;place-items:center;height:100vh">` +
      (rel.endsWith(".mp4") ? `<video src="/${rel}" controls autoplay style="max-width:100%;max-height:100vh"></video>` : `<img src="/${rel}" style="max-width:100%;max-height:100vh">`));
  }
  if (u.pathname === "/api/pick" && req.method === "POST") { const r = await callTool("board_pick", JSON.parse((await body(req)) || "{}")); return json(r.structuredContent || {}); }
  if (u.pathname === "/api/report" && req.method === "POST") { try { fs.appendFileSync(path.join(STATE, "report.jsonl"), (await body(req)).replace(/\n/g, " ") + "\n"); } catch {} return json({ ok: true }); }
  if (u.pathname === "/board.html") return page(F("board/board.html"));
  if (u.pathname === "/api/app") return json(app());   // 브라우저에서 혼자 연 보드가 화면 코드를 받는 길(열쇠 앞머리 뒤 — 12/3 '브라우저에서 크게')
  // 흉내 호스트(개발 · 자동 점검용) — ?codex=1 이면 Codex 처럼 영상 blob 을 막는 CSP, nodirect 면 이 PC 주소까지 막음
  if (!DEVSIM && /^\/(?:board-codex\.html|sim|qa\.js|api\/qa|sim\/read|sim\/call|api\/hits)$/.test(u.pathname)) return json({ error: "없는 주소" }, 404);
  if (u.pathname === "/board-codex.html") return page(F("board/board.html"), u.searchParams.has("nodirect") ? "media-src 'none'; img-src data:; connect-src 'none'" : `media-src ${host()}`);
  if (u.pathname === "/sim") return page(path.join(HERE, "dev", "host-sim.html"));
  if (u.pathname === "/qa.js") return page(path.join(HERE, "dev", "qa.js"));
  if (u.pathname === "/api/qa" && req.method === "POST") { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(path.join(STATE, "qa-result.json"), await body(req)); return json({ ok: true }); }
  if (u.pathname === "/sim/read" && req.method === "POST") { const c = await readResource(JSON.parse((await body(req)) || "{}").uri); return c ? json({ contents: c }) : json({ error: "없는 리소스" }, 404); }
  if (u.pathname === "/sim/call" && req.method === "POST") { const { name, arguments: a } = JSON.parse((await body(req)) || "{}"); return json(await callTool(name, a)); }
  json({ error: "없는 주소" }, 404);
}

// 12/4 업데이트 퍼짐 시험(GPT 새 채팅에서 판 정보가 바뀌는지) — 기능 변화 없음
