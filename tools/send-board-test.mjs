import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL } from "node:url";
// 보내기 = 보드 시험(12/3) — 가짜 홈(사용자 폴더 · 문서) · 가짜 보내기 스크립트로 logic.mjs 의 freewill_estimate · freewill_send · freewill_wait 를 직접 부른다.
// 진짜 앱 · 진짜 사용자 폴더 · 커넥터를 건드리지 않는다. ffmpeg 가 있어야 썸네일 검사가 된다.   node tools/send-board-test.mjs
import { fileURLToPath } from "node:url";
const REPO_ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP_ = fs.mkdtempSync(path.join(os.tmpdir(), "fw-send-fx-"));
const FAKE_ = path.join(TMP_, "fake-send.mjs"); fs.writeFileSync(FAKE_, "// 가짜 보내기 스크립트 — 보드 freewill_send 시험용(앱 없이). 진행 기록(FREEWILL_STATUS_FILE)은 진짜 스크립트와 같은 약속.\n//   jobs.billing 이 \"STOP\" 이면 표 승인 필요로 멈춤 · 작업 이름에 \"fail\" 이 있으면 그 작업만 실패 · 나머지는 1.5초 뒤 그림을 작업 폴더에 놓음\nimport fs from \"node:fs\"; import path from \"node:path\";\nconst [file, ...rest] = process.argv.slice(2); const dry = rest.includes(\"--dry-run\");\nconst S = process.env.FREEWILL_STATUS_FILE || \"\";\nconst st = (o) => { if (S) fs.appendFileSync(S, JSON.stringify({ ...o, at: new Date().toISOString() }) + \"\\n\"); };\nconst j = JSON.parse(fs.readFileSync(file, \"utf8\"));\nif (process.env.FREEWILL_FROM_BOARD !== \"1\") { console.log(\"가드: 보드 밖에서 부름\"); process.exit(2); }\nst({ t: \"start\", app: \"nanobanana\", dry, work: j.work, jobs: j.jobs.map((x) => ({ name: x.name, scene: x.scene, cut: x.cut, asset: x.asset || \"\" })) });\nif (dry) { console.log(`확인 카드 — 과금 TA팀 · 테스트 · 모델 ${j.defaults?.model} · ${j.jobs.length}장 · 약 ${(0.018 * j.jobs.length).toFixed(3)} · 카탈로그 ${process.env.FREEWILL_CATALOG_FILE ? \"있음\" : \"없음\"}`); st({ t: \"end\", ok: true }); process.exit(0); }\nif (j.billing === \"STOP\") { const m = \"표 승인 필요 — freewill_ticket 도구를 request \\\"ab12-cd34-ef56-7890\\\" 로 부른 뒤 같은 명령을 다시 실행할 것.\"; console.log(m); st({ t: \"stop\", reason: m }); process.exit(1); }\nfor (const x of j.jobs) st({ t: \"job\", name: x.name, state: \"sent\" });\nconsole.log(\"앱에 넣음\", j.jobs.length);\nawait new Promise((r) => setTimeout(r, j.jobs.some((x) => /slow/.test(x.name)) ? 55000 : 1500));\nconst tsv = path.join(j.work, \"05_prompts\", \"review\", \"목록.tsv\");\nconst H = \"폴더\\t파일\\t작업\\t테이크\\t모델\\t원본\\t카드\\ttask\\t씬\\t컷\\t범위\\t안\\t해상도\\t받은 시각\\t받기\\t프롬프트\";\nif (!fs.existsSync(tsv)) fs.writeFileSync(tsv, H + \"\\n\");\nlet ok = true;\nfor (const x of j.jobs) {\n  if (/fail/.test(x.name)) { ok = false; st({ t: \"job\", name: x.name, state: \"failed\", reason: \"앱: 안전 필터에 걸림\" }); continue; }\n  const dir = path.join(j.work, \"02_images\", x.scene, x.cut); fs.mkdirSync(dir, { recursive: true });\n  const fname = `${j.code}_${x.scene}_${x.cut}_I001.png`; fs.copyFileSync(process.env.FAKE_IMG, path.join(dir, fname));\n  fs.appendFileSync(tsv, [`02_images/${x.scene}/${x.cut}`, fname, x.name, \"A\", j.defaults?.model || \"m\", \"\", \"\", \"\", x.scene, x.cut, \"\", \"\", \"2K\", new Date().toISOString(), \"\", \"\"].join(\"\\t\") + \"\\n\");\n  st({ t: \"job\", name: x.name, state: \"done\", files: [path.join(dir, fname)] });\n}\nst({ t: \"end\", ok }); console.log(\"끝\");\n");
const IMG_ = path.join(TMP_, "fake.png"); fs.writeFileSync(IMG_, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
const LOGIC = path.join(REPO_, "board-app", "board", "logic.mjs"), FAKE = FAKE_, IMG = IMG_;
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "fw-send-home-")); fs.mkdirSync(path.join(HOME, "Documents"));
// 이 PC 의 스크립트가 낸 표 요청 번호(가짜) — 보드는 이 번호일 때만 freewill_ticket 을 바로 부르라고 한다
fs.mkdirSync(path.join(HOME, ".freewill-studio"), { recursive: true }); fs.writeFileSync(path.join(HOME, ".freewill-studio", "ticket-ask.json"), JSON.stringify({ v: "x", code: "ab12cd34ef567890", at: Date.now() }));
process.env.USERPROFILE = HOME; process.env.HOME = HOME; process.env.FAKE_IMG = IMG;
const ROOT = path.resolve(path.dirname(LOGIC), "..");
globalThis.__fwFile = (rel) => (rel.startsWith("scripts/send-to-") ? FAKE : path.join(ROOT, rel));
process.chdir(HOME);
const L = await import(pathToFileURL(LOGIC).href);
const ok = (name, c, note = "") => console.log(`${c ? "✓" : "✗"} ${name}${note ? " — " + note : ""}`);
const jobs = { defaults: { model: "seedream-5-0-flash", resolution: "2K", aspect: "1:1" }, jobs: [{ name: "shiba", prompt: "a shiba" }, { name: "corgi", prompt: "a corgi" }] };

