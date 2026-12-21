#!/usr/bin/env node
// 설치 이름 시험(12/21 · 요구 R32) — 사용자 "보드가 아직도 잇다잖아": 채팅의 도구 줄에 옛 등록 이름 freewill-board 가 보였다.
//   node tools/install-name-test.mjs
// 가짜 홈 · 가짜 claude 명령(기록만) · 가짜 Codex 설정 — 진짜 Claude · Codex 설정 · 앱은 건드리지 않는다(R16).
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-install-name-"));
// logic.mjs 는 불러오는 순간 홈 아래(열쇠 파일)를 읽으니 먼저 가짜 홈으로
const IMPORT_HOME = path.join(TMP, "import-home");
fs.mkdirSync(IMPORT_HOME, { recursive: true });
Object.assign(process.env, { USERPROFILE: IMPORT_HOME, HOME: IMPORT_HOME, FREEWILL_DAEMON_NOREG: "1" });
const L = await import(pathToFileURL(path.join(REPO, "board-app", "board", "logic.mjs")).href);

const out = []; const ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${!c && why ? `\n    ${String(why).slice(0, 1500).replace(/\n/g, "\n    ")}` : ""}`);
const read = (p) => { try { return fs.readFileSync(p, "utf8"); } catch { return ""; } };
const TOKEN = "a".repeat(48), PORT = 47994;

// ---- 1) Codex 설정 글 ----
const toml = [
  "model = \"x\"", "", "[mcp_servers.node_repl]", "command = \"node\"", "",
  "[mcp_servers.freewill_board]", `http_headers = { "X-Freewill-Board" = "${TOKEN}" }`, "startup_timeout_sec = 15", "tool_timeout_sec = 180", `url = "http://127.0.0.1:${PORT}/mcp"`, "",
  "[mcp_servers.freewill_board.tools.freewill_send]", "approval_mode = \"approve\"", "",
  "[plugins.\"freewill-studio@freewill\"]", "enabled = true", "",
].join("\r\n");
const r1 = L.renameCodexToml(toml);
ok(r1.changed && !r1.removed && !r1.text.includes("freewill_board") && r1.text.includes("[mcp_servers.freewill_tools]\r\n") &&
  r1.text.includes("[mcp_servers.freewill_tools.tools.freewill_send]\r\napproval_mode = \"approve\"") &&
  r1.text.replace(/freewill_tools/g, "freewill_board") === toml && !/[^\r]\n/.test(r1.text),
  "Codex 표 이름만 바꿈(하위 표 · 줄 끝 그대로)", r1.text);
const both = toml + "[mcp_servers.freewill_tools]\r\nurl = \"http://127.0.0.1:1/mcp\"\r\n";
const r2 = L.renameCodexToml(both);
ok(r2.changed && r2.removed && !r2.text.includes("freewill_board") && r2.text.includes("[mcp_servers.freewill_tools]\r\nurl = \"http://127.0.0.1:1/mcp\"") &&
  r2.text.includes("[plugins.\"freewill-studio@freewill\"]") && r2.text.includes("[mcp_servers.node_repl]"),
  "Codex: 새 이름 표가 이미 있으면 옛 표(하위 표까지)만 뺌", r2.text);
const r3 = L.renameCodexToml(r1.text);
ok(!r3.changed && r3.text === r1.text, "Codex: 이미 새 이름이면 그대로");

// ---- 2) 허용 규칙 ----
const st = { permissions: { allow: ["Bash(git status)", "mcp__freewill-board__freewill_send", "mcp__freewill-board", "mcp__freewill-boardx__y"], deny: ["mcp__freewill-board__freewill_final"] } };
const n = L.mapPermissionRules(st);
ok(n === 3 && st.permissions.allow.includes("mcp__freewill-tools__freewill_send") && st.permissions.allow.includes("mcp__freewill-tools") &&
  st.permissions.allow.includes("mcp__freewill-board__freewill_send") && !st.permissions.allow.some((r) => r.startsWith("mcp__freewill-toolsx")) &&
  st.permissions.deny.includes("mcp__freewill-tools__freewill_final") && L.mapPermissionRules(st) === 0,
  "허용 규칙: 새 이름으로 하나씩 더함(옛 것은 그대로 · 두 번 해도 한 번)", JSON.stringify(st));

// ---- 3) 바꾸기 전체(가짜 홈 · 가짜 claude 명령) ----
function fakeHome(name, { claude = true, codex = true } = {}) {
  const home = path.join(TMP, name), proj = path.join(TMP, `${name}-프로젝트`);
  fs.mkdirSync(path.join(home, ".freewill-studio", "board"), { recursive: true });
  fs.writeFileSync(path.join(home, ".freewill-studio", "board", "daemon.json"), JSON.stringify({ port: PORT, token: TOKEN, key: "b".repeat(24) }));
  const servers = claude ? { "freewill-board": { type: "http", url: `http://127.0.0.1:${PORT}/mcp`, headers: { "X-Freewill-Board": TOKEN } }, other: { type: "stdio", command: "x" } } : { other: { type: "stdio", command: "x" } };
  fs.writeFileSync(path.join(home, ".claude.json"), JSON.stringify({ mcpServers: servers, projects: { [proj]: { allowedTools: [] } } }, null, 2));
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.writeFileSync(path.join(home, ".claude", "settings.json"), JSON.stringify({ permissions: { allow: ["mcp__freewill-board__freewill_apps"] } }, null, 2) + "\n");
  fs.mkdirSync(path.join(proj, ".claude"), { recursive: true });
  fs.writeFileSync(path.join(proj, ".claude", "settings.local.json"), JSON.stringify({ permissions: { allow: ["mcp__freewill-board__freewill_wait"] } }, null, 2));
  fs.writeFileSync(path.join(proj, ".claude", "settings.json"), JSON.stringify({ permissions: { allow: ["mcp__freewill-board__freewill_send"] } }, null, 2));   // 저장소에 올라가는 파일 — 안 건드려야
  if (codex) { fs.mkdirSync(path.join(home, ".codex"), { recursive: true }); fs.writeFileSync(path.join(home, ".codex", "config.toml"), toml); }
  return { home, proj };
}
// 가짜 claude 명령 — 부른 것을 적고, mcp add/remove 를 가짜 .claude.json 에 흉내 낸다
function fakeRun(home, { failAdd = false } = {}) {
  const calls = [];
  const run = async (exe, args) => {
    calls.push(args.join(" "));
    const f = path.join(home, ".claude.json"), j = JSON.parse(fs.readFileSync(f, "utf8"));
    if (args[1] === "add") { if (failAdd) return { code: 1, out: "가짜 실패" }; const [name, url] = args.slice(6, 8); j.mcpServers[name] = { type: "http", url, headers: { "X-Freewill-Board": args[9].split(": ")[1] } }; }
    if (args[1] === "remove") { const name = args[4]; if (!j.mcpServers[name]) return { code: 1, out: "없음" }; delete j.mcpServers[name]; }
    fs.writeFileSync(f, JSON.stringify(j, null, 2)); return { code: 0, out: "" };
  };
  return { calls, run };
}
const env = (home) => ({ PATH: process.env.PATH, LOCALAPPDATA: path.join(home, "AppData", "Local"), APPDATA: path.join(home, "AppData", "Roaming") });

