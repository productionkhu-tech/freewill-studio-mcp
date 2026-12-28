import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL } from "node:url";
// 단계 도구 시험(12/3 · 12/8 보드를 빼며 고침) — 가짜 홈(사용자 폴더 · 문서 · 임시 폴더) · 가짜 보내기 스크립트로 logic.mjs 의 freewill_estimate · freewill_send ·
// freewill_wait · freewill_review · freewill_choose 를 직접 부른다. 진짜 앱 · 진짜 사용자 폴더 · 커넥터를 건드리지 않는다.   node tools/send-board-test.mjs
import { fileURLToPath } from "node:url";
const REPO_ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP_ = fs.mkdtempSync(path.join(os.tmpdir(), "fw-send-fx-"));
const FAKE_ = path.join(TMP_, "fake-send.mjs"); fs.writeFileSync(FAKE_, "// 가짜 보내기 스크립트 — 보드 freewill_send 시험용(앱 없이). 진행 기록(FREEWILL_STATUS_FILE)은 진짜 스크립트와 같은 약속.\n//   jobs.billing 이 \"STOP\" 이면 표 승인 필요로 멈춤 · 작업 이름에 \"fail\" 이 있으면 그 작업만 실패 · 나머지는 1.5초 뒤 그림을 작업 폴더에 놓음\nimport fs from \"node:fs\"; import path from \"node:path\";\nconst [file, ...rest] = process.argv.slice(2); const dry = rest.includes(\"--dry-run\");\nconst S = process.env.FREEWILL_STATUS_FILE || \"\";\nconst st = (o) => { if (S) fs.appendFileSync(S, JSON.stringify({ ...o, at: new Date().toISOString() }) + \"\\n\"); };\nconst j = JSON.parse(fs.readFileSync(file, \"utf8\"));\nif (process.env.FREEWILL_FROM_BOARD !== \"1\") { console.log(\"가드: 보드 밖에서 부름\"); process.exit(2); }\nst({ t: \"start\", app: \"nanobanana\", dry, work: j.work, jobs: j.jobs.map((x) => ({ name: x.name, scene: x.scene, cut: x.cut, asset: x.asset || \"\" })) });\nif (dry && j.billing === \"NOTICKET\") console.log(\"  표 승인 필요 — freewill_ticket 도구를 request \\\"ab12-cd34-ef56-7890\\\" 로 부른 뒤 같은 명령을 다시 실행할 것.\");\nif (dry && j.billing === \"DRYSTOP\") { console.log(\"멈춤: 고칠 것\"); process.exit(1); }\nif (dry) { console.log(`확인 카드 — 과금 A팀 · 테스트 · 모델 ${j.defaults?.model} · ${j.jobs.length}장 · 약 ${(0.018 * j.jobs.length).toFixed(3)} · 카탈로그 ${process.env.FREEWILL_CATALOG_FILE ? \"있음\" : \"없음\"}`); console.log(`탭 \"시험탭\" · 과금 A팀 · 테스트 로 ${j.jobs.length}건 보낼 예정 (dry-run — 아무것도 안 보냄)`); st({ t: \"end\", ok: true }); process.exit(0); }\nif (j.billing === \"STOP\") { const m = \"표 승인 필요 — freewill_ticket 도구를 request \\\"ab12-cd34-ef56-7890\\\" 로 부른 뒤 같은 명령을 다시 실행할 것.\"; console.log(m); st({ t: \"stop\", reason: m }); process.exit(1); }\nfor (const x of j.jobs) st({ t: \"job\", name: x.name, state: \"sent\" });\nconsole.log(\"앱에 넣음\", j.jobs.length);\nawait new Promise((r) => setTimeout(r, j.jobs.some((x) => /slow/.test(x.name)) ? 55000 : 1500));\nconst tsv = path.join(j.work, \"05_prompts\", \"review\", \"목록.tsv\");\nconst H = \"폴더\\t파일\\t작업\\t테이크\\t모델\\t원본\\t카드\\ttask\\t씬\\t컷\\t범위\\t안\\t해상도\\t받은 시각\\t받기\\t프롬프트\";\nif (!fs.existsSync(tsv)) fs.writeFileSync(tsv, H + \"\\n\");\nlet ok = true;\nfor (const x of j.jobs) {\n  if (/fail/.test(x.name)) { ok = false; st({ t: \"job\", name: x.name, state: \"failed\", reason: \"앱: 안전 필터에 걸림\" }); continue; }\n  const dir = path.join(j.work, \"02_images\", x.scene, x.cut); fs.mkdirSync(dir, { recursive: true });\n  const fname = `${j.code}_${x.scene}_${x.cut}_I001.png`; fs.copyFileSync(process.env.FAKE_IMG, path.join(dir, fname));\n  fs.appendFileSync(tsv, [`02_images/${x.scene}/${x.cut}`, fname, x.name, \"A\", j.defaults?.model || \"m\", \"\", \"\", \"\", x.scene, x.cut, \"\", \"\", \"2K\", new Date().toISOString(), \"\", \"\"].join(\"\\t\") + \"\\n\");\n  st({ t: \"job\", name: x.name, state: \"done\", files: [path.join(dir, fname)] });\n}\nst({ t: \"end\", ok }); console.log(\"끝\");\n");
const IMG_ = path.join(TMP_, "fake.png"); fs.writeFileSync(IMG_, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
const LOGIC = path.join(REPO_, "board-app", "board", "logic.mjs"), FAKE = FAKE_, IMG = IMG_;
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "fw-send-home-")); fs.mkdirSync(path.join(HOME, "Documents"));
// 이 PC 의 스크립트가 낸 표 요청 번호(가짜) — 보드는 이 번호일 때만 freewill_ticket 을 바로 부르라고 한다
fs.mkdirSync(path.join(HOME, ".freewill-studio"), { recursive: true }); fs.writeFileSync(path.join(HOME, ".freewill-studio", "ticket-ask.json"), JSON.stringify({ v: "x", code: "ab12cd34ef567890", at: Date.now() }));
process.env.USERPROFILE = HOME; process.env.HOME = HOME; process.env.FAKE_IMG = IMG;
// 임시 폴더도 가짜로(서버의 캐시 정리 · 인자 파일이 이 PC 의 진짜 임시 폴더를 건드리지 않게)
const TEMP_ = path.join(TMP_, "tmp"); fs.mkdirSync(TEMP_, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = TEMP_;
const ROOT = path.resolve(path.dirname(LOGIC), "..");
globalThis.__fwFile = (rel) => (rel.startsWith("scripts/send-to-") ? FAKE : path.join(ROOT, rel));
process.chdir(HOME);
const L = await import(pathToFileURL(LOGIC).href);
let failed = 0;   // 12/25 — 전에는 ✗ 가 나와도 끝 코드가 0 이라 통과로 보였다
const ok = (name, c, note = "") => { if (!c) failed++; console.log(`${c ? "✓" : "✗"} ${name}${note ? " — " + note : ""}`); };
const jobs = { defaults: { model: "seedream-5-0-flash", resolution: "2K", aspect: "1:1" }, jobs: [{ name: "shiba", prompt: "a shiba" }, { name: "corgi", prompt: "a corgi" }] };

// 1) 확인 — 작업 폴더 · 코드 · 씬/컷 자동
const e = await L.callTool("freewill_estimate", { app: "nanobanana", jobs, title: "강아지 시안" });
const sc = e.structuredContent || {};
ok("확인: 기본 작업 폴더를 문서\\프리윌 작업 아래에 만듦", sc.work && sc.work.includes(path.join(HOME, "Documents", "프리윌 작업")) && /강아지 시안/.test(sc.work), sc.work);
ok("확인: 코드 FW · 씬/컷 채움 · 출력 그대로", sc.code === "FW" && /S010 C0010/.test(e.content[0].text) && /확인 카드/.test(e.content[0].text) && /카탈로그/.test(e.content[0].text), e.content[0].text.split("\n").slice(0, 4).join(" | "));
// 2) 보내기 — 화면 없이 보내고, 이미지는 결과까지 기다렸다 상태를 돌려준다
// 12/6 — 견적 번호로 보낸다(힉스필드 quote_ref): jobs 를 다시 적지 않는다
ok("확인: 견적 번호 · 다음은 freewill_send(app, quote)", /^q[0-9a-z]+$/.test(sc.quote || "") && sc.next?.args?.quote === sc.quote && sc.next?.tool === "freewill_send", `${sc.quote} · next ${JSON.stringify(sc.next?.args || {})}`);
// 12/25 LLM 시험 — '견적 번호만'이라 적고 첫 보내기를 billing 없음으로 막았다. 확인에 찍힌 과금 이름을 set 으로 채워 준다
ok("확인: jobs 에 과금이 없으면 보낼 때 넣을 set 을 채워 줌", (() => { const m = /과금 (.+?) 로 \d+건 보낼 예정/.exec(e.content[0].text); return !!m && sc.next?.args?.set?.billing === m[1] && e.content[0].text.includes(`set={"billing":${JSON.stringify(m[1])}`); })(), JSON.stringify(sc.next?.args));
const s = await L.callTool("freewill_send", { app: "nanobanana", quote: sc.quote });
const sc0 = s.structuredContent || {};
ok("보내기 응답 가볍게: 안내문 · 주소(열쇠) · 요약 · 그림 없음", !("ifNoBoard" in sc0) && !("server" in sc0) && !("page" in sc0) && !("summary" in sc0) && !s._meta,
  `모델 칸 ${JSON.stringify(sc0).length}자 · 칸 ${Object.keys(sc0).join(",")}`);
const destr = L.TOOLS.filter((t) => !t.annotations?.readOnlyHint && t.annotations?.destructiveHint !== false).map((t) => t.name);
ok("주석: 모든 도구에 주석 · '지우는 도구' 없음(보드 반영을 뺌) — 없으면 GPT 가 부를 때마다 승인을 물음", L.TOOLS.every((t) => t.annotations) && destr.length === 0,
  `주석 없음 ${L.TOOLS.filter((t) => !t.annotations).map((t) => t.name).join(",") || "0"} · 지우는 표시 ${destr.join(",") || "0"}`);
ok("보내기: 같은 대화는 같은 작업 폴더", s.structuredContent?.work && path.resolve(s.structuredContent.work) === path.resolve(sc.work), s.structuredContent?.work);
// 12/3: 이미지는 결과까지 기다렸다 돌아온다('만드는 중' 없이) — 사용자 "만드는 중은 없어도 돼"
const card = s.structuredContent?.sendCard, uiOf = (n) => !!L.TOOLS.find((t) => t.name === n)?._meta?.ui?.resourceUri;
const placed = (w) => fs.readFileSync(path.join(w, "05_prompts", "review", "목록.tsv"), "utf8").trim().split("\n").length - 1;
ok("보내기: 이미지는 결과까지 기다렸다 돌아옴(다 됨 2 · 파일 2개 놓임)", card?.finished && card.done === 2 && card.total === 2 && placed(sc.work) === 2, `${JSON.stringify(card || {}).slice(0, 100)} · 목록 ${placed(sc.work)}줄`);
ok("보내기: 다 되면 열어 볼 파일의 자리까지 한 번에(기다리기를 한 번 더 안 부름)", (() => { const m = s.content[0].text.match(/열어 볼 파일\([^\n]*?\): ([^\n]+)/); return !!m && m[1].split(" · ").length === 2 && m[1].split(" · ").every((f) => fs.existsSync(f)); })(), s.content[0].text.split("\n").slice(-1)[0].slice(0, 160));
// 12/8 사용자 "보드 보여 주는 건 빼자 — 나노바나나 앱에서 즐겨찾기로 · 원래 검수 보드(로컬 서버) 있었으니까"
const noBoard = (r) => !JSON.stringify(r).includes("freewill_board");
ok("보내기: 결과 글 '다 됨' · 다음은 알리기(앱 화면 · 즐겨찾기 · ★) · 고르기는 원할 때 검수 페이지 — 결과 보드 없음", /다 됨 — 2개 작업 · 완료 2/.test(s.content[0].text) && /앱 화면/.test(s.structuredContent?.next?.say || "") && /즐겨찾기/.test(s.structuredContent?.next?.say || "") &&
  s.structuredContent?.next?.review?.tool === "freewill_review" && noBoard(s), `${s.content[0].text.split("\n")[0].slice(0, 60)} · next ${JSON.stringify(s.structuredContent?.next || {}).slice(0, 80)}`);
ok("화면 있는 도구는 선택 카드 하나뿐(보내기 · 본편 · 기다리기 · 검수 페이지 모두 화면 없음)", L.TOOLS.filter((t) => uiOf(t.name)).map((t) => t.name).join(",") === "freewill_choose",
  `화면 있는 도구: ${L.TOOLS.filter((t) => uiOf(t.name)).map((t) => t.name).join(",")}`);
// 3) 기다리기 — 다 끝났으면 알리기만
const wt = await L.callTool("freewill_wait", { work: sc.work, send: s.structuredContent?.send?.id, timeout_seconds: 20 });
ok("기다리기: 다 끝남 · 완료 2 · 다음은 알리기(결과 보드 없음 · 검수 페이지는 원할 때)", wt.structuredContent?.all_terminal && /완료 2/.test(wt.content[0].text) && /앱 화면/.test(wt.structuredContent?.next?.say || "") && wt.structuredContent?.next?.review?.tool === "freewill_review" && noBoard(wt),
  wt.content[0].text.split(String.fromCharCode(10))[0]);
const wfiles = (wt.structuredContent?.sends || []).flatMap((x) => x.jobs).flatMap((j) => j.files || []);
ok("결과 뒤: 그림 2장이 작업 폴더에(기다리기 결과의 files)", wfiles.length === 2 && wfiles.every((f) => fs.existsSync(f) && f.startsWith(sc.work)), wfiles.map((f) => path.basename(f)).join(","));
// 12/25 LLM 시험 — 다른 일을 시켰는데 말없이 앞 작업 폴더에 섞였다(세 대화가 다 걸림). 폴더는 그대로 이어 쓰고(R14) 알리면서 새 폴더 길을 준다
const oth = await L.callTool("freewill_estimate", { app: "nanobanana", jobs, title: "겨울 포스터" }), othT = oth.content?.[0]?.text || "";
ok("확인: 다른 일인데 앞 작업 폴더를 이어 쓰면 알리고 새 폴더 길을 줌", path.resolve(oth.structuredContent?.work || "") === path.resolve(sc.work) && /이 대화의 앞 작업 폴더를 이어 쓴다/.test(othT) && /겨울 포스터/.test(othT) && !/앞 작업 폴더를 이어 쓴다/.test(e.content[0].text), othT.split("\n").slice(0, 4).join(" | "));
// 12/26 실사용 검수 — 확인은 됐는데 표가 없을 때 그 말이 글에만 있고 칸이 없어, 다음 도구가 곧바로 보내기로 보였다. 표가 있으면 칸도 없다
const nt = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, billing: "NOTICKET" } }), ntS = nt.structuredContent || {};
ok("확인 끝 + 표 없음: 카드 전에 부를 도구(freewill_ticket)를 칸으로 주고 다시 견적시키지 않음", ntS.ok === true && ntS.recovery?.tool === "freewill_ticket" && ntS.recovery.args.request === "ab12-cd34-ef56-7890" && /다시 견적하지 않고/.test(ntS.recovery.then) &&
  ntS.next?.tool === "freewill_send" && /freewill_ticket/.test(ntS.next.first || "") && /카드 전에 freewill_ticket/.test(ntS.message || "") && !e.structuredContent?.recovery && !e.structuredContent?.next?.first, JSON.stringify({ r: ntS.recovery, n: ntS.next?.first }).slice(0, 200));