// 1) 확인 — 작업 폴더 · 코드 · 씬/컷 자동
const e = await L.callTool("freewill_estimate", { app: "nanobanana", jobs, title: "강아지 시안" });
const sc = e.structuredContent || {};
ok("확인: 기본 작업 폴더를 문서\\프리윌 작업 아래에 만듦", sc.work && sc.work.includes(path.join(HOME, "Documents", "프리윌 작업")) && /강아지 시안/.test(sc.work), sc.work);
ok("확인: 코드 FW · 씬/컷 채움 · 출력 그대로", sc.code === "FW" && /S010 C0010/.test(e.content[0].text) && /확인 카드/.test(e.content[0].text) && /카탈로그/.test(e.content[0].text), e.content[0].text.split("\n").slice(0, 4).join(" | "));
// 2) 보내기 — 보드가 바로(만드는 중 카드)
// 12/6 — 견적 번호로 보낸다(힉스필드 quote_ref): jobs 를 다시 적지 않는다
ok("확인: 견적 번호 · 다음은 freewill_send(app, quote)", /^q[0-9a-z]+$/.test(sc.quote || "") && sc.next?.args?.quote === sc.quote && sc.next?.tool === "freewill_send", `${sc.quote} · next ${JSON.stringify(sc.next?.args || {})}`);
const s = await L.callTool("freewill_send", { app: "nanobanana", quote: sc.quote });
// 12/6 — 보내기 결과엔 보드 데이터를 안 싣는다(가볍게). 카드 상태는 보드 화면이 쓰는 board_data 로 읽는다
const boardOf = async (work) => { const d = await L.callTool("board_data", { work, light: true }); return d.structuredContent?.board || d._meta?.["freewill/board"] || d.structuredContent; };
const b = await boardOf(s.structuredContent?.work);
const sc0 = s.structuredContent || {};
ok("보내기 응답 가볍게: 모델 칸에 보드 안내문 · 주소(열쇠) · 요약 없음 · 보드 데이터 안 실음", !("ifNoBoard" in sc0) && !("server" in sc0) && !("page" in sc0) && !("summary" in sc0) && !s._meta?.["freewill/board"] && !s._meta?.["freewill/thumbs"],
  `모델 칸 ${JSON.stringify(sc0).length}자 · 칸 ${Object.keys(sc0).join(",")}`);