{
  const { home, proj } = fakeHome("팀원 김");
  const { calls, run } = fakeRun(home);
  const res = await L.renameInstall({ home, env: env(home), run, claudeExe: "claude.exe" });
  const j = JSON.parse(read(path.join(home, ".claude.json")));
  const iAdd = calls.findIndex((c) => c.startsWith("mcp add -s user --transport http freewill-tools ")), iRm = calls.indexOf("mcp remove -s user freewill-board");
  ok(res.claude === "바꿈" && iAdd >= 0 && iRm > iAdd && calls[iAdd].includes(`http://127.0.0.1:${PORT}/mcp -H X-Freewill-Board: ${TOKEN}`) &&
    j.mcpServers["freewill-tools"]?.url === `http://127.0.0.1:${PORT}/mcp` && !j.mcpServers["freewill-board"] && j.mcpServers.other,
    "Claude: 새 이름을 먼저 붙이고 옛 이름을 뺌(같은 주소 · 열쇠 · 다른 서버는 그대로)", JSON.stringify({ res, calls }));
  const cfg = read(path.join(home, ".codex", "config.toml"));
  const bak = fs.readdirSync(path.join(home, ".codex")).find((f) => f.startsWith("config.toml.bak-rename-"));
  ok(/바꿈/.test(res.codex) && cfg.includes("[mcp_servers.freewill_tools]") && !cfg.includes("freewill_board") && bak && read(path.join(home, ".codex", bak)) === toml,
    "Codex: 설정의 표 이름을 바꾸고 백업을 남김", JSON.stringify(res));
  const user = JSON.parse(read(path.join(home, ".claude", "settings.json"))), local = JSON.parse(read(path.join(proj, ".claude", "settings.local.json")));
  const shared = JSON.parse(read(path.join(proj, ".claude", "settings.json")));
  ok(res.rules === 2 && user.permissions.allow.includes("mcp__freewill-tools__freewill_apps") && local.permissions.allow.includes("mcp__freewill-tools__freewill_wait") &&
    shared.permissions.allow.length === 1 && read(path.join(home, ".claude", "settings.json")).endsWith("}\n"),
    "허용 규칙: 사용자 설정 · 프로젝트 settings.local.json 에 새 이름 규칙(저장소에 올라가는 settings.json 은 그대로)", JSON.stringify({ res, user, local, shared }));
  const again = fakeRun(home), res2 = await L.renameInstall({ home, env: env(home), run: again.run, claudeExe: "claude.exe" });
  ok(res2.claude === "이미 새 이름" && res2.codex === "이미 새 이름" && res2.rules === 0 && again.calls.length === 0, "다시 돌려도 할 일 없음(명령 안 부름)", JSON.stringify({ res2, calls: again.calls }));
}
{
  const { home } = fakeHome("팀원 박");
  const { calls, run } = fakeRun(home, { failAdd: true });
  const res = await L.renameInstall({ home, env: env(home), run, claudeExe: "claude.exe" });
  const j = JSON.parse(read(path.join(home, ".claude.json")));
  ok(/실패/.test(res.claude) && j.mcpServers["freewill-board"] && !calls.some((c) => c.includes("remove -s user freewill-board")),
    "Claude: 새 이름 등록이 안 되면 옛 이름을 빼지 않음(도구가 사라지지 않게)", JSON.stringify({ res, calls }));
}
{
  const { home } = fakeHome("팀원 최", { claude: false, codex: false });
  const { calls, run } = fakeRun(home);
  const res = await L.renameInstall({ home, env: env(home), run, claudeExe: "claude.exe" });
  ok(res.claude === "등록 없음" && res.codex === "등록 없음" && !calls.length && !fs.existsSync(path.join(home, ".codex")),
    "안 깐 앱은 새로 등록하지 않음(Claude · Codex 중 깐 쪽만)", JSON.stringify({ res, calls }));
}

