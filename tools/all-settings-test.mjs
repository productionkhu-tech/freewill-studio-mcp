// 모든 모델 · 모드 · 설정 — 앱이 거절하거나 말없이 바꿔 보내는 값을 확인 카드 전에 멈추는지(요구 R36, 12/25 앱 코드 전수 대조에서 나온 틈).
//   node tools/all-settings-test.mjs
// 가짜 시댄스 앱(설명서 · 상태 · 프로젝트 목록만 답함)에 send-to-seedance.mjs --dry-run. 진짜 앱 · 돈 · 사용자 폴더 · 사용 기록은 안 건드린다(R16).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-allset-"));
const out = [], ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 1500).replace(/\n/g, "\n    ")}`}`);
const json = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

// 앱 설명서(26.12.21) 꼴 그대로 — 모드별 레퍼런스 한도 · 오디오만 되는지 · 형식 · Omni 작업
const VERSION = "26.12.2101-test";
const mode = (id, image, video, audio, x = {}) => ({ id, name: id, refs: { image, video, audio }, ratioLocked: false, durationLocked: false, returnLastFrame: false, ...x });
const model = (id, provider, x) => ({ id, name: id, provider, guide: null, needsGrant: false, duration: { min: 4, max: 15, auto: false }, resolutions: ["720p", "1080p"], fourKNeedsGrant: false,
  defaults: { resolution: "720p", ratio: "16:9", duration: 5 }, draft: null, outputFormats: [], audioOnly: false, tasks: null, notes: [], modes: [mode("text_to_video", 0, 0, 0), mode("multimodal_reference", 9, 3, 3)], ...x });
const FMT = [{ id: "mov", label: "mov", isDefault: true }, { id: "mp4", label: "mp4", isDefault: false }];
const SD25 = "dreamina-seedance-2-5-260628", SD20 = "dreamina-seedance-2-0-260128", HW = "happywan-prime", MM = "MiniMax-H3", K3 = "kling-3.0", KO = "kling-3.0-omni", OM = "gemini-omni-1.2-flash";
const MODELS = [
  model(SD25, "byteplus", { audioOnly: true, outputFormats: FMT, duration: { min: 4, max: 30, auto: true }, draft: { defaultOn: true, resolution: "480p", final: "1080p", finals: ["1080p"] } }),
  model(SD20, "byteplus", {}), model(HW, "alibaba", { outputFormats: FMT, resolutions: ["720p", "1080p", "4k"], duration: { min: 2, max: 45, auto: true } }),
  model(MM, "minimax", { resolutions: ["768p", "2k"], refTotalMax: 12 }), model(K3, "kling", { modes: [mode("text_to_video", 0, 0, 0)] }),
  model(KO, "kling", { refTotalMax: 8, modes: [mode("multimodal_reference", 7, 1, 0), mode("edit_video", 7, 1, 0, { ratioLocked: true, durationLocked: true })] }),
  model(OM, "gemini", { duration: { min: 3, max: 15, auto: false }, modes: [], tasks: [["text_to_video", 0, 0], ["image_to_video", 2, 0], ["reference_to_video", 10, 3], ["edit", 0, 1], ["extend", 0, 1]].map(([id, image, video]) => ({ id, name: id, refs: { image, video, audio: 0 } })) }),
];
const KEYS = ["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format", "audio_mode", "dynamic_range", "multi_shot"];
const manual = { app: "seedance", appVersion: "26.12.2101", version: VERSION, features: [], ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] }, outputCount: { min: 1, max: 3 }, settings: Object.fromEntries(KEYS.map((k) => [k, k])), models: MODELS };
const ids = MODELS.map((m) => m.id), send = (res, code, b) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(b)); };
let posted = 0;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/api/agent/manual") return send(res, 200, { ok: true, version: VERSION, manual, text: "# 가짜 설명서" });
  if (u.pathname === "/api/agent/status") return send(res, 200, { ok: true, screenAlive: true, project: "시험", billing: "시험 코드", allowedModels: ids, fourK: true, fourK25: true, generating: 0, billingReady: true, composer: true, pending: 0, features: [], manualVersion: VERSION, manualStale: false });
  if (req.method === "POST" && u.pathname === "/api/agent/commands") { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const { command } = JSON.parse(b || "{}");
    send(res, 200, { ok: true, id: "c1", status: "done", result: command === "projects.list" ? { projects: [{ id: "p1", name: "시험", group: "", billing: { name: "시험 코드", id: "b1" }, allowedModels: ids, fourK: true, fourK25: true, current: true, shown: true }] }
      : command === "collections.list" ? { collections: [{ name: "시험 인물", boundTo: ["시험"], elements: [{ name: "Mina", kind: "character", description: "front view", images: 1 }] }] } : command === "cards.list" ? { cards: [] } : {} }); }); return; }
  if (u.pathname === "/api/agent/jobs") posted++;
  send(res, 404, { error: "없음" });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const HOME = path.join(TMP, "home"), T2 = path.join(TMP, "temp"); fs.mkdirSync(HOME); fs.mkdirSync(T2);