const destr = L.TOOLS.filter((t) => !t.annotations?.readOnlyHint && t.annotations?.destructiveHint !== false).map((t) => t.name);
ok("주석: 모든 도구에 주석 · '지우는 도구'는 반영(freewill_board_apply) 하나뿐 — 없으면 GPT 가 부를 때마다 승인을 물음", L.TOOLS.every((t) => t.annotations) && destr.join(",") === "freewill_board_apply",
  `주석 없음 ${L.TOOLS.filter((t) => !t.annotations).map((t) => t.name).join(",") || "0"} · 지우는 표시 ${destr.join(",")}`);
ok("보내기: 같은 대화는 같은 작업 폴더", s.structuredContent?.work && path.resolve(s.structuredContent.work) === path.resolve(sc.work), s.structuredContent?.work);
// 12/3: 이미지는 결과까지 기다렸다 결과 보드로('만드는 중' 없이) — 사용자 "만드는 중은 없어도 돼"
ok("보내기: 이미지는 결과까지 기다렸다 결과 보드(만드는 중 없음)", b && b.takes.filter((t) => t.state === "running").length === 0 && b.takes.filter((t) => t.thumb).length === 2, b ? b.takes.map((t) => `${t.cut}:${t.state}`).join(",") : "없음");
// 12/5 사용자 "보드가 여러 개" — 보내기 화면은 작은 진행 카드(보드 아님), 결과 보드는 다 끝난 뒤 freewill_board 로 한 번
ok("보내기: 결과 글 '다 됨' · 다음은 결과 보드 한 번(freewill_board · 마지막에 한 번만)", /다 됨 — 2개 작업 · 완료 2/.test(s.content[0].text) && s.structuredContent?.next?.tool === "freewill_board" && /마지막에 한 번만/.test(s.structuredContent?.next?.note || ""), `${s.content[0].text.split("\n")[0]} · next ${s.structuredContent?.next?.tool}`);
// 12/6 사용자 "마지막 보드만" — 힉스필드 batch 처럼 보내기 · 본편 · 기다리기는 화면 없음, 보드만 화면(다 끝난 뒤 한 번)
const card = s.structuredContent?.sendCard, uiOf = (n) => !!L.TOOLS.find((t) => t.name === n)?._meta?.ui?.resourceUri;
ok("보내기: 화면 없음(보내기 · 본편 · 기다리기) · 보드만 화면 · 상태 요약은 돌려줌", !uiOf("freewill_send") && !uiOf("freewill_final") && !uiOf("freewill_wait") && uiOf("freewill_board") && card?.finished && card.done === 2 && card.total === 2,
  `send ${uiOf("freewill_send")} · final ${uiOf("freewill_final")} · wait ${uiOf("freewill_wait")} · board ${uiOf("freewill_board")} · ${JSON.stringify(card || {}).slice(0, 100)}`);
