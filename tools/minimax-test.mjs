// MiniMax(H3 · H3 Highspeed) 연결 시험(12/14) — 요구 대장 R25 · R26.
//   node tools/minimax-test.mjs
// 1) 저장소: 추천표 · 공식 가이드 연결 · 사내 쓰는 법(seedance-prompting 14절) · 값(MiniMax 값표)
// 2) 보내기 점검: 가짜 시댄스 앱(MiniMax 판 설명서 · 상태 · 프로젝트 목록만 답함)에 send-to-seedance.mjs --dry-run.
//    진짜 앱 · 돈 · 사용자 폴더 · 사용 기록은 안 건드린다(가짜 집 · 가짜 임시 폴더 · 표 없음 — 커넥터에 안 닿음, R16).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const TMP = path.join(os.tmpdir(), `fw-minimax-${process.pid}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const out = []; const ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 900).replace(/\n/g, "\n    ")}`}`);
const read = (p) => fs.readFileSync(p, "utf8").replace(/\r/g, "");
const imp = (p) => import(new URL(`file:///${path.join(REPO, p).replace(/\\/g, "/")}`).href);
const H3 = "MiniMax-H3", HS = "MiniMax-H3-Highspeed";

// ------------------------------------------------------------------ 1) 저장소
const models = JSON.parse(read(path.join(GEN, "models.json")));
const tierN = (t) => ({ sota: 0, recommended: 1, other: 2 })[t] ?? 3;
const video = Object.entries(models.models).filter(([, m]) => m.kind === "video").sort(([, a], [, b]) => tierN(a.tier) - tierN(b.tier) || (a.rank ?? 99) - (b.rank ?? 99));
ok(/seedance/.test(video[0]?.[0] || "") && [H3, HS].every((id) => models.models[id]?.app === "seedance" && models.models[id].tier !== "sota") &&
  models.models[H3].useFor.includes("2K") && !models.models[HS].useFor.includes("2K") && /목소리/.test(models.models[H3].useFor.join(" ")),
  "추천: 영상 기본 1순위는 시댄스 · MiniMax 둘은 선택지(2K 는 H3 만)", JSON.stringify(video.slice(0, 3)));
const rule = models.rules.find((r) => /MiniMax 계열/.test(r)) || "";
ok(/기본 추천이 아니다/.test(rule) && /2K/.test(rule) && /목소리/.test(rule) && /Highspeed/.test(rule) && /초안 · 편집 · 연장/.test(rule) && /4~15초 정수/.test(rule) &&
  /768P/.test(rule) && /실측 전/.test(rule) && /adaptive/.test(rule) && /12/.test(rule) && /14절/.test(rule) && /allowedModels/.test(rule),
  "추천: MiniMax 는 장점이 필요할 때만(규칙 한 줄 — 다른 점 · 실측 전 · 14절)", rule);
