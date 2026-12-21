#!/usr/bin/env node
// 공유 도구 서버(12/3 · 예전 이름 '보드 서버') — 이 PC 에 하나만 떠서 모든 대화(Claude · GPT)가 HTTP MCP(http://127.0.0.1:<포트>/mcp)로 붙는다.
// 대화마다 Node 를 하나씩 띄우던 것(대화당 약 60MB, 대화 20개면 1.3GB)을 하나로. 윈도우 로그인 때 시작프로그램(VBS)이 창 없이 켠다.
// 껍데기(바꾸지 않는다) — 실제 일은 logic.mjs. 새 대화가 붙을 때마다(initialize) 서명된 새 판을 받아 다음 호출부터 쓴다(live.mjs).
//   node daemon.mjs                 서버로 돈다. 우리 것이 이미 떠 있으면 조용히 끝. 포트를 남이 쓰고 있으면 빈 포트로 옮기고 Claude · Codex 등록을 고친다
//   node daemon.mjs --setup [claude,codex]   설치 스크립트가 부름: 옛 서버 끄기 → 포트 · 열쇠(daemon.json) → 시작프로그램 → 켜기 → 확인 → 등록 → JSON 한 줄
//   node daemon.mjs --stop          떠 있는 우리 서버를 끈다
//   node daemon.mjs --uninstall     끄고 · 시작프로그램 빼고 · Claude · Codex 등록 빼기
// 지키는 것: /mcp 는 설치 때 만든 비밀 머리글(X-Freewill-Board)이 있어야 · 브라우저(Origin 머리글)는 거절 · Host 는 127.0.0.1/localhost 만.
// 그림 · 영상 주소는 logic.mjs 가 /k/<열쇠>/ 앞머리로만 받는다(열쇠도 daemon.json).
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url"; import { AsyncLocalStorage } from "node:async_hooks";
import * as live from "./live.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FW = process.env.FREEWILL_DAEMON_HOME || path.join(os.homedir(), ".freewill-studio");   // 시험만 바꾼다
const NOREG = process.env.FREEWILL_DAEMON_NOREG === "1";                                       // 시험: Claude · Codex 등록 · 시작프로그램을 건드리지 않음
const STATE = path.join(FW, "board");
const CONF = path.join(STATE, "daemon.json");
const APPID = "freewill-board";
// 등록 이름(12/21 요구 R32 — 사용자 "보드가 아직도 잇다잖아": 채팅의 도구 줄에 옛 이름 freewill-board 가 보였다). 옛 이름은 등록 · 빼기 때 같이 지운다.
// 이미 깐 PC 는 서버 속(logic.mjs renameInstall)이 저절로 바꾼다. APPID · 머리글 · 파일 자리는 밖에 안 보여 그대로
const NAME_CLAUDE = "freewill-tools", NAME_CODEX = "freewill_tools", HEADER = "X-Freewill-Board";
const OLD_CLAUDE = "freewill-board", OLD_CODEX = "freewill_board";
const PORTS = (process.env.FREEWILL_DAEMON_PORTS || "47961,47962,47963,47964,47965,47971,47981,48961,38961,28961").split(",").map(Number);   // 먼저 해 볼 자리(잘 안 쓰는 번호) — 다 막히면 아무 빈 포트. 시험만 바꿈
const FLAGS = ["--max-semi-space-size=1"];   // 가볍게(새 객체 칸을 작게)
const STARTUP = process.platform === "win32" && process.env.APPDATA ? path.join(process.env.APPDATA, "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "Freewill Board.vbs") : "";
const STARTED = new Date().toISOString();

const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const note = (s) => { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "mcp.log"), `${new Date().toISOString().slice(0, 19)} [공유 서버] ${s}\n`); } catch {} };
const rand = (n) => crypto.randomBytes(n).toString("hex");
function conf() {
  const c = readJson(CONF) || {};
  if (!Number.isInteger(c.port)) c.port = PORTS[0];
  if (!/^[0-9a-f]{24,}$/.test(c.key || "")) c.key = rand(12);
  if (!/^[0-9a-f]{32,}$/.test(c.token || "")) c.token = rand(24);
  return c;
}
const saveConf = (c) => { fs.mkdirSync(STATE, { recursive: true }); const t = `${CONF}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(c, null, 2)); fs.renameSync(t, CONF); };

// ---------- 포트 ----------
const isFree = (port) => new Promise((ok) => { const s = http.createServer(); s.once("error", () => ok(false)); s.listen(port, "127.0.0.1", () => s.close(() => ok(true))); });
async function health(port, ms = 1200) {
  try { const r = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(ms) }); const j = await r.json(); return j?.app === APPID ? j : null; } catch { return null; }
}
async function pickPort(prefer) {
  for (const p of [prefer, ...PORTS].filter(Number.isInteger)) if (await isFree(p)) return p;
  for (let i = 0; i < 40; i++) { const p = 20000 + Math.floor(Math.random() * 20000); if (await isFree(p)) return p; }
  return 0;
}

// ---------- Claude · Codex 등록(설치 · 포트가 바뀌었을 때) ----------
// 간단한 경로 찾기 — 조각마다 "*" 는 아무 폴더(그 칸만 본다 — 깊이 뒤지지 않음). 여럿이면 가장 최근 것
function newest(patterns) {
  const out = [];
  const step = (dir, segs) => {
    if (!segs.length) { if (fs.existsSync(dir)) out.push(dir); return; }
    const [s, ...rest] = segs;
    if (s !== "*") return step(path.join(dir, s), rest);
    let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) if (e.isDirectory()) step(path.join(dir, e.name), rest);
  };
  for (const [base, ...segs] of patterns) step(base, segs);
  return out.sort((a, b) => { try { return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs; } catch { return 0; } })[0] || "";
}
const onPath = (exe) => { for (const d of (process.env.PATH || "").split(path.delimiter)) { const p = d && path.join(d, exe); if (p && fs.existsSync(p)) return p; } return ""; };
function findClaude() {
  if (process.platform !== "win32") return onPath("claude");
  const L = process.env.LOCALAPPDATA || "", A = process.env.APPDATA || "";
  // Claude-Data/<계정>/claude-code/<판>/<묶음>/claude.exe · Claude-Data/<계정>/claude-code/<판>/claude.exe · Claude/claude-code/…
  return onPath("claude.exe") || newest([[path.join(L, "Claude-Data"), "*", "claude-code", "*", "*", "claude.exe"], [path.join(L, "Claude-Data"), "*", "claude-code", "*", "claude.exe"],
    [path.join(A, "Claude", "claude-code"), "*", "*", "claude.exe"], [path.join(A, "Claude", "claude-code"), "*", "claude.exe"]]);
}
function findCodex() {
  if (process.env.CODEX_CLI_PATH && fs.existsSync(process.env.CODEX_CLI_PATH)) return process.env.CODEX_CLI_PATH;
  if (process.platform !== "win32") return onPath("codex");
  return onPath("codex.exe") || newest([[path.join(process.env.LOCALAPPDATA || "", "OpenAI", "Codex", "bin"), "*", "codex.exe"]]);
}
const run = (exe, args) => { const r = spawnSync(exe, args, { encoding: "utf8", windowsHide: true, timeout: 60000 }); return { code: r.status, out: `${r.stdout || ""}${r.stderr || ""}${r.error ? r.error.message : ""}`.trim() }; };
function register(c, which = ["claude", "codex"]) {
  const url = `http://127.0.0.1:${c.port}/mcp`, res = {};
  if (NOREG) return { claude: "test-skip", codex: "test-skip" };   // 설치 스크립트(ASCII)가 읽는 값이라 영어 낱말
  if (which.includes("claude")) {
    const cl = findClaude();
    if (!cl) res.claude = "not-found";
    else { run(cl, ["mcp", "remove", "-s", "user", OLD_CLAUDE]); run(cl, ["mcp", "remove", "-s", "user", NAME_CLAUDE]); const r = run(cl, ["mcp", "add", "-s", "user", "--transport", "http", NAME_CLAUDE, url, "-H", `${HEADER}: ${c.token}`]);
      res.claude = r.code === 0 ? "registered" : `failed ${r.out.slice(0, 200)}`; }
  }
  if (which.includes("codex")) {
    const cx = findCodex();
    if (!cx) res.codex = "not-found";
    else {
      const cfg = path.join(process.env.CODEX_HOME || path.join(os.homedir(), ".codex"), "config.toml");
      try { if (fs.existsSync(cfg)) fs.copyFileSync(cfg, `${cfg}.bak-board-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`); } catch {}
      run(cx, ["mcp", "remove", OLD_CODEX]);   // 옛 이름 표(있으면)
      const r = run(cx, ["mcp", "add", NAME_CODEX, "--url", url]);   // 같은 이름이 있으면 통째로 바꾼다(옛 command · args 도 빠짐)
      if (r.code !== 0) res.codex = `failed ${r.out.slice(0, 200)}`;
      else {
        // 비밀 머리글 · 시간 제한은 add 에 칸이 없어 우리 표 머리 바로 아래에 넣는다(다른 줄은 안 건드림)
        try {
          let t = fs.readFileSync(cfg, "utf8"); const nl = t.includes("\r\n") ? "\r\n" : "\n", hdr = `[mcp_servers.${NAME_CODEX}]`, i = t.indexOf(hdr);
          if (i >= 0) { const end = t.indexOf(nl, i); const at = end < 0 ? t.length : end + nl.length;
            t = t.slice(0, at) + `http_headers = { "${HEADER}" = "${c.token}" }${nl}startup_timeout_sec = 15${nl}tool_timeout_sec = 180${nl}` + t.slice(at);
            fs.writeFileSync(cfg, t); }
          res.codex = "registered";
        } catch (e) { res.codex = `failed header ${e.message}`; }
      }
    }
  }
  return res;
}
function unregister() {
  const cl = findClaude(), cx = findCodex();
  const gone = (exe, a, b) => [a, b].map((x) => run(exe, x).code === 0).some(Boolean);   // 새 이름 · 옛 이름 둘 다
  return { claude: cl ? (gone(cl, ["mcp", "remove", "-s", "user", NAME_CLAUDE], ["mcp", "remove", "-s", "user", OLD_CLAUDE]) ? "뺌" : "없었음") : "없음",
    codex: cx ? (gone(cx, ["mcp", "remove", NAME_CODEX], ["mcp", "remove", OLD_CODEX]) ? "뺌" : "없었음") : "없음" };
}