// 3) 기다리기 — 다 끝났으면 결과 보드를 한 번 띄우라고
const wt = await L.callTool("freewill_wait", { work: sc.work, send: s.structuredContent?.send?.id, timeout_seconds: 20 });
ok("기다리기: 다 끝남 · 완료 2 · 다음은 freewill_board", wt.structuredContent?.all_terminal && /완료 2/.test(wt.content[0].text) && wt.structuredContent?.next?.tool === "freewill_board", wt.content[0].text.split(String.fromCharCode(10))[0]);
const d = await L.callTool("board_data", { work: sc.work, light: true });
const dd = d.structuredContent?.board || d._meta?.["freewill/board"] || d.structuredContent;
const takes = dd?.takes || [];
ok("결과 뒤: 만드는 중 없음 · 그림 2장", takes.filter((t) => t.state === "running").length === 0 && takes.filter((t) => t.thumb).length === 2, takes.map((t) => `${t.cut}:${t.state}`).join(","));
// 4) 멈춤(표 승인) — 보드에 까닭 + '승인 받는 중' 카드(12/5 — 에이전트가 바로 승인받고 다시 보내니 실패가 아님. 10분 넘게 다시 안 보내면 실패)
const s2 = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...jobs, billing: "STOP", jobs: [{ name: "husky", prompt: "a husky" }] }, title: "강아지 시안" });
ok("멈춤: 표 승인 → 바로 부를 도구(freewill_ticket · 요청 번호)", s2.structuredContent?.recovery?.tool === "freewill_ticket" && s2.structuredContent.recovery.args.request === "ab12-cd34-ef56-7890", JSON.stringify(s2.structuredContent?.recovery || {}).slice(0, 120));
ok("멈춤: 결과 글에 까닭 · send.failed", s2.structuredContent?.send?.failed && /표 승인 필요/.test(s2.content[0].text), s2.content[0].text.split("\n").slice(0, 2).join(" | "));
const B2 = await boardOf(s2.structuredContent?.work);
ok("멈춤(표 승인): 보드에 '승인 받는 중' 카드 — 빨간 실패 아님(새 컷 C0030)", (B2?.takes || []).some((t) => t.state === "running" && t.cut === "C0030" && /승인 받는 중/.test(t.wait || "")) && !(B2?.takes || []).some((t) => t.state === "failed" && t.cut === "C0030"), (B2?.takes || []).map((t) => `${t.cut}:${t.state}${t.wait ? `(${t.wait})` : ""}`).join(","));
// 4b) 표 승인 뒤 다시 보냄 — 같은 컷(C0030) 그대로, 옛 '실패' 카드는 빠지고 '만드는 중'만
const s2b = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "husky", prompt: "a husky" }] } });
const t2b = (await boardOf(s2b.structuredContent?.work))?.takes || [];
ok("다시 보냄: 같은 컷 · 옛 실패 카드 없음", t2b.some((t) => t.cut === "C0030" && t.state !== "failed") && !t2b.some((t) => t.state === "failed"), t2b.map((t) => `${t.cut}:${t.state}`).join(","));
await new Promise((r) => setTimeout(r, 3000));
// 5) 앱이 한 작업만 실패
const s3 = await L.callTool("freewill_send", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "pug", prompt: "p" }, { name: "fail_cat", prompt: "c" }] } });
await new Promise((r) => setTimeout(r, 3000));
const d3 = (await L.callTool("board_data", { work: sc.work, light: true })); const t3 = (d3.structuredContent?.board || d3._meta?.["freewill/board"] || d3.structuredContent)?.takes || [];
ok("한 작업 실패: 그 작업만 실패 카드(까닭), 나머지는 그림", t3.some((t) => t.state === "failed" && /안전 필터/.test(t.hint)) && t3.filter((t) => t.thumb).length === 4 && t3.filter((t) => t.state === "failed").length === 1, t3.map((t) => `${t.cut}:${t.state}`).join(","));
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
// 5c) 지난 작업 찾기(freewill_works) · 테이크만 보드(ids) — 12/6 타사 비교 검수
const wk = await L.callTool("freewill_works", {});
const mine = (wk.structuredContent?.works || []).find((w) => path.resolve(w.work) === path.resolve(sc.work));
ok("지난 작업 찾기: 지금 작업이 목록에(결과 수 · 이미지 수 · 지금 대화 표시) · 다음은 freewill_board", !!mine && mine.results >= 4 && mine.images >= 4 && mine.current && wk.structuredContent?.next?.tool === "freewill_board" && !L.TOOLS.find((t) => t.name === "freewill_works")?._meta?.ui,
  `${(wk.content[0].text || "").split(String.fromCharCode(10)).slice(0, 2).join(" | ")}`);