const { sotaParts } = await imp("sync/app-tables.js");
const fam = sotaParts([H3, HS, "happywan", "happywan-prime", "dreamina-seedance-2-5-260628", "dreamina-seedance-2-5-flash-261115"]);
const rla = read(path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"));
ok(/^Seedance /.test(fam[0]) && fam.some((x) => x === "MiniMax `MiniMax-H3`(빠른 것 `MiniMax-H3-Highspeed`)") && /\["MiniMax", \/\^minimax\/i\]/.test(rla) && /LATER = new Set\(\[[^\]]*"MiniMax"/.test(rla),
  "추천: 계열 SOTA 줄에서 MiniMax 는 시댄스 뒤 · Highspeed = 빠른 것", fam.join(" · "));

// 공식 가이드 — 모델 ID 에 minimax 가 들어가면 두 공식 문서(원문에서 바로 — 라이선스 표시가 없어 저장소에 복사 안 함)
const versions = read(path.join(GEN, "official", "VERSIONS.md"));
const sources = JSON.parse(read(path.join(REPO, "sync", "sources.json")));
const mmDocs = sources.docs.filter((d) => d.vendor === "MiniMax");
ok(/^\| `minimax` \| `official:minimax-video` \|/m.test(versions) && /^\| `minimax` \| `official:minimax-video-prompts` \|/m.test(versions) &&
  mmDocs.length === 2 && mmDocs.every((d) => d.store === false && /platform\.minimax\.io\/docs\/guides\//.test(d.url)) &&
  sources.watch.some((w) => w.source === "MiniMax-AI/skills" && w.adopt === false) && !fs.existsSync(path.join(GEN, "official", "minimax-video")),
  "공식 가이드: MiniMax 모델에 official:minimax-video · minimax-video-prompts 연결(저장소엔 복사 안 함) · 공식 스킬 저장소 감시", JSON.stringify(mmDocs.map((d) => d.name)));
const { extractDoc } = await imp("connector/docs.js");
const FIX = `# Video Generation\n\n## Supported Generation Modes\n\n| Mode | Input |\n| - | - |\n| Text-to-Video | Prompt |\n\n## Features and Code Examples\n\n\`\`\`python theme={null}\nimport requests\n\`\`\`\n\n## Video Generation Results\n\n### Text-to-Video\n\nadd camera motion instructions (e.g., \\[pan], \\[zoom], \\[static])\n`;
const got = extractDoc(FIX, mmDocs.find((d) => d.name === "minimax-video"));
ok(/Text-to-Video \| Prompt/.test(got) && /\[pan\]|\\\[pan\]/.test(got) && !/import requests/.test(got) && !/Features and Code Examples/.test(got),
  "공식 가이드: 모드 · 카메라 표시 절만 뽑고 API 코드는 뺌", got);

// 사내 쓰는 법 — seedance-prompting 14절
const sp = read(path.join(GEN, "references", "seedance-prompting.md"));
const sec = sp.slice(sp.indexOf("## 14. MiniMax"));
ok(sp.includes("**MiniMax(H3 · H3 Highspeed)는 14절**") && sec.length > 2000 && /official:minimax-video-prompts/.test(sec) && /Core story:/.test(sec) && /Voice timbre follows \[Audio 1\]/.test(sec) &&
  /768P 가 시댄스 720p 자리/.test(sec) && /프롬프트 늘리기가 없다/.test(sec) && /실측 전/.test(sec) && /\[pan\]/.test(sec) && /편집 · 연장은 없다/.test(sec) && /7,000자/.test(sec),
  "사내 쓰는 법: MiniMax 절(공식 브리프 모양 · 레퍼런스 역할 · 다른 점 · 실측 전)", sec.slice(0, 300));
ok(/\| 768P · \*\*2K\*\*\(480P 는 앱에서 뺌\) \| 480P · 768P\(2K 없음\) \|/.test(sec) && /H3 768P · 2K, Highspeed 480P · 768P/.test(rule) && /768P · 2K\(480P 없음/.test(models.models[H3].summary) &&
  !/H3 480P · 768P · 2K/.test(read(path.join(GEN, "references", "app-rules.md"))),
  "해상도: H3 는 768P · 2K(480P 뺌), Highspeed 는 480P · 768P — 사용자 12/14", JSON.stringify({ rule: rule.slice(0, 200) }));
const guide = read(path.join(GEN, "GUIDE.md"));
ok(/MiniMax\(H3 · H3 Highspeed\)는 같은 문서 14절/.test(guide) && /MiniMax 는 글→영상 · 첫 프레임 · 첫·끝 · 레퍼런스뿐/.test(guide) && /MiniMax 계열\(MiniMax-H3 · MiniMax-H3-Highspeed/.test(read(path.join(GEN, "references", "app-rules.md"))),
  "지침: 시작 지침 · 앱 규칙에 MiniMax 갈래(14절)");

// 값 — MiniMax 값표(HTML 표를 편 글). 대표 모델만, H3 480P 는 RH 줄, 이미지 5장 무료
const { parseMiniMax } = await imp("sync/pricing.mjs");
const row = (res, a, b, c) => `<tr><td>${res}</td><td>\\$${a}</td><td>\\$${b}</td><td>\\$${c}</td></tr>`;
const PAGE = `### H3 Series Flagship Models<table><tr><td rowSpan="2">**MiniMax-H3**\\\nQuality first.</td>${row("2K", "0.13", "0.13", "0.04")}${row("768P", "0.08", "0.08", "0.04")}` +
  `<tr><td>**MiniMax-H3-Highspeed**\\\nBalances.</td>${row("768P", "0.06", "0.06", "0.03")}${row("480P", "0.04", "0.04", "0.03")}</table>` +
  `* **Image input**: The first **5 images** per task are free; additional images are billed per image.` +
  `### H3 Series Extended Models<table><tr><td>**MiniMax-H3-Max**\\\nFast.</td><td>768P</td><td>T2V</td><td>\\$0.08</td><td>\\$0.143</td><td>\\$0.074</td></tr>` +
  `<tr><td>**MiniMax-H3-RH**\\\nProvider: RunningHub</td><td>480P</td><td>All</td><td>\\$0.038</td><td>\\$0.038</td><td>\\$0.04\\\nfirst 5 free</td></tr></table>`;
const mm = parseMiniMax(PAGE);
ok(mm[H3]?.byResolution?.["2k"] === 0.13 && mm[H3].byResolution["768p"] === 0.08 && mm[H3].byResolution["480p"] === undefined && mm[H3].inputVideoByResolution["2k"] === 0.13 &&
  mm[HS]?.byResolution?.["768p"] === 0.06 && mm[HS].byResolution["2k"] === undefined && mm[H3].freeImages === 5 && mm[H3].refImageUsd === 0.04 && !mm["MiniMax-H3-Max"],
  "값: MiniMax 값표 — 해상도별 초당 · 넣은 영상 · 이미지 5장 무료, 확장 모델 표 · H3 480P(RH 줄)는 안 읽음", JSON.stringify(mm));
const pricing = JSON.parse(read(path.join(GEN, "official", "pricing.json")));
ok(pricing.models[H3]?.source === "minimax" && pricing.models[H3].byResolution["2k"] > pricing.models[H3].byResolution["768p"] && pricing.models[HS]?.byResolution?.["768p"] < pricing.models[H3].byResolution["768p"] &&
  sources.pricing.some((p) => p.vendor === "MiniMax" && /pricing\/overview\.md$/.test(p.url)),
  "값: 공식 값표에 MiniMax 둘(앱 배포 전에도 추천표에 있어 미리)", JSON.stringify({ h3: pricing.models[H3]?.byResolution, hs: pricing.models[HS]?.byResolution }));

// ------------------------------------------------------------------ 2) 가짜 시댄스 앱(MiniMax 판)
const VERSION = "26.12.1401-test";
const mode = (id, image, vid, aud, extra = {}) => ({ id, name: id, refs: { image, video: vid, audio: aud }, ratioLocked: false, durationLocked: false, returnLastFrame: true, ...extra });
const mmModes = [mode("text_to_video", 0, 0, 0, { returnLastFrame: false, noAdaptive: true }), mode("image_to_video_first", 1, 0, 0, { ratioLocked: true, returnLastFrame: false }),
  mode("image_to_video_first_last", 2, 0, 0, { ratioLocked: true, returnLastFrame: false }), mode("multimodal_reference", 9, 3, 3, { returnLastFrame: false })];
const mmModel = (id, name, res) => ({ id, name, provider: "minimax", guide: null, needsGrant: false, duration: { min: 4, max: 15, auto: false }, resolutions: res, fourKNeedsGrant: false,
  defaults: { resolution: "768p", ratio: "16:9", duration: 5 }, draft: null, outputFormats: [], modes: mmModes, refTotalMax: 12, tasks: null, notes: [] });
const sdModes = [mode("text_to_video", 0, 0, 0), mode("image_to_video_first", 1, 0, 0, { ratioLocked: true }), mode("multimodal_reference", 30, 10, 10)];
const sd25 = { id: "dreamina-seedance-2-5-260628", name: "Seedance 2.5", provider: "byteplus", guide: "sd25-pe", needsGrant: true, duration: { min: 4, max: 30, auto: true },
  resolutions: ["480p", "720p", "1080p", "4k"], fourKNeedsGrant: true, defaults: { resolution: "720p", ratio: "16:9", duration: 5 },
  draft: { defaultOn: true, resolution: "480p", final: "1080p", finals: ["1080p", "4k"] }, outputFormats: [{ id: "mov", label: "mov", isDefault: true }, { id: "mp4", label: "", isDefault: false }], modes: sdModes, tasks: null, notes: [] };
const hw = { ...sd25, id: "happywan", name: "HappyWan", provider: "alibaba", guide: null, needsGrant: false, duration: { min: 2, max: 45, auto: true }, resolutions: ["480p", "720p", "1080p"],
  fourKNeedsGrant: false, draft: null, outputFormats: [{ id: "mp4", label: "mp4", isDefault: true }, { id: "mov", label: "", isDefault: false }] };
const FEATURES = ["send-any-project", "agent_model_defaults", "asset_refs", "wait_reason", "card_flags"];
const manual = { app: "seedance", appVersion: "26.12.1401", version: VERSION, features: FEATURES, ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] },
  outputCount: { min: 1, max: 3 }, settings: Object.fromEntries(["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format"].map((k) => [k, k])),
  models: [sd25, hw, mmModel(H3, "MiniMax H3", ["768p", "2k"]), mmModel(HS, "MiniMax H3 Highspeed", ["480p", "768p"])] };
const ALLOWED = [sd25.id, "happywan", H3, HS];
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
const catalog = path.join(TMP, "catalog.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: models.models, pricing: pricing.models }));
let n = 0;
const dry = (jobs, env = {}) => new Promise((done) => {
  const f = path.join(TMP, `jobs_${++n}.json`);
  fs.writeFileSync(f, JSON.stringify({ manual: VERSION, project: "시험", billing: "시험 코드", defaults: {}, jobs }, null, 2));
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-seedance.mjs"), f, "--dry-run"], {
    env: { ...process.env, FREEWILL_SD_URL: SD, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "AppData"), TEMP: FAKE_TEMP, TMP: FAKE_TEMP, TMPDIR: FAKE_TEMP,
      FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog, ...env },
  });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c));
  const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(o); });
});
const PROMPT = "A premium flower-shop film after the rain. Core story: the florist sets a wooden sign on the wet pavement, steps back and smiles as the first customer arrives. " +
  "The camera holds static at eye level, then slowly pushes in on her face. Soft overcast daylight, wet reflections. Sound: light rain, a shop bell.";