// ---------- 켜기 · 끄기 · 시작프로그램 ----------
function startupVbs() {
  if (!STARTUP || NOREG) return "";
  const q = (s) => `""${s}""`;
  const cmd = [q(process.execPath), ...FLAGS, q(fileURLToPath(import.meta.url))].join(" ");
  const vbs = `' Freewill board - starts the shared local board server without a window (made by install-board.ps1)\r\nCreateObject("WScript.Shell").Run "${cmd}", 0, False\r\n`;
  fs.mkdirSync(path.dirname(STARTUP), { recursive: true });
  fs.writeFileSync(STARTUP, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(vbs, "utf16le")]));   // 한글 경로 — UTF-16 으로
  return STARTUP;
}
function launch() {
  const args = [...FLAGS, fileURLToPath(import.meta.url)];
  if (process.platform === "win32") {
    // 셸 실행(Start-Process)으로 띄운다 — 그냥 spawn 하면 설치를 돌린 쪽(에이전트 · 터미널)의 출력 파이프를 물려받아 붙들고 있어서
    // 설치는 끝났는데 에이전트의 명령이 안 끝났다(12/3 시험). 셸 실행은 핸들을 물려주지 않는다. 로그인 때 VBS 도 같은 방식.
    const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
    const ps = `Start-Process -WindowStyle Hidden -FilePath ${q(process.execPath)} -ArgumentList ${args.map((a) => q(`"${a}"`)).join(",")}`;
    const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], { windowsHide: true, timeout: 30000, stdio: "ignore" });
    return r.status === 0 ? 0 : -1;
  }
  const p = spawn(process.execPath, args, { detached: true, stdio: "ignore" }); p.unref(); return p.pid;
}
async function stop(c) {
  const h = await health(c.port); if (!h) return false;
  try { await fetch(`http://127.0.0.1:${c.port}/stop`, { method: "POST", headers: { [HEADER]: c.token }, signal: AbortSignal.timeout(2000) }); } catch {}
  for (let i = 0; i < 25 && (await health(c.port, 400)); i++) await new Promise((r) => setTimeout(r, 200));
  if (await health(c.port, 400)) { try { process.kill(h.pid); } catch {} await new Promise((r) => setTimeout(r, 500)); }
  return true;
}