const one = (await boardOf(sc.work))?.takes?.find((t) => t.thumb);
const bi = await L.callTool("freewill_board", { work: sc.work, ids: [one?.id] });
ok("보드 ids: 그 테이크만", (bi._meta?.["freewill/board"]?.takes || []).length === 1 && bi._meta["freewill/board"].takes[0].id === one?.id, `${(bi._meta?.["freewill/board"]?.takes || []).length}개 · ${one?.id}`);
// 5d) 12/6 시나리오 QA — 대화 연결이 새로 붙어도(GPT 대화 이어 하기 · 앱 다시 켜기) 견적 번호로 보낸다 · 대화 폴더(작업 폴더 아님)를 work 로 줘도 보드가 뜬다
const eq2 = (await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "pug", prompt: "a pug" }] } })).structuredContent || {};
const NEWSESS = {}; globalThis.__fwSession = () => NEWSESS;
const sn = await L.callTool("freewill_send", { app: "nanobanana", quote: eq2.quote });
ok("견적 번호: 새 연결(세션 상태 빔)에서도 보냄 — 파일에 남은 견적", !sn.isError && !!sn.structuredContent?.send, (sn.content?.[0]?.text || "").slice(0, 70));
const chatDir = path.join(HOME, "chats", "gpt-1"); fs.mkdirSync(chatDir, { recursive: true });
const bc = await L.callTool("freewill_board", { work: chatDir });
ok("보드: 작업 폴더가 아닌 대화 폴더를 work 로 줘도 오류 없이 최근 작업", !bc.isError && !!bc.structuredContent?.work, (bc.content?.[0]?.text || "").slice(0, 80));
globalThis.__fwSession = undefined;
// 5e) 12/6 GPT 실사용 — 에이전트가 없는 작업 폴더(절대 경로)를 work 로 주면 만들어 쓴다(셸로 만들다 오류 나던 것)
const newWork = path.join(HOME, "chats", "gpt-2", "work", "apple");
const en = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, work: newWork, jobs: [{ name: "apple", prompt: "an apple" }] } });
ok("확인: 없는 작업 폴더(절대 경로)는 만들어 씀 · 카드에 보임", !en.isError && fs.existsSync(newWork) && path.resolve(en.structuredContent?.work || "") === path.resolve(newWork) && /새로 만듦/.test(en.content?.[0]?.text || ""), (en.content?.[0]?.text || "").split("\n")[0]);
// 5f) 12/6 사용자 "무슨 권한이든 당연히 옵션이" — 선택 카드(freewill_choose): 화면 있는 도구 · 카드 데이터 · 턴을 끝내라는 글 · 잘못된 인자는 거절
const ch = await L.callTool("freewill_choose", { message: "사과 1장", questions: [{ title: "이대로 생성할까요?", options: ["생성", "고치기", "취소"], default: "생성" }], note: "고칠 점" });
const chT = L.TOOLS.find((t) => t.name === "freewill_choose");
ok("선택 카드: 카드 데이터 · 화면 코드 · 턴 끝 안내 · 읽기 전용 · 화면 주소", !ch.isError && ch.structuredContent?.choice?.questions?.[0]?.options?.length === 3 && ch.structuredContent.choice.note === "고칠 점" &&
  !!ch._meta?.["freewill/app"]?.js && /턴은 여기서 끝내고/.test(ch.content?.[0]?.text || "") && chT?.annotations?.readOnlyHint === true && !!chT?._meta?.ui?.resourceUri, (ch.content?.[0]?.text || "").slice(0, 60));
