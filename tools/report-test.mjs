// 결과를 사실대로 알리는지 · 멀쩡한 문장을 막지 않는지(12/27 넷째 검토) — 진짜 보내기 스크립트와 도구 서버를 가짜 앱(tools/fake-apps.mjs)에 돌린다. 진짜 앱 · 돈은 안 건드린다.
//   node tools/report-test.mjs [스크립트 폴더]      (폴더를 주면 그 스크립트로, 도구 서버 시험은 뺀다 — 옛 판이 걸리는지 볼 때)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { REPO, SCRIPTS, TMP, ok, sleep, until, VERSION, SD25, CODE, GP, bench, work, PROMPT, jobsFile, video, image, V, I, again, tail, kill, nextSeq, finish } from "./fake-apps.mjs";
const parts = [], movs = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).filter((x) => /mov$/.test(x)) : []);

// 1-가) 만들어졌는데 파일을 못 받음 — '완료'가 아니라 '확인 못 함', 다시 부르면 이어 받는다
parts.push(async () => {
  const b = await bench("dl"), w = work("dl"), f = video(w, ["a"]); b.A.dlFail = 1;
  const r1 = await b.run(V, [f]), s1 = r1.state("a"), r2 = await b.run(V, [f]), s2 = r2.state("a");
  ok(s1.state === "unknown" && /파일을 못 받/.test(s1.reason) && b.A.posts === 1 && s2.state === "done" && s2.files?.length === 1 && movs(w).length === 1, "영상 받기 실패: '완료'가 아니라 확인 못 함 · 다시 부르면 새로 안 만들고 받음", `보냄 ${b.A.posts}\n${tail(r1)}\n${tail(r2)}`);
  b.A.dlFail = 1; const g = video(w, ["b"]); await b.run(V, [g, ...again("b", "q1")]); const n = b.A.posts, r3 = await b.run(V, [g, ...again("b", "q2")]);
  ok(n === 2 && b.A.posts === 2 && r3.state("b").state === "done" && r3.state("b").files?.length === 1, "영상 받기 실패: 새 번호의 또 만들기도 앞 것을 먼저 받음(한 벌 더 안 나감)", `${n} → ${b.A.posts}\n${tail(r3)}`);
});
parts.push(async () => {
  const b = await bench("dl3"), w = work("dl3"), f = video(w, ["a"]); b.A.dlFail = 999; await b.run(V, [f]); await b.run(V, [f, ...again("a", "q1")]);
  const r1 = await b.run(V, [f, ...again("a", "q2")]), n = b.A.posts, s = r1.state("a"), yes = [f, ...again("a", "q2"), `--gone=${s.ask}`], r2 = await b.run(V, yes), n2 = b.A.posts; await b.run(V, yes);
  ok(n === 2 && s.state === "unknown" && /^[0-9a-f]{8}$/.test(s.ask || "") && n2 === 3 && b.A.posts === 3, "영상 받기 실패: 끝내 못 받아도 사용자가 확인하면(--gone) 한 벌만 더 나감(막다른 길 아님)", `${n} → ${n2} → ${b.A.posts} · ${JSON.stringify(s)}\n${tail(r2)}`);
});
// 3) 살아 있다는 표시 — 두 스크립트 모두 진행 파일의 시각을 새로 한다
parts.push(async () => {
  const b = await bench("beat"), w = work("beat"); b.A.hold = b.N.hold = true;
  const beats = await Promise.all([[V, video(w, ["a"])], [I, image(w, ["p"])]].map(async ([s, f]) => { const p = b.start(s, [f]); await until(() => p.lines().some((x) => x.state === "sent")); const t = new Date(Date.now() - 3600e3); fs.utimesSync(p.file, t, t); const on = await until(() => Date.now() - fs.statSync(p.file).mtimeMs < 60e3, 8000); await kill(p); return !!on; }));
  ok(beats.every(Boolean), "오래 지켜보기: 영상 · 이미지 보내기 모두 살아 있다는 표시를 새로 함", beats.join());
});
// 1-나) 모자란 결과 — 몇 개가 왜 모자란지
parts.push(async () => {
  const b = await bench("few"), w = work("few"), v = video(w, ["a"], PROMPT, { output_count: 2 }), i = jobsFile({ tab: "시험탭", billing: "시험팀 · 시험프로젝트", work: w, code: "FW", jobs: [{ name: "p", scene: "S010", cut: "C0020", model: GP, count: 4, prompt: "A quiet kitchen at dawn, soft window light from the left" }] });
  b.A.badLast = "내용 정책에 걸렸습니다"; b.N.few = 1; const [r1, r2] = await Promise.all([b.run(V, [v]), b.run(I, [i])]), a = r1.state("a"), p = r2.state("p");
  ok(a.state === "done" && a.short === 1 && /2개 중 1개/.test(a.reason) && /내용 정책/.test(a.reason) && p.state === "done" && p.short === 1 && /4장 중 3장/.test(p.reason) && /안전 필터/.test(p.reason), "일부만 됨: 진행 기록에 모자란 개수와 까닭", `${JSON.stringify(a)}\n${JSON.stringify(p)}`);
});
// 4) 본편을 다시 부름 — 앱 목록에 안 보여도 보낸 기록의 카드 번호로 찾는다
const ONE = { model: SD25, resolution: "480p", draft: true }, argOf = (o) => { const f = path.join(TMP, `rarg${nextSeq()}.json`); fs.writeFileSync(f, JSON.stringify(o)); return `@${f}`; };
const draftIn = (b, w, name = "FW_S010_C0010_V001_480.mov") => { const dir = path.join(w, "03_video_draft", "S010", "C0010"), f = path.join(dir, name); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, "초안"); return { f, c: b.mkCard({ status: "succeeded", settings: ONE }) }; };
const upThenKill = async (id) => { const b = await bench(id), w = work(id), d = draftIn(b, w), go = () => ["--final", d.f, argOf({ id: d.c.id, billing: CODE })]; b.A.hold = true; const p = b.start(V, go()); await until(() => p.lines().some((x) => x.state === "sent")); await kill(p); b.A.hold = false; return { b, w, go, F: [...b.A.cards.values()].find((x) => x.finalOf) }; };
for (const [k, flag] of [["이름이 같은 프로젝트가 둘", "clash"], ["본편이 최근 카드 100개 밖", "hideFinals"]]) parts.push(async () => {
  const { b, w, go } = await upThenKill(`fin${flag}`); b.A[flag] = true; const r = await b.run(V, go()), last = r.lines().filter((x) => x.t === "job").pop() || {};
  ok(b.A.finals === 1 && last.state === "done" && movs(path.join(w, "04_video_final")).length === 1, `본편 다시 부름(${k}): 새로 안 올리고 기록의 카드로 이어 받음`, `올림 ${b.A.finals}\n${tail(r)}`);
});
parts.push(async () => {
  const { b, go, F } = await upThenKill("finbad"); b.A.clash = true; Object.assign(F, { status: "failed", error: "내용 정책에 걸렸습니다" }); const r = await b.run(V, go());
  ok(b.A.finals === 2 && r.lines().filter((x) => x.t === "job").pop()?.state === "done", "본편 다시 부름: 기록의 카드가 확실히 실패였으면 다시 올림", `올림 ${b.A.finals}\n${tail(r)}`);
});
parts.push(async () => {
  const { b, go, F } = await upThenKill("fingone"); b.A.clash = true; b.A.cards.delete(F.id); const r = await b.run(V, go()), js = r.lines().filter((x) => x.t === "job");
  ok(b.A.finals === 1 && js.pop()?.state === "unknown" && !js.some((x) => x.state === "failed"), "본편 다시 부름: 기록의 카드도 안 보이면 실패가 아니라 확인 못 함 · 안 올림", `올림 ${b.A.finals}\n${tail(r)}`);
});
parts.push(async () => {
  const { b, w, go, F } = await upThenKill("finbusy"); b.A.clash = b.A.getFail = true; const r = await b.run(V, go()); const more = go(); more[2] = argOf({ id: F.finalOf && [...b.A.cards.values()].find((x) => x.taskId === F.finalOf).id, billing: CODE, again: F.id }); await b.run(V, more);   // 못 읽는 동안에는 '한 번 더'로도 안 올린다
  const n = b.A.finals, st = r.lines().filter((x) => x.t === "job").pop()?.state; b.A.getFail = false;
  for (const [id, x] of b.A.cards) if (!x.finalOf) b.A.cards.delete(id); const r2 = await b.run(V, go());   // 초안 카드를 지웠어도 본편은 이어 받는다
  ok(n === 1 && st === "unknown" && b.A.finals === 1 && movs(path.join(w, "04_video_final")).length === 1, "본편 다시 부름: 기록의 카드를 못 읽으면 안 올리고 확인 못 함 · 초안 카드를 지운 뒤에도 이어 받음", `${n} → ${b.A.finals} · ${st}\n${tail(r)}\n${tail(r2)}`);
});
// 5) 프롬프트 검사 — 멀쩡한 문장은 지나가고, 막아야 할 문장은 그 까닭으로 막힌다. 작업마다 까닭이 이름으로 나와 한 번에 돌린다
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAIAAAB7GkOtAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAABJRU5ErkJggg==", "base64");
const SAID = new Map(), put = (s, at) => { const p = PROMPT.replace(at, `${s} ${at}`); SAID.set(p, s); return p; }, she = (s) => put(s, "At the start she"), ref = (s) => put(s, "The core subject");
const TC = /타임코드가 \d+초까지 간다/, SHEET = /인물 시트 레퍼런스에 범위 문구가 없다/, OR = /틀 문구가 남았다/, KO = /본문이 한국어다/;
const PASS = [
  ...["The models wear 80s-90s fashion.", "80s-90s Hong Kong cinema look, grain and neon.", "An 80s to 90s arcade glows behind her.", "She wears a 20s-30s jazz club dress.", "Late 80s-90s streetwear hangs on the rack.", "Her coat recalls the 80s-90s, and neon spills in.", "80s-90s-inspired set design.", "The palette borrows from 70s-80s.", "Set in 80s-90s Seoul.",
    "The wall clock's hands sweep from 10:00 to 11:30.", "On the wall clock the time runs 9:15-9:45.", "Opening hours 10:00 to 18:00 are painted on the door, next to a clock.", "Shop hours, 9:00-21:00, hang by the door.", "The departures board flips from 10:05 to 10:20.", "The clock face turns from 6:00 to 7:30 PM.",
    'A 27" monitor shows "영업 준비 중" in white.', 'Two screens, a 27" and a 32", read "오늘의 꽃" and "영업중".', "The sign reads '영업중' in red paint.", "The baker's shop sign, '밤의 빵집', swings; it's old.", 'Beside a 5\'10" man, a sign says "문 닫음".', "Two signs — '열림' and '닫힘' — hang in the boys' room.", 'A "Route 66" plate and a "휴게소" board.'].map((s) => [she(s)]),
  ...["[Image 1] defines the bed sheet: use only the bed sheet pattern.", "[Image 1] is a sheet of paper; use only the sheet of paper and its fold.", "[Image 1] is sheet music: use only its ink and paper tone.", "[Image 1] defines the florist lying on a linen sheet: use only her face and hair.", "[Image 1] defines the coat: use only its cut and colour — ignore the hat or bag.", "[Image 1] defines the shop front: use only its wood grain, not the coat or the hat.", "[Image 1] defines the florist: use only her face and hair, without the scarf or gloves."].map((s) => [ref(s), 1])];