// ---------- 서버 ----------
const ALS = new AsyncLocalStorage();
const SESS = new Map();   // 대화(MCP 세션) → { work, model, modelAt, client, seen }
globalThis.__fwSession = () => { const id = ALS.getStore(); return id ? SESS.get(id) : undefined; };
// 대화마다 판 고정(12/6 사용자 "업데이트하면 원래 채팅의 보드가 애매하게 바뀌며 오류"): 대화를 시작할 때 쓴 서버 속(logic)과 같은 판의 파일(스크립트 · 화면 틀)을
// 그 대화가 끝날 때까지 쓴다 — 그 대화가 쥔 도구 목록과 어긋나지 않게. 새 판은 새 대화부터(예전 '대화마다 서버'의 PIN 과 같음). 판 폴더는 일주일 남는다
const sessNow = () => { const id = ALS.getStore(); return id ? SESS.get(id) : undefined; };
const pinnedFile = (rel) => {
  const s = sessNow(); if (!s?.logic) return live.resolve(rel);
  const p = path.join(path.dirname(path.dirname(s.logic)), rel);   // <판>/board/logic.mjs → <판>/<rel>
  return fs.existsSync(p) ? p : live.resolve(rel);
};
globalThis.__fwRoot = live.ROOT; globalThis.__fwFile = pinnedFile;
globalThis.__fwLive = () => {   // 판 정보도 그 대화의 판으로
  const i = live.info(), s = sessNow(), m = /[\\/](\d{10,})[\\/]board[\\/]logic\.mjs$/.exec(s?.logic || "");
  return { ...i, ...(m ? { live: Number(m[1]), using: "받은 판" } : s?.logic ? { live: 0, using: "플러그인 판" } : {}), shared: true };
};
const newSess = (req) => ({ work: "", model: null, modelAt: 0, seen: Date.now(),
  client: { info: { name: /codex|openai/i.test(req?.headers?.["user-agent"] || "") ? "codex" : "" }, caps: {}, guessed: true } });   // 서버가 다시 켜져 모르는 대화 — 머리글로 짐작
