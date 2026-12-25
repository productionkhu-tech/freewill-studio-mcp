// 넣는 파일 · 칸 · 표기 점검 — 앱이 못 받거나 말없이 망가뜨리는 것을 확인 카드 전에 멈추거나 알리는지, 되는 것은 그대로 통과하는지.
//   node tools/file-checks-test.mjs
// 가짜 앱 둘(설명서 · 상태 · 목록만 답함)에 send-to-nanobanana.mjs · send-to-seedance.mjs --dry-run, 가짜 설치 폴더에 read-local-apps.mjs.
// 진짜 앱 · 돈 · 사용자 폴더 · 사용 기록은 안 건드린다(R16). 네트워크 없이. 시험 파일은 머리글 바이트만 맞춘 작은 것을 코드로 만든다(ffmpeg 없이).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate"), SCRIPTS = path.join(REPO, "plugins", "freewill-studio", "scripts");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-files-")); process.on("exit", () => fs.rmSync(TMP, { recursive: true, force: true }));
const out = [], ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 2500).replace(/\n/g, "\n    ")}`}`);
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));

// ------------------------------------------------------------------ 시험 파일 만들기
let seq = 0;
const save = (ext, buf, mb = 0) => { const p = path.join(TMP, `f${++seq}.${ext}`); fs.writeFileSync(p, buf); if (mb) fs.truncateSync(p, Math.round(mb * 1048576)); return p; };
const be = (n, len = 4) => { const b = Buffer.alloc(len); b.writeUIntBE(n, 0, len); return b; }, le = (n, len = 4) => { const b = Buffer.alloc(len); b.writeUIntLE(n, 0, len); return b; }, z = (n) => Buffer.alloc(n), cat = (...a) => Buffer.concat(a.map((x) => (typeof x === "string" ? Buffer.from(x, "latin1") : x)));
// EXIF · TIFF 머리 — [태그, 값] 들
const ifd = (tags) => cat("II*\0", le(8), le(tags.length, 2), ...tags.map(([t, v]) => cat(le(t, 2), le(v > 65535 ? 4 : 3, 2), le(1), le(v))), le(0));
const chunk = (type, data) => cat(be(data.length), type, data, z(4));
const PNG = (w, h, { bit = 8, color = 2, turn = 0, moving = false } = {}) => cat(be(0x89504e47), be(0x0d0a1a0a), chunk("IHDR", cat(be(w), be(h), Buffer.from([bit, color, 0, 0, 0]))),
  ...(turn ? [chunk("eXIf", ifd([[0x112, turn]]))] : []), ...(moving ? [chunk("acTL", z(8))] : []), chunk("IDAT", z(16)), chunk("IEND", z(0)));
const JPG = (w, h, { turn = 0, parts = 3 } = {}) => { const ex = turn ? cat("Exif\0\0", ifd([[0x112, turn]])) : null;
  return cat(be(0xffd8, 2), ...(ex ? [be(0xffe1, 2), be(ex.length + 2, 2), ex] : []), be(0xffc0, 2), be(8 + parts * 3, 2), Buffer.from([8]), be(h, 2), be(w, 2), Buffer.from([parts]), z(parts * 3), be(0xffd9, 2), z(16)); };
const WEBP = (w, h, { alpha = false } = {}) => { const d = cat(Buffer.from([alpha ? 16 : 0]), z(3), le(w - 1, 3), le(h - 1, 3)); return cat("RIFF", le(12 + d.length), "WEBP", "VP8X", le(d.length), d, z(16)); };
const GIF = (w, h, frames = 1) => cat("GIF89a", le(w, 2), le(h, 2), z(3), ...Array.from({ length: frames }, () => cat("\x21\xf9\x04", z(5), ",", z(9), z(2))), ";", z(16));
const BMP = (w, h) => cat("BM", z(16), le(w), le(h), z(32)), TIF = (w, h, x = []) => cat(ifd([[256, w], [257, h], ...x]), z(16));
const FTYP = (brand, more = "") => cat(be(16 + more.length), "ftyp", brand, z(4), more, z(32));
const HEIC = FTYP("heic", "mif1heic"), AVIF = FTYP("avif", "avifmif1"), M4A = FTYP("M4A ", "M4A isom"), EBML = (doc) => cat(be(0x1a45dfa3), Buffer.from([0x9f, 0x42, 0x82, 0x84]), doc, z(64));
const PSD = (w, h, mode = 3) => cat("8BPS", be(1, 2), z(6), be(3, 2), be(h), be(w), be(8, 2), be(mode, 2), z(16));
const WAV = (sec) => cat("RIFF", le(36 + sec * 100), "WAVE", "fmt ", le(16), le(1, 2), le(1, 2), le(100), le(100), le(1, 2), le(8, 2), "data", le(sec * 100), z(Math.round(sec * 100)));   // 1초에 100바이트
const MP3 = (sec) => cat("ID3\x03\0\0", Buffer.from([0, 0, 0, 10]), z(10), Buffer.from([0xff, 0xfb, 0x10, 0xc0]), z(Math.round(sec * 4000) - 4));   // 32kbps 고정
const MP3X = (sec) => cat(Buffer.from([0xff, 0xfb, 0x10, 0xc0]), z(32), "Xing", be(1), be(Math.round(sec * 44100 / 1152)), z(400));   // 파일 크기가 아니라 머리의 장 수로 재는 것(VBR)
const box = (t, ...d) => { const b = cat(...d); return cat(be(b.length + 8), t, b); };
const MP4 = (w, h, sec, { fps = 24, codec = "avc1", transfer = 1, turn = false, brand = "isom", tail = false, sound = true } = {}) => {
  const T = 1000, dur = Math.round(sec * T), one = be(65536), m = turn ? [z(4), one, z(4), Buffer.from([0xff, 0xff, 0, 0]), z(20)] : [one, z(12), one, z(16)];
  const trak = (type, body) => box("trak", box("tkhd", z(40), ...m, be(w * 65536), be(h * 65536)), box("mdia", box("mdhd", z(12), be(T), be(dur), z(4)), box("hdlr", z(8), type, z(12)), box("minf", box("stbl", ...body))));
  const moov = box("moov", box("mvhd", z(12), be(T), be(dur), z(80)), ...(sound ? [trak("soun", [box("stsd", z(4), be(1), box("mp4a", z(28)))])] : []),
    trak("vide", [box("stsd", z(4), be(1), box(codec, z(78), box("colr", "nclx", be(1, 2), be(transfer, 2), be(1, 2), z(1)))), box("stsz", z(8), be(Math.round(sec * fps)))]));
  const head = box("ftyp", brand, z(4), "isom"), data = box("mdat", z(200));
  return tail ? cat(head, data, moov) : cat(head, moov, data);
};
const why = "시험용 — 빛만, 다른 것은 가져오지 않는다", ref = (p, x = {}) => ({ path: p, why, ...x });
const im = (w = 1024, h = 1024, x = {}) => ref(save("png", PNG(w, h, x))), jp = (w = 1024, h = 1024, x = {}) => ref(save("jpg", JPG(w, h, x))), vd = (w = 1280, h = 720, s = 5, x = {}) => ref(save("mp4", MP4(w, h, s, x))), au = (s = 5) => ref(save("wav", WAV(s)));
const heavy = (ext, buf, mb) => ref(save(ext, buf, mb));

