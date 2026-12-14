// 나노바나나 3 미리 세팅(12/9, 요구 R23) — 네트워크 없이.
//   node tools/nano-banana-test.mjs
// 사용자 12/9 "나노바나나 3 나온 듯 · 앱에도 추가할 거고 미리 MCP 세팅 · 검색 기능은 없을 거고 8K 는 과해서 4K · 공식 프롬프트 스킬 잘 연결 · AI Studio 문서로 통일".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const read = (p) => fs.readFileSync(p, "utf8").replace(/^﻿/, "");
const imp = (p) => import(new URL(`file:///${path.join(REPO, p).replace(/\\/g, "/")}`).href);
const { extractDoc } = await imp("connector/docs.js");
const { withCatalogIds } = await imp("sync/pricing.mjs");
const out = [];
const ok = (cond, name, detail = "") => out.push(`${cond ? "✓" : "✗"} ${name}${cond ? "" : `\n    ${String(detail).slice(0, 1200).replace(/\n/g, "\n    ")}`}`);
const ID = "gemini-nano-banana-3";

// 1) 구글 문서는 AI Studio 주소로(옛 ai.google.dev 는 넘겨 주기만 함)
const sources = JSON.parse(read(path.join(REPO, "sync", "sources.json")));
const google = [...sources.docs, ...sources.pricing].filter((d) => d.vendor === "Google");
ok(google.length >= 3 && google.every((d) => /^https:\/\/aistudio\.google\.com\/docs\//.test(d.url)) && !read(path.join(REPO, "sync", "sources.json")).includes("ai.google.dev"),
  "문서 주소: 구글 문서는 AI Studio(aistudio.google.com/docs)로 통일", JSON.stringify(google.map((d) => d.url)));

// 2) 나노바나나 3 → 공식 프롬프트 가이드(official:nano-banana) — VERSIONS 표의 계열 무늬로
const versions = read(path.join(GEN, "official", "VERSIONS.md"));
const rows = [...versions.matchAll(/^\| (`[^|]+`) \| `(official:[\w-]+)` \|/gm)].map((m) => ({ pats: [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]), topic: m[2] }));
const hit = rows.filter((r) => r.pats.some((p) => new RegExp(p).test(ID))).map((r) => r.topic);
ok(hit.includes("official:nano-banana"), "공식 가이드: 나노바나나 3 모델 ID 가 official:nano-banana 에 이어짐", JSON.stringify(hit));

// 3) 가이드 내용 — 모델 고르기 절 · 프롬프트 절 · 한계, 검색 그라운딩 예시 · 코드는 없음
const guide = read(path.join(GEN, "official", "nano-banana", "GUIDE.md"));
ok(/^## Model selection/m.test(guide) && /Nano Banana 3/.test(guide) && /^## Prompting guide and strategies/m.test(guide) && /^## Limitations/m.test(guide) &&
  !/####\s*7\. Grounding with Google Search/.test(guide) && !/google_search/.test(guide) && !/from google import genai/.test(guide) && /aistudio\.google\.com\/docs\/image-generation/.test(guide.split("\n")[0]),
  "공식 가이드: AI Studio 원문 · 모델 고르기 절 포함 · 검색 그라운딩 예시와 코드는 뺌", guide.slice(0, 400));
const nb = sources.docs.find((d) => d.name === "nano-banana");
ok(/검색/.test(nb.skip) && /4K/.test(nb.skip) && /CC BY 4\.0/.test(nb.license), "대응표: 건너뛰는 부분에 '검색 없음 · 4K 까지'", JSON.stringify(nb));

// 4) 뽑기 규칙 자체 — AI Studio 문서 모양(그림 뒤에 붙은 다음 제목 · {% id %} 꼬리표 · 코드 탭)
const FIX = `# Nano Banana image generation  {% id="x" %}

## Model selection  {% id="model-selection" %}

* **Nano Banana 3**: (\`gemini-nano-banana-3\`) 1K, 2K, 4K, and 8K.

## Prompting guide and strategies  {% id="prompt-guide" %}

#### 6. Sequential art  {% id="s" %}

Make a storyboard.

#### 7. Grounding with Google Search  {% id="grounding-with-search" %}

Use Google Search to generate images.

{% tabs %}
  {% tab label="Prompt" %}
  \`\`\`none
  Make a graphic of last night's game
  \`\`\`
  {% /tab %}
  {% tab label="Python" %}
  \`\`\`python
  tools=[{"type": "google_search"}]
  \`\`\`
  {% /tab %}
{% /tabs %}

![score](https://example.com/a.jpg)### Prompts for editing images  {% id="image-editing-prompts" %}

#### 1. Adding and removing elements  {% id="1" %}

Provide an image and describe your change.

## Optional configurations  {% id="o" %}

8K output needs high thinking.
`;
const got = extractDoc(FIX, nb);
ok(/## Model selection/.test(got) && /Make a storyboard/.test(got) && /### Prompts for editing images/.test(got) && /Provide an image/.test(got) &&
  !/last night's game/.test(got) && !/google_search/.test(got) && !/Optional configurations/.test(got),
  "뽑기: 검색 그라운딩 절만 빠지고 바로 뒤 편집 프롬프트 절은 남음", got);

