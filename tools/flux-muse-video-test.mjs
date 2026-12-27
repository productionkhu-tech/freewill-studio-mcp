// FLUX Video · Muse Video — 앱 시댄스 26.12.2501~: 앱 목록에 있으면 앱으로, 없으면 프롬프트만(요구 R37).
//   node tools/flux-muse-video-test.mjs
// 사용자 12/25 "플럭스 비디오랑 뮤즈 비디오는 공식 가이드 안 넣엇어...?" · "앱에 곧 올라갈 거임".
// 1) 저장소: 공식 문서 연결 · 쓰는 법(영상 17 · 18절) · 추천표 · 계열 · 값(BFL 값 페이지 · Meta 값 문서 꼴)
// 2) 보내기 점검: 가짜 시댄스 앱(설명서 칸은 앱 26.12.2501 코드 그대로)에 send-to-seedance.mjs --dry-run. FLUX 3 은 앱에 없지만 값 줄 확인용으로 하나 둔다.
//    진짜 앱 · 돈 · 사용자 폴더 · 사용 기록은 안 건드린다(가짜 집 · 가짜 임시 폴더, R16). 네트워크 없이.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const imp = (p) => import(new URL(`../${p}`, import.meta.url).href);
const out = [];
const ok = (cond, name, detail = "") => out.push(`${cond ? "✓" : "✗"} ${name}${cond ? "" : `\n    ${String(detail).slice(0, 1800).replace(/\n/g, "\n    ")}`}`);
const F31 = "flux-3.1-video", F31F = "flux-3.1-video-fast", F3 = "flux-3-video", MV = "muse-video-2.0", SD25 = "dreamina-seedance-2-5-260628";

// ------------------------------------------------------------------ 1) 저장소
// 공식 가이드 — 영상 모델에만 붙고, 이미지 모델 · 다른 회사 영상 모델에는 안 붙는다. 원문은 저장소에 두지 않는다
const FLUX = ["flux-video", "flux-video-refs", "flux-video-audio", "flux-video-edit", "flux-video-image"], NEW = [...FLUX, "muse-video"];
const rows = [...read(GEN, "official", "VERSIONS.md").matchAll(/^\| (`[^|]+`) \| `(official:[\w-]+)` \|/gm)].map((m) => ({ pats: [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]), topic: m[2].slice(9) }));
const topics = (id) => rows.filter((r) => r.pats.some((p) => new RegExp(p).test(id))).map((r) => r.topic).sort().join(" ");
const others = ["flux-3.1-image", "muse-image-2.0", SD25, "happywan-prime", "MiniMax-H3", "kling-3.0", "gemini-omni-1.2-flash"];
ok([F31, F3].every((id) => topics(id) === [...FLUX].sort().join(" ")) && topics(MV) === "muse-video" && others.every((id) => !topics(id).split(" ").some((t) => NEW.includes(t))),
  "공식 가이드: FLUX · Muse 영상 문서가 영상 모델에만 붙음", JSON.stringify([F31, MV, ...others].map((id) => [id, topics(id)])));