// ------------------------------------------------------------------ 가짜 앱
const answer = (res, code, b, type = "application/json") => { res.writeHead(code, { "Content-Type": type }); res.end(typeof b === "string" ? b : JSON.stringify(b)); };
const at = (s) => `http://127.0.0.1:${s.address().port}`;
// 아무 번호나 받으면 가끔 fetch 가 막는 번호(6000 · 10080 …)가 걸려 앱이 꺼진 것처럼 보인다 — 닿는 번호가 나올 때까지
const listen = async (fn) => { for (;;) { const s = http.createServer(fn); await new Promise((r) => s.listen(0, "127.0.0.1", r)); try { await (await fetch(at(s))).text(); return s; } catch { s.close(); } } };
const HOME = path.join(TMP, "home"), T2 = path.join(TMP, "temp"), LOCAL = path.join(HOME, "L"); for (const d of [HOME, T2, LOCAL]) fs.mkdirSync(d);
const rec = readJson(path.join(GEN, "models.json")), catalog = path.join(TMP, "catalog.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: rec.rules, recommend: rec.models, pricing: readJson(path.join(GEN, "official", "pricing.json")).models }));
let NB = "", SD = "";
const run = (script, args, more = {}) => new Promise((done) => {
  const p = spawn(process.execPath, [path.join(SCRIPTS, script), ...args], { env: { ...process.env, FREEWILL_NB_URL: NB, FREEWILL_SD_URL: SD, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "A"), LOCALAPPDATA: LOCAL, TEMP: T2, TMP: T2, TMPDIR: T2,
    FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog, ...more } });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c)); const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(o); });
});
const jobFile = (o) => { const f = path.join(TMP, `jobs${++seq}.json`); fs.writeFileSync(f, JSON.stringify(o)); return f; };
// 멈춤 줄은 '고칠 것' 뒤, 알림 줄은 '확인할 것'에 — 같은 이름의 줄을 갈라 본다
const lines = (t, name) => t.split("\n").filter((l) => new RegExp(`(?:^\\s*- ${name}: |확인할 것: ${name} — )`).test(l));
const cutAt = (t) => { const i = t.search(/고칠 것[^\n]*:\n/); return i < 0 ? t.length : i; };
const stops = (t, name) => lines(t.slice(cutAt(t)), name).join("\n"), notes = (t, name) => lines(t.slice(0, cutAt(t)), name).join("\n"), passed = (t) => /보낼 예정/.test(t) && !/고칠 것|멈춤|보내지 않았다/.test(t);
// 한 묶음을 표로 — [이름, 있어야 할 말(없으면 아무 말도 없어야 한다)]
const table = (t, of, rows) => rows.filter(([name, re]) => (re ? !re.test(of(t, name)) : of(t, name))).map(([name, re]) => `${name}: ${re ? `${re} 가 있어야 하는데` : "아무 말도 없어야 하는데"} → ${of(t, name) || "(없음)"}`).join("\n");
const check = (t, of, rows, name) => { const miss = table(t, of, rows); ok(!miss, name, miss && `${miss}\n${t.includes("고칠 것") || t.includes("보낼 예정") ? "" : t}`); };

// ================================================================== 1) 이미지 앱
const GP = "gemini-3-pro-image", G26 = "gpt-image-2.6-sunburst", FX = "flux-3.1-image", RC = "recraftv4_1";
const SPECS = `const MODEL_SPECS = {
  "${GP}": { resolutions: ["1K","2K","4K"], aspects: ["auto","1:1","16:9"], refLimit: 14 },
  "${G26}": { resolutions: ["1K","2K","4K"], qualities: ["low","medium","high","xhigh","max"], showQuality: true, aspects: ["auto","1:1","16:9","custom"], refLimit: 16, showBackground: true, formats: ["png"] },
  "${FX}": { vendor: "bfl", opts: ["grounding"], source: true, custom: { align: 1, min_px: 250000 }, aspects: ["auto","1:1","16:9","custom"], resolutions: ["1K","2K","4K"], showQuality: true, qualities: ["fast","quality"], startResolution: "2K", defaultQuality: "quality", refLimit: 10 },
  "${RC}": { vendor: "recraft", opts: ["colors","background_color","style_match"], aspects: ["auto","1:1","16:9"], resolutions: ["1K"], showQuality: false, refLimit: 10 },
};
const SOTA_MODELS = ["${GP}", "${G26}", "${FX}", "${RC}"];`;
let made = 0;
const nb = await listen((q, a) => {
  const u = new URL(q.url, "http://x").pathname;
  if (u === "/") return answer(a, 200, '<meta name="nb-csrf" content="tok">', "text/html");
  if (u === "/static/app.js") return answer(a, 200, SPECS, "text/javascript");
  if (u === "/api/projects") return answer(a, 200, { projects: [{ pid: "p1", name: "시험탭" }], active: "p1", features: ["agent_pid"], restoring: false });
  if (u === "/api/billing/state") return answer(a, 200, { ok: true, confirmed: true, team_id: "t1", project_id: "pj1" });
  if (u === "/api/billing/catalog") return answer(a, 200, { teams: [{ id: "t1", name: "시험팀" }], projects: [{ id: "pj1", name: "시험프로젝트" }] });
  if (u === "/api/settings") return answer(a, 200, { model: GP, resolution: "1K", aspect: "auto", quality: "medium", count: 1, output_format: "png", openai_bg_transparent: false, vendor_opts: { grounding: "off", magic_prompt: false, colors: [], background_color: "", style_match: "flexible" } });
  if (u === "/api/generate") made++;
  answer(a, 200, {});
});
NB = at(nb); SD = "http://127.0.0.1:1";
const KITCHEN = "A quiet kitchen at dawn, soft window light from the left";
const still = (jobs) => run("send-to-nanobanana.mjs", ["--dry-run", jobFile({ tab: "시험탭", jobs: jobs.map(([name, x]) => ({ name, model: GP, prompt: `${KITCHEN}, take ${name}`, ...x })) })]);
const R1 = (r) => ({ refs: [r] }), named = (ext, buf) => R1(ref(save(ext, buf)));