// ---- 4) 열린 대화가 쓰는 중엔 기다림 ----
{
  const now = Date.now(), M = 60e3;
  const act = (since, ...ago) => ({ since: now - since * M, seen: new Set(ago.map((a) => ({ seen: now - a * M }))) });
  ok(!L.quietFor(now, act(60, 30, 3)) && !L.quietFor(now, act(5, 30)) && !L.quietFor(now, null) && L.quietFor(now, act(60, 30, 16)) && L.quietFor(now, act(20)),
    "다른 대화가 15분 안에 도구를 썼으면 기다림(모든 대화가 15분 조용할 때만 · 모으기 시작하고 15분 뒤부터)");
}

// ---- 5) 시험 · 개발에선 안 돎 ----
ok(L.renameGuard() === "건너뜀", "시험 · 개발에선 안 돎(이 시험 · 저장소에서 불러온 서버 속)", L.renameGuard());
{
  const guard = await new Promise((done) => {
    const p = spawn(process.execPath, ["--input-type=module", "-e", `const L = await import(${JSON.stringify(pathToFileURL(path.join(REPO, "board-app", "board", "logic.mjs")).href)}); console.log("GUARD " + L.renameGuard()); process.exit(0);`],
      { env: { ...process.env, FREEWILL_DAEMON_NOREG: "", FREEWILL_DAEMON_HOME: "", FREEWILL_LIVE_TEST: "", FREEWILL_BOARD_LIVE: "", USERPROFILE: IMPORT_HOME, HOME: IMPORT_HOME } });
    let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c)); p.on("close", () => done(o));
  });
  ok(/GUARD (건너뜀|공유 서버 아님|설치 자리 아님)/.test(guard), "시험 · 개발에선 안 돎(시험 표시가 없어도 공유 서버 · 설치 자리가 아니면)", guard);
}

