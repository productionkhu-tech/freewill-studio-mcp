#!/usr/bin/env node
// 공유 보드 서버(board-app/board/daemon.mjs) 자동 시험 — 가짜 홈 · 시험 포트 · 등록 안 함(Claude · Codex · 시작프로그램을 건드리지 않음).
//   node tools/daemon-test.mjs
// 본다: 남이 쓰는 포트면 옆 포트로 · 두 번 켜도 하나 · 열쇠 없거나 브라우저면 거절 · 대화마다 작업 폴더 따로 · 그림 주소는 /k/<열쇠>/ 로만 · 끄기
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import http from "node:http";
import { spawn, spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DAEMON = path.join(REPO, "board-app", "board", "daemon.mjs");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-daemon-test-"));
const HOME = path.join(TMP, "home 김 팀원");
fs.mkdirSync(HOME, { recursive: true });
const P1 = 47991, P2 = 47992;
const env = { ...process.env, USERPROFILE: HOME, HOME, FREEWILL_DAEMON_NOREG: "1", FREEWILL_DAEMON_PORTS: `${P1},${P2},47993` };
const results = []; const ok = (name, cond, note = "") => { results.push(!!cond); console.log(`${cond ? "✓" : "✗"} ${name}${note ? " — " + note : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 시험용 작업 폴더 두 개(05_prompts/review 가 있으면 작업 폴더)
function work(name) { const w = path.join(TMP, name); fs.mkdirSync(path.join(w, "05_prompts", "review"), { recursive: true }); return w; }
const W1 = work("작업 하나"), W2 = work("작업 둘");

// 1) 남이 P1 을 쓰고 있다
const foreign = http.createServer((q, s) => s.end("남의 서버")); await new Promise((r) => foreign.listen(P1, "127.0.0.1", r));
const setup = spawnSync(process.execPath, [DAEMON, "--setup"], { env, encoding: "utf8", timeout: 30000 });
let S = {}; try { S = JSON.parse(setup.stdout.trim().split("\n").pop()); } catch {}
ok("설치(--setup) — 서버가 뜨고 확인됨", S.ok, `포트 ${S.port} · ${S.rss}MB`);
ok("남이 쓰는 포트는 피함", S.port === P2, `${P1} 막힘 → ${S.port}`);
const conf = JSON.parse(fs.readFileSync(path.join(HOME, ".freewill-studio", "board", "daemon.json"), "utf8"));
ok("열쇠 · 포트를 daemon.json 에", conf.port === P2 && conf.token === S.token && /^[0-9a-f]{24,}$/.test(conf.key));

// 2) 두 번 켜도 하나
const again = spawnSync(process.execPath, [DAEMON], { env, encoding: "utf8", timeout: 15000 });
const h = await (await fetch(`http://127.0.0.1:${P2}/health`)).json();
ok("또 켜면 조용히 끝(하나만)", again.status === 0 && h.pid === S.pid, `pid ${h.pid}`);

// 3) 거절
const url = `http://127.0.0.1:${P2}/mcp`, H = { "Content-Type": "application/json", "X-Freewill-Board": S.token };
const rpc = (body, headers = H) => fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
const init = (name) => ({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name, version: "1" } } });
ok("열쇠 없으면 401", (await rpc(init("x"), { "Content-Type": "application/json" })).status === 401);
ok("브라우저(Origin)면 403", (await rpc(init("x"), { ...H, Origin: "https://evil.example" })).status === 403);
const evil = await new Promise((r) => { const q = http.request({ host: "127.0.0.1", port: P2, path: "/health", agent: false, headers: { Host: "evil.example", Connection: "close" } }, (s) => { s.resume(); r(s.statusCode); }); q.on("error", () => r(0)); q.end(); });
ok("다른 Host(DNS 바꿔치기)면 403", evil === 403);

// 4) 대화 둘 — 작업 폴더 따로
const a = await rpc(init("claude-code")), sa = a.headers.get("mcp-session-id");
const b = await rpc(init("codex")), sb = b.headers.get("mcp-session-id");
ok("initialize — 대화마다 세션 번호", a.status === 200 && b.status === 200 && sa && sb && sa !== sb);
const call = async (sid, name, args) => (await (await rpc({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args } }, { ...H, "Mcp-Session-Id": sid })).json()).result;
const tl = (await (await rpc({ jsonrpc: "2.0", id: 3, method: "tools/list" }, { ...H, "Mcp-Session-Id": sa })).json()).result?.tools || [];
ok("tools/list", tl.some((t) => t.name === "freewill_board"), `${tl.length}개`);
const r1 = await call(sa, "freewill_board", { work: W1 }), r2 = await call(sb, "freewill_board", { work: W2 }), r3 = await call(sa, "freewill_board", {});
const wOf = (r) => path.resolve(r?.structuredContent?.work || "?");
ok("대화 A 는 작업 하나 · B 는 작업 둘", wOf(r1) === path.resolve(W1) && wOf(r2) === path.resolve(W2), `${path.basename(wOf(r1))} / ${path.basename(wOf(r2))}`);
ok("A 를 다시 부르면 여전히 작업 하나(B 에 안 섞임)", wOf(r3) === path.resolve(W1), path.basename(wOf(r3)));

// 5) 그림 주소는 /k/<열쇠>/ 로만, 개발용 길은 막힘
const server = r1?.structuredContent?.server || "";
ok("보드에 준 주소에 열쇠 앞머리", server === `http://127.0.0.1:${P2}/k/${conf.key}`, server.replace(conf.key, "<열쇠>"));
ok("열쇠 없는 /api/board 는 404", (await fetch(`http://127.0.0.1:${P2}/api/board`)).status === 404);
ok("열쇠 있는 /api/board 는 응답", (await fetch(`${server}/api/board?work=${encodeURIComponent(W1)}`)).status !== 404);
ok("개발용 /sim/call 은 열쇠가 있어도 404", (await fetch(`${server}/sim/call`, { method: "POST", body: "{}" })).status === 404);

// 6) 세션 끝 · 모르는 세션은 조용히 이어 받음
ok("DELETE 로 세션 끝", (await fetch(url, { method: "DELETE", headers: { ...H, "Mcp-Session-Id": sb } })).status === 204);
const r4 = await rpc({ jsonrpc: "2.0", id: 4, method: "tools/list" }, { ...H, "Mcp-Session-Id": "unknown-session" });
ok("모르는 세션도 받아 줌(서버가 다시 켜졌을 때)", r4.status === 200);
const h2 = await (await fetch(`http://127.0.0.1:${P2}/health`)).json();
ok("메모리", h2.rss < 120, `${h2.rss}MB · 대화 ${h2.sessions}개`);

// 7) 끄기
const st = spawnSync(process.execPath, [DAEMON, "--stop"], { env, encoding: "utf8", timeout: 15000 });
let gone = false; for (let i = 0; i < 20 && !gone; i++) { await sleep(150); try { await fetch(`http://127.0.0.1:${P2}/health`, { signal: AbortSignal.timeout(300) }); } catch { gone = true; } }
ok("--stop 으로 꺼짐", gone, st.stdout.trim());

foreign.close();
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
const pass = results.filter(Boolean).length;
console.log(`\n${pass === results.length ? "✓" : "✗"} ${pass} / ${results.length} 통과`);
process.exitCode = pass === results.length ? 0 : 1;