const src = JSON.parse(read(REPO, "sync", "sources.json")), docs = NEW.map((n) => src.docs.find((d) => d.name === n));
ok(docs.every((d) => d && d.store === false && /^https:\/\/(docs\.bfl\.ml|dev\.meta\.ai)\//.test(d.url)) && NEW.every((n) => !fs.existsSync(path.join(GEN, "official", n))),
  "공식 가이드: 저장소에 복사하지 않고 원문에서 바로", JSON.stringify(docs));

// 쓰는 법
const doc = read(GEN, "references", "seedance-prompting.md");
const sec = (n) => doc.split(new RegExp(`^## ${n}\\. `, "m"))[1]?.split(/^## \d+\. /m)[0] || "";
const f = sec(17), m = sec(18);
const code = (s) => [...s.matchAll(/^```\n([\s\S]*?)^```$/gm)].map((x) => x[1]).join("\n");
ok(/^FLUX 3\.1 Video/.test(f) && /지금 앱의 모델 목록/.test(f) && /\| 앱 목록에 있다 \| 앱 목록에 없다 \|/.test(f) && /평소 절차/.test(f) && /지금 우리 앱에 없어 여기서 만들 수는 없고/.test(f) && /앱 설명서가 정답/.test(f) && /앱 표기 `\[Image 1\]`/.test(f) &&
  /^Muse Video 2/.test(m) && /17절 앞머리의 '공통'을 그대로 따른다/.test(m) && !/앱에 없는 모델이라|아직 두 앱\(시댄스/.test(f + m) && /FLUX Video 는 17절 · Muse Video 는 18절\*\* — 앱 모델 목록에 있으면/.test(doc),
  "쓰는 법: 앱 목록에 있으면 앱으로 · 없으면 프롬프트만(두 갈래)", `${f.slice(0, 900)}\n${m.slice(0, 300)}`);
ok(/`image 1` · `video 1` · `audio 1`/.test(f) && /@ 를 붙이지 않는다/.test(f) && FLUX.every((n) => f.includes(`official:${n}\``)) && /합쳐 8개/.test(f) && /5~20초/.test(f) && /늘 켜짐/.test(f) &&
  ["text_to_video", "image_to_video_first", "multimodal_reference", "edit_video", "extend_video"].every((k) => f.includes(`\`${k}\``)) &&
  /`@Image1` · `@Video1` · `@Audio1`/.test(m) && /official:muse-video`/.test(m) && /720p 뿐/.test(m) && /4~30초/.test(m) && /the previous video/.test(m) && /유명인/.test(m),
  "쓰는 법: 모드마다 다른 프롬프트 · 한도 · 그 회사 표기", `${f}\n${m}`);
ok(/첫 · 중간 · 끝 장면 지정/.test(m) && /전용 모드가 없다/.test(m) && /The shot opens on @Image1\./.test(m) && /The last frame is @Image3/.test(m) && /\*\*편집\*\*\(`edit_video`\) — 바꿀 것을 평범하게/.test(m) && /\*\*이어 만들기\*\*\(`extend_video`\)/.test(m) && /\*\*동작 따라 하기\*\*/.test(m),
  "쓰는 법: Muse — 장면 지정 · 편집 · 이어 만들기 · 동작 따라 하기가 따로", m);
ok(code(f).length > 400 && code(m).length > 200 && !/\[(Image|Video|Audio) \d|@\{|[{}<>【】]|SCENE CONTEXT/.test(code(f) + code(m)) && !/[가-힣]/.test(code(f) + code(m)) && /@Image1/.test(code(m)) && !/@/.test(code(f)),
  "쓰는 법: 예시 프롬프트에 우리 앱 표기가 섞이지 않음", code(f) + code(m));
const muse = read(GEN, "references", "image-prompting.md").split(/^## 14\. /m)[1]?.split(/^## \d+\. /m)[0] || "";
ok(/고칠 때\(편집\)/.test(muse) && /Edit \[Image 1\]:/.test(muse) && /구도를 지키라는 말/.test(muse), "쓰는 법: Muse 이미지 — 고칠 때 쓰는 법이 따로 있음", muse);

// 추천표 · 지침 · 계열
const models = JSON.parse(read(GEN, "models.json"));
const rule = models.rules.find((r) => /^FLUX Video · Muse Video/.test(r)) || "";
ok([F31, F31F, F3, MV].every((id) => models.models[id]?.app === "seedance" && models.models[id].kind === "video" && models.models[id].tier !== "sota" && /앱 목록에 없으면 권하지 않는다/.test(models.models[id].summary)) &&
  /기본 추천이 아니다/.test(rule) && /앱 목록 · allowedModels 에 없으면 권하지 않는다/.test(rule) && /프롬프트만/.test(rule) && models.models[SD25].rank === 1,
  "추천표: 세 모델은 선택지로 미리 · 앱 목록에 없으면 권하지 않음 · 기본은 시댄스 2.5 그대로", rule);
const vr = Object.values(models.models).filter((x) => x.kind === "video").map((x) => x.rank);
ok(new Set(vr).size === vr.length, "추천표: 영상 순위가 겹치지 않음", vr.join(" "));
const g4 = read(GEN, "GUIDE.md");
ok(/FLUX Video 17절 · Muse Video 18절/.test(g4) && /^## 17\. .*앱 목록에 있으면 앱으로, 없으면 프롬프트만/m.test(read(GEN, "references", "seedance-prompting.md")) && /^## 18\. .*앱 목록에 있으면 앱으로, 없으면 프롬프트만/m.test(read(GEN, "references", "seedance-prompting.md")) && /FLUX Video · Muse Video\*\*\(앱 목록에 나올 때만/.test(read(GEN, "references", "send-seedance.md")),
  "지침: 시작 지침 · 보내기 안내가 17 · 18절을 가리킴");
const { sotaParts } = await imp("sync/app-tables.js");
const fam = sotaParts([F3, F31, MV, SD25, "gemini-omni-1.2-flash"]), rla = read(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs");
ok(/^Seedance /.test(fam[0]) && fam.some((x) => x.startsWith(`FLUX \`${F31}\``)) && fam.some((x) => x.startsWith(`Muse Video \`${MV}\``)) && fam.findIndex((x) => /^FLUX/.test(x)) > fam.findIndex((x) => /^Gemini Omni/.test(x)) &&
  /\["Muse Video", \/\^muse-video\/\]/.test(rla) && /LATER = new Set\(\[[^\]]*"Muse Video"/.test(rla), "계열: 두 회사 영상은 기본 추천 뒤 · FLUX 는 3.1 이 앞", fam.join(" · "));
const logic = read(REPO, "board-app", "board", "logic.mjs");
ok(/\[\/\^flux-\.\*video\/i, 17\], \[\/\^muse-video\/i, 18\], \[\/\^gemini-omni\/i, 19\]/.test(logic) && /tool: "freewill_models", args: \{ model: String\(args\.model\), guide: "need"/.test(logic), "모델 안내: 영상 모델마다 사내 절이 먼저(FLUX 17 · Muse 18 · Omni 19 — R38)");

// 값 — BFL 값 페이지(HTML 안에 따옴표가 \" 로) · Meta 값 문서(표에 모델 이름이 없다)
const P = await imp("sync/pricing.mjs");
const card = (name, ep, rates) => `{\\"apiEndpoint\\":\\"${ep}\\",\\"category\\":{\\"_id\\":\\"x\\",\\"name\\":\\"${name}\\"},\\"videoRates\\":[{\\"_key\\":\\"k\\",${rates.split(",").map((r) => { const [k, v] = r.split(":"); return `\\"${k}\\":${/^\d/.test(v) ? v : `\\"${v}\\"`}`; }).join(",")}}]}`;
const html = `<script>self.__next_f.push([1,"[${[card("FLUX 3.1 Video", "/v1/flux-3.1-video", "effort:quality,r2v1080:23,r2v2160:44,r2v720:13,t2v1080:22,t2v2160:41,t2v720:12"),
  card("FLUX 3.1 Video", "/v1/flux-3.1-video", "effort:fast,r2v720:11,t2v720:10"), card("FLUX 3 Video", "/v1/flux-3", "effort:standard,t2v720:15,v2v720:21"), card("FLUX 3 Video", "/v1/flux-3", "effort:draft,t2v720:6")].join(",")}]"])</script>`;
let bfl = {}; try { bfl = P.parseBfl(html); } catch (e) { bfl = { error: e.message }; }
ok(bfl[F31]?.byResolution["720p"] === 0.12 && bfl[F31].byResolution["4k"] === 0.41 && bfl[F31].withRefByQuality?.fast["720p"] === 0.11 && bfl[F31].withRefByResolution["1080p"] === 0.23 && bfl[F31].byQuality.fast["720p"] === 0.1 &&
  bfl[F3]?.byResolution["720p"] === 0.15 && bfl[F3].extendByResolution["720p"] === 0.21 && bfl[F3].draftByResolution["720p"] === 0.06, "값: BFL 영상 — 품질 · 레퍼런스 · 이어 만들기 · 초안", JSON.stringify(bfl));
const meta = P.parseMeta("## Video\n\nModel: `muse-video-2.0`.\n\n| Usage | Price |\n| :-- | :-- |\n| Generated video | $0.08 per second |\n| Input video | $0.08 per second |\n\n## Next\n\n| Generated video | $9 per second |\n");
ok(meta[MV]?.byResolution["720p"] === 0.08 && meta[MV].inputVideoByResolution["720p"] === 0.08, "값: Meta 영상 — 만든 초 · 넣은 영상 초", JSON.stringify(meta));
const pricing = JSON.parse(read(GEN, "official", "pricing.json"));
ok([F31, F31F, F3, MV].every((id) => pricing.models[id]?.unit === "per_second" && pricing.models[id].byResolution["720p"] > 0), "값: 공식 값표에 네 모델(빠른 판도 제 이름으로)");

// 문서 뽑기 — BFL 쪽 모양(탭 인용 · 영상 태그 · 파이썬 코드)
const { extractDoc } = await imp("connector/docs.js");
const page = `# Omni\n\n## Assign every reference a role\n\nSay the role.\n\n<video src="https://cdn/x.mp4" autoPlay loop />\n\n> [tab] Short\n> \`\`\`text wrap theme={null}\n> A red fox leaping.\n> \`\`\`\n\n\`\`\`python Python theme={null}\ngenerate_video({})\n\`\`\`\n\n## Related guides\n\nskip me\n`;
const got = extractDoc(page, docs[1]);
ok(/Say the role\./.test(got) && /A red fox leaping\./.test(got) && !/<video|cdn|generate_video|skip me/.test(got), "문서 뽑기: 예시 프롬프트는 남고 영상 틀은 걷힘", got);

// ------------------------------------------------------------------ 2) 가짜 시댄스 앱
const TMP = path.join(os.tmpdir(), `fw-fluxmuse-${process.pid}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const VERSION = "26.12.3001-test";
const mode = (id, image, vid, aud, extra = {}) => ({ id, name: id, refs: { image, video: vid, audio: aud }, ratioLocked: false, durationLocked: false, returnLastFrame: false, ...extra });
const t2v = mode("text_to_video", 0, 0, 0), first = mode("image_to_video_first", 1, 0, 0), extend = mode("extend_video", 20, 1, 5, { ratioLocked: true });
const edit = (image, aud) => mode("edit_video", image, 1, aud, { ratioLocked: true, durationLocked: true }), noAd = { noAdaptive: true };
const model = (id, name, provider, res, dur, modes, extra = {}) => ({ id, name, provider, guide: null, needsGrant: false, duration: { ...dur, auto: false }, resolutions: res, fourKNeedsGrant: false,
  defaults: { resolution: res[0], ratio: "16:9", duration: 5 }, draft: null, outputFormats: [], modes, tasks: null, notes: [], ...extra });
const FR = ["720p", "1080p", "2k", "4k"];
const list = [model(SD25, "Seedance 2.5", "byteplus", ["480p", "720p", "1080p"], { min: 4, max: 30 }, [t2v]),
  model(F31, "FLUX 3.1 Video", "bfl", FR, { min: 5, max: 20 }, [t2v, first, mode("multimodal_reference", 8, 8, 8), edit(8, 8)], { audioOnly: true, refTotalMax: 8 }),
  model(F31F, "FLUX 3.1 Video Fast", "bfl", FR, { min: 5, max: 20 }, [t2v, first, mode("multimodal_reference", 8, 8, 8), edit(8, 8)], { audioOnly: true, refTotalMax: 8 }),
  model(F3, "FLUX 3 Video", "bfl", FR, { min: 5, max: 20 }, [t2v, mode("image_to_video_first_last", 2, 0, 0), extend], { draft: { defaultOn: false, resolution: "720p", final: "1080p", finals: ["1080p", "4k"] } }),
  model(MV, "Muse Video 2", "meta", ["720p"], { min: 4, max: 30 }, [{ ...t2v, ...noAd }, mode("multimodal_reference", 20, 5, 5, noAd), edit(20, 5), extend], { audioOnly: true })];
const ALL = list.map((x) => x.id), FEATURES = ["send-any-project", "agent_model_defaults", "asset_refs", "wait_reason", "card_flags"];
const manual = { app: "seedance", appVersion: "26.12.3001", version: VERSION, features: FEATURES, ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] }, outputCount: { min: 1, max: 3 },
  settings: Object.fromEntries(["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format", "quality"].map((k) => [k, k])), models: list };
const json = (res, c, body) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
let sent = 0;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/api/agent/manual") return json(res, 200, { ok: true, version: VERSION, manual, text: `# 가짜 설명서\n\n## 모델\n\n### Seedance 2.5 · \`${SD25}\`\n- 길이 4~30초 · 해상도 720p\n\n### Muse Video 2 · \`${MV}\`\n- 길이 4~30초 · 해상도 720p\n` });
  if (u.pathname === "/api/agent/status") return json(res, 200, { ok: true, screenAlive: true, project: "시험", billing: "시험 코드", allowedModels: ALL, fourK: true, fourK25: false, generating: 0, billingReady: true, composer: true, pending: 0, features: FEATURES, manualVersion: VERSION, manualStale: false });
  if (u.pathname === "/api/agent/commands") {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const { command } = JSON.parse(b || "{}");
      json(res, 200, { ok: true, id: "c1", status: "done", result: command === "projects.list" ? { projects: [{ id: "p1", name: "시험", group: "", billing: { name: "시험 코드", id: "b1" }, allowedModels: ALL, fourK: true, fourK25: false, current: true, shown: true }] } : command === "collections.list" ? { collections: [] } : command === "cards.list" ? { cards: [] } : {} }); });
    return;
  }
  if (u.pathname === "/api/agent/jobs") sent++;
  json(res, 404, { error: "없음" });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const HOME = path.join(TMP, "home"), FT = path.join(TMP, "temp"); fs.mkdirSync(HOME); fs.mkdirSync(FT);
const catalog = path.join(TMP, "catalog.json"); fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: models.models, pricing: pricing.models }));
let n = 0;
const dry = (...jobs) => new Promise((done) => {
  const file = path.join(TMP, `jobs_${++n}.json`); fs.writeFileSync(file, JSON.stringify({ manual: VERSION, project: "시험", billing: "시험 코드", defaults: {}, jobs }));
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-seedance.mjs"), file, "--dry-run"], { env: { ...process.env, FREEWILL_SD_URL: `http://127.0.0.1:${server.address().port}`, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "AppData"), TEMP: FT, TMP: FT, TMPDIR: FT, FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog } });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c)); const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(o); });
});
const STOP = /한 개도 보내지 않았다|고칠 것|멈춤/, usd = (x) => `$${x.toFixed(x < 0.1 ? 3 : 2)}`;
const files = (ext, k) => Array.from({ length: k }, (_, i) => { const p = path.join(TMP, `${ext}${i + 1}.${ext}`); fs.writeFileSync(p, "x"); return { path: p, why: "시험용 — 인물 얼굴만, 다른 것은 가져오지 않는다" }; });
const TXT = "Medium shot of a night baker sliding a tray of bread onto a steel bench in a narrow tiled bakery before dawn. She taps one crust and leans in to listen. Slow push-in from waist height to a close-up. One amber lamp, blue street light behind the glass. Crust crackling, a tram passing outside. No music. No speech.";
const J = (name, model, extra = {}) => ({ name, model, mode: "text_to_video", ratio: "16:9", resolution: "720p", duration: 5, output_count: 1, generate_audio: true, prompt: TXT, ...extra });
const REF = "[Image 1] is the baker, keep her face and green apron. [Video 1] is the camera path and timing only, not its person or room. ";
const R = { mode: "multimodal_reference", refs: [...files("png", 1), ...files("mp4", 1)], prompt: REF + TXT };
const EDIT = (s, extra = {}) => ({ mode: "edit_video", refs: files("mp4", 1), prompt: s, duration: undefined, ratio: undefined, ...extra });