// 4) 멈춤(표 승인) — 까닭 + 바로 부를 도구
const s2 = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...jobs, billing: "STOP", jobs: [{ name: "husky", prompt: "a husky" }] }, title: "강아지 시안" });
ok("멈춤: 표 승인 → 바로 부를 도구(freewill_ticket · 요청 번호)", s2.structuredContent?.recovery?.tool === "freewill_ticket" && s2.structuredContent.recovery.args.request === "ab12-cd34-ef56-7890", JSON.stringify(s2.structuredContent?.recovery || {}).slice(0, 120));
ok("멈춤: 결과 글에 까닭 · send.failed", s2.structuredContent?.send?.failed && /표 승인 필요/.test(s2.content[0].text), s2.content[0].text.split("\n").slice(0, 2).join(" | "));
// 4b) 표 승인 뒤 다시 보냄 — 같은 컷(C0030) 그대로, 기다리기엔 옛 '실패'가 빠지고 새로 보낸 것만
const s2b = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "husky", prompt: "a husky" }] } });
// 12/27 — send 없이 부르면 끝난 것은 개수만 온다(많게는 3만 6천 자가 왔다). 옛 실패는 거기에도 안 남고, 다시 보낸 것은 그 번호로 본다
const hkOld = ((await L.callTool("freewill_wait", { work: sc.work, timeout_seconds: 0 })).structuredContent?.sends || []).flatMap((x) => x.jobs || []).filter((j) => j.name === "husky" && j.state === "failed");
const hk = ((await L.callTool("freewill_wait", { work: sc.work, send: s2b.structuredContent?.send?.id, timeout_seconds: 0 })).structuredContent?.sends || []).flatMap((x) => x.jobs).filter((j) => j.name === "husky");
ok("다시 보냄: 같은 컷(C0030) · 옛 실패는 기다리기에 안 남음", !s2b.isError && !hkOld.length && hk.length === 1 && hk[0].cut === "C0030" && hk[0].state !== "failed", hk.map((j) => `${j.cut}:${j.state}`).join(","));
await new Promise((r) => setTimeout(r, 3000));
// 5) 앱이 한 작업만 실패
const s3 = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "pug", prompt: "p" }, { name: "fail_cat", prompt: "c" }] } });
const j3 = ((await L.callTool("freewill_wait", { work: sc.work, send: s3.structuredContent?.send?.id, timeout_seconds: 20 })).structuredContent?.sends || []).flatMap((x) => x.jobs);
ok("한 작업 실패: 그 작업만 실패(까닭), 나머지는 됨", j3.length === 2 && j3.some((j) => j.name === "fail_cat" && j.state === "failed" && /안전 필터/.test(j.reason || "")) && j3.some((j) => j.name === "pug" && j.state === "done"), j3.map((j) => `${j.name}:${j.state}`).join(","));
// 5a) 견적 번호: 모르는 번호는 거절 · set(카드 값)은 견적 jobs 에 덧붙는다(STOP 과금 → 표 승인 멈춤이 나와야)
const sq = await L.callTool("freewill_send", { app: "nanobanana", quote: "qnope123" });
ok("견적 번호: 모르는 번호는 거절(돈 안 나감) · 견적 다시 하라고", sq.isError && /견적 번호를 모름/.test(sq.content[0].text), sq.content[0].text.slice(0, 70));
const eq = (await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "corgi", prompt: "a corgi" }] } })).structuredContent || {};
const sx = await L.callTool("freewill_send", { app: "nanobanana", quote: eq.quote, set: { billing: "STOP" } });
ok("견적 번호 + set: 카드 값(과금)이 실제로 붙어 나감", sx.structuredContent?.send?.failed && sx.structuredContent?.recovery?.tool === "freewill_ticket", JSON.stringify(sx.structuredContent?.send || {}).slice(0, 90));
const sw = await L.callTool("freewill_send", { app: "seedance", quote: eq.quote });
ok("견적 번호: 다른 앱 번호면 거절", sw.isError && /seedance|nanobanana/.test(sw.content[0].text), sw.content[0].text.slice(0, 60));
// 5b) 검토(12/3): 모르는 send id 로 기다리면 '다 끝남'이 아니라 오류 · 이 PC 가 낸 번호가 아니면 표 승인 안내를 하지 않음
const wu = await L.callTool("freewill_wait", { work: sc.work, send: "nope-123", timeout_seconds: 0 });
ok("기다리기: 모르는 send id 는 오류", wu.isError && /없음/.test(wu.content[0].text), wu.content[0].text.slice(0, 60));
fs.writeFileSync(path.join(HOME, ".freewill-studio", "ticket-ask.json"), JSON.stringify({ v: "x", code: "ffff0000ffff0000", at: Date.now() }));
const s4 = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...jobs, billing: "STOP", jobs: [{ name: "beagle", prompt: "b" }] } });
ok("멈춤: 이 PC 가 낸 번호가 아니면 바로 부를 도구 없음", s4.structuredContent?.send?.failed && !s4.structuredContent?.recovery, JSON.stringify(s4.structuredContent?.recovery || null));
// 5c) 지난 작업 찾기(freewill_works) — 12/6 타사 비교 검수
const wk = await L.callTool("freewill_works", {});
const mine = (wk.structuredContent?.works || []).find((w) => path.resolve(w.work) === path.resolve(sc.work));
ok("지난 작업 찾기: 지금 작업이 목록에(결과 수 · 이미지 수 · 지금 대화 표시) · 고르기는 검수 페이지(보드 아님)", !!mine && mine.results >= 4 && mine.images >= 4 && mine.current && wk.structuredContent?.next?.review?.tool === "freewill_review" && noBoard(wk) && !L.TOOLS.find((t) => t.name === "freewill_works")?._meta?.ui,
  `${(wk.content[0].text || "").split(String.fromCharCode(10)).slice(0, 2).join(" | ")}`);
