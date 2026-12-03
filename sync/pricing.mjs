// 공식 값(달러) 문서를 읽어 official/pricing.json 을 만든다 — 에이전트가 생성 전에 비용을 어림할 때 쓴다(모양은 catalog-schema.md).
// 출처는 세 곳의 마크다운 문서(sources.json 의 "pricing"): BytePlus 모델 값표 · Google AI Studio 값표 · OpenAI 값표.
// 파서는 글만 읽는 순수 함수(네트워크 없음) — 문서 모양이 바뀌어 못 읽으면 빈 결과를 돌려주고, 부르는 쪽이 알림으로 돌린다.
//
//   node sync/pricing.mjs --print              공식 문서를 받아 결과 JSON 과 못 찾은 모델을 출력
//   node sync/pricing.mjs --write              official/pricing.json 을 씀(내용이 바뀐 때만 — 같으면 updated 도 그대로)
//   node sync/pricing.mjs --offline <폴더>     bp.md · g.md · oa.md(있으면 nb.js · sd.ts 도)를 폴더에서 읽음

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readNanobanana, readSeedance } from "./app-tables.js";

const SYNC_DIR = path.dirname(fileURLToPath(import.meta.url));
const PRICING_PATH = path.join(SYNC_DIR, "..", "plugins", "freewill-studio", "skills", "freewill-generate", "official", "pricing.json");
const APP_URLS = {
  nanobanana: "https://raw.githubusercontent.com/productionkhu-tech/freewill-nanobanana/main/static/app.js",
  seedance: "https://raw.githubusercontent.com/productionkhu-tech/freewill-seedance/main/src/store.ts",
};

// ---------------------------------------------------------------- 문서 이름 → 앱 모델 ID 대응표
// BytePlus 영상 값표는 표시 이름("Dreamina Seedance 2.5")으로 적혀 있어 앱 모델 ID 로 직접 이어 준다. 새 모델은 여기에 한 줄 더한다.
const BYTEPLUS_VIDEO_NAMES = {
  "dreamina seedance 2.5": "dreamina-seedance-2-5-260628",
  "dreamina seedance 2.5 flash": "dreamina-seedance-2-5-flash-261115",
  "dreamina seedance 2.0": "dreamina-seedance-2-0-260128",
  "dreamina seedance 2.0 fast": "dreamina-seedance-2-0-fast-260128",
  "dreamina seedance 2.0 mini": "dreamina-seedance-2-0-mini-260615",
};
// BytePlus 이미지 값표의 모델 ID → 앱 모델 ID (시드림은 문서에 `dola-` 가 붙고 앱에는 없다)
const BYTEPLUS_IMAGE_IDS = {
  "dola-seedream-5-5-261028": "seedream-5-5-261028",
  "dola-seedream-5-0-pro-260628": "seedream-5-0-pro-260628",
  "dola-seedream-5-0-flash-260915": "seedream-5-0-flash-260915",
  "seedream-4-5-251128": "seedream-4-5-251128",
};
// Google 은 문서 절의 id 가 앱 모델 ID 와 같고, OpenAI 는 모델 이름이 같다 — 따로 대응표가 없다.

const num = (s) => Number(String(s).replace(/,/g, ""));
const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const unescape = (s) => String(s).replace(/\\([-_>*()])/g, "$1");
const resKey = (s) => String(s).trim().toLowerCase();   // 앱 표기: 480p · 1080p · 4k

