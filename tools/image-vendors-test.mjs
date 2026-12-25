// 새 회사 이미지 모델 — FLUX · Recraft · Ideogram · Muse(앱 v2026-12-2501~, 요구 R35) — 네트워크 없이.
//   node tools/image-vendors-test.mjs
// 사용자 12/25 "우리 프리윌 mcp... 이미지/비디오 모델 많아졋어. 가이드 넣어야해 프롬프트... 만드는 방법이랑".
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const read = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
const imp = (p) => import(new URL(`file:///${path.join(REPO, p).replace(/\\/g, "/")}`).href);
const out = [];
const ok = (cond, name, detail = "") => out.push(`${cond ? "✓" : "✗"} ${name}${cond ? "" : `\n    ${String(detail).slice(0, 2500).replace(/\n/g, "\n    ")}`}`);
const FLUX = "flux-3.1-image", RC = "recraftv4_1", RCP = "recraftv4_1_pro", RCV = "recraftv4_1_vector", RCPV = "recraftv4_1_pro_vector", IDEO = "ideogram-4-6", MUSE = "muse-image-2.0";
const ALL = [FLUX, RC, RCP, RCV, RCPV, IDEO, MUSE];

// 1) 공식 가이드 — VERSIONS 표의 계열 무늬로 이어지고, 다른 모델에는 안 붙는다
const versions = read(path.join(GEN, "official", "VERSIONS.md"));
const rows = [...versions.matchAll(/^\| (`[^|]+`) \| `(official:[\w-]+)` \|/gm)].map((m) => ({ pats: [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]), topic: m[2] }));
const topics = (id) => rows.filter((r) => r.pats.some((p) => new RegExp(p).test(id))).map((r) => r.topic).sort().join(" ");
const WANT = { [FLUX]: "official:flux-image official:flux-image-edit official:flux-image-layout official:flux-image-refs official:flux-image-text", [IDEO]: "official:ideogram official:ideogram-json official:ideogram-text", [MUSE]: "official:muse-image" };
for (const r of [RC, RCP, RCV, RCPV]) WANT[r] = "official:recraft";
const NEW = /official:(flux-image|recraft|ideogram|muse-image)/;   // 이미지 문서 — FLUX · Muse 영상 문서(R37)는 flux-muse-video-test 가 본다
ok(ALL.every((id) => topics(id) === WANT[id]) && ["gpt-image-2.6-sunburst", "seedream-5-5-261028", "gemini-3-pro-image", "flux-3.1-video", "muse-video-2.0"].every((id) => !NEW.test(topics(id))),
  "공식 가이드: 새 이미지 모델 7개가 제 회사 문서로 이어지고 다른 모델 · 영상 모델에는 안 붙음", JSON.stringify(ALL.map((id) => [id, topics(id)])));