// 5d) 12/6 시나리오 QA — 대화 연결이 새로 붙어도(GPT 대화 이어 하기 · 앱 다시 켜기) 견적 번호로 보낸다
// 이름은 새로(pug2) — 같은 작업에 이미 "pug"(프롬프트 "p")를 보냈으니 같은 이름이면 R33 대조가 '바뀐 곳'으로 멈춘다(이 시험은 새 연결만 본다)
const eq2 = (await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "pug2", prompt: "a pug" }] } })).structuredContent || {};
const NEWSESS = {}; globalThis.__fwSession = () => NEWSESS;
const sn = await L.callTool("freewill_send", { app: "nanobanana", quote: eq2.quote });
ok("견적 번호: 새 연결(세션 상태 빔)에서도 보냄 — 파일에 남은 견적", !sn.isError && !!sn.structuredContent?.send, (sn.content?.[0]?.text || "").slice(0, 70));
globalThis.__fwSession = undefined;
// 5d2) 12/8 보드를 뺌 — 옛 지침 · 옛 도구 목록을 따라 보드 도구를 불러도 오류 대신 갈 곳(앱 화면 · 검수 페이지)
const ob = await L.callTool("freewill_board", { work: sc.work });
ok("옛 보드 도구를 부르면: 없는 도구지만 갈 곳을 알려 줌(앱 화면 · freewill_review)", ob.isError && /앱 화면/.test(ob.content?.[0]?.text || "") && /freewill_review/.test(ob.content?.[0]?.text || ""), (ob.content?.[0]?.text || "").slice(0, 70));
ok("보드 도구 없음 · 안내문이 보드를 띄우라고 하지 않음", !L.TOOLS.some((t) => /^freewill_board|^board_/.test(t.name)) && !/freewill_board\(/.test(L.INSTRUCTIONS) && /보드로 띄우지 않는다/.test(L.INSTRUCTIONS) && /freewill_review/.test(L.INSTRUCTIONS),
  `도구 ${L.TOOLS.map((t) => t.name).join(",")}`);
// 5e) 12/6 GPT 실사용 — 에이전트가 없는 작업 폴더(절대 경로)를 work 로 주면 만들어 쓴다(셸로 만들다 오류 나던 것)
const newWork = path.join(HOME, "chats", "gpt-2", "work", "apple");
const en = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, work: newWork, jobs: [{ name: "apple", prompt: "an apple" }] } });
ok("확인: 없는 작업 폴더(절대 경로)는 만들어 씀 · 카드에 보임", !en.isError && fs.existsSync(newWork) && path.resolve(en.structuredContent?.work || "") === path.resolve(newWork) && /새로 만듦/.test(en.content?.[0]?.text || ""), (en.content?.[0]?.text || "").split("\n")[0]);
// 5f) 12/6 사용자 "무슨 권한이든 당연히 옵션이" — 선택 카드(freewill_choose): 화면 있는 도구 · 카드 데이터 · 턴을 끝내라는 글 · 잘못된 인자는 거절
const ch = await L.callTool("freewill_choose", { message: "사과 1장", questions: [{ title: "이대로 생성할까요?", options: ["생성", "고치기", "취소"], default: "생성" }], note: "고칠 점" });
const chT = L.TOOLS.find((t) => t.name === "freewill_choose");
ok("선택 카드: 카드 데이터 · 화면 코드 · 턴 끝 안내 · 읽기 전용 · 화면 주소", !ch.isError && ch.structuredContent?.choice?.questions?.[0]?.options?.length === 3 && ch.structuredContent.choice.note === "고칠 점" &&
  !!ch._meta?.["freewill/app"]?.js && /턴은 여기서 끝내고/.test(ch.content?.[0]?.text || "") && chT?.annotations?.readOnlyHint === true && !!chT?._meta?.ui?.resourceUri, (ch.content?.[0]?.text || "").slice(0, 60));