// ---------------------------------------------------------------- BytePlus
export function parseBytePlus(md) {
  const models = {};
  const lines = md.split(/\r?\n/);

  // 영상 — "Input without video" 표만(16:9 · 5초 · 입력 영상 없음). 머리 줄(|Resolution |480p |…)로 열을 맞춘다.
  let cols = null, withoutVideo = false;
  for (const line of lines) {
    if (/^\*\*Input without video\*\*/i.test(line.trim())) { withoutVideo = true; cols = null; continue; }
    if (/^\*\*Input with video\*\*/i.test(line.trim()) || /^#{1,6}\s/.test(line)) { withoutVideo = false; cols = null; continue; }
    if (!withoutVideo || !line.startsWith("|")) continue;
    const c = cells(line);
    if (/^resolution$/i.test(c[0])) { cols = c.slice(1).map(resKey); continue; }
    const id = BYTEPLUS_VIDEO_NAMES[c[0]?.toLowerCase()];
    if (!id || !cols) continue;
    const byResolution = {};
    c.slice(1).forEach((cell, i) => {
      const m = /\$([\d.]+)\s+per second/.exec(cell);   // "Not supported" 는 건너뜀 = 그 해상도 없음
      if (m && cols[i]) byResolution[cols[i]] = Number(m[1]);
    });
    if (Object.keys(byResolution).length) {
      models[id] = { vendor: "BytePlus", kind: "video", unit: "per_second", currency: "USD", byResolution, basis: "16:9 · 5초 · 입력 영상 없음 기준", source: "byteplus" };
    }
  }

  // 이미지 — |모델 ID |입력 이미지 |출력 이미지| 표. 출력은 장당 값(단일 값 또는 출력 총 픽셀 구간별).
  for (const line of lines) {
    if (!line.startsWith("|")) continue;
    const c = cells(line);
    const id = BYTEPLUS_IMAGE_IDS[unescape(c[0] || "").replace(/`/g, "")];
    if (!id || c.length < 3) continue;
    models[id] = { vendor: "BytePlus", kind: "image", unit: "per_image", currency: "USD", ...imageOutput(c[2]), ...imageInput(c[1]), basis: "출력 이미지 장당 · 단일 이미지 생성 기준", source: "byteplus" };
  }
  return models;
}

// 입력 이미지 값: "$0.008" · "Free" · "First image: Free … From the second image: $0.003"
function imageInput(cell) {
  const second = /second image:\s*\$([\d.]+)/i.exec(cell);
  if (second) return { refImageUsd: Number(second[1]), refNote: "첫 장 무료 · 둘째 장부터" };
  const m = /^\s*\$([\d.]+)/.exec(cell);
  if (m) return { refImageUsd: Number(m[1]) };
  if (/^\s*free\s*$/i.test(cell)) return { refImageUsd: 0 };
  return {};
}

// 출력 이미지 값. 구간 글(`P ≤ 2.61 million`, `… < P ≤ 2048² × 1.05² (4,624,220.16): $0.035`)에서 윗한계를 읽는다. 한계가 없으면(`P > …`) maxPixels 는 null(끝없음).
function imageOutput(cell) {
  const text = unescape(cell).split(/layer decomposition/i)[0];   // 층 분해 값은 쓰지 않는다
  const parts = text.split(/<br>\s*<br>/).filter((p) => /\$[\d.]+/.test(p));
  if (parts.length === 1 && !/P\s*(≤|<|>)/.test(parts[0]) && !/[≤>]/.test(parts[0])) return { perImageUsd: Number(/\$([\d.]+)/.exec(parts[0])[1]) };
  const pixelTiers = [];
  for (const p of parts) {
    const price = /\$([\d.]+)\s*$/.exec(p.trim().replace(/[*\s]+$/, "")) || [...p.matchAll(/\$([\d.]+)/g)].pop();
    if (!price) continue;
    const le = p.lastIndexOf("≤");
    let maxPixels = null;
    if (le >= 0) {
      const rest = p.slice(le + 1);
      const paren = /\(([\d,]+(?:\.\d+)?)\)/.exec(rest), mil = /([\d.]+)\s*million/i.exec(rest), plain = /^\s*([\d,]{6,})/.exec(rest);
      if (paren) maxPixels = Math.ceil(num(paren[1]));
      else if (mil) maxPixels = Math.round(Number(mil[1]) * 1e6);
      else if (plain) maxPixels = num(plain[1]);
    }
    pixelTiers.push({ maxPixels, usd: Number(price[1]) });
  }
  return pixelTiers.length ? { pixelTiers } : {};
}

// ---------------------------------------------------------------- Google
// 문서는 모델마다 `## 이름  {% id="모델id" %}` 절이고 Markdoc 태그({% … %})가 섞여 있다. 표준(Standard) 탭의 "Output price" 칸만 읽는다.
export function parseGoogle(md) {
  const models = {};
  const heads = [...md.matchAll(/^##\s.*\{%\s*id="([^"]+)"\s*%\}/gm)];
  heads.forEach((h, i) => {
    const id = h[1];
    let body = md.slice(h.index + h[0].length, i + 1 < heads.length ? heads[i + 1].index : md.length);
    const batch = body.search(/\{%\s*tab\s+title="Batch"/);
    if (batch >= 0) body = body.slice(0, batch);
    if (id === "gemini-omni-1.2-flash") { const m = googleOmni(body); if (m) models[id] = m; return; }
    const out = /\*\s*Output price[\s\S]*?(?=\n\s*---|\n\s*\{%\s*\/table)/i.exec(body)?.[0];
    if (!out) return;
    const text = out.replace(/\{%[^%]*%\}/g, "");
    const byResolution = {};
    for (const m of text.matchAll(/\$([\d.]+)\s+per\s+(?:(0\.5K|1K\/2K|1K|2K|4K)\s+)?(?:resolution\s+)?image/g)) {
      const keys = m[2] === "1K/2K" ? ["1K", "2K"] : [m[2] === "0.5K" ? "512px" : m[2] || "1K"];
      for (const k of keys) if (byResolution[k] === undefined) byResolution[k] = Number(m[1]);   // 먼저 나온 값(표준 값표) 우선
    }
    if (Object.keys(byResolution).length) {
      models[id] = { vendor: "Google", kind: "image", unit: "per_image", currency: "USD", byResolution, basis: "표준 요금 · 출력 이미지 장당", source: "google" };
    }
  });
  return models;
}

// Omni: 영상 출력 토큰 요금을 초당으로 환산해 둔 문장 — "approximately $0.07 per second … $0.023/s for 360p …, $0.104/s for 1080p …"
function googleOmni(body) {
  const text = body.replace(/\{%[^%]*%\}/g, "").replace(/\s+/g, " ");
  const byResolution = {};
  const base = /approximately \$([\d.]+) per second/i.exec(text);
  if (base) byResolution["720p"] = Number(base[1]);
  for (const m of text.matchAll(/\$([\d.]+)\/s for (360p|480p|720p|1080p|4K)/gi)) byResolution[resKey(m[2])] = Number(m[1]);
  if (!Object.keys(byResolution).length) return null;
  return { vendor: "Google", kind: "video", unit: "per_second", currency: "USD", byResolution, approx: true, basis: "영상 출력 토큰 값을 초당으로 환산한 문서 값(720p 기준 5,792토큰/초)", source: "google" };
}

// ---------------------------------------------------------------- OpenAI
// `| gpt-image-2.6-sunburst | Image | $8.00 | $30.00 | $2.00 |` — 1M 토큰당(입력 / 출력 / 캐시 입력). 장당 값이 없어 어림(approx).
export function parseOpenAI(md) {
  const models = {};
  for (const line of md.split(/\r?\n/)) {
    const c = line.startsWith("|") ? cells(line) : [];
    if (!/^gpt-image-[\w.-]+$/.test(c[0] || "") || !/^image$/i.test(c[1] || "")) continue;
    const usd = (s) => (/\$([\d.]+)/.exec(s || "") ? Number(/\$([\d.]+)/.exec(s)[1]) : undefined);
    const inputPerMTok = usd(c[2]), outputPerMTok = usd(c[3]), cachedInputPerMTok = usd(c[4]);
    if (inputPerMTok === undefined || outputPerMTok === undefined) continue;
    if (models[c[0]]) continue;   // 먼저 나온 표(표준 요금) 우선 — 뒤의 Batch · Flex 표는 값이 다르다
    models[c[0]] = { vendor: "OpenAI", kind: "image", unit: "per_mtok", currency: "USD", inputPerMTok, outputPerMTok, ...(cachedInputPerMTok !== undefined ? { cachedInputPerMTok } : {}), approx: true, basis: "이미지 토큰 100만 개당 값 — 장당 값은 공개 안 됨(어림)", source: "openai" };
  }
  return models;
}

// ---------------------------------------------------------------- 합치기
const PARSERS = { byteplus: parseBytePlus, google: parseGoogle, openai: parseOpenAI };

// docs = { byteplus, google, openai } 마크다운 글(못 받았으면 null). appModelIds = 앱이 쓰는 모델 ID 목록.
// prev = 지금 pricing.json(있으면) — 못 받은/못 읽은 출처의 모델은 어제 값을 그대로 둔다.
// 돌려주는 것: { sources, models, missing, failed: [출처 이름] } (updated 는 쓰는 쪽에서)
export function buildPricing(docs, appModelIds, urls = {}, prev = null) {
  const found = {}, failed = [];
  for (const [name, parse] of Object.entries(PARSERS)) {
    let got = {};
    try { got = docs[name] ? parse(docs[name]) : {}; } catch { got = {}; }
    if (!Object.keys(got).length) { failed.push(name); continue; }
    Object.assign(found, got);
  }
  const models = {}, missing = [];
  for (const id of appModelIds) {
    const old = prev?.models?.[id];
    if (found[id]) models[id] = found[id];
    else if (old && failed.includes(old.source)) models[id] = old;   // 출처를 못 읽은 날은 어제 값 유지
    else missing.push(id);
  }
  return { sources: urls, models, missing, failed };
}

// 앱 코드(글) → 앱 모델 ID 목록
export function appModelIds({ nanobanana, seedance }) {
  return [...readNanobanana(nanobanana).models.map((m) => m.id), ...readSeedance(seedance).map((m) => m.id)];
}

// ---------------------------------------------------------------- 받기 · 쓰기
async function get(url) {
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

// 출처 문서를 받는다(sources: sources.json 의 pricing 배열). 못 받은 출처는 null + errors.
export async function fetchDocs(sources, offlineDir) {
  const docs = {}, urls = {}, errors = {};
  const files = { byteplus: "bp.md", google: "g.md", openai: "oa.md" };
  for (const s of sources) {
    const key = s.vendor.toLowerCase();
    urls[key] = s.url;
    try {
      docs[key] = offlineDir ? fs.readFileSync(path.join(offlineDir, files[key]), "utf8") : await get(s.url);
    } catch (e) { docs[key] = null; errors[key] = e.message; }
  }
  return { docs, urls, errors };
}

export function readPricingFile(p = PRICING_PATH) {
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8").replace(/^﻿/, "")) : null;
}

// 내용이 바뀐 때만 쓴다(updated 는 바뀐 때만 새로). 돌려주는 값: 바뀌었는지.
export function writePricing(result, { prev = readPricingFile(), now = new Date(), file = PRICING_PATH, dry = false } = {}) {
  const body = { sources: result.sources, models: result.models, missing: result.missing };
  const same = prev && JSON.stringify({ sources: prev.sources, models: prev.models, missing: prev.missing }) === JSON.stringify(body);
  if (same) return false;
  if (!dry) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify({ updated: now.toISOString().replace(/\.\d+Z$/, "Z"), ...body }, null, 2)}\n`);
  }
  return true;
}

async function appCode(offlineDir) {
  const out = {};
  for (const [key, file] of [["nanobanana", "nb.js"], ["seedance", "sd.ts"]]) {
    const local = offlineDir && path.join(offlineDir, file);
    out[key] = local && fs.existsSync(local) ? fs.readFileSync(local, "utf8") : await get(APP_URLS[key]);
  }
  return out;
}

async function cli() {
  const args = process.argv.slice(2);
  const at = args.indexOf("--offline");
  const offlineDir = at >= 0 ? args[at + 1] : null;
  const sources = JSON.parse(fs.readFileSync(path.join(SYNC_DIR, "sources.json"), "utf8").replace(/^﻿/, "")).pricing || [];
  const { docs, urls, errors } = await fetchDocs(sources, offlineDir);
  const ids = appModelIds(await appCode(offlineDir));
  const result = buildPricing(docs, ids, urls, readPricingFile());
  if (args.includes("--write")) {
    const changed = writePricing(result);
    console.log(changed ? `pricing.json 씀 — 모델 ${Object.keys(result.models).length}개` : "pricing.json 같음 — 안 씀");
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
  if (Object.keys(errors).length) console.log("받기 실패:", errors);
  console.log(`못 찾은 모델 ${result.missing.length}개${result.missing.length ? ": " + result.missing.join(", ") : ""}${result.failed.length ? ` · 못 읽은 출처: ${result.failed.join(", ")}` : ""}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) cli().catch((e) => { console.error(e); process.exit(1); });
