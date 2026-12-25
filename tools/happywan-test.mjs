// 해피완(HappyWan · 알리바바) 연결 시험(12/8) — 요구 대장 R21.
//   node tools/happywan-test.mjs
// 1) 저장소: 추천표 · 공식 가이드 동기화 · 사내 쓰는 법이 "기본은 시댄스 초안, 해피완은 장점이 필요한 곳에" 대로인지
// 2) 보내기 점검: 가짜 시댄스 앱(설명서 · 상태 · 프로젝트 목록만 답함)에 send-to-seedance.mjs --dry-run 을 돌린다.
//    진짜 앱 · 돈 · 사용자 폴더 · 사용 기록은 안 건드린다(가짜 집 · 가짜 임시 폴더).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const TMP = path.join(os.tmpdir(), `fw-happywan-${process.pid}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const out = []; const ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 900).replace(/\n/g, "\n    ")}`}`);
const read = (p) => fs.readFileSync(p, "utf8").replace(/\r/g, "");

// ------------------------------------------------------------------ 1) 저장소
const models = JSON.parse(read(path.join(GEN, "models.json")));
const tierN = (t) => ({ sota: 0, recommended: 1, other: 2 })[t] ?? 3;
const video = Object.entries(models.models).filter(([, m]) => m.kind === "video").sort(([, a], [, b]) => tierN(a.tier) - tierN(b.tier) || (a.rank ?? 99) - (b.rank ?? 99));
ok(/seedance/.test(video[0]?.[0] || "") && ["happywan", "happywan-prime"].every((id) => models.models[id] && models.models[id].tier !== "sota"),
  "추천: 영상 기본 1순위는 시댄스(해피완 아님)", JSON.stringify(video.slice(0, 3).map(([id, m]) => [id, m.tier, m.rank])));
ok(models.rules.some((r) => /HappyWan 계열/.test(r) && /기본 추천이 아니다/.test(r) && /45초/.test(r) && /화이트박스/.test(r) && /allowedModels/.test(r)),
  "추천: 해피완은 시댄스로 안 되는 것에만(규칙 한 줄)");

// "계열 SOTA — 모델 추천은 이것부터" 줄: 앱 목록에서 해피완이 먼저 와도 시댄스가 앞(동기화 표 · read-local-apps 같은 규칙)
const { sotaParts } = await import(new URL(`file:///${path.join(REPO, "sync", "app-tables.js").replace(/\\/g, "/")}`).href);
const fam = sotaParts(["happywan", "happywan-prime", "dreamina-seedance-2-5-260628", "dreamina-seedance-2-5-flash-261115", "gemini-omni-1.2-flash"]);
const rla = read(path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"));
ok(/^Seedance /.test(fam[0]) && /^HappyWan `happywan`\(빠른 것 `happywan-prime`\)$/.test(fam.at(-1)) && /const LATER = new Set\(\["HappyWan"[^\]]*\]\)/.test(rla) && /\.sort\(\(\[a\], \[b\]\) => LATER\.has\(a\) - LATER\.has\(b\)\)/.test(rla),
  "추천: 계열 SOTA 줄에서 해피완은 시댄스 뒤(빠른 것 = Prime)", fam.join(" · "));

const sources = JSON.parse(read(path.join(REPO, "sync", "sources.json")));
const pe = sources.tracked.find((t) => t.skill === "happywan-pe-en");
const versions = read(path.join(GEN, "official", "VERSIONS.md"));
ok(pe && pe.families.includes("happywan") && ["happywan", "happywan-prime"].every((m) => pe.models.includes(m)) &&
  /^\| `happywan` \| `official:happywan-pe-en` \|/m.test(versions) && fs.existsSync(path.join(GEN, "official", "happywan-pe-en", "SKILL.md")),
  "공식 가이드: happywan 모델에 happywan-pe-en 연결");