// 2) 사내 쓰는 법 — 모델마다 한 절, 전용 칸이 그 절에 있다
const doc = read(path.join(GEN, "references", "image-prompting.md")).replace(/\r\n/g, "\n");
const sec = (n) => doc.split(new RegExp(`^## ${n}\\. `, "m"))[1]?.split(/^## \d+\. /m)[0] || "";
ok(/^FLUX/.test(sec(11)) && /`grounding`/.test(sec(11)) && /`source`/.test(sec(11)) && /^Recraft/.test(sec(12)) && ["colors", "background_color", "style_match"].every((k) => sec(12).includes(`\`${k}\``)) &&
  /그림체만/.test(sec(12)) && /^Ideogram/.test(sec(13)) && /`magic_prompt`/.test(sec(13)) && /\[y_min, x_min, y_max, x_max\]/.test(sec(13)) && /한글은 틀리거나 빠질 수 있다/.test(sec(13)) &&
  /^Muse/.test(sec(14)) && /인터넷을 찾아보지 않는다/.test(sec(14)) && /유명인/.test(sec(14)),
  "쓰는 법: image-prompting 11~14절 — 틀 · 글자 · 레퍼런스 · 전용 칸", [11, 12, 13, 14].map((n) => sec(n).slice(0, 80)).join("\n"));
const samples = [11, 12, 13, 14].map((n) => /^`(\{"name".*\})`$/m.exec(sec(n))?.[1]).map((t) => { try { return JSON.parse(t); } catch { return null; } });
ok(samples.every((j) => j && ALL.includes(j.model) && j.prompt), "쓰는 법: 절마다 jobs.json 예가 맞는 JSON 이고 모델 ID 가 앱의 것", JSON.stringify(samples));
ok(/11절.*12절.*13절.*14절/.test(read(path.join(GEN, "GUIDE.md"))) && ["grounding", "colors", "style_match", "magic_prompt"].every((k) => read(path.join(GEN, "references", "send-nanobanana.md")).includes(k)),
  "지침: 4단계가 11~14절을 가리키고 보내기 문서에 전용 칸이 있음");

// 3) 추천표 — 고를 수 있지만 기본 추천은 아니다
const models = JSON.parse(read(path.join(GEN, "models.json")));
const M = models.models;
ok(ALL.every((id) => M[id]?.app === "nanobanana" && M[id].kind === "image" && M[id].tier !== "sota" && M[id].rank > 15) && M["gpt-image-2.6-sunburst"].rank === 1 &&
  models.rules.some((r) => /^FLUX · Recraft · Ideogram · Muse/.test(r) && /기본 추천이 아니다/.test(r) && /한글이 핵심이면 GPT/.test(r)) && ["kling-3.0", "kling-3.0-omni"].every((id) => M[id]?.kind === "video" && M[id].tier === "other" && /출시 예정/.test(M[id].summary) && !/4\.0 을 쓰고/.test(M[id].summary)),
  "추천표: 새 모델은 선택지(기본 추천 순위는 그대로) · 앱에 든 클링 3.0 두 개도(아직 잠김이라고) 등록", JSON.stringify(ALL.map((id) => M[id]?.tier)));

// 4) 값 파서 — 문서 모양 조각으로
const { parseBfl, parseRecraft, parseIdeogram, parseMeta } = await imp("sync/pricing.mjs");
const card = (q, a, b) => `{\\"apiEndpoint\\":\\"/v1/flux-3.1-image\\",\\"imageTierRates\\":{\\"tier1k\\":${a},\\"tier1_5k\\":2.4,\\"tier2k\\":${b}},\\"footnotes\\":[\\"1K≈1 MP, 1.5K≈2 MP, 2K≈4 MP\\"],\\"title\\":[{\\"text\\":\\"FLUX 3.1 Image ${q}\\"}]}`;
const bfl = (promo) => parseBfl(`x ${card("Fast", 1.5, 4)} ${card("Quality", 3, 6)} ${promo ? `\\"promos\\":{\\"/v1/flux-3.1-image\\":{\\"discount\\":0.25,\\"badge\\":\\"25% off until 31 Dec\\"}}` : ""}`)[FLUX];
ok(bfl(true)?.byQuality?.fast?.["2K"] === 0.04 && bfl(true).byQuality.quality["1K"] === 0.03 && bfl(true).byResolution["2K"] === 0.06 && bfl(true).tierPixels["2K"] === 4e6 && /전 정가/.test(bfl(true).basis) && !/할인/.test(bfl(false).basis),
  "값: FLUX — 품질 · 크기마다, 행사 할인은 빼고 정가(행사가 끝나면 문구도 사라짐)", JSON.stringify([bfl(true), bfl(false)]));
const rc = parseRecraft("| [V4.1](https://x) | \\$0.035 | 35 |\n| [V4.1 Pro Vector](https://x) | \\$0.30 | 300 |\n\nGenerating with style references also creates a style, which adds \\$0.005 per request.\n");
ok(rc[RC]?.perImageUsd === 0.035 && rc[RCPV]?.perImageUsd === 0.3 && rc[RC].refOnceUsd === 0.005, "값: Recraft — 표 이름이 앱 모델 ID 로, 그림체 값은 요청마다 한 번", JSON.stringify(rc));
const idl = (q, k, usd, ref = "") => `<tr data-pricing-price="US $${usd}" data-pricing-search="ideogram 4.6 generate ${q} ${k}${ref} /v2/image/generate/ideogram-4-6">`;
const ideo = parseIdeogram(idl("medium", "2k", "0.06") + idl("high", "2k", "0.10") + idl("high", "2k", "0.22", " with source images"))[IDEO];
ok(ideo?.byQuality.high["2K"] === 0.1 && ideo.withRefByQuality.high["2K"] === 0.22 && ideo.byResolution["2K"] === 0.1, "값: Ideogram — 대표 값은 우리 기본 품질(high) · 레퍼런스가 있으면 다른 값", JSON.stringify(ideo));
ok(parseMeta("| `muse-image-2.0` | Generated image | $0.01 per image |")[MUSE]?.perImageUsd === 0.01, "값: Muse — 장당 하나");
const pricing = JSON.parse(read(path.join(GEN, "official", "pricing.json"))).models;
ok(ALL.every((id) => pricing[id]?.currency === "USD" && (pricing[id].perImageUsd > 0 || pricing[id].byResolution?.["2K"] > 0)), "값: 공식 값 파일에 새 모델 7개가 모두 있음", JSON.stringify(ALL.map((id) => pricing[id])));

// 5) 앱 표 — 계열이 모델마다 쪼개지지 않고 전용 칸이 보인다
const SPECS = `const MODEL_SPECS = {
  "seedream-5-5-261028": { resolutions: ["1K","1.5K","2K","4K"], aspects: ["auto","1:1","16:9"], showQuality: false, refLimit: 10 },
  "gemini-3-pro-image": { resolutions: ["1K","2K","4K"], aspects: ["auto","1:1","16:9"], refLimit: 14 },
  "gpt-image-2.6-sunburst": { resolutions: ["1K","2K","4K"], qualities: ["low","medium","high","xhigh","max"], showQuality: true, aspects: ["auto","1:1","16:9","custom"], refLimit: 16, showBackground: true, formats: ["png"] },
  "${FLUX}": { vendor: "bfl", opts: ["grounding"], source: true, custom: { align: 1, min_px: 250000 }, aspects: ["auto","1:1","16:9","custom"], resolutions: ["1K","2K","4K"], showQuality: true, qualities: ["fast","quality"], startResolution: "2K", defaultQuality: "quality", refLimit: 10 },
  "${RC}": { vendor: "recraft", opts: ["colors","background_color","style_match"], aspects: ["auto","1:1","16:9"], resolutions: ["1K"], showQuality: false, refLimit: 10 },
  "${RCP}": { vendor: "recraft", opts: ["colors","background_color","style_match"], aspects: ["auto","1:1","16:9"], resolutions: ["2K"], showQuality: false, refLimit: 10 },
  "${RCV}": { vendor: "recraft", opts: ["colors","background_color","style_match"], aspects: ["auto","1:1","16:9"], resolutions: ["SVG"], showResolution: false, showQuality: false, refLimit: 10 },
  "${IDEO}": { vendor: "ideogram", opts: ["magic_prompt"], source: true, custom: { align: 32 }, aspects: ["auto","1:1","2:3","16:9","custom"], resolutions: ["1K","2K","4K"], showQuality: true, qualities: ["low","medium","high"], showBackground: true, startResolution: "2K", defaultQuality: "high", refLimit: 5 },
  "${MUSE}": { vendor: "meta", opts: [], custom: { align: 1, grid: 16 }, aspects: ["auto","1:1","3:2","16:9","custom"], resolutions: ["1K","2K"], showQuality: false, startResolution: "2K", refLimit: 10 },
};
const SOTA_MODELS = ["gemini-3-pro-image", "gpt-image-2.6-sunburst", "${FLUX}", "${RCP}", "${IDEO}", "${MUSE}"];`;
const { nanobananaTable, readNanobanana } = await imp("sync/app-tables.js");
const table = nanobananaTable(readNanobanana(SPECS));
const rules = read(path.join(GEN, "references", "app-rules.md"));
ok(/flux-3\.1-image[^\n]*원본 크기\(source\)[^\n]*grounding/.test(table) && /recraftv4_1`[^\n]*colors · background_color · style_match/.test(table) && /Recraft `recraftv4_1_pro`/.test(rules) && !/recraftv4_1_pro_vector `recraftv4_1_pro_vector`/.test(rules),
  "앱 표: 전용 칸 · 원본 크기가 보이고 Recraft 네 모델이 한 계열", table);

// 6) 보내기 — 가짜 앱 · 임시 홈(진짜 앱 · 사용자 폴더 · 사용 기록을 안 건드림, R16), 확인만
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fw-iv-"));
const json = (a, o) => { a.writeHead(200, { "Content-Type": "application/json" }); a.end(JSON.stringify(o)); };
const server = http.createServer((q, a) => {
  const u = new URL(q.url, "http://x");
  if (u.pathname === "/") { a.writeHead(200, { "Content-Type": "text/html" }); return a.end('<meta name="nb-csrf" content="tok">'); }
  if (u.pathname === "/static/app.js") { a.writeHead(200); return a.end(SPECS); }
  if (u.pathname === "/api/projects") return json(a, { projects: [{ pid: "p1", name: "시험탭" }], active: "p1", features: ["agent_pid"], restoring: false });
  if (u.pathname === "/api/billing/state") return json(a, { ok: true, confirmed: true, team_id: "t1", project_id: "pj1" });
  if (u.pathname === "/api/billing/catalog") return json(a, { teams: [{ id: "t1", name: "시험팀" }], projects: [{ id: "pj1", name: "시험프로젝트" }] });
  // 앱은 전용 칸을 설정 답의 vendor_opts 안에 둔다 — 요청에는 다른 설정과 나란히
  if (u.pathname === "/api/settings") return json(a, { model: "gemini-3-pro-image", resolution: "1K", aspect: "auto", quality: "medium", count: 1, output_format: "png", openai_bg_transparent: false,
    vendor_opts: { grounding: "off", magic_prompt: false, colors: [], background_color: "", style_match: "flexible" } });
  json(a, {});
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const png = (name, w, h) => { const b = Buffer.alloc(64); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(13, 8); b.write("IHDR", 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); const p = path.join(tmp, name); fs.writeFileSync(p, b); return p; };
const REF = [{ path: png("ref.png", 2048, 2048), why: "the room only — people are described in the text" }];
const catalog = path.join(tmp, "catalog.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: M, pricing }));
const P = "A quiet kitchen at dawn, soft window light from the left";
let no = 0;
const WORK = path.join(tmp, "work"); fs.mkdirSync(WORK);
const dry = (jobs, more = {}) => new Promise((done) => {
  const f = path.join(tmp, `jobs${++no}.json`);
  fs.writeFileSync(f, JSON.stringify({ tab: "시험탭", ...more, jobs: jobs.map((j, i) => ({ name: `j${i + 1}`, prompt: P, ...j })) }));
  execFile(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-nanobanana.mjs"), "--dry-run", f], { encoding: "utf8", timeout: 60000,
    env: { ...process.env, USERPROFILE: tmp, HOME: tmp, APPDATA: tmp, LOCALAPPDATA: tmp, TEMP: tmp, TMP: tmp, FREEWILL_NB_URL: `http://127.0.0.1:${server.address().port}`, FREEWILL_SD_URL: "http://127.0.0.1:1",
      FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog } }, (e, so, se) => done(`${so}${se}`));
});
const JSONP = JSON.stringify({ high_level_description: "A jazz poster.", compositional_deconstruction: { background: "Deep navy.", elements: [{ type: "text", bbox: [30, 50, 140, 950], text: "BLUE HOUR", desc: "Bold headline." }] } });
const [four, good, refs, placed, ...bads] = await Promise.all([
  dry([{ model: "seedream-5-5-261028", resolution: "4K", aspect: "16:9" }, { model: "seedream-5-5-261028", resolution: "2K", aspect: "1:1", prompt: `SCENE CONTEXT\n${P}\n\nOPTICS: 50mm` }, { model: MUSE, prompt: `${P} <point>500 500</point>` }]),
  dry([{ model: FLUX }, { model: FLUX, quality: "fast", grounding: "auto", aspect: "16:9" }, { model: RC, colors: ["#0B3D91", "#F5C46B"], background_color: "#FFFFFF" }, { model: RCV },
    { model: IDEO, prompt: JSONP, aspect: "2:3" }, { model: IDEO, quality: "low", magic_prompt: "false" }, { model: MUSE, count: 4, aspect: "3:2" }, { model: "gpt-image-2.6-sunburst" }, { model: FLUX, aspect: "custom", custom_w: 3000, custom_h: 2600 }]),
  dry([{ model: FLUX, refs: REF, resolution: "source" }, { model: IDEO, refs: REF, quality: "high" }, { model: RC, refs: REF, style_match: "precise" }]),
  dry([{ model: RCV, scene: "S010", cut: "C0010" }, { model: RC, scene: "S010", cut: "C0010" }], { work: WORK, code: "TST" }),
  dry([{ model: FLUX, resolution: "source" }]), dry([{ model: FLUX, refs: REF, resolution: "source", aspect: "16:9" }]), dry([{ model: MUSE, grounding: "auto" }]),
  dry([{ model: "gemini-3-pro-image", colors: ["#FFFFFF"] }]), dry([{ model: RC, style_match: "precise" }]), dry([{ model: FLUX, quality: "high" }]), dry([{ model: IDEO, refs: Array(6).fill(REF[0]) }]),
]);
server.close();
fs.rmSync(tmp, { recursive: true, force: true });
const line = (t, n) => (t.split(new RegExp(`(?:^|\\n) *${n}\\. j${n} `))[1] || "").split(/\n *\d+\. j\d+ /)[0];
ok(/2K · auto[^\n]*quality/.test(line(good, 1)) && /\$0\.06/.test(line(good, 1)) && /high/.test(line(good, 5).split("\n")[0]) && /\$0\.1\b|\$0\.10/.test(line(good, 5)) && /max/.test(line(good, 8).split("\n")[0]) && /1:1/.test(line(good, 8).split("\n")[0]),
  "보내기: 품질을 비우면 맨 위(FLUX quality · Ideogram high · GPT max), 비율은 GPT 만 1:1 · 그 밖 auto", good);