let [a, b, c, d] = await Promise.all([
  dry(J("f1", F31), J("f2", F31, { resolution: "2k" }), J("m1", MV)),
  dry(J("r1", F31, R), J("r2", F31F, R), J("m2", MV, R)),
  dry(J("e1", F31, EDIT("Replace the coat in [Video 1] with a red raincoat. Keep the camera, framing, lighting and timing of [Video 1] unchanged.")), J("e2", F31, EDIT("Replace the coat in [Video 1] with a red raincoat.")),
    J("e3", MV, EDIT("In [Video 1], make the jacket red. No music. No speech.")), J("e4", MV, EDIT("In [Video 1], ONLY change the jacket to red. Preserve 100% of the rest. No music. No speech."))),
  dry(J("x1", F3, { mode: "extend_video", refs: files("mp4", 1), draft: false, prompt: "She sets the tray down and walks to the window as the tram stops outside. No music." }), J("x2", F3, { draft: true }))]);
const price = (t, name) => t.split(new RegExp(`^\\s*\\d+\\. ${name} · `, "m"))[1]?.match(/예상 값\(공식 달러\): ([^\n]*)/)?.[1] || "";
ok(!STOP.test(a) && /초안=없음\(바로 최종\)/.test(a) && (a.match(/FLUX Video 는 아직 우리 작업으로 실측 전/g) || []).length === 1 && (a.match(/Muse Video 는 아직 우리 작업으로 실측 전/g) || []).length === 1 && !/【|SCENE CONTEXT|DECISIVE|소수 초|sd25/.test(a),
  "보내기: 앱에 들어오면 시댄스 점검 없이 카드까지(실측 전 알림은 회사마다 한 번)", a);