const STOP = [
  ...[["40s to 50s: she waits.", TC], ["In 20s-30s she waits.", TC], ["Then in 20-30s she waits.", TC], ["0s-5s she waits. 80s-90s: she leaves.", TC], ["At 20s-30s fashion models enter.", TC], ["20–30s fashion models enter.", TC], ["The 20s-30s segment shows the street.", TC], ["Cut at 60s-70s, she turns.", TC], ["From 60s-70s, she turns.", TC], ["10s-20s she waits. 20s-30s Hong Kong street.", TC], ["[80s-90s] she leaves.", TC], ["She waits, 20s-30s wide view.", TC], ["The 20s-30s tracking shot follows her.", TC], ["She waits by the door\n20s-30s Florist sets the sign.", TC], ["Then a 20s-30s slow aerial shot.", TC],
    ["0:00 to 0:45 she waits.", TC], ["[1:10 to 1:20] The clock ticks.", TC], ["From 0:20 to 1:10 the clock ticks.", TC], ["10:00 to 11:30: she waits.", TC], ["The clock ticks 0:00 to 0:40.", TC], ["Near the clock (2:00 to 2:10) she waits.", TC], ["Two hours later, 1:10-1:25 she returns.", TC], ["The schedule is tight, 1:10-1:25 people rush.", TC], ["The clock ticks and 1:10-1:25 the camera pans.", TC], ["From 2:00 to 2:10 she waits.", TC], ["The clock ticks. From 2:00 to 2:10 she waits.", TC],
    ["밤의 빵집에서 제빵사가 쟁반을 꺼낸다.", KO], ['"OPEN 24" 간판이 있는 골목에 "서울" 글자.', KO], ['A 27" 모니터가 켜진다.', KO], ["The baker's 빵집 is the florist's.", KO], ["It's '90s 골목, the boys' 간판 glows.", KO], ["'OPEN'이라고 적힌 간판.", KO], ["'OPEN' 간판이 켜진 골목, 'CLOSED' 간판.", KO], ["The boys' 간판이 있는 골목, the girls' room.", KO], ['A 27" monitor shows "영업중" 글자가 깜빡인다.', KO]].map(([s, why]) => [she(s), why]),
  ...[["[Image 1] is a character sheet: use only the face from the sheet.", SHEET], ["[Image 1] shows three views of her: use only her face.", SHEET], ["[Image 1] is a character sheet of a music teacher: use only her face and hair.", SHEET], ["[Image 1] is a character sheet of an ice skater: use only the coat.", SHEET], ["[Image 1] is a sheet of a glass blower: use only his apron.", SHEET], ["[Image 1] is a paper sheet with six poses of her: use only her face.", SHEET], ["[Image 1] is a turnaround on a cotton sheet: use only the outfit.", SHEET], ["[Image 1] is the model sheet: use only the hair from the sheet, not the coat.", SHEET], ["[Image 1] is the character sheet with a bed sheet behind: use only the face.", SHEET], ["[Image 1] defines her: use only the face or hair.", OR], ["[Image 1] defines her: use only the face or hair, not the coat.", OR], ["[Image 1] defines her: use only the no-logo jacket or coat.", OR]].map(([s, why]) => [ref(s), why, 1])];