const models = json(path.join(GEN, "models.json")), catalog = path.join(TMP, "c.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: models.models, pricing: json(path.join(GEN, "official", "pricing.json")).models }));
let n = 0;
const dry = (jobs) => new Promise((done) => {
  const f = path.join(TMP, `j${++n}.json`); fs.writeFileSync(f, JSON.stringify({ manual: VERSION, project: "시험", billing: "시험 코드", defaults: { user_format: true }, jobs }));
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-seedance.mjs"), f, "--dry-run"], { env: { ...process.env, FREEWILL_SD_URL: `http://127.0.0.1:${server.address().port}`,
    USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "A"), LOCALAPPDATA: path.join(HOME, "L"), TEMP: T2, TMP: T2, TMPDIR: T2, FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog } });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c)); const t = setTimeout(() => p.kill(), 60000); p.on("close", () => { clearTimeout(t); done(o); });
});
const EXT = { image: "png", video: "mp4", audio: "mp3" }, NAME = { image: "Image", video: "Video", audio: "Audio" };
const R = (c) => Object.entries(c).flatMap(([k, m]) => Array.from({ length: m }, (_, i) => { const p = path.join(TMP, `${k}${i + 1}.${EXT[k]}`); fs.writeFileSync(p, `${k}${i}`); return { path: p, why: "시험용 — 빛만, 다른 것은 가져오지 않는다" }; }));
const tags = (c) => Object.entries(c).flatMap(([k, m]) => Array.from({ length: m }, (_, i) => `[${NAME[k]} ${i + 1}] is only a light reference, keep nothing else from it.`)).join(" ");
const job = (name, id, set = {}, refs = null, text = "") => ({ name, model: id, ...(id === OM ? { omniTask: "text_to_video" } : { mode: "text_to_video", generate_audio: false }), ratio: "16:9", resolution: MODELS.find((m) => m.id === id).resolutions[0], duration: 5, output_count: 1,
  ...(MODELS.find((m) => m.id === id).outputFormats.length ? { output_format: id === HW ? "mp4" : "mov" } : {}), ...(id === SD25 ? { draft: false } : {}), prompt_language: "en",
  prompt: `${/edit/.test(set.mode || "") ? "Edit [Video 1]. " : ""}A quiet street at dawn, take ${name}. ${refs && !["image_to_video", "edit", "extend"].includes(set.omniTask) ? tags(refs) : ""} ${text} Keep everything else unchanged. No subtitles. No background music.`, ...(refs ? { refs: R(refs) } : {}), ...set });
const REF = { mode: "multimodal_reference" }, has = (t, name, re) => new RegExp(`- ${name}: [^\\n]*${re.source}`).test(t), clean = (t, name) => !new RegExp(`- ${name}: `).test(t.slice(t.indexOf("고칠 것")));