ok(price(a, "f1").includes(`약 ${usd(0.12 * 5)} `) && price(a, "f2").includes(`약 ${usd(0.28 * 5)} `) && price(a, "m1").includes(`약 ${usd(0.08 * 5)} `), "값: 글→영상 초당 값", ["f1", "f2", "m1"].map((x) => price(a, x)).join("\n"));
ok(!STOP.test(b) && price(b, "r1").includes(`약 ${usd(0.13 * 5)} `) && /넣은 영상 값은 따로 없음/.test(price(b, "r1")) && price(b, "r2").includes(`약 ${usd(0.11 * 5)} `) && /넣은 영상도 초당 \$0\.080/.test(price(b, "m2")),
  "값: 레퍼런스 — FLUX 는 그 줄의 초당 값(빠른 판 따로) · Muse 는 넣은 영상도 초당", `${b}`);
ok(STOP.test(c) && !/e1: 편집/.test(c) && /e2: 편집인데 지킬 것이 없다/.test(c) && !/e3: (?:편집|Muse 편집)/.test(c) && /e4: Muse 편집에 'ONLY change …'/.test(c), "점검: 편집 — FLUX 는 지킬 것 한 줄 · Muse 는 'ONLY change' 쌓기를 고칠 때까지 멈춤", c);
ok(!STOP.test(d) && price(d, "x1").includes(`약 ${usd(0.21 * 5)} `) && price(d, "x2").includes(`약 ${usd(0.06 * 5)} `), "값: FLUX 3 — 이어 만들기 · 초안은 따로", d);
[a, b, c, d] = await Promise.all([
  dry(J("as", F31, { ...R, refs: [{ asset: "asset://asset-20261225-abc", type: "image", why: "확정 인물 — 얼굴만, 다른 것은 가져오지 않는다" }, ...files("mp4", 1)] })),
  dry(J("many", F31, { ...R, refs: [...files("png", 5), ...files("mp4", 4)] })), dry(J("none", MV, { mode: "multimodal_reference" })),
  dry(J("talk", MV, { prompt: TXT.replace(" No music. No speech.", "") }))]);