const mmJob = (extra = {}) => ({ name: "mm", model: H3, mode: "text_to_video", ratio: "16:9", resolution: "768p", duration: 5, output_count: 1, generate_audio: true, prompt: PROMPT, ...extra });
const files = (kind, k) => Array.from({ length: k }, (_, i) => { const p = path.join(TMP, `${kind}${i + 1}.${kind === "img" ? "png" : kind === "vid" ? "mp4" : "mp3"}`); fs.writeFileSync(p, "x"); return { path: p, why: "시험용 — 인물 얼굴만, 다른 것은 가져오지 않는다" }; });
const STOP = /한 개도 보내지 않았다|고칠 것|멈춤/;

let t = await dry([mmJob(), mmJob({ name: "mm2", model: HS })]);
ok(/1\. mm · model=MiniMax-H3 [^\n]*초안=없음\(바로 최종\)/.test(t) && /예상 값\(공식 달러\): 약 \$0\.40 \(768p 5초 × 1편\)/.test(t) &&
  (t.match(/MiniMax 는 아직 우리 작업으로 실측 전이다/g) || []).length === 1 && !/소수 초|【|SCENE CONTEXT|DECISIVE|output_format/.test(t) && !STOP.test(t),
  "점검: MiniMax 작업은 시댄스 점검 없이 카드까지(초안 없음 · 예상 값 · 실측 전 알림은 한 번)", t);
