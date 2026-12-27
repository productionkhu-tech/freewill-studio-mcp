// 본편 · 앱 명령 · 과금 도구 시험(12/3) — 가짜 홈 · 가짜 시댄스/나노바나나 스크립트로 logic.mjs 의 freewill_final · freewill_seedance · freewill_billing 을 직접 부른다.
// 진짜 앱 · 사용자 폴더 · 커넥터를 건드리지 않는다.   node tools/final-board-test.mjs
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-final-"));
const HOME = path.join(TMP, "home"); fs.mkdirSync(path.join(HOME, "Documents"), { recursive: true });
process.env.USERPROFILE = HOME; process.env.HOME = HOME;
const FAKE = path.join(TMP, "fake-app.mjs");
fs.writeFileSync(FAKE, `
import fs from "node:fs"; import path from "node:path";
const a = process.argv.slice(2), S = process.env.FREEWILL_STATUS_FILE || "";
const st = (o) => { if (S) fs.appendFileSync(S, JSON.stringify({ ...o, at: new Date().toISOString() }) + "\\n"); };
const arg = (v) => (v && v.startsWith("@") ? JSON.parse(fs.readFileSync(v.slice(1), "utf8")) : v ? JSON.parse(v) : {});
if (a[0] === "--choices") { console.log("탭 · 과금:\\n  - \\"K\\" — A팀 · A Test\\n사용자에게 물을 것 — …"); process.exit(0); }
if (a[0] === "--set-billing") { console.log("과금을 넣었다: " + a.slice(1).join(" ")); process.exit(0); }
if (a[0] === "--create-tab") { console.log("탭을 만들었다: " + a[1]); process.exit(0); }
if (a[0] === "--manual") { console.log("설명서 …\\n설명서 버전: 26.11.2702-abcd"); process.exit(0); }
if (a[0] === "--do") {
  const name = a[1], x = arg(a[2]);
  if (name === "cards.list") { console.log(JSON.stringify({ cards: [{ id: "c1", status: "succeeded" }] }, null, 2)); process.exit(0); }
  if (name === "card.final" || name === "card.regenerate") {
    if (!x.billing) { console.error("멈춤: " + name + " 은 과금 코드 \\"A Test\\" 로 나간다. 보내지 않았다 — 확인 카드에 이 코드를 보여 주고 인자에 \\"billing\\": \\"A Test\\" 를 적어 다시 실행할 것"); process.exit(1); }
    console.log("  설명 줄"); console.log(JSON.stringify({ card: { id: name === "card.final" ? "final-" + x.id : "regen-" + x.id }, billing: { name: x.billing } }, null, 2)); process.exit(0);
  }
  console.log(JSON.stringify({ ok: true, name, x }, null, 2)); process.exit(0);
}
// --final(12/27) = 올리기 → 기다리기 → 받기를 한 번에 · --save-final = 이미 올린 카드를 받기만
if (a[0] === "--final" || a[0] === "--save-final") {
  const up = a[0] === "--final", draft = a[1], x = up ? arg(a[2]) : {}, card = up ? "final-" + x.id : a[2]; const work = path.resolve(path.dirname(draft), "..", "..", "..");
  const tsv = path.join(work, "05_prompts", "review", "목록.tsv"); const rows = fs.readFileSync(tsv, "utf8").split("\\n");
  const h = rows[0].split("\\t"), prev = rows.slice(1).map((r) => r.split("\\t")).find((c) => c[1] === path.basename(draft));
  const job = prev ? prev[h.indexOf("작업")] : "x";
  st({ t: "start", app: "seedance", dry: false, work, jobs: [{ name: job, scene: "S010", cut: "C0010" }] });
  if (up && !x.billing) { const m = "card.final 은 과금 코드 \\"A Test\\" 로 나간다. 보내지 않았다 — 확인 카드에 이 코드를 보여 주고 인자에 \\"billing\\": \\"A Test\\" 를 적어 다시 실행할 것"; st({ t: "stop", reason: m }); console.error("멈춤: " + m); process.exit(1); }
  if (up) st({ t: "job", name: job, state: "sending" });
  if (card.includes("slow")) await new Promise((r) => setTimeout(r, 4000));
  if (up) fs.appendFileSync(path.join(work, "올림.txt"), card + "\\n");
  st({ t: "job", name: job, state: "sent", ids: [card], reason: (x.id === "again-1" ? "앱에 이미 있는 " : "") + "본편 카드 " + card });
  if (card.includes("lost")) { st({ t: "job", name: job, state: "unknown", ids: [card], reason: "앱이 10분째 답하지 않아 본편이 끝났는지 모른다" }); process.exit(1); }
  await new Promise((r) => setTimeout(r, 1500));
  if (card.includes("bad")) { st({ t: "job", name: job, state: "failed", ids: [card], reason: "본편이 실패했다 — 테스트" }); st({ t: "stop", reason: "본편이 실패했다 — 테스트" }); process.exit(1); }
  const dir = path.join(work, "04_video_final", "S010", "C0010"); fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, path.basename(draft).replace("_480", "_1080")); fs.copyFileSync(process.env.FAKE_IMG, dest);
  const row = h.map((k, i) => k === "폴더" ? "04_video_final/S010/C0010" : k === "파일" ? path.basename(dest) : k === "받은 시각" ? new Date().toISOString() : k === "해상도" ? "1080" : k === "카드" ? card : prev ? prev[i] : "");
  fs.appendFileSync(tsv, row.join("\\t") + "\\n"); st({ t: "job", name: job, state: "done", files: [dest] }); st({ t: "end", ok: true }); process.exit(0);
}
console.log("모르는 모드"); process.exit(2);
`);
const IMG = path.join(TMP, "fake.png"); fs.writeFileSync(IMG, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64")); process.env.FAKE_IMG = IMG;
// 작업 폴더 + 초안 한 개(받은 것)
const W = path.join(TMP, "work"); const D = path.join(W, "03_video_draft", "S010", "C0010"); fs.mkdirSync(D, { recursive: true }); fs.mkdirSync(path.join(W, "05_prompts", "review"), { recursive: true });
const DRAFT = path.join(D, "FW_S010_C0010_V001_480.mov"); fs.copyFileSync(IMG, DRAFT);
fs.writeFileSync(path.join(W, "05_prompts", "review", "목록.tsv"), ["폴더\t파일\t작업\t테이크\t모델\t원본\t카드\ttask\t씬\t컷\t범위\t안\t해상도\t받은 시각\t받기\t프롬프트",
  ["03_video_draft/S010/C0010", path.basename(DRAFT), "shot_a", "A", "dreamina-seedance-2-5-260628", "", "draft-1", "", "S010", "C0010", "", "", "480", new Date(Date.now() - 3600e3).toISOString(), "", ""].join("\t")].join("\n") + "\n");
globalThis.__fwFile = (rel) => (rel.startsWith("scripts/send-to-") ? FAKE : path.join(REPO, "board-app", rel));
process.chdir(HOME); process.argv.push("--http-only");
const L = await import(pathToFileURL(path.join(REPO, "board-app", "board", "logic.mjs")).href);
const ok = (name, c, note = "") => { console.log(`${c ? "✓" : "✗"} ${name}${note ? " — " + note : ""}`); if (!c) process.exitCode = 1; };
const T = (r) => r?.content?.[0]?.text || "";
// 과금 · 명단
const b1 = await L.callTool("freewill_billing", { app: "nanobanana", action: "list" }); ok("과금 list(나노바나나)", !b1.isError && /A팀/.test(T(b1)), T(b1).split("\n")[0]);
const b2 = await L.callTool("freewill_billing", { app: "seedance", action: "set", tab: "K", team: "a", project: "b" }); ok("시댄스 과금은 도구로 못 바꿈", b2.isError && /앱 설정 패널/.test(T(b2)));
const b3 = await L.callTool("freewill_billing", { app: "nanobanana", action: "set", tab: "K" }); ok("set 은 tab · team · project 다 필요", b3.isError);
const b4 = await L.callTool("freewill_billing", { app: "nanobanana", action: "set", tab: "K", team: "A팀", project: "A Test" }); ok("set(사용자가 고른 값)", !b4.isError && /--tab K --team A팀 --project A Test/.test(T(b4)), T(b4).split("\n")[1]);
// 앱 명령
const c1 = await L.callTool("freewill_seedance", { command: "cards.list", args: { project: "K" } }); ok("앱 명령 cards.list → JSON 결과", !c1.isError && c1.structuredContent?.result?.cards?.length === 1 && !/"cards"/.test(c1.structuredContent.message) && /"cards"/.test(T(c1)));
const c2 = await L.callTool("freewill_seedance", { command: "card.final", args: { id: "x" } }); ok("본편은 freewill_seedance 가 아니라 freewill_final 로", c2.isError && /freewill_final/.test(T(c2)));
const c3 = await L.callTool("freewill_seedance", { command: "card.regenerate", args: { id: "c1" } }); ok("재생성 billing 없으면 멈춤(과금 코드 알려 줌)", c3.isError && /A Test/.test(T(c3)));
const c4 = await L.callTool("freewill_seedance", { command: "card.regenerate", args: { id: "c1", billing: "A Test" } }); ok("재생성(billing) → 새 카드", !c4.isError && c4.structuredContent?.result?.card?.id === "regen-c1");
// 본편
const f0 = await L.callTool("freewill_final", { draft: DRAFT }); const f0w = await L.callTool("freewill_wait", { work: W, timeout_seconds: 0 });
ok("본편 billing 없으면 멈춤(과금 코드 알려 줌 · 도구 인자 말로 · 보낸 것으로 안 셈)", f0.isError && /billing="A Test"/.test(T(f0)) && f0w.structuredContent?.none === true, T(f0).split("\n").slice(-1)[0].slice(0, 120));
const f1 = await L.callTool("freewill_final", { draft: DRAFT, billing: "A Test" });
// 12/8 — 결과 보드를 뺐다: 본편은 올린 뒤 기다리기로 추적(다음 도구 freewill_wait), 보드 말 없음
const w0 = await L.callTool("freewill_wait", { work: W, send: f1.structuredContent?.final?.send, timeout_seconds: 0 });
const j0 = w0.structuredContent?.sends?.[0]?.jobs?.[0];
ok("본편: 카드 id 는 받기 목록에서(draft-1) · 기다리기에 그 컷(C0010)이 만드는 중 · 다음은 freewill_wait(보드 없음)", f1.structuredContent?.final?.card === "final-draft-1" && j0?.cut === "C0010" && j0?.state !== "failed" &&
  f1.structuredContent?.next?.tool === "freewill_wait" && !JSON.stringify(f1).includes("freewill_board"), `${j0?.cut}:${j0?.state} · next ${f1.structuredContent?.next?.tool}`);
const w = await L.callTool("freewill_wait", { work: W, send: f1.structuredContent?.final?.send, timeout_seconds: 20 });
ok("본편: 기다리면 완료 · 04_video_final 에 _1080", w.structuredContent?.all_terminal && /완료 1/.test(T(w)) && fs.existsSync(path.join(W, "04_video_final", "S010", "C0010", "FW_S010_C0010_V001_1080.mov")), T(w).split("\n")[0]);
const fl = w.structuredContent?.sends?.[0]?.jobs?.[0]?.files || [];
ok("본편: 기다리기 결과에 놓인 본편 파일(_1080) · 다음은 알리기(앱 화면)", fl.some((f) => /_1080/.test(f) && fs.existsSync(f)) && /앱 화면/.test(w.structuredContent?.next?.say || ""), fl.map((f) => path.basename(f)).join(","));
const f2 = await L.callTool("freewill_final", { draft: DRAFT, billing: "A Test", card: "bad-1" });
await new Promise((r) => setTimeout(r, 3000));
const w2 = await L.callTool("freewill_wait", { work: W, send: f2.structuredContent?.final?.send, timeout_seconds: 5 });
ok("본편 실패: 실패 · 까닭", w2.structuredContent?.all_terminal && w2.structuredContent.sends?.[0]?.jobs?.[0]?.state === "failed" && /실패/.test(w2.structuredContent.sends[0].jobs[0].reason || ""), JSON.stringify(w2.structuredContent?.sends?.[0]?.jobs?.[0] || {}).slice(0, 120));
// 12/27 — 끊겨도 카드를 잃지 않게: 목록에 먼저 적고 뒤에서 올린다 · 같은 것을 또 부르면 또 안 올린다 · 확인 못 함은 실패가 아니다 · 받기만
const ups = () => fs.readFileSync(path.join(W, "올림.txt"), "utf8").split("\n").filter(Boolean);
const [g1, g2] = await Promise.all([L.callTool("freewill_final", { draft: DRAFT, billing: "A Test", card: "slow-1" }), new Promise((r) => setTimeout(r, 1200)).then(() => L.callTool("freewill_final", { draft: DRAFT, billing: "A Test", card: "slow-1" }))]);
ok("본편: 올리는 중에 또 부르면 또 올리지 않고 그것을 기다리게", !g2.isError && g2.structuredContent?.final?.seen && g2.structuredContent.final.send === g1.structuredContent?.final?.send && ups().filter((x) => x === "final-slow-1").length === 1, T(g2).slice(0, 80));
const g3 = await L.callTool("freewill_final", { draft: DRAFT, billing: "A Test", card: "lost-1" }); await new Promise((r) => setTimeout(r, 600));
const w3 = await L.callTool("freewill_wait", { work: W, send: g3.structuredContent?.final?.send, timeout_seconds: 3 });
const l3 = JSON.stringify(w3.structuredContent || {});
ok("본편 확인 못 함: 실패가 아니라 확인 못 함 · 새로 만들지 말고 같은 도구를 다시", /"state":"unknown"/.test(l3) && !/"state":"failed"/.test(l3) && /확인 못 함 1/.test(T(w3)) && /freewill_final/.test(w3.structuredContent?.unknown || "") && /새로 만들지 않/.test(w3.structuredContent?.unknown || ""), T(w3).split("\n")[0]);
const g4 = await L.callTool("freewill_final", { draft: DRAFT, billing: "A Test", card: "again-1" });
ok("본편: 앱에 이미 있으면 새로 올리지 않았다고 알림", g4.structuredContent?.final?.seen === true && /새로 올리지 않음/.test(T(g4)), T(g4).slice(0, 80));
const n5 = ups().length, g5 = await L.callTool("freewill_final", { draft: DRAFT, final_card: "final-x9" }), w5 = await L.callTool("freewill_wait", { work: W, send: g5.structuredContent?.final?.send, timeout_seconds: 10 });
ok("본편 받기만(final_card): billing 없이 · 올리지 않고 받음", !g5.isError && ups().length === n5 && /완료 1/.test(T(w5)), T(w5).split("\n")[0]);
process.chdir(os.tmpdir()); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
process.exit(process.exitCode || 0);