ok(/as: FLUX Video 는 BytePlus 에셋 ID 레퍼런스를 받지 않는다/.test(a) && STOP.test(a) && /many: FLUX 3\.1 Video 레퍼런스는 그림 · 영상 · 소리 합쳐 8개까지|many: flux-3\.1-video 레퍼런스는[^\n]*8개까지/.test(b) && /none: 레퍼런스 모드인데 레퍼런스가 없다/.test(c),
  "점검: 에셋 ID · 9개째 레퍼런스 · 빈 레퍼런스 모드는 보내기 전 멈춤", `${a}\n${b}\n${c}`);
const KEEP = "Replace the coat in [Video 1] with a red raincoat. Keep the camera, framing, lighting and timing of [Video 1] unchanged.", OPEN = "The shot opens on [Image 1]. She turns to the window. No music. No speech.";
const bad1 = await dry(J("dur", F31, EDIT(KEEP, { duration: 6 })), J("mute", F31F, { generate_audio: false }), J("ff", MV, { mode: "image_to_video_first", refs: files("png", 1), prompt: "She turns to the window and lifts the latch. No music. No speech." }), J("fl", F31, { mode: "image_to_video_first_last", refs: files("png", 2) }), J("ex", F31, { mode: "extend_video", refs: files("mp4", 1) }), J("ad", MV, { ratio: "adaptive" }));
const fine = await dry(J("auto", F31, EDIT(KEEP, { duration: -1 })), J("open", MV, { mode: "multimodal_reference", refs: files("png", 1), prompt: OPEN }), J("snd", MV, { mode: "multimodal_reference", refs: files("mp3", 1), prompt: "[Audio 1] is the voice of the baker: tone and pace only. She says the line once. " + TXT }));
ok(/dur: FLUX Video 편집은 길이를 정할 수 없다/.test(bad1) && /mute: FLUX Video 는 소리가 늘 들어간다/.test(bad1) && /ff: Muse Video 에는 첫 · 끝 프레임 모드가 없다[^\n]*multimodal_reference/.test(bad1) && /fl: FLUX 3\.1 Video 에는 끝 프레임이 없다/.test(bad1) && /ex: FLUX 3\.1 Video 에는 연장이 없다/.test(bad1) && /ad: muse-video-2\.0 의 text_to_video 는 비율 adaptive/.test(bad1) && !STOP.test(fine),
  "점검: 앱에 없는 모드 · 편집 길이 · 소리 끄기는 보내기 전 멈춤(대신할 길까지)", `${bad1}\n---\n${fine}`);