// 필터는 실제로 영어판만 골라야 한다(12/8 검토 — JSON 의 "\b" 가 백스페이스로 저장돼 아무것도 못 고르던 것)
const hwWatch = sources.watch.find((w) => /happywan\.cn/.test(w.source));
const hwRe = hwWatch ? new RegExp(hwWatch.filter || ".", "i") : null;
ok(hwWatch && hwWatch.type === "well-known" && hwWatch.adopt === true && hwRe.test("happywan-xyz-en Write prompts") && !hwRe.test("happywan-xyz 为 HappyWan") &&
  sources.tracked.some((t) => t.skill === "happywan-clay-render-en" && !(t.families || []).length),
  "동기화: 해피완 공식 목록 감시 · 화이트박스 스킬은 모델에 안 붙임");
const sp = read(path.join(GEN, "references", "seedance-prompting.md"));
const sec = sp.slice(sp.indexOf("## 13."));
ok(sp.includes("## 13.") && ["[Overview]", "[Reference assets]", "[Overall direction]", "[Shot plan]"].every((h) => sec.includes(h)) && /official:happywan-pe-en/.test(sec),
  "사내 쓰는 법: 해피완 절(공식 4단 틀)");

// ------------------------------------------------------------------ 2) 가짜 시댄스 앱
const VERSION = "26.12.801-test";
const mode = (id, image, vid, aud, extra = {}) => ({ id, name: id, refs: { image, video: vid, audio: aud }, ratioLocked: false, durationLocked: false, returnLastFrame: true, ...extra });
const sdModes = [mode("text_to_video", 0, 0, 0), mode("image_to_video_first", 1, 0, 0, { ratioLocked: true }), mode("image_to_video_first_last", 2, 0, 0, { ratioLocked: true, returnLastFrame: false }),
  mode("multimodal_reference", 30, 10, 10), mode("edit_video", 30, 10, 10, { ratioLocked: true, durationLocked: true }), mode("extend_video", 30, 10, 10, { ratioLocked: true })];
const hwModes = [mode("text_to_video", 0, 0, 0), mode("image_to_video_first", 1, 0, 0), mode("image_to_video_first_last", 2, 0, 0, { returnLastFrame: false }),
  mode("multimodal_reference", 50, 10, 10), mode("edit_video", 50, 10, 10, { ratioLocked: true, durationLocked: true }), mode("extend_video", 0, 10, 0, { ratioLocked: true })];
const fmt = (first) => [{ id: first, label: first, isDefault: true }, { id: first === "mov" ? "mp4" : "mov", label: "", isDefault: false }];
const sd25 = { id: "dreamina-seedance-2-5-260628", name: "Seedance 2.5", provider: "byteplus", guide: "sd25-pe", needsGrant: true, duration: { min: 4, max: 30, auto: true },
  resolutions: ["480p", "720p", "1080p", "4k"], fourKNeedsGrant: true, defaults: { resolution: "720p", ratio: "16:9", duration: 5 },
  draft: { defaultOn: true, resolution: "480p", final: "1080p", finals: ["1080p", "4k"] }, outputFormats: fmt("mov"), modes: sdModes, tasks: null, notes: [] };
const sd20 = { ...sd25, id: "dreamina-seedance-2-0-260128", name: "Seedance 2.0", guide: "sd2-pe", needsGrant: false, duration: { min: 4, max: 15, auto: true }, fourKNeedsGrant: false, draft: null, outputFormats: [],
  modes: sdModes.map((o) => ({ ...o, refs: o.id === "multimodal_reference" ? { image: 9, video: 3, audio: 3 } : o.refs })) };
const hw = (id, name, resolutions = ["480p", "720p", "1080p"]) => ({ id, name, provider: "alibaba", guide: null, needsGrant: false, duration: { min: 2, max: 45, auto: true }, resolutions,
  fourKNeedsGrant: false, defaults: { resolution: "720p", ratio: "16:9", duration: 5 }, draft: null, outputFormats: fmt("mp4"), modes: hwModes, tasks: null, notes: [] });
const FEATURES = ["send-any-project", "agent_model_defaults", "asset_refs", "wait_reason", "card_flags"];
const manual = { app: "seedance", appVersion: "26.12.801", version: VERSION, features: FEATURES, ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] },
  outputCount: { min: 1, max: 3 }, settings: Object.fromEntries(["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format", "dynamic_range"].map((k) => [k, k])),
  // Prime 은 4K(앱 26.12.2001~ — 설명서 JSON 엔 formats4k · hdr4k · ratios4k 칸이 아직 없고 설명 글로만: 스크립트가 알리바바 4K 규칙으로 본다)
  models: [hw("happywan", "HappyWan"), hw("happywan-prime", "HappyWan Prime", ["480p", "720p", "1080p", "4k"]), sd25, sd20] };