const [iBad, iKeys, iTags, iGood, iNote] = await Promise.all([
  still([["heic", named("heic", HEIC)], ["heicpng", named("png", HEIC)], ["svg", named("svg", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'))], ["pdf", named("pdf", Buffer.from("%PDF-1.7\n1 0 obj"))], ["pdfjpg", named("jpg", Buffer.from("%PDF-1.7\n1 0 obj"))],
    ["movie", R1(vd())], ["mkv", named("mkv", EBML("matroska"))], ["raw", named("cr2", TIF(6000, 4000))], ["exr", named("exr", z(64))],
    ["turnjpg", R1(jp(3000, 4000, { turn: 6 }))], ["turnpng", R1(im(900, 900, { turn: 8 }))], ["turntif", named("tif", TIF(900, 900, [[0x112, 3]]))],
    ["depth", R1(im(1024, 1024, { bit: 16, color: 0 }))], ["depthtif", named("tif", TIF(900, 900, [[258, 16], [277, 1]]))], ["giant", R1(im(20000, 9000))],
    ["twice", (() => { const p = im(); return { refs: [p, { ...p }] }; })()], ["many", { model: FX, refs: Array.from({ length: 11 }, () => im()) }], ["fine", R1(im())]]),
  still([["ratio", { aspect_ratio: "16:9" }], ["size", { image_size: "2K" }], ["wide", { width: 1024 }], ["num", { n: 2 }], ["fmt", { format: "png" }], ["bg", { model: G26, background: "transparent" }], ["seed", { seed: 7 }], ["neg", { negative_prompt: "blur" }], ["mask", { mask: "m.png" }],
    ["gcolors", { colors: ["#FFFFFF"] }], ["gbg", { openai_bg_transparent: true }], ["fquality", { model: FX, quality: "high" }], ["gsource", { ...R1(im()), resolution: "source" }], ["style", { model: RC, style_match: "precise" }], ["tabonly", { output_dir: "x" }], ["fine", {}]]),
  still([["miss", { ...R1(im()), prompt: `${KITCHEN}. The cup from [Image 2] stands on the table.` }],
    ["over", { refs: Array.from({ length: 14 }, () => im()), prompt: `${KITCHEN}. The cup from [Image 1] stands beside the bowl from [Image 1].` }], ["fine", { ...R1(im()), prompt: `${KITCHEN}. The cup from [Image 1] stands on the table.` }]]),
  still([["png", R1(im())], ["alpha", R1(im(900, 900, { color: 6 }))], ["deep", R1(im(900, 900, { bit: 16, color: 2 }))], ["jpg", R1(jp())], ["upright", R1(jp(3000, 4000, { turn: 1 }))], ["webp", named("webp", WEBP(900, 900))], ["bmp", named("bmp", BMP(900, 900))], ["tif", named("tif", TIF(900, 900, [[258, 8], [277, 3]]))],
    ["avif", named("avif", AVIF)], ["gpt", { model: G26, openai_bg_transparent: true }], ["flux", { model: FX, ...R1(im()), resolution: "source", quality: "fast" }], ["recraft", { model: RC, ...R1(im()), colors: ["#0B3D91"], style_match: "precise" }],
    ["quoted", { ...R1(im()), prompt: `${KITCHEN}. The cup from [Image 1] has the label "[Image 9]" on it.` }]]),
  still([["cmyk", R1(jp(900, 900, { parts: 4 }))], ["cmyktif", named("tif", TIF(900, 900, [[262, 5], [277, 4]]))], ["gif", named("gif", GIF(900, 900, 3))], ["apng", R1(im(900, 900, { moving: true }))], ["heavy", R1(im(9000, 5000))], ["one", named("gif", GIF(900, 900, 1))],
    ["gpttag", { model: G26, ...R1(im()), prompt: `${KITCHEN}. The cup from [Image 1] stands on the table.` }], ["again", { refs: [im(), im()], prompt: `${KITCHEN}. The cup from [Image 1] and the bowl from [Image 2]. The cup from [Image 1] is blue.` }],
    ["mixed", { ...R1(im()), prompt: `${KITCHEN}. The cup from [Image 1]; the first image is the cup.` }], ["word", { model: FX, ...R1(im()), prompt: `${KITCHEN}. The cup from image 3 stands on the table.` }], ["fine", R1(im())]]),
]);
const PNGTO = /파일을 못 읽는다\. PNG 로 바꿔/;
check(iBad, stops, [["heic", /HEIC 파일을 못/], ["svg", /SVG 파일을 못/], ["pdf", /PDF 파일을 못/], ["movie", /영상 파일을 못/], ["mkv", /영상 파일을 못/], ["raw", /RAW · EXR · AI 파일을 못/], ["exr", PNGTO], ["fine"]], "이미지 · 형식: HEIC · SVG · PDF · 영상 · RAW · EXR 은 멈추고 PNG 는 통과");
check(iBad, stops, [["heicpng", /HEIC 파일을 못/], ["pdfjpg", /PDF 파일을 못/]], "이미지 · 형식: 이름만 .png · .jpg 로 바꾼 HEIC · PDF 도 속을 보고 멈춤");
check(iBad, stops, [["turnjpg", /EXIF 6[^\n]*누운 채로/], ["turnpng", /EXIF 8/], ["turntif", /EXIF 3/]], "이미지 · 회전: 회전 표시만 든 JPG · PNG · TIFF 는 멈춤");
check(iBad, stops, [["depth", /16비트 흑백[^\n]*새하얗게/], ["depthtif", /16비트 흑백/], ["giant", /180백만 화소는 앱이 못 연다/]], "이미지 · 16비트 흑백 · 앱이 못 여는 큰 그림은 멈춤");
check(iBad, stops, [["twice", /같은 레퍼런스 파일을 두 번/], ["many", /레퍼런스 10장까지다\(지금 11장\)/]], "이미지 · 같은 파일 두 번 · 장수 한도는 멈춤");
check(iKeys, stops, [["ratio", /"aspect_ratio" 는 앱에 없는 칸이다 — "aspect" 로/], ["size", /"image_size"[^\n]*"resolution" 로/], ["wide", /"width"[^\n]*"custom_w" 로[^\n]*"aspect": "custom"/], ["num", /"n"[^\n]*"count" 로/], ["fmt", /"format"[^\n]*"output_format" 로/], ["bg", /"background"[^\n]*"openai_bg_transparent" 로/],
  ["seed", /"seed" 는 앱에 없는 기능이다 — 뺄 것/], ["neg", /"negative_prompt" 는 앱에 없는 기능/], ["mask", /"mask" 는 앱에 없는 기능/], ["fine"]], "이미지 · 칸: 회사 이름으로 적은 칸은 앱 이름을 알려 주고, 앱에 없는 기능은 빼라고 멈춤");
check(iKeys, stops, [["gcolors", /안 맞는 colors[^\n]*이 모델에는 없는 설정/], ["gbg", /안 맞는 openai_bg_transparent/], ["fquality", /안 맞는 quality high — 고를 수 있는 값: fast, quality/], ["gsource", /안 맞는 resolution source/], ["style", /style_match 는[^\n]*refs 가 없으면/], ["tabonly", /output_dir 는 탭 설정/]], "이미지 · 칸: 그 모델에 없는 칸 · 값은 멈춤");
check(iTags, stops, [["miss", /\[Image 2\] 가 refs\(1장\)에 없다/], ["over", /그림이 15번 들어간다\(refs 14장 · 상한 14\)/], ["fine"]], "이미지 · 표기: 없는 번호 · 되풀이해 상한을 넘으면 멈춤");
ok(passed(iGood), "이미지 · 되는 것: PNG · 투명 · 16비트 컬러 · JPG(똑바로) · WebP · BMP · 8비트 TIFF · AVIF(앱 판에 따라) · 회사마다 전용 칸은 그대로 통과", iGood);
check(iGood, notes, [["png"], ["alpha"], ["deep"], ["upright"], ["webp"], ["bmp"], ["tif"], ["quoted"]], "이미지 · 되는 것: 멀쩡한 파일 · 따옴표 안 글자에는 알림도 없음");
check(iNote, notes, [["cmyk", /CMYK 라 앱에서 색이 바뀐다/], ["cmyktif", /CMYK/], ["gif", /첫 장만 간다/], ["apng", /첫 장만 간다/], ["heavy", /약 45백만 화소/], ["one"], ["fine"]], "이미지 · 알림: CMYK · 움직이는 그림 · 큰 사진은 막지 않고 알림");
check(iNote, notes, [["gpttag", /GPT 는 \[Image N\] 을 글자로 읽는다/], ["again", /그림이 3번 들어간다\(refs 2장/], ["mixed", /순서말\(the first image\)을 섞었다/], ["word", /image 3 가 refs\(1장\)에 없다/]], "이미지 · 알림: GPT 태그 · 되풀이 태그 · 순서말 섞기 · 없는 번호 말");
ok(passed(iNote), "이미지 · 알림만 있는 작업은 막지 않음", iNote);

// ================================================================== 2) 영상 앱
// 설명서 칸 · 한도는 앱(26.12.21)이 내는 꼴 그대로. FLUX · Muse 의 한도는 app-rules '파일 한도'
const VERSION = "26.12.2101-test", SD25 = "dreamina-seedance-2-5-260628", SD20 = "dreamina-seedance-2-0-260128", HW = "happywan-prime", MM = "MiniMax-H3", K3 = "kling-3.0", KO = "kling-3.0-omni", FV = "flux-3.1-video", MV = "muse-video-2.0", OM = "gemini-omni-1.2-flash";
const FILES = { image: { maxMB: 30, minPx: 300, maxPx: 6000 }, video: { maxMB: 200, omniMaxMB: 50, minSec: 2, minPx: 300, maxPx: 6000, ratio: [0.4, 2.5] }, audio: { maxMB: 15, minSec: 2 } };
const mode = (id, image, video, audio, x = {}) => ({ id, name: id, refs: { image, video, audio }, ratioLocked: false, durationLocked: false, returnLastFrame: false, minRefVideoSec: null, ...x }), LOCK = { ratioLocked: true, durationLocked: true };
const t2v = mode("text_to_video", 0, 0, 0), i1 = mode("image_to_video_first", 1, 0, 0), i2 = mode("image_to_video_first_last", 2, 0, 0), multi = (a, b, c) => mode("multimodal_reference", a, b, c), edit = (a, b, c, s) => mode("edit_video", a, b, c, { ...LOCK, minRefVideoSec: s });
const shape = (a, b, ar, c, d, vr, mbs = {}) => ({ image: { minPx: a, maxPx: b, maxRatio: ar, ...(mbs.image ? { maxMB: mbs.image } : {}) }, video: { minPx: c, maxPx: d, maxRatio: vr, ...(mbs.video ? { maxMB: mbs.video } : {}) } }), secs = (n) => ({ video: n, audio: n });
const model = (id, name, provider, x) => ({ id, name, provider, guide: null, needsGrant: false, duration: { min: 4, max: 15, auto: false }, resolutions: ["720p", "1080p"], fourKNeedsGrant: false, defaults: { resolution: "720p", ratio: "16:9", duration: 5 }, draft: null, outputFormats: [], audioOnly: false,
  refSeconds: null, refVideoMaxPx: null, mediaShape: null, tasks: null, extendMaxSourceSec: null, notes: [], modes: [], ...x });
const FMT = [{ id: "mov", label: "mov", isDefault: true }, { id: "mp4", label: "mp4", isDefault: false }];
const MODELS = [
  model(SD25, "Seedance 2.5", "byteplus", { audioOnly: true, outputFormats: FMT, duration: { min: 4, max: 30, auto: true }, draft: { defaultOn: true, resolution: "480p", final: "1080p", finals: ["1080p"] }, refSeconds: secs(30.2), refVideoMaxPx: 4096 * 2160, modes: [t2v, multi(30, 10, 10), edit(30, 10, 10, 4)] }),
  model(SD20, "Seedance 2.0", "byteplus", { duration: { min: 4, max: 15, auto: true }, refSeconds: secs(15.2), refVideoMaxPx: 8295044, modes: [t2v, multi(9, 3, 3), mode("edit_video", 9, 1, 3, { minRefVideoSec: 2 })] }),
  model(HW, "HappyWan Prime", "alibaba", { outputFormats: FMT, duration: { min: 2, max: 45, auto: true }, refSeconds: secs(45), mediaShape: shape(240, 8000, 8, 240, 4096, 8), modes: [t2v, i1, multi(50, 10, 10), edit(50, 10, 10, 2)] }),
  model(MM, "MiniMax H3", "minimax", { resolutions: ["768p", "2k"], refTotalMax: 12, refSeconds: secs(15), mediaShape: shape(256, 5760, 2.5, 256, 5760, 2.5, { video: 50 }), modes: [t2v, i1, multi(9, 3, 3)] }),
  model(K3, "Kling 3.0", "kling", { duration: { min: 3, max: 15, auto: false }, refSeconds: secs(15.2), mediaShape: shape(300, 20000, 2.5, 700, 4553, 2, { video: 200 }), modes: [t2v, { ...i1, ratioLocked: true }] }),
  model(KO, "Kling 3.0 Omni", "kling", { duration: { min: 3, max: 15, auto: false }, refTotalMax: 8, refSeconds: { video: 15.5, audio: 15.2 }, mediaShape: shape(300, 20000, 2.5, 700, 4553, 2, { video: 200 }), modes: [multi(7, 1, 0), edit(7, 1, 0, 3)] }),
  model(FV, "FLUX 3.1 Video", "bfl", { audioOnly: true, duration: { min: 5, max: 20, auto: false }, refTotalMax: 8, refSeconds: secs(20.2), mediaShape: shape(300, 6000, 8, 300, 6000, 4, { image: 20, video: 50 }), modes: [t2v, i1, multi(8, 8, 8), edit(8, 8, 8, 4.5)] }),
  model(MV, "Muse Video 2", "meta", { audioOnly: true, resolutions: ["720p"], duration: { min: 4, max: 30, auto: false }, refSeconds: secs(30.2), mediaShape: shape(16, 16384, 20, 300, 6000, 2.5), modes: [t2v, { ...multi(20, 5, 5), minRefVideoSec: 4 }, edit(20, 1, 5, 4)] }),
  model(OM, "Omni 1.2 Flash", "gemini", { duration: { min: 3, max: 15, auto: false }, modes: null, extendMaxSourceSec: 27, tasks: [["text_to_video", 0, 0], ["image_to_video", 2, 0], ["reference_to_video", 10, 3], ["edit", 0, 1], ["extend", 0, 1]].map(([id, image, video]) => ({ id, name: id, refs: { image, video, audio: 0 } })) }),
];
const KEYS = ["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format", "audio_mode", "dynamic_range", "multi_shot"], IDS = MODELS.map((m) => m.id);
const manual = { app: "seedance", appVersion: "26.12.2101", version: VERSION, features: [], files: FILES, ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] }, outputCount: { min: 1, max: 3 }, settings: Object.fromEntries(KEYS.map((k) => [k, k])), models: MODELS };
let posted = 0;
const sd = await listen((q, a) => {
  const u = new URL(q.url, "http://x").pathname;
  if (u === "/api/agent/manual") return answer(a, 200, { ok: true, version: VERSION, manual, text: "# 가짜 설명서" });
  if (u === "/api/agent/status") return answer(a, 200, { ok: true, screenAlive: true, project: "시험", billing: "시험 코드", allowedModels: IDS, fourK: true, fourK25: true, generating: 0, billingReady: true, composer: true, pending: 0, features: [], manualVersion: VERSION, manualStale: false });
  if (q.method === "POST" && u === "/api/agent/commands") { let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => { const { command } = JSON.parse(b || "{}");
    answer(a, 200, { ok: true, id: "c1", status: "done", result: command === "projects.list" ? { projects: [{ id: "p1", name: "시험", group: "", billing: { name: "시험 코드", id: "b1" }, allowedModels: IDS, fourK: true, fourK25: true, current: true, shown: true }] }
      : command === "collections.list" ? { collections: [{ name: "시험 인물", boundTo: ["시험"], elements: [{ name: "Mina", kind: "character", description: "front view", images: 2 }, { name: "Joon", kind: "character", description: "front view", images: 1 }] }] } : command === "cards.list" ? { cards: [] } : {} }); }); return; }
  if (q.method === "POST" && u === "/api/agent/jobs") posted++;
  answer(a, 404, { error: "없음" });
});
SD = at(sd);
const kindOf = (p) => (/\.(png|jpe?g|webp|gif|bmp|tiff?)$/i.test(p) ? "Image" : /\.(mp4|mov|m4v|webm)$/i.test(p) ? "Video" : /\.(wav|mp3)$/i.test(p) ? "Audio" : "");
const calls = (refs, id) => { const n = {}; return refs.map((r) => { const k = kindOf(r.path); if (!k) return ""; n[k] = (n[k] || 0) + 1; return `${id === MM ? `<${k === "Image" ? "Picture" : k} ${n[k]}>` : `[${k} ${n[k]}]`} is only a light reference, keep nothing else from it.`; }).join(" "); };
const job = (name, id, refs = null, set = {}, text = "") => { const m = MODELS.find((x) => x.id === id), omni = id === OM, md = set.mode || (refs ? "multimodal_reference" : "text_to_video"), task = set.omniTask || (refs ? "reference_to_video" : "text_to_video"), locked = md === "edit_video", tagged = refs && !(omni && task !== "reference_to_video") && !/^image_to/.test(md);
  return { name, model: id, ...(omni ? { omniTask: task } : { mode: md, generate_audio: id === FV || id === MV }), ...(locked && ![SD20].includes(id) ? { ratio: "adaptive" } : { ratio: "16:9" }), ...(locked && [FV, MV].includes(id) ? {} : { duration: locked && m.duration.auto ? -1 : 5 }), resolution: m.resolutions[0], output_count: 1, ...(m.outputFormats.length ? { output_format: id === HW ? "mp4" : "mov" } : {}), ...(m.draft ? { draft: false } : {}), prompt_language: "en",
    prompt: `${locked ? "Edit [Video 1]: change only the coat to red. " : ""}A quiet street at dawn, take ${name}. ${tagged ? calls(refs, id) : ""} ${text} Keep everything else unchanged. No subtitles. No background music.`, ...(refs ? { refs } : {}), ...set }; };
