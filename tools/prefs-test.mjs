// 취향 저장(freewill_prefs) · 모델 추천 1순위 자동 시험(12/6 타사 비교 검수 7 · 8번) — 가짜 홈 · 가짜 보내기 · 가짜 앱 읽기로 logic.mjs 를 직접 부른다.
// 진짜 앱 · 진짜 사용자 폴더 · 커넥터를 건드리지 않는다.   node tools/prefs-test.mjs
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-prefs-fx-"));
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "fw-prefs-home-")); fs.mkdirSync(path.join(HOME, "Documents"));
// 가짜 보내기 — dry-run 이면 jobs 파일을 그대로 읽어 확인 카드 흉내만(돈 · 앱 없음)
const FAKE_SEND = path.join(TMP, "fake-send.mjs");
fs.writeFileSync(FAKE_SEND, "import fs from 'node:fs'; const f = process.argv[2]; const j = JSON.parse(fs.readFileSync(f, 'utf8'));\n" +
  // 앱이 업데이트된 흉내 — 새 설명서 본문(긴 글)을 찍고 멈춘다(send-to-seedance 와 같은 모양)
  "if (j.manual === 'old') { console.log('──── 새 설명서 ────\\n' + '### 다른 모델 사양 조각\\n'.repeat(3000) + '새 설명서 버전: 26.12.2502-new\\n이 설명서로 설정·확인 카드를 다시 정리해 사용자에게 보여 주고, jobs.json 의 \"manual\" 을 위 버전으로 바꿔 다시 보낼 것.'); console.error('멈춤: 앱이 업데이트됐다'); process.exit(1); }\n" +
  "console.log('확인 카드(가짜) — 모델 ' + (j.defaults?.model || '(앱 설정)') + ' · 형식 ' + (j.defaults?.output_format || '-')); process.exit(0);\n");
// 가짜 앱 읽기 — 순서를 일부러 섞어 둔다(서버가 등급 · rank 로 골라야 한다)
const FAKE_APPS = path.join(TMP, "fake-apps.mjs");
fs.writeFileSync(FAKE_APPS, "console.log(JSON.stringify({ apps: { nanobanana: { running: true, version: 'x' }, seedance: { running: true, version: 'y', manualVersion: '26.12.2502-new', notes: ['둘 곳은 send-to-seedance --choices 명단으로 묻는다'] } }, models: [\n" +
  "  { app: 'nanobanana', kind: 'image', id: 'img-other', name: 'Other', tier: 'other', rank: 1 },\n" +
  "  { app: 'nanobanana', kind: 'image', id: 'img-sota-2', name: 'Sota Two', tier: 'sota', rank: 2 },\n" +
  "  { app: 'nanobanana', kind: 'image', id: 'img-sota-1', name: 'Sota One', tier: 'sota', rank: 1 },\n" +
  "  { app: 'seedance', kind: 'video', id: 'dreamina-seedance-2-5-260628', name: 'Seedance 2.5', tier: 'sota', rank: 1 },\n" +
  "  { app: 'seedance', kind: 'video', id: 'dreamina-seedance-2-0-260128', name: 'Seedance 2.0', tier: 'recommended', rank: 2 } ] }));\n");
process.env.USERPROFILE = HOME; process.env.HOME = HOME;
const ROOT = path.join(REPO, "board-app");
globalThis.__fwFile = (rel) => (rel.startsWith("scripts/send-to-") ? FAKE_SEND : rel === "scripts/read-local-apps.mjs" ? FAKE_APPS : path.join(ROOT, rel));
process.chdir(HOME);
const L = await import(pathToFileURL(path.join(ROOT, "board", "logic.mjs")).href);
let bad = 0; const ok = (name, c, note = "") => { if (!c) bad++; console.log(`${c ? "✓" : "✗"} ${name}${note ? " — " + note : ""}`); };
const T = (r) => r.content?.[0]?.text || "";
const jobsOf = (sc) => JSON.parse(fs.readFileSync(sc.file, "utf8"));

