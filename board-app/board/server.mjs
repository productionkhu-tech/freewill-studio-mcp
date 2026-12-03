#!/usr/bin/env node
// 프리윌 보드(freewill-board) — 채팅 안 검수 보드를 띄우는 로컬 MCP 서버(표준 입출력) + 그림 서버(127.0.0.1, 빈 포트).
// 생성 · 과금 없음. 이 PC 의 작업 폴더를 읽고, 사용자가 보드에서 고른 결과는 make-review --apply 로 넣는다(검수 페이지 저장과 같음).
//   설치 · 등록: board-app/install/install-board.ps1(커넥터 freewill_script("install-board")) — Claude Code 사용자 범위 freewill-board · Codex freewill_board 에 절대 경로로
//   직접 시험: node server.mjs --http-only  → http://127.0.0.1:<포트>/sim?work=<작업 폴더>&qa=1 (흉내 호스트 · 자동 점검)
// 실제 동작은 logic.mjs — 이 파일은 연결만 하는 "껍데기"(바꾸지 않는다 · live.mjs 참고).
// 새 채팅마다: 깃허브에 우리 서명이 붙은 새 서버 판이 있으면 받아서(최대 2.5초) 그 대화는 그 판으로. 없거나 못 받으면 전에 받은 판 → 플러그인 판.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import readline from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as live from "./live.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
globalThis.__fwRoot = live.ROOT; globalThis.__fwFile = live.resolve; globalThis.__fwLive = live.info;   // logic.mjs 가 파일 자리 · 판 정보를 여기서 얻음
const ready = live.refresh(2500).catch(() => {}).finally(() => live.pin());
const L = async () => {
  await ready;
  const f = live.resolve("board/logic.mjs");
  try { return await import(`${pathToFileURL(f).href}?v=${fs.statSync(f).mtimeMs}`); }
  catch (e) { if (f === path.join(HERE, "logic.mjs")) throw e; live.markBad("board/logic.mjs", e.message || e); const b = path.join(HERE, "logic.mjs"); return import(`${pathToFileURL(b).href}?v=${fs.statSync(b).mtimeMs}`); }
};
const log = (...a) => process.stderr.write(a.join(" ") + "\n");   // stdout 은 MCP 전용

// ---------- MCP(표준 입출력, 줄 단위 JSON-RPC) ----------
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
async function handle(msg) {
  const { id, method, params } = msg; const lg = await L();
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  switch (method) {
    case "initialize":
      // 상대가 누군지(Claude Code · Codex …) 기억 — 보드 짐(미리보기 영상)을 상대에 맞게 싣는다
      globalThis.__fwClient = { info: params?.clientInfo || {}, caps: params?.capabilities || {}, at: new Date().toISOString() };
      { const v = live.info(); lg.note(`initialize ${params?.clientInfo?.name || "?"} ${params?.clientInfo?.version || ""} · 서버 ${v.using}(받은 ${v.live || "-"} · 플러그인 ${v.bundled || "-"} · 껍데기 ${v.shell})`); }
      setTimeout(() => { try { lg.selfUpdate?.(); } catch {} }, 15000);   // GPT(Codex) 로 켜졌으면 뒤에서 새 판 받기(12시간에 한 번) — 대화는 안 막음
      return ok({ protocolVersion: VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : "2025-06-18",
        capabilities: { tools: {}, resources: {}, extensions: { "io.modelcontextprotocol/ui": {} } },
        serverInfo: { name: "freewill-board", title: "프리윌 보드", version: "1.0.0" }, instructions: lg.INSTRUCTIONS });
    case "tools/list": return ok({ tools: lg.TOOLS });
    case "tools/call": return ok(await lg.callTool(params?.name, params?.arguments));
    case "resources/list": return ok({ resources: [{ uri: lg.UI, name: "프리윌 보드", mimeType: "text/html;profile=mcp-app", _meta: lg.resource()._meta }] });
    case "resources/read": { const c = await lg.readResource(params?.uri); return c ? ok({ contents: c }) : { jsonrpc: "2.0", id, error: { code: -32002, message: "없는 리소스" } }; }
    case "resources/templates/list": return ok({ resourceTemplates: lg.TEMPLATES });
    case "prompts/list": return ok({ prompts: [] });
    case "ping": return ok({});
    default:
      return id === undefined ? null : { jsonrpc: "2.0", id, error: { code: -32601, message: `없는 메서드 ${method}` } };
  }
}
if (!process.argv.includes("--http-only")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    let m; try { m = JSON.parse(line); } catch { return; }
    try { const out = await handle(m); if (out) process.stdout.write(JSON.stringify(out) + "\n"); }
    catch (e) { if (m.id !== undefined) process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, error: { code: -32603, message: String(e.message || e) } }) + "\n"); }
  });
  rl.on("close", () => process.exit(0));
}

// ---------- 그림 서버(127.0.0.1) — 7961 부터 빈 포트. Claude Code · Codex 가 각자 이 서버를 띄워도 부딪히지 않게 ----------
const srv = http.createServer(async (req, res) => {
  try { const lg = await L(); await lg.serve(req, res); }
  catch (e) { try { res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }); res.end(String(e.message || e)); } catch {} }
});
const ai = process.argv.indexOf("--port"), FIRST = ai > 0 ? Number(process.argv[ai + 1]) || 7961 : 7961;   // 직접 시험할 때 --port 로 시작 포트
let port = FIRST;
srv.on("error", (e) => {
  if (e.code === "EADDRINUSE" && port && port < FIRST + 19) { port++; return srv.listen(port, "127.0.0.1"); }
  if (e.code === "EADDRINUSE" && port) { port = 0; return srv.listen(0, "127.0.0.1"); }   // 채팅을 스무 개 넘게 열어 다 찼으면 아무 빈 포트나
  log(`그림 서버 못 띄움(${port}): ${e.message}`);
});
srv.on("listening", () => { port = srv.address().port; globalThis.__fwPort = port; log(`그림 서버 http://127.0.0.1:${port}`); });
srv.listen(port, "127.0.0.1");
