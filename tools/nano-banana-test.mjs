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
ok(rec && rec.app === "nanobanana" && rec.kind === "image" && rec.tier !== "sota" && /4K 까지/.test(rec.summary) && /8K 안 씀/.test(rec.summary) &&
  /검색 그라운딩 없음/.test(rec.summary) && /앱 모델 목록에 없으면 권하지 않는다/.test(rec.summary) && !rec.useFor.some((u) => /8K|검색/.test(u)),
  "추천표: 나노바나나 3 미리 등록(SOTA 아님 · 4K 까지 · 검색 없음 · 앱에 없으면 안 권함)", JSON.stringify(rec));
// 사용자 12/9 "수정용 · 누끼 · 레이어 편집 작업에만 3 이 좋겠네, 5.5 랑 · 유저가 3 쓰라고 하면 3" — 그 밖은 Pro(SOTA) 그대로
ok(["편집", "누끼", "레이어"].every((u) => rec.useFor.includes(u)) && /Seedream 5.5/.test(rec.summary) && /Pro/.test(rec.summary) && /3 을 말하면 3/.test(rec.summary) &&
  models.models["gemini-3-pro-image"]?.tier === "sota" && models.models["seedream-5-5-261028"]?.useFor.includes("레이어") &&
  models.rules.some((r) => /누끼.*레이어 나누기.*Nano Banana 3 · Seedream 5.5/.test(r) && /앱에 그 기능이 있을 때만/.test(r)),
  "추천표: 나노바나나 3 은 수정 · 누끼 · 레이어용(Seedream 5.5 와 같이), 그 밖은 Pro · 사용자가 말하면 3", JSON.stringify({ rec, rule: models.rules.find((r) => /누끼/.test(r)) }));
const ranks = Object.values(models.models).filter((m) => m.kind === "image").map((m) => m.rank);
ok(new Set(ranks).size === ranks.length, "추천표: 이미지 순위가 겹치지 않음", JSON.stringify(ranks));

// 6) 값 — 앱에 들어오기 전에도 공식 값(4K 까지만 쓰고 8K 값은 안 읽음)
const pricing = JSON.parse(read(path.join(GEN, "official", "pricing.json")));
const p = pricing.models[ID];
ok(p?.byResolution?.["4K"] > 0 && p.byResolution["1K"] > 0 && !Object.keys(p.byResolution).some((k) => /8k/i.test(k)) && p.source === "google",
  "값: 나노바나나 3 공식 달러 값(1K · 2K · 4K, 8K 없음)", JSON.stringify(p));
const ids = withCatalogIds(["앱-모델"]);
ok(ids.includes("앱-모델") && ids.includes(ID) && ids.length === new Set(ids).size, "값: 추천표에 미리 적은 모델도 값을 받아 둠(앱 추가 예정)", JSON.stringify(ids));

console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