// 5) 추천표 — 미리 등록, SOTA 아님, 4K 까지 · 검색 없음 · 앱에 없으면 안 권함
const models = JSON.parse(read(path.join(GEN, "models.json")));
const rec = models.models[ID];
// 앱 v2026-12-0901: 해상도 1K~8K, 시작 4K(사용자 12/9 "8K 는 너무 과해서 4K") — 8K 는 사용자가 말할 때만
ok(rec && rec.app === "nanobanana" && rec.kind === "image" && rec.tier !== "sota" && /시작은 4K/.test(rec.summary) && /8K 는 사용자가 말할 때만/.test(rec.summary) &&
  /검색 그라운딩 없음/.test(rec.summary) && /앱 목록에 없으면/.test(rec.summary) && !rec.useFor.some((u) => /8K|검색/.test(u)),
  "추천표: 나노바나나 3 (SOTA 아님 · 시작 4K · 8K 는 말할 때만 · 검색 없음 · 앱에 없으면 안 권함)", JSON.stringify(rec));
// 사용자 12/9 "수정용 · 누끼 · 레이어 편집 작업에만 3 이 좋겠네, 5.5 랑 · 유저가 3 쓰라고 하면 3" — 그 밖은 Pro(SOTA) 그대로
ok(["편집", "누끼", "레이어"].every((u) => rec.useFor.includes(u)) && /Seedream 5.5/.test(rec.summary) && /Pro/.test(rec.summary) && /3 을 말하면 3/.test(rec.summary) &&
  models.models["gemini-3-pro-image"]?.tier === "sota" && models.models["seedream-5-5-261028"]?.useFor.includes("레이어") &&
  models.rules.some((r) => /누끼.*레이어 나누기.*Nano Banana 3 · Seedream 5.5/.test(r) && /앱에 그 기능이 있을 때만/.test(r)),
  "추천표: 나노바나나 3 은 수정 · 누끼 · 레이어용(Seedream 5.5 와 같이), 그 밖은 Pro · 사용자가 말하면 3", JSON.stringify({ rec, rule: models.rules.find((r) => /누끼/.test(r)) }));
const ranks = Object.values(models.models).filter((m) => m.kind === "image").map((m) => m.rank);
ok(new Set(ranks).size === ranks.length, "추천표: 이미지 순위가 겹치지 않음", JSON.stringify(ranks));

// 6) 값 — 앱에 들어오기 전에도 공식 값. 8K 도 읽어 둔다(사용자가 8K 를 말하면 카드에 값이 나오게)
const pricing = JSON.parse(read(path.join(GEN, "official", "pricing.json")));
const p = pricing.models[ID];
ok(p?.byResolution?.["4K"] > 0 && p.byResolution["1K"] > 0 && p.byResolution["8K"] > p.byResolution["4K"] && p.source === "google",
  "값: 나노바나나 3 공식 달러 값(1K · 2K · 4K · 8K)", JSON.stringify(p));
const ids = withCatalogIds(["앱-모델"]);
ok(ids.includes("앱-모델") && ids.includes(ID) && ids.length === new Set(ids).size, "값: 추천표에 미리 적은 모델도 값을 받아 둠(앱 추가 예정)", JSON.stringify(ids));