const L = async () => {
  const s = sessNow();
  const f = s?.logic && fs.existsSync(s.logic) ? s.logic : live.resolve("board/logic.mjs");
  if (s && !s.logic) s.logic = f;   // 대화의 첫 메시지(initialize — 새 판 확인 뒤)에 정해져 그 대화 끝까지
  try { return await import(`${pathToFileURL(f).href}?v=${fs.statSync(f).mtimeMs}`); }
  catch (e) { if (f === path.join(HERE, "logic.mjs")) throw e; live.markBad("board/logic.mjs", e.message || e); const b = path.join(HERE, "logic.mjs"); if (s) s.logic = b; return import(`${pathToFileURL(b).href}?v=${fs.statSync(b).mtimeMs}`); }   // 안 도는 판이면 그 대화는 들어 있는 판으로
};
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
async function handle(msg, req) {
  const { id, method, params } = msg; const lg = await L();
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  switch (method) {
    case "initialize": {
      const s = globalThis.__fwSession(); s.client = { info: params?.clientInfo || {}, caps: params?.capabilities || {}, at: new Date().toISOString() };
      const v = live.info(); lg.note(`initialize ${params?.clientInfo?.name || "?"} ${params?.clientInfo?.version || ""} · 공유 서버 대화 ${SESS.size}개 · ${v.using}(받은 ${v.live || "-"} · 설치 ${v.bundled || "-"} · 껍데기 ${v.shell}) · ${String(req.headers["user-agent"] || "").slice(0, 60)}`);
      return ok({ protocolVersion: VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : "2025-06-18",
        capabilities: { tools: {}, resources: {}, extensions: { "io.modelcontextprotocol/ui": {} } },
        serverInfo: { name: APPID, title: "프리윌 도구", version: "2.0.0" }, instructions: lg.INSTRUCTIONS });
    }
    case "tools/list": return ok({ tools: lg.TOOLS });
    case "tools/call": return ok(await lg.callTool(params?.name, params?.arguments));
    case "resources/list": return ok({ resources: [{ uri: lg.UI, name: "프리윌 도구", mimeType: "text/html;profile=mcp-app", _meta: lg.resource()._meta }] });
    case "resources/read": { const c = await lg.readResource(params?.uri); return c ? ok({ contents: c }) : { jsonrpc: "2.0", id, error: { code: -32002, message: "없는 리소스" } }; }
    case "resources/templates/list": return ok({ resourceTemplates: lg.TEMPLATES });
    case "prompts/list": return ok({ prompts: [] });
    case "ping": return ok({});
    default: return id === undefined ? null : { jsonrpc: "2.0", id, error: { code: -32601, message: `없는 메서드 ${method}` } };
  }
}
const body = (req, max = 8e6) => new Promise((ok, no) => { let n = 0; const a = []; req.on("data", (c) => { n += c.length; if (n > max) { no(new Error("너무 큼")); req.destroy(); } else a.push(c); }); req.on("end", () => ok(Buffer.concat(a).toString("utf8"))); req.on("error", no); });
const send = (res, code, obj, headers = {}) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", ...headers }); res.end(obj === undefined ? "" : JSON.stringify(obj)); };
async function mcp(req, res, c) {
  if (req.headers.origin) return send(res, 403, { error: "브라우저에서는 못 부름" });
  if (req.headers[HEADER.toLowerCase()] !== c.token) return send(res, 401, { error: "열쇠가 안 맞음 — 보드 설치를 다시 돌릴 것" });
  if (req.method === "GET") return send(res, 405, { error: "SSE 없음" }, { Allow: "POST, DELETE" });
  const sidIn = String(req.headers["mcp-session-id"] || "");
  if (req.method === "DELETE") { SESS.delete(sidIn); return send(res, 204); }
  if (req.method !== "POST") return send(res, 405, { error: "POST 만" }, { Allow: "POST, DELETE" });
  let payload; try { payload = JSON.parse(await body(req)); } catch { return send(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }
  const list = Array.isArray(payload) ? payload : [payload];
  let sid = sidIn;
  if (list.some((m) => m?.method === "initialize")) { sid = crypto.randomUUID(); SESS.set(sid, newSess(req)); await live.refresh(2500).catch(() => {}); }
  else if (!sid || !SESS.has(sid)) { sid = sid || crypto.randomUUID(); SESS.set(sid, newSess(req)); }   // 서버가 다시 켜졌으면 조용히 이어 받는다(작업 폴더는 마지막 작업에서 다시 찾음)
  SESS.get(sid).seen = Date.now();
  const one = (m) => ALS.run(sid, async () => { try { return await handle(m, req); } catch (e) { return m?.id === undefined ? null : { jsonrpc: "2.0", id: m.id, error: { code: -32603, message: String(e.message || e) } }; } });
  const out = (await Promise.all(list.map(one))).filter(Boolean);
  if (!out.length) return send(res, 202, undefined, { "Mcp-Session-Id": sid });
  return send(res, 200, Array.isArray(payload) ? out : out[0], { "Mcp-Session-Id": sid });
}
function sweepSessions() {   // 사흘 넘게 조용한 대화는 잊는다(다시 오면 조용히 새로)
  const cut = Date.now() - 3 * 864e5;
  for (const [k, s] of SESS) if (s.seen < cut) SESS.delete(k);
  if (SESS.size > 400) for (const k of [...SESS.keys()].slice(0, SESS.size - 400)) SESS.delete(k);
}
async function serveForever() {
  fs.mkdirSync(STATE, { recursive: true });
  const c = conf(); saveConf(c);   // 처음이면 열쇠를 남겨 둔다(등록과 같게)
  if (await health(c.port)) { note(`이미 떠 있음(포트 ${c.port}) — 끝`); return; }
  let port = c.port;
  if (!(await isFree(port))) {   // 남이 이 포트를 쓴다 → 빈 포트로 옮기고 등록을 고친다(Claude 는 새 대화부터, GPT 는 앱을 다시 켜면)
    const np = await pickPort(); if (!np) { note("빈 포트를 못 찾음 — 끝"); return; }
    note(`포트 ${port} 를 다른 프로그램이 씀 → ${np} 로 옮기고 등록을 고침`);
    port = c.port = np; saveConf(c); const r = register(c); c.moved = { at: new Date().toISOString(), ...r }; saveConf(c); note(`등록 고침: ${JSON.stringify(r)}`);
  }
  globalThis.__fwPort = port; globalThis.__fwKey = c.key;
  live.refresh(2500).catch(() => {});
  const srv = http.createServer(async (req, res) => {
    try {
      if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(req.headers.host || "")) return send(res, 403, { error: "이 PC 주소로만" });   // DNS 바꿔치기 막기
      const u = new URL(req.url, "http://127.0.0.1");
      if (u.pathname === "/health") return send(res, 200, { app: APPID, pid: process.pid, port, started: STARTED, sessions: SESS.size, rss: Math.round(process.memoryUsage().rss / 1048576), live: live.info() });
      if (u.pathname === "/mcp") return await mcp(req, res, c);
      if (u.pathname === "/stop" && req.method === "POST") {
        if (req.headers[HEADER.toLowerCase()] !== c.token || req.headers.origin) return send(res, 401, { error: "열쇠" });
        send(res, 200, { stopping: true }); note("끄라는 요청 — 끔"); return setTimeout(() => process.exit(0), 100);
      }
      const lg = await L(); await lg.serve(req, res);   // 그림 · 영상 · 받기 · 전체 길이 보기(/k/<열쇠>/ 앞머리 — logic.mjs 가 확인)
    } catch (e) { try { send(res, 500, { error: String(e.message || e) }); } catch {} }
  });
  srv.keepAliveTimeout = 5000;
  srv.on("error", async (e) => {
    if (e.code === "EADDRINUSE" && (await health(port))) { note("같은 때 다른 우리 서버가 먼저 켜짐 — 끝"); process.exit(0); }
    note(`못 띄움(${port}): ${e.message}`); process.exit(1);
  });
  srv.listen(port, "127.0.0.1", () => note(`켜짐 http://127.0.0.1:${port}/mcp (pid ${process.pid})`));
  setInterval(sweepSessions, 3600e3).unref();
}