// 12/28 사용자 "gpt랑 클로드 자체 선택카드 쓰는 거 아니엇음?" — 앱 자체 질문 창 → freewill_ask → freewill_choose 순서를 모든 안내가 같은 말로. GPT 창의 accepted 는 답이 아니다(답 전에 과금되지 않게)
{
  const rd = (f) => fs.readFileSync(path.join(ROOT, "..", f), "utf8"), G = "plugins/freewill-studio/skills/freewill-generate/", iv = rd(G + "references/interview.md"), mcp = rd("connector/mcp.js"), ask = rd("connector/ask.js");
  const order = (t) => { const a = t.indexOf("request_user_input_async"), b = t.indexOf("freewill_ask", a), c = t.indexOf("freewill_choose", b); return a >= 0 && b > a && c > b; };
  const six = L.INSTRUCTIONS.slice(L.INSTRUCTIONS.indexOf("6) "), L.INSTRUCTIONS.indexOf("7) ")), three = rd(G + "GUIDE.md").split("## 3. ")[1].split("## 4. ")[0], tool = iv.split("## 묻는 도구")[1].split("\n## ")[0], conn = mcp.split("const INSTRUCTIONS = [")[1].split('].join(" ")')[0];
  const bad = Object.entries({ "도구 서버 안내": six, "시작 지침 3단계": three, interview: tool, "커넥터 안내": conn }).filter(([, t]) => !order(t) || !/AskUserQuestion/.test(t)).map(([k]) => k);
  ok("묻는 창: 앱 자체 질문 창이 먼저 · 우리 카드는 맨 마지막(모든 안내가 같은 순서)", !bad.length && /마지막/.test(chT.description) && /request_user_input_async/.test(chT.description) && /request_user_input_async/.test(ask.split("inputSchema")[0]), bad.join(", "));
  ok("묻는 창: GPT 창의 accepted 는 답이 아님 — 답이 온 뒤에만 보냄", [six, tool, conn].every((t) => /accepted/.test(t)) && /답이 오기 전에는 보내지 않는다/.test(tool));
}
const chBad = await L.callTool("freewill_choose", { message: "x", questions: [{ title: "선택지 하나뿐", options: ["예"] }] });
ok("선택 카드: 선택지 2개 미만이면 거절", chBad.isError === true, (chBad.content?.[0]?.text || "").slice(0, 60));
// 5g) 12/8 사용자 "원래 우리 진짜 검수 보드(로컬 서버 띄우는 거) 있었으니까" — 고르기 · 정리 · 저장은 검수 페이지(freewill_review)
//     도구 하나로: 페이지를 쓰고 작업마다 하나인 저장 서버를 띄우고(꺼져 있으면) 주소를 준다. 두 번 부르면 같은 서버(새로 안 띄움)
{
  const rv = await L.callTool("freewill_review", { work: sc.work, open: false });
  const url = rv.structuredContent?.url || "";
  let ping = null; try { ping = await (await fetch(new URL("api/ping", url), { signal: AbortSignal.timeout(3000) })).json(); } catch {}
  const rv2 = await L.callTool("freewill_review", { work: sc.work, open: false });
  const T = L.TOOLS.find((t) => t.name === "freewill_review");
  ok("검수 페이지: 저장 서버가 떠서 이 작업 페이지를 준다 · 다시 부르면 같은 주소 · 화면 없음 · 지우는 도구 아님", !rv.isError && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(url) && ping?.work === path.basename(sc.work) &&
    rv2.structuredContent?.url === url && !T?._meta?.ui && T?.annotations?.destructiveHint === false && T?.annotations?.openWorldHint === false,
    `${url} · ping ${ping?.work || "없음"} · 두 번째 ${rv2.structuredContent?.url || rv2.content?.[0]?.text?.slice(0, 60)}`);
  if (ping?.pid) try { process.kill(ping.pid); } catch {}
  const rvBad = await L.callTool("freewill_review", { work: path.join(HOME, "없는 폴더") });
  ok("검수 페이지: 작업 폴더가 아니면 거절 · freewill_works 로 찾으라고", rvBad.isError && /freewill_works/.test(rvBad.content?.[0]?.text || ""), (rvBad.content?.[0]?.text || "").slice(0, 60));
}
// 5h) 저절로 정리(12/8 — 사용자 '저절로 정리'): 보드가 임시 폴더에 만들던 캐시(썸네일 · 미리보기 · 원본 맞춤)는 하루 지나면 지운다 — 시험은 가짜 임시 폴더
{
  const cache = path.join(TEMP_, "freewill-board"), old = path.join(cache, "fit", "old.mp4"), fresh = path.join(cache, "t2", "new.jpg");
  for (const f of [old, fresh]) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, "x"); }
  const t2d = new Date(Date.now() - 2 * 864e5); fs.utimesSync(old, t2d, t2d);
  globalThis.__fw.swept = 0; await L.callTool("freewill_prefs", {});
  ok("저절로 정리: 하루 지난 보드 캐시는 지움 · 새 것은 남김", !fs.existsSync(old) && fs.existsSync(fresh), `옛 ${fs.existsSync(old) ? "남음" : "지움"} · 새 ${fs.existsSync(fresh) ? "남음" : "지움"}`);
}
// 5i) 12/8 요구 대장 R8 — 앱이 오래 걸려도(55초) 보내기는 40초 안에 돌아온다(Claude 는 한 번 부름에 60초에서 끊는다) · 아직 만드는 중이면 다음은 기다리기
{
  const q = (await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "slow-dog", prompt: "a slow dog" }] } })).structuredContent;
  const t0 = Date.now(); const sl = await L.callTool("freewill_send", { app: "nanobanana", quote: q.quote }); const ms = Date.now() - t0;
  ok("보내기: 앱이 오래 걸려도 40초 안에 돌아옴 · 아직 만드는 중 → 다음은 기다리기", ms < 40000 && /아직 만드는 중/.test(sl.content?.[0]?.text || "") && sl.structuredContent?.next?.tool === "freewill_wait",
    `${Math.round(ms / 1000)}초 · ${(sl.content?.[0]?.text || "").slice(0, 40)}`);
}
// 12/26 실사용 검수 — edits 로 네 곳을 고쳤는데 '통째로 바뀜'으로만 나와 카드에 옮길 수 없었다. 고친 곳마다 앞말 → 뒷말로
{ const pad = (n) => Array.from({ length: 60 }, (_, i) => `plain filler ${n}-${i}`).join(" "), old = `steady rain here. ${pad(1)} The neon is the only strong light. ${pad(2)} deep but readable shadows, ${pad(3)}`;
  const edits = [{ find: "steady rain here.", replace: "a torrential downpour here." }, { find: "The neon is the only strong light.", replace: `The neon is the only light and it reaches a short way: ${"most walls sink into near-black, while her face stays readable; ".repeat(6)}` }, { find: "deep but readable shadows,", replace: "deep heavy shadows," }];
  const b = L.applyBase({ jobs: [{ name: "alley", prompt: old }] }, { edits }), c = L.promptChanges(b.jobs, new Map([["alley", old]]), new Set(["alley"]), b.cuts)[0], rough = L.promptChanges(b.jobs, new Map([["alley", old]]))[0];
  ok("고친 곳: 여러 곳을 크게 고쳐도 '통째로'가 아니라 곳마다 보임", c.hunks.length === 3 && !c.hunks.some((h) => h.whole) && c.hunks[0].old === "steady rain" && c.hunks[0].new === "a torrential downpour" && c.hunks[2].old === "but readable" && c.hunks[2].new === "heavy" && rough.hunks.some((h) => h.whole), JSON.stringify(c.hunks).slice(0, 300)); }