t = await dry([mmJob({ ratio: "adaptive" })]);
ok(/MiniMax-H3 의 text_to_video 는 비율 adaptive 를 받지 않는다/.test(t), "점검: MiniMax 글→영상 비율 adaptive → 보내기 전 멈춤(설명서 noAdaptive)", t);
t = await dry([mmJob({ mode: "multimodal_reference", ratio: "adaptive", refs: [...files("img", 9), ...files("vid", 3), ...files("aud", 1)],
  prompt: `${PROMPT} [Image 1]: the florist's face. [Video 1]: the camera move to follow. [Audio 1]: voice timbre.` })]);
ok(/MiniMax-H3 레퍼런스는 이미지 · 영상 · 오디오 합쳐 12개까지다\(지금 13개\)/.test(t), "점검: MiniMax 레퍼런스 합계 12개(설명서 refTotalMax)", t);
t = await dry([mmJob({ prompt: `${PROMPT} ${"Soft light falls across the counter. ".repeat(195)}` })]);
ok(/MiniMax 프롬프트는 7,000자까지다/.test(t), "점검: MiniMax 프롬프트 7,000자(앱이 표기를 바꾼 뒤 길이)", t.slice(0, 600));
t = await dry([mmJob({ mode: "multimodal_reference", ratio: "adaptive", refs: [{ asset: "asset://asset-20261214-abc", type: "image", why: "확정 인물 — 얼굴만, 다른 것은 가져오지 않는다" }], prompt: `${PROMPT} [Image 1]: the florist.` })]);
ok(/MiniMax 는 BytePlus 에셋 ID 레퍼런스를 받지 않는다/.test(t), "점검: MiniMax 에 BytePlus 에셋 ID → 보내기 전 멈춤", t);
t = await dry([mmJob({ draft: true }), mmJob({ name: "mm2", duration: -1 }), mmJob({ name: "mm3", model: HS, resolution: "2k" }), mmJob({ name: "mm4", resolution: "480p" })]);
ok(/초안\(draft\)이 없다/.test(t) && /길이는 4~15초이다\(지금 -1\)/.test(t) && /MiniMax-H3-Highspeed 에 안 맞는 resolution 2k/.test(t) && /MiniMax-H3 에 안 맞는 resolution 480p/.test(t),
  "점검: MiniMax 초안 · 길이 -1 · Highspeed 2K · H3 480P → 보내기 전 멈춤", t);