ok(/grounding auto/.test(line(good, 2)) && /\$0\.04/.test(line(good, 2)) && /colors #0B3D91 #F5C46B/.test(line(good, 3)) && /\$0\.035/.test(line(good, 3)) && !/무시|앱에 없는/.test(good),
  "보내기: 전용 칸이 카드에 보이고 '앱에 없는 설정'이라고 잘못 알리지 않음", good);
ok(/\$0\.08/.test(line(good, 4)) && /놓을 곳[^\n]*\.svg/.test(line(placed, 1)) && /놓을 곳[^\n]*\.png/.test(line(placed, 2)), "보내기: 벡터 모델 결과는 .svg 로 안내", placed);
ok(/\$0\.03/.test(line(good, 6)) && /\$0\.04/.test(line(good, 7)), "보내기: 예상 값 — Ideogram low $0.03 · Muse 4장 $0.04", `${line(good, 6)}\n${line(good, 7)}`);
ok(/\$0\.13/.test(line(good, 9)) && /2\.5K 구간/.test(line(good, 9)), "보내기: custom 크기는 총 픽셀로 값 구간을 고름(FLUX 7.8백만 화소 → 2.5K)", line(good, 9));
ok(/원본 크기/.test(line(refs, 1)) && /\$0\.06/.test(line(refs, 1)) && /\$0\.22/.test(line(refs, 2)) && /\$0\.040/.test(line(refs, 3)) && /j3 — Recraft 는 레퍼런스의 그림체만/.test(refs),
  "보내기: 레퍼런스가 있을 때 값 — 원본 크기는 첫 장의 픽셀로 · Ideogram high $0.22 · Recraft +$0.005 와 그림체 안내", refs);
