#!/usr/bin/env node
// 프리윌 보드(개발판, freewill-mcp-dev) — 채팅 안 검수 보드를 띄우는 로컬 MCP 서버(표준 입출력) + 그림 서버(127.0.0.1, 빈 포트).
// 생성 · 과금 없음. 이 PC 의 작업 폴더를 읽고, 사용자가 보드에서 고른 결과는 make-review --apply 로 넣는다(검수 페이지 저장과 같음).
//   등록: Claude Code  claude mcp add -s user freewill-mcp-dev -- node <이 파일>
//         Codex        ~/.codex/config.toml [mcp_servers.freewill_mcp_dev] command = "node", args = ["<이 파일>"]
//   직접 시험: node server.mjs --http-only  → http://127.0.0.1:<포트>/sim?work=<작업 폴더>&qa=1 (흉내 호스트 · 자동 점검)
// 실제 동작은 logic.mjs — 부를 때마다 새로 읽으니 고쳐도 대화를 다시 열 필요 없다(이 파일은 연결만).
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import readline from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LOGIC = path.join(HERE, "logic.mjs");
const L = async () => import(`${pathToFileURL(LOGIC).href}?v=${fs.statSync(LOGIC).mtimeMs}`);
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
      lg.note(`initialize ${params?.clientInfo?.name || "?"} ${params?.clientInfo?.version || ""}`);
      return ok({ protocolVersion: VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : "2025-06-18",
        capabilities: { tools: {}, resources: {}, extensions: { "io.modelcontextprotocol/ui": {} } },
        serverInfo: { name: "freewill-mcp-dev", title: "프리윌 보드(개발판)", version: "0.1.0" }, instructions: lg.INSTRUCTIONS });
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
  if (e.code === "EADDRINUSE" && port < FIRST + 19) { port++; return srv.listen(port, "127.0.0.1"); }
  log(`그림 서버 못 띄움(${port}): ${e.message}`);
});
srv.on("listening", () => { globalThis.__fwPort = port; log(`그림 서버 http://127.0.0.1:${port}`); });
srv.listen(port, "127.0.0.1");