// 7) 취향 저장
const p0 = await L.callTool("freewill_prefs", {});
ok("취향: 처음엔 비어 있음", p0.structuredContent && !Object.keys(p0.structuredContent.prefs || {}).length && !p0.structuredContent.saved, T(p0).split("\n")[0]);
ok("취향: 둘 자리는 절대 경로만", (await L.callTool("freewill_prefs", { set: { workRoot: "상대경로" } })).isError);
ok("취향: 출력 형식은 mov · mp4 만", (await L.callTool("freewill_prefs", { set: { videoFormat: "avi" } })).isError);
const ROOTDIR = path.join(TMP, "우리 작업");
const p1 = await L.callTool("freewill_prefs", { set: { workRoot: ROOTDIR, videoFormat: "mp4" } });
ok("취향: 저장 · 폴더 만듦 · 파일에 남음", p1.structuredContent?.saved && p1.structuredContent.prefs.workRoot === path.resolve(ROOTDIR) && p1.structuredContent.prefs.videoFormat === "mp4" && fs.existsSync(ROOTDIR) &&
  JSON.parse(fs.readFileSync(path.join(HOME, ".freewill-studio", "board", "prefs.json"), "utf8")).videoFormat === "mp4", JSON.stringify(p1.structuredContent?.prefs || {}));
const pr = await L.callTool("freewill_prefs", { set: { review: false, book: true } }), mineF = path.join(HOME, ".freewill-studio", "settings.json"), mine = fs.existsSync(mineF) ? JSON.parse(fs.readFileSync(mineF, "utf8")) : {};
ok("취향: 검수 화면 · 프롬프트 북 답도 이 도구로 남김(make-review 와 같은 사용자 설정)", !pr.isError && pr.structuredContent?.saved && mine.review === false && mine.book === true && pr.structuredContent.prefs.videoFormat === "mp4" && pr.structuredContent.prefs.review === false && pr.structuredContent.prefs.book === true, `${T(pr).split("\n").slice(-2).join(" · ")} · ${JSON.stringify(mine)}`);
ok("취향: 검수 화면은 true · false 만", (await L.callTool("freewill_prefs", { set: { review: "가끔" } })).isError);
const ap = await L.callTool("freewill_apps", {});
ok("취향: 1단계(freewill_apps) 결과에 실림 — 다시 안 묻게", ap.structuredContent?.prefs?.workRoot === path.resolve(ROOTDIR) && /다시 묻지 않는다/.test(ap.structuredContent?.prefsNote || ""), JSON.stringify(ap.structuredContent?.prefs || {}));

// 8) 모델 자동 + 7) 둘 자리 적용
const e1 = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { jobs: [{ name: "fox", prompt: "a fox" }] }, title: "여우 시안" });
const s1 = e1.structuredContent || {};
ok("모델 자동: 말 안 하면 추천 1순위(등급 sota → 낮은 rank)로 채움 · 카드에 보임", jobsOf(s1).defaults?.model === "img-sota-1" && (s1.filled || []).some((x) => /Sota One\(추천 1순위/.test(x)) && /img-sota-1/.test(T(e1)), (s1.filled || [])[0]);
ok("취향 적용: 새 작업 폴더가 저장된 둘 자리에", s1.work && path.resolve(s1.work).startsWith(path.resolve(ROOTDIR)) && /여우 시안$/.test(s1.work), s1.work);
const e2 = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { defaults: { model: "img-other" }, jobs: [{ name: "owl", prompt: "an owl" }] } });
ok("모델 자동: 말한 모델은 절대 안 바꿈", jobsOf(e2.structuredContent).defaults.model === "img-other" && !(e2.structuredContent.filled || []).some((x) => /추천 1순위/.test(x)));
const e3 = await L.callTool("freewill_estimate", { app: "nanobanana", jobs: { jobs: [{ name: "cat", prompt: "a cat", model: "img-sota-2" }] } });
ok("모델 자동: 작업에 모델이 있으면 안 채움", !jobsOf(e3.structuredContent).defaults?.model && jobsOf(e3.structuredContent).jobs[0].model === "img-sota-2");
const v1 = await L.callTool("freewill_estimate", { app: "seedance", jobs: { jobs: [{ name: "run", prompt: "running" }] } });
const vj = jobsOf(v1.structuredContent);
ok("영상: 모델 자동(시댄스 2.5) + 출력 형식은 저장된 취향(mp4)", vj.defaults.model === "dreamina-seedance-2-5-260628" && vj.defaults.output_format === "mp4" && (v1.structuredContent.filled || []).some((x) => /출력 형식 mp4\(저장된 취향\)/.test(x)), JSON.stringify(vj.defaults));
const v2 = await L.callTool("freewill_estimate", { app: "seedance", jobs: { defaults: { model: "dreamina-seedance-2-0-260128" }, jobs: [{ name: "walk", prompt: "walking" }] } });
ok("영상: 2.5 가 아니면 출력 형식을 안 채움", !jobsOf(v2.structuredContent).defaults.output_format);
const v3 = await L.callTool("freewill_estimate", { app: "seedance", jobs: { defaults: { model: "dreamina-seedance-2-5-260628", output_format: "mov" }, jobs: [{ name: "jump", prompt: "jumping" }] } });
ok("영상: 말한 출력 형식은 안 바꿈", jobsOf(v3.structuredContent).defaults.output_format === "mov");