// 7) 보내기 — 해상도를 비우면 앱의 시작 값(startResolution · 나노바나나 3 은 4K), 칸이 없는 모델은 지금처럼 맨 위, 적으면 적은 대로(8K)
//    나노바나나 앱 세션 12/9: "커넥터가 해상도를 비우면 8K 로 채워 보낸다 — 4K 로". 가짜 앱 · 임시 홈(진짜 앱 · 사용자 폴더 · 사용 기록을 안 건드림, R16)
{
  const http = await import("node:http"), os = await import("node:os"), { execFile } = await import("node:child_process");
  const SPECS = `const MODEL_SPECS = {
  "gemini-nano-banana-3": { resolutions: ["1K", "2K", "4K", "8K"], startResolution: "4K", aspects: ["auto", "1:1", "16:9"], refLimit: 14, showBackground: true },
  "gemini-3-pro-image": { resolutions: ["1K", "2K", "4K"], aspects: ["auto", "1:1", "16:9"], refLimit: 14 },
};`;
  const json = (a, o) => { a.writeHead(200, { "Content-Type": "application/json" }); a.end(JSON.stringify(o)); };
  const server = http.createServer((q, a) => {
    const u = new URL(q.url, "http://x");
    if (u.pathname === "/") { a.writeHead(200, { "Content-Type": "text/html" }); return a.end('<meta name="nb-csrf" content="tok">'); }
    if (u.pathname === "/static/app.js") { a.writeHead(200); return a.end(SPECS); }
    if (u.pathname === "/api/projects") return json(a, { projects: [{ pid: "p1", name: "시험탭" }], active: "p1", features: ["agent_pid"], restoring: false });
    if (u.pathname === "/api/billing/state") return json(a, { ok: true, confirmed: true, team_id: "t1", project_id: "pj1" });
    if (u.pathname === "/api/billing/catalog") return json(a, { teams: [{ id: "t1", name: "시험팀" }], projects: [{ id: "pj1", name: "시험프로젝트" }] });
    if (u.pathname === "/api/settings") return json(a, { model: "gemini-3-pro-image", resolution: "1K", aspect: "auto", count: 1, output_format: "png", openai_bg_transparent: false });
    json(a, {});
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fw-nb3-"));
  const jobs = path.join(tmp, "jobs.json"), catalog = path.join(tmp, "catalog.json");
  const PROMPT = "A red apple on a wooden table, soft window light";
  fs.writeFileSync(jobs, JSON.stringify({ tab: "시험탭", jobs: [
    { name: "nb3", model: ID, prompt: PROMPT }, { name: "pro", model: "gemini-3-pro-image", prompt: PROMPT }, { name: "nb3_8k", model: ID, resolution: "8K", prompt: PROMPT },
  ] }));
  fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: models.models, pricing: pricing.models }));
  const t = await new Promise((done) => execFile(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-nanobanana.mjs"), "--dry-run", jobs], {
    encoding: "utf8", timeout: 60000,
    env: { ...process.env, USERPROFILE: tmp, HOME: tmp, APPDATA: tmp, LOCALAPPDATA: tmp, TEMP: tmp, TMP: tmp, FREEWILL_NB_URL: `http://127.0.0.1:${server.address().port}`,
      FREEWILL_SD_URL: "http://127.0.0.1:1", FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog },
  }, (e, so, se) => done(`${so}${se}`)));
  server.close();
  ok(/1\. nb3 · gemini-nano-banana-3 · 4K ·/.test(t) && /2\. pro · gemini-3-pro-image · 4K ·/.test(t) && /3\. nb3_8k · gemini-nano-banana-3 · 8K ·/.test(t) && !/1\. nb3 · [^\n]* 8K/.test(t),
    "보내기: 해상도를 비우면 앱의 시작 값(나노바나나 3 은 4K) · 시작 값이 없는 모델은 맨 위 · 8K 는 적었을 때만", t);
  ok(/예상 값\(공식 달러\)[^\n]*\$0\.11/.test(t.split("2. pro")[0]) && /\$0\.34/.test(t.split("3. nb3_8k")[1] || ""),
    "보내기: 확인 카드 예상 값 — 4K $0.113 · 8K 는 적었을 때 $0.34", t);
  fs.rmSync(tmp, { recursive: true, force: true });
}