let ALLOWED = ["happywan", "happywan-prime", sd25.id, sd20.id];
const project = () => ({ id: "p1", name: "시험", group: "", billing: { name: "시험 코드", id: "b1" }, allowedModels: ALLOWED, fourK: true, fourK25: false, current: true, shown: true });
const json = (res, code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "GET" && u.pathname === "/api/agent/manual") return json(res, 200, { ok: true, version: VERSION, manual, text: "# 가짜 설명서" });
  if (req.method === "GET" && u.pathname === "/api/agent/status") return json(res, 200, { ok: true, screenAlive: true, project: "시험", billing: "시험 코드", allowedModels: ALLOWED,
    fourK: true, fourK25: false, generating: 0, billingReady: true, composer: true, pending: 0, features: FEATURES, manualVersion: VERSION, manualStale: false });
  if (req.method === "POST" && u.pathname === "/api/agent/commands") {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
      const { command } = JSON.parse(b || "{}");
      const result = command === "projects.list" ? { projects: [project()] } : command === "collections.list" ? { collections: [] } : command === "cards.list" ? { cards: [] } : {};
      json(res, 200, { ok: true, id: "c1", status: "done", result });
    });
    return;
  }
  if (req.method === "POST" && u.pathname === "/api/agent/jobs") return json(res, 500, { error: "시험 서버는 보내기를 받지 않는다" });   // dry-run 만 — 혹시 나가면 실패로 드러나게
  json(res, 404, { error: "없음" });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const SD = `http://127.0.0.1:${server.address().port}`;
const HOME = path.join(TMP, "home"); fs.mkdirSync(HOME, { recursive: true });
const FAKE_TEMP = path.join(TMP, "temp"); fs.mkdirSync(FAKE_TEMP, { recursive: true });
let n = 0;
const dry = (jobs, defaults = {}, env = {}) => new Promise((done) => {
  const f = path.join(TMP, `jobs_${++n}.json`);
  fs.writeFileSync(f, JSON.stringify({ manual: VERSION, project: "시험", billing: "시험 코드", defaults, jobs }, null, 2));
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-seedance.mjs"), f, "--dry-run"], {
    env: { ...process.env, FREEWILL_SD_URL: SD, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "AppData"), TEMP: FAKE_TEMP, TMP: FAKE_TEMP, TMPDIR: FAKE_TEMP,
      FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: "", ...env },   // 도구 서버 표시 없이 — 표(사용 기록) 받기로 커넥터에 닿지 않게(R16)
  });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c));
  const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(o); });
});
const SETTINGS = { ratio: "16:9", resolution: "720p", output_count: 1, generate_audio: true };
const sdJob = (extra = {}) => ({ name: "sd", model: sd25.id, mode: "text_to_video", draft: true, output_format: "mov", duration: 10, ...SETTINGS,
  prompt: "SCENE CONTEXT\nA florist sets a wooden sign outside her shop after the rain.\n\nACTION\nShe sets the sign down and lets go.\n\nFINAL FRAME\nThe sign stands on the wet pavement. No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.", ...extra });
const hwJob = (extra = {}) => ({ name: "hw", model: "happywan", mode: "text_to_video", output_format: "mp4", duration: 40, ...SETTINGS,
  prompt: "[Overview]\nAfter the rain, a florist puts her sign outside and looks up as the shop opens.\n\n[Overall direction]\nOutside a flower shop after the rain. Soft daylight on the wet pavement; water drips from the eaves.\n\n[Shot plan]\nShot 1 (0–20 s). In a medium shot she sets the wooden sign outside. At 12.5 s she lets go; the sign wobbles once and settles.\nShot 2 (20–40 s). Cut to a medium close-up as she looks up at the brightening sky.", ...extra });
const HINT = /HappyWan 계열\(happywan\)이면 된다/;