ok(!STOP.test(d) && /대사도 'No speech\.' 도 없다/.test(d) && /음악 말이 없다 — Muse/.test(d), "점검: Muse — 말 · 음악 말이 없으면 확인할 것(막지 않음)", d);
const one = (id, url = `http://127.0.0.1:${server.address().port}`) => new Promise((done) => {
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"), "--json", "--model", id], { env: { ...process.env, FREEWILL_SD_URL: url, FREEWILL_NB_URL: "http://127.0.0.1:9", USERPROFILE: HOME, HOME, FREEWILL_CATALOG_FILE: catalog } });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.on("close", () => { try { done(JSON.parse(o)); } catch { done({ raw: o }); } });
});
const [has, lacks, off, odd1] = await Promise.all([one(MV), one(F31), one(F31, "http://127.0.0.1:9"), one("kling")]);
ok(has.inApp === true && !has.note && lacks.inApp === false && /앱 목록에 없다/.test(lacks.note) && /프롬프트만/.test(lacks.note) && off.inApp === null && /못 읽었다/.test(off.note) && odd1.inApp === null /* 이미지 앱은 안 읽혀 아직 모른다 */ && /seen\.nanobanana\?\.length && seen\.seedance\?\.length/.test(fs.readFileSync(path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"), "utf8")) && /a\.inApp === false \? "앱에 없는 모델/.test(logic),
  "모델 안내: 앱 목록에 있음 · 없음 · 앱이 꺼져 모름을 가름(없으면 보내기로 안 감)", JSON.stringify({ has: [has.inApp, has.note], lacks: [lacks.inApp, lacks.note], off: [off.inApp, off.note] }));
ok(sent === 0, "보내기 요청은 한 번도 나가지 않음(확인만)");

server.close(); fs.rmSync(TMP, { recursive: true, force: true });
console.log(out.join("\n"));
const bad = out.filter((l) => l.startsWith("✗")).length;
console.log(`${out.length - bad} / ${out.length}`);
process.exitCode = bad ? 1 : 0;
