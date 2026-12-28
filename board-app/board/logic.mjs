// 프리윌 도구 서버(설치 이름은 예전대로 freewill-board)의 실제 동작 — 껍데기(daemon.mjs · server.mjs)가 새 대화마다 서명된 새 판을 받아 부른다.
// 단계 도구: 앱 상태 → 모델 → 확인(돈 안 듦) → 보내기 → 기다리기 · 본편 · 앱 명령 · 과금 · 취향 · 지난 작업 · 선택 카드 · 검수 페이지 열기.
// 12/8 — 채팅 안 결과 보드(화면)는 뺐다(사용자 "이미지 · 영상 많이 뽑는 사람이 쓰면 오류가 잦다 — 로컬의 한계 · 보드 보여 주는 건 빼자").
//   그 판(보드 화면 · 그림 서버 · 반영)은 깃허브 archive/board-mcp 가지에 그대로 — 나중에 서버 MCP 를 쓸 때 다시. 화면(ui://freewill/board.html)은 선택 카드만 쓴다.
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
// 대화마다 뜨는 옛 서버엔 그게 없어 한 벌(SHARED)을 쓴다. 기록은 서버 하나에 한 벌.
const SHARED = (globalThis.__fw ||= { work: "", model: null, modelAt: 0, byId: new Map(), refs: new Map(), inflight: new Map(), slots: 0, queue: [], hits: [], swept: 0 });
const PER = new Set(["work", "model", "modelAt", "allTakes", "autoWork", "quotes", "appCalls", "guideRead", "guidePlan"]);   // guideRead · guidePlan = 이 대화에 이미 준 쓰는 법 절(12/25, 요구 R42)   // appCalls = 이 대화의 화면이 서버 도구를 부를 수 있음이 확인됨(12/8)   // quotes = 이 대화의 견적 번호(12/6)   // autoWork = 이 대화에서 freewill_send 가 만든 기본 작업 폴더   // allTakes = 반영이 찾는 그 작업의 테이크 전부(대화마다 작업이 다르니 따로)
const sess = () => { try { return globalThis.__fwSession?.() || SHARED; } catch { return SHARED; } };
const G = new Proxy(SHARED, { get: (t, k) => (PER.has(k) ? sess()[k] : t[k]), set: (t, k, v) => { (PER.has(k) ? sess() : t)[k] = v; return true; } });

export const note = (s) => { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "mcp.log"), `${new Date().toISOString().slice(0, 19)} ${s}\n`); } catch {} };
const readJson = (p, d = {}) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const sha = (s, n = 12) => crypto.createHash("sha1").update(String(s)).digest("hex").slice(0, n);
export const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".mov": "video/quicktime",
  ".m4v": "video/mp4", ".webm": "video/webm", ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript; charset=utf-8" };