const dry = (jobs) => run("send-to-seedance.mjs", [jobFile({ manual: VERSION, project: "시험", billing: "시험 코드", defaults: { user_format: true }, jobs }), "--dry-run"]);
const E = { mode: "edit_video" }, xs = (n, fn) => Array.from({ length: n }, fn);

// 2-1) 형식 · 이름과 속
const [fExt, fName, fHeic] = await Promise.all([
  dry([job("heic", SD25, [im(), ref(save("heic", HEIC))]), job("avif", SD25, [im(), ref(save("avif", AVIF))]), job("psd", HW, [im(), ref(save("psd", PSD(900, 900)))]), job("mkv", HW, [im(), ref(save("mkv", EBML("matroska")))]), job("avi", SD20, [im(), ref(save("avi", z(64)))]), job("m4a", SD25, [im(), ref(save("m4a", M4A))]), job("flac", MM, [im(), ref(save("flac", cat("fLaC", z(64))))]), job("fine", SD25, [im()])]),
  dry([job("heicjpg", SD25, [ref(save("jpg", HEIC))]), job("avifpng", FV, [ref(save("png", AVIF))]), job("mkvmp4", KO, [im(), ref(save("mp4", EBML("matroska")))]), job("m4amp3", SD25, [im(), ref(save("mp3", M4A))]), job("pngmp4", SD20, [im(), ref(save("mp4", PNG(900, 900)))]), job("aacmp3", MV, [im(), ref(save("mp3", cat(Buffer.from([0xff, 0xf1, 0x50, 0x80]), z(64))))]), job("omniheic", OM, [ref(save("png", HEIC))]),
    job("jpgpng", SD25, [ref(save("png", JPG(900, 900)))]), job("movmp4", HW, [im(), ref(save("mp4", MP4(1280, 720, 5, { brand: "qt  " })))])]),
  dry([job("phone", SD25, [ref(save("heic", HEIC))], {}, "[Image 1] is only a light reference, keep nothing else from it.")]),
]);
check(fExt, stops, [["heic", /\.heic 파일을 받지 않는다\. JPG · PNG 로/], ["avif", /\.avif 파일을 받지 않는다\. JPG · PNG 로/], ["psd", /\.psd 파일을 받지 않는다/], ["mkv", /\.mkv 파일을 받지 않는다\. MP4\(H\.264\)로/], ["avi", /\.avi 파일을 받지 않는다/], ["m4a", /\.m4a 파일을 받지 않는다\. WAV · MP3 로/], ["flac", /\.flac 파일을 받지 않는다/], ["fine"]], "영상 · 형식: HEIC · AVIF · PSD · MKV · AVI · M4A · FLAC 은 바꿀 형식까지 알려 주고 멈춤");
check(fName, stops, [["heicjpg", /이름은 \.jpg 인데 속은 heic 다[^\n]*JPG · PNG 로/], ["avifpng", /이름은 \.png 인데 속은 avif/], ["mkvmp4", /이름은 \.mp4 인데 속은 mkv/], ["m4amp3", /이름은 \.mp3 인데 속은 m4a/], ["pngmp4", /이름은 \.mp4 인데 속은 png/], ["aacmp3", /이름은 \.mp3 인데 속은 aac/], ["omniheic", /속은 heic/], ["jpgpng"], ["movmp4"]], "영상 · 형식: 이름과 속이 다른 파일은 멈춤(되는 형식끼리는 통과)");
ok(/heic/i.test(stops(fHeic, "phone") || fHeic.slice(fHeic.search(/phone: /)).split("\n")[0]), "영상 · 형식: HEIC 한 장을 [Image 1] 로 부른 작업도 HEIC 라서 안 된다고 알려 줌", fHeic);