// 8) 앱 표(app-rules 자동 표)와 앱 읽기 — 시작 해상도를 괄호로
const { nanobananaTable, readNanobanana } = await imp("sync/app-tables.js");
const table = nanobananaTable(readNanobanana(`const MODEL_SPECS = { "${ID}": { resolutions: ["1K","2K","4K","8K"], startResolution: "4K", aspects: ["auto"], refLimit: 14 } }; const SOTA_MODELS = [];`));
const rla = read(path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"));
ok(/1K \/ 2K \/ 4K \/ 8K \(4K\)/.test(table) && /"startResolution"/.test(rla) && /비우면 \$\{start\}/.test(rla),
  "앱 표 · 앱 읽기: 나노바나나 3 해상도에 시작 값(4K) 표시 · 새 칸 startResolution 을 아는 칸으로", table);

// 9) 모양이 바뀌어도 맞게 읽기(12/14, 요구 R27)
// 9-1) 앱 코드가 MODEL_SPECS 를 '정의' 앞에서 먼저 쓴다(앱 v2026-12-0901~) — 글자만 찾으면 엉뚱한 묶음을 읽어 모델 목록이 비거나 설정 이름이 모델로 나왔다
//      (12/9~12/14: 이 PC 앱 읽기에서 나노바나나 모델 0개 · 동기화 알림에 aspect · resolution … 이 '새 옵션 칸' · '값 없는 모델'로)
const USE_FIRST = `function q(d) { const s = MODEL_SPECS[d.model] || { aspect: "auto", resolution: "1K", count: 1 }; return s; }\n` +
  `const MODEL_SPECS = {\n  "${ID}": { resolutions: ["1K","2K","4K","8K"], startResolution: "4K", aspects: ["auto"], refLimit: 14 },\n  "gemini-3-pro-image": { resolutions: ["1K","2K","4K"], aspects: ["auto"], refLimit: 14 },\n};\nconst SOTA_MODELS = ["gemini-3-pro-image"];\n`;
const readIds = readNanobanana(USE_FIRST).models.map((m) => m.id);
const syncSrc = read(path.join(REPO, "sync", "sync.mjs"));
{
  const http = await import("node:http"), os = await import("node:os"), { execFile } = await import("node:child_process");
  const srv = http.createServer((q, a) => {
    if (q.url.startsWith("/static/app.js")) { a.writeHead(200); return a.end(USE_FIRST); }
    if (q.url.startsWith("/api/version")) { a.writeHead(200, { "Content-Type": "application/json" }); return a.end(JSON.stringify({ version: "v2026-12-0901" })); }
    a.writeHead(404); a.end("{}");
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fw-rla-"));
  const o = await new Promise((done) => execFile(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"), "--json"], { encoding: "utf8", timeout: 60000,
    env: { ...process.env, USERPROFILE: tmp, HOME: tmp, APPDATA: tmp, LOCALAPPDATA: tmp, FREEWILL_NB_URL: `http://127.0.0.1:${srv.address().port}`, FREEWILL_SD_URL: "http://127.0.0.1:1", FREEWILL_CATALOG_FILE: "" } }, (e, so) => done(so)));
  srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  let ids = []; try { ids = (JSON.parse(o).models || []).filter((m) => m.app === "nanobanana").map((m) => m.id); } catch {}
  ok(JSON.stringify(readIds) === JSON.stringify([ID, "gemini-3-pro-image"]) && JSON.stringify(ids.sort()) === JSON.stringify(["gemini-3-pro-image", ID].sort()) &&
    /s\.search\(\/\\bMODEL_SPECS\\s\*=\\s\*\\\{\/\)/.test(syncSrc),
    "앱 코드: MODEL_SPECS 를 정의보다 앞에서 써도 모델 목록을 맞게 읽음(앱 표 · 이 PC 앱 읽기 · 동기화 감시)", JSON.stringify({ readIds, ids, o: String(o).slice(0, 300) }));
}
// 9-2) AI Studio 문서 새 모양(12/14) — 제목 끝 {#id} 꼬리표, 코드 탭이 꼬리표 대신 맨 줄 이름(Python …) + 코드 블록
const NEW_FMT = `## Prompting guide and strategies {#prompt-guide}\n\n#### 6. Sequential art {#6}\n\nTemplate\n\n\`\`\`none\nA comic panel of [subject].\n\`\`\`\n\nPython\n\n\`\`\`python\nfrom google import genai\n\`\`\`\n\nREST\n\n\`\`\`bash\ncurl -s x\n\`\`\`\n\n` +
  `#### 7. Grounding with Google Search {#grounding-with-search}\n\nUse Google Search.\n\nPrompt\n\n\`\`\`none\nMake a graphic of last night's game\n\`\`\`\n\n### Prompts for editing images {#image-editing-prompts}\n\nEdit text.\n\n## Optional configurations {#optional}\n\nAspect ratios.\n`;
const ext = extractDoc(NEW_FMT, nb);
ok(/^## Prompting guide and strategies$/m.test(ext) && /A comic panel of \[subject\]/.test(ext) && /^Template$/m.test(ext) && !/from google import|curl -s/.test(ext) && !/^(Python|REST)$/m.test(ext) &&
  !/last night's game/.test(ext) && /### Prompts for editing images/.test(ext) && !/Optional configurations/.test(ext),
  "공식 문서 새 모양: {#id} 제목 · 맨 줄 탭 이름 — 템플릿은 남고 코드 · 탭 이름 · 검색 예시는 빠짐", ext);

console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