// ---------- 채팅 안 화면(지금은 선택 카드뿐 — 12/8 보드는 뺌)은 우리가 내려준다(힉스필드 같은 원격 MCP 처럼) — 고치면 다음 카드부터 바로 ----------
// 받는 것은 화면 코드(app.js · app.css) 둘뿐이고, 이 PC 에서 실행하지 않는다 — 글자로 실어 보내면 호스트의 막힌 칸(iframe) 안에서만 돈다.
// 화면이 서버보다 새 기능을 요구하면(level) 들어 있는 화면을 쓴다.
// 못 받으면(오프라인 등) 받아 둔 화면 → 플러그인에 든 화면. 개발 중인 저장소에서 띄우면(.git 있음) 받지 않고 이 폴더 화면.
export const SERVER_LEVEL = 6;   // 화면이 기대하는 서버 기능 단계 — 서버에 화면이 쓰는 새 도구 · 데이터가 생기면 올리고, app.js 첫 줄 level 도 같이
const UI_RAW = (process.env.FREEWILL_LIVE_TEST === "1" && process.env.FREEWILL_UI_RAW) || "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/board-app/board/";   // 시험 모드에서만 가짜 주소(live.mjs 와 같은 방식)
const UI_LIVE = path.join(STATE, "live-ui");
const DEV_CHECKOUT = fs.existsSync(path.join(HERE, "..", "..", ".git")) || process.env.FREEWILL_BOARD_LIVE === "0";
const levelOf = (js) => Number((/board-app level (\d+)/.exec(String(js).slice(0, 300)) || [])[1] || 1);
export async function pullUi() {   // 내보냄 — 시험(tools/live-test.mjs)이 짝 맞추기를 본다
  // 5분 단위 꼬리표(?v=) — 같은 5분 안엔 사무실 여러 PC 가 한 사본을 나눠 받아 깃허브에 거의 안 닿고, 깃허브 CDN 이 옛 사본을 오래 붙들어도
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
async function freshUi(wait = 0) {   // 5분에 한 번까지 — 카드를 띄울 때 최대 wait ms 기다린다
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

// ---------- 설치 이름 바꾸기(12/21, 요구 R32) ----------
// 사용자 12/21 "보드가 아직도 잇다잖아" — 채팅의 도구 줄에 'freewill-board: freewill wait' 처럼 옛 설치 이름이 보였다(보드 화면은 12/8 에 뺐다).
// 이름은 Claude · Codex 설정에 들어 있어 예전엔 '다시 깔아야' 바뀌었다 → 공유 서버가 새 판을 처음 불러올 때 뒤에서 한 번 스스로 고친다(다시 깔 일 없음):
//   Claude Code 사용자 범위 freewill-board → freewill-tools(claude mcp add 먼저 · 그다음 remove — 늘 하나는 붙어 있게) · 새 대화부터
//   Codex config.toml [mcp_servers.freewill_board(.…)] → [mcp_servers.freewill_tools(.…)] 표 이름만(머리글 · 시간 · 도구 승인 그대로) · GPT 앱을 다시 켤 때부터
//   '늘 허용' 규칙(mcp__freewill-board…)은 같은 규칙을 새 이름으로 하나씩 더 둔다(다시 묻지 않게 — 사용자 설정 · 프로젝트의 settings.local.json 만, 저장소에 올라가는 settings.json 은 안 건드림)
// 서버는 이름과 상관없이 같은 주소 · 열쇠라 옛 이름을 쥔 대화 · 앱도 그대로 돈다. 'freewill' 은 플러그인의 원격 커넥터 이름이라 피했다.
// 옛 껍데기는 포트를 옮길 때 옛 이름으로 다시 등록한다 — 그래도 다음 판 불러올 때 여기서 다시 고친다(새 껍데기는 upgradeShell 로 퍼진 뒤 새 이름으로 등록).
export const INSTALL_NAME = { claude: "freewill-tools", codex: "freewill_tools", oldClaude: "freewill-board", oldCodex: "freewill_board" };
// Codex 설정 글에서 옛 표(하위 표까지)의 이름만 바꾼다. 새 이름 표가 이미 있으면 옛 표를 뺀다. 줄 끝(CRLF/LF)은 그대로
export function renameCodexToml(text, from = INSTALL_NAME.oldCodex, to = INSTALL_NAME.codex) {
  const t = String(text || ""), nl = t.includes("\r\n") ? "\r\n" : "\n", lines = t.split(/\r?\n/);
  const head = (n) => new RegExp(`^\\s*\\[\\s*mcp_servers\\s*\\.\\s*(?:"${n}"|${n})\\s*((?:\\.[^\\]]*)?)\\]\\s*(?:#.*)?$`);
  const OLD = head(from), NEW = head(to);
  if (!lines.some((l) => OLD.test(l))) return { text: t, changed: false, removed: false };
  const removed = lines.some((l) => NEW.test(l)), out = []; let drop = false;
  for (const l of lines) {
    if (/^\s*\[/.test(l)) {   // 표 머리 — 옛 표면 이름을 바꾸거나(새 표가 있으면) 그 표를 통째로 뺀다
      const m = OLD.exec(l);
      if (m) { drop = removed; if (!removed) out.push(`[mcp_servers.${to}${m[1].replace(/\s+/g, "")}]`); continue; }
      drop = false;
    }
    if (!drop) out.push(l);
  }
  return { text: out.join(nl), changed: true, removed };
}
// Claude 설정의 '늘 허용 · 묻기 · 막기' 규칙에서 옛 이름 규칙마다 새 이름 규칙을 하나씩 더한다(옛 것은 그대로 — 옛 대화용). 더한 개수
export function mapPermissionRules(obj, from = INSTALL_NAME.oldClaude, to = INSTALL_NAME.claude) {
  const p = obj?.permissions; if (!p || typeof p !== "object") return 0;
  let n = 0;
  for (const k of ["allow", "ask", "deny"]) {
    const a = p[k]; if (!Array.isArray(a)) continue;
    for (const r of [...a]) {
      if (typeof r !== "string" || !(r === `mcp__${from}` || r.startsWith(`mcp__${from}__`))) continue;
      const nr = `mcp__${to}${r.slice(`mcp__${from}`.length)}`;
      if (!a.includes(nr)) { a.push(nr); n++; }
    }
  }
  return n;
}
function findClaudeExe(env = process.env) {   // daemon.mjs findClaude 와 같은 자리들
  const onPath = (exe) => { for (const d of (env.PATH || "").split(path.delimiter)) { const p = d && path.join(d, exe); if (p && fs.existsSync(p)) return p; } return ""; };
  if (process.platform !== "win32") return onPath("claude");
  const L = env.LOCALAPPDATA || "", A = env.APPDATA || "", out = [];
  const step = (dir, segs) => {
    if (!segs.length) { if (fs.existsSync(dir)) out.push(dir); return; }
    const [s, ...rest] = segs; if (s !== "*") return step(path.join(dir, s), rest);
    let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) if (e.isDirectory()) step(path.join(dir, e.name), rest);
  };
  for (const [base, ...segs] of [[path.join(L, "Claude-Data"), "*", "claude-code", "*", "*", "claude.exe"], [path.join(L, "Claude-Data"), "*", "claude-code", "*", "claude.exe"],
    [path.join(A, "Claude", "claude-code"), "*", "*", "claude.exe"], [path.join(A, "Claude", "claude-code"), "*", "claude.exe"]]) step(base, segs);
  return onPath("claude.exe") || out.sort((a, b) => { try { return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs; } catch { return 0; } })[0] || "";
}
const runExe = (exe, args, ms = 60000) => new Promise((ok) => {   // 공유 서버를 멈추지 않게 비동기
  let p, out = ""; try { p = spawn(exe, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { return ok({ code: -1, out: String(e.message || e) }); }
  const t = setTimeout(() => { try { p.kill(); } catch {} }, ms); t.unref?.();
  p.stdout.on("data", (c) => (out += c)); p.stderr.on("data", (c) => (out += c));
  p.on("close", (code) => { clearTimeout(t); ok({ code, out: out.trim() }); }); p.on("error", (e) => { clearTimeout(t); ok({ code: -1, out: String(e.message || e) }); });
});
// 바꾸기 — 시험은 home · env · run · claudeExe 를 넣어 가짜 홈에서만 돈다(R16). 결과는 { claude, codex, rules }
export async function renameInstall(o = {}) {
  const N = INSTALL_NAME, home = o.home || os.homedir(), env = o.env || process.env, run = o.run || runExe;
  const conf = readJson(path.join(home, ".freewill-studio", "board", "daemon.json"), {});
  const port = o.port || conf.port, res = {};
  // Claude — 설정 파일은 Claude 가 늘 다시 쓰므로 직접 고치지 않고 claude 명령으로(껍데기 등록과 같은 길)
  const cj = path.join(env.CLAUDE_CONFIG_DIR || home, ".claude.json"), servers = () => readJson(cj, {}).mcpServers || {};
  let s = servers();
  if (s[N.oldClaude]) {
    const token = conf.token || s[N.oldClaude]?.headers?.["X-Freewill-Board"] || "";
    const exe = o.claudeExe ?? findClaudeExe(env);
    if (!exe) res.claude = "claude 실행 파일 없음 — 그대로";
    else if (!port || !token) res.claude = "포트 · 열쇠를 모름 — 그대로";
    else {
      if (s[N.claude]) await run(exe, ["mcp", "remove", "-s", "user", N.claude]);
      const a = await run(exe, ["mcp", "add", "-s", "user", "--transport", "http", N.claude, `http://127.0.0.1:${port}/mcp`, "-H", `X-Freewill-Board: ${token}`]);
      if (a.code !== 0) res.claude = `새 이름 등록 실패(그대로): ${String(a.out).slice(0, 160)}`;
      else { await run(exe, ["mcp", "remove", "-s", "user", N.oldClaude]); s = servers(); res.claude = s[N.claude] && !s[N.oldClaude] ? "바꿈" : `확인 안 됨(새 ${!!s[N.claude]} · 옛 ${!!s[N.oldClaude]})`; }
    }
  } else res.claude = s[N.claude] ? "이미 새 이름" : "등록 없음";
  // '늘 허용' 규칙 — 사용자 설정 + 이 PC 프로젝트들의 settings.local.json(옛 이름 규칙이 든 파일만)
  let rules = 0;
  const projects = Object.keys(readJson(cj, {}).projects || {});
  const files = [path.join(env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"), "settings.json"), path.join(env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"), "settings.local.json"),
    ...projects.map((p) => path.join(p, ".claude", "settings.local.json"))];
  for (const f of [...new Set(files)]) {
    try {
      const raw = fs.readFileSync(f, "utf8"); if (!raw.includes(`mcp__${N.oldClaude}`)) continue;
      const j = JSON.parse(raw), n = mapPermissionRules(j); if (!n) continue;
      writeAtomic(f, JSON.stringify(j, null, 2) + (raw.endsWith("\n") ? "\n" : "")); rules += n;
    } catch {}
  }
  res.rules = rules;
  // Codex — 표 이름만 바꾼다(백업 남김)
  const cfg = path.join(env.CODEX_HOME || path.join(home, ".codex"), "config.toml");
  try {
    const t = fs.existsSync(cfg) ? fs.readFileSync(cfg, "utf8") : "", r = renameCodexToml(t);
    if (!r.changed) res.codex = t.includes(`[mcp_servers.${N.codex}]`) ? "이미 새 이름" : "등록 없음";
    else {
      const bak = `${cfg}.bak-rename-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;
      if (!fs.existsSync(bak)) fs.copyFileSync(cfg, bak);
      writeAtomic(cfg, r.text); res.codex = r.removed ? "옛 표 뺌(새 이름이 이미 있음)" : "바꿈(GPT 앱을 다시 켤 때부터)";
    }
  } catch (e) { res.codex = `실패(그대로): ${e.message || e}`; }
  return res;
}
// 열린 대화가 도구를 쓰는 중엔 바꾸지 않는다 — 다른 프로그램이 설정을 바꿨을 때 Claude 가 열린 대화의 서버를 다시 맞추는지 공식 문서에 없어서(12/21 확인),
// 기다리기(freewill_wait) 도중인 대화가 도구를 잃지 않게: 이 PC 의 모든 대화가 15분 넘게 조용할 때만. 대화 상태는 판이 달라도 껍데기의 __fwSession 을 거치니
// 그 길목에서 대화들을 모아 두고, 껍데기가 요청마다 적는 seen(마지막 요청 시각)을 본다.
const QUIET = 15 * 60e3;
if (!globalThis.__fwSeenAll && typeof globalThis.__fwSession === "function") {
  const raw = globalThis.__fwSession, seen = new Set();
  globalThis.__fwSeenAll = { seen, since: Date.now() };
  globalThis.__fwSession = () => { const x = raw(); if (x && typeof x === "object") { seen.add(x); if (seen.size > 500) seen.delete(seen.values().next().value); } return x; };
}
export function quietFor(now = Date.now(), act = globalThis.__fwSeenAll, ms = QUIET) {
  if (!act || now - (act.since || now) < ms) return false;   // 모으기 시작한 뒤 15분은 지나야(그 전에 쓰던 대화를 못 봤을 수 있음)
  for (const x of act.seen) if (now - (x.seen || 0) < ms) return false;
  return true;
}
// 공유 서버(설치 자리)에서만 · 5분마다 보고 조용할 때 한 번 · 다 바뀌면 그만 봄 · 실패하면 6시간 쉼. 시험 · 개발 저장소 · 대화마다 뜨는 옛 서버에선 안 돈다
export function renameGuard() {
  if (DEV_CHECKOUT || DEVSIM || process.env.FREEWILL_LIVE_TEST === "1" || process.env.FREEWILL_DAEMON_NOREG === "1" || process.env.FREEWILL_DAEMON_HOME) return "건너뜀";
  if (srvInfo()?.shared !== true) return "공유 서버 아님";
  if (path.resolve(HERE).toLowerCase() !== path.join(os.homedir(), ".freewill-studio", "board-app", "board").toLowerCase()) return "설치 자리 아님";
  const st = readJson(path.join(STATE, "rename.json"), {});
  if (st.fail && Date.now() - (st.at || 0) < 6 * 3600e3) return "방금 실패 — 쉼";
  return "";
}
async function renameOnce() {
  if (renameGuard()) return;
  if (!quietFor()) return;   // 다음 5분에 다시
  const res = await renameInstall({ port: globalThis.__fwPort });
  const fail = /실패|확인 안 됨|모름|없음 —/.test(`${res.claude} ${res.codex}`);
  try { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(path.join(STATE, "rename.json"), JSON.stringify({ at: Date.now(), fail, ...res })); } catch {}
  const idle = (v) => /^(등록 없음|이미 새 이름)$/.test(v);
  if (!idle(res.claude) || !idle(res.codex) || res.rules) note(`설치 이름 → ${INSTALL_NAME.claude}: Claude ${res.claude} · Codex ${res.codex} · 허용 규칙 ${res.rules}개 더함`);
  if (!fail && globalThis.__fwRenameTimer) { clearInterval(globalThis.__fwRenameTimer); globalThis.__fwRenameTimer = null; }   // 다 됐으면 그만(서버가 다시 켜지면 다시 한 번 봄 — 옛 껍데기가 포트를 옮기며 옛 이름으로 등록했을 수 있어서)
}
globalThis.__fwRenameRun = renameOnce;   // 가장 새 판의 것을 부른다(판이 여럿 떠도 타이머는 하나)
if (!globalThis.__fwRenameTimer && /^(|방금 실패 — 쉼)$/.test(renameGuard())) { globalThis.__fwRenameTimer = setInterval(() => { globalThis.__fwRenameRun?.().catch((e) => note(`설치 이름 바꾸기 실패: ${e.message || e}`)); }, 5 * 60e3); globalThis.__fwRenameTimer.unref?.(); }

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
  "프리윌 도구 — 이 PC 의 나노바나나(이미지) · 시댄스(영상) 앱으로 만든다. 단계마다 도구 하나: freewill_apps(앱 상태) → freewill_models(모델) → freewill_estimate(확인 · 돈 안 듦) → 확인 카드 → freewill_send(💰) → freewill_wait. 결과마다 '다음 도구'(next)가 온다.",
  "1) 결과는 채팅 안 보드로 띄우지 않는다. 다 되면 몇 개가 어디(작업 폴더 · 앱) 왔는지 · 실패 까닭만 짧게 알리고, 결과는 앱 화면에서 보라고 한 줄 — 고를 것은 나노바나나 즐겨찾기 · 시댄스 카드의 ★(컷 채택)로. 결과를 링크 목록으로 늘어놓지 않는다.",
  "2) 사용자가 결과를 고르기 · 정리 · 저장(OK · 보류 · 탈락 · 프롬프트 북)하려 하면 freewill_review(work) — 검수 페이지를 브라우저에 연다. 결과가 나올 때마다 저절로 열지 않는다(보내기 전에 레퍼런스를 그림으로 보여 줄 때는 연다 — 같은 레퍼런스면 한 번 · 검수 화면 '안 씀'이면 카드에 파일 이름과 why). '지난번 · 다른 작업'인데 작업 폴더를 모르면 freewill_works 로 최근 작업을 보고 고른다.",
  "3) 보내기 · 본편(💰)은 확인 카드에서 사용자가 하라고 한 뒤에만. 이 PC 에 이 도구들이 있으면 보내기 스크립트를 명령으로 직접 돌리지 않는다(스크립트가 막는다).",
  "4) 이 안내가 플러그인 스킬 · 옛 지침 글과 다르면 이 안내가 최신이다(서버는 새 채팅마다 최신 판을 받는다) — 옛 글에 나오는 freewill_board · '결과 보드 띄우기'는 따르지 않는다. 사용자에게 플러그인 업데이트 · 앱 다시 켜기를 시키지 않는다.",
  "5) 사용자가 '앞으로 · 늘' 작업 폴더(둘 자리) · 영상 출력 형식(mov · mp4)을 정하면 freewill_prefs(set) 로 저장한다 — 다른 메모리 · 설정 파일 말고. 새 대화마다 freewill_apps 의 prefs 로 돌아오니 다시 묻지 않는다.",
  "6) 묻는 건 어느 권한이든 앱 자체 질문 창으로 — Claude AskUserQuestion · GPT request_user_input_async(accepted 는 답이 아니다 — 턴을 끝내고, 답이 오면 보낸다). 없을 때만 freewill_ask, 그것도 안 되면 freewill_choose 카드를 띄우고 턴을 끝낸다.",
  "7) 프롬프트는 한 글자도 다시 옮겨 적지 않는다(12/21 — 통째로 다시 적다 한자가 바뀜). 카드에서 바꾼 게 있거나 일부만 다시 만들면 freewill_estimate(base=지난 견적 번호) + 바뀐 칸 · edits(고칠 곳)만. " +
  "견적 결과에 '바뀐 곳'이 오면 확인 카드에 그대로 보여 주고, 사용자가 일부러 바꾼 거라고 할 때만 freewill_send 의 set.changes_ok=true. " +
  "긴 프롬프트(천 자 넘게) · 여러 작업이 같은 프롬프트(2.5 · 2.6 비교 등)면 파일(작업 폴더의 05_prompts\\원문\\<이름>.txt, UTF-8)에 한 번 적고 jobs 의 작업마다 prompt_file(절대 경로) — 도구 호출 안에 같은 프롬프트를 되풀이해 적지 않는다(12/21).",
  "8) 프롬프트를 쓰기 전에, 그리고 일 · 모델 · 모드가 바뀔 때마다 freewill_models(model, guide=\"need\") 로 쓰는 법을 받는다(시댄스는 mode 도) — 이 대화에서 아직 안 준 절만 와서 자주 불러도 느려지지 않는다. 영상이면 처음 한 번 guide=\"quality\" 도. 앞 모델의 틀 · 표기를 새 모델에 옮기지 않는다. " +
  "시작 지침 · 같은 문서를 freewill_guide 로 되풀이해 받지 않는다(12/25).",
  "9) GPT(Codex)만: 답이 4만 바이트를 넘으면 가운데가 '…tokens truncated…' 로 사라진다 — 지침은 하나씩 찍고, '(1/2 부분' 이면 part=2 도. 앱 규칙은 freewill_models(guide=\"app-rules\"), 쓰는 법은 절 번호로 다시.",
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
    : "작업 폴더를 모름 — freewill_works 로 최근 작업을 보고(또는 사용자에게 묻고) 그 작업 폴더 절대 경로를 work 로 준다" };
}
// 결과가 마지막으로 들어온 때(받기 목록 파일의 수정 시각)
const resultsAt = (w) => { for (const f of [path.join(w, "05_prompts", "review", "목록.tsv"), path.join(w, "_검수", "목록.tsv")]) try { return fs.statSync(f).mtimeMs; } catch {} return 0; };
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
// ---------- 보내기(12/3 — 힉스필드 · 매그니픽처럼 단계 도구) ----------
// 보내기 스크립트(받은 판 scripts/send-to-*.mjs — 커넥터가 주는 것과 같은 파일)를 이 서버가 돌린다. 작업 폴더 · 코드 · 씬/컷이 없으면 여기서 채운다
// (문서프리윌 작업날짜_주제). 대화(세션)마다 작업 폴더 · 견적이 따로라 대화 둘 · GPT/Claude 를 같이 써도 안 섞인다.
// 12/8 — 채팅 안 결과 보드는 뺐다(사용자 "이미지 · 영상 많이 뽑는 사람이 쓰면 오류가 잦다 — 로컬의 한계"). 결과는 앱 화면(즐겨찾기 · ★), 고르기 · 저장은 검수 페이지(freewill_review)
const SEND = { nanobanana: "scripts/send-to-nanobanana.mjs", seedance: "scripts/send-to-seedance.mjs" };
const SEND_DIR = (w) => path.join(w, "05_prompts", "review", "보내기");   // 보낸 기록(목록.json) · 진행(<id>.jsonl) · 스크립트 출력(<id>.log)
// 이만큼 지났고 살아 있다는 표시(스크립트가 30초마다 진행 파일의 시각을 새로 한다)도 끊겼으면 '확인 못 함' — 스크립트가 죽은 뒤 그 PID 를 다른 프로그램이 다시 써도
// 영원히 '만드는 중'이 되지 않게(검토 12/3). 표시가 살아 있으면 몇 시간이 지나도 기다리는 중이다 — 전에는 시간만 보고 '안 나갔다(과금 없음)'고 했는데 그 뒤에 나갔다(12/27 넷째)
const MAXAGE = { nanobanana: 75 * 60e3, seedance: 6 * 3600e3 }, BEAT_AGE = 5 * 60e3;
const localStamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-");
const writeAtomic = (f, s) => { const t = `${f}.${process.pid}.${crypto.randomBytes(3).toString("hex")}.tmp`; try { fs.writeFileSync(t, s); fs.renameSync(t, f); } catch (e) { try { fs.rmSync(t, { force: true }); } catch {} throw e; } };   // 같이 읽는 쪽이 반쯤 쓴 파일을 보지 않게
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
// 정해진 문장은 도구가 넣는다(12/27 — 견적이 되돌아온 까닭 가운데 "대사 없음" · "no music" 은 늘 같은 문장이었다). 시댄스 2.5 부터의 새로 만들기만.
// 문구는 seedance-quality 3절 그대로. 사용자가 준 프롬프트(user_format)는 한 글자도 안 건드린다(요구 R33).
// 대사가 없는지는 글만 보고 알 수 없다 — 낱말 목록으로 짐작했더니 "She explains the bouquet" · "on the phone" 에도 들어갔다(12/27 셋째 검토).
// 그래서 쓴 쪽이 작업에 no_dialogue · no_music: true 를 적었을 때만 넣고, 그래도 글에 어긋나는 말이 보이면 안 넣고 그 말을 알려 준다
const SET_LINE = { talk: "No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.",
  quiet: "Environmental sound effects only — the soundtrack is these sounds and silence between them; generate only environmental sounds and action sounds, no BGM. No dialogue, no subtitles.",
  quietTalk: "The soundtrack is these sounds, the spoken lines and silence between them; generate only environmental sounds, action sounds and the spoken lines, no BGM. No subtitles." };
export function setLine(p, { model, mode, lang, audio, noDialogue, noMusic } = {}) {
  const no = (why = "") => ({ line: "", why }), m = /seedance-(\d+)-(\d+)/.exec(String(model || ""));
  if ((!noDialogue && !noMusic) || !p.trim()) return no();
  if (!m || +m[1] < 2 || (+m[1] === 2 && +m[2] < 5) || /^(?:edit|extend)_video$/.test(String(mode || "")) || lang === "ko") return no("시댄스 2.5 부터의 새로 만들기(영어 · 중국어 프롬프트)에만 넣는다");
  const closed = /\bno (dialogue|narration|speech|voice-?over)\b/i.test(p) && /\b(subtitles?|on-screen text|captions?)\b/i.test(p);
  const hush = noMusic && audio !== false && !/\bsoundtrack is these sounds\b/i.test(p);
  if (!hush && (!noDialogue || closed)) return no();   // 이미 적혀 있다
  const talks = /(^|[^@])\{[^}\n]+\}/.test(p);   // {} 는 우리 형식의 대사 표시
  if (noDialogue && talks) return no("{대사} 가 있다");
  if (!noDialogue && !talks) return no("대사가 없으면 no_dialogue 도 적고, 있으면 그 말을 {} 로 적는다");
  // 줄 머리의 공식 단락 이름 · {대사} · '없다'는 말을 뺀 나머지에 어긋나는 말이 없어야 한다
  const rest = p.replace(HEADING, " ").replace(/(^|[^@])\{[^}\n]+\}/g, "$1 ").replace(NONE_OF, " ");
  const partly = hush && p.split(/[.;\n]/).find((c) => NO_MUSIC.test(c) && PARTLY.test(c));   // '음악 없음'이 처음부터 끝까지가 아니다
  if (partly) return no(`"${partly.trim().slice(0, 60)}"`);
  for (const re of [QUOTED, CJK, ON_SCREEN, CARRY, ...(hush ? [MUSIC] : []), ...(noDialogue ? [VOICED] : [SUNG]), ...(noDialogue && !hush ? [MOUTH] : [])]) { const x = re.exec(rest); if (x) return no(`"${x[0].trim().slice(0, 40)}"`); }
  return { line: hush ? (noDialogue ? SET_LINE.quiet : SET_LINE.quietTalk) : SET_LINE.talk, why: "" };
}
const QUOTED = /[【】"“”„«»「」『』][^\n]{0,30}|(?:^|[\s(:])['‘][^'’\n]{2,}['’]/m, CJK = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]+/u;
// 【】 는 화면 글자 표시이기도 하다(【Chapter One】) — 공식 형식(sd25-pe)의 단락 이름만 단락으로 본다
const HEADING = /^[ \t]*【(?:Generation Goal|Editing Goal|Event Script|Reference Asset Roles|Role of the [^】\n]+|Unused Assets|Timeline Inheritance|Subjects and Relationships|Subject Definition[^】\n]*|Scenes?|Props|Characters?|Actions and Sound|Stage \d+|Content to Preserve|Audio Edit Scope|Edit Objects and Scope|Maintain Consistency|Camera|Lighting|Style|Sound|Audio)】/gm;
const CARRY = /\b(?:extend|continu|prolong)\w*\b[^.\n]*\bvideo\b/i;   // 원본의 소리를 이어받는 일
const NO_MUSIC = /\bno (?:background )?music\b|\bno (?:BGM|score|soundtrack)\b/i;
const NONE_WORD = "(?:background |spoken |on-screen |added )*(?:dialogues?|narrations?|speech|voice-?overs?|voices?|vocals?|singing|talking|lyrics|subtitles?|captions?|text|logos?|watermarks?|titles?|music|BGM|score|soundtrack)";
const NONE_OF = new RegExp(`\\b(?:no|without(?: any)?) ${NONE_WORD}(?:(?:,? (?:and|or|nor) |, )(?:no )?${NONE_WORD})*\\b`, "gi");
const SUNG = /\b(?:sing(?:s|ing|er|ers)?|sang|sung|songs?|lyrics?|chant\w*|choirs?|chorus|vocal\w*|raps?|rapping|rapper|hum(?:s|ming)?|lullab\w*|anthem\w*|karaoke|lip-?sync\w*)\b/i;
const VOICED = new RegExp(`${SUNG.source}|\\b(?:say|says|said|saying|ask(?:s|ed|ing)?|answer(?:s|ed|ing)?|repl(?:y|ies|ied|ying)|whisper\\w*|shout\\w*|yell\\w*|scream\\w*|speak\\w*|spoke|spoken|speech|talk\\w*|tell(?:s|ing)?|told|mutter\\w*|murmur\\w*|mumbl\\w*|chat\\w*|convers\\w*|greet\\w*|announc\\w*|narrat\\w*|voice\\w*|VO|dialogues?|monologues?|recit\\w*|exclaim\\w*|cheer\\w*|call(?:s|ed|ing)? (?:out|to|for|over)|pray\\w*|argu\\w*|gossip\\w*|interview\\w*|presenter|host|hosts|reporter|reports|reporting|lectur\\w*|explain\\w*|introduc\\w*|thank\\w*|apologi\\w*|debat\\w*|jok(?:e|es|ing)|vows?|phone call|on the phone|counts? down|podcast\\w*|language|words?|lines?)\\b`, "i");
const ON_SCREEN = /\b(?:titles?|captions?|subtitles?|texts?|typograph\w*|letter(?:s|ing)|logos?|wordmark|slogans?|taglines?|headlines?|overlays?|credits|watermarks?|signs?|signage|signboards?|posters?|billboards?|labels?|banners?|reads|reading|written|writes|writing|end card|title card|brand name|scoreboards?|handwrit\w*|printed|spell(?:s|ed|ing)?)\b/i;
const MOUTH = /\b(?:mouths?|lips?|teeth|tongue|laugh\w*|giggl\w*|grin\w*|yawn\w*|eat(?:s|ing)?|ate|bites?|biting|chew\w*|slurp\w*|exhal\w*|meow\w*|snarl\w*|yelp\w*|whimper\w*|drink\w*|sip\w*|lick\w*|kiss\w*|gasp\w*|cough\w*|sneez\w*|cry|cries|crying|sob\w*|pant(?:s|ing)|blow(?:s|ing)?|whistl\w*|smok(?:es|ing)|bark\w*|roar\w*|growl\w*|howl\w*)\b/i;
const MUSIC = /\b(?:music\w*|score|soundtrack|BGM|melod\w*|theme|tunes?|songs?|piano|accordion|busker\w*|guitars?|cello|violins?|strings|orchestra\w*|drums?|drumbeats?|drumming|beats?|bass|synth\w*|jazz|rock band|band|flute|trumpet|saxophone|harp|choir|instrument\w*|radio|record player|crescendo|swells?)\b/i;
const PARTLY = /\d|\b(?:until|till|for the|first|opening|before|after|at first|during|then|while|when|except|but|only|yet|begin\w*|start\w*|end(?:s|ing)?|intro|outro|second|half|part|shot|scene)\b/i;
// AUDIO 블록이 있으면 그 끝에, 없으면 맨 끝에
const putLine = (p, line) => {
  const L = String(p).replace(/\s+$/, "").split("\n"), a = L.findIndex((l) => /^\s*(?:\*\*)?AUDIO(?:\*\*)?\s*$/.test(l));
  if (a < 0) return [...L, line].join("\n");
  let e = L.findIndex((l, i) => i > a && /^(?:\*\*)?[A-Z][A-Z /&]{2,38}(?:\*\*)?$/.test(l.trim())); if (e < 0) e = L.length;
  while (e > a + 1 && !L[e - 1].trim()) e--;
  return [...L.slice(0, e), line, ...L.slice(e)].join("\n");
};
// jobs.json 내용을 받아 빈 칸을 채운다: 작업 폴더 · 코드 · 이름 · 씬/컷(에셋이 아닌데 둘 다 없으면 S010 의 다음 컷부터 10 단위). 동기(await 없음) —
// 부르는 쪽이 기다릴 것(문서 폴더 · 값표)을 먼저 끝내고 부르므로, 같이 들어온 다른 보내기와 컷 · 목록이 섞이지 않는다.
// fill = 정해진 문장까지(견적만) — 보낼 때 넣으면 카드에서 승인한 것과 다른 글이 나가고, 이미 보낸 것을 다른 작업으로 봐 또 만든다(12/27 검토).
// own = 지난 견적에서 도구가 넣은 문장(이름 → 문장): 프롬프트를 고쳐 대사가 생겼을 수 있으니 빼고 다시 판단한다. 통째로 새로 적은 프롬프트(rewrote)에서는 안 뺀다 — 쓴 쪽이 적은 문장이다
function prepJobs(app, jobs, title, docs, { fill = false, own = {}, rewrote = new Set() } = {}) {
  if (!SEND[app]) return { error: "app 은 \"nanobanana\"(이미지) 또는 \"seedance\"(영상)" };
  if (!fs.existsSync(F(SEND[app]))) return { error: "이 판에 보내기 스크립트가 없음(받는 중이었거나 옛 판) — 아무것도 안 보냄. 사용자에게 새 채팅에서 같은 요청을 다시 해 달라고(새 채팅이면 새 판을 받음). 명령으로 직접 보내지 않는다" };
  if (!jobs || typeof jobs !== "object" || !Array.isArray(jobs.jobs) || !jobs.jobs.length) return { error: "jobs 는 jobs.json 내용 그대로 — { \"defaults\": {…}, \"jobs\": [ { \"name\", \"prompt\", … } ] }, 작업 하나 이상" };
  const j = JSON.parse(JSON.stringify(jobs)), filled = [];
  if (app === "seedance") for (const o of [j.defaults, ...j.jobs]) for (const [a, b] of [["count", "output_count"], ["audio", "generate_audio"]]) if (o && typeof o === "object" && a in o) { if (!(b in o)) { o[b] = o[a]; if (!filled.some((f) => f.startsWith(b))) filled.push(`${b} ← ${a}(시댄스 칸 이름으로)`); } delete o[a]; }
  let work = "";
  if (j.work) {
    if (!path.isAbsolute(String(j.work))) return { error: `work 는 절대 경로로: ${j.work}` };
    work = findWork(j.work) || path.resolve(String(j.work));
    // 없는 절대 경로면 만든다(12/6 GPT 실사용 — "작업 폴더가 없음"에 막혀 셸로 폴더를 만들다 또 오류). 못 만들면 그때 오류
    if (!fs.existsSync(work)) { try { fs.mkdirSync(work, { recursive: true }); filled.push(`작업 폴더를 새로 만듦 ${work}`); } catch (e) { return { error: `작업 폴더를 못 만듦: ${j.work} (${e.code || e.message}) — 비우면 이 도구가 기본 자리에 만든다` }; } }
    fs.mkdirSync(path.join(work, "05_prompts", "review"), { recursive: true });
  } else {
    const had = G.autoWork, name = title || j.title || j.jobs[0]?.name; work = autoWork(name, docs);
    // 같은 대화는 같은 폴더(요구 R14) — 다른 일을 시켰는데 말없이 앞 폴더에 섞이지 않게 알린다(12/25 LLM 시험, 세 대화가 다 걸렸다)
    const fresh = path.join(workRootOf(docs), `${today()}_${slug(name)}`);
    filled.push(`작업 폴더 ${work}${had && work === had && fresh !== work ? `(이 대화의 앞 작업 폴더를 이어 쓴다 — 다른 일이면 jobs.work 에 "${fresh}" 를 적어 다시)` : ""}`);
  }
  j.work = work;
  if (!j.code) { const c = readJson(path.join(work, "05_prompts", "review", "settings.json")).code; j.code = c || "FW"; if (!c) filled.push(`코드 ${j.code}`); }
  const names = new Set();   // 이름이 없거나 겹치면 붙인다(진행 기록 · 카드가 이름으로 맞춰진다)
  j.jobs.forEach((x, i) => { let n = String(x.name || "").trim() || `${app}_${i + 1}`; while (names.has(n)) n = `${n}_${i + 1}`; if (n !== x.name) filled.push(`이름 ${n}`); x.name = n; names.add(n); });
  const lines = {};
  if (app === "seedance") {
    const d = j.defaults || {}, put = new Map(), FLAGS = ["no_dialogue", "no_music"];
    for (const x of j.jobs) {
      const had = Object.hasOwn(own, x.name) ? own[x.name] : "", g = (k) => x[k] ?? d[k];
      const [noDialogue, noMusic] = [g("no_dialogue") ?? (had && had !== SET_LINE.quietTalk), g("no_music") ?? (had && had !== SET_LINE.talk)].map((v) => v === true || v === "true");
      for (const k of FLAGS) delete x[k];   // 도구만 아는 칸 — 앱에 보내는 파일에는 안 적는다
      if (!fill) continue;
      if (had && !rewrote.has(x.name)) x.prompt = String(x.prompt || "").replace(`\n${had}`, "");   // user_format 보다 먼저 — 원치 않아 user_format 을 적었는데 이미 넣은 문장이 남아 그대로 나갔다(12/27 넷째)
      if (x.user_format ?? d.user_format ?? j.user_format) continue;
      const { line, why } = setLine(String(x.prompt || ""), { model: g("model"), mode: g("mode"), lang: g("prompt_language"), audio: g("generate_audio"), noDialogue, noMusic });
      if (line) { x.prompt = putLine(x.prompt, line); lines[x.name] = line; put.set(line, [...(put.get(line) || []), x.name]); }
      else if (why) filled.push(`${x.name}: 정해진 문장을 안 넣음 — ${why}${why.startsWith('"') ? " 와 어긋날 수 있다. 장면에 맞는 말로 직접 적는다" : ""}`);
    }
    for (const k of FLAGS) delete d[k];
    for (const [line, ns] of put) filled.push(`정해진 문장을 프롬프트에 넣음(${ns.slice(0, 5).join(", ")}${ns.length > 5 ? ` 외 ${ns.length - 5}개` : ""}) "${line}" — 확인 카드의 프롬프트에도 보인다. 사용자가 준 프롬프트이거나 원치 않으면 그 작업에 user_format: true`);
  }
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
  return { work, file, jobs: j, filled, lines };
}
// 공식 값 · 추천표(커넥터가 스크립트에 넣는 FREEWILL_CATALOG 와 같은 모양 — sync/catalog-schema.md) — 이 서버가 돌릴 땐 파일로 넘긴다(한 시간 기억)
const RAW_BASE = "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/plugins/freewill-studio/skills/freewill-generate/";
async function catalogFile() {
  const f = path.join(STATE, "catalog.json");
  try { if (Date.now() - fs.statSync(f).mtimeMs < 3600e3) return f; } catch {}
  if (Date.now() - (repoFail.get("catalog") || 0) < 60e3 && fs.existsSync(f)) return f;
  try {
    const get = async (p) => { const r = await fetch(`${RAW_BASE}${p}?v=${Math.floor(Date.now() / 300e3)}`, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };   // 5분 꼬리표 — 위 pullUi 와 같은 까닭
    const [rec, pr] = await Promise.all([get("models.json"), get("official/pricing.json")]);
    const c = { at: new Date().toISOString(), rules: rec.rules || [], recommend: rec.models || {}, pricing: pr.models || {}, pricingUpdated: pr.updated || "", pricingSources: pr.sources || {}, missing: pr.missing || [] };
    fs.mkdirSync(STATE, { recursive: true }); writeAtomic(f, JSON.stringify(c)); repoFail.delete("catalog"); return f;
  } catch { repoFail.set("catalog", Date.now()); return fs.existsSync(f) ? f : ""; }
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
async function estimate(app, jobs, title, o = {}) {
  let baseQ = null, rewrote = null, cuts = new Map();
  // 프롬프트 파일(요구 R34)은 먼저 읽는다 — base 면 바뀐 칸 쪽이라, 지난 견적과 글자가 다르면 아래 대조가 '바뀐 곳'으로 보인다
  const rf = readPromptFiles(jobs); if (rf.error) return rf; jobs = rf.jobs;
  if (o.base) {   // 다시 견적 — 프롬프트는 지난 견적 글자 그대로(요구 R33)
    baseQ = G.quotes?.get(String(o.base)) || savedQuote(String(o.base));
    if (!baseQ || Date.now() - baseQ.at > QUOTE_AGE) return { error: `지난 견적 번호를 모름: ${o.base} — 6시간 안에 낸 견적만. 지난 견적이 없으면 jobs 를 통째로(원문에서 글자 그대로 옮겨)` };
    if (baseQ.app !== app) return { error: `견적 번호 ${o.base} 는 ${baseQ.app} 견적이다 — app 을 맞춘다` };
    const r = applyBase(baseQ.jobs, { jobs, edits: o.edits, only: o.only, drop: o.drop }); if (r.error) return r;
    jobs = r.jobs; rewrote = r.rewrote; cuts = r.cuts;
  } else if (o.edits?.length || o.only?.length || o.drop?.length) return { error: "edits · only · drop 은 base(지난 견적 번호)와 함께 — 지난 견적의 프롬프트를 글자 그대로 가져와 고친다" };
  const broken = brokenNames(jobs); if (broken.length) return { error: brokenError(broken) };
  const docs = await docsDir(), cat = await catalogFile();
  // 모델을 안 말했으면 추천 1순위로 · 시댄스 2.5 출력 형식이 비면 저장된 취향으로 — 채운 것은 filled 에 적어 카드에 보이게(말한 값은 절대 안 바꿈)
  const pre = readLines(rf.read);
  let jj = jobs;
  if (jobs && typeof jobs === "object" && Array.isArray(jobs.jobs)) {
    jj = JSON.parse(JSON.stringify(jobs));
    const noModel = !jj.defaults?.model && !jj.jobs.some((x) => x?.model), noManual = app === "seedance" && !jj.manual;
    const now = noModel || noManual ? await readApps().catch(() => null) : null;
    // 설명서 버전이 비면 지금 앱 것으로 — 이 견적이 그 버전으로 점검한다. 앱이 그 뒤 업데이트되면 보낼 때 앱이 돌려보낸다(12/25 — 버전 하나 때문에 설명서를 통째로 받았다)
    if (noManual && now?.apps?.seedance?.manualVersion) jj.manual = now.apps.seedance.manualVersion;
    if (noModel) {
      const top = topModel(now, app);
      if (top) { (jj.defaults ||= {}).model = top.id; pre.push(`모델 ${top.name || top.id}(추천 1순위 — 모델을 적지 않아서. 하려는 일에 맞는 모델이 따로 있으면 jobs 의 model 로 다시)`); }
    }
    const fmt = readPrefs().videoFormat;
    if (app === "seedance" && fmt && !jj.defaults?.output_format && /2[-.]5/.test(String(jj.defaults?.model || ""))) { (jj.defaults ||= {}).output_format = fmt; pre.push(`출력 형식 ${fmt}(저장된 취향)`); }
  }
  const p = prepJobs(app, jj, title, docs, { fill: true, own: baseQ?.lines, rewrote: rewrote || undefined }); if (p.error) return p;
  p.filled = [...pre, ...p.filled];
  const r = await runAsync([F(SEND[app]), p.file, "--dry-run"], { cwd: p.work, env: envWith(cat), timeout: 120000 });
  // 견적 번호(12/6 — 힉스필드 quote_ref): 보낼 땐 이 번호만 — 모델이 jobs(프롬프트 전부)를 다시 적지 않고, 확인 카드와 다른 값이 나가지 않는다. 이 대화에만 · 6시간
  const quote = `q${Date.now().toString(36)}${crypto.randomBytes(4).toString("hex")}`;
  // 지난 판과 대조(요구 R33): base 면 그 견적과(edits 로 고친 곳은 '고친 곳'), 아니면 이 작업 폴더의 지난 견적 · 보낸 것과(통째로 다시 적은 것 — 사용자가 카드에서 봐야 보냄)
  const lp = baseQ ? null : lastPrompts(p.work, app, quote);
  const prev = baseQ ? new Map(baseQ.jobs.jobs.map((x) => [x.name, x.prompt])) : lp.map;
  const changes = promptChanges(p.jobs, prev, baseQ ? new Set(p.jobs.jobs.map((x) => x.name).filter((nm) => !rewrote.has(nm))) : new Set(), cuts);
  const base = baseQ ? String(o.base) : lp.quote;
  (G.quotes ||= new Map()).set(quote, { app, jobs: p.jobs, at: Date.now(), changes, base, lines: p.lines });
  for (const [k, v] of G.quotes) if (Date.now() - v.at > QUOTE_AGE) G.quotes.delete(k);
  keepQuote(quote, { app, jobs: p.jobs, at: Date.now(), changes, base, lines: p.lines });
  return { ...p, quote, changes, base, ok: r.status === 0, out: tail(boardTalk(`${r.stdout || ""}${r.stderr ? `\n${r.stderr}` : ""}${r.error ? `\n${r.error.message}` : ""}`.trim(), app)) };   // 바꾼 뒤에 자른다 — 새 설명서 본문이 잘린 채 섞이지 않게
}
const QUOTE_AGE = 6 * 3600e3;
// 스크립트 말(명령줄 --옵션)을 도구 말로(12/6 시나리오 QA · 12/25 실사용 검수 — 명단 · 설명서 · 앱 명령까지). 도구가 있는 대화에
// '--choices 로 물어' · '--manual 로 읽어' 가 그대로 나가 설명서 2만 6천 자를 통째로 받거나 스크립트를 찾았다. 새 멈춤 글을 더하면 tools/start-guide-test.mjs 가 남은 --옵션을 잡는다
const LIST = (app) => `freewill_billing(app="${app}", action="list")`;
export const boardTalk = (s, app = "seedance") => String(s ?? "")
  .replace(/──── 새 설명서 ────[\s\S]*?(?=새 설명서 버전:)/, "(새 설명서 본문은 뺐다 — 쓸 모델의 사양만 freewill_models(model) 로 다시 받는다)\n")
  .replace(/먼저 --manual 로 앱의 설명서를 읽고 그 버전을 적을 것/g, "freewill_apps 결과의 manualVersion 을 적을 것(설명서를 통째로 받지 않는다)")
  .replace(/(?:이 스크립트 |send-to-(nanobanana|seedance) )?--choices\b/g, (_, a) => LIST(a || app))
  .replace(/이 스크립트에 --set-billing --tab ("[^"]*") --team ("[^"]*") --project ("[^"]*")/g, 'freewill_billing(app="nanobanana", action="set", tab=$1, team=$2, project=$3)')
  .replace(/--create-tab ("[^"]*")/g, 'freewill_billing(app="nanobanana", action="create_tab", tab=$1)').replace(/--create-tab 에/g, "tab 에")
  .replace(/--change 를 붙일 것/g, "change=true 를 줄 것").replace(/--(tab|team|project) (에|")/g, "$1 $2")
  .replace(/--do ([a-z]+\.[a-z_]+)(?: 에)? (\{[^{}]*\})/g, 'freewill_seedance("$1", $2)').replace(/--do ([a-z]+\.[a-z_]+)/g, 'freewill_seedance("$1")')
  .replace(/(?:node send-to-seedance\.mjs )?--status(?: [0-9a-zA-Z-]{6,})*/g, "freewill_wait(work)").replace(/--save-final 이 /g, "").replace(/--final 에 같은 인자로/g, "freewill_final 로 같은 초안을").replace(/ · --save-to\b/g, "")
  .replace(/부른 뒤 같은 명령을 다시 실행할 것/g, "부른 뒤 같은 도구를 다시 부를 것(견적이 '확인 끝'이면 다시 견적하지 않고 카드로 간다)")
  .replace(/이 설명서로 설정·확인 카드를 다시 정리해 사용자에게 보여 주고, jobs\.json 의 "manual" 을 위 버전으로 바꿔 다시 보낼 것\./g, "새 사양으로 설정을 맞추고 manual 을 위 버전으로 바꿔 다시 견적한 뒤, 확인 카드부터 다시 보여 줄 것.")
  .replace(/(대사 없는 장면 제약이 없다) — 공식대로/g, "$1 — 정말 말도 화면 글자도 없으면 그 작업에 no_dialogue: true(음악도 없으면 no_music: true)만 더해 다시 견적하면 도구가 넣는다. 직접 적으려면")
  .replace(/dry-run 부터 다시 돌릴 것/g, "freewill_estimate 부터 다시 할 것").replace(/dry-run · 보내기도 파일마다 따로/g, "견적 · 보내기도 탭마다 따로")
  .replace(/node send-to-seedance\.mjs --manual\b/g, 'freewill_seedance(command="manual")').replace(/--again=작업 이름 --again-id=새번호/g, '새 견적 번호로 — freewill_estimate(base=이 견적 번호) 뒤 freewill_send 의 again="작업 이름"').replace(/--again=작업 이름/g, 'freewill_send 의 again="작업 이름"').replace(/--again=([^\n"']+?) --gone=([^\s)"'`.]+)/g, 'freewill_send 의 again="$1" · set.gone="$2"').replace(/--again=([^\s)"']*[^\s)"'.,])/g, 'freewill_send 의 again="$1"').replace(/--again\b/g, "freewill_send 의 again");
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
// ---------- 프롬프트는 한 글자도 바뀌지 않게(12/21 사용자 "글자가 틀린건 말이 안 되는데", 요구 R33) ----------
// 카드 값 하나를 바꾸려고 에이전트가 프롬프트 열두 개(개당 2천 자)를 통째로 다시 적다가 "水面反光"을 "水面反射"로 옮겨 적었다(12/21 석교 컷 — 서버는 받은 글자 그대로 보냄).
// 1) 다시 적지 않는 길: freewill_estimate(base=지난 견적 번호) — 프롬프트는 서버가 지난 견적에서 글자 그대로 가져오고, 바뀐 칸만 jobs · 프롬프트 고칠 곳만 edits(찾을 글 → 바꿀 글).
// 2) 그래도 통째로 다시 적었으면 이 작업 폴더의 지난 판(같은 작업 이름 — 견적 · 보낸 것)과 글자 단위로 대조해 바뀐 곳을 다 보이고, 사용자가 카드에서 본 뒤(set.changes_ok)에만 보낸다.
// 3) 깨진 글자(�)가 든 프롬프트는 받지 않는다.
const short = (t, n = 40) => { t = String(t ?? ""); return t.length > n ? `${t.slice(0, n)}…` : t; };
export function diffHunks(oldS, newS, ctx = 10, maxD = 300) {
  const A = Array.from(String(oldS ?? "")), B = Array.from(String(newS ?? ""));
  let p = 0; while (p < A.length && p < B.length && A[p] === B[p]) p++;
  let s = 0; while (s < A.length - p && s < B.length - p && A[A.length - 1 - s] === B[B.length - 1 - s]) s++;
  const a = A.slice(p, A.length - s), b = B.slice(p, B.length - s), n = a.length, m = b.length;
  if (!n && !m) return [];
  const cut = (t) => (t.length > 300 ? `${t.slice(0, 300)}…(${t.length}자)` : t);
  const around = (i0, i1) => ({ before: A.slice(Math.max(0, i0 - ctx), i0).join(""), after: A.slice(i1, i1 + ctx).join("") });
  // Myers 차이(글자 단위) — 바뀐 곳이 많으면(maxD 넘음) 통째로 바뀐 것으로
  const off = n + m + 1, v = new Int32Array(2 * (n + m) + 3), trace = [];
  let D = -1;
  for (let d = 0; d <= n + m && D < 0; d++) {
    if (d > maxD) return [{ whole: true, old: cut(a.join("")), new: cut(b.join("")), ...around(p, A.length - s) }];
    trace.push(v.slice(off - d - 1, off + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1, y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x++; y++; }
      v[off + k] = x;
      if (x >= n && y >= m) { D = d; break; }
    }
  }
  const ops = []; let x = n, y = m;
  for (let d = D; d > 0; d--) {
    const t = trace[d], at = (k) => t[k + d + 1], k = x - y;
    const pk = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1, px = at(pk), py = px - pk;
    while (x > px && y > py) { ops.push(0); x--; y--; }
    if (x === px) { ops.push(1); y--; } else { ops.push(-1); x--; }
  }
  while (x > 0 && y > 0) { ops.push(0); x--; y--; }
  ops.reverse();
  const raw = []; let ia = 0, ib = 0;
  for (let i = 0; i < ops.length;) {
    if (ops[i] === 0) { ia++; ib++; i++; continue; }
    const h = { a0: ia, b0: ib };
    while (i < ops.length && ops[i] !== 0) { if (ops[i] < 0) ia++; else ib++; i++; }
    h.a1 = ia; h.b1 = ib; raw.push(h);
  }
  const merged = [];   // 같은 글자 3개 이하를 사이에 둔 곳은 한 곳으로(낱말 바뀜이 글자 조각으로 흩어지지 않게)
  for (const h of raw) { const l = merged[merged.length - 1]; if (l && h.a0 - l.a1 <= 3) { l.a1 = h.a1; l.b1 = h.b1; } else merged.push({ ...h }); }
  return merged.map((h) => ({ old: cut(a.slice(h.a0, h.a1).join("")), new: cut(b.slice(h.b0, h.b1).join("")), ...around(p + h.a0, p + h.a1) }));
}
// edits 로 여러 곳을 고치면 글자 대조가 '통째로 바뀜'이나 조각 수십 개로 나와 카드에 옮길 수 없었다(12/26 실사용 검수) — 무엇을 고쳤는지는 edits 가 이미 안다. 앞뒤 같은 말은 낱말 단위로 뺀다
function editHunk(find, rep) {
  let p = 0; while (p < find.length && p < rep.length && find[p] === rep[p]) p++;
  while (p > 0 && !/\s/.test(find[p - 1])) p--;
  let s = 0; while (s < find.length - p && s < rep.length - p && find[find.length - 1 - s] === rep[rep.length - 1 - s]) s++;
  while (s > 0 && !/\s/.test(find[find.length - s])) s--;
  const cut = (t) => short(t, 300);
  return { old: cut(find.slice(p, find.length - s)), new: cut(rep.slice(p, rep.length - s)), before: find.slice(Math.max(0, p - 10), p), after: find.slice(find.length - s).slice(0, 10) };
}
export function promptChanges(jobs, prev, intended = new Set(), cuts = new Map()) {
  const out = [];
  for (const x of jobs?.jobs || []) {
    const o = prev.get(x?.name);
    if (typeof o !== "string" || typeof x.prompt !== "string" || x.prompt === o) continue;
    let hunks = diffHunks(o, x.prompt); const mine = intended.has(x.name) ? cuts.get(x.name) : null;
    if (mine && (hunks.length > 6 || hunks.some((h) => h.whole))) hunks = mine.map(([f, r]) => editHunk(f, r)).filter((h) => h.old || h.new);
    out.push({ name: x.name, intended: intended.has(x.name), hunks });
  }
  return out;
}
// 이 작업 폴더 · 이 앱의 작업 이름마다 가장 최근 프롬프트(보낸 것 12시간 · 견적 6시간) + 가장 최근 견적 번호
function lastPrompts(work, app, skip = "") {
  const map = new Map(), at = new Map(); let quote = "", qat = 0;
  const same = (w) => !!w && path.resolve(String(w)).toLowerCase() === path.resolve(String(work)).toLowerCase();
  const put = (j, t) => { for (const x of j?.jobs || []) if (x?.name && typeof x.prompt === "string" && !(at.get(x.name) > t)) { map.set(x.name, x.prompt); at.set(x.name, t); } };
  for (const s of sendsOf(work)) if (s.app === app && s.file && Date.now() - s.at < 12 * 3600e3) put(readJson(s.file, null), s.at);
  for (const [id, q] of [...Object.entries(readJson(QUOTES_FILE())), ...(G.quotes ? [...G.quotes] : [])]) {
    if (id === skip || q?.app !== app || !same(q.jobs?.work) || Date.now() - (q.at || 0) > QUOTE_AGE) continue;
    put(q.jobs, q.at); if (q.at > qat) { qat = q.at; quote = id; }
  }
  return { map, quote };
}
// 지난 견적에 바뀐 것만 얹는다 — 프롬프트는 edits 로 고친 곳 말고는 지난 견적 글자 그대로
export function applyBase(baseJobs, o = {}) {
  const j = JSON.parse(JSON.stringify(baseJobs)), over = o.jobs && typeof o.jobs === "object" ? o.jobs : {}, rewrote = new Set(), edited = new Set(), cuts = new Map();
  const names = () => j.jobs.map((y) => y.name).join(", "), strip = (t) => { for (const k of Object.keys(t)) if (t[k] === null) delete t[k]; };   // null = 그 칸을 뺀다(남겨 두면 스크립트가 '받지 않는 칸'으로 또 멈춘다 — 12/25)
  for (const [k, val] of Object.entries(over)) if (k !== "jobs" && k !== "defaults") j[k] = val;
  strip(j);
  if (over.defaults && typeof over.defaults === "object") { j.defaults = { ...(j.defaults || {}), ...over.defaults }; strip(j.defaults); }
  for (const x of Array.isArray(over.jobs) ? over.jobs : []) {
    const nm = String(x?.name || "").trim();
    if (!nm) return { error: `base 로 고칠 땐 jobs 의 작업마다 name(지난 견적의 이름: ${names()}) + 바뀐 칸만` };
    const t = j.jobs.find((y) => y.name === nm);
    if (t) { if (typeof x.prompt === "string" && x.prompt !== t.prompt) rewrote.add(nm); Object.assign(t, x, { name: nm });
      // 공통(defaults)에 있던 칸을 한 작업에서만 빼면 — 나머지 작업엔 그 값을 적어 두고 공통에서 뺀다
      for (const k of Object.keys(x)) if (x[k] === null && k in (j.defaults || {})) { for (const y of j.jobs) if (y !== t && !(k in y)) y[k] = j.defaults[k]; delete j.defaults[k]; }
      strip(t); }
    else if (typeof x.prompt !== "string" || !x.prompt.trim()) return { error: `새 작업 ${nm} 엔 prompt 가 있어야 — 지난 견적에 그 이름이 없음(이름: ${names()})` };
    else j.jobs.push({ ...x, name: nm });
  }
  for (const e of Array.isArray(o.edits) ? o.edits : []) {
    const find = String(e?.find ?? ""), rep = String(e?.replace ?? "");
    if (!find) return { error: "edits 의 find 가 비었음 — 지난 견적 프롬프트에 있는 글을 글자 그대로" };
    const targets = e?.name ? j.jobs.filter((y) => y.name === String(e.name)) : j.jobs.filter((y) => String(y.prompt || "").includes(find));
    if (e?.name && !targets.length) return { error: `edits: 작업 ${e.name} 이 없음 — 이름: ${names()}` };
    if (!targets.length) return { error: `edits: "${short(find)}" 가 어느 프롬프트에도 없음 — 지난 견적 프롬프트의 글자 그대로 적는다` };
    for (const t of targets) {
      const src = String(t.prompt || ""), c = src.split(find).length - 1;
      if (c === 0) return { error: `edits: ${t.name} 프롬프트에 "${short(find)}" 가 없음 — 지난 견적 프롬프트의 글자 그대로 적는다` };
      if (c > 1) return { error: `edits: ${t.name} 프롬프트에 "${short(find)}" 가 ${c}곳 — 앞뒤 글자를 더 넣어 한 곳만 가리키게` };
      t.prompt = src.replace(find, () => rep); edited.add(t.name); cuts.set(t.name, [...(cuts.get(t.name) || []), [find, rep]]);
    }
  }
  const pick = Array.isArray(o.only) && o.only.length ? new Set(o.only.map(String)) : null, drop = new Set((Array.isArray(o.drop) ? o.drop : []).map(String));
  for (const nm of [...(pick || []), ...drop]) if (!j.jobs.some((y) => y.name === nm)) return { error: `only · drop 의 ${nm} 이 없음 — 이름: ${names()}` };
  j.jobs = j.jobs.filter((y) => (!pick || pick.has(y.name)) && !drop.has(y.name));
  if (!j.jobs.length) return { error: "only · drop 뒤에 남은 작업이 없음" };
  return { jobs: j, rewrote, edited, cuts };
}
const brokenNames = (jobs) => (Array.isArray(jobs?.jobs) ? jobs.jobs : []).filter((x) => /\uFFFD/.test(String(x?.prompt ?? ""))).map((x) => x?.name || "(이름 없음)");
const brokenError = (ns) => `프롬프트에 깨진 글자(�)가 있음 — ${ns.join(", ")}. 옮겨 적다 깨진 것이니 아무것도 안 보냄: 지난 견적이 있으면 freewill_estimate(base=지난 견적 번호)로 다시(프롬프트를 다시 적지 않음), 없으면 원문에서 그 글자를 바로잡아 다시`;
// ---------- 프롬프트는 파일에서(12/21 사용자 "왜 직접 받아서 매번 2만 7천 자를 다시 써야 하고 … mcp 명령이야?", 요구 R34) ----------
// 견적 도구가 프롬프트를 호출 안에 적어야만 받아서, 한 컷을 2.5 · 2.6 두 작업으로 견주는 대화가 같은 1만 3천 자를 두 번씩(2만 7천 자) 부를 때마다 다시 적었다(한 번에 1~2분).
// 작업마다 prompt 대신 prompt_file(절대 경로 · UTF-8 글 파일)이면 서버가 글자 그대로 읽는다 — 파일에 한 번 적고 여러 작업이 같은 파일을 가리킨다. 고칠 땐 파일의 그곳만 고치고 다시 견적.
// UTF-8 이 아닌 파일(예: 한글 윈도 기본 CP949)은 받지 않는다 — 읽으면 한글 · 한자가 깨진다. 줄 끝은 \n 으로, 파일 끝 빈칸 · 줄바꿈은 뺀다.
const PROMPT_FILE_MAX = 256 * 1024;
export function readPromptFiles(jobs) {
  if (!jobs || typeof jobs !== "object" || !Array.isArray(jobs.jobs) || !jobs.jobs.some((x) => x && typeof x === "object" && "prompt_file" in x)) return { jobs, read: [] };
  const j = JSON.parse(JSON.stringify(jobs)), texts = new Map(), read = new Map(), dec = new TextDecoder("utf-8", { fatal: true });
  for (const x of j.jobs) {
    if (!x || typeof x !== "object" || !("prompt_file" in x)) continue;
    const nm = String(x.name || "").trim() || "(이름 없음)", f = String(x.prompt_file || "").trim();
    if (typeof x.prompt === "string" && x.prompt.trim()) return { error: `${nm}: prompt 와 prompt_file 을 같이 주지 않는다 — 하나만` };
    if (!f || !path.isAbsolute(f)) return { error: `${nm}: prompt_file 은 절대 경로로 — ${f || "(비어 있음)"}` };
    const key = path.resolve(f).toLowerCase();
    let t = texts.get(key);
    if (t === undefined) {
      let st; try { st = fs.statSync(f); } catch { return { error: `${nm}: 프롬프트 파일이 없음 — ${f} (아무것도 안 보냄)` }; }
      if (!st.isFile()) return { error: `${nm}: prompt_file 이 파일이 아님 — ${f}` };
      if (st.size > PROMPT_FILE_MAX) return { error: `${nm}: 프롬프트 파일이 너무 큼(${Math.round(st.size / 1024)}KB) — 프롬프트만 든 글 파일을 가리킨다: ${f}` };
      try { t = dec.decode(fs.readFileSync(f)); } catch { return { error: `${nm}: 프롬프트 파일이 UTF-8 이 아님 — 읽으면 한글 · 한자가 깨진다. UTF-8 로 저장해서 다시(아무것도 안 보냄): ${f}` }; }
      t = t.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/\s+$/, "");
      if (!t.trim()) return { error: `${nm}: 프롬프트 파일이 비었음 — ${f}` };
      texts.set(key, t);
    }
    x.prompt = t; delete x.prompt_file;
    if (!read.has(key)) read.set(key, { file: f, chars: Array.from(t).length, names: [] });
    read.get(key).names.push(x.name || nm);
  }
  return { jobs: j, read: [...read.values()] };
}
const readLines = (rd) => rd.map((r) => `프롬프트 파일 ${r.file}(${r.chars.toLocaleString("en-US")}자) → ${r.names.join(", ")}`);
const showHunk = (h) => {
  const f = (t) => String(t ?? "").replace(/\r?\n/g, "⏎");
  if (h.whole) return `통째로 바뀜 「${short(f(h.old), 60)}」 → 「${short(f(h.new), 60)}」`;
  return `…${f(h.before)}「${h.old && h.new ? `${f(h.old)} → ${f(h.new)}` : h.new ? `+ ${f(h.new)}` : `- ${f(h.old)}`}」${f(h.after)}…`;
};
const changeLines = (cs) => cs.map((c) => `· ${c.name}: ${c.hunks.slice(0, 6).map(showHunk).join(" / ")}${c.hunks.length > 6 ? ` 외 ${c.hunks.length - 6}곳` : ""}`).join("\n");
const changesFix = (base) => `모르게 바뀐 곳(옮겨 적다 바뀐 글자)이 있으면 보내지 말고 ${base ? `freewill_estimate(base="${base}", 바뀐 칸 · edits 만)` : "원문에서 글자 그대로 다시 옮겨 freewill_estimate"}로 새 견적 — 프롬프트를 통째로 다시 적지 않는다`;
const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v);   // 칸 순서만 다른 같은 요청이 다른 번호를 받지 않게
// 보낼 jobs — 견적 번호면 그 견적의 jobs 그대로 + 확인 카드 값(set: billing · tab · project · manual 만), 아니면 받은 jobs(예전 방식)
function quotedJobs(app, jobs, quote, set) {
  if (!quote) return { jobs };
  const q = G.quotes?.get(String(quote)) || savedQuote(String(quote));
  if (!q || Date.now() - q.at > QUOTE_AGE) return { error: `견적 번호를 모름: ${quote} — 6시간 안에 낸 견적만 된다. freewill_estimate 를 다시 부르고(돈 안 듦) 새 번호로 보낸다` };
  if (q.app !== app) return { error: `견적 번호 ${quote} 는 ${q.app} 견적이다 — app 을 맞춘다` };
  const j = JSON.parse(JSON.stringify(q.jobs));
  for (const k of ["billing", "tab", "project", "projectId", "manual"]) if (set && set[k] !== undefined && set[k] !== "") j[k] = set[k];
  return { jobs: j, changes: q.changes || [], base: q.base || "" };
}
const listFile = (w) => path.join(SEND_DIR(w), "목록.json");
const sendsOf = (w) => { try { const a = JSON.parse(fs.readFileSync(listFile(w), "utf8")); return Array.isArray(a) ? a : []; } catch { return []; } };
const statusOf = (w, id) => { try { return fs.readFileSync(path.join(SEND_DIR(w), `${id}.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
const alive = (pid) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
// 멈춤(stop)은 끝이 아니다 — 작업 여럿 중 하나에서 멈춰도 스크립트는 이미 들어간 것을 끝까지 지켜본다(12/27: 그것까지 '실패'로 알렸다). 끝은 end 줄이나 프로세스로
const beatAt = (w, s) => { try { return fs.statSync(path.join(SEND_DIR(w), `${s.id}.jsonl`)).mtimeMs; } catch { return s.at; } };
const sendEnded = (w, s, st) => st.some((x) => x.t === "end") || !alive(s.pid) || (Date.now() - s.at > (MAXAGE[s.app] || 6 * 3600e3) && Date.now() - beatAt(w, s) > BEAT_AGE);
// 같은 작업인지 — 이름만 보면 이름이 같은 본편 둘(초안 · 해상도가 다름) · 이미지와 영상 · 다른 컷이 하나로 세어져 앞의 실패가 사라졌다(12/27 넷째)
const jobKey = (s, j) => [s.app, s.final, j.folder, j.scene, j.cut, j.asset, j.name].map((v) => v || "").join("|");
// 보낸 목록 — 12시간 안의 것은 다 남긴다(전에는 최근 30개만이라 많이 보내면 도는 중인 것이 빠졌다, 12/27). 그 밖에는 최근 30개
const keepSends = (a) => a.filter((s, i) => i >= a.length - 30 || Date.now() - s.at < 12 * 3600e3).slice(-400);
const putSends = (w, a) => writeAtomic(listFile(w), JSON.stringify(keepSends(a), null, 1));
// 보내기(돈 듦 — 확인 카드 뒤): 스크립트를 뒤에서 돌리고(대화가 닫혀도 끝까지), 첫 소식(들어감 · 기다림 · 멈춤)이나 25초까지 기다렸다 돌아온다
async function send(app, jobs, title, again, chk = {}) {
  const docs = await docsDir(), cat = await catalogFile();   // 기다릴 것은 먼저 — 아래는 await 없이 목록에 적고 띄운다(같이 들어온 보내기와 컷이 안 겹치게)
  const p = prepJobs(app, jobs, title, docs); if (p.error) return p;
  if (chk.prev) {   // 견적 번호 없이 jobs 를 통째로 보냄 — 지난 판과 글자가 다르면 카드에서 본 뒤에만(요구 R33)
    const lp = lastPrompts(p.work, app), cs = promptChanges(p.jobs, lp.map);
    if (cs.length && !chk.ok) return { error: `보내지 않음 — 프롬프트가 이 작업의 지난 판과 글자가 다르다(돈 안 나감):\n${changeLines(cs)}\n확인 카드에 이 바뀐 곳을 그대로 보여 주고, 사용자가 일부러 바꾼 거라고 하면 set.changes_ok=true 로 다시. ${changesFix(lp.quote)}` };
  }
  const dir = SEND_DIR(p.work);
  const id = `${localStamp()}-${crypto.randomBytes(3).toString("hex")}`;
  const stat = path.join(dir, `${id}.jsonl`), log = path.join(dir, `${id}.log`);
  const d0 = p.jobs.defaults || {};
  const entry = { id, app, at: Date.now(), pid: 0, file: p.file, jobs: p.jobs.jobs.map((x) => ({ name: x.name || "", scene: x.scene || "", cut: x.cut || "", asset: x.asset || "", prompt: String(x.prompt || "").slice(0, 2000),
    model: x.model || d0.model || "", res: x.resolution || d0.resolution || "", ratio: x.aspect || x.ratio || d0.aspect || d0.ratio || "", dur: x.duration || d0.duration || "", count: +(app === "seedance" ? x.output_count ?? d0.output_count : x.count ?? d0.count) || 1 })), ...(again && chk.gone ? { gone: chk.gone.split(",") } : {}) };   // 시댄스 편수는 output_count — count 만 보면 두 편 중 한 편만 와도 '끝'이 된다(12/25)
  const fd = fs.openSync(log, "a");
  let child;
  try { child = spawn(process.execPath, [F(SEND[app]), p.file, ...(again ? [`--again=${again}`, `--again-id=${chk.againId || "auto"}`] : []), ...(again && chk.gone ? [`--gone=${chk.gone}`] : [])], { cwd: p.work, env: envWith(cat, { FREEWILL_STATUS_FILE: stat }), detached: true, stdio: ["ignore", fd, fd], windowsHide: true }); }
  finally { fs.closeSync(fd); }
  entry.pid = child.pid || 0;
  putSends(p.work, [...sendsOf(p.work), entry]);
  let exit = null; child.on("exit", (c) => { exit = c ?? -1; }); child.on("error", (e) => { exit = -1; try { fs.appendFileSync(log, `\n${e.message}\n`); } catch {} }); child.unref();
  const t0 = Date.now(); let st = [];
  while (Date.now() - t0 < 25000) {
    await new Promise((r) => setTimeout(r, 400));
    st = statusOf(p.work, id);
    if (exit !== null || st.some((x) => x.t === "stop" || x.t === "end" || (x.t === "job" && x.state !== "waiting" && x.state !== "sending"))) break;   // 넣는 중(sending)에서 돌아가면 앱이 거절해도 '보냄'이라고 답했다(12/27)
  }
  // 이미지는 결과까지 기다렸다 돌아온다(12/3 사용자 "만드는 중은 없어도 돼") — 그 안에 다 끝나면 다음 할 일은 알리기뿐.
  // 단 38초까지(보내고부터) — Claude 는 도구 한 번에 60초가 넘으면 끊어 보드 대신 '실패' 줄이 됐다(12/5 사용자 "한 채팅에 모드가 2개노" — 2분 기다리던 보내기 셋이 다 끊김).
  // 안 끝났으면 '아직 만드는 중'으로 돌아가고 에이전트가 freewill_wait 로 기다린다(영상은 처음부터 그렇게)
  const names = p.jobs.jobs.map((j) => j.name);
  const allDone = (s) => { const last = new Map(); for (const x of s) if (x.t === "job") last.set(x.name, x.state); return s.some((x) => x.t === "end" || x.t === "stop") || names.every((n) => TERMINAL.has(last.get(n))); };
  const budget = app === "nanobanana" ? 38000 : 0;
  while (Date.now() - t0 < budget && exit === null && !allDone(st)) { await new Promise((r) => setTimeout(r, 1500)); st = statusOf(p.work, id); }
  const stop = st.find((x) => x.t === "stop");
  let out = ""; try { out = fs.readFileSync(log, "utf8"); } catch {}
  const failed = !!stop || (exit !== null && exit !== 0 && !st.some((x) => x.t === "job" && (x.state === "sent" || x.state === "done")));
  return { ...p, id, failed, finished: allDone(st), stop: boardTalk(stop?.reason, app) || (failed ? tail(boardTalk(out, app), 1500) : ""), out: tail(out), status: st };
}
// ---------- 앱 기능 명령 · 본편 · 과금(12/3 사용자 "본편 · 재생성 · 과금 고르기도 도구로") ----------
// 명령줄 큰따옴표가 PowerShell 에서 깨지므로 인자는 늘 임시 파일(@경로)로
function argsFile(o) { const d = path.join(os.tmpdir(), "freewill-board", "args"); fs.mkdirSync(d, { recursive: true }); const f = path.join(d, `${localStamp()}-${crypto.randomBytes(3).toString("hex")}.json`); fs.writeFileSync(f, JSON.stringify(o || {})); return f; }
async function scriptRun(app, argv, timeout = 180000) {
  if (!fs.existsSync(F(SEND[app]))) return { status: -1, out: "이 판에 보내기 스크립트가 없음 — 새 대화에서 다시" };
  const r = await runAsync([F(SEND[app]), ...argv], { env: envWith(await catalogFile()), timeout });
  return { status: r.status, stdout: r.stdout || "", out: `${r.stdout || ""}${r.stderr ? `\n${r.stderr}` : ""}${r.error ? `\n${r.error.message}` : ""}`.trim() };
}
// 출력 끝의 JSON(스크립트가 마지막에 찍는 결과) — 줄 머리의 '{' 부터 끝까지를 뒤에서부터 시험
const lastJson = (out) => { let i = out.length; while ((i = out.lastIndexOf("{", i - 1)) >= 0) { if (i === 0 || out[i - 1] === "\n") { try { return JSON.parse(out.slice(i)); } catch {} } if (i === 0) break; } return null; };
// 뒤에서 오래 도는 일(본편 올리고 기다렸다 받기)을 보내기와 같은 목록 · 진행 줄로 — freewill_wait 가 그대로 추적
const untrack = (work, id) => putSends(work, sendsOf(work).filter((s) => s.id !== id));
function track(work, app, argv, jobs, cat, extra = {}) {
  const dir = SEND_DIR(work); fs.mkdirSync(dir, { recursive: true });
  const id = `${localStamp()}-${crypto.randomBytes(3).toString("hex")}`, stat = path.join(dir, `${id}.jsonl`), log = path.join(dir, `${id}.log`);
  const fd = fs.openSync(log, "a"); let child;
  try { child = spawn(process.execPath, [F(SEND[app]), ...argv], { cwd: work, env: envWith(cat, { FREEWILL_STATUS_FILE: stat }), detached: true, stdio: ["ignore", fd, fd], windowsHide: true }); }
  finally { fs.closeSync(fd); }
  let over = false; child.on("exit", () => { over = true; });
  child.on("error", (e) => { over = true; try { fs.appendFileSync(log, `\n${e.message}\n`); } catch {} }); child.unref();
  putSends(work, [...sendsOf(work), { id, app, at: Date.now(), pid: child.pid || 0, file: "", jobs, ...extra }]);
  return { id, over: () => over, log: () => { try { return fs.readFileSync(log, "utf8"); } catch { return ""; } } };
}
// ---------- 단계 도구(12/3 — 힉스필드 · 매그니픽처럼 단계마다 도구 하나, 결과에 '다음 도구' · '막히면 바로 부를 도구') ----------
// 표 승인이 필요하면 스크립트가 요청 번호를 낸다 → 커넥터 freewill_ticket(request) 을 바로 부르고 같은 도구를 다시(사용자에게 묻지 않음)
const ticketRecovery = (text) => {   // 스크립트가 낸 '표 승인 필요' 줄이고, 그 번호가 이 PC 의 ticket-ask.json 것일 때만(출력에 섞인 남의 번호를 승인하지 않게 — 검토 12/3)
  const m = String(text || "").match(/^\s*표 승인 필요 — freewill_ticket 도구를 request "([0-9a-f]{4}(?:-[0-9a-f]{4})+)"/im); if (!m) return null;
  const ask = readJson(path.join(os.homedir(), ".freewill-studio", "ticket-ask.json"));
  if (!ask?.code || String(ask.code).toLowerCase() !== m[1].replace(/-/g, "").toLowerCase()) return null;
  return { tool: "freewill_ticket", args: { request: m[1] }, then: "같은 도구를 같은 인자로 다시", note: "묻지 말고 바로 — 표는 스크립트가 이 PC 에 받아 둔다" };
};
// 보낸 것 하나의 작업별 상태(보내기 스크립트의 진행 기록 + 프로세스가 살아 있는지).
// "unknown" = 확인 못 함 — 앱에 들어갔을 수 있는데 끝을 못 봤다. '실패'로 알리면 다시 만들어 두 번 과금된다(12/27). 실패는 앱이 실패라고 했거나 확실히 안 나간 것만
function sendStates(work, s, rows = tsvRows(work), all = sendsOf(work)) {
  const st = statusOf(work, s.id), last = new Map(), ids = new Map(), kept = new Set(), ask = new Map();   // kept = 전에 보낸 것을 이어 받음 · ask = 확인 뒤 다시 보낼 때 쓸 번호
  for (const x of st) if (x.t === "job" && x.name) { last.set(x.name, x); if (x.resumed) kept.add(x.name); if (x.ask !== undefined) ask.set(x.name, String(x.ask)); if (x.ids?.length) ids.set(x.name, new Set([...(ids.get(x.name) || []), ...x.ids.map(String)])); }
  const stop = st.find((x) => x.t === "stop"), ended = sendEnded(work, s, st), timedOut = !st.some((x) => x.t === "end") && alive(s.pid) && ended;   // timedOut = 살아 있는지 모른다 — 안 나갔다고 말하지 않는다
  const jobs = s.jobs.map((j) => {
    const js = last.get(j.name), got = resultRows(work, s, j, ids.get(j.name) || new Set(), rows, all);
    let state = js?.state || (stop || (ended && !timedOut) ? "failed" : timedOut ? "waiting" : "sending"), reason = js?.reason;   // 진행 줄이 하나도 없으면 앱에 넣기 전이다(넣기 직전에 'sending' 을 남긴다)
    if (state !== "skipped" && got.length >= (j.count || 1)) state = "done";   // 결과가 받기 목록에 들어왔으면 끝(진행 기록에 done 이 없어도 — 다시 보내 돈을 또 쓰지 않게)
    else if (timedOut && state === "waiting") { state = "unknown"; reason = "오래 기다렸는데 보내기가 아직 도는지 모른다 — 차례가 오면 앱에 들어갈 수 있다"; }
    else if (ended && state === "waiting") { state = "failed"; reason = "차례를 기다리다 끊김 — 앱에 안 들어갔다(과금 없음)"; }
    else if (ended && (state === "sent" || state === "sending")) { state = "unknown"; reason = timedOut ? "오래 지켜봤는데 끝 소식이 없다 — 앱에서는 만들고 있을 수 있다" : "지켜보던 프로그램이 끊겼다 — 앱에서는 만들고 있을 수 있다"; }
    if (state === "failed" && !reason) reason = stop ? String(stop.reason || "").split("\n")[0].slice(0, 240) : "앱에 넣기 전에 끊김 — 안 나갔다(과금 없음)";
    const files = js?.files?.length ? js.files : got.map((r) => path.join(work, ...String(r["폴더"] || "").split("/"), r["파일"] || ""));
    const short = state === "done" && got.length < (j.count || 1) ? js?.short || 0 : 0;   // 됐는데 모자란 개수 — '완료'에도 왜 모자란지 남긴다(12/27 넷째)
    return { name: j.name, scene: j.scene || undefined, cut: j.cut || undefined, asset: j.asset || undefined, state, ...(short ? { short } : {}), key: jobKey(s, j), ids: [...(ids.get(j.name) || [])], ...(kept.has(j.name) ? { resumed: true } : {}), ...(ask.has(j.name) ? { ask: ask.get(j.name) } : {}), ...(files.length ? { files } : {}), ...((short || ["failed", "unknown", "skipped", "waiting"].includes(state)) && reason ? { reason: boardTalk(reason, s.app) } : {}) };
  });
  return { id: s.id, app: s.app, at: new Date(s.at).toISOString(), ended, stop: stop ? boardTalk(stop.reason || "", s.app).slice(0, 600) : undefined, jobs };
}
// 받기 목록에서 이 작업의 결과 — 보낸 번호(시댄스 카드 · 나노바나나 묶음 = '카드' 칸)로 찾는다. 번호를 모를 때만 이름 + 받은 시각으로 보되,
// 같은 이름으로 또 보낸 것이 있어 누구 것인지 모르면 잇지 않는다(12/27 — 같은 이름으로 두 번 보내면 첫 결과를 두 번째의 '완료'로 알렸다)
function resultRows(work, s, j, ids, rows, all) {
  const named = rows.filter((r) => r["작업"] === j.name), byId = named.filter((r) => r["카드"] && ids.has(String(r["카드"])));
  // 카드(묶음) 번호를 아는데 목록에 없으면 아직 안 온 것이다 — 번호가 다른 줄을 이름으로 잇지 않는다. 시댄스는 요청 번호 하나만 있으면 카드 번호를 아직 모른다
  if (byId.length || ids.size > (s.app === "seedance" && !s.final ? 1 : 0)) return byId;
  // 번호를 모를 때만 이름으로 — 이름이 같은 다른 것(이미지와 영상 · 다른 컷 · 에셋과 컷)의 파일은 이 작업의 결과가 아니다(12/27 넷째)
  const at = (x) => `${x.scene || ""}|${x.cut || ""}`, others = all.filter((o) => o.id !== s.id && o.app === s.app && (o.jobs || []).some((x) => x.name === j.name));
  const inPlace = named.filter((r) => /\.(?:mov|mp4|webm|m4v)$/i.test(r["파일"] || "") === (s.app === "seedance") && (!j.folder || String(r["폴더"] || "").startsWith(j.folder)) && at({ scene: r["씬"], cut: r["컷"] }) === at(j));
  const same = others.filter((o) => o.jobs.some((x) => x.name === j.name && at(x) === at(j)));
  const busyUntil = (o) => (sendEnded(work, o, statusOf(work, o.id)) ? beatAt(work, o) : Infinity);
  if (same.some((o) => o.at <= s.at && busyUntil(o) > s.at)) return [];
  const next = Math.min(Infinity, ...same.filter((o) => o.at > s.at).map((o) => o.at));
  return inPlace.filter((r) => { const t = Date.parse(r["받은 시각"]) || 0; return t >= s.at && t < next; });
}
const TERMINAL = new Set(["done", "failed", "skipped", "unknown"]);
// 확인 못 한 것이 있을 때 할 일 — 다시 만들지 않는다
const UNKNOWN_SAY = "확인 못 함은 실패가 아니다 — 앱에서 만들었거나 만드는 중일 수 있으니 새로 만들지 않는다(두 번 과금). 먼저 앱이 켜져 있는지 보고 같은 도구(freewill_send · 본편이면 freewill_final)를 같은 인자로 한 번 더 부른다 — 이미 나간 것은 새로 만들지 않고 이어 받는다. 그래도 확인 못 하면 사용자에게 앱 화면(시댄스 카드 · 나노바나나 갤러리)에 있는지 봐 달라고 한다";
// 기다리기(jobs_wait · creations_wait 처럼): 보낸 것이 다 끝나거나 시간이 될 때까지(최대 45초 — Claude 는 도구 한 번에 60초가 넘으면 끊는다, 12/5) — 끝나지 않았으면 poll_after_seconds 뒤 다시
async function waitSends(work, id, timeoutSec) {
  const t0 = Date.now(), until = t0 + Math.min(45, Math.max(0, Number.isFinite(+timeoutSec) ? +timeoutSec : 40)) * 1000;
  for (;;) {
    const rows = tsvRows(work), all = sendsOf(work), mine = all.filter((s) => (id ? s.id === id : Date.now() - s.at < 12 * 3600e3));
    if (!mine.length) return id ? { error: `이 작업에 그 보낸 것(send ${id})이 없음 — freewill_send 결과의 work · send.id 그대로` } : { sends: [], none: true };   // 보낸 게 없으면 '다 끝남'이 아니라 '없음'(12/27)
    let out = mine.map((s) => sendStates(work, s, rows, all)); const goneOf = new Map(all.filter((s) => s.gone).map((s) => [s.id, s.gone]));
    // 확인 못 했던 것을 나중 보내기가 같은 번호로 이어 받았으면 그 결과가 답이다 — 전에는 다 받고도 '확인 못 함'이 계속 남았다(12/27 검토)
    const line = [...out, ...(id && out[0].jobs.some((j) => j.state === "unknown") ? all.filter((s) => s.at > mine[0].at).map((s) => sendStates(work, s, rows, all)) : [])];
    const finals = new Set(all.filter((s) => s.final).map((s) => s.id));
    line.forEach((s, i) => { for (const j of s.jobs) if (j.state === "unknown") {
      const shares = (x) => x.ids.some((n) => j.ids.includes(n));   // 번호가 겹치면 컷이 바뀌었어도 같은 것이다
      const later = line.slice(i + 1).reverse().flatMap((o) => o.jobs.map((x) => ({ x, gone: goneOf.get(o.id), final: finals.has(o.id) }))).filter(({ x }) => x.key === j.key || shares(x)), hit = ({ x }) => shares(x);
      // 본편은 초안 · 해상도마다 하나라, 같은 본편이 나중에 됐으면 앞의 '확인 못 함'(사람이 지운 카드)은 끝난 일이다
      const redone = ({ x, final }) => final && x.key === j.key && x.state === "done";
      // 사용자가 앱에 없다고 확인하고(set.gone) 새로 보낸 것 — 그 번호로 막혔던 기록과 같은 것일 때만
      const cleared = ({ gone }) => gone && (!j.ids.length || line.some((o) => o.jobs.some((y) => y.key === j.key && gone.includes(y.ask) && (y === j || shares(y)))));
      const l = later.find((o) => !["unknown", "skipped", "failed"].includes(o.x.state) && (hit(o) || cleared(o) || redone(o))) || later.find((o) => o.x.state === "failed" && hit(o));
      if (l && !id) j.old = true;   // 나중 것이 이 답에 같이 있다 — 두 건으로 세지 않는다
      else if (l) { const { x } = l; j.state = x.state; delete j.reason; if (x.files) j.files = x.files; if (x.reason) j.reason = x.reason; if (x.short) j.short = x.short; }
      else if (!id && later.some((o) => o.x.state === "unknown" && hit(o))) j.old = true;   // 막혀서 아무것도 안 보낸 부름까지 한 건씩 세지 않는다 — 마지막 것만
    } });
    if (!id) {   // 같은 작업(jobKey)을 다시 보냈으면 옛 것은 빼고 — 단 옛 것이 아직 도는 중이거나 확인 못 한 것이면 남긴다(값이 나갔을 수 있다).
      const seen = new Set(), names = out.map((s) => new Set(s.jobs.filter((j) => j.state !== "failed").map((j) => j.key)));   // '이미 보냄'으로 건너뛴 것은 앞의 것을 가리지 않는다 — 결과는 앞의 것에 있다
      for (let i = out.length - 1; i >= 0; i--) { const s = out[i];
        s.jobs = s.jobs.filter((j) => !j.old && !(j.name && seen.has(j.key) && TERMINAL.has(j.state) && j.state !== "unknown") && !(j.state === "skipped" && names.slice(0, i).some((n) => n.has(j.key))));
        for (const j of s.jobs) if (j.name) seen.add(j.key); }
      out = out.filter((s) => s.jobs.length);
    }
    for (const s of out) for (const j of s.jobs) { delete j.ids; delete j.key; if (j.state !== "unknown") delete j.ask; }
    const done = out.every((s) => s.jobs.every((j) => TERMINAL.has(j.state)));
    if (done || Date.now() >= until) return { sends: out, all_terminal: done };
    await new Promise((r) => setTimeout(r, 1500));
  }
}
// 됐는데 모자란 것 — '완료 N' 바로 옆에 이름 · 개수 · 까닭
const shortSay = (jobs) => { const xs = jobs.filter((j) => j.short); return xs.length ? `(이 가운데 모자람 ${xs.length} — ${xs.slice(0, 3).map((j) => `${j.name}: ${j.reason || `${j.short}개 모자람`}`).join(" / ")}${xs.length > 3 ? ` 외 ${xs.length - 3}개` : ""})` : ""; };
// send 없이 부르면 12시간치가 다 온다(많게는 3만 6천 자, 12/27) — 끝난 것은 개수만, 도는 중 · 실패 · 확인 못 함 · 모자란 것만 자세히. 파일이 몇 개 안 되면 바로 열어 보게 붙인다
const FILES_INLINE = 12;
function briefSends(sends) {
  const files = sends.reduce((a, s) => a + s.jobs.reduce((b, j) => b + (j.files?.length || 0), 0), 0), few = files <= FILES_INLINE;
  return sends.map(({ jobs, ...s }) => {
    const quiet = (j) => (j.state === "done" && !j.short) || j.state === "skipped", c = {};
    for (const j of jobs) c[j.state] = (c[j.state] || 0) + 1;
    const open = jobs.filter((j) => !quiet(j)), got = few ? jobs.filter(quiet).flatMap((j) => j.files || []) : [];
    return { id: s.id, app: s.app, at: s.at, ended: s.ended, counts: c, ...(open.length && s.stop ? { stop: s.stop } : {}), ...(open.length ? { jobs: open } : {}), ...(got.length ? { files: got } : {}) };
  });
}
// 모델 → 사내 쓰는 법에서 그 모델 절. 앱의 모든 모델이 여기 있어야 한다(요구 R38 — 시험이 추천표 · 앱 표의 모델 전부와 맞춰 본다).
// base = 그 모델도 앞의 공통 절을 함께 읽는가(시댄스는 0~12절이 본문이고 절은 다른 점만).
export const GUIDE_SECTIONS = {
  image: [[/^gpt-image/i, 15], [/^gemini-.*image|nano-banana/i, 16], [/^seedream/i, 10], [/^flux-.*image/i, 11], [/^recraft/i, 12], [/^ideogram/i, 13], [/^muse-image/i, 14]],
  video: [[/seedance-2-6/i, 16, "0~12절"], [/seedance/i, 8, "0~12절"], [/^happywan/i, 13], [/^minimax/i, 14], [/^kling/i, 15], [/^flux-.*video/i, 17], [/^muse-video/i, 18], [/^gemini-omni/i, 19]],
};
export const guideSection = (id, kind) => (GUIDE_SECTIONS[kind === "video" ? "video" : "image"].find(([re]) => re.test(String(id))) || []).slice(1);
// 긴 문서는 커넥터가 36,000자씩 나눠 준다(connector/mcp.js paginate) — 그 절이 몇 번째 부분인지 같은 규칙으로 센다
export function partsOf(text, n, size = 36000) {
  const parts = []; let buf = "";
  for (const line of String(text).split("\n")) { if (buf.length + line.length + 1 > size && buf) { parts.push(buf); buf = ""; } buf += (buf ? "\n" : "") + line; }
  if (buf) parts.push(buf);
  const has = (p, i) => new RegExp(`^## ${i}\\. `, "m").test(p), from = parts.findIndex((p) => has(p, n));
  if (from < 0) return [];
  const next = parts.findIndex((p) => has(p, n + 1)), to = next < 0 ? parts.length - 1 : Math.max(from, parts[next].search(new RegExp(`^## ${n + 1}\\. `, "m")) > 0 ? next : next - 1);
  return Array.from({ length: to - from + 1 }, (_, i) => from + i + 1);
}
// 저장소 글을 통째로 받아 5분 두고 쓴다(커넥터와 같은 간격 — main 에 올린 지침이 금방 온다). 못 받으면 옛 사본
const repoFail = new Map();   // 못 받은 때 — 옛 사본이 있으면 1분은 다시 안 감(GitHub 가 막힌 PC 에서 부를 때마다 5초씩 기다리지 않게)
async function repoText(rel, name) {
  const f = path.join(STATE, name);
  let s = "";
  try { if (Date.now() - fs.statSync(f).mtimeMs < 300e3) s = fs.readFileSync(f, "utf8"); } catch {}
  if (!s && !(Date.now() - (repoFail.get(name) || 0) < 60e3 && fs.existsSync(f))) {
    try { const r = await fetch(`${RAW_BASE}${rel}?v=${Math.floor(Date.now() / 300e3)}`, { signal: AbortSignal.timeout(5000) }); const t = r.ok ? await r.text() : ""; if (t.length > 200 && /^#/m.test(t) && !/^\s*<(?:!doctype|html)/i.test(t)) { s = t; fs.mkdirSync(STATE, { recursive: true }); writeAtomic(f, s); } } catch {}   // 200 이라도 빈 글 · 로그인 화면이면 옛 사본을 지킨다
    if (s) repoFail.delete(name); else repoFail.set(name, Date.now());
  }
  if (!s) try { s = fs.readFileSync(f, "utf8"); } catch {}
  return s;
}
// 모델 → 읽을 프롬프트 지침(topic): 사내 쓰는 법의 그 모델 절(어느 part 인지까지) + 공식 가이드 표(official/VERSIONS.md — 매일 동기화)의 맞는 줄
async function guideTopicsFor(id, kind) {
  const topic = kind === "video" ? "seedance-prompting" : "image-prompting", [n, base] = guideSection(id, kind);
  const [md, doc] = await Promise.all([repoText("official/VERSIONS.md", "versions.md"), n ? repoText(`references/${topic}.md`, `${topic}.md`) : ""]);
  const parts = n && doc ? partsOf(doc, n) : [];
  const out = [{ topic, ...(n ? { section: n } : {}), ...(parts.length && !base ? { part: parts[0] } : {}),
    why: `사내 쓰는 법 — ${n ? `이 모델은 ${base ? `${base} + ` : ""}${n}절${parts.length ? `(part ${parts.join(" · ")})` : ""} · 고른 모드의 줄까지` : "먼저"}. 사용자가 다른 형식을 말하면 그쪽` }];
  const rows = md.split("\n"); const start = rows.findIndex((l) => /^\| 앱 모델 ID/.test(l));
  for (const l of start < 0 ? [] : rows.slice(start + 2)) {
    if (!l.startsWith("|")) break;
    const [pat, top] = l.split("|").slice(1, 3).map((c) => [...c.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
    if ((pat || []).some((p) => /^[\w.*-]{1,60}$/.test(p) && (() => { try { return new RegExp(p, "i").test(id); } catch { return id.includes(p); } })()))
      for (const t of top || []) if (/^official:/.test(t)) out.push({ topic: t, why: (/<앱 mode>/.test(t) ? "<앱 mode> 를 고른 모드 id 로(그 모드 절만)" : "공식 가이드") + (/★\s*$/.test(l.split("|").at(-2) || "") ? " — 사내 절을 맞춘 뒤 바뀌었다, 이번엔 꼭 읽기" : "") });
  }
  return out;
}
// 쓰는 법을 필요한 절만(요구 R42, 12/25 사용자 "너무 자주 확인하면 병목") — 커넥터는 36,000자씩 잘라 줘서 한 모델 절을 읽으려면 남의 절까지 두 부분을 받아야 했다
// (LLM 시험: 첫 일 평균 17만 자 · 일이 바뀔 때마다 8만 자). 여기서는 절로 나눠, 이 대화에 아직 안 준 절만 준다.
export function guidePieces(doc, kind) {   // [{ key, text }] — '머리', '1', … 영상 8절은 모드마다('8', '8-0', …), 17절 앞머리는 18절도 쓰니 따로('17공통')
  const out = [{ key: "머리", text: "" }];
  for (const l of String(doc).replace(/\r/g, "").split("\n")) {
    const h = l.match(/^## (\d+)\. /), s = kind === "video" ? l.match(/^\*\*(8-\d+)\. /) : null;
    if (h) out.push({ key: kind === "video" && h[1] === "17" ? "17공통" : h[1], text: "" });
    else if (s && /^8/.test(out.at(-1).key)) out.push({ key: s[1], text: "" });
    else if (out.at(-1).key === "17공통" && /^모드마다 쓰는 법은/.test(l)) out.push({ key: "17", text: "" });
    out.at(-1).text += l + "\n";
  }
  return out;
}
// 시댄스 모드 → 8절의 그 모드 것. 모드를 같이 주면 다른 모드 · 긴 예(9절) · 참고 목록(10절)은 빼고 준다 — 모드가 바뀌면 그 모드 것만 더 온다
const MODE_KEYS = { text_to_video: ["8-1", "9"], image_to_video_first: ["8-2", "9"], image_to_video_first_last: ["8-3", "9"], multimodal_reference: ["8-4", "9"], edit_video: ["8-5", "8-6"], extend_video: ["8-7", "8-8"] };
const MODE_SPOT = "글→영상 8-1 · 첫 프레임 8-2 · 첫·끝 8-3 · 레퍼런스 8-4 · 그림 편집 8-5 · 소리 편집 8-6 · 연장 8-7(뒤) · 8-8(앞)";
export function guideNeed(id, kind, keys, mode = "") {   // 그 모델로 쓸 때 읽을 절 — 문서 맨 위 '읽을 곳' 표와 같다(모드를 안 주면 모든 모드)
  const [n, base] = guideSection(id, kind), pre = (k) => +String(k).split("-")[0];
  const common = kind !== "video" ? (k) => k === "머리" || pre(k) <= 4
    : mode === "text_to_video" && keys.includes("2") ? (k) => k !== "2" && guideNeed(id, kind, keys.filter((x) => x !== "2"), mode).includes(k)   // 글로만 만드는 영상 — 레퍼런스 쓰는 법(2절)은 레퍼런스가 생기면
    : base || n === 8 ? (k) => k === "머리" || (pre(k) <= 12 && (!MODE_KEYS[mode] || !(/^8-[1-9]$/.test(k) || k === "9" || k === "10") || MODE_KEYS[mode].includes(k) || (k === "8-9" && /seedance-2-0/i.test(id))))
    : (k) => k === "머리" || (pre(k) <= 7 && k !== "3") || ["8", "8-0", "8-10", "11", "12"].includes(k);   // 8-1~8-9 는 시댄스 모드 — 다른 모델은 제 절에 모드마다 다 있다
  return keys.filter((k) => common(k) || (n && k === String(n)) || ([17, 18].includes(n) && k === "17공통"));
}
// 늘 주지 않는 절 — 이번 일이 여기 맞을 때만 더 받는다(12/25 사용자 "필요한 것만 안내하고 나머진 찾아보기"). 문서 '읽을 곳' 표와 같은 말로 둔다
export const GUIDE_LATER = {
  image: [["5", "인물 · 소품 시트 · 공간 플레이트 · 콘티 · 영상에 쓸 첫/끝 프레임 · 간판이나 화면 속 글자 · 투명 요소 · 음식 · 흑백 · 손이 하는 일 · 사람이 많은 장면"], ["6", "있는 그림 고치기 · 다시 만들기 · 거절됐을 때 · 유명인이나 상표나 아이가 나올 때"], ["8", "아나모픽 룩"], ["9", "GIF · SVG"]],
  quality: [["5 7", "컷이 둘 이상 · 이어지는 클립 · 인물 여럿"], ["8", "걷기 · 싸움 · 깨지기 · 변신 · 춤 · 거울이나 물 반사 · 크기 비교 · 아이 · 블록아웃 영상 · 거절됐을 때"], ["9", "장르 틀 — 제품 · 음식 · 패션 · 추격 · 공포 · 동물 · 차 안 · 드론 · 타임랩스 · 세로 숏폼 · 광고"], ["10", "결과가 이상할 때"]],
};
const guideKind = (id) => (GUIDE_SECTIONS.video.some(([re]) => re.test(id)) && !GUIDE_SECTIONS.image.some(([re]) => re.test(id)) ? "video" : "image");
const GUIDE_CHARS = 36000;   // 한 번에 주는 양 — 커넥터와 같다(클라이언트의 도구 답 한도)
// GPT(Codex)는 도구 답이 10,000토큰(UTF-8 40,000바이트)을 넘으면 앞뒤 20,000바이트만 남기고 가운데를 지운다 — 한글 36,000자는 6만 바이트라
// 12/4~12/8 GPT 대화 23건 모두 지침 가운데가 사라져 있었다(12/25, 요구 R44). GPT 에는 바이트로 재서 더 잘게, 클로드는 한 번에 받으니 그대로
const guideRoom = () => (isCodex() ? { size: (s) => Buffer.byteLength(JSON.stringify(s)), max: 35000, tail: 1500, over: 36000 } : { size: (s) => s.length, max: GUIDE_CHARS, tail: 1000, over: GUIDE_CHARS + 1000 });
// 글을 한도 안의 부분들로 — blocks 는 되도록 안 자르는 덩어리([{ key, text }]), 한 덩어리가 한도보다 크면 줄에서 자른다. 끝에 몇 줄만 남으면 앞에 붙인다(379자 받으러 한 번 더 부르지 않게)
function guideSplit(blocks) {
  const { size, max, tail, over } = guideRoom(), parts = [{ text: "", done: [] }];
  for (const { key, text: t } of blocks) {
    if (parts.at(-1).text && size(parts.at(-1).text + t) > max) parts.push({ text: "", done: [] });
    if (size(t) <= max) parts.at(-1).text += t;
    else for (const l of t.split("\n")) { if (parts.at(-1).text && size(parts.at(-1).text + l) + 1 > max) parts.push({ text: "", done: [] }); parts.at(-1).text += l + "\n"; }
    parts.at(-1).done.push(key);
  }
  if (parts.length > 1 && size(parts.at(-1).text) < tail && size(parts.at(-2).text + parts.at(-1).text) <= over) { const last = parts.pop(); parts.at(-1).text += last.text; parts.at(-1).done.push(...last.done); }
  return parts;
}
// 지침 글을 이 도구로 — GPT 에서 가운데가 잘리는 앱 규칙, 대화가 요약돼 안 보이는 시작 지침(12/25 부터 짧아서 한 번에 온다 — 요구 R45)
const GUIDE_DOCS = { start: "GUIDE.md", "app-rules": "references/app-rules.md" };
async function guideDoc(name, part) {
  const doc = await repoText(GUIDE_DOCS[name], GUIDE_DOCS[name].split("/").at(-1)), all = doc.replace(/\r/g, "").split(/(?=^## )/m).map((t) => ({ key: (t.match(/^## (\d+)\./) || [])[1] || t.slice(0, 20), text: t }));
  if (all.length < 3) return { error: `지침을 못 받았다(네트워크) — freewill_guide("${name}") 로` };
  const parts = guideSplit(all);
  const i = Math.min(Math.max(1, Math.floor(+part) || 1), parts.length);
  return { text: `[${name}]\n\n${parts[i - 1].text.trimEnd()}\n\n---\n(${i}/${parts.length} — ${i < parts.length ? `이어서 freewill_models(guide="${name}", part=${i + 1})` : "끝"})` };
}
// 견적에서 가장 자주 되돌아온 것(12/27 — 엘리먼트 미등록 · 안 묶인 레퍼런스 줄) — 쓰기 전에 먼저 보인다
const SD_FIRST = "[쓰기 전에 — 견적에서 자주 되돌아오는 것: ① 다시 쓸 인물 · 장소 · 소품은 먼저 엘리먼트로 등록하고(freewill_seedance elements.add) @{이름} 으로 부른다 ② 레퍼런스 블록은 줄마다 @{이름} 이나 [Image N] 으로 시작한다. ③ 말도 화면 글자도 없는 장면이면 그 작업(모두면 defaults)에 no_dialogue: true, 음악도 없으면 no_music: true — 정해진 문장을 견적 도구가 넣는다]";
async function guideText(name0, want = "need", part = 1, mode = "", app = "") {
  const id = String(name0).trim().replace(/\s+/g, "-"), known = ["image", "video"].some((k) => guideSection(id, k).length);
  if (!known && !SEND[app]) return { error: `'${name0}' 는 쓰는 법에 없는 이름이다 — freewill_models 목록의 앱 모델 ID 로 다시(예: dreamina-seedance-2-5-260628). 새로 들어온 모델이라 절이 없으면 app 을 같이 주면 그 앱의 공통 절을 준다` };
  const kind = known ? guideKind(id) : app === "seedance" ? "video" : "image", qual = /^quality\b/.test(want), topic = qual ? "seedance-quality" : kind === "video" ? "seedance-prompting" : "image-prompting", [n, base] = guideSection(id, kind);
  if (qual && kind !== "video") return { error: "quality 는 영상 모델에만 있다 — 이미지는 guide=\"need\"" };
  if (!Object.hasOwn(MODE_KEYS, mode)) mode = "";
  const doc = await repoText(`references/${topic}.md`, `${topic}.md`);
  if (!/^## 1\. /m.test(doc)) return { error: `쓰는 법을 못 받았다(네트워크) — freewill_guide("${topic}") 로 받아 맨 위 '읽을 곳' 표대로 읽는다` };
  const all = guidePieces(doc, qual ? "" : kind), keys = all.map((p) => p.key), sd = kind === "video" && (n === 8 || !!base);
  if (!qual && n && !keys.includes(String(n))) return { error: `받은 글에 ${n}절이 없다(받다 끊긴 듯) — 잠시 뒤 다시, 급하면 freewill_guide("${topic}")` };
  // 품질 문서(영상)는 쓰기 전에 볼 절만 — 10절 증상표는 결과가 이상할 때, 3절(대사 표시)은 시댄스만(그 문서 '읽을 곳' 표)
  const need = qual ? keys.filter((k) => ["1", "2", "3", "4", "6"].includes(k) && (sd || k !== "3")) : guideNeed(id, kind, keys, mode), later = GUIDE_LATER[qual ? "quality" : kind] || [], read = (G.guideRead ||= new Map());
  const sig = (k) => crypto.createHash("sha1").update(all.find((p) => p.key === k).text).digest("hex").slice(0, 12), had = (k) => read.get(`${topic}#${k}`) === sig(k);
  // 이름은 짧게 — 잇따른 절은 "0~7절", 영상 8절의 모드들은 한 묶음
  const name = (ks) => { const out = []; for (const k of ks) { const l = out.at(-1), m = String(k).match(/^(8-)?(\d+)$/); if (m && l && l.pre === (m[1] || "") && l.to + 1 === +m[2]) l.to = +m[2]; else out.push(k === "8" && kind === "video" && !qual ? { raw: "8절 머리말(모드 절은 아래 적힌 것만)" } : m ? { pre: m[1] || "", from: +m[2], to: +m[2] } : { raw: k === "17공통" ? "17절 공통" : k }); }
    return out.map((x) => x.raw || `${x.pre}${x.from}${x.to > x.from ? `~${x.pre}${x.to}` : ""}절`).join(" · "); }, call = (g, p) => `freewill_models(model="${id}", guide="${g}"${mode && /^(need|all)$/.test(g) ? `, mode="${mode}"` : ""}${p ? `, part=${p}` : ""})`;
  // 모델을 바꾸면 앞 모델의 쓰는 법이 대화에 남아 있다 — 어느 절의 틀로 쓸지 늘 먼저 적는다(12/25 사용자 "모델끼리 안 꼬이니?")
  const before = (kind === "video" ? [13, 14, 15, 16, 17, 18, 19] : [10, 11, 12, 13, 14, 15, 16]).filter((k) => k !== n && read.has(`${topic}#${k}`));
  const rule = qual ? `다 쓰고 나서 1절 열 가지로 대조한다.${sd ? "" : " 여기 시댄스만의 것 — 1절 6 '부정문은 쓰지 않는다' · 정수 초(해피완 · 클링) · 대사 { } 같은 표시 — 은 옮기지 않는다: 대사 · 소리 · 빼 달라는 말은 그 모델 절대로."}` : !n ? "" : `이번 일은 ${sd ? `시댄스 틀(3절 블록 · 8절 모드${n === 16 ? " · 16절" : ""})` : `${n}절의 틀`}로 쓴다.${before.length ? ` 앞서 준 다른 모델의 절(${before.map((k) => `${k}절`).join(" · ")})의 틀 · 표기는 섞지 않는다.` : ""}` +
    (kind === "video" && !sd ? " 3절 블록 이름 · 대사 { } · 효과음 < > · 【】 은 시댄스 것이다 — 제 절이 된다고 할 때만." : "");
  const laterNote = () => { const l = later.filter(([k]) => !k.split(" ").every(had)); return l.length ? `\n[이번 일이 여기 맞으면 그 절도 먼저 받는다 — ${l.map(([k, w]) => `${w} → guide="${qual ? "quality " : ""}${k}"`).join(" / ")}]` : ""; };
  // 나눈 글은 지침마다 따로 기억한다 — 자리가 하나라, 1부분 뒤에 품질(quality)을 받고 part=2 를 부르면 "이미 다 줬다"만 가고 11~12절(연기)이 빠졌다(12/26 실사용 검수)
  const plans = G.guidePlan instanceof Map ? G.guidePlan : (G.guidePlan = new Map()), pkey = [id, want, mode].join("|");
  let plan = part > 1 ? plans.get(pkey) : null;
  if (!plan) {
    const one = String(want).replace(/^quality\s*/, "").replace(/절$/, "").trim(), fill = want === "need" || want === "quality", ones = one.split(/[\s,·]+/).filter(Boolean), known1 = ones.every((o) => keys.includes(o) || (o === "8" && keys.some((k) => /^8-/.test(k)))),
      pick = want === "all" ? need : fill ? need.filter((k) => !had(k)) : known1 ? keys.filter((k) => ones.some((o) => k === o || (o === "8" && /^8-/.test(k)) || (o === "17" && k === "17공통"))) : [];   // "5 7" 처럼 여러 절도 한 번에
    if (!pick.length && !fill) return { error: `${topic} 에 '${want}' 절이 없다 — 있는 절: ${keys.slice(1).join(" · ")}. 아직 안 준 것만은 guide="need", 전부 다시는 "all"` };
    // 이번 일이 맞으면 더 읽을 절 — 처음뿐 아니라 '이미 다 줬다'고 할 때도 알린다(12/25 재시험: 같은 대화의 두 번째 일 '옷 입히기'에서 목록이 없어 고치기 절을 기억으로 찾아갔다)
    if (!pick.length) return { text: `이 모델에 필요한 절(${name(need.filter((k) => k !== "머리"))})은 이 대화에서 이미 다 줬다 — 다시 받지 않고 그대로 쓴다. ${rule} ${qual ? "" : `이번 일이 앞의 일과 다르면 앞서 받은 ${kind === "video" ? "8-0" : "1절"} '찾아보기' 표에서 이번 일의 줄을 다시 본다.`}${laterNote()}\n` +
      `${sd && !qual ? `이번 모드의 것만 다시 보려면 절 번호로(${MODE_SPOT}) — ${call(mode ? MODE_KEYS[mode][0] : "8-5")}. ` : ""}그 글이 지금 안 보이면(대화가 요약됐거나 다른 에이전트가 받은 것) ${qual ? `볼 절만 ${call("quality 2")} 처럼.` : `볼 절 하나만 ${call(sd ? "8-5" : String(n || 1))} 처럼, 통째로는 ${call("all")}.`}` };
    // '읽을 곳' 표는 부분 번호로 받을 때의 것이라 여기서는 뺀다
    const parts = guideSplit(pick.map((k) => ({ key: k, text: all.find((p) => p.key === k).text.replace(/^\*\*읽을 곳[^\n]*\n\n?(?:\|[^\n]*\n)*\n?/m, "").replace(/^## 17\. .*/, (h) => (k === "17공통" && n === 18 ? "## 17 · 18절 공통 — FLUX 와 Muse 가 같이 쓰는 것(FLUX 만의 내용은 빠져 있다)" : h))
        .replace(/^/, k === "17" && !pick.includes("17공통") ? "## 17. FLUX Video 일 때(앞머리 '공통'은 이 대화에서 이미 준 것)\n\n" : "") })));
    plan = { id, want, mode, parts, pick, sigs: Object.fromEntries(pick.map((k) => [k, sig(k)])), skip: fill ? need.filter((k) => k !== "머리" && !pick.includes(k)) : [] };
    plans.delete(pkey); plans.set(pkey, plan); while (plans.size > 6) plans.delete(plans.keys().next().value);
    if (part > 1 && fill && pick.length < need.length) part = 1;   // 나눈 기억이 없는데 아직 안 준 절이 있다 — 그 절들을 처음부터 준다
  }
  const left = Array.from(plan.parts.keys()).find((x) => plan.parts[x].done.some((k) => !had(k)));   // 건너뛴 부분이 있으면 '다 줬다'고 하지 않는다
  if (part > 1 && Math.floor(+part) > plan.parts.length) return { text: `이 글은 ${plan.parts.length}부분뿐이다 — ${left === undefined ? `이미 다 줬다. 받은 글 그대로 쓴다(지금 안 보이면 ${call("all")}).` : `아직 안 준 부분이 있다: ${call(want, left + 1)}`}` };   // 없는 부분을 부르면 같은 5만 바이트가 다시 갔다(12/25 LLM 시험)
  const i = Math.min(Math.max(1, Math.floor(+part) || 1), plan.parts.length), p = plan.parts[i - 1];
  for (const k of p.done) read.set(`${topic}#${k}`, plan.sigs[k]);   // 준 글의 지문 — 받는 사이 문서가 바뀌었으면 다음에 새 절이 온다
  const star = i === plan.parts.length && want === "need" ? (await guideTopicsFor(id, kind)).filter((g) => /★|꼭 읽기/.test(g.why)).map((g) => `freewill_guide("${g.topic}")`) : [];
  const head = i === 1 ? `${plan.parts.length > 1 ? `(1/${plan.parts.length} 부분 — 끝의 안내대로 이어서 받는다) ` : ""}[${topic} — ${id}] ${rule}\n[준 절: ${name(plan.pick.filter((k) => k !== "머리"))}${plan.skip.length ? ` · 이 대화에서 이미 준 절(다시 안 줌): ${name(plan.skip)}` : ""}]${n ? "" : " 이 모델만의 절은 없다 — 공통 절과 freewill_models(model) 의 promptGuides 로 쓴다"}` +
    `${/^(need|quality|all)$/.test(want) ? laterNote() : ""}${sd && !qual && /^(need|all)$/.test(want) ? `\n${SD_FIRST}` : ""}\n\n` : "";
  const tail = i < plan.parts.length ? `\n---\n(${i}/${plan.parts.length} — 이어서 ${call(want, i + 1)})` : `\n---\n(${plan.parts.length > 1 ? `${i}/${plan.parts.length} — ` : ""}끝) ${qual ? "" : star.length ? `공식이 바뀌었으니 이번엔 ${star.join(" · ")} 도 읽는다. ` : "공식 가이드는 예시를 더 볼 때만. "}` +
    `다른 절이 필요하면 guide 에 절 번호(예: "${qual ? "quality 10" : kind === "video" ? "8-5" : "11"}"). ${sd && mode && !qual ? "모드가 바뀌면 mode 만 바꿔 다시. " : ""}${kind === "video" && !qual && !read.has("seedance-quality#2") ? `연기 · 대사 · 카메라 품질은 ${call("quality")} — 이 대화에 아직 안 줬다. ` : ""}다음: 프롬프트 → 보내는 법(freewill_guide("${kind === "video" ? "send-seedance" : "send-nanobanana"}") — 이 대화에서 아직 안 읽었으면) → freewill_estimate`;
  return { text: head + p.text.trimEnd() + "\n" + tail };
}
// 모델을 고르기 전 — '하려는 일 → 모델' 표가 든 절 하나만(12/25 시험: 표가 어디 있는지만 알려 주고 받을 길이 없었다). 준 것으로 적어 나중에 다시 안 준다
async function guidePick(app) {
  const kind = app === "seedance" ? "video" : "image", topic = kind === "video" ? "seedance-prompting" : "image-prompting", key = kind === "video" ? "8-0" : "1";
  const [doc, a] = await Promise.all([repoText(`references/${topic}.md`, `${topic}.md`), readApps().catch(() => ({}))]), p = guidePieces(doc, kind).find((x) => x.key === key);
  // 표는 '계열 SOTA' 로 적혀 있다 — 이 PC 앱의 실제 이름을 같이 줘서 목록을 또 부르지 않게(12/25 실사용 검수)
  const ms = (a.models || []).filter((m) => m.app === app), sota = ms.map((m) => [String(m.summary || "").match(/^([^(.]{2,24}?) 계열 SOTA/)?.[1], m.id]).filter(([f]) => f);
  const names = !ms.length ? "이 PC 앱에서 모델 이름을 못 읽었다(앱이 꺼졌으면 켜 달라고 한다) — 공식 이름은 freewill_guide(\"models\")"
    : `이 PC 앱에 있는 모델(여기 없는 것은 권하지 않는다) — ${sota.length ? `계열 SOTA: ${sota.map(([f, id]) => `${f} = ${id}`).join(" · ")}. ` : ""}전체: ${ms.map((m) => m.id).join(" · ")}`;
  if (!p || p.text.length < 200) return { error: `고르는 표를 못 받았다(네트워크) — freewill_guide("${topic}") 로` };
  (G.guideRead ||= new Map()).set(`${topic}#${key}`, crypto.createHash("sha1").update(p.text).digest("hex").slice(0, 12));
  return { text: `하려는 일에 맞는 모델을 이 표에서 고른다(사용자가 말한 모델이 먼저). 고른 뒤 사양은 freewill_models(model), 쓰는 법은 freewill_models(model, guide="need")${kind === "video" ? " — 시댄스는 mode 도" : ""}. 추천 이유 · 값까지 보려면 freewill_models(app).\n${names}\n\n${p.text}` };
}
// 확인할 때 — 그 모델 절을 이 대화에서 준 적이 없으면 한 번만 짚는다(자기 프롬프트를 그대로 쓰는 일은 빼고)
function guideNudge(jobs) {
  const d = jobs?.defaults || {}, read = (G.guideRead ||= new Map());   // 사용자 형식은 작업 → defaults → 맨 위(보내기 스크립트와 같은 순서)
  const ids = [...new Set((jobs?.jobs || []).filter((j) => !(j.user_format ?? d.user_format ?? jobs.user_format)).map((j) => j.model ?? d.model).filter(Boolean).map(String))];
  const miss = ids.filter((id) => { const kind = guideKind(id), [n] = guideSection(id, kind); return n && !read.has(`${kind === "video" ? "seedance-prompting" : "image-prompting"}#${n}`) && !read.has(`nudge#${id}`); });
  for (const id of miss) read.set(`nudge#${id}`, "1");
  return miss.length ? `쓰는 법 — 이 도구로 ${miss.join(" · ")} 의 절을 준 적이 없다. 이미 freewill_guide 로 읽었거나 사용자 프롬프트 그대로면 넘어가고, 아니면 freewill_models(model, guide="need") 로 읽어 프롬프트를 맞춘 뒤 다시 확인한다` : "";
}
// 앱 상태 · 모델 — read-local-apps --json(커넥터가 주는 것과 같은 스크립트의 사본) 을 돌린다
async function readApps(extra = []) {
  const f = F("scripts/read-local-apps.mjs");
  if (!fs.existsSync(f)) return { error: "이 판에 앱 읽기 스크립트가 없음 — 새 대화에서 다시(급하면 freewill_script(\"read-local-apps\") 를 명령으로)" };
  const r = await runAsync([f, "--json", ...extra], { env: envWith(await catalogFile()), timeout: 90000 });
  try { return JSON.parse(String(r.stdout || "").trim()); } catch { return { error: `앱 읽기 실패: ${String(r.stderr || r.stdout || r.error?.message || "").slice(0, 400)}` }; }
}

const openSystem = (target) => {
  try {
    if (process.platform === "win32") spawn("explorer.exe", [target], { detached: true, stdio: "ignore" }).unref();
    else spawn(process.platform === "darwin" ? "open" : "xdg-open", [target], { detached: true, stdio: "ignore" }).unref();
  } catch {}
};

// ---------- 도구 ----------
// 동시에 만드는 수 — 보내기 스크립트의 MAX_IN_FLIGHT 와 같은 값(tools/mcp-shape-test.mjs 가 견줌). 시작 응답에 숫자로 준다(매그니픽 magnific_start 의 concurrency 처럼, 요구 R43)
export const CONCURRENCY = { nanobanana: 10, seedance: 6, note: "이미지는 앱 전체 10장 · 영상은 프로젝트마다 6개까지 함께 만든다. 넘는 것은 도구가 기다렸다 이어서 보내니 나눠 보내거나 다시 보내지 않는다 — 느리면 freewill_wait 로 계속 기다린다" };
const APP_ONLY = { ui: { visibility: ["app"] } }, BOTH = { ui: { visibility: ["model", "app"] } }, MODEL_ONLY = { ui: { visibility: ["model"] } };   // 반영(파일 옮기기 · 지우기) · 설정은 화면이 못 부름
const obj = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
export const TOOLS = [
  // 선택 카드(12/6 사용자 "무슨 권한이든 당연히 옵션이") — GPT '전체 권한'은 MCP 선택 창(freewill_ask)을 띄우지 않고 저절로 닫는다.
  // 같은 질문을 채팅 안 카드의 버튼으로: 누르면 답이 채팅 글로 온다(GPT 는 바로 들어감 · Claude 는 입력칸). 돈 · 파일 안 건드림.
  { name: "freewill_choose", title: "선택 카드(버튼)",
    description: "마지막 수단 — 앱 자체 질문 창(Claude AskUserQuestion · GPT request_user_input_async)이 있으면 이것을 쓰지 않는다. 그 창도 없고 freewill_ask(선택 창)도 없거나 '바로 닫혔다 · 못 띄운다'고 돌아올 때만, " +
      "확인 카드나 선택지 질문을 채팅 안 버튼 카드로 띄우고 그 턴을 끝낸다(번호로 글로 묻지 않는다) — 사용자가 누르면 고른 답이 이 대화에 글로 온다. 질문 1~4개, 질문마다 선택지 2~6개(multi 면 여러 개), 자유 입력이 필요하면 note.",
    inputSchema: obj({ message: { type: "string", description: "카드 위에 보일 글 — 확인 카드 요약 또는 질문 설명" },
      questions: { type: "array", minItems: 1, maxItems: 4, items: { type: "object", properties: {
        title: { type: "string", description: "질문 — 예: \"이대로 생성할까요?\"" },
        options: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 6, description: "선택지 글 그대로 — 예: [\"생성\", \"고치기\", \"취소\"]" },
        default: { type: "string", description: "미리 골라 둘 선택지(선택)" }, multi: { type: "boolean", description: "여러 개 고르기(선택)" } }, required: ["title", "options"] } },
      note: { type: "string", description: "자유 입력 칸 제목(선택) — 예: \"고칠 점\"" } }, ["message", "questions"]),
    annotations: { readOnlyHint: true, openWorldHint: false },
    get _meta() { const u = `${UI}?v=${UI_VER()}`; return { ui: { resourceUri: u }, "ui/resourceUri": u, "openai/outputTemplate": u }; } },
  // 지난 작업 찾기(12/6 타사 비교 검수 — 힉스필드 show_generations · 매그니픽 creations_list 처럼 지난 결과를 찾는 길). 화면 없음
  { name: "freewill_works", title: "지난 작업 찾기",
    description: "최근 작업 폴더 목록(이름 · 결과 수 · 이미지/영상 · 마지막 결과 시각 · 작업 폴더)을 준다 — 사용자가 '지난번 · 그때 · 다른 작업 · 어제 만든 거'를 말하는데 작업 폴더를 모를 때. " +
      "사용자가 말한 것이 분명하면 그 work 로 이어 가고(고르기 · 정리 · 저장이면 freewill_review(work), 다시 만들기면 freewill_estimate 의 jobs.work), 아니면 이름 · 날짜로 골라 달라고 한다(경로는 보이지 않는다). 돈 안 듦 · 화면 없음.",
    inputSchema: obj({ limit: { type: "number", description: "몇 개까지(1~20, 기본 8)" } }),
    annotations: { readOnlyHint: true, openWorldHint: false } },
  // 검수 페이지(12/8 — 채팅 안 보드 대신 예전 검수 페이지. 사용자 "원래 우리 진짜 검수 보드(로컬 서버 띄우는 거) 있었으니까"). 화면 없음 — 사용자 브라우저에 연다
  { name: "freewill_review", title: "검수 페이지 열기(고르기 · 정리 · 저장)",
    description: "작업의 결과를 고르고 정리 · 저장하는 검수 페이지(이 PC 의 로컬 페이지)를 사용자 브라우저에 연다 — OK · 보류 · 탈락을 고르고 '저장'을 누르면 그 자리에서 파일이 정리되고(OK 제자리 · 보류 hold/ · 탈락은 우리 사본만 지움 — 앱 원본은 남음) 회차가 남는다. " +
      "사용자가 고르기 · 정리 · 저장 · 검수 · 프롬프트 북을 원할 때, 그리고 보내기 전에 레퍼런스를 그림으로 보여 줄 때('보낼 것' 칸)만 — 결과가 나왔다고 저절로 열지 않는다(결과는 앱 화면에서 보고 나노바나나 즐겨찾기 · 시댄스 카드 ★ 로 고른다). 돈 안 듦 · 채팅 안 화면 없음.",
    inputSchema: obj({ work: { type: "string", description: "작업 폴더 절대 경로(freewill_send · freewill_wait 결과의 work) — 모르면 freewill_works 로" },
      open: { type: "boolean", description: "사용자 브라우저에 바로 열기(기본 true). false 면 주소만" } }, ["work"]),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  // 취향(12/6 타사 비교 검수 — 매그니픽 account_defaults_get/set 처럼). 화면 없음
  { name: "freewill_prefs", title: "취향 저장(다시 안 묻게)",
    description: "기본값 기억하기('앞으로 · 늘 · 기본으로 …') — 대화마다 다시 묻던 것을 이 PC 사용자 설정으로 저장 · 읽는다: 새 작업을 둘 자리(workRoot) · 시댄스 2.5 출력 형식(videoFormat mov · mp4) · 검수 화면 늘 쓰기(review) · 프롬프트 북 OK 한 것만(book). 다른 메모리 기능 말고 이것으로. " +
      "저장된 값은 freewill_apps 결과의 prefs 에도 실리니 그게 있으면 다시 묻지 않는다. 사용자가 '앞으로 늘 …' 하고 정하면 set 으로 저장, '다시 물어 줘'면 clear. " +
      "과금 · 탭은 저장하지 않는다(사람이 매번 고름). set · clear 없이 부르면 지금 값만. 돈 안 듦 · 화면 없음.",
    inputSchema: obj({ set: { type: "object", description: "저장할 값만", properties: { workRoot: { type: "string", description: "새 작업 폴더를 만들 자리(절대 경로)" }, videoFormat: { type: "string", enum: ["mov", "mp4"] },
        review: { type: "boolean", description: "검수 화면 — true 늘 쓰기(사용자가 고르겠다고 할 때 브라우저에서 OK · 보류 · 탈락 — 저절로 뜨지는 않는다) · false 안 쓰기(받은 그대로 작업 폴더에). 받는 파일은 어느 쪽이든 같다" }, book: { type: "boolean", description: "프롬프트 북 — true OK 한 것만 · false 만들지 않음" } } },
      clear: { type: "array", items: { type: "string", enum: ["workRoot", "videoFormat"] }, description: "지울 것(다시 묻게)" } }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  // 단계 도구(12/3 — 힉스필드 get_preferences · models_explore · jobs_wait, 매그니픽 account_defaults · models_list · creations_wait 처럼). 결과는 데이터 + 다음 도구.
  { name: "freewill_apps", title: "1단계 · 이 PC 앱 상태",
    description: "이미지 · 영상을 만들기 전에 한 번(대화마다) 부른다 — 이 PC 의 나노바나나(이미지) · 시댄스(영상)가 켜져 있는지, 버전(업데이트), 나노바나나 탭과 탭마다 과금, 시댄스 프로젝트 · 과금 코드와 쓸 수 있는 모델, " +
      "보낼 수 있는지(sendable), 이 도구 서버 상태를 데이터로 준다. 꺼져 있으면 켜 달라고 하고, 과금이 안 골라졌으면 짐작하지 말고 사용자에게 묻는다(명단은 notes). 돈 안 듦 · 아무것도 안 바꿈. 다음: freewill_models.",
    inputSchema: obj({}), annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: "freewill_models", title: "2단계 · 모델 고르기",
    description: "이 PC 앱에 실제로 있는 모델과 추천(등급 sota → 낮은 rank 가 먼저, useFor · summary 가 고르는 이유), 공식 값을 준다. 사용자가 모델을 말 안 했으면 하려는 일로 고르고(guide=\"pick\" 표 — 표에 없는 일이면 이 순서), 말한 모델이 없으면 지어내지 말고 알린다. " +
      "model 을 주면 그 모델 하나의 사양 전체(비율 · 해상도 · 레퍼런스 한도 · 길이 · 모드)와 따를 프롬프트 지침 이름 — 프롬프트를 쓰기 전에 guide=\"need\" 로 쓰는 법을 받는다 — 그 모델에 필요한 절 가운데 이 대화에서 아직 안 준 것만 와서, 일 · 모델 · 모드가 바뀔 때마다 불러도 된다. 돈 안 듦. 다음: freewill_estimate.",
    inputSchema: obj({ app: { type: "string", enum: ["nanobanana", "seedance"], description: "한 앱만(비우면 둘 다)" }, kind: { type: "string", enum: ["image", "video"], description: "이미지만 · 영상만" },
      model: { type: "string", description: "이 모델 하나의 사양 전체(앱 모델 ID)" },
      guide: { type: "string", description: 'model 과 함께 — 사양 대신 쓰는 법을 준다. "need" = 이 대화에서 아직 안 준 절만(기본으로 이것) · "all" = 필요한 절 전부 다시(글이 안 보일 때) · 절 번호("8-5" · "11" · 여럿이면 "5 6") = 그 절만 · "pick" = 모델을 고르기 전에 app 과 함께(하려는 일 → 모델 표) · "quality" = 영상 품질 규칙(연기 · 대사 · 카메라 — 대화에 한 번). model 없이: "app-rules" = 앱 규칙(GPT 에서 잘릴 때) · "start" = 시작 지침 다시(대화가 요약돼 안 보일 때)' },
      mode: { type: "string", description: "guide 와 함께 — 고른 시댄스 모드 ID(text_to_video · multimodal_reference · edit_video …). 그 모드의 절만 와서 훨씬 짧다. 모드가 바뀌면 이것만 바꿔 다시" },
      part: { type: "integer", minimum: 1, description: "guide 가 길어 나뉘면 이어서 받을 번호(답 끝에 적혀 있다)" }, all: { type: "boolean", description: "추천 밖 모델까지 전부(기본은 추천 · 상위만)" } }),
    annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: "freewill_wait", title: "6단계 · 다 될 때까지 기다리기",
    description: "freewill_send 로 보낸 것이 끝날 때까지 기다린다(최대 45초, 화면 없음) — 작업별 상태(done · failed · unknown · skipped · 아직), 놓인 파일, 실패 까닭, all_terminal. unknown = 확인 못 함 — 실패가 아니니 다시 만들지 않고 답의 안내대로. 끝나지 않았으면 poll_after_seconds 뒤 다시 부른다 — " +
      "느리다고 다시 보내지 않는다. all_terminal 이면 몇 개가 어디 왔는지 · 실패 까닭만 짧게 알리고 결과는 앱 화면에서 보라고 한 줄(나노바나나 즐겨찾기 · 시댄스 카드 ★ 로 고름 — 채팅 안 보드는 없음, 링크 목록으로 늘어놓지 않음). " +
      "사용자가 고르기 · 정리 · 저장을 원하면 freewill_review(work). 실패한 작업만 다시 만들려면 같은 jobs(그 작업만)로 freewill_estimate → freewill_send.",
    inputSchema: obj({ work: { type: "string", description: "작업 폴더(freewill_send 결과의 work)" }, send: { type: "string", description: "보낸 것 id(freewill_send 결과의 send.id) — 보통 이걸 준다. 비우면 최근 12시간에 보낸 것 전부를 짧게(끝난 것은 개수만)" },
      timeout_seconds: { type: "number", description: "기다릴 최대 초(0~45, 기본 40). 0 = 지금 상태만" } }, ["work"]),
    annotations: { readOnlyHint: true, openWorldHint: false } },
  // 확인 → 보내기(12/3) — 힉스필드의 '값 어림 → Generate' 짝. 화면 없음(12/6 힉스필드 batch 처럼 · 12/8 결과 보드도 뺌)
  { name: "freewill_estimate", title: "4단계 · 보내기 전 확인(돈 안 듦)",
    description: "나노바나나(이미지) · 시댄스(영상)로 보내기 전 확인 — 돈이 들지 않는다. jobs 는 jobs.json 내용 그대로. 작업 폴더(work) · 코드(code) · 씬/컷이 없으면 이 도구가 채운다" +
      "(문서\\프리윌 작업\\날짜_주제 — 저장된 취향의 둘 자리가 있으면 거기, 코드 FW, S010 의 다음 컷) — 사용자가 프로젝트 폴더 · 코드를 말했으면 그걸 넣는다. " +
      "모델을 말하지 않았으면 그 앱의 추천 1순위로 채운다(filled 에 적음 — 카드에 보여 준다). 앱 상태 · 과금(탭 · 프로젝트) · 모델 · 예상 값(달러는 물을 때만 말한다) · 레퍼런스 검사 결과를 주니 " +
      "그걸로 확인 카드를 보여 주고, 사용자가 보내라고 하면 freewill_send(app, quote=결과의 견적 번호) — jobs 를 다시 적지 않는다(카드 값 중 jobs 에 없는 과금 · 탭 등은 set 에). " +
      "카드에서 사용자가 바꾼 게 있거나 일부만 다시 만들면 이 도구를 base=그 견적 번호로 다시(새 번호) — 프롬프트를 통째로 다시 적지 않는다(12/21 옮겨 적다 한자가 바뀜): 바뀐 칸만 jobs(작업마다 name + 그 칸), 프롬프트 고칠 곳은 edits, 일부만이면 only. " +
      "결과에 '바뀐 곳'이 오면 확인 카드에 그대로 보여 준다. 이 PC 에 이 도구가 있으면 보내기 스크립트를 명령으로 직접 돌리지 않는다.",
    inputSchema: obj({ app: { type: "string", enum: ["nanobanana", "seedance"], description: "nanobanana = 이미지, seedance = 영상" },
      jobs: { type: "object", description: "jobs.json 내용 그대로 — { \"defaults\": {…}, \"jobs\": [ { \"name\", \"prompt\", \"refs\", … } ], \"tab\" · \"billing\" · \"manual\" … } (앱별 칸은 send-nanobanana · send-seedance 지침). " +
        "같은 프롬프트 · 설정으로 여러 장(변형)이면 작업 하나에 count(시댄스는 output_count)를 늘린다 — 같은 작업을 여러 개로 나누지 않는다(12/6 — 매그니픽 방식). " +
        "프롬프트가 길거나(천 자 넘게) 여러 작업이 같은 프롬프트면(예: 2.5 · 2.6 비교) prompt 대신 prompt_file = 프롬프트만 든 UTF-8 글 파일의 절대 경로 — 파일 도구로 한 번 적고 여러 작업이 같은 파일을 가리킨다(서버가 글자 그대로 읽음, 12/21 — 같은 1만 3천 자를 두 번씩 부를 때마다 다시 적었다). " +
        "자리는 작업 폴더의 05_prompts\\원문\\<이름>.txt(작업 폴더를 아직 모르면 아무 절대 경로). " +
        "시댄스 2.5 새로 만들기에서 말도 화면 글자도 없으면 no_dialogue: true, 음악도 없으면 no_music: true — 정해진 문장을 이 도구가 넣는다" },
      title: { type: "string", description: "이 대화의 첫 작업에서 새로 만들 폴더의 짧은 주제(예: 강아지 시안). 같은 대화의 다음 작업은 title 을 달리 줘도 같은 폴더에 이어진다 — 다른 일이면 jobs.work 에 새 폴더 절대 경로를 적는다" },
      base: { type: "string", description: "다시 견적할 때 — 지난 견적 번호(q…). 프롬프트 · 작업 폴더 · 씬/컷은 서버가 그 견적에서 글자 그대로 가져온다. 이때 jobs 엔 바뀐 칸만(작업마다 name + 그 칸 · 있던 칸을 빼려면 그 칸을 null · 새 작업은 prompt 나 prompt_file 까지). " +
        "프롬프트 파일을 고쳤으면 그 작업에 prompt_file 을 다시 준다(파일을 다시 읽어 지난 견적과 다른 곳을 '바뀐 곳'으로 보임)" },
      edits: { type: "array", description: "base 와 함께 — 프롬프트 고칠 곳. find = 지난 견적 프롬프트에 있는 글 그대로(한 곳만 가리키게 앞뒤를 넉넉히), replace = 바꿀 글(덧붙이기면 find + 덧붙일 글). name 이 없으면 find 가 든 모든 작업",
        items: { type: "object", properties: { name: { type: "string" }, find: { type: "string" }, replace: { type: "string" } }, required: ["find", "replace"] } },
      only: { type: "array", items: { type: "string" }, description: "base 와 함께 — 이 작업들만(예: 실패한 것만 다시)" },
      drop: { type: "array", items: { type: "string" }, description: "base 와 함께 — 뺄 작업" } }, ["app"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false } },
  { name: "freewill_send", title: "5단계 · 앱으로 보내기",
    description: "확인 카드에서 사용자가 보내라고 한 뒤에만 부른다(돈이 든다). 나노바나나 · 시댄스로 보낸다 — 화면은 띄우지 않는다(이미지는 40초 안쪽까지 결과를 기다려 상태를 돌려준다). " +
      "안 끝났으면 next 대로 freewill_wait 로 기다린다. 다 되면 몇 개가 어디 왔는지 · 실패 까닭만 짧게, 결과는 앱 화면에서 보라고 한 줄(나노바나나 즐겨찾기 · 시댄스 카드 ★ 로 고름 — 채팅 안 보드는 없음). " +
      "결과를 링크 목록으로 늘어놓지 않는다. 보낼 것은 quote(freewill_estimate 가 준 견적 번호)로 — 견적한 jobs 그대로 나가고, 프롬프트를 다시 적지 않는다(힉스필드 quote_ref 방식). " +
      "견적 번호가 없을 때만 jobs 를 통째로(그 도구가 채운 work · code 그대로). " +
      "보내지 못하면(표 승인 · 과금 · 설명서 바뀜 · 검사 실패 등) 까닭과 할 일이 결과 글에 온다 — 그대로 한 뒤 다시 부른다. " +
      "이 도구가 시간 초과 · 연결 오류로 끝나 결과를 모르면 이미 보냈을 수 있다 — 다시 보내기 전에 freewill_wait(work) 로 먼저 확인한다(12/6 — 힉스필드 방식, 돈이 두 번 나가지 않게).",
    inputSchema: obj({ app: { type: "string", enum: ["nanobanana", "seedance"], description: "nanobanana = 이미지, seedance = 영상" },
      quote: { type: "string", description: "freewill_estimate 결과의 견적 번호(q…) — 이걸 주면 jobs 는 안 준다" },
      set: { type: "object", description: "확인 카드 값 중 견적 jobs 에 없는 것만 — billing · tab · project · manual. changes_ok = 견적의 '바뀐 곳'(지난 판과 다른 프롬프트 글자)을 카드에서 사용자에게 보여 주고 일부러 바꾼 거라고 했을 때만 true. gone = '앱에 들어갔는지 모른다'며 막은 답이 준 번호 그대로 — 사용자가 앱에서 그 카드 · 그림이 없다고 확인했을 때만",
        properties: { billing: { type: "string" }, tab: { type: "string" }, project: { type: "string" }, manual: { type: "string" }, changes_ok: { type: "boolean" }, gone: { type: "string" } } },
      jobs: { type: "object", description: "견적 번호가 없을 때만 — 보낼 jobs.json 내용(확인 카드 값까지 채운 것, 작업마다 prompt 또는 prompt_file)" },
      title: { type: "string", description: "작업 폴더가 없을 때 새로 만들 폴더의 짧은 주제" },
      again: { type: "string", description: "24시간 안에 이미 보낸 작업을 또 보낼 때만, 사용자에게 물은 뒤 — 작업 이름을 쉼표로(돈이 또 든다). 같은 견적 번호로 다시 부르면 이미 나간 것은 또 안 나간다 — 한 벌 더면 새 견적(base)으로" } }, ["app"]),
    // 화면 없음(12/6 — 힉스필드도 여러 개는 generate_*_batch · jobs_wait 가 화면 없이 돈다). 12/8 부터 결과 보드도 없음 — 결과는 앱 화면 · 검수 페이지
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "freewill_final", title: "7단계 · 시댄스 본편 올리기(💰)",
    description: "고른 초안(480p)을 본편(1080p · 4K)으로 — 💰 확인 카드에서 사용자가 하라고 한 뒤에만. 화면 없이 올리고, 끝나면 04_video_final 의 같은 씬 · 컷에 같은 번호(_1080 · _4k)로 놓인다(뒤에서 기다렸다 받음). " +
      "draft = 초안 파일 절대 경로(freewill_wait 결과의 files · 검수 페이지의 파일 — 03_video_draft\\S010\\C0010\\…_480.mov, 받지 않은 초안은 그 자리 경로). 사용자가 '★ 한 것'이라고 하면 freewill_seedance(\"cards.list\") 의 starred 로 고른 카드를 찾는다. billing = 실제 과금 코드(초안을 만든 코드 — 모르면 billing 없이 부르면 알려 준다: 확인 카드에 보여 주고 적어서 다시). " +
      "같은 초안 · 해상도 본편이 앱에 이미 있으면 새로 올리지 않고 그것을 받는다 — 끊겼거나 결과를 모르면 같은 인자로 다시 부른다. 여러 개는 3개씩 올리고 끝난 걸 본 뒤 다음. 다음: freewill_wait.",
    inputSchema: obj({ draft: { type: "string", description: "초안 파일 절대 경로" }, billing: { type: "string", description: "확인 카드에 보여 준 과금 코드 이름 그대로" },
      resolution: { type: "string", enum: ["1080p", "4k"], description: "기본 1080p. 4k 는 사용자가 말했을 때만(그 코드에 2.5 4K 권한이 있어야)" },
      card: { type: "string", description: "초안 카드 id(비우면 받기 목록에서 찾는다)" },
      final_card: { type: "string", description: "이미 올린 본편 카드 id — 올리지 않고 그 카드를 받기만 한다(과금 없음)" },
      again: { type: "string", description: "전에 올린 본편이 사라졌거나 과금을 몰라 막혔을 때만, 사용자에게 물은 뒤 — 막은 답이 준 번호 그대로" } }, ["draft"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },   // 화면 없음(12/6)
  { name: "freewill_seedance", title: "시댄스 앱 기능 명령",
    description: "시댄스 앱에서 버튼으로 하던 일 — 앱 설명서의 '명령' 이름 그대로(collections.list · collection.create · elements.add · element.update · collection.bind · projects.list · project.create · " +
      "cards.list · card.get · card.star · card.download · card.cancel · billing.list …). command \"manual\" 이면 설명서와 그 버전(jobs.json manual). 결과는 JSON. " +
      "💰 card.regenerate(재생성 — 늘 1편)는 확인 카드 뒤에만, args 에 billing(모르면 빼고 부르면 알려 줌), 24시간 안에 같은 카드를 또면 막은 답이 준 again. 본편(card.final)은 freewill_final. 지우기 명령은 없다 — 사용자에게 앱에서 지우라고. project.create 는 사용자가 \"만들어\" 할 때만.",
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
// 결과를 알리는 법(12/8 — 채팅 안 결과 보드를 빼며, 사용자 "나노바나나 앱에서 즐겨찾기로 · 원래 검수 보드(로컬 서버) 있었으니까")
const SHOW = "알리는 법 — 먼저 받은 파일을 직접 열어 보고(검수를 써서 안 받은 영상은 work-folder 2절의 접촉 시트로) 요청과 다르면 그것부터 한 줄(열어 보지 않고 잘 나왔다고 하지 않는다 · 도구의 '완료'는 앱이 파일을 줬다는 뜻일 뿐이다). 다를 때 묻지 않고 다시 만들지 않는다(계획 카드로 승인받은 작업만 적어 둔 상한 안에서 묻지 않고 고친다) — 값은 이미 나갔으니 무엇이 다른지와 고칠 곳(내 문장부터)을 말하고 다시 할지 묻는다. 그림이 부탁과 아예 딴것이거나(인물 · 장소 · 물건이 하나도 안 맞음) 크기 · 길이 · 형식까지 딴판이거나 편집을 시켰는데 원본 그대로 돌아왔으면(같은 파일) 앱 쪽 일이라(계획 카드로 승인받은 작업도 여기서 멈춘다) 다시 만들지 묻지 말고, 네가 보낸 설정과 견줘(시댄스는 freewill_seedance cards.list) 앱 담당에게 그대로 붙여 넣을 한 문장(앱 · 작업 이름 · 보낸 값 → 받은 값)을 준다. 그 문제가 풀리기 전에 같은 앱으로 다음 일을 보내게 되면 또 잘못 올 수 있고 값은 나간다고 카드에 먼저 적는다. 그다음 몇 개가 어디(작업 폴더 · 앱) 왔는지 · 실패 까닭만 짧게, 결과는 앱 화면에서 보라고 한 줄" +
  "(고를 것은 나노바나나 즐겨찾기 · 시댄스 카드 ★ — 채팅 안 보드는 없다). 링크 목록으로 늘어놓지 않는다. 사용자가 고르기 · 정리 · 저장을 원하면 freewill_review(work)";
// 같은 글이 message 와 next 에 두 번 가지 않게 — next 에는 짧게만(12/25 실사용 검수)
const SAY = "받은 파일을 열어 본 뒤 몇 개가 어디 왔는지 짧게 알리고, 결과는 앱 화면에서 보라고 한 줄(나노바나나 즐겨찾기 · 시댄스 ★). 자세한 법은 다 끝났을 때 온 답의 '알리는 법'";
// 보낼 때 꼭 있어야 하는데 jobs 에 없는 카드 값(과금 · 영상 앱 프로젝트) — 확인 출력에 찍힌 이름 그대로 set 으로 채워 준다.
// 12/25 LLM 시험: '견적 번호만'이라고 적어 놓고 첫 보내기를 늘 billing 없음으로 막았다. 그사이 앱에서 과금이 바뀌면 스크립트가 이 이름과 대조해 멈춘다.
const cardSet = (app, jobs, out) => {
  const g = (app === "seedance" ? /프로젝트 "([^"\n]+)" · 과금 "([^"\n]+)" 로 \d+건 보낼 예정/ : /탭 "([^"\n]+)" · 과금 (.+?) 로 \d+건 보낼 예정/).exec(String(out || "")), set = {};
  if (g && !jobs?.billing) set.billing = g[2];
  if (g && app === "seedance" && !jobs?.project && !jobs?.projectId) set.project = g[1];
  return Object.keys(set).length ? set : null;
};
const reviewNext = (work) => ({ tool: "freewill_review", args: { work }, when: "사용자가 고르기 · 정리 · 저장(OK · 보류 · 탈락 · 프롬프트 북)을 원할 때만 — 저절로 열지 않는다" });

export async function callTool(name, args = {}) {
  note(`tools/call ${name} ${client()}`);
  sweep();   // 옛 보드 캐시 저절로 정리(한 시간에 한 번까지)
  if (name === "freewill_estimate") {
    if (!args.jobs && !args.base) return fail("jobs(jobs.json 내용) 또는 base(지난 견적 번호)를 준다");
    let r; try { r = await estimate(String(args.app || ""), args.jobs, args.title, { base: args.base, edits: args.edits, only: args.only, drop: args.drop }); } catch (e) { return fail(String(e.message || e)); }
    if (r.error) return fail(r.error);
    const needOk = r.changes.some((c) => !c.intended), told = r.changes.filter((c) => c.intended);
    const chg = [needOk ? `⚠ 지난 판과 글자가 다른 프롬프트 — 확인 카드에 아래 바뀐 곳을 그대로 보여 준다. 사용자가 일부러 바꾼 거라고 하면 보낼 때 set.changes_ok=true(안 주면 안 나감 · 견적이 짚어서 네가 고친 것도 똑같이 카드에 보여 주고, 그 카드로 보내라고 하면 true. 사용자가 앞 판을 못 봤으면 '고쳤다'가 아니라 지금 무엇이 들어 있는지로 말한다). ${changesFix(r.base)}\n${changeLines(r.changes.filter((c) => !c.intended))}` : "",
      told.length ? `고친 곳(edits — 나머지 글자는 지난 견적 그대로) — 사용자가 이미 본 프롬프트를 고친 것이면 확인 카드에 보여 준다(첫 카드 전에 네가 다듬은 것은 안 보여 줘도 된다 · changes_ok 필요 없음):\n${changeLines(told)}` : ""].filter(Boolean).join("\n");
    const card = r.ok ? cardSet(String(args.app || ""), r.jobs, r.out) : null;
    const head = [`작업 폴더: ${r.work}`, r.ok ? `견적 번호: ${r.quote} — 보낼 땐 freewill_send(app, quote="${r.quote}"${card ? `, set=${JSON.stringify(card)}` : ""}) 만(${card ? "set 은 확인 카드에 보여 준 이름 그대로 · " : ""}jobs 를 다시 적지 않는다 · 카드에서 바꾼 게 있으면 base="${r.quote}" 로 이 도구를 다시 — 프롬프트는 다시 적지 않고 바뀐 칸 · edits 만)` : `견적 번호: ${r.quote} — 멈춘 견적이라 이 번호로는 보내지 않는다. 고친 칸 · edits 만 base="${r.quote}" 로 이 도구를 다시(빼려는 칸은 null)`,
      r.filled.length ? `이 도구가 채움 — ${r.filled.join(" · ")}` : "", r.ok ? guideNudge(r.jobs) : "", chg].filter(Boolean).join("\n");
    // 확인은 됐는데 이 PC 의 표가 없을 때도 온다 — 카드 전에 승인하고, 다시 견적하지 않는다(12/25 실사용 검수: 글에만 있고 칸이 없어 다음 도구가 보내기로 보였다)
    const need = ticketRecovery(r.out), recovery = need && r.ok ? { ...need, then: "다시 견적하지 않고 확인 카드로" } : need;
    const next = r.ok ? { tool: "freewill_send", ...(recovery ? { first: "recovery 의 freewill_ticket 부터(묻지 않고)" } : {}), when: needOk ? "확인 카드에 '바뀐 곳'까지 보여 주고 사용자가 보내라고 하면(일부러 바꾼 것이라고 했을 때만 set.changes_ok=true)" : "확인 카드를 보여 주고 사용자가 보내라고 하면", args: { app: String(args.app || ""), quote: r.quote, ...(card ? { set: card } : {}) },
      set: "카드에서 정한 과금 · 탭 · 프로젝트 · 설명서 버전이 jobs 에 없으면 set 에(billing · tab · project · manual)" } : null;
    return text(`${r.ok ? `확인 끝(아무것도 안 보냄)${recovery ? ` — 카드 전에 freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 부른다. 그 뒤 다시 견적하지 않고 카드로` : ""}` : recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 이 도구를 다시` : "확인에서 멈춤 — 아래 까닭대로 고친 뒤 다시 확인"}\n${head}\n\n${boardTalk(r.out, String(args.app || ""))}`,
      { structuredContent: { ok: r.ok, quote: r.quote, work: r.work, code: r.jobs.code, file: r.file, filled: r.filled, ...(r.changes.length ? { changes: r.changes, changesNeedOk: needOk } : {}), ...(next ? { next } : {}), ...(recovery ? { recovery } : {}) } });
  }
  if (name === "freewill_apps") {
    const a = await readApps(); if (a.error) return fail(a.error);
    const sends = G.work ? sendsOf(G.work).filter((s) => Date.now() - s.at < 12 * 3600e3).map((s) => sendStates(G.work, s)).filter((s) => s.jobs.some((j) => !TERMINAL.has(j.state))) : [];
    for (const k of Object.keys(SEND)) if (Array.isArray(a.apps?.[k]?.notes)) a.apps[k].notes = a.apps[k].notes.map((x) => boardTalk(x, k));   // 도구가 있으니 도구 이름으로
    const { models: _m, rules: _r, ...lean } = a;   // 모델 목록은 freewill_models 로(이 결과를 가볍게)
    const prefs = readPrefs();   // 저장된 취향(12/6) — 있으면 그 항목은 다시 묻지 않는다
    const sc = { ...lean, concurrency: CONCURRENCY, modelCount: (a.models || []).length, chat: { work: G.work || null, autoWork: G.autoWork || null, sending: sends.length ? sends.map((s) => ({ id: s.id, app: s.app, jobs: s.jobs.length })) : undefined },
      prefs, prefsNote: Object.keys(prefs).length ? "저장된 취향 — 이 항목(둘 자리 · 출력 형식)은 다시 묻지 않는다. 바꾸라면 freewill_prefs" : "저장된 취향 없음 — 새 작업 때 둘 자리 · 출력 형식을 묻고, '앞으로 늘'이면 freewill_prefs(set)", next: { tool: "freewill_models", args: { app: "<nanobanana(이미지) · seedance(영상)>", guide: "pick" }, when: "모델이나 영상 모드를 아직 못 정했으면(표 + 이 PC 의 모델 이름). 정해졌으면 바로 freewill_models(model)" } };
    const nb = a.apps?.nanobanana, sd = a.apps?.seedance;
    const line = [`나노바나나 ${nb?.running ? `켜짐 ${nb.version || ""}${nb.updateAvailable ? " ⬆" : ""}` : "꺼짐"}`, `시댄스 ${sd?.running ? `켜짐 ${sd.version || ""}${sd.updateAvailable ? " ⬆" : ""}` : "꺼짐"}`].join(" · ");
    return text(`${line}\n${JSON.stringify(sc)}`, { structuredContent: sc });
  }
  if (name === "freewill_models") {
    if (args.guide === "pick" && SEND[String(args.app || "")]) { const g = await guidePick(String(args.app)); return g.error ? fail(g.error) : text(g.text); }
    if (GUIDE_DOCS[args.guide]) { const g = await guideDoc(String(args.guide), args.part); return g.error ? fail(g.error) : text(g.text); }
    if (args.guide && !args.model) return fail("guide 는 model 과 함께 준다 — 모델을 아직 안 골랐으면 app 과 guide=\"pick\"(하려는 일 → 모델 표)");
    if (args.guide) { const g = await guideText(String(args.model), String(args.guide), args.part, String(args.mode || ""), String(args.app || "")); return g.error ? fail(g.error) : text(g.text); }   // 앱을 읽지 않아 바로 온다
    const a = await readApps(args.model ? ["--model", String(args.model)] : []); if (a.error) return fail(a.error);
    if (args.model) {
      const guides = a.model?.app ? await guideTopicsFor(String(args.model), a.model.kind) : [];
      // 앱 설명서가 아직 모르는 모델이라도 우리 쪽엔 공식 문서가 있다 — '없음'이라는 앱 글이 promptGuides 와 부딪히지 않게(12/25 LLM 시험)
      if (guides.some((g) => /^official:/.test(g.topic))) for (const k of ["detail", "raw"]) if (typeof a.model?.[k] === "string") a.model[k] = a.model[k].replace(/\(연결된 공식 가이드 없음[^)\n]*\)/, "promptGuides 의 official 문서");
      // 앱 설명서는 레퍼런스를 @Video 로 부르는데 우리 프롬프트 표기는 [Video N] 이다 — 한 답 안에서 다르게 보이지 않게
      const say = (s) => (typeof s === "string" ? s.replace(/프롬프트에서 @(Video|Image|Audio) 로 지목/g, "프롬프트에서 [$1 N] 으로 지목") : s);
      if (a.model?.detail) a.model.detail = say(a.model.detail);
      for (const m of a.model?.specs?.modes || []) m.conditions = say(m.conditions);
      if (a.model?.detail && a.model.specs?.raw) delete a.model.specs.raw;
      // 사양의 defaultAspect 는 앱 화면의 시작값이지 비워 보낼 때의 값이 아니다(app-rules '비운 칸') — 그대로 두면 16:9 로 나갈 줄 안다(12/26 실사용 검수)
      if (a.model?.specs?.defaultAspect) { a.model.specs.screenStartAspect = a.model.specs.defaultAspect; delete a.model.specs.defaultAspect; a.model.specs.aspectNote = "screenStartAspect 는 앱 화면의 시작값이다. 비율을 비워 보내면 GPT 1:1 · 그 밖 auto(레퍼런스가 있으면 그 비율, 없으면 모델이 정한다) — 그래서 비율은 늘 적는다"; }   // 같은 설명서 글이 두 번 가지 않게
      const sc = { ...a, ...(guides.length ? { promptGuides: guides } : {}), next: { tool: "freewill_models", args: { model: String(args.model), guide: "need", ...(/seedance/i.test(String(args.model)) ? { mode: "<고른 모드 ID>" } : {}) }, then: a.inApp === false ? "앱에 없는 모델 — 사용자에게 먼저 알리고 프롬프트만(freewill_estimate · 보내기 없음)" : `${guides.some((g) => /꼭 읽기/.test(g.why)) ? "공식이 바뀌었으니 promptGuides 의 ★ 공식 가이드도 읽고 " : "(promptGuides 의 공식 가이드는 예시를 더 볼 때만) "}프롬프트를 쓴 뒤 freewill_estimate` } };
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
    const only = args.kind || { nanobanana: "image", seedance: "video" }[args.app] || "";   // 이미지를 묻는데 영상 모델 규칙(4천 자)까지 오지 않게
    const rules = (a.rules || []).filter((r) => !(only === "image" && /^(Seedance|HappyWan|MiniMax|Kling|FLUX Video) /.test(r)) && !(only === "video" && /^(FLUX · Recraft|글자 · 라벨)/.test(r)))
      .map((r) => r.replace("이미지는 image-prompting 1절, 영상은 seedance-prompting 8-0 의 '찾아보기' 표", 'freewill_models(app, guide="pick") 의 \'찾아보기\' 표'));
    const sc = { models: ms.map(({ specs, ...m }) => m), shown: ms.length, total, rules, instruction: a.instruction || "등급 sota → 낮은 rank 순. 사용자가 말한 모델이 없으면 지어내지 말 것.", next: { tool: "freewill_models", args: { model: "<고른 모델 ID>" }, then: "freewill_estimate" }, ...empty };
    return text(JSON.stringify(sc), { structuredContent: sc });
  }
  if (name === "freewill_wait") {
    const wk = path.isAbsolute(String(args.work || "")) ? findWork(String(args.work)) : ""; if (!wk) return fail(`작업 폴더가 아님: ${args.work || "(비어 있음)"} — freewill_send 결과의 work(절대 경로) 그대로`);
    const r = await waitSends(wk, args.send ? String(args.send) : "", args.timeout_seconds); if (r.error) return fail(r.error);
    const jobs = r.sends.flatMap((s) => s.jobs), n = (st) => jobs.filter((j) => j.state === st).length;
    // 다 끝나면 알리기만(12/8 — 결과 보드는 뺐다): 결과는 앱 화면, 고르기 · 저장은 사용자가 원할 때 검수 페이지
    if (r.none) return text("없음 — 이 작업에서 최근 12시간 안에 보낸 것이 없다. 기다릴 것이 없다(다시 부르지 않는다). 만들려면 견적 → 확인 카드 → freewill_send 부터.", { structuredContent: { sends: [], none: true } });
    const unk = n("unknown"), brief = !args.send;
    // 다시 불러도 끝내 못 받을 때의 길 — 번호 없이는 새 견적의 again 도 앞 것만 이어 받아 영영 다시 못 만들었다(12/27 넷째 검토)
    const held = jobs.filter((j) => j.state === "unknown" && j.ask !== undefined), tags = held.map((j) => j.ask).filter(Boolean).join(",");
    const askSay = held.length ? `. 그래도 안 되고 사용자가 앱을 확인한 뒤 한 벌 더 만들라고 할 때만 같은 freewill_send 를 again="${[...new Set(held.map((j) => j.name))].join(",")}"${tags ? ` · set.gone="${tags}"` : ""} 로` : "";
    for (const j of jobs) delete j.ask;
    const sc = { ...r, ...(brief ? { sends: briefSends(r.sends) } : {}), ...(unk ? { unknown: UNKNOWN_SAY + askSay } : {}), ...(r.all_terminal ? { next: { say: SHOW, review: reviewNext(wk) } } : { poll_after_seconds: 20 }) };
    if (brief && n("done") && !sc.sends.some((s) => s.files)) sc.note = "끝난 것은 개수만 적었다 — 파일 자리는 send(위 id)를 주고 부른다";
    const head = `${r.all_terminal ? "다 끝남" : "아직 도는 중"} — 완료 ${n("done")}${shortSay(jobs)} · 실패 ${n("failed")}${unk ? ` · 확인 못 함 ${unk}(실패가 아니다 — 새로 만들지 않는다)` : ""} · 건너뜀 ${n("skipped")} · 남음 ${jobs.filter((j) => !TERMINAL.has(j.state)).length}${args.send && jobs.some((j) => j.resumed) ? ` · 이 가운데 ${jobs.filter((j) => j.resumed).length}개는 전에 보낸 것을 이어 받은 것(이번에 새로 만든 것이 아니다)` : ""}`;
    return text(`${head}\n${JSON.stringify(sc)}`, { structuredContent: sc });
  }
  if (name === "freewill_send") {
    if (!args.quote && !args.jobs) return fail("quote(freewill_estimate 가 준 견적 번호) 또는 jobs 를 준다 — 견적 번호면 jobs 를 다시 적지 않는다");
    const qj = quotedJobs(String(args.app || ""), args.jobs, args.quote, args.set); if (qj.error) return fail(qj.error);
    const okd = args.set?.changes_ok === true;
    if (!args.quote) {   // 견적 번호 없이 jobs 째로 — 프롬프트 파일(요구 R34)도 여기서 읽는다
      const rf = readPromptFiles(qj.jobs); if (rf.error) return fail(rf.error); qj.jobs = rf.jobs;
      const b = brokenNames(qj.jobs); if (b.length) return fail(brokenError(b));
    }
    const drift = (qj.changes || []).filter((c) => !c.intended);   // 요구 R33 — 지난 판과 글자가 다른 프롬프트는 사용자가 카드에서 본 뒤에만
    if (drift.length && !okd) return fail(`보내지 않음 — 견적 ${args.quote} 의 프롬프트가 지난 판과 글자가 다르다(돈 안 나감):\n${changeLines(drift)}\n확인 카드에 이 바뀐 곳을 그대로 보여 주고, 사용자가 일부러 바꾼 거라고 하면 set.changes_ok=true 로 다시. ${changesFix(qj.base)}`);
    const againId = args.quote ? String(args.quote) : `j${crypto.createHash("sha256").update(JSON.stringify(sortKeys(args.jobs))).digest("hex").slice(0, 12)}`;   // 같은 요청을 다시 부르면 같은 번호 — 이미 나간 '또 만들기'는 또 안 나간다(12/27)
    let r; try { r = await send(String(args.app || ""), qj.jobs, args.title, args.again ? String(args.again) : "", { prev: !args.quote, ok: okd, againId, gone: String(args.set?.gone || "").replace(/[^0-9a-f,]/g, "") }); } catch (e) { return fail(String(e.message || e)); }
    if (r.error) return fail(r.error);
    useWork(r.work);
    // 화면 없음(12/6) · 결과 보드 없음(12/8) — 상태와 다음 할 일만. 여러 번 나눠 보내도 보낼 때마다 알리지 말고 다 끝난 뒤 한 번
    const entry = sendsOf(r.work).find((s) => s.id === r.id), js = entry ? sendStates(r.work, entry).jobs : [];
    const cnt = (k) => js.filter((j) => j.state === k).length, total = r.jobs.jobs.length, unk = cnt("unknown"), skip = js.filter((j) => j.state === "skipped"), sent = cnt("sent") + cnt("done"), waiting = cnt("waiting");
    const kept = js.filter((j) => j.resumed), keptSay = kept.length ? `전에 보낸 것을 이어 받음 ${kept.length}(이번에 새로 만들지 않음 · 나간 돈 없음: ${kept.slice(0, 5).map((j) => j.name).join(", ")})` : "";
    // 확인 뒤 다시 보낼 말 — 멈춤 글은 600자에서 잘려 번호가 없어지므로 작업마다 적힌 번호로 다시 만든다(12/27 셋째 검토)
    const held = js.filter((j) => j.ask !== undefined), goneTags = held.map((j) => j.ask).filter(Boolean).join(",");
    const askSay = held.length ? `\n사용자가 확인한 뒤에만(앱에 그 카드 · 그림이 없다, 또는 일부러 한 벌 더) 같은 freewill_send 를 again="${[...new Set([...String(args.again || "").split(",").map((s) => s.trim()).filter(Boolean), ...held.map((j) => j.name)])].join(",")}"${goneTags ? ` · set.gone="${goneTags}"` : ""} 로 다시.` : "";
    const stopSay = boardTalk(r.stop, String(args.app || "")).replace(held.length ? /(없으면 사용자 확인 뒤|사용자에게 물은 뒤)\s[\s\S]*$/ : /$^/, "$1 아래대로") + askSay;
    const more = ` 같은 것을 한 벌 더 만들려면 사용자에게 물은 뒤 ${args.again ? `새 견적(freewill_estimate${args.quote ? ` base="${args.quote}"` : ""}) 번호로 again="작업 이름"` : 'again="작업 이름"'}.`;
    const part = r.failed && js.some((j) => ["sent", "sending", "done"].includes(j.state));   // 몇 개는 들어간 뒤 멈춤 — '보내지 못함'이라고 하면 들어간 것까지 다시 만든다(12/27)
    const why = `${stopSay}${unk ? `\n${UNKNOWN_SAY}` : ""}`;
    const lead = part ? `일부만 보냄 — ${total}개 중 ${js.filter((j) => ["sent", "sending", "done"].includes(j.state)).length}개는 앱에 들어갔다(그것은 다시 만들지 않는다 — freewill_wait 로 기다린다). 나머지는 아래 까닭대로 한 뒤 같은 freewill_send 를 다시(들어간 것은 또 안 나간다).\n${why}`
      : r.failed && unk ? `확인 못 함 ${unk}개 — 앱에 들어갔는지 모른다.\n${why}`
      : r.failed ? `보내지 못함 — 아래 까닭대로 한 뒤 freewill_send 를 다시 부른다.\n${stopSay}`
      : r.finished && skip.length === total ? `새로 만들지 않음 — ${total === 1 ? "이 작업은" : `${total}개 모두`} 전에 이미 보냈다(이번에 나간 돈 없음): ${skip.slice(0, 5).map((j) => `${j.name} — ${j.reason || "이미 보냄"}`).join(" / ")}.${more}`
      : r.finished ? `다 됨 — ${total}개 작업 · 완료 ${cnt("done")}${shortSay(js)}${cnt("failed") ? ` · 실패 ${cnt("failed")}` : ""}${unk ? ` · 확인 못 함 ${unk}` : ""}${skip.length ? ` · 전에 이미 보내 새로 만들지 않음 ${skip.length}(${skip.slice(0, 5).map((j) => j.name).join(", ")})` : ""}${keptSay ? ` · ${keptSay}` : ""}. ${SHOW}.${unk ? ` ${UNKNOWN_SAY}${askSay}` : ""}${skip.length || (kept.length && args.again) ? more : ""}`
      : !sent && !waiting && !cnt("done") ? `앱에 넣는 중 — 들어갔다는 앱 답이 아직 없다(보냈다고 알리지 않는다). freewill_wait 로 기다린다 — 들어갔는지 · 막혔는지도 그 답에 온다.`
      : kept.length && kept.length === sent && !waiting && !cnt("sending") ? `새로 만들지 않음 — ${keptSay}. 아직 만드는 중이니 freewill_wait 로 기다린다.${unk ? `\n${UNKNOWN_SAY}${askSay}` : ""}${args.again ? more : ""}`
      : `보냄 — ${total}개 작업${sent ? ` · 앱에 들어감 ${sent}` : ""}${waiting ? ` · 차례 기다림 ${waiting}` : ""}${keptSay ? ` · ${keptSay}` : ""}${unk ? ` · 확인 못 함 ${unk}(보내지 않음)` : ""}, 아직 만드는 중. freewill_wait 로 기다린 뒤 다 끝나면 알린다(알리는 법은 그 답에 온다).`;
    const recovery = r.failed ? ticketRecovery(r.stop) : null;
    const none = r.finished && !r.failed && skip.length === total;   // 새로 나간 것이 없다 — '다 됨' 알림으로 이어지지 않게
    const nextSc = none ? {} : part ? { next: { tool: "freewill_wait", args: { work: r.work, send: r.id }, then: SAY }, ...(recovery ? { recovery } : {}) } : r.failed ? (recovery ? { recovery } : {}) : r.finished ? { next: { say: SAY, review: reviewNext(r.work) } }
      : { next: { tool: "freewill_wait", args: { work: r.work, send: r.id }, then: SAY } };
    const got = r.finished && !r.failed ? js.flatMap((j) => j.files || []) : [];   // 바로 열어 볼 수 있게(12/25 LLM 시험 — '열어 보고'라면서 폴더만 줘 freewill_wait 를 한 번 더 불렀다)
    const card = { kind: "send", app: String(args.app || ""), title: path.basename(r.work), total, done: cnt("done"), failed: recovery ? 0 : cnt("failed"),
      approval: !!recovery, why: r.failed && !recovery ? String(r.stop || "").split("\n").map((l) => l.trim()).filter(Boolean)[0]?.slice(0, 160) || "" : "", finished: !!r.finished && !r.failed, ...(unk ? { unknown: unk } : {}) };
    return text(`${recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 같은 freewill_send 를 다시.\n` : ""}${lead}\n작업 폴더: ${r.work}${r.filled.length ? ` (이 도구가 채움 — ${r.filled.join(" · ")})` : ""}${got.length ? `\n열어 볼 파일(네가 볼 것 — 사용자에게 목록으로 늘어놓지 않는다): ${got.slice(0, 12).join(" · ")}${got.length > 12 ? ` 외 ${got.length - 12}개` : ""}` : ""}`,
      { structuredContent: { work: r.work, send: { id: r.id, failed: r.failed, stop: r.failed ? String(r.stop).slice(0, 600) : "" }, sendCard: card, ...nextSc } });
  }
  if (name === "freewill_seedance") {
    const cmd = String(args.command || "").trim(); if (!cmd) return fail("command 를 준다 — 앱 설명서의 '명령' 이름, 또는 manual");
    if (cmd === "card.final") return fail("본편은 freewill_final 로 — 올리고 뒤에서 기다렸다 받아 04_video_final 에 같은 번호로 놓는다(→ freewill_wait)");
    let af = "";
    const argv = cmd === "manual" ? ["--manual"] : ["--do", cmd, ...(args.args && typeof args.args === "object" && Object.keys(args.args).length ? [`@${(af = argsFile(args.args))}`] : [])];
    const r = await scriptRun("seedance", argv); if (af) try { fs.rmSync(af, { force: true }); } catch {}
    const recovery = r.status === 0 ? null : ticketRecovery(r.out);
    const head = r.status === 0 ? `${cmd} 끝` : recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 같은 명령을 다시` : `${cmd} 멈춤 — 아래 까닭대로${/과금/.test(r.out) ? "(과금 코드를 물으면 확인 카드에 보여 주고 args 에 billing 을 적어 다시)" : ""}`;
    let shown = tail(r.status === 0 ? r.out : boardTalk(r.out), 30000);
    if (isCodex() && Buffer.byteLength(shown) > 34000) { const f = path.join(STATE, `out-${cmd.replace(/[^\w.-]/g, "_")}.txt`); fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(f, r.out); shown = `${shown.slice(0, 6000)}\n…\n(길어서 앞부분만 — 전체는 ${f} 를 필요한 곳만 읽는다)`; }
    // 결과 JSON 은 result 칸에 한 번만 — message 에도 통째로 넣어 cards.list 의 긴 프롬프트가 두 번 갔다(12/26 실사용 검수). GPT 에 너무 길면 칸에서 빼고 파일 자리만
    const result = r.status === 0 && !/\(길어서 앞부분만/.test(shown) ? lastJson(r.stdout) : null;
    return text(`${head}\n${shown}`, { ...(r.status === 0 || recovery ? {} : { isError: true }), structuredContent: { ok: r.status === 0, ...(result ? { message: `${head} — 결과는 result 칸`, result } : {}), ...(recovery ? { recovery } : {}) } });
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
    return text(`${r.status === 0 ? `${app} ${action} 끝` : `${app} ${action} 멈춤`}\n${tail(boardTalk(r.out, app), 20000)}`, { ...(r.status === 0 ? {} : { isError: true }), structuredContent: { ok: r.status === 0, next: action === "list" ? { say: "명단을 선택지로 보여 주고 사용자가 고르게(짐작하지 않음)" } : action === "create_tab" ? { tool: "freewill_billing", args: { app, action: "list" } } : { tool: "freewill_estimate" } } });
  }
  if (name === "freewill_final") {
    const draft = String(args.draft || "");
    if (!path.isAbsolute(draft)) return fail("draft 는 초안 파일 절대 경로 — freewill_wait 결과의 files · 검수 페이지의 파일(03_video_draft\\S010\\C0010\\…_480.mov)");
    const work = findWork(path.dirname(draft)); if (!work) return fail(`초안이 작업 폴더 안에 없음: ${draft}`);
    const row = tsvRows(work).find((r) => r["파일"] === path.basename(draft));
    const card = String(args.card || row?.["카드"] || ""); if (!card) return fail("초안 카드 id 를 모름 — card 를 준다(freewill_seedance cards.list 로 찾는다)");
    const res = String(args.resolution || "1080p").toLowerCase() === "4k" ? "4k" : "1080p";
    const parts = path.relative(work, path.dirname(draft)).split(path.sep);
    const scene = parts.find((x) => /^S\d{3}$/.test(x)) || "", cut = parts.find((x) => /^C\d{4}$/.test(x)) || "";
    // 새 틀은 본편이 04_video_final/<씬>/<컷> 에 놓인다 — 그 폴더에 들어온 것만 본편으로 센다(예전 틀은 초안 옆이라 폴더로 못 가름)
    const folder = parts[0] === "03_video_draft" && scene && cut ? `04_video_final/${scene}/${cut}` : "";
    const jobs = [{ name: row?.["작업"] || path.basename(draft, path.extname(draft)), scene, cut, asset: "", ...(folder ? { folder } : {}),
      prompt: "", model: row?.["모델"] || "", res, ratio: "", dur: "", count: 1 }];
    useWork(work);
    const what = `${card}|${res}`, nextWait = (id) => ({ tool: "freewill_wait", args: { work, send: id }, then: SAY });
    const cardOf = (id) => statusOf(work, id).filter((x) => x.t === "job" && x.ids?.length).pop()?.ids?.[0] || "";
    // 같은 본편을 올리는 중이거나 받는 중이면 또 띄우지 않는다
    const busy = sendsOf(work).find((s) => s.final === what && !sendEnded(work, s, statusOf(work, s.id)));
    if (busy) return text(`이 초안의 ${res} 본편은 이미 올려서 기다리는 중 — 또 올리지 않았다. freewill_wait 로 기다린다.`, { structuredContent: { work, final: { card: cardOf(busy.id), send: busy.id, seen: true }, next: nextWait(busy.id) } });
    // 올리기 · 기다리기 · 받기를 뒤에서 한 번에(12/27) — 여기서 끝날 때까지 붙잡으면 60초에 끊기고, 앞에서 올리고 뒤에서 받으면 그 사이 끊겼을 때 카드 번호를 잃었다.
    // 목록에 먼저 적고 띄우므로 끊겨도 freewill_wait 로 이어진다. 다시 부르면 스크립트가 앱에서 이 초안의 본편을 찾아 새로 올리지 않고 이어 받는다
    const cat = await catalogFile(), given = String(args.final_card || "").trim();
    const af = given ? "" : argsFile({ id: card, ...(res === "4k" ? { resolution: "4k" } : {}), ...(args.billing ? { billing: String(args.billing) } : {}), ...(args.again ? { again: String(args.again) } : {}) });
    const t = track(work, "seedance", given ? ["--save-final", draft, given, "--wait"] : ["--final", draft, `@${af}`], jobs, cat, { final: what });
    const t0 = Date.now(); let st = [], js = null, stop = null;
    while (Date.now() - t0 < 25000) {
      await new Promise((r) => setTimeout(r, 300));
      const over = t.over(); st = statusOf(work, t.id);
      js = st.filter((x) => x.t === "job").pop() || null; stop = st.find((x) => x.t === "stop") || null;
      if (over || stop || (js && js.state !== "sending" && js.state !== "waiting")) break;
    }
    if (af && (st.length || t.over())) try { fs.rmSync(af, { force: true }); } catch {}   // 스크립트가 읽은 뒤에만
    const upId = cardOf(t.id) || given, up = js && ["sent", "done"].includes(js.state);
    if (!up && (stop || t.over())) {
      const out = boardTalk(t.log()).replace(/인자에 "(again|billing)": "([^"]*)"/g, '$1="$2"');
      if (js?.state === "unknown") return text(`본편을 확인 못 함 — ${boardTalk(js.reason || "")}\n${UNKNOWN_SAY}\n${tail(out, 2000)}`, { isError: true, structuredContent: { ok: false, work, final: { card: upId, send: t.id, state: "unknown" } } });
      const failedCard = js?.state === "failed" && js.ids?.length;   // 올라가긴 했는데 앱이 실패라고 한 것 — 목록에 남긴다
      if (!failedCard) untrack(work, t.id);   // 올리지 않았다(과금 코드 묻기 · 표 승인 · 거절) — 보낸 것으로 세지 않는다
      const recovery = ticketRecovery(out);
      return text(`${recovery ? `표 승인 필요 — freewill_ticket(request "${recovery.args.request}") 을 묻지 말고 바로 부른 뒤 같은 freewill_final 다시` : failedCard ? "본편이 앱에서 실패 — 아래 까닭" : "본편 못 올림 — 아래 까닭대로(과금 코드를 알려 주면 확인 카드에 보여 주고 billing 을 적어 다시)"}\n${tail(out, 3000)}`,
        { ...(recovery ? {} : { isError: true }), structuredContent: { ok: false, ...(recovery ? { recovery } : {}) } });
    }
    const seen = /이미 있는/.test(js?.reason || "") || !!given, fin = js?.state === "done";
    const lead = fin ? `본편을 받아 뒀다 — ${(js.files || []).join(" · ")}. ${SHOW}` : up ? `${seen ? "앱에 이미 있는 본편을 이어 받는다(새로 올리지 않음 · 과금 없음)" : "본편 올림"} — 카드 ${upId}(${res}). 끝나면 04_video_final 에 같은 번호로 놓인다(뒤에서 기다렸다 받음). freewill_wait 로 기다린 뒤 알린다(알리는 법은 그 답에 온다) — 본편을 여럿 올리면 다 끝난 뒤 한 번.`
      : `본편을 올리는 중 — 앱 답이 늦어 뒤에서 이어 간다. freewill_wait 로 기다린다(올렸는지 · 막혔는지도 그 답에 온다). 다시 부르지 않아도 된다.`;
    return text(lead, { structuredContent: { work, final: { card: upId, send: t.id, ...(seen ? { seen } : {}), ...(fin ? { files: js.files || [] } : {}) }, next: fin ? { say: SAY, review: reviewNext(work) } : nextWait(t.id),
      sendCard: { kind: "final", app: "seedance", title: path.basename(work), total: 1, done: fin ? 1 : 0, failed: 0, approval: false, why: "", finished: fin } } });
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
    // 검수 화면 · 북은 make-review 가 쓰는 사용자 설정(~/.freewill-studio/settings.json)에 — 저장하는 길은 그 스크립트 하나로
    const picked = [];
    for (const [k, on, off] of [["review", "검수 화면: 늘 씀", "검수 화면: 안 씀"], ["book", "프롬프트 북: OK 한 것만", "프롬프트 북: 만들지 않음"]]) {
      if (set[k] === undefined) continue;
      if (typeof set[k] !== "boolean") return fail(`${k} 는 true 나 false`);
      const r = await runAsync([MR, `--${k}`, set[k] ? "on" : "off"], { cwd: os.homedir(), timeout: 60000 });
      if (r.status !== 0) return fail(`${k} 를 저장 못 함: ${tail(`${r.stdout || ""}\n${r.stderr || ""}`.trim(), 600)}`);
      picked.push(set[k] ? on : off);
    }
    for (const k of clear) delete cur[k];
    const changed = set.workRoot !== undefined || set.videoFormat !== undefined || clear.length;
    if (changed) { fs.mkdirSync(STATE, { recursive: true }); writeAtomic(prefsFile(), JSON.stringify(cur, null, 1)); }
    const lines = [...Object.keys(PREF_KEYS).map((k) => `${PREF_KEYS[k]}: ${cur[k] ?? "(저장 안 됨 — 새 작업 때 묻는다)"}`), ...picked], saved = !!(changed || picked.length);
    return text(`${saved ? "저장함" : "지금 취향"}\n${lines.join("\n")}`, { structuredContent: { prefs: { ...cur, ...Object.fromEntries(["review", "book"].filter((k) => typeof set[k] === "boolean").map((k) => [k, set[k]])) }, saved, ...(picked.length ? { userSettings: picked } : {}) } });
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
    const sc = { works, shown: works.length, total: list.length, next: { say: "말한 작업이 분명하면 그 work 로 이어 가고, 아니면 이름 · 날짜로 골라 달라고(경로는 보이지 않는다)", review: reviewNext("<고른 작업의 work>") } };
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
  // 검수 페이지(12/8 사용자 "보드 보여 주는 건 빼자 — 원래 우리 진짜 검수 보드(로컬 서버 띄우는 거) 있었으니까") — 고르기 · 정리 · 저장을 원할 때만
  if (name === "freewill_review") {
    const wk = path.isAbsolute(String(args.work || "")) ? findWork(String(args.work)) : "";
    if (!wk) return fail(`작업 폴더가 아님: ${args.work || "(비어 있음)"} — freewill_send · freewill_wait 결과의 work(절대 경로) 그대로. 모르면 freewill_works 로 찾는다`);
    useWork(wk);
    const r = await review(wk, args.open !== false);
    if (r.error) return fail(r.error);
    const plan = readJson(path.join(wk, "05_prompts", "review", "보낼것.json")), waiting = !plan.sent ? (plan.jobs || []).reduce((n, j) => n + (j.refs || []).length, 0) : 0;   // 카드 전에 연 것이면 무엇이 떠 있는지 말해 준다(12/25 — '컷 0개'만 와서 그림이 보이는지 알 수 없었다)
    const sc = { work: wk, url: r.url, opened: r.opened, page: r.page || undefined, ...(waiting ? { toSend: { jobs: plan.jobs.length, refs: waiting } } : {}),
      next: { say: r.opened ? "검수 페이지를 사용자 브라우저에 열었다고 한 줄 — 고르고 '저장'을 누르면 그 자리에서 정리된다고. 주소를 링크 목록으로 늘어놓지 않는다" : "이 주소를 사용자에게 주고 브라우저에서 열어 달라고",
        after: "사용자가 저장했다고 하면 references/work-folder.md 5 · 6절대로(회차 · 다시 만들 것 · 프롬프트 북). 다시 만들기는 freewill_estimate → 확인 카드 → freewill_send" } };
    return text(`${r.opened ? "검수 페이지를 열었다(사용자 브라우저)" : "검수 페이지 주소"} — ${r.url}\n${waiting ? `맨 위 '보낼 것'에 이번 작업 ${plan.jobs.length}개의 레퍼런스 ${waiting}장이 그림으로 떠 있다 — 확인 카드를 이어서 낸다. ` : ""}${r.summary}\n` +
      "OK · 보류 · 탈락을 고르고 '저장'을 누르면 그 자리에서 정리된다(OK 제자리 · 보류 hold/ · 탈락은 우리 사본만 지움 — 앱 원본은 앱에 남음 · 받지 않은 영상은 OK · 보류만 받음 · 회차 기록). " +
      "저장 서버는 45분 동안 아무도 안 열면 스스로 꺼진다 — 다시 볼 땐 이 도구를 다시.", { structuredContent: sc });
  }
  // 12/8 에 뺀 채팅 안 보드 도구 — 이 대화의 도구 목록이 옛것이거나 옛 지침을 따른 부름. 오류 대신 갈 곳을 준다
  if (OLD_BOARD.has(name)) return fail(`채팅 안 보드는 뺐다(12/8) — ${name} 는 없다. 결과는 앱 화면에서 본다(나노바나나 즐겨찾기 · 시댄스 카드 ★ 로 고름). ` +
    "고르기 · 정리 · 저장을 하려면 freewill_review(work) 로 검수 페이지를 연다. 이 대화의 도구가 옛것이면 사용자에게 새 채팅에서 다시 해 달라고 한다");
  return fail(`이 판에 없는 도구: ${name} — 도구가 업데이트되며 바뀌었다(이 대화의 도구 목록이 옛것). 사용자에게 새 채팅에서 같은 요청을 다시 해 달라고 한다`);
}
const OLD_BOARD = new Set(["freewill_board", "freewill_board_apply", "freewill_board_take", "freewill_board_auto", "board_save", "board_open", "board_reveal_take", "board_reveal", "board_pick", "board_media", "board_data", "board_heavy"]);
// ---------- 검수 페이지(make-review --serve) ----------
// make-review 가 페이지를 쓰고 작업마다 하나인 저장 서버 주소를 준다. 꺼져 있으면 이 서버가 띄운다 — make-review 는 다른 프로그램을 실행하지 않아
// 예전엔 에이전트가 '띄우기' 명령을 돌리고 --serve 를 한 번 더 돌렸다(도구 하나로 줄임). 저장 서버는 이 서버와 따로 떠서(대화가 끝나도 남음)
// 45분 동안 아무도 안 열면 스스로 꺼진다. 검수를 꺼 둔 작업(--review off)이라도 사용자가 열어 달라고 한 것이니 이번만(--force)
async function review(work, open) {
  if (!fs.existsSync(MR)) return { error: "이 판에 검수 스크립트가 없음 — 사용자에게 새 채팅에서 다시 해 달라고 한다" };
  const r = await runAsync([MR, work, "--serve", "--force"], { cwd: work, timeout: 120000 });
  const out = String(r.stdout || "").trim();
  if (r.status !== 0) return { error: `검수 페이지를 못 만듦: ${tail(`${out}\n${r.stderr || ""}${r.error ? `\n${r.error.message}` : ""}`.trim(), 1500)}` };
  const page = (/^\s*파일: (.+)$/m.exec(out)?.[1] || "").trim();
  const summary = out.split("\n").filter((l) => /차 작업 페이지|^참고:/.test(l)).join("\n") || out.split("\n")[0];   // 몇 차 · 컷 · 테이크 + 설정을 아직 안 정했으면 그 참고
  const up = async (u) => { try { const x = await fetch(new URL("api/ping", u), { signal: AbortSignal.timeout(1500) }); return x.ok && (await x.json()).work === path.basename(work); } catch { return false; } };
  let url = /떠 있음\): (http\S+)/.exec(out)?.[1] || "";
  if (!url) {
    const want = /주소\(뜨면\): (http\S+)/.exec(out)?.[1] || "", port = Number((/^http:\/\/127\.0\.0\.1:(\d+)\/$/.exec(want) || [])[1] || 0);
    if (!port) return { error: `검수 서버 주소를 못 읽음:\n${tail(out, 1500)}` };
    try { spawn(process.execPath, [MR, work, "--server-child", "--port", String(port)], { cwd: work, detached: true, stdio: "ignore", windowsHide: true }).unref(); }
    catch (e) { return { error: `검수 서버를 못 띄움: ${e.message}` }; }
    for (let i = 0; i < 24 && !url; i++) { await new Promise((res) => setTimeout(res, 500)); if (await up(want)) url = want; }
    if (!url) return { error: `검수 서버가 12초 안에 안 뜸 — 잠시 뒤 freewill_review 를 다시. 그래도 안 되면 페이지 파일을 브라우저로 연다(저장은 내려받기 JSON → make-review --apply): ${page}` };
  }
  if (open) openSystem(url);
  return { url, opened: !!open, page, summary };
}

// ---------- 리소스(화면이 호스트를 거쳐 읽는 길 — Codex) ----------
export const TEMPLATES = [];   // 12/8 — 보드 그림 · 영상 · 상태 리소스는 보드와 함께 뺐다(선택 카드는 안 씀)
const b64json = (s) => JSON.parse(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
export async function readResource(uri) {
  uri = String(uri || "");
  if (uri.startsWith(UI)) return [{ ...resource(), uri }];
  const m = /^freewill:\/\/report\/([A-Za-z0-9_-]+)$/.exec(uri);   // 화면(선택 카드)이 스스로 남기는 진단 한 줄
  if (m) { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "report.jsonl"), JSON.stringify({ at: new Date().toISOString(), client: client(), ...b64json(m[1]) }) + "\n"); } catch {} return [{ uri, mimeType: "application/json", text: "{\"ok\":true}" }]; }
  return null;
}
export const resource = () => {
  const dom = [host(), `http://localhost:${port()}`];
  return { uri: UI, mimeType: "text/html;profile=mcp-app", text: fs.readFileSync(F("board/board.html"), "utf8"),
    _meta: { ui: { csp: { connectDomains: dom, resourceDomains: dom }, prefersBorder: false },
      "openai/widgetCSP": { connect_domains: dom, resource_domains: dom }, "openai/widgetPrefersBorder": false } };
};

// ---------- 이 PC 주소(127.0.0.1) — 진단 · 흉내 호스트(개발 · 자동 점검) ----------
const cors = (req) => ({ "Access-Control-Allow-Origin": req.headers.origin || "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range", "Access-Control-Allow-Private-Network": "true", "Cross-Origin-Resource-Policy": "cross-origin", Vary: "Origin" });
const body = async (req) => { let b = ""; for await (const c of req) b += c; return b; };
// 저절로 정리(12/8 — 보드를 빼며): 보드가 임시 폴더에 만들던 썸네일 · 미리보기 · 보기용 영상은 하루 지나면 지운다(새 판은 더 만들지 않음).
// 옛 대화(시작한 판으로 끝까지)가 아직 보드를 쓰면 그 대화가 필요할 때 다시 만든다. 앱 명령 인자 임시 파일(args)도 하루. 한 시간에 한 번까지
function sweep() {
  if (Date.now() - (G.swept || 0) < 3600e3) return; G.swept = Date.now();
  for (const d of ["th", "t2", "lg", "lg3", "hi", "fv", "vw", "pv", "pv2", "rf", "orig", "fit", "args"]) {
    const dir = path.join(CACHE, d); let fsList = []; try { fsList = fs.readdirSync(dir); } catch { continue; }
    for (const f of fsList) { const p = path.join(dir, f); try { if (Date.now() - fs.statSync(p).mtimeMs > 864e5) fs.rmSync(p, { force: true, recursive: true }); } catch {} }
  }
}
export async function serve(req, res) {
  sweep();
  let u = new URL(req.url, host());
  const pre = `/k/${KEY}`;
  if (u.pathname === pre || u.pathname.startsWith(pre + "/")) u = new URL(u.pathname.slice(pre.length) + u.search, host());
  else if (!DEVSIM) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("없는 주소"); }
  G.hits.push({ at: Date.now(), m: req.method, p: u.pathname, origin: req.headers.origin || "" }); if (G.hits.length > 300) G.hits.shift();
  if (req.method === "OPTIONS") { res.writeHead(204, cors(req)); return res.end(); }
  const json = (o, s = 200) => { res.writeHead(s, { ...cors(req), "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(o)); };
  const page = (f, csp) => { res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "text/html; charset=utf-8", "Cache-Control": "no-cache", ...(csp ? { "Content-Security-Policy": csp } : {}) }); res.end(fs.readFileSync(f, "utf8")); };
  if (u.pathname === "/api/hits") return json(G.hits.slice(-80));
  if (u.pathname === "/api/report" && req.method === "POST") { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "report.jsonl"), (await body(req)).replace(/\n/g, " ") + "\n"); } catch {} return json({ ok: true }); }
  if (u.pathname === "/board.html") return page(F("board/board.html"));
  if (u.pathname === "/api/app") return json(app());
  // 흉내 호스트(개발 · 자동 점검용 — 선택 카드 화면) — ?codex=1 이면 Codex 처럼 막는 CSP
  if (!DEVSIM && /^\/(?:board-codex\.html|sim|qa\.js|api\/qa|sim\/read|sim\/call)$/.test(u.pathname)) return json({ error: "없는 주소" }, 404);
  if (u.pathname === "/board-codex.html") return page(F("board/board.html"), u.searchParams.has("nodirect") ? "media-src 'none'; img-src data:; connect-src 'none'" : `media-src ${host()}`);
  if (u.pathname === "/sim") return page(path.join(HERE, "dev", "host-sim.html"));
  if (u.pathname === "/qa.js") return page(path.join(HERE, "dev", "qa.js"));
  if (u.pathname === "/api/qa" && req.method === "POST") { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(path.join(STATE, "qa-result.json"), await body(req)); return json({ ok: true }); }
  if (u.pathname === "/sim/read" && req.method === "POST") { const c = await readResource(JSON.parse((await body(req)) || "{}").uri); return c ? json({ contents: c }) : json({ error: "없는 리소스" }, 404); }
  if (u.pathname === "/sim/call" && req.method === "POST") { const { name, arguments: a } = JSON.parse((await body(req)) || "{}"); return json(await callTool(name, a)); }
  json({ error: "없는 주소 — 채팅 안 보드는 12/8 에 뺐다(결과는 앱 화면 · 고르기 · 저장은 검수 페이지)" }, 404);
}

// 12/4 업데이트 퍼짐 시험(GPT 새 채팅에서 판 정보가 바뀌는지) — 기능 변화 없음