const [a, b, good, el] = await Promise.all([
  dry([job("wide", K3, { ratio: "21:9" }), job("owide", KO, { ...REF, ratio: "4:3" }, { image: 1 }), job("hdr3", K3, { dynamic_range: "hdr", resolution: "1080p" }), job("five", KO, REF, { image: 5, video: 1 }), job("empty", KO, REF),
    job("ms", SD20, { multi_shot: true }), job("am", HW, { audio_mode: "native" }), job("oam", OM, { audio_mode: "off" }), job("sdr", SD20, { dynamic_range: "sdr" })]),
  dry([job("aud", SD20, REF, { audio: 1 }), job("audmm", MM, REF, { audio: 2 }), job("emptymm", MM, REF), job("nofirst", OM, { omniTask: "image_to_video" }), job("noimg", OM, { omniTask: "reference_to_video" }, { video: 1 }),
    job("long2", OM, { omniTask: "image_to_video", duration: 11 }, { image: 2 }), job("vid2", OM, { omniTask: "reference_to_video", duration: 12 }, { image: 1, video: 2 }), job("ext", OM, { omniTask: "extend", duration: 15 }, { video: 1 })]),
  dry([job("k916", K3, { ratio: "9:16" }), job("four", KO, REF, { image: 4, video: 1 }), job("aud25", SD25, REF, { audio: 1 }), job("mix", SD20, REF, { image: 1, audio: 1 }), job("hw", HW, { dynamic_range: "hdr", resolution: "4k" }),
    job("o10", OM, { omniTask: "image_to_video", duration: 10 }, { image: 2 }), job("ov", OM, { omniTask: "reference_to_video", duration: 12 }, { image: 1, video: 1 }), job("oext", OM, { omniTask: "extend", duration: 10 }, { video: 1 }),
    job("name", MM, REF, null, "@{Mina} walks in."), job("oname", OM, { omniTask: "reference_to_video" }, null, "@{Mina} walks in.")]),
  dry([job("lost", KO, REF, null, "@{Nobody} walks in."), job("olost", OM, { omniTask: "edit" }, { video: 1 }, "@{Mina} walks in.")]),
]);
ok(has(a, "wide", /클링 3\.0 비율은 16:9 · 9:16 · 1:1 뿐이다\(지금 21:9\)/) && has(a, "owide", /지금 4:3/), "클링 3.0: 앱이 말없이 16:9 로 바꾸는 비율은 보내기 전 멈춤", a);
ok(has(a, "hdr3", /HDR 칸\(dynamic_range\)이 없다/) && has(a, "five", /영상이 있으면 사진 4장까지/) && has(a, "empty", /레퍼런스가 없다/), "클링 3.0: HDR 칸 없음 · 영상과 함께면 사진 4장 · 빈 레퍼런스 모드", a);
ok(has(a, "ms", /multi_shot 는 클링에만/) && has(a, "am", /audio_mode 는 클링에만/) && has(a, "oam", /audio_mode 는 클링에만/) && has(a, "sdr", /dynamic_range 칸이 없다/), "그 모델에 없는 칸(audio_mode · multi_shot · dynamic_range)은 보내기 전 멈춤", a);
ok(has(b, "aud", /오디오만으로는 못 만든다/) && has(b, "audmm", /오디오만으로는 못 만든다/) && has(b, "emptymm", /레퍼런스가 없다/), "오디오만 레퍼런스가 안 되는 모델 · MiniMax 빈 레퍼런스 모드는 보내기 전 멈춤", b);
ok(has(b, "nofirst", /Image 레퍼런스가 1개 필요/) && has(b, "noimg", /Image 레퍼런스가 1개 필요/) && has(b, "long2", /두 장이면 10초까지/) && has(b, "vid2", /참조 영상은 1개까지/) && has(b, "ext", /3~10초를 덧붙인다/), "Omni 1.2: 시작 그림 · 참조 그림 · 10초 규칙 · 연장 길이는 보내기 전 멈춤", b);
ok(!/멈춤|고칠 것/.test(good) && /보낼 예정/.test(good), "되는 조합은 그대로 통과(클링 9:16 · 영상+사진 4장 · 2.5 오디오만 · Prime 4K HDR · Omni 10초 · 엘리먼트만 있는 레퍼런스)", good);
ok(has(el, "lost", /@\{Nobody\} 가 "시험" 에 연결된 컬렉션에 없다/) && has(el, "olost", /Omni 에선 레퍼런스→영상/), "엘리먼트: 클링 · MiniMax · Omni 도 이름이 컬렉션에 있는지 · 되는 모드인지 미리 봄", el);

// 두 앱의 모델이 추천표 · 공식 값 · 쓰는 법으로 이어지는지 — 앱 표가 바뀌면 이 목록도(12/25 두 앱 최신 코드)
const NB = "flux-3.1-image gemini-2.5-flash-image gemini-3-pro-image gemini-3.1-flash-image gemini-3.1-flash-lite-image gemini-nano-banana-2.1 gemini-nano-banana-3 gpt-image-2 gpt-image-2.5-flare gpt-image-2.5-sunburst gpt-image-2.6-flare gpt-image-2.6-sunburst ideogram-4-6 muse-image-2.0 recraftv4_1 recraftv4_1_pro recraftv4_1_pro_vector recraftv4_1_vector seedream-4-5-251128 seedream-5-0-flash-260915 seedream-5-0-pro-260628 seedream-5-5-261028".split(" ");
const SD = [...ids, "happywan", "MiniMax-H3-Highspeed", "dreamina-seedance-2-6-261215", "dreamina-seedance-2-5-flash-261115", "dreamina-seedance-2-0-fast-260128", "dreamina-seedance-2-0-mini-260615"];
const price = json(path.join(GEN, "official", "pricing.json")).models, missing = [...NB, ...SD].filter((id) => !models.models[id] || !price[id]);
ok(!missing.length, "두 앱의 모델 35개가 모두 추천표 · 공식 값에 있음", missing.join(", "));
ok(posted === 0, "앱에 보낸 것 0건(dry-run)");
server.close(); fs.rmSync(TMP, { recursive: true, force: true });
console.log(out.join("\n")); const bad = out.filter((l) => l.startsWith("✗")).length; console.log(`\n${out.length - bad}/${out.length}`); process.exit(bad ? 1 : 0);