const chBad = await L.callTool("freewill_choose", { message: "x", questions: [{ title: "선택지 하나뿐", options: ["예"] }] });
ok("선택 카드: 선택지 2개 미만이면 거절", chBad.isError === true, (chBad.content?.[0]?.text || "").slice(0, 60));
// 5g) 12/8 사용자 "화질이 왜 이래" — 화면이 서버 도구를 못 부르는 호스트(실제 Claude)면 처음부터 큰 그림 · 미리보기를 싣는다(가볍게 아님).
//     화면이 도구를 한 번이라도 부른 대화에서만 가볍게
const S1 = {}; globalThis.__fwSession = () => S1;
const bh1 = await L.callTool("freewill_board", { work: sc.work });
await L.callTool("board_data", { work: sc.work, light: true });   // 화면이 부른 셈
const bh2 = await L.callTool("freewill_board", { work: sc.work });
globalThis.__fwSession = undefined;
const nThumb = (r) => Object.keys(r._meta?.["freewill/thumbs"] || {}).length;
ok("보드: 화면이 도구를 못 부르는 대화는 큰 그림까지 실음 · 부를 수 있으면 가볍게", !bh1._meta?.["freewill/lazy"] && !!bh2._meta?.["freewill/lazy"] && nThumb(bh1) >= nThumb(bh2), `처음 ${nThumb(bh1)}개(가볍게 ${!!bh1._meta?.["freewill/lazy"]}) · 확인 뒤 ${nThumb(bh2)}개(가볍게 ${!!bh2._meta?.["freewill/lazy"]})`);
// 5h) 12/8 사용자 "셀렉한 게 보드에 나오는 건 진짜 심각 — 셀렉한 건 끝난 거고 새로 요청한 거에서 고르는 것"
//     반영(회차)이 끝나면 다음 보드엔 그 뒤에 새로 나온 것만(고른 것 · 안 고른 것 모두 뺌) · all=true 면 전부
const RW = path.join(HOME, "Documents", "프리윌 작업", "회차 시험");
const sendWait = async (names) => {
  const q = (await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, work: RW, jobs: names.map((n) => ({ name: n, prompt: `a ${n}` })) } })).structuredContent;
  await L.callTool("freewill_send", { app: "nanobanana", quote: q.quote }); await L.callTool("freewill_wait", { work: RW, timeout_seconds: 20 });
};
const boardTakes = async (a = {}) => ((await L.callTool("freewill_board", { work: RW, ...a }))._meta?.["freewill/board"]?.takes || []).filter((t) => t.state !== "running" && t.state !== "failed");
await sendWait(["fox", "owl"]);
const r1 = await boardTakes();
const ap = await L.callTool("freewill_board_apply", { work: RW, text: `[검수 1회차] 1개\n${r1[0].scene} ${r1[0].cut} ${r1[0].take} · OK` });
const r2 = await boardTakes();
await sendWait(["cat"]);
const r3 = await boardTakes(), r3all = await boardTakes({ all: true });
ok("회차: 반영 뒤 보드엔 지난 회차(고른 것 · 안 고른 것) 없음 → 새로 나온 것만 · all 이면 전부",
  r1.length === 2 && !ap.isError && r2.length === 0 && r3.length === 1 && r3[0].scene === "S010" && !r1.some((t) => t.id === r3[0].id) && r3all.length === 3,
  `1회차 ${r1.length} · 반영 뒤 ${r2.length} · 새로 보낸 뒤 ${r3.length}(${r3.map((t) => t.cut).join(",")}) · 전부 ${r3all.length}`);