// 2-2) 용량 · 크기 · 비율 · 길이 — 모델마다
const [sBad, hBad, kBad, oBad] = await Promise.all([
  dry([job("mb", SD25, [heavy("png", PNG(900, 900), 31)]), job("tiny", SD25, [im(299, 900)]), job("large", SD25, [im(6001, 3000)]), job("vmb", SD25, [heavy("mp4", MP4(1280, 720, 5), 201)]), job("strip", SD25, [vd(1800, 700)]), job("tall", SD25, [vd(700, 1800)]), job("px", SD25, [vd(4200, 2160)]), job("small", SD25, [vd(600, 600)]),
    job("short", SD25, [vd(1280, 720, 1.5)]), job("long", SD25, [vd(1280, 720, 31)]), job("sum", SD25, [vd(1280, 720, 16), vd(1280, 720, 15)]), job("blip", SD25, [im(), au(1)]), job("asum", SD25, [im(), au(16), au(15)]), job("amb", SD25, [im(), heavy("wav", WAV(5), 16)]), job("cut", SD25, [vd(1280, 720, 3)], E), job("late", SD25, [vd(1280, 720, 31, { tail: true })]), job("lay", SD25, [vd(1800, 700, 5, { turn: true })]),
    job("px20", SD20, [vd(4096, 2160)]), job("long20", SD20, [vd(1280, 720, 16)]), job("sum20", SD20, [vd(1280, 720, 8), vd(1280, 720, 8)]), job("mp320", SD20, [im(), ref(save("mp3", MP3(16)))]), job("vbr20", SD20, [im(), ref(save("mp3", MP3X(16)))])]),
  dry([job("htiny", HW, [im(239, 900)]), job("hlarge", HW, [im(8001, 4000)]), job("hstrip", HW, [im(4100, 500)]), job("hvpx", HW, [vd(4097, 2160)]), job("hvstrip", HW, [vd(2500, 300)]), job("hlong", HW, [vd(1280, 720, 46)]), job("hsum", HW, [vd(1280, 720, 23), vd(1280, 720, 23)]), job("hshort", HW, [vd(1280, 720, 1)]),
    job("mtiny", MM, [im(255, 600)]), job("mlarge", MM, [im(5761, 3000)]), job("mstrip", MM, [im(1300, 500)]), job("mvmb", MM, [heavy("mp4", MP4(1280, 720, 5), 51)]), job("mlong", MM, [vd(1280, 720, 16)]), job("msum", MM, [vd(1280, 720, 8), vd(1280, 720, 8)]), job("masum", MM, [im(), au(8), au(8)])]),
  dry([job("ktiny", KO, [im(299, 600)]), job("kstrip", KO, [im(1600, 600)]), job("kvside", KO, [vd(1280, 699)]), job("kvstrip", KO, [vd(1500, 720)]), job("klong", KO, [vd(1280, 720, 16)]), job("kcut", KO, [vd(1280, 720, 2.5)], { ...E, duration: 3, audio_mode: "original" }),
    job("fmb", FV, [heavy("png", PNG(900, 900), 21)]), job("fstrip", FV, [im(4900, 600)]), job("fvmb", FV, [heavy("mp4", MP4(1280, 720, 5), 51)]), job("fvstrip", FV, [vd(2500, 600)]), job("flong", FV, [vd(1280, 720, 21)]), job("falong", FV, [im(), au(21)]), job("fcut", FV, [vd(1280, 720, 4)], E),
    job("utiny", MV, [im(15, 200)]), job("ustrip", MV, [im(2100, 100)]), job("uvsmall", MV, [vd(299, 600)]), job("ucut", MV, [vd(1280, 720, 3)], E), job("usum", MV, [vd(1280, 720, 16), vd(1280, 720, 15)])]),
  dry([job("omb", OM, [heavy("png", PNG(900, 900), 21)]), job("ogif", OM, [ref(save("gif", GIF(900, 900)))]), job("obmp", OM, [ref(save("bmp", BMP(900, 900)))]), job("ovmb", OM, [im(), heavy("mp4", MP4(1280, 720, 3), 51)]), job("oedit", OM, [vd(1280, 720, 16)], { omniTask: "edit" }), job("oext", OM, [vd(1280, 720, 28)], { omniTask: "extend" })]),
]);
check(sBad, stops, [["mb", /31MB, Seedance 2\.5 는 30MB 까지/], ["tiny", /299×900[^\n]*한 변 300~6000px/], ["large", /6001×3000[^\n]*한 변 300~6000px/], ["vmb", /201MB[^\n]*200MB 까지/], ["strip", /1800×700[^\n]*2\.5배까지/], ["tall", /700×1800[^\n]*2\.5배까지/], ["lay", /700×1800[^\n]*2\.5배까지/], ["px", /4200×2160[^\n]*화소 합 8,847,360 까지/], ["small", /600×600, 너무 작다/], ["amb", /16MB[^\n]*15MB 까지/]], "시댄스 2.5 · 한도: 용량 · 한 변 · 비율 · 화소 합 · 너무 작은 영상은 멈춤(누운 영상은 보이는 크기로)");
check(sBad, stops, [["short", /1\.5초, 이 모드의 영상은 2초 이상/], ["long", /31초, Seedance 2\.5 는 하나에 30초까지/], ["sum", /영상 합계 31초[^\n]*30초까지/], ["blip", /1초, 소리는 2초 이상/], ["asum", /소리 합계 31초/], ["cut", /3초, 이 모드의 영상은 4초 이상/], ["late", /31초[^\n]*30초까지/]], "시댄스 2.5 · 길이: 짧음 · 김 · 합계 · 편집 원본 4초(길이 정보가 파일 끝에 있어도)");
check(sBad, stops, [["px20", /4096×2160[^\n]*화소 합 8,295,044 까지/], ["long20", /16초, Seedance 2\.0 는 하나에 15초까지/], ["sum20", /영상 합계 16초/], ["mp320", /16초[^\n]*15초까지/], ["vbr20", /16초[^\n]*15초까지/]], "시댄스 2.0 · 한도: 2.5 보다 좁은 화소 합 · 15초(MP3 는 고정 · 가변 둘 다 잼)");
check(hBad, stops, [["htiny", /한 변 240~8000px/], ["hlarge", /한 변 240~8000px/], ["hstrip", /8배까지/], ["hvpx", /한 변 240~4096px/], ["hvstrip", /영상은 긴 변이 짧은 변의 8배까지/], ["hlong", /하나에 45초까지/], ["hsum", /영상 합계 46초/], ["hshort", /2초 이상/]], "HappyWan · 한도: 한 변 · 8배 · 45초 · 합계");
check(hBad, stops, [["mtiny", /한 변 256~5760px/], ["mlarge", /한 변 256~5760px/], ["mstrip", /2\.5배까지/], ["mvmb", /51MB[^\n]*50MB 까지/], ["mlong", /하나에 15초까지/], ["msum", /영상 합계 16초/], ["masum", /소리 합계 16초/]], "MiniMax · 한도: 한 변 · 2.5배 · 영상 50MB · 15초 · 합계");
check(kBad, stops, [["ktiny", /한 변 300~20000px/], ["kstrip", /2\.5배까지/], ["kvside", /한 변 700~4553px/], ["kvstrip", /2배까지/], ["klong", /하나에 15초까지/], ["kcut", /2\.5초, 이 모드의 영상은 3초 이상/]], "클링 3.0 Omni · 한도: 한 변 · 비율 · 길이 · 편집 원본 3초");
check(kBad, stops, [["fmb", /21MB[^\n]*20MB 까지/], ["fstrip", /8배까지/], ["fvmb", /51MB[^\n]*50MB 까지/], ["fvstrip", /4배까지/], ["flong", /하나에 20초까지/], ["falong", /하나에 20초까지/], ["fcut", /4초, 이 모드의 영상은 4\.5초 이상/]], "FLUX · 한도: 그림 20MB · 8배 · 영상 50MB · 4배 · 20초 · 편집 원본");
check(kBad, stops, [["utiny", /한 변 16~16384px/], ["ustrip", /20배까지/], ["uvsmall", /한 변 300~6000px/], ["ucut", /3초, 이 모드의 영상은 4초 이상/], ["usum", /영상 합계 31초/]], "Muse · 한도: 한 변 · 20배 · 편집 원본 4초 · 합계 30초");
check(oBad, stops, [["omb", /21MB[^\n]*20MB 까지/], ["ogif", /Omni 그림은 PNG · JPG · WebP 만/], ["obmp", /Omni 그림은 PNG · JPG · WebP 만/], ["ovmb", /51MB[^\n]*50MB 까지/], ["oedit", /16초[^\n]*15초까지/], ["oext", /28초[^\n]*27초까지/]], "Omni · 한도: 그림 20MB · 형식 · 영상 50MB · 편집 원본 15초 · 연장 원본 27초");