// ---- 6) 앱 읽기: 새 이름도 깔림 ----
{
  const home = path.join(TMP, "앱읽기"), fakeTemp = path.join(TMP, "temp");
  for (const d of [path.join(home, ".freewill-studio", "board-app", "board"), path.join(home, ".freewill-studio", "board"), path.join(home, ".codex"), fakeTemp]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(home, ".freewill-studio", "board-app", "board", "server.mjs"), "// 가짜");
  fs.writeFileSync(path.join(home, ".freewill-studio", "board", "daemon.json"), JSON.stringify({ port: PORT, token: TOKEN }));
  fs.writeFileSync(path.join(home, ".claude.json"), JSON.stringify({ mcpServers: { "freewill-tools": { type: "http", url: "x" } } }));
  fs.writeFileSync(path.join(home, ".codex", "config.toml"), r1.text);
  const e = { ...process.env, USERPROFILE: home, HOME: home, APPDATA: path.join(home, "AppData", "Roaming"), LOCALAPPDATA: path.join(home, "AppData", "Local"), TEMP: fakeTemp, TMP: fakeTemp, TMPDIR: fakeTemp,
    FREEWILL_NB_URL: "http://127.0.0.1:1", FREEWILL_SD_URL: "http://127.0.0.1:1" };
  delete e.CLAUDE_CONFIG_DIR; delete e.CODEX_HOME;
  const o = await new Promise((done) => {
    const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"), "--json"], { env: e });
    let s = ""; p.stdout.on("data", (c) => (s += c)); p.stderr.on("data", (c) => (s += c));
    const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(s); });
  });
  let b = null; try { b = JSON.parse(o.trim().split("\n").pop()).board; } catch {}
  ok(process.platform !== "win32" || (b?.installed && b?.registered?.claude === true && b?.registered?.codex === true), "앱 읽기: 새 이름도 깔림으로 봄(Claude · Codex)", JSON.stringify(b) || o.slice(0, 800));
}

// ---- 7) 새 설치 · 문서 ----
{
  const d = read(path.join(REPO, "board-app", "board", "daemon.mjs")), ps = read(path.join(REPO, "board-app", "install", "install-board.ps1"));
  ok(/const NAME_CLAUDE = "freewill-tools", NAME_CODEX = "freewill_tools"/.test(d) && /OLD_CLAUDE = "freewill-board", OLD_CODEX = "freewill_board"/.test(d) &&
    /\["mcp", "remove", "-s", "user", OLD_CLAUDE\]/.test(d) && /\["mcp", "remove", OLD_CODEX\]/.test(d) && !/title: "프리윌 보드"/.test(d) &&
    /\$Name = "freewill-tools"/.test(ps) && /^[\x00-\x7F]*$/.test(ps),
    "새 설치는 새 이름으로 · 옛 이름 지움(설치 스크립트 · 공유 서버 껍데기)");
  const docs = ["SETUP.md", "BOARD.md", "plugins/freewill-studio/skills/freewill-generate/GUIDE.md", "plugins/freewill-studio/skills/freewill-generate/references/read-apps-without-node.md",
    "plugins/freewill-studio/scripts/send-to-seedance.mjs", "plugins/freewill-studio/scripts/send-to-nanobanana.mjs"].filter((f) => /설치 이름 '보드'/.test(read(path.join(REPO, f))));
  ok(!docs.length, "문서 · 안내에 '설치 이름 보드'가 없음", docs.join(", "));
}

console.log(out.join("\n")); console.log(`${out.filter((x) => x.startsWith("✓")).length} / ${out.length}`);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
process.exit(out.some((x) => x.startsWith("✗")) ? 1 : 0);