parts.push(async () => {
  const b = await bench("words"), w = work("words"), img = path.join(TMP, "words.png"); fs.writeFileSync(img, PNG);
  const spec = (list, at) => { const f = video(w, ["x"]), j = JSON.parse(fs.readFileSync(f, "utf8")); j.jobs = list.map((x, i) => ({ name: `t${String(i).padStart(2, "0")}`, scene: "S010", cut: `C${String(i + 1).padStart(3, "0")}0`, prompt: `${x[0].replace("opening her shop", `opening shop ${i}`)}\nTake ${i}.`, ...(x[at] ? { mode: "multimodal_reference", refs: [{ path: img, why: "시험용" }] } : {}) })); fs.writeFileSync(f, JSON.stringify(j)); return f; };
  const [p, s] = await Promise.all([b.run(V, [spec(PASS, 1), "--dry-run"]), b.run(V, [spec(STOP, 2), "--dry-run"])]);
  const of = (r, i) => (r.text.split("확인할 것 (논리 점검")[0].match(new RegExp(`^\\s*- t${String(i).padStart(2, "0")}: .*$`, "gm")) || []).join("\n"), cut = (x) => SAID.get(x[0]);
  const bad = PASS.map((x, i) => [x, of(p, i)]).filter(([, t]) => t), leak = STOP.map((x, i) => [x, of(s, i)]).filter(([x, t]) => !x[1].test(t));
  ok(!bad.length && p.code === 0, "프롬프트 검사(영상): 시대 · 벽시계 · 침대 시트 · 빼라는 말 · 인치 · 작은따옴표 글자를 막지 않음", bad.map(([x, t]) => `${cut(x)}\n  ${t.slice(0, 160)}`).join("\n") || tail(p));
  ok(!leak.length && s.code !== 0, "프롬프트 검사(영상): 진짜 타임코드 · 인물 시트 · 틀 문구 · 한국어 본문은 그대로 막음", leak.map(([x, t]) => `안 막힘: ${cut(x)}  ${t.slice(0, 120)}`).join("\n"));
  const im = (list) => { const f = image(w, ["x"]), j = JSON.parse(fs.readFileSync(f, "utf8")); j.jobs = list.map((prompt, i) => ({ name: `t${i}`, scene: "S010", cut: `C0${i + 10}0`, model: GP, prompt })); fs.writeFileSync(f, JSON.stringify(j)); return f; };
  const good = ['A 27" monitor on a desk shows "영업 준비 중" in white', "A shop front whose sign reads '영업중' in red paint, the baker's bike outside"], wrong = ["비 오는 골목의 네온 간판", '"OPEN 24" 간판이 있는 골목에 "서울" 글자', "The baker's 빵집 is the florist's shop"];
  const [g, x] = await Promise.all([b.run(I, [im(good), "--dry-run"]), b.run(I, [im(wrong), "--dry-run"])]);
  ok(g.code === 0 && !KO.test(g.text), "프롬프트 검사(이미지): 인치 · 작은따옴표 안의 한글 글자를 막지 않음", tail(g));
  ok(x.code !== 0 && KO.test(x.text) && /t0, t1, t2/.test(x.text), "프롬프트 검사(이미지): 한국어 본문은 그대로 막음", tail(x));
});

