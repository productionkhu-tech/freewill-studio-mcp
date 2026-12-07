// 보내기 스크립트의 도구 서버 가드 시험(12/5 · 12/8 보드를 빼며 말만 바꿈) — 가짜 집 · 가짜 APPDATA · 가짜 보드 서버(http 404). 진짜 보드 서버 · 앱 · 커넥터는 안 건드린다.
//   node tools/guard-test.mjs   (12/8 저장소로 옮김 — 요구 대장 R1 의 시험)
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { spawn } from "node:child_process";
import os from "node:os"; import { fileURLToPath } from "node:url";
const REPO = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = process.argv[3] || path.join(os.tmpdir(), `fw-guard-${process.pid}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const PORT = 47993;   // 진짜 보드 서버(47961~)와 다른 시험용 포트
const out = []; const ok = (c, s) => out.push(`${c ? "✓" : "✗"} ${s}`);
const mkHome = (name, { installed = true, vbs = false } = {}) => {
  const home = path.join(TMP, name), app = path.join(TMP, name + "-appdata");
  fs.mkdirSync(app, { recursive: true });
  if (vbs) { const p = path.join(app, "Microsoft", "Windows", "Start Menu", "Programs", "Startup"); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, "Freewill Board.vbs"), "' 가짜"); }
  if (installed) { const p = path.join(home, ".freewill-studio", "board-app", "board"); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, "server.mjs"), "// 가짜"); }
  const b = path.join(home, ".freewill-studio", "board"); fs.mkdirSync(b, { recursive: true }); fs.writeFileSync(path.join(b, "daemon.json"), JSON.stringify({ port: PORT }));
  return { home, app };
};
// 비동기로 돌린다 — spawnSync 는 이 프로세스를 멈춰 같은 프로세스의 가짜 보드 서버가 대답을 못 한다
const run = (script, { home, app }, extra = [], env = {}) => new Promise((done) => {
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", script), path.join(TMP, "없는-jobs.json"), ...extra], {
    env: { ...process.env, USERPROFILE: home, HOME: home, APPDATA: app, FREEWILL_NB_URL: "http://127.0.0.1:1", FREEWILL_SD_URL: "http://127.0.0.1:1", FREEWILL_FROM_BOARD: "", ...env },
  });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c));
  const t = setTimeout(() => p.kill(), 60000); p.on("close", () => { clearTimeout(t); done(o); });
});
const isStop = (t) => /도구 freewill_send 로 한다/.test(t), isDown = (t) => /도구 서버가 꺼져 있다/.test(t);
const notYet = (t) => /가 아직 없다 — 아무것도 안 보냈다/.test(t);
const passed = (t) => !isStop(t) && !isDown(t) && !notYet(t);   // 가드를 지나 jobs 파일 쪽에서 멈춤
const listen = () => new Promise((r) => { const s = http.createServer((q, a) => { a.writeHead(404); a.end("없는 주소"); }).listen(PORT, "127.0.0.1", () => r(s)); });

for (const script of ["send-to-nanobanana.mjs", "send-to-seedance.mjs"]) {
  const tag = script.includes("nano") ? "나노바나나" : "시댄스";
  const h1 = mkHome(`${tag}-없음`, { installed: false }), t1 = await run(script, h1);
  ok(notYet(t1) && /install-board/.test(t1) && /새 채팅/.test(t1), `${tag}: 도구 서버 안 깔린 윈도 PC → 안 보내고 설치부터(깔고 새 채팅에서)`);
  ok(passed(await run(script, h1, ["--no-board"])), `${tag}: 도구 서버 안 깔림 + --no-board(설치가 안 돼 사용자가 허락) → 통과`);
  const srv = await listen();
  const h2 = mkHome(`${tag}-켜짐`);
  ok(isStop(await run(script, h2)), `${tag}: 도구 서버 켜짐 → 도구로 하라고 멈춤`);
  ok(isStop(await run(script, h2, ["--no-board"])), `${tag}: 도구 서버 켜짐 + --no-board → 그래도 멈춤(우회 안 됨)`);
  ok(passed(await run(script, h2, [], { FREEWILL_FROM_BOARD: "1" })), `${tag}: 도구 서버가 돌리면(FREEWILL_FROM_BOARD=1) 통과`);
  await new Promise((r) => srv.close(r));
  const h3 = mkHome(`${tag}-꺼짐`, { vbs: true }), t3 = await run(script, h3);
  ok(isDown(t3) && /wscript ".*Freewill Board\.vbs"/.test(t3) && /새 채팅에서 같은 요청/.test(t3), `${tag}: 꺼짐 → 안 보내고 켜는 명령(wscript 시작프로그램) + '새 채팅에서 다시'`);
  const t4 = await run(script, mkHome(`${tag}-시작없음`));
  ok(isDown(t4) && /install-board/.test(t4), `${tag}: 꺼짐 · 시작프로그램도 없음 → 설치 다시`);
  ok(passed(await run(script, h3, ["--no-board"])), `${tag}: 꺼짐 + --no-board(사용자가 명령으로 보내라고 함) → 통과`);
}
console.log(out.join("\n")); console.log(`${out.filter((x) => x.startsWith("✓")).length} / ${out.length}`);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
process.exit(out.some((x) => x.startsWith("✗")) ? 1 : 0);