// 5h2) 12/8 넓은 QA — 비었거나 깨진 결과 파일은 broken 으로(보드가 까만 칸 대신 '파일을 못 읽음')
{
  const tk = (await boardTakes({ all: true }))[0];
  fs.writeFileSync(tk.path, Buffer.alloc(0));
  const after = (await boardTakes({ all: true })).find((t) => t.id === tk.id);
  ok("보드: 비었거나 깨진 파일은 broken(까닭을 보여 줄 수 있게)", !!after?.broken && !(await boardTakes({ all: true })).filter((t) => t.id !== tk.id).some((t) => t.broken), `${tk.cut} ${tk.take} → broken ${after?.broken}`);
}
// 5h3) 12/8 사용자 "1080p 면 그거 원본으로 보드에서 봐야지" — 화면이 서버를 못 부르는 대화(Claude)는 첫 결과에 원본을 싣는다(크게 보기 자리를 원본으로)
{
  const S2 = {}; globalThis.__fwSession = () => S2;
  const ob = await L.callTool("freewill_board", { work: RW, all: true });
  globalThis.__fwSession = undefined;
  const meta = ob._meta || {}, origs = meta["freewill/originals"] || [], tk = (meta["freewill/board"]?.takes || []).find((t) => origs.includes(t.id) && t.large);
  const u = tk ? meta["freewill/thumbs"]?.[tk.large] || "" : "";
  ok("보드: 원본을 첫 결과에 실음(크게 보기 자리 = 원본 파일 그대로)", origs.length > 0 && /^data:image\/png;base64,/.test(u), `원본 ${origs.length}개 · ${u.slice(0, 24)}`);
}
// 5h4) 12/8 실측 — Claude 는 16MB 가 넘는 도구 응답을 못 읽는다(보드 자체가 안 뜸): 아주 큰 원본(약 20MB)이 섞여도 응답은 16MB 아래
{
  const zlib = await import("node:zlib"), crypto = await import("node:crypto");
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const W2 = 2600, H2 = 2600, raw = crypto.randomBytes((W2 * 3 + 1) * H2); for (let y = 0; y < H2; y++) raw[y * (W2 * 3 + 1)] = 0;
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W2, 0); ih.writeUInt32BE(H2, 4); ih[8] = 8; ih[9] = 2;
  const big = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw, { level: 1 })), chunk("IEND", Buffer.alloc(0))]);
  const dir = path.join(RW, "02_images", "S010", "C0090"); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "FW_S010_C0090_I001.png"), big);
  const tsv = path.join(RW, "05_prompts", "review", "목록.tsv");
  fs.appendFileSync(tsv, ["02_images/S010/C0090", "FW_S010_C0090_I001.png", "big", "A", "m", "", "", "", "S010", "C0090", "", "", "4K", new Date().toISOString(), "", ""].join("\t") + "\n");
  const S3 = {}; globalThis.__fwSession = () => S3;
  const rb = await L.callTool("freewill_board", { work: RW, all: true });
  globalThis.__fwSession = undefined;
  const mb = JSON.stringify(rb).length / 1048576, biggest = Math.max(0, ...Object.values({ ...(rb._meta?.["freewill/thumbs"] || {}), ...(rb._meta?.["freewill/previews"] || {}) }).map((x) => x.length)) / 1048576;
  ok("보드: 아주 큰 원본(약 20MB)이 섞여도 응답은 16MB 아래(Claude 한도)", mb < 16 && biggest < 12, `원본 파일 ${(big.length / 1048576).toFixed(1)}MB · 응답 ${mb.toFixed(1)}MB · 가장 큰 칸 ${biggest.toFixed(1)}MB`);
}
// 5i) 12/8 요구 대장 R8 — 앱이 오래 걸려도(55초) 보내기는 40초 안에 돌아온다(Claude 는 한 번 부름에 60초에서 끊는다) · 아직 만드는 중이면 다음은 기다리기
{
  const q = (await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { ...jobs, jobs: [{ name: "slow-dog", prompt: "a slow dog" }] } })).structuredContent;
  const t0 = Date.now(); const sl = await L.callTool("freewill_send", { app: "nanobanana", quote: q.quote }); const ms = Date.now() - t0;
  ok("보내기: 앱이 오래 걸려도 40초 안에 돌아옴 · 아직 만드는 중 → 다음은 기다리기", ms < 40000 && /아직 만드는 중/.test(sl.content?.[0]?.text || "") && sl.structuredContent?.next?.tool === "freewill_wait",
    `${Math.round(ms / 1000)}초 · ${(sl.content?.[0]?.text || "").slice(0, 40)}`);
}
// 6) 다른 대화(세션)는 다른 기본 폴더 — 옛 서버(대화마다 프로세스)에선 프로세스가 따로라 저절로, 공유 서버는 세션 상태(autoWork)
ok("작업 폴더 이름에 날짜", /\d{4}-\d{2}-\d{2}_강아지 시안$/.test(sc.work));
process.chdir(os.tmpdir()); try { fs.rmSync(HOME, { recursive: true, force: true }); fs.rmSync(TMP_, { recursive: true, force: true }); } catch {}
process.exit(0);