// 2-3) 되는 것은 그대로 — 한도에 딱 맞는 값으로 모델마다
const shot = (n, sec, len = 60) => xs(n, (_, i) => `shot ${i + 1}, ${sec}, ${`The baker lifts tray ${i + 1} and sets it down`.padEnd(len, ".")}`).join("; ") + ";";
const [gA, gB, gC] = await Promise.all([
  dry([job("s25", SD25, [im(300, 700), im(6000, 6000), vd(4096, 2160, 15), vd(1800, 720, 15.2), au(2), ref(save("mp3", MP3(20)))]), job("s25edit", SD25, [vd(1280, 720, 4)], E), job("s25ext", SD25, [ref(save("mov", MP4(1080, 1920, 30.2, { brand: "qt  " })))]), job("s25webm", SD25, [im(), ref(save("webm", EBML("webm")))]), job("s25tif", SD25, [ref(save("tif", TIF(900, 900))), ref(save("bmp", BMP(900, 900))), ref(save("webp", WEBP(900, 900)))]),
    job("s20", SD20, [jp(), vd(3840, 2160, 15.2), au(15)]), job("s20edit", SD20, [vd(1280, 720, 2)], E)]),
  dry([job("hw", HW, [im(240, 1920), im(8000, 1000), vd(300, 300, 20), vd(4096, 2160, 25), au(45)]), job("hw25k", HW, null, { prompt: "A quiet street at dawn. No subtitles. No background music. ".padEnd(25000, "The baker waits. ") }), job("mm", MM, [im(256, 640), im(5760, 2304), vd(1280, 720, 15), au(15)]),
    job("k3", K3, null, { duration: 12, audio_mode: "off", multi_shot: true, prompt: shot(6, 2) }), job("k512", K3, null, { duration: 8, audio_mode: "off", multi_shot: true, prompt: shot(2, 4, 512) }), job("kone", K3, null, { audio_mode: "native", multi_shot: false, prompt: shot(1, 5) }), job("ko", KO, [...xs(4, () => jp(600, 1500)), vd(1400, 700, 15.5)]), job("koel", KO, xs(5, () => im()), {}, "@{Mina} walks in."), job("koedit", KO, [vd(1280, 720, 3)], { ...E, duration: 3, audio_mode: "original" })]),
  dry([job("fv", FV, [im(2400, 300), im(), vd(2400, 600, 20), au(20)]), job("fvedit", FV, [vd(1280, 720, 4.5)], E), job("mv", MV, [im(16, 320), im(16384, 900), vd(1280, 720, 15), vd(720, 1280, 15), au(10)]), job("mvedit", MV, [vd(1280, 720, 4)], E),
    job("om", OM, [im(), jp(), ref(save("webp", WEBP(900, 900))), vd(1280, 720, 3)]), job("ofl", OM, [ref(save("png", PNG(900, 900)), { role: "first_frame" }), ref(save("png", PNG(901, 900)), { role: "last_frame" })], { omniTask: "image_to_video" }), job("oedit", OM, [vd(1280, 720, 15)], { omniTask: "edit", generate_audio: true }), job("oext", OM, [vd(1280, 720, 27)], { omniTask: "extend" })]),
]);
ok(passed(gA), "되는 것: 시댄스 2.5 · 2.0 — 한도에 딱 맞는 크기 · 화소 · 30.2초 · 15.2초 · 편집 4초 · 2초 · MOV · WebM · TIFF 가 그대로 통과", gA);
ok(passed(gB), "되는 것: HappyWan(8배 · 45초 · 25,000자) · MiniMax(15초) · 클링(6컷 · 512자 · 한 컷 · 엘리먼트까지 7장 · 15.5초)이 그대로 통과", gB);
ok(passed(gC), "되는 것: FLUX(8배 · 20초) · Muse(16px · 합계 30초) · Omni(첫+끝 그림 · 편집 15초 · 연장 27초)가 그대로 통과", gC);
const quiet = (t, names) => names.flatMap((x) => (notes(t, x) ? [notes(t, x)] : [])).filter((x) => /투명|회전|방향 정보|fps|HDR|코덱|안 부른|못 알아본다|움직이는 그림/.test(x)).join("\n");
ok(!quiet(gA, ["s25", "s25edit", "s25ext", "s20"]) && !quiet(gB, ["hw", "ko", "koedit"]) && !quiet(gC, ["fv", "mv", "om"]), "되는 것: 멀쩡한 파일 · 다 부른 레퍼런스에는 파일 알림이 없음", [quiet(gA, ["s25", "s25edit", "s25ext", "s20"]), quiet(gB, ["hw", "ko", "koedit"]), quiet(gC, ["fv", "mv", "om"])].join("\n"));
ok(!/안 부른 레퍼런스/.test(notes(gB, "mm")), "되는 것: MiniMax 공식 표기(<Picture 1> · <Video 1>)로 부른 레퍼런스를 '안 불렀다'고 하지 않음", notes(gB, "mm"));