// 9) 설명서 — 버전 하나 때문에 앱 설명서(2만 6천 자)를 통째로 받지 않게(12/25 실사용 검수, 요구 R45)
ok("설명서: 버전을 안 적으면 지금 앱 것으로 채움", vj.manual === "26.12.2502-new", String(vj.manual));
const m1 = await L.callTool("freewill_estimate", { app: "seedance", jobs: { manual: "26.12.2502-mine", defaults: { model: "dreamina-seedance-2-5-260628", output_format: "mov" }, jobs: [{ name: "sit", prompt: "sitting" }] } });
ok("설명서: 적은 버전은 안 바꿈", jobsOf(m1.structuredContent).manual === "26.12.2502-mine");
const m2 = await L.callTool("freewill_estimate", { app: "seedance", jobs: { manual: "old", defaults: { model: "dreamina-seedance-2-5-260628", output_format: "mov" }, jobs: [{ name: "lie", prompt: "lying" }] } });
ok("설명서: 앱이 업데이트됐으면 새 버전과 할 일만 — 설명서 조각이 안 섞임", /^확인에서 멈춤/.test(T(m2)) && /앱이 업데이트됐다/.test(T(m2)) && /26\.12\.2502-new/.test(T(m2)) && /freewill_models\(model\)/.test(T(m2)) && !/사양 조각/.test(T(m2)) && T(m2).length < 3000, `${T(m2).length}자`);
const nt = (await L.callTool("freewill_apps", {})).structuredContent?.apps?.seedance?.notes || [];
ok("앱 상태: 할 일이 도구 이름으로 나옴(명령줄 옵션 아님)", nt.length === 1 && nt[0].includes('freewill_billing(app="seedance", action="list")') && !/--/.test(nt[0]), nt[0]);

// 지난 작업 찾기가 저장된 둘 자리도 본다 · 에셋(01_assets)에 든 결과도 이미지 · 영상으로 센다(12/6 실물: 인물 시트 163개가 이미지 0)
const AW = path.join(ROOTDIR, "에셋 작업"); fs.mkdirSync(path.join(AW, "05_prompts", "review"), { recursive: true });
fs.writeFileSync(path.join(AW, "05_prompts", "review", "목록.tsv"), "폴더\t파일\t작업\n01_assets/character\tA_sheet.png\tsheet\n01_assets/reference\tB_move.mov\tmove\n02_images/S010/C0010\tC_I001.jpg\tshot\n");
const wk = await L.callTool("freewill_works", {});
const aw = (wk.structuredContent?.works || []).find((w) => path.resolve(w.work) === path.resolve(AW));
ok("지난 작업 찾기: 저장된 둘 자리의 작업도 나옴", (wk.structuredContent?.works || []).some((w) => path.resolve(w.work) === path.resolve(s1.work)), T(wk).split("\n").slice(0, 2).join(" | "));
ok("지난 작업 찾기: 에셋 폴더 결과도 이미지 · 영상으로 셈(확장자)", aw && aw.results === 3 && aw.images === 2 && aw.videos === 1, aw ? `결과 ${aw.results} · 이미지 ${aw.images} · 영상 ${aw.videos}` : "없음");

// 지우기 — 다시 묻게
const p2 = await L.callTool("freewill_prefs", { clear: ["workRoot", "videoFormat"] });
ok("취향: 지우면 다시 묻는 상태로", p2.structuredContent?.saved && !Object.keys(p2.structuredContent.prefs || {}).length, T(p2).split("\n").slice(1).join(" | "));
ok("주석: 취향 · 지난 작업 찾기는 화면 없음 · 지우는 도구 아님", ["freewill_prefs", "freewill_works"].every((n) => { const t = L.TOOLS.find((x) => x.name === n); return t && !t._meta?.ui && t.annotations && t.annotations.destructiveHint !== true; }));

console.log(`\n${bad ? `✗ ${bad}개 실패` : "✓ 모두 통과"}`);
process.chdir(os.tmpdir()); try { fs.rmSync(HOME, { recursive: true, force: true }); fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
process.exit(bad ? 1 : 0);