// 5j) 12/21 요구 R33 — 프롬프트는 한 글자도 바뀌지 않게(사용자 "글자가 틀린건 말이 안 되는데" — 값 하나 바꾸려고 프롬프트 열두 개를 통째로 다시 적다 水面反光 → 水面反射)
{
  const W = path.join(HOME, "work-r33");
  const P1 = "石桥夜景，保持雾气密度、水面反光和电影摄影风格。" + " The camera slowly pushes in.".repeat(20), P2 = "a quiet street at night. ".repeat(30) + "END.";
  const base = { defaults: jobs.defaults, work: W, jobs: [{ name: "bridge", prompt: P1 }, { name: "street", prompt: P2 }] };
  const pr = (f, n) => JSON.parse(fs.readFileSync(f, "utf8")).jobs.find((x) => x.name === n)?.prompt;
  const h = L.diffHunks("雾气密度、水面反光和电影摄影风格", "雾气密度、水面反射和电影摄影风格"), hi = L.diffHunks("closed.\n\nSTYLE", "closed. No subtitles.\n\nSTYLE");
  ok("프롬프트 대조: 한 글자 바뀐 곳을 찾음(水面反光 → 水面反射)", h.length === 1 && h[0].old === "光" && h[0].new === "射" && h[0].before.endsWith("水面反") && hi.length === 1 && hi[0].old === "" && hi[0].new === " No subtitles." && L.diffHunks("같음", "같음").length === 0,
    JSON.stringify([h, hi]));
  const e1 = (await L.callTool("freewill_estimate", { app: "nanobanana", jobs: base })).structuredContent || {};
  // 통째로 다시 적다 한 글자가 바뀜 → 견적은 되지만 바뀐 곳을 보이고, 카드에서 본 뒤(changes_ok)에만 나간다
  const e2r = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...base, jobs: [{ name: "bridge", prompt: P1.replace("水面反光", "水面反射") }, { name: "street", prompt: P2 }] } }), e2 = e2r.structuredContent || {};
  const s2no = await L.callTool("freewill_send", { app: "nanobanana", quote: e2.quote });
  const s2ok = await L.callTool("freewill_send", { app: "nanobanana", quote: e2.quote, set: { changes_ok: true } });
  ok("통째로 다시 적어 글자가 바뀌면: 바뀐 곳을 보이고 확인 전엔 안 보냄", !e2r.isError && e2.changesNeedOk === true && e2.changes?.length === 1 && e2.changes[0].name === "bridge" && e2r.content[0].text.includes("水面反「光 → 射」") &&
    e2r.content[0].text.includes(`base="${e1.quote}"`) && s2no.isError && /보내지 않음/.test(s2no.content[0].text) && !s2no.structuredContent?.send && !s2ok.isError && !!s2ok.structuredContent?.send,
    `${(e2r.content[0].text.match(/· bridge:.*/) || [""])[0].slice(0, 80)} · 확인 없이 ${s2no.isError ? "멈춤" : "나감"} · 확인 뒤 ${s2ok.isError ? "멈춤" : "나감"}`);
  // base 로 다시 견적 — 프롬프트는 지난 견적(e1) 글자 그대로, 바뀐 칸(비율)과 고친 곳(edits)만
  const e3r = await L.callTool("freewill_estimate", { app: "nanobanana", base: e1.quote, jobs: { defaults: { aspect: "16:9" } }, edits: [{ name: "street", find: "night. END.", replace: "night. No subtitles. END." }] }), e3 = e3r.structuredContent || {};
  const s3 = await L.callTool("freewill_send", { app: "nanobanana", quote: e3.quote });
  const e4 = (await L.callTool("freewill_estimate", { app: "nanobanana", base: e1.quote, only: ["street"] })).structuredContent || {};
  const j3 = e3.file ? JSON.parse(fs.readFileSync(e3.file, "utf8")) : { jobs: [] };
  ok("base 로 다시 견적: 프롬프트는 지난 견적 글자 그대로 · 고친 곳만 바뀜", !e3r.isError && pr(e3.file, "bridge") === P1 && pr(e3.file, "street") === P2.replace("night. END.", "night. No subtitles. END.") && j3.defaults?.aspect === "16:9" && j3.defaults?.model === jobs.defaults.model &&
    e3.changesNeedOk === false && e3.changes?.[0]?.intended === true && /고친 곳/.test(e3r.content[0].text) && !s3.isError && !!s3.structuredContent?.send && e4.file && JSON.parse(fs.readFileSync(e4.file, "utf8")).jobs.length === 1 && pr(e4.file, "street") === P2,
    `bridge ${pr(e3.file, "bridge") === P1 ? "그대로" : "바뀜"} · street ${(e3.changes || []).map((c) => c.name + (c.intended ? "(edits)" : "")).join(",")} · 보냄 ${s3.isError ? "멈춤" : "됨"}`);
  const ex0 = await L.callTool("freewill_estimate", { app: "nanobanana", base: e1.quote, edits: [{ name: "bridge", find: "水面反射", replace: "x" }] });
  const ex2 = await L.callTool("freewill_estimate", { app: "nanobanana", base: e1.quote, edits: [{ name: "street", find: "a quiet street", replace: "x" }] });
  const exn = await L.callTool("freewill_estimate", { app: "nanobanana", edits: [{ find: "a", replace: "b" }], jobs: base });
  ok("edits: 못 찾거나 여러 곳이면 멈춤(돈 안 나감)", ex0.isError && /없음/.test(ex0.content[0].text) && ex2.isError && /30곳/.test(ex2.content[0].text) && exn.isError && /base/.test(exn.content[0].text),
    `${ex0.content[0].text.slice(0, 50)} · ${ex2.content[0].text.slice(0, 50)}`);
  const eb = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...base, jobs: [{ name: "bridge", prompt: P1.replace("光", "\uFFFD") }] } });
  const sb = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...base, jobs: [{ name: "zz", prompt: "a\uFFFDb" }] } });
  ok("깨진 글자(�)가 든 프롬프트는 받지 않음", eb.isError && /깨진 글자/.test(eb.content[0].text) && sb.isError && /깨진 글자/.test(sb.content[0].text) && !sb.structuredContent?.send, eb.content[0].text.slice(0, 60));
  const sl = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...base, jobs: [{ name: "street", prompt: P2.replace("quiet", "quite") }] } });
  ok("견적 없이 보내도 지난 판과 다르면 확인 전엔 안 보냄", sl.isError && /보내지 않음/.test(sl.content[0].text) && /· street:/.test(sl.content[0].text) && !sl.structuredContent?.send, (sl.content[0].text.match(/· street:.*/) || [""])[0].slice(0, 80));
}
// 5k) 12/21 요구 R34 — 프롬프트는 파일로 한 번(사용자 "왜 직접 받아서 매번 2만 7천 자를 다시 써야 하고 … mcp 명령이야?" — 2.5 · 2.6 두 작업에 같은 1만 3천 자를 부를 때마다 두 번씩)
{
  const W = path.join(HOME, "work-r34"), D = path.join(W, "05_prompts", "원문"); fs.mkdirSync(D, { recursive: true });
  const PF = path.join(D, "S080.txt"), want = "石桥夜景，保持水面反光。\n두 번째 줄 — 한글 그대로.";
  fs.writeFileSync(PF, "\uFEFF" + want.replace(/\n/g, "\r\n") + "\r\n\r\n");   // BOM · CRLF · 끝 줄바꿈(메모장 · 편집기 흔한 꼴)
  const pj = { defaults: jobs.defaults, work: W, jobs: [{ name: "S080_sd25", prompt_file: PF }, { name: "S080_sd26", prompt_file: PF }, { name: "other", prompt: "an inline prompt" }] };
  const fr = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: pj }), f1 = fr.structuredContent || {};
  const fj = f1.file ? JSON.parse(fs.readFileSync(f1.file, "utf8")) : { jobs: [] }, fp = (n) => fj.jobs.find((x) => x.name === n) || {};
  const fs1 = await L.callTool("freewill_send", { app: "nanobanana", quote: f1.quote });
  ok("프롬프트 파일: 두 작업이 한 파일을 글자 그대로 씀", !fr.isError && fp("S080_sd25").prompt === want && fp("S080_sd26").prompt === want && fp("other").prompt === "an inline prompt" &&
    !fj.jobs.some((x) => "prompt_file" in x) && /프롬프트 파일 .*S080\.txt\(\d+자\) → S080_sd25, S080_sd26/.test(fr.content[0].text) && !fs1.isError && !!fs1.structuredContent?.send,
    `${JSON.stringify(fp("S080_sd25").prompt)} · ${(fr.content[0].text.match(/프롬프트 파일 [^\n·]*→[^\n]*/) || ["(안내 없음)"])[0].slice(-40)} · 보냄 ${fs1.isError ? "멈춤" : "됨"}`);
  const bad = path.join(D, "cp949.txt"); fs.writeFileSync(bad, Buffer.from([0xc7, 0xd1, 0xb1, 0xdb, 0x20, 0xb1, 0xdb]));   // "한글 글"(CP949) — UTF-8 로 읽으면 깨짐
  const blank = path.join(D, "blank.txt"); fs.writeFileSync(blank, "  \r\n");
  const tryF = async (x) => { const r = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { defaults: jobs.defaults, work: W, jobs: [{ name: "x", ...x }] } }); return { err: !!r.isError, t: r.content[0].text }; };
  const r1 = await tryF({ prompt_file: bad }), r2 = await tryF({ prompt_file: "05_prompts/원문/S080.txt" }), r3 = await tryF({ prompt_file: path.join(D, "없음.txt") }), r4 = await tryF({ prompt: "p", prompt_file: PF }), r5 = await tryF({ prompt_file: blank });
  ok("프롬프트 파일: UTF-8 아님 · 상대 경로 · 없음 · prompt 와 같이면 멈춤", r1.err && /UTF-8 이 아님/.test(r1.t) && r2.err && /절대 경로/.test(r2.t) && r3.err && /없음/.test(r3.t) && r4.err && /하나만/.test(r4.t) && r5.err && /비었음/.test(r5.t),
    [r1, r2, r3, r4, r5].map((r) => `${r.err ? "멈춤" : "통과"}:${r.t.slice(0, 28)}`).join(" | "));
  // 파일의 한 곳을 고치고 base 로 다시 견적 — 서버가 파일을 다시 읽고, 지난 견적과 다른 곳을 '바뀐 곳'으로(사용자가 카드에서 본 뒤에만 나감)
  fs.writeFileSync(PF, want.replace("水面反光", "水面倒影"));
  const gr = await L.callTool("freewill_estimate", { app: "nanobanana", base: f1.quote, jobs: { jobs: [{ name: "S080_sd25", prompt_file: PF }, { name: "S080_sd26", prompt_file: PF }] } }), g = gr.structuredContent || {};
  const gj = g.file ? JSON.parse(fs.readFileSync(g.file, "utf8")) : { jobs: [] };
  ok("프롬프트 파일을 고쳐 base 로 다시 견적: 바뀐 곳으로 보임", !gr.isError && g.changesNeedOk === true && (g.changes || []).map((c) => c.name).sort().join() === "S080_sd25,S080_sd26" &&
    g.changes.every((c) => c.hunks.length === 1 && c.hunks[0].old === "反光" && c.hunks[0].new === "倒影") && gj.jobs.find((x) => x.name === "other")?.prompt === "an inline prompt" && gj.jobs.find((x) => x.name === "S080_sd26")?.prompt === want.replace("水面反光", "水面倒影"),
    `${(g.changes || []).map((c) => `${c.name}:${c.hunks.map((h) => `${h.old}→${h.new}`).join("/")}`).join(", ")} · 확인 필요 ${g.changesNeedOk}`);
  const W2 = path.join(HOME, "work-r34b"), PF2 = path.join(HOME, "r34b.txt"); fs.writeFileSync(PF2, "보내기에서 바로 읽는 프롬프트");
  const sr = await L.callTool("freewill_send", { app: "nanobanana", jobs: { defaults: jobs.defaults, work: W2, jobs: [{ name: "direct", prompt_file: PF2 }] } });
  const last = (() => { try { const a = JSON.parse(fs.readFileSync(path.join(W2, "05_prompts", "review", "보내기", "목록.json"), "utf8")); return JSON.parse(fs.readFileSync(a[a.length - 1].file, "utf8")); } catch { return { jobs: [] }; } })();
  ok("프롬프트 파일: 견적 없이 보내기도 읽음", !sr.isError && !!sr.structuredContent?.send && last.jobs[0]?.prompt === "보내기에서 바로 읽는 프롬프트" && !("prompt_file" in (last.jobs[0] || {})), `${sr.isError ? sr.content[0].text.slice(0, 60) : "보냄"} · ${JSON.stringify(last.jobs[0]?.prompt)}`);
}
// 5m) 12/25 순회 점검 — 시댄스 편수 · 칸 이름 · 칸 빼기
{
  const V = "dreamina-seedance-2-5-260628", est = (a) => L.callTool("freewill_estimate", { app: "seedance", title: "편수", ...a }), jf = (r) => { try { return JSON.parse(fs.readFileSync(r.structuredContent.file, "utf8")); } catch { return { jobs: [{}] }; } };
  const a = await est({ jobs: { work: path.join(HOME, "work-cnt"), defaults: { model: V }, jobs: [{ name: "two", prompt: "x", output_count: 2 }, { name: "alias", prompt: "y", count: 3, audio: false }] } }), aj = jf(a), al = aj.jobs.find((x) => x.name === "alias") || {};
  const s2 = await L.callTool("freewill_send", { app: "seedance", quote: a.structuredContent?.quote });
  const rec = (() => { try { return JSON.parse(fs.readFileSync(path.join(HOME, "work-cnt", "05_prompts", "review", "보내기", "목록.json"), "utf8")).at(-1).jobs; } catch { return []; } })();
  ok("편수: 시댄스는 output_count 로 세어 한 편만 와도 '끝'이라 하지 않음", !s2.isError && rec.find((x) => x.name === "two")?.count === 2 && rec.find((x) => x.name === "alias")?.count === 3, JSON.stringify(rec.map((x) => [x.name, x.count])));
  ok("칸 이름: 시댄스에 count · audio 로 적어도 제 이름으로 바꾸고 알림", al.output_count === 3 && al.generate_audio === false && !("count" in al) && !("audio" in al) && /output_count ← count/.test(a.content[0].text), JSON.stringify(al));
  const b = await est({ base: a.structuredContent?.quote, jobs: { jobs: [{ name: "two", output_count: null, model: null }] } }), bj = jf(b), two = bj.jobs.find((x) => x.name === "two") || {};
  ok("칸 빼기: base 로 다시 견적하며 null 이면 그 칸이 사라지고, 공통 칸이면 다른 작업엔 남음", !("output_count" in two) && !("model" in two && two.model === null) && bj.jobs.find((x) => x.name === "alias")?.model === V, JSON.stringify(bj.jobs));
  const st = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, work: path.join(HOME, "work-stop"), billing: "DRYSTOP" } });
  ok("멈춘 견적: 그 번호로 보내라고 하지 않음", /멈춘 견적이라 이 번호로는 보내지 않는다/.test(st.content[0].text) && !/보낼 땐 freewill_send/.test(st.content[0].text), st.content[0].text.slice(0, 200));
}
// 6) 다른 대화(세션)는 다른 기본 폴더 — 옛 서버(대화마다 프로세스)에선 프로세스가 따로라 저절로, 공유 서버는 세션 상태(autoWork)
ok("작업 폴더 이름에 날짜", /\d{4}-\d{2}-\d{2}_강아지 시안$/.test(sc.work));
process.chdir(os.tmpdir()); try { fs.rmSync(HOME, { recursive: true, force: true }); fs.rmSync(TMP_, { recursive: true, force: true }); } catch {}
process.exit(failed ? 1 : 0);