// 2-4) 막지 않고 알리는 것
const nt = await dry([job("alpha", SD25, [im(900, 900, { color: 6 })]), job("alphawebp", MV, [ref(save("webp", WEBP(900, 900, { alpha: true })))]), job("lying", SD25, [jp(3000, 4000, { turn: 6 })]), job("gif", HW, [ref(save("gif", GIF(900, 900, 3)))]), job("kwebp", KO, [ref(save("webp", WEBP(900, 900)))]), job("mbmp", MM, [ref(save("bmp", BMP(900, 900)))]),
  job("slow", HW, [vd(1280, 720, 5, { fps: 15 })]), job("fast", KO, [vd(1280, 720, 5, { fps: 120 })]), job("ok60", HW, [vd(1280, 720, 5, { fps: 60 })]), job("hdr", SD25, [vd(1280, 720, 5, { transfer: 18 })]), job("pq", FV, [vd(1280, 720, 5, { transfer: 16, codec: "hvc1" })]), job("prores", SD25, [ref(save("mov", MP4(1280, 720, 5, { codec: "apch", brand: "qt  " })))]), job("lyingv", SD25, [vd(1920, 1080, 5, { turn: true })]), job("hwebm", HW, [im(), ref(save("webm", EBML("webm")))]),
  job("forgot", SD25, [im(), im(901, 900)], { prompt: "A quiet street at dawn. [Image 1] is only a light reference, keep nothing else from it. No subtitles. No background music." }), job("ofor", OM, [im(), im(902, 900)], { prompt: "A quiet street at dawn. [Image 1] is only a light reference. No music." }),
  job("low", SD25, [im(), im(903, 900), im(904, 900), im(905, 900)], { prompt: "A quiet street at dawn. [Image 1] is the light. [image 2] is the wall. [Image3] is the road. [IMAGE 4] is the sky. No subtitles. No background music." })]);