// 12/25 순회 점검 — 4K 를 1:1 로 셈해 값 표를 넘겨 '값 모름'이던 것 · 시키지 않은 4K · 남의 표기
ok(/\$0\.079/.test(line(four, 1)) && /j1 — 4K 다/.test(four) && !/j2[^\n]*4K 다/.test(four), "보내기: 시드림 4K 도 값이 나오고, 4K 를 시켰는지 되짚음", four);
ok(/j2 — 다른 모델의 틀이 섞였다: SCENE CONTEXT/.test(four) && /j3 — 다른 모델의 틀이 섞였다: <point>/.test(four) && !/틀이 섞였다/.test(good), "보내기: 이미지에 남의 표기가 섞이면 알림(막지 않음)", four);
const STOP = [/source\(원본 크기\)는 레퍼런스가 있을 때만/, /첫 레퍼런스의 비율까지 따른다/, /grounding/, /colors/, /style_match/, /fast, quality/, /5장/];
ok(bads.every((t, i) => STOP[i].test(t) && !/예상 값\(공식 달러\)/.test(t)), "보내기: 모델에 없는 칸 · 레퍼런스 없는 source · 없는 품질 · 상한 넘는 레퍼런스는 보내기 전에 멈춤", bads.map((t, i) => `[${i}] ${STOP[i].test(t)} ${t.slice(0, 350)}`).join("\n"));

console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