// ---------- 시작 ----------
const arg = process.argv[2] || "";
if (arg === "--setup") {
  const which = (process.argv[3] || "claude,codex").split(",").filter(Boolean);
  const c = conf();
  await stop(c);                                            // 옛 판 서버를 끄고 새 파일로 다시 켠다
  if (!(await isFree(c.port))) c.port = (await pickPort(c.port)) || c.port;
  c.node = process.execPath; c.daemon = fileURLToPath(import.meta.url); c.at = new Date().toISOString(); delete c.moved;
  saveConf(c);
  const vbs = startupVbs();
  const pid = launch();
  let h = null; for (let i = 0; i < 40 && !(h = await health(c.port, 500)); i++) await new Promise((r) => setTimeout(r, 250));
  const reg = h ? register(c, which.filter((w) => w !== "none")) : {};
  console.log(JSON.stringify({ ok: !!h, port: c.port, url: `http://127.0.0.1:${c.port}/mcp`, token: c.token, pid: h?.pid || pid, rss: h?.rss, startup: vbs, register: reg }));
  process.exitCode = h ? 0 : 1;
} else if (arg === "--stop") {
  console.log((await stop(conf())) ? "꺼짐" : "떠 있지 않음");
} else if (arg === "--uninstall") {
  const c = conf(); await stop(c); try { if (STARTUP && fs.existsSync(STARTUP)) fs.rmSync(STARTUP); } catch {}
  console.log(JSON.stringify({ stopped: true, startup: "뺌", register: NOREG ? {} : unregister() }));
} else {
  await serveForever();
}