t = await dry([mmJob({ mode: "multimodal_reference", ratio: "adaptive", resolution: "2k", refs: files("img", 7), prompt: `${PROMPT} [Image 1]: the florist's face.` })]);
ok(/예상 값\(공식 달러\): 약 \$0\.73 \(2k 5초 × 1편\) · 그림 5장 넘는 2장 × \$0\.040 포함/.test(t), "값: 카드 예상 값에 그림 5장 넘는 장당 값", t);

// HappyWan 출력 형식(R26) — 사용자 12/13 "mp4 가 기본, mov 는 콕 집었을 때만"(앱 26.12.1301)
const hwJob = (extra = {}) => ({ name: "hw", model: "happywan", mode: "text_to_video", ratio: "16:9", resolution: "720p", duration: 10, output_count: 1, generate_audio: true,
  prompt: "[Overview]\nAfter the rain, a florist puts her sign outside.\n\n[Shot plan]\nShot 1 (0–10 s). In a medium shot she sets the wooden sign outside and looks up.", ...extra });
t = await dry([hwJob()]);
ok(/output_format 를 안 적었다 — 앱 설정을 따르지 않는다\. HappyWan 은 mp4 가 기본/.test(t) && !/mov\(편집용\)가 기본/.test(t), "해피완: 형식을 안 적으면 'mp4 가 기본'으로 묻게(mov 기본 안내 아님)", t);
t = await dry([hwJob({ output_format: "mov" })]);
ok(/HappyWan mov 는 ProRes 4444 편집용 원본이다/.test(t), "해피완: mov 를 적으면 'ProRes 편집 원본 — 콕 집은 게 아니면 mp4' 확인할 것", t);
t = await dry([{ ...hwJob(), name: "sd", model: sd25.id, draft: true, prompt: "SCENE CONTEXT\nA florist sets a sign outside after the rain.\n\nACTION\nShe sets it down.\n\nFINAL FRAME\nThe sign stands on the wet pavement. No dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text." }]);
ok(/mov\(편집용\)가 기본/.test(t) && !/HappyWan 은 mp4 가 기본/.test(t), "시댄스: 형식 안내는 그대로 'mov(편집용)가 기본'(회귀)", t);
const sp13 = sp.slice(sp.indexOf("## 13."), sp.indexOf("## 14."));
ok(/출력 형식은 \*\*mp4\*\*/.test(sp13) && /콕 집어 말했을 때만/.test(sp13) && /HappyWan 은 묻지 않고 \*\*mp4\*\*/.test(guide), "해피완: 지침에 'mp4 · mov 는 콕 집었을 때만'(13절 · 시작 지침)");

server.close();
fs.rmSync(TMP, { recursive: true, force: true });
console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