check(nt, notes, [["alpha", /투명 칸이 있는 그림/], ["alphawebp", /투명 칸이 있는 그림/], ["lying", /방향 정보로만 세운 휴대폰 사진/], ["gif", /움직이는 그림은 한 장으로만/], ["kwebp", /클링 공식은 JPG · PNG 만/], ["mbmp", /MiniMax 공식 목록에 bmp 가 없다/]], "영상 · 알림: 투명 · 누운 사진 · 움직이는 그림 · 그 회사 공식에 없는 형식");
check(nt, notes, [["slow", /15fps, 공식은 24~60fps/], ["fast", /120fps/], ["hdr", /HDR 영상이다/], ["pq", /HDR 영상이다/], ["prores", /코덱 apch\(ProRes/], ["lyingv", /회전 정보로만 세운 휴대폰 영상/], ["hwebm", /공식은 MP4 · MOV 만/]], "영상 · 알림: fps · HDR · ProRes · 누운 영상 · WebM");
ok(!/fps/.test(notes(nt, "ok60")), "영상 · 알림: 60fps 는 조용히 통과", notes(nt, "ok60"));
check(nt, notes, [["forgot", /본문에서 안 부른 레퍼런스 — \[Image 2\]/], ["ofor", /본문에서 안 부른 레퍼런스 — \[Image 2\]/]], "영상 · 표기: 넣고 안 부른 레퍼런스를 번호로 알림(Omni 도)");
check(nt, notes, [["low", /\[image 2\] · \[Image3\] · \[IMAGE 4\] 는 앱이 레퍼런스 표기로 못 알아본다[^\n]*\[Image 1\] 꼴로/]], "영상 · 표기: [image 2] · [Image3] · [IMAGE 4] 처럼 비슷하지만 틀린 표기를 알림");
ok(passed(nt), "영상 · 알림만 있는 작업은 막지 않음", nt);

// 2-5) 모드 · 모델마다 다른 규칙
const [rA, rK] = await Promise.all([
  dry([job("mute", OM, null, { generate_audio: false }), job("tail", OM, [ref(save("png", PNG(900, 900)), { role: "last_frame" })], { omniTask: "image_to_video" }), job("snd", OM, null, { generate_audio: true }), job("h25k", HW, null, { prompt: "A quiet street at dawn. No subtitles. No background music. ".padEnd(25001, "The baker waits. ") }), job("s30k", SD25, null)]),
  dry([job("sum", K3, null, { duration: 10, audio_mode: "off", multi_shot: true, prompt: shot(2, 4) }), job("seven", K3, null, { duration: 14, audio_mode: "off", multi_shot: true, prompt: shot(7, 2) }), job("wordy", K3, null, { duration: 8, audio_mode: "off", multi_shot: true, prompt: shot(2, 4, 513) }), job("off", K3, null, { duration: 8, audio_mode: "off", multi_shot: false, prompt: shot(2, 4) }), job("half", K3, null, { duration: 4, audio_mode: "off", multi_shot: true, prompt: "shot 1, 0.5, The baker looks up; shot 2, 3.5, The baker walks out;" }),
    job("el", KO, xs(6, () => im()), {}, "@{Mina} walks in."), job("el2", KO, [...xs(6, () => im())], {}, "@{Mina} meets @{Joon}."), job("elfine", KO, xs(6, () => im()), {}, "@{Joon} walks in.")]),
]);
check(rA, stops, [["mute", /Omni 는 소리가 늘 들어간다 — generate_audio 칸을 뺄 것/], ["snd"]], "Omni: generate_audio false 는 멈춤(true 는 통과)");
check(rA, stops, [["tail", /last_frame 만 넣었다/]], "Omni: 끝 그림만 넣으면 멈춤");
check(rA, stops, [["h25k", /25,000자까지다\(지금 25,001자/], ["s30k"]], "HappyWan: 25,001자는 멈춤");
check(rK, stops, [["sum", /합이 8초인데 duration 은 10초/], ["seven", /컷은 6개까지다\(지금 7개\)/], ["wordy", /512자까지다\(가장 긴 컷 513자\)/], ["off", /multi_shot 이 false 다/], ["half", /하나에 1초 이상/]], "클링 컷: 초 합 · 7컷 · 513자 · multi_shot false · 1초 미만은 멈춤");
check(rK, stops, [["el", /그림이 모두 8장이다\(파일 6 \+ 엘리먼트 2\) — 이 모드는 7장까지/], ["el2", /그림이 모두 9장이다\(파일 6 \+ 엘리먼트 3\)/], ["elfine"]], "엘리먼트: 그림을 파일과 합쳐 한도를 넘으면 멈추고 딱 맞으면 통과");
// 앱 설명(app-rules 'muse-video-2.0' · '파일 한도') — 넣는 영상의 비율은 여섯 가지 중 하나여야 하고, 어긋나면 보내기 점검이 카드 전에 멈춘다고 적혀 있다
const uRatio = await dry([job("uratio", MV, [vd(1000, 700, 5)]), job("usix", MV, [vd(1440, 1080, 5)])]);
ok(/비율/.test(stops(uRatio, "uratio") + notes(uRatio, "uratio")) && !/비율/.test(stops(uRatio, "usix") + notes(uRatio, "usix")), "Muse: 여섯 비율이 아닌 영상(1000×700)은 멈추거나 알리고 4:3 은 통과", notes(uRatio, "uratio") || uRatio);
// 지침(app-rules '파일 한도')은 클링 3.0 레퍼런스 영상도 3~15.5초라 하고 '보내기 점검이 재서 멈춘다'고 적는다. 앱 설명서는 편집에만 최소 길이를 적어 준다
const kShort = await dry([job("kref", KO, [vd(1280, 720, 2.5)])]);
ok(/3초/.test(stops(kShort, "kref") + notes(kShort, "kref")), "클링 3.0 Omni: 2.5초 레퍼런스 영상은 공식 최소(3초)보다 짧다고 멈추거나 알림", notes(kShort, "kref") || kShort);
const uShort = await dry([job("ushort", MV, [vd(1280, 720, 3.5)])]);
check(uShort, stops, [["ushort", /3\.5초, 이 모드의 영상은 4초 이상/]], "Muse: 레퍼런스로 넣는 영상도 4초부터");
// 앱(store.ts FLUX refSumSec 0)은 하나에 20초만 보고 합계는 안 본다 — 20초 둘은 되는 작업이다
const fSum = await dry([job("fsum", FV, [vd(1280, 720, 20), vd(1280, 720, 20)])]);
ok(passed(fSum), "되는 것: FLUX 는 20초 영상 둘도 통과(앱에 합계 한도가 없음)", stops(fSum, "fsum") || fSum);
// 개발 규칙(CLAUDE.md '넣는 파일 점검') — 모르는 파일은 막지 않고 못 쟀다고만 적는다
const junk = () => ref(save("png", Buffer.from("not a picture at all, just some words")));
const [jn, js] = await Promise.all([still([["junk", R1(junk())]]), dry([job("junk", SD25, [junk()])])]);
ok(passed(jn) && passed(js), "모르는 파일: 머리를 못 읽어도 막지 않음", `${jn}\n${js}`);
ok(/못 (?:쟀|잰|재|읽)/.test(notes(jn, "junk")) && /못 (?:쟀|잰|재|읽)/.test(notes(js, "junk")), "모르는 파일: 못 쟀다고 알림", `이미지: ${notes(jn, "junk") || "(아무 말 없음)"}\n영상: ${notes(js, "junk") || "(아무 말 없음)"}`);
ok(posted === 0 && made === 0, "두 앱에 보낸 것 0건(확인만)", `${posted} · ${made}`);

// ================================================================== 2-9) LLM 에게 시켜 본 시험(12/25, 요구 R41)에서 나온 것
const thin = path.join(TMP, "thin.json"); fs.writeFileSync(thin, JSON.stringify({ rules: rec.rules, recommend: rec.models, pricing: { none: { unit: "per_second" } } }));
const pay = (jobs, more) => run("send-to-seedance.mjs", [jobFile({ manual: VERSION, project: "시험", billing: "시험 코드", defaults: { user_format: true }, jobs }), "--dry-run"], more);
const [pe, pn, pm] = await Promise.all([pay([job("price", SD25, [vd(1280, 720, 6)], E)]), pay([job("price", SD25, [vd(1280, 720, 6)], E)], { FREEWILL_CATALOG_FILE: thin }), pay([job("long", MV, null, { duration: 10 })])]);
const rate = readJson(path.join(GEN, "official", "pricing.json")).models[SD25].byResolution[MODELS[0].resolutions[0]], cost = Number((/약 \$([\d.]+) 부터 \([^)\n]*원본 6초/.exec(pe) || [])[1]);
ok(passed(pe) && Math.abs(cost - rate * 6) < 0.02 && !/\$0\.000/.test(pe), "값: 영상 편집은 넣은 원본 길이로 셈함($0 이 아님)", `${cost} · ${rate * 6}\n${pe}`);
ok(/예상 값 합계[^\n]*못 냄/.test(pn) && !/\$0\.000/.test(pn), "값: 하나도 못 내면 $0 이 아니라 못 냈다고", pn);
ok(passed(pm) && /사용자가 말한 길이는 줄이지 않는다/.test(pm), "길이: 실측 전 모델이라도 사용자가 말한 길이가 먼저", pm);

const tied = { ...job("tied", SD25, [im()]) }; tied.prompt = "ACTIVE REFERENCES\n[Image 1] sets the woman's face and coat.\nThe references supply identity, materials and light; the shot size and timing written here supply the framing.\nthe trophy is a tall golden cup\n\nCAMERA\nMedium shot, slow push-in.\n\nFINAL FRAME\nShe stops by the door.\n\nAUDIO\nNo dialogue or narration; mouths stay naturally closed. No subtitles or on-screen text.";
const pt = await run("send-to-seedance.mjs", [jobFile({ manual: VERSION, project: "시험", billing: "시험 코드", jobs: [tied] }), "--dry-run"]);
ok(/레퍼런스 줄 "the trophy/.test(pt) && !/레퍼런스 줄 "The references supply/.test(pt), "레퍼런스 줄: 지침의 위계 문장은 '안 묶임'으로 짚지 않고 진짜 안 묶인 줄만", pt);

// ================================================================== 3) 꺼진 앱 — 깔린 화면 파일에서 모델 목록
// 앱 화면 코드가 index-*.js 와 App-*.js 로 나뉘어 있고 모델 목록은 App 쪽에 있다. 가장 큰 파일은 목록이 없는 다른 묶음
const RES = path.join(LOCAL, "Programs", "Freewill Seedance 2.0", "resources"), ASSETS = path.join(RES, "dist", "assets"); fs.mkdirSync(ASSETS, { recursive: true });
const pkg = Buffer.from(JSON.stringify({ version: "26.12.2101" })), head = Buffer.from(JSON.stringify({ files: { "package.json": { size: pkg.length, offset: "0" } } }));
fs.writeFileSync(path.join(RES, "app.asar"), cat(le(4), le(8 + head.length), le(4 + head.length), le(head.length), head, pkg));
// 최신 판 확인은 기억해 둔 값으로 — 바깥에 묻지 않는다
fs.writeFileSync(path.join(T2, "freewill-studio-releases.json"), JSON.stringify(Object.fromEntries(["freewill-seedance", "freewill-nanobanana"].map((k) => [k, { tag: "v26.12.2101", at: Date.now() }]))));
const LIST = `const base={res:["480p","720p"],dur:[4,30]},own={provider:"sandai",atlasOnly:!0},_e=[{id:"magi-2",name:"MAGI-2",...own,notes:["[Image 1] 처럼 쓴다"]},{id:"happywan",name:"HappyWan",provider:"alibaba",notes:["Video 1"]},{id:"newco-video-1",name:"NewCo Video 1",provider:"newco",res:["1080p"]},` +
  `{id:"dreamina-seedance-2-6-flash-261215",name:"Seedance 2.6 Flash",...base,retired:!0,notes:["[Video 1] 표기"]},{id:"dreamina-seedance-2-5-260628",name:"Seedance 2.5",...base,guide:"sd25-pe",notes:["\\ucd08\\uc548 \\uae30\\ubcf8"]},{id:"old-omni",name:"Old Omni",provider:"gemini",retired:true},{id:"gemini-omni-1.2-flash",name:"Omni 1.2",provider:"gemini"}];`;
const readOff = async (files) => { for (const f of fs.readdirSync(ASSETS)) fs.rmSync(path.join(ASSETS, f)); for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(ASSETS, k), v);
  const t = await run("read-local-apps.mjs", ["seedance", "--json"], { FREEWILL_SD_URL: "http://127.0.0.1:1", FREEWILL_NB_URL: "http://127.0.0.1:1" }); try { return JSON.parse(t); } catch { return { raw: t }; } };
const FILL = `var pad="${"x".repeat(9000)}";`, split = await readOff({ "index-AAA.js": `import("./App-BBB.js");${FILL}`, "App-BBB.js": `${LIST}function z(e){return _e.find(n=>n.id===e)}`, "MiniApp-CCC.js": "var m=1;" });
const ids = (o) => (o.models || []).filter((m) => m.app === "seedance").map((m) => m.id).sort().join(" "), WANT = "dreamina-seedance-2-5-260628 gemini-omni-1.2-flash happywan newco-video-1";
ok(split.apps?.seedance?.running === false && split.apps.seedance.version === "26.12.2101", "꺼진 앱: 설치 폴더에서 판 번호를 읽음", JSON.stringify(split.apps || split.raw));
ok(ids(split).includes("dreamina-seedance-2-5-260628"), "꺼진 앱: 나뉜 화면 파일(App-*.js)에서 모델 목록을 찾음", ids(split) || split.raw || JSON.stringify(split).slice(0, 900));
ok(ids(split) === WANT && split.models.find((m) => m.id === "newco-video-1")?.name === "NewCo Video 1", "꺼진 앱: 처음 보는 회사 모델은 들어가고 개인판 전용(magi-2) · 물러난 모델은 빠짐", ids(split));
ok(/아직 안 정함/.test(split.userSettings?.review || "") && /아직 안 정함/.test(split.userSettings?.book || ""), "앱 읽기: 검수 화면 · 프롬프트 북을 정했는지 도구 답에도 나옴", JSON.stringify(split.userSettings));
ok(/찾아보기/.test(split.instruction || JSON.stringify(split)), "모델 고르기: 하려는 일의 찾아보기 표가 순위보다 먼저", split.instruction);
const whole = await readOff({ "index-DDD.js": `${FILL}${LIST}` }), none = await readOff({ "index-EEE.js": FILL });
ok(ids(whole) === WANT && ids(none) === "", "꺼진 앱: 한 파일로 묶인 옛 꼴도 읽고, 목록이 없으면 지어내지 않음", `${ids(whole)}\n${ids(none)}`);

nb.close(); sd.close();
console.log(out.join("\n")); const bad = out.filter((l) => l.startsWith("✗")).length; console.log(`\n${out.length - bad} / ${out.length}`); process.exitCode = bad ? 1 : 0;