// 시댄스 길이 넘침 — 과금 코드에 해피완이 있으면 안내, 없으면 안내 없음
let t = await dry([sdJob({ duration: 40 })]);
const withHw = /길이는 4~30초/.test(t) && HINT.test(t);
ALLOWED = [sd25.id, sd20.id];
const t2 = await dry([sdJob({ duration: 40 })]);
ALLOWED = ["happywan", "happywan-prime", sd25.id, sd20.id];
ok(withHw && /길이는 4~30초/.test(t2) && !HINT.test(t2), "점검: 시댄스 길이 넘침 → 해피완 안내(과금 코드에 있을 때만)", `${t}\n----\n${t2}`);

// 시댄스 안에서 되면 시댄스를 먼저(2.0 의 20초 → 2.5), BytePlus 에셋 ID 작업엔 해피완을 권하지 않는다
const t20 = await dry([sdJob({ model: sd20.id, duration: 20, draft: undefined, output_format: undefined })]);
const tAsset = await dry([sdJob({ duration: 40, mode: "multimodal_reference", refs: [{ asset: "asset-20260410114236-8cdfz", type: "image", why: "her face only" }],
  prompt: `ACTIVE REFERENCES\n[Image 1] the florist: face only.\n\n${sdJob().prompt}` })]);
ok(/길이는 4~15초/.test(t20) && /시댄스 Seedance 2\.5\(dreamina-seedance-2-5-260628\)면 된다/.test(t20) && !HINT.test(t20) && /길이는 4~30초/.test(tAsset) && !HINT.test(tAsset),
  "점검: 시댄스 안에서 되면 시댄스를 먼저 · 에셋 ID 작업엔 해피완 안 권함", `${t20}\n----\n${tAsset}`);
// 회귀: 멀쩡한 시댄스 작업은 그대로 카드까지
t = await dry([sdJob()]);
ok(/1\. sd · model=dreamina-seedance-2-5-260628/.test(t) && !/멈춤/.test(t) && !HINT.test(t), "점검: 시댄스 작업은 그대로(회귀)", t);

// 시댄스 레퍼런스 수 넘침(그림 31장) — 해피완은 50장까지
const imgs = Array.from({ length: 31 }, (_, i) => { const p = path.join(TMP, `ref_${i + 1}.png`); fs.writeFileSync(p, Buffer.from("89504e470d0a1a0a", "hex")); return { path: p, why: `prop ${i + 1} look only` }; });
t = await dry([sdJob({ mode: "multimodal_reference", refs: imgs, prompt: `ACTIVE REFERENCES\n${imgs.map((_, i) => `[Image ${i + 1}] prop ${i + 1}: shape and material only.`).join("\n")}\n\n${sdJob().prompt}` })]);
ok(/Image 레퍼런스 30개까지다\(지금 31개\)/.test(t) && HINT.test(t), "점검: 시댄스 레퍼런스 수 넘침 → 해피완 안내", t);

// 해피완 작업 — 시댄스 전용 점검(소수 초 등)이 안 걸리고, 소리 + 마지막 프레임이 그대로, 카드에 '초안 없음'
t = await dry([hwJob({ return_last_frame: true })]);
ok(!/소수 초/.test(t) && !/마지막 프레임을 켜면 무음/.test(t) && /generate_audio=true/.test(t) && /return_last_frame=true/.test(t) && /초안=없음\(바로 최종\)/.test(t) && !/길이는 2~45초/.test(t),
  "점검: 해피완엔 소수 초 · 시댄스 점검 안 걸림 · 소리+마지막 프레임 그대로", t);

// 해피완은 마지막 프레임을 켜도 소리를 정해야 한다(시댄스처럼 저절로 무음이 아님)
t = await dry([hwJob({ return_last_frame: true, generate_audio: undefined })]);
ok(/소리를 낼지/.test(t), "점검: 해피완 + 마지막 프레임이어도 소리를 적게 함", t);