// 도구 서버까지 — 기다리기 · 보내기의 답
if (!process.argv[2]) parts.push(async () => {
  const b = await bench("rboard"), { A, N, HOME, ENV } = b;
  Object.assign(process.env, ENV); process.env.FAKE_SPEED = "20"; delete process.env.FREEWILL_CATALOG_FILE; delete process.env.FREEWILL_FROM_BOARD;
  const lib = path.join(REPO, "board-app"); globalThis.__fwFile = (rel) => (rel.startsWith("scripts/") ? path.join(SCRIPTS, path.basename(rel)) : path.join(lib, rel));
  process.chdir(HOME); process.argv.push("--http-only"); const L = await import(pathToFileURL(path.join(lib, "board", "logic.mjs")).href);
  const T = (r) => r?.content?.[0]?.text || "", H = (r) => T(r).split("\n")[0], call = (n, a) => L.callTool(n, a), D = { output_format: "mov", model: SD25, mode: "text_to_video", ratio: "16:9", duration: 5, output_count: 1, generate_audio: true, draft: true };
  const sd = (w, names, x = {}) => ({ manual: VERSION, project: "시험", billing: CODE, work: w, code: "FW", defaults: D, jobs: names.map((name, i) => ({ name, scene: "S010", cut: `C0${i + 10}0`, prompt: `${PROMPT.replace("opening her shop", `opening shop ${name}`)}\nTake ${name}.`, ...x })) });
  const nb = (w, name, x = {}) => ({ tab: "시험탭", billing: "시험팀 · 시험프로젝트", work: w, code: "FW", jobs: [{ name, scene: "S010", cut: "C0100", model: GP, prompt: `A quiet kitchen at dawn, soft window light, take ${name}`, ...x }] });
  const est = async (app, o) => { const r = await call("freewill_estimate", { app, ...o }); return { r, q: r.structuredContent?.quote }; }, sendIt = async (app, o) => { const { q } = await est(app, o); return { q, r: await call("freewill_send", { app, quote: q }) }; };
  const wait = (w, r, s = 25) => call("freewill_wait", { work: w, ...(r ? { send: r.structuredContent?.send?.id || r } : {}), timeout_seconds: s });
  const dirOf = (w) => path.join(w, "05_prompts", "review", "보내기"), listOf = (w) => JSON.parse(fs.readFileSync(path.join(dirOf(w), "목록.json"), "utf8")), promptOf = (q) => JSON.parse(fs.readFileSync(path.join(HOME, ".freewill-studio", "board", "quotes.json"), "utf8"))[q]?.jobs?.jobs?.[0]?.prompt || "";
  const HOUR = 3600e3, age = (w, id, ms) => fs.writeFileSync(path.join(dirOf(w), "목록.json"), JSON.stringify(listOf(w).map((s) => (s.id === id ? { ...s, at: s.at - ms } : s))));
  // 보낸 목록을 지어 놓고 답만 본다 — sends: [{ id, app, ago(분), pid, jobs, final, lines }]
  const made = (w, sends, rows = []) => { fs.mkdirSync(dirOf(w), { recursive: true }); fs.writeFileSync(path.join(dirOf(w), "목록.json"), JSON.stringify(sends.map(({ lines, ago, stale, ...s }) => ({ pid: 0, file: "", at: Date.now() - ago * 60e3, ...s }))));
    for (const s of sends) { const f = path.join(dirOf(w), `${s.id}.jsonl`); fs.writeFileSync(f, (s.lines || []).map((l) => JSON.stringify(l)).join("\n") + "\n"); const t = new Date(Date.now() - (s.stale ?? s.ago) * 60e3 + 5000); fs.utimesSync(f, t, t); }
    if (rows.length) fs.writeFileSync(path.join(w, "05_prompts", "review", "목록.tsv"), `폴더\t파일\t작업\t씬\t컷\t카드\t받은 시각\n${rows.map((r) => r.join("\t")).join("\n")}\n`); };
  const J = (name, x = {}) => ({ name, scene: "S010", cut: "C0010", asset: "", count: 1, ...x }), job = (name, state, x = {}) => ({ t: "job", name, state, ...x }), END = { t: "end", ok: true }, FIN = { folder: "04_video_final/S010/C0010" };

  // 1-다) 이름이 같은 다른 작업이 끝나도 앞의 실패가 남는다
  { const w = work("same1"), bad = [job("a", "failed", { ids: ["c1"], reason: "내용 정책" }), END], good = (id) => [job("a", "done", { ids: [id] }), END], say = async (n, sends) => { const w = work(n); made(w, sends); return H(await wait(w, null, 0)); };
    const [two, res, mix, cut, redo, redoApp] = await Promise.all([
      say("same1", [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a", FIN)], final: "d1|1080p", lines: bad }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a", FIN)], final: "d2|1080p", lines: good("c2") }]),
      say("same2", [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a", FIN)], final: "d1|4k", lines: bad }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a", FIN)], final: "d1|1080p", lines: good("c2") }]),
      say("same3", [{ id: "s1", app: "nanobanana", ago: 9, jobs: [J("a")], lines: bad }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a")], lines: good("c2") }]),
      say("same4", [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a")], lines: bad }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a", { cut: "C0020" })], lines: good("c2") }]),
      say("same5", [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a")], lines: bad }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a")], lines: good("c2") }]),
      say("same6", [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a", FIN)], final: "d1|1080p", lines: bad }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a", FIN)], final: "d1|1080p", lines: good("c2") }])]);
    ok([two, res, mix, cut].every((t) => /완료 1 · 실패 1/.test(t)), "기다리기: 이름이 같은 본편 둘 · 이미지와 영상 · 다른 컷은 따로 세어 앞의 실패가 안 사라짐", [two, res, mix, cut].join("\n"));
    ok([redo, redoApp].every((t) => /완료 1 · 실패 0/.test(t)), "기다리기: 같은 작업을 다시 보내 끝났으면 앞의 실패는 뺌(그대로)", [redo, redoApp].join("\n")); }
  // 만드는 중인 초안을, 그사이 받은 같은 이름 본편으로 '완료'라고 하지 않는다
  { const w = work("mixfin"); made(w, [{ id: "s1", app: "seedance", ago: 9, pid: process.pid, stale: 0, jobs: [J("a")], lines: [job("a", "sent", { ids: ["job-9", "card-9"] })] }], [["04_video_final/S010/C0010", "FW_S010_C0010_V001_1080.mov", "a", "S010", "C0010", "card-3", new Date(Date.now() - 60e3).toISOString()]]);
    const r = await wait(w, "s1", 0); ok(/아직 도는 중 — 완료 0/.test(H(r)), "기다리기: 만드는 중인 초안을 같은 이름 본편 파일로 '완료'라고 하지 않음", T(r).slice(0, 400)); }
  // 이름이 같은 에셋과 컷 — 컷의 그림을 에셋의 '완료'로 잇지 않는다
  { const AS = { scene: "", cut: "", asset: "character" }, now = (m) => new Date(Date.now() - m * 60e3).toISOString(), img = (scene, cut, id) => [scene ? `02_images/${scene}/${cut}` : "01_assets/character", `FW_${id}.png`, "a", scene, cut, id, now(3)];
    const say = async (n, sends, rows, id) => { const w = work(n); made(w, sends, rows); return H(await wait(w, id, 0)); }, s = (id, ago, x, lines, y = {}) => ({ id, app: "nanobanana", ago, jobs: [J("a", x)], lines, ...y }), done = (id) => [job("a", "done", { ids: [id] }), END], bad = [job("a", "failed", { reason: "내용 정책" }), END];
    const [one, run2, both, draft] = await Promise.all([say("as1", [s("s1", 9, AS, bad), s("s2", 5, {}, done("b2"))], [img("S010", "C0010", "b2")], "s1"), say("as2", [s("s1", 9, AS, [job("a", "sent", { ids: ["b1"] })], { pid: process.pid, stale: 0 }), s("s2", 5, {}, done("b2"))], [img("S010", "C0010", "b2")], "s1"),
      say("as3", [s("s1", 9, {}, bad), s("s2", 5, AS, done("b2"))], [img("", "", "b2")]), say("as4", [s("s1", 9, AS, bad), s("s2", 5, { ...AS, asset: "prop" }, done("b2"))], [img("", "", "b2")])]);
    ok(/완료 0 · 실패 1/.test(one) && /아직 도는 중 — 완료 0/.test(run2) && [both, draft].every((t) => /완료 1 · 실패 1/.test(t)), "기다리기: 이름이 같은 에셋과 컷 · 종류가 다른 에셋을 섞지 않음", [one, run2, both, draft].join("\n"));
    // 초안이 아닌 영상도 04_video_final 에 놓인다 — 받은 뒤 보내기가 꺼졌으면 카드 번호로 '완료'
    const v = (id) => ["04_video_final/S010/C0010", "FW_S010_C0010_V001_1080.mov", "a", "S010", "C0010", id, now(3)], vs = (ids) => [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a")], lines: [job("a", "sent", { ids })] }];
    const [byCard, byName, other] = await Promise.all([say("nd1", vs(["j1", "c1"]), [v("c1")], "s1"), say("nd2", vs(["j1"]), [v("c1")], "s1"), say("nd3", [...vs(["j1"]), { id: "s2", app: "seedance", ago: 5, jobs: [J("a", FIN)], final: "d1|1080p", lines: done("c9") }], [v("c9")], "s1")]);
    // 번호를 하나도 모르는 채 꺼진 것 — 이름만 같은 컷 그림 · 이미지 파일을 잇지 않는다
    const cold = (app, x) => [{ id: "s1", app, ago: 9, jobs: [J("a", x)], lines: [job("a", "sending")] }], [c1, c2, c3] = await Promise.all([say("co1", cold("nanobanana", AS), [img("S010", "C0010", "b2")], "s1"), say("co2", cold("seedance", {}), [img("S010", "C0010", "b2")], "s1"), say("co3", cold("nanobanana", {}), [img("S010", "C0010", "b2")], "s1")]);
    ok([c1, c2].every((t) => /완료 0/.test(t)) && /완료 1/.test(c3), "기다리기: 번호를 모르면 앱 · 씬 · 컷까지 같은 파일만 이름으로 이음", [c1, c2, c3].join("\n"));
    ok([byCard, byName].every((t) => /완료 1/.test(t)) && /완료 0/.test(other) && /확인 못 함 1/.test(other), "기다리기: 초안이 아닌 영상도 받아 뒀으면 완료 · 다른 보내기의 본편은 아님", [byCard, byName, other].join("\n"));
    const gone = [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a", FIN)], final: "d1|1080p", lines: [job("a", "unknown", { ids: ["c1"] }), END] }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a", FIN)], final: "d1|1080p", lines: done("c2") }], moved = [{ id: "s1", app: "seedance", ago: 9, jobs: [J("a")], lines: [job("a", "unknown", { ids: ["j1", "c1"] }), END] }, { id: "s2", app: "seedance", ago: 5, jobs: [J("a", { cut: "C0020" })], lines: done("c1") }];
    const [g, m, img2] = await Promise.all([say("gone1", gone), say("gone2", moved), say("gone3", [{ ...moved[0], lines: [job("a", "unknown", { ids: [] }), END] }, { id: "s2", app: "nanobanana", ago: 5, gone: ["abcd1234"], jobs: [J("a")], lines: done("b1") }])]);
    ok([g, m].every((t) => /완료 1 /.test(t) && !/확인 못 함/.test(t)) && /확인 못 함 1/.test(img2), "기다리기: 지운 본편을 다시 만들었거나 같은 카드를 이어 받았으면 옛 '확인 못 함'이 안 남고, 다른 앱의 것은 남음", [g, m, img2].join("\n")); }
  // 3) 오래 기다리는 작업 — 프로그램이 살아 있으면 기다리는 중, 살았는지 모르면 확인 못 함, 정말 꺼졌으면 안 들어감
  { const lines = [job("a", "sent", { ids: ["j1"] }), job("b", "waiting", { reason: "차례" })], jobs = ["a", "b", "c"].map((n, i) => J(n, { cut: `C00${i + 1}0` })), st = async (n, app, x) => { const w = work(n); made(w, [{ id: "s1", app, jobs, lines, ...x }]); const r = await wait(w, "s1", 0); return { end: r.structuredContent.all_terminal, s: r.structuredContent.sends[0].jobs.map((j) => j.state).join(), t: T(r).slice(0, 500) }; };
    const [sdLive, nbLive, stale, dead] = await Promise.all([st("old1", "seedance", { ago: 420, pid: process.pid, stale: 0 }), st("old2", "nanobanana", { ago: 90, pid: process.pid, stale: 0 }), st("old3", "seedance", { ago: 420, pid: process.pid }), st("old4", "seedance", { ago: 420, pid: 0 })]);
    ok([sdLive, nbLive].every((x) => !x.end && x.s === "sent,waiting,sending"), "기다리기: 이미지 75분 · 영상 6시간이 지나도 보내기가 살아 있으면 '실패'가 아니라 기다리는 중", `${sdLive.s} · ${nbLive.s}\n${sdLive.t}`);
    ok(stale.end && stale.s === "unknown,unknown,unknown", "기다리기: 오래됐고 살아 있는지 모르면 '과금 없음'이 아니라 확인 못 함", `${stale.s}\n${stale.t}`);
    ok(dead.end && dead.s === "unknown,failed,failed", "기다리기: 보내기가 정말 꺼졌으면 차례를 기다리던 것은 안 들어감(그대로)", `${dead.s}\n${dead.t}`); }
  // 진짜로 자리가 찰 때까지 — 6시간 뒤에도 기다리는 중이고, 자리가 나면 나간다
  { const w = work("queue"); A.hold = true; for (let i = 0; i < 6; i++) b.mkCard({}); const n = A.posts, { r } = await sendIt("seedance", { jobs: sd(w, ["q"]) }), id = r.structuredContent?.send?.id, f = path.join(dirOf(w), `${id}.jsonl`);
    age(w, id, 7 * HOUR); const t = new Date(Date.now() - HOUR); fs.utimesSync(f, t, t); const beat = await until(() => Date.now() - fs.statSync(f).mtimeMs < 60e3, 8000), w1 = await wait(w, id, 0); A.hold = false; const w2 = await wait(w, id, 25);
    ok(beat && /남음 1/.test(H(w1)) && /실패 0/.test(H(w1)) && /완료 1/.test(H(w2)) && A.posts === n + 1, "기다리기: 자리를 기다리는 보내기가 살아 있다고 알리고, 자리가 나면 나가 끝남", `${beat}\n${H(w1)}\n${H(w2)}`); }
  // 1-가 · 나) 도구 답 — 못 받은 것은 확인 못 함, 모자란 것은 완료 옆에
  { const w = work("dl2"); A.dlFail = 1; const { q, r } = await sendIt("seedance", { jobs: sd(w, ["a"]) }), n = A.posts, w1 = await wait(w, r), r2 = await call("freewill_send", { app: "seedance", quote: q }), w2 = await wait(w, r2), all = await wait(w, null, 0);
    ok(/완료 0/.test(H(w1)) && /확인 못 함 1/.test(H(w1)) && /이어 받는다/.test(T(w1)) && A.posts === n && /완료 1/.test(H(w2)) && /완료 1 · 실패 0 · 건너뜀 0/.test(H(all)), "도구 서버: 파일을 못 받았으면 '완료'라고 하지 않고, 같은 도구를 다시 부르면 이어 받음", `${H(w1)}\n${H(w2)}\n${H(all)}`);
    A.dlFail = 999; const { q: q2 } = await est("seedance", { jobs: sd(w, ["z"]) }), go = async (x = {}) => wait(w, await call("freewill_send", { app: "seedance", quote: q2, ...x })), n0 = A.posts; await go(); await go({ again: "z" }); const t = T(await go({ again: "z" })), tag = t.match(/set\.gone=\\?"([0-9a-f]{8})/)?.[1], n1 = A.posts; await go({ again: "z", set: { gone: tag } }); A.dlFail = 0;
    ok(n1 === n0 + 2 && !!tag && A.posts === n0 + 3, "도구 서버: 끝내 못 받으면 한 벌 더 만드는 길(set.gone)을 기다리기 답에서 알려 줌", `${n0} → ${n1} → ${A.posts} · ${tag}\n${t.slice(0, 900)}`); }
  { const w = work("few2"); A.badLast = "내용 정책에 걸렸습니다"; N.few = 1; const { r } = await sendIt("seedance", { jobs: sd(w, ["a"], { output_count: 2 }) }), w1 = await wait(w, r); A.badLast = "";
    const { r: r2 } = await sendIt("nanobanana", { jobs: nb(w, "p", { count: 4 }) }), w2 = await wait(w, r2), all = await wait(w, null, 0); N.few = 0;
    const say = (t) => /완료 1/.test(t) && /모자람 1/.test(t);
    ok(say(H(w1)) && /2개 중 1개/.test(H(w1)) && /내용 정책/.test(H(w1)) && say(H(w2)) && /4장 중 3장/.test(H(w2)) && /안전 필터/.test(H(w2)), "기다리기: 일부만 됐으면 '완료' 옆에 모자란 개수와 까닭", `${H(w1)}\n${H(w2)}`);
    ok(/모자람 2/.test(H(all)) && /내용 정책/.test(T(all)) && /안전 필터/.test(T(all)), "기다리기: send 없이 불러도 모자란 것은 이름 · 까닭까지", T(all).slice(0, 700));
    ok(/다 됨/.test(T(r2)) && /모자람 1/.test(T(r2)) && /4장 중 3장/.test(T(r2)), "보내기: 바로 다 된 이미지도 모자란 개수와 까닭", T(r2).slice(0, 400)); }
  // 2) 도구가 넣은 문장을 user_format 으로 빼면 정말 빠진다
  { const w = work("line"), LINE = "No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.", bare = `${PROMPT.replace(` ${LINE}`, "").replaceAll("sign", "crate")}\nQuiet take.`, J1 = sd(w, ["l"], { prompt: bare, no_dialogue: true, no_music: true });
    const e1 = await est("seedance", { jobs: J1 }), put = promptOf(e1.q), e2 = await est("seedance", { base: e1.q, jobs: { jobs: [{ name: "l", user_format: true }] } }), e3 = await est("seedance", { base: e1.q, jobs: { defaults: { user_format: true } } }), e4 = await est("seedance", { base: e2.q, edits: [{ find: "Quiet take.", replace: "Slow take." }] });
    const e5 = await est("seedance", { base: e1.q, jobs: { jobs: [{ name: "l", user_format: true, prompt: `${bare}\nMine.\n${LINE}` }] } });
    ok(put !== bare && promptOf(e2.q) === bare && promptOf(e3.q) === bare && promptOf(e4.q) === bare.replace("Quiet", "Slow") && /바뀐 곳|고친 곳/.test(T(e2.r)), "정해진 문장: user_format: true 로 다시 견적하면 도구가 넣은 문장이 빠지고 바뀐 곳에 보임", `넣음 ${put.slice(-120)}\n${promptOf(e2.q).slice(-160)}\n${promptOf(e3.q).slice(-160)}\n${T(e2.r).slice(0, 500)}`);
    ok(promptOf(e5.q).endsWith(`Mine.\n${LINE}`), "정해진 문장: user_format 이어도 쓴 쪽이 직접 적은 문장은 안 지움", promptOf(e5.q).slice(-200));
    const r = await call("freewill_send", { app: "seedance", quote: e2.q }); await wait(w, r); ok(A.last?.prompt === bare, "정해진 문장: 뺀 뒤 보내면 앱에도 그 문장이 안 감", String(A.last?.prompt).slice(-200)); }
  // 4) 본편을 다시 부르면 — 도구 답도 '본편 못 올림'이 아니라 이어 받기
  { const w = work("fin2"), d = draftIn(b, w), go = () => call("freewill_final", { draft: d.f, card: d.c.id, billing: CODE }), n = A.finals; A.hold = true; const f1 = await go(), s = listOf(w).at(-1); try { process.kill(s.pid, "SIGKILL"); } catch {} await sleep(300); A.hold = false; A.clash = true; const f2 = await go(), w2 = await wait(w, f2.structuredContent?.final?.send); A.clash = false;
    ok(A.finals === n + 1 && !f2.isError && !/못 올림/.test(T(f2)) && /완료 1/.test(H(w2)), "도구 서버: 끊긴 본편을 다시 부르면 '못 올림'이 아니라 이어 받음(이름이 같은 프로젝트가 둘이어도)", `${T(f1).slice(0, 200)}\n${T(f2).slice(0, 400)}\n${H(w2)}`); }
});
await finish(parts);