// 해피완 연장 — 방향이 없으면 고칠 것, 방향이 있으면 통과("steps backward" 같은 말은 방향이 아니다)
const vid = path.join(TMP, "src.mp4"); fs.writeFileSync(vid, Buffer.alloc(64));
const ext = (prompt) => dry([hwJob({ mode: "extend_video", duration: 10, refs: [{ path: vid, why: "the clip to extend" }], prompt })]);
const tNoDir = await ext("[Reference assets]\n[Video 1] is the source clip.\n\n[Shot plan]\nShe steps backward and waves.");
const tDir = await ext("[Reference assets]\n[Video 1] is the source clip.\n\n[Shot plan]\nContinue the action after the end of [Video 1]: she steps back and waves.");
ok(/연장인데 방향이 없다 — 끝 뒤면 'Continue/.test(tNoDir) && !/연장인데 방향이 없다/.test(tDir), "점검: 해피완 편집 · 연장 문장(방향 없는 연장은 멈춤)", `${tNoDir}\n----\n${tDir}`);

// 해피완 + BytePlus 에셋 ID — 보내기 전에 멈춤
t = await dry([hwJob({ mode: "multimodal_reference", refs: [{ asset: "asset-20260410114236-8cdfz", type: "image", why: "her face only" }], prompt: "[Reference assets]\n[Image 1] supplies the florist's face throughout.\n\n[Shot plan]\nShe sets the sign outside." })]);
ok(/HappyWan 은 BytePlus 에셋 ID 레퍼런스를 받지 않는다/.test(t), "점검: 해피완에 BytePlus 에셋 ID → 보내기 전 멈춤", t);

// 공식 달러 값 — 알리바바 모델 스튜디오 문서(지역 표)에서 읽고, 확인 카드에 예상 값이 나온다
const { parseAlibaba } = await import(new URL(`file:///${path.join(REPO, "sync", "pricing.mjs").replace(/\\/g, "/")}`).href);
const row = (k, r, v) => `<tr><td>Video ${k} (Output Resolution ${r})</td><td>${v}</td><td>Per second</td></tr>`;
const page = `<h3>Singapore</h3><p>Deployment scope: International</p><table>${row("Input", "720P", "0.084")}${row("Generation", "720P", "0.14")}</table>` +
  `<h3>Japan (Tokyo)</h3><table>${row("Generation", "720P", "0.127199")}</table>`;
const parsed = parseAlibaba(page, "happywan-prime", "Singapore")["happywan-prime"];
const pricing = JSON.parse(read(path.join(GEN, "official", "pricing.json")));
const catalog = path.join(TMP, "catalog.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: models.models, pricing: pricing.models }));
t = await dry([hwJob()], {}, { FREEWILL_CATALOG_FILE: catalog });
ok(parsed?.byResolution?.["720p"] === 0.14 && parsed?.inputVideoByResolution?.["720p"] === 0.084 && pricing.models.happywan?.source === "alibaba-happywan" &&
  pricing.models.happywan?.byResolution?.["1080p"] > 0 && pricing.models["happywan-prime"]?.byResolution?.["1080p"] > pricing.models.happywan.byResolution["1080p"] &&
  /예상 값\(공식 달러\): 약 \$\d+\.\d\d \(720p 40초 × 1편\)/.test(t), "값: 해피완 공식 달러 값(모델 스튜디오) · 확인 카드에 예상 값", t);

// 해피완 대사 밀도 — 4초에 영어 30단어면 '확인할 것'
t = await dry([hwJob({ duration: 4, prompt: "[Shot plan]\nShot 1. In a medium close-up she looks up and says, \"We are open for the day, come in out of the rain and take a look at the roses and the tulips we brought in fresh from the market this morning.\"" })]);
ok(/초당 5단어\(공식 상한\)/.test(t), "점검: 해피완 대사가 길이에 비해 많으면 확인할 것", t);

// ---- HappyWan Prime 4K · HDR · DCI(앱 26.12.2001 — 요구 R30). 앱도 어긋난 값을 거절한다(26.12.18~, 그 전엔 조용히 16:9 · SDR · mp4 로 바꿔 보냈다) — 앞 작업이 나간 뒤에 걸리지 않게 보내기 전에 멈춘다
const pJob = (extra = {}) => hwJob({ model: "happywan-prime", duration: 10, ...extra });
const tDci = await dry([pJob({ resolution: "4k", ratio: "DCI" }), pJob({ name: "ref", mode: "multimodal_reference", resolution: "4k", ratio: "DCI",
  refs: [{ path: imgs[0].path, why: "the florist's look only" }], prompt: `[Reference assets]\n[Image 1] supplies the florist's look throughout.\n\n${hwJob().prompt}` })]);
const tDci1080 = await dry([pJob({ resolution: "1080p", ratio: "DCI" })]);
const tDciFirst = await dry([pJob({ mode: "image_to_video_first", resolution: "4k", ratio: "DCI", refs: [{ path: imgs[0].path, role: "first_frame", why: "the opening frame" }] })]);
const tDciSd = await dry([sdJob({ draft: false, resolution: "1080p", ratio: "DCI" })]);
ok(!/멈춤:/.test(tDci) && /ratio=DCI/.test(tDci) && /비율 DCI 는 HappyWan Prime 4K 의 text_to_video · multimodal_reference 에서만 된다/.test(tDci1080) &&
  /비율 DCI 는 HappyWan Prime 4K 의/.test(tDciFirst) && /비율 DCI 는/.test(tDciSd) && /앱도 거절한다/.test(tDci1080),
  "점검: Prime 4K DCI 는 통과 · 다른 데 DCI 는 멈춤(1080p · 첫 프레임 · 시댄스 — 앱도 거절)", `${tDci}\n----\n${tDci1080}\n----\n${tDciFirst}\n----\n${tDciSd}`);

const tHdr = await dry([pJob({ resolution: "4k", dynamic_range: "hdr" })]);
const tHdr1080 = await dry([pJob({ resolution: "1080p", dynamic_range: "hdr" })]);
const tHdrSd = await dry([sdJob({ draft: false, resolution: "1080p", dynamic_range: "hdr" })]);
const tHdrBad = await dry([pJob({ resolution: "4k", dynamic_range: "HDR10" })]);
ok(!/멈춤:/.test(tHdr) && /dynamic_range=hdr/.test(tHdr) && /HDR 은 4K 에서만 된다\(지금 1080p\)/.test(tHdr1080) &&
  /dreamina-seedance-2-5-260628 에는 HDR 이 없다 — dynamic_range 를 뺄 것\(HDR 은 HappyWan Prime 4K 만/.test(tHdrSd) && /dynamic_range 는 sdr\(기본\) · hdr 중 하나다/.test(tHdrBad),
  "점검: HDR 은 Prime 4K 만(4K 아니면 · 다른 모델이면 · 모르는 값이면 멈춤)", `${tHdr}\n----\n${tHdr1080}\n----\n${tHdrSd}\n----\n${tHdrBad}`);

const tMov = await dry([pJob({ resolution: "4k", output_format: "mov" })]);
const tMov1080 = await dry([pJob({ resolution: "1080p", output_format: "mov" })]);
ok(/HappyWan Prime 4K 는 mp4 로만 나온다\(지금 mov\)/.test(tMov) && !/4K 는 mp4 로만/.test(tMov1080),
  "점검: Prime 4K 는 mp4 만(4K mov 는 멈춤 · 1080p mov 는 예전 규칙대로)", `${tMov}\n----\n${tMov1080}`);

// 값 — 알리바바 문서의 「4K」 · 「4K HDR」 줄. HDR 값은 SDR 대신 받는 값이라 예상 값이 더하는 꼴(hdrByResolution)엔 차이를 둔다
const page4k = `<h3>Singapore</h3><table>${row("Input", "1080P", "0.168")}${row("Input", "4K", "0.31")}${row("Input", "4K HDR", "0.31")}${row("Generation", "1080P", "0.28")}` +
  `${row("Generation", "4K", "0.51")}${row("Generation", "4K HDR", "0.59")}</table><h3>Japan (Tokyo)</h3><table>${row("Generation", "4K", "0.466398")}</table>`;
const p4 = parseAlibaba(page4k, "happywan-prime", "Singapore")["happywan-prime"];
const tCost = await dry([pJob({ resolution: "4k", dynamic_range: "hdr" })], {}, { FREEWILL_CATALOG_FILE: catalog });
const pr = pricing.models["happywan-prime"];
const want = pr?.byResolution?.["4k"] > 0 && pr?.hdrByResolution?.["4k"] > 0 ? (pr.byResolution["4k"] + pr.hdrByResolution["4k"]) * 10 : NaN;
ok(p4?.byResolution?.["4k"] === 0.51 && p4?.hdrByResolution?.["4k"] === 0.08 && p4?.inputVideoByResolution?.["4k"] === 0.31 && !("4k hdr" in (p4?.byResolution || {})) &&
  want > 0 && tCost.includes(`약 $${want.toFixed(2)} (4k 10초 × 1편)`) && /HDR 초당 \$0\.0\d+ 포함/.test(tCost),
  "값: Prime 4K · 4K HDR 공식 값(모델 스튜디오 4K · 4K HDR 줄) · 카드에 HDR 포함", `${JSON.stringify(p4)}\n${JSON.stringify(pr)}\n${tCost}`);

// 시댄스 4K 권한이 없으면 — 권한 없이 되는 4K(2.0 → Prime 순, 길이 안)를 같이 알린다
const tNo4k = await dry([sdJob({ draft: false, resolution: "4k", duration: 10 })]);
const tNo4kLong = await dry([sdJob({ draft: false, resolution: "4k", duration: 20 })]);
ok(/4K 권한이 없다/.test(tNo4k) && /Seedance 2\.0\(dreamina-seedance-2-0-260128\) 4K 는 권한 없이 된다/.test(tNo4k) &&
  /4K 권한이 없다/.test(tNo4kLong) && /HappyWan Prime\(happywan-prime\) 4K 는 권한 없이 된다/.test(tNo4kLong) && !/Seedance 2\.0\(dreamina-seedance-2-0-260128\) 4K 는 권한 없이/.test(tNo4kLong),
  "점검: 시댄스 4K 권한 없음 → 권한 없이 되는 4K 안내(2.0 먼저 · 15초 넘으면 Prime)", `${tNo4k}\n----\n${tNo4kLong}`);

// 문서 — 'HappyWan 은 4K 없음' 이라고 쓰지 않는다(Prime 4K · HDR 이 들어왔다)
const docs = [path.join(GEN, "models.json"), path.join(GEN, "references", "app-rules.md"), path.join(GEN, "references", "send-seedance.md"), path.join(GEN, "references", "seedance-prompting.md")].map(read).join("\n");
ok(!/초안 · 4K (없음|가 없)/.test(docs) && /4K HDR/.test(models.models["happywan-prime"].summary) && models.models["happywan-prime"].useFor.includes("4K HDR") &&
  /Prime 4K · HDR\(앱 26\.12\.2001~\)/.test(sec) && /DCI/.test(sec) && models.rules.some((r) => /HappyWan Prime 의 4K 는 권한이 필요 없다/.test(r)),
  "문서: HappyWan 4K 없음이라고 쓰지 않음 · Prime 4K HDR(추천표 · 13절 · 4K 규칙)", "");

// 해상도 기본 1080p mp4(사용자 12/21 — 요구 R31): 해상도를 안 적은 해피완은 멈추고 1080p 를 알린다(앱 시작값 720p 로 흘러가지 않게)
const tHwNoRes = await dry([hwJob({ resolution: undefined }), pJob({ name: "p", resolution: undefined })]);
ok(/hw: resolution 를 안 적었다 — 앱 설정을 따르지 않는다\. 초안이 없어 바로 최종으로 나간다 — 사용자가 해상도를 말하지 않았으면 1080p/.test(tHwNoRes) &&
  /p: resolution 를 안 적었다 — 앱 설정을 따르지 않는다\. 초안이 없어 바로 최종으로 나간다 — 사용자가 해상도를 말하지 않았으면 1080p/.test(tHwNoRes),
  "점검: 해상도 없는 해피완 → 멈추고 1080p 안내(일반 · Prime)", tHwNoRes);
ok(models.rules.some((r) => /HappyWan 계열/.test(r) && /해상도를 따로 말하지 않았으면 1080p · mp4/.test(r)) && /해상도 말 없으면 1080p mp4/.test(models.models.happywan.summary) &&
  /해상도를 따로 말하지 않았으면 1080p · mp4/.test(sec),
  "문서: 해피완 해상도 기본 1080p mp4(추천표 규칙 · 요약 · 13절)", "");

server.close();
console.log(out.join("\n")); console.log(`${out.filter((x) => x.startsWith("✓")).length} / ${out.length}`);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {}
process.exit(out.some((x) => x.startsWith("✗")) ? 1 : 0);
