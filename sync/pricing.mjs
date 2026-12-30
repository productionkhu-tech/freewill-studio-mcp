// 공식 값(달러) 문서를 읽어 official/pricing.json 을 만든다 — 에이전트가 생성 전에 비용을 어림할 때 쓴다(모양은 catalog-schema.md).
// 출처는 sources.json 의 "pricing": BytePlus 모델 값표 · Google AI Studio 값표 · OpenAI 값표(마크다운) · 알리바바 모델 스튜디오 모델 페이지(HTML).
// 파서는 글만 읽는 순수 함수(네트워크 없음). 문서 모양이 바뀌어도 따라가게(12/8): 이름은 대응표 없이 modelKey 로 잇고, BytePlus 영상은 예시 값표 · 토큰 값표
// 두 길로 읽어 검산하고, 오늘 못 읽은 모델은 지난 값을 두고(stale) 알림(pricingAlerts — 문서의 비슷한 이름까지)으로 돌린다. 시험 tools/price-follow-test.mjs.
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

// 문서 이름 → 앱 모델 ID 는 대응표 없이 modelKey 로 잇는다(아래) — 새 모델이 생겨도, 문서 표기가 바뀌어도 손댈 게 없게(12/8).

const num = (s) => Number(String(s).replace(/,/g, ""));
const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const unescape = (s) => String(s ?? "").replace(/\\(.)/g, "$1");   // 마크다운 탈출(\- \. \>) 풀기
const resKey = (s) => String(s).trim().toLowerCase();   // 앱 표기: 480p · 1080p · 4k
const clean = (s) => unescape(s).replace(/<br\s*\/?>/gi, " ").replace(/`/g, "").replace(/\s+/g, " ").trim();
const resList = (s) => [...clean(s).toLowerCase().matchAll(/\b(\d{3,4}p|[248]k)\b/g)].map((m) => m[1]);   // "480p and 720p" → 480p · 720p
const round4 = (x) => Math.round(x * 1e4) / 1e4;

// ---------------------------------------------------------------- 모델 이름 맞추기
// 문서 표기가 바뀌어도 같은 열쇠가 되게(12/8 — 12/5 BytePlus 가 「Dreamina Seedance 2.5」를 「Dreamina\-Seedance\-2.5」로 바꿔 시댄스 값이 다 빠졌다):
// 대소문자 · 마크다운 탈출 · 날짜 꼬리(-260628) · 문서에만 붙는 앞머리(dola-) · 구분 기호(공백 · - · . · _)를 지운다.
//   「Dreamina Seedance 2.5」 · 「Dreamina\-Seedance\-2.5」 · 「dreamina-seedance-2-5-260628」 → "dreamina seedance 2 5"
// 클링은 같은 모델이 문서 · API · 공식 플러그인마다 이름 꼴이 다르다(12/15): 「Kling 4.0」 · kling-4.0 · kling-video-v4_0, 「Kling 3.0 Omni」 · kling-v3-omni.
// 클링 이름에서만 video 낱말 · 버전 앞 v · 뒤의 .0 을 지워 같은 열쇠로 — "kling 4" · "kling 4 flash" · "kling 3 omni" · "kling image 4"
const klingKey = (k) => (/^kling /.test(k) ? k.replace(/^kling video /, "kling ").replace(/\bv(\d)/g, "$1").replace(/\b(\d+) 0\b/g, "$1") : k);
export const modelKey = (s) => klingKey(clean(s).toLowerCase().replace(/[-_ ]\d{6}$/, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^dola /, ""));

// 마크다운 표 묶음 — 표마다 그 표가 든 절(## 제목)과 바로 앞의 '입력 영상 있음/없음' 글을 같이 둔다
function mdTables(md) {
  const out = [];
  let h2 = "", note = "", cur = null;
  for (const raw of String(md).split(/\r?\n/)) {
    const t = raw.trim();
    if (t.startsWith("|")) {
      if (!cur) out.push((cur = { h2, note, rows: [] }));
      if (!/^\|[\s|:-]+$/.test(t)) cur.rows.push(cells(t));   // 구분 줄(|---|) 빼고
      continue;
    }
    if (t) cur = null;
    const videoNote = /input\s+(with|without)\s+video|(with|without)\s+(video\s+input|input\s+video)/i.test(t) && clean(t).length < 60;
    if (/^#{1,6}\s/.test(t)) {
      if (/^##\s/.test(t)) h2 = clean(t.replace(/^#+\s*/, ""));
      note = videoNote ? clean(t.replace(/^#+\s*/, "")) : "";
    } else if (videoNote) note = clean(t.replace(/^[*>\s]+|\*+$/g, ""));
  }
  return out;
}

// 토큰 값표 → 초당 값. 문서 공식 「(입력 영상 + 출력 영상 길이) × 폭 × 높이 × 프레임 / 1024」 토큰 × 100만 토큰당 값 —
// 16:9 · 24fps 로 어림한다(480p 는 모델마다 854×480 · 864×496 이라 몇 % 다르다). 예시 값표를 못 읽은 날의 둘째 길 + 검산용.
const TOKENS_PER_SECOND = { "480p": (854 * 480 * 24) / 1024, "720p": (1280 * 720 * 24) / 1024, "1080p": (1920 * 1080 * 24) / 1024, "4k": (3840 * 2160 * 24) / 1024 };
const CHECK_TOLERANCE = 0.15;   // 예시 값 ↔ 토큰 계산이 이만큼 넘게 다르면 알림(열 · 단위가 바뀐 것을 잡으려는 것 — 반올림 차이는 안 넘는다)

// ---------------------------------------------------------------- BytePlus
// 표 머리 글 · 모델 이름 표기에 기대지 않는다: 해상도 열(480p · 720p … 「480p and 720p」 묶음도)을 찾고, 칸 모양으로 표를 가른다.
//  - 예시 값표(Billing examples): 「$0.514 per video · $0.103 per second」 — 한 편 값 ÷ 길이 줄(Output video duration)이 있으면 그것, 없으면 초당 값.
//  - 토큰 값표(Pricing): 「$10.70」 = 100만 토큰당(문서 머리 'USD per million tokens') — 위 공식으로 초당 값을 계산(어림).
//  - 입력 영상이 있는 표(Input with video)는 건너뛴다(값이 다르다).
// 둘 다 있으면 예시 값을 쓰고 토큰 계산과 검산한다. 예시 표를 못 읽으면 토큰 계산 값(approx)을 쓰고 알린다(_warn — buildPricing 이 앱 모델 것만 모아 알림으로).
export function parseBytePlus(md) {
  const models = {};
  const tables = mdTables(md);
  const ex = {}, tok = {}, idOf = {};
  for (const t of tables) {
    if (t.h2 && !/video/i.test(t.h2)) continue;
    if (t.note && !/without/i.test(t.note)) continue;   // 입력 영상이 있는 표
    const head = t.rows.slice(0, 3).find((r) => r.slice(1).some((c) => resList(c).length));
    if (!head) continue;
    // 맨 윗줄의 묶음 머리(「Online inference ||| Offline inference」) 아래 열은 그 묶음 — 오프라인(배치) 열은 값이 달라 뺀다
    const group = [];
    t.rows[0].forEach((c, i) => { group[i] = clean(c) || (i ? group[i - 1] : "") || ""; });
    const cols = head.map((c, i) => (i && !/offline|batch/i.test(group[i]) ? resList(c) : []));
    const durRow = t.rows.find((r) => /output/i.test(clean(r[0])) && /duration/i.test(clean(r[0])));
    for (const r of t.rows) {
      const name = clean(r[0]);
      if (r === head || !/[a-z]/i.test(name) || !r.slice(1).some((c) => /\$/.test(c))) continue;
      const key = modelKey(name);
      if (/-\d{6}$/.test(name)) idOf[key] = name;   // 문서의 모델 ID(날짜 꼬리까지)가 있으면 그것을 이름으로
      idOf[key] ??= name;
      const isExample = r.slice(1).some((c) => /per\s+(second|video)/i.test(c));
      r.slice(1).forEach((cell, j) => {
        const i = j + 1, c = clean(cell);
        for (const res of cols[i] || []) {
          if (isExample) {
            const perVid = /\$([\d.]+)\s*per\s+video/i.exec(c), perSec = /\$([\d.]+)\s*per\s+second/i.exec(c), dur = Number(clean(durRow?.[i]));
            const v = perVid && dur > 0 ? round4(Number(perVid[1]) / dur) : perSec ? Number(perSec[1]) : undefined;
            if (v >= 0) (ex[key] ??= {})[res] = v;   // "Not supported" 는 건너뜀 = 그 해상도 없음
          } else if (/without/i.test(t.note) && TOKENS_PER_SECOND[res]) {
            const m = /^\$([\d.]+)$/.exec(c);
            if (m) (tok[key] ??= {})[res] = round4((Number(m[1]) * TOKENS_PER_SECOND[res]) / 1e6);
          }
        }
      });
    }
  }
  for (const key of new Set([...Object.keys(ex), ...Object.keys(tok)])) {
    const id = idOf[key], e = ex[key], k = tok[key];
    const base = { vendor: "BytePlus", kind: "video", unit: "per_second", currency: "USD", source: "byteplus" };
    if (e && Object.keys(e).length) {
      const off = Object.keys(e).filter((res) => k?.[res] > 0 && Math.abs(k[res] - e[res]) / e[res] > CHECK_TOLERANCE)
        .map((res) => `${res} 예시 값 $${e[res]}/초 ↔ 토큰 값 계산 $${k[res]}/초`);
      // 예시 값표에 없는 해상도(토큰 값표에만 있는 것)는 토큰 계산 어림으로 채운다 — 값 기준에 적어 둔다
      const fill = Object.keys(k || {}).filter((res) => e[res] === undefined);
      models[id] = { ...base, byResolution: { ...e, ...Object.fromEntries(fill.map((res) => [res, k[res]])) },
        basis: `16:9 · 5초 · 입력 영상 없음 기준${fill.length ? ` · ${fill.join(" · ")} 는 100만 토큰당 값으로 계산한 어림` : ""}`,
        ...(off.length ? { _warn: [`BytePlus ${id} — ${off.join(" · ")} — ${CHECK_TOLERANCE * 100}% 넘게 다름(표의 열 · 단위가 바뀌었는지)`] } : {}) };
    } else if (k && Object.keys(k).length) {
      models[id] = { ...base, byResolution: k, approx: true, basis: "100만 토큰당 값 × 문서 공식(16:9 · 24fps)으로 계산한 어림 — 예시 값표를 못 읽음",
        _warn: [`BytePlus ${id} — 예시 값표(Billing examples)에서 못 읽어 토큰 값표로 계산한 어림 값을 씀`] };
    }
  }

  // 이미지 — |모델 ID |입력 이미지 |출력 이미지| 표(이미지 절). 출력은 장당 값(단일 값 또는 출력 총 픽셀 구간별). 앱 ID 와는 modelKey 로 잇는다(dola- · 날짜는 지움).
  for (const t of tables) {
    for (const c of t.rows) {
      const id = clean(c[0]);
      if (!/^[a-z][\w.-]*-\d{6}$/i.test(id) || c.length < 3 || !/\$/.test(c[2] || "")) continue;
      if (t.h2 ? !/image/i.test(t.h2) : !/seedream|image/i.test(id)) continue;
      const out = imageOutput(c[2]);
      if (!Object.keys(out).length) continue;
      models[id] = { vendor: "BytePlus", kind: "image", unit: "per_image", currency: "USD", ...out, ...imageInput(c[1]), basis: "출력 이미지 장당 · 단일 이미지 생성 기준", source: "byteplus" };
    }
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
// 문서는 모델마다 `## 이름 <id 꼬리표>` 절. 표준(Standard) 탭의 "Output price" 칸만 읽는다. 모양이 두 번 바뀌어 둘 다 읽는다(12/14):
//   옛 — 꼬리표 `{% id="모델id" %}`, Markdoc 표(`* Output price` · `---` · `{% /table %}`), 탭 `{% tab title="Batch" %}`
//   새(12/14~) — 꼬리표 `{#모델id}`, HTML 표(<td>Output price</td>), 탭 이름이 맨 줄 `Standard` · `Batch`
const GOOGLE_ROW_END = /Grounding with Google|Used to improve our products|Context caching price|Storage price|\n\s*---|\{%\s*\/table/i;
export function parseGoogle(md) {
  const models = {};
  const heads = [...md.matchAll(/^##\s.*?(?:\{%\s*id="([^"]+)"\s*%\}|\{#([^}\s]+)\})\s*$/gm)];
  heads.forEach((h, i) => {
    const id = h[1] || h[2];
    let body = md.slice(h.index + h[0].length, i + 1 < heads.length ? heads[i + 1].index : md.length);
    const batch = body.search(/\{%\s*tab\s+title="Batch"|^[ \t]*Batch[ \t]*$/m);
    if (batch >= 0) body = body.slice(0, batch);
    if (id === "gemini-omni-1.2-flash") { const m = googleOmni(body); if (m) models[id] = m; return; }
    const plain = body.replace(/\{%(?![^%]*\/table)[^%]*%\}/g, " ").replace(/<[^>]+>/g, " ");   // 꼬리표 · HTML 태그를 빈칸으로(표 끝 꼬리표만 남겨 칸 끝으로 쓴다)
    const at = plain.search(/Output price/i);
    if (at < 0) return;
    const rest = plain.slice(at + "Output price".length), end = rest.search(GOOGLE_ROW_END);
    const text = (end < 0 ? rest : rest.slice(0, end)).replace(/\{%[^%]*%\}/g, " ");
    const byResolution = {};
    // 8K(12/9 나노바나나 3 — 앱 시작은 4K, 8K 는 사용자가 말할 때만이지만 그때 카드에 값이 나오게 읽어 둔다)
    for (const m of text.matchAll(/\$([\d.]+)\s+per\s+(?:(0\.5K|1K\/2K|1K|2K|4K|8K)\s+)?(?:resolution\s+)?image/g)) {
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
  const text = body.replace(/\{%[^%]*%\}/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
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
// ---------------------------------------------------------------- 알리바바 모델 스튜디오(HappyWan, 12/8)
// 모델마다 문서 한 장(https://www.alibabacloud.com/help/en/model-studio/<모델 ID>) — 지역별 표 "Video Input/Generation (Output Resolution 480P) | 값 | Per second".
// 넣은 영상(편집 · 연장 · 레퍼런스 영상)도 같은 해상도 줄의 값으로 초당 과금된다. 지역은 sources.json 의 region(우리 앱 키가 쓰는 곳 — 기본 Singapore 국제).
export const ALIBABA_REGIONS = ["China (Beijing)", "Singapore", "Japan (Tokyo)", "Germany (Frankfurt)", "United States (Virginia)", "Hong Kong (China)"];
export function parseAlibaba(html, id, region = "Singapore") {
  const flat = String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, "|").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").replace(/(\s*\|\s*)+/g, "|");
  const at = flat.indexOf(`|${region}|`);
  if (at < 0) return {};
  const after = flat.slice(at + region.length + 2);
  const next = Math.min(...ALIBABA_REGIONS.filter((r) => r !== region).map((r) => after.indexOf(`|${r}|`)).filter((i) => i >= 0), after.length);
  const part = after.slice(0, next);
  // 해상도 칸: 480P · 720P · 1080P · 4K, 그리고 「4K HDR」(12/21 Prime — HDR 값은 SDR 값 대신 받는 값이라, 예상 값이 더하는 꼴 hdrByResolution 에는 차이를 둔다)
  const gen = {}, input = {}, genHdr = {};
  for (const m of part.matchAll(/Video (Input|Generation) \(Output Resolution (\d+P|\dK)( HDR)?\)\|([\d.]+)\|Per second/gi)) {
    const res = resKey(m[2]), v = num(m[4]);
    if (m[3]) { if (m[1].toLowerCase() === "generation") genHdr[res] = v; continue; }   // 넣은 영상 HDR 값은 SDR 과 같다(12/21 문서) — 따로 안 둔다
    (m[1].toLowerCase() === "input" ? input : gen)[res] = v;
  }
  if (!Object.keys(gen).length) return {};
  const hdr = Object.fromEntries(Object.entries(genHdr).filter(([r, v]) => gen[r] >= 0 && v > gen[r]).map(([r, v]) => [r, Math.round((v - gen[r]) * 1e6) / 1e6]));
  return { [id]: { vendor: "Alibaba", kind: "video", unit: "per_second", currency: "USD", byResolution: gen, ...(Object.keys(input).length ? { inputVideoByResolution: input } : {}),
    ...(Object.keys(hdr).length ? { hdrByResolution: hdr } : {}),
    basis: `${region} 지역 값 · 넣은 영상(편집 · 연장 · 레퍼런스 영상)도 초당 과금${Object.keys(hdr).length ? ` · HDR 은 SDR 값에 더함(${Object.keys(hdr).join(" · ")})` : ""}`, source: `alibaba-${id}` } };
}

// ---------------------------------------------------------------- MiniMax(H3, 12/14)
// 값표 한 장(https://platform.minimax.io/docs/pricing/overview.md) — HTML 표를 글로 펴면 "**MiniMax-H3** 설명|2K|$0.13|$0.13|$0.04|768P|$0.08|…".
// 칸: 해상도 | 출력 영상 초당 | 넣은 영상 초당 | 무료 넘는 이미지 장당. 확장 모델 표는 해상도 뒤에 작업 종류 칸(All)이 하나 더 있다.
// MiniMax-H3-RH(RunningHub — MiniMax-H3 를 480P 로 부르면 그 값)는 읽지 않는다: 우리는 H3 480P 를 쓰지 않는다(사용자 12/14 "H3 480p 는 뺄 거임"),
// 값표에 있으면 카탈로그에 'H3 480p' 가 보여 고를 수 있는 것처럼 읽힌다. 이미지는 작업마다 앞의 몇 장(지금 5장) 무료, 오디오는 무료.
export function parseMiniMax(html) {
  const flat = String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, "|").replace(/&nbsp;/g, " ")
    .replace(/\\\$/g, "$").replace(/\\\n/g, " ").replace(/\s+/g, " ").replace(/(\s*\|\s*)+/g, "|");
  const free = Number(/first\s+\**\s*(\d+)\s+images?\s*\**\s+per task are free/i.exec(flat)?.[1]);
  const models = {};
  const heads = [...flat.matchAll(/\*\*(MiniMax-H3[\w-]*)\*\*/g)];
  heads.forEach((h, i) => {
    // 대표 모델(H3 · Highspeed · Lite)만 — 확장 모델 표(Max · MG · RH …)는 칸 모양이 달라 잘못 읽힌다(12/14 확인). 앱에 넣으면 그때 읽기를 더한다
    if (!/^MiniMax-H3(-Highspeed|-Lite)?$/.test(h[1])) return;
    const part = flat.slice(h.index + h[0].length, i + 1 < heads.length ? heads[i + 1].index : flat.length).split(/\|\*\s/)[0];   // 표 밑 글머리(* Image input …) 앞까지
    const id = h[1];
    const m = (models[id] ??= { out: {}, input: {}, img: [] });
    for (const r of part.matchAll(/\|(\d{3,4}P|[248]K)\|(?:[A-Za-z][\w ,/&-]*\|)?\$([\d.]+)\|\$([\d.]+)\|\$([\d.]+)/g)) {
      const res = resKey(r[1]);
      if (m.out[res] !== undefined) continue;   // 먼저 나온 표(대표 모델) 우선
      m.out[res] = num(r[2]); m.input[res] = num(r[3]); m.img.push(num(r[4]));
    }
  });
  const out = {};
  for (const [id, m] of Object.entries(models)) {
    if (!Object.keys(m.out).length) continue;
    out[id] = { vendor: "MiniMax", kind: "video", unit: "per_second", currency: "USD", byResolution: m.out, inputVideoByResolution: m.input,
      ...(m.img.length ? { refImageUsd: Math.max(...m.img), ...(free > 0 ? { freeImages: free, refNote: `이미지는 작업마다 ${free}장까지 무료 · 그 뒤 장당` } : {}) } : {}),
      basis: "출력 초당 · 넣은 영상도 초당(그 해상도 값) · 오디오 무료", source: "minimax" };
  }
  return out;
}

// ---------------------------------------------------------------- Kling(클링, 12/15)
// 영상 값표(https://kling.ai/document-api/pricing/base/video.md — 클링 이미지는 쓰지 않아 이미지 값표는 안 받는다, 사용자 12/15. 아래 이미지 줄 읽기는 남겨 둠) — 마크다운 표, 칸은 "1.0 Unit ($0.157) /s"(달러만 읽는다 —
// 단위(Unit) 1개 값이 모델마다 달라서). 표 머리로 읽어 칸 순서 · 모델이 늘어도 따라간다:
//   영상 — 머리 "Price (720p)" 칸마다 해상도. 기능 칸이 「No Input Video」인 모델만 받는다(4.0 꼴 값 — 3.0 · 2.6 처럼 소리 켬/끔으로 갈리는 옛 꼴은 앱에 없어 안 읽음):
//          넣은 영상 없음 → byResolution, 「With Input Video」 → withVideoByResolution(넣은 영상이 있으면 초당 값이 이것으로 바뀌고 과금 초가 늘어남), 「HDR」 → hdrByResolution(더하는 값).
//   이미지 — 기능 칸이 「Single Image」인 줄(한 장 · 묶음 값이 같다): 해상도 칸 → byResolution, 레퍼런스 칸 → refImageUsd(엘리먼트 1개 = 그림 1장). 긴 그림(상세 페이지 · 웹)은 앱에 없어 안 읽음.
const dollars = (c) => { const m = /\$\s*([\d.]+)/.exec(String(c ?? "")); return m ? num(m[1]) : NaN; };
export function parseKling(md) {
  const video = {}, image = {};
  const twice = /output duration\s*[×x*]\s*2/i.test(md) && /input video duration\s*\+\s*output duration/i.test(md);
  // 영상 기능 칸 → 어느 표인지(12/15 3세대까지): 넣은 영상(레퍼런스 영상 · 편집 원본) 있음 → withVideoByResolution, 소리 없음 → silentByResolution,
  // HDR → hdrByResolution(더함), 그 밖(넣은 영상 없음 · 소리 있음 · 둘 다 안 적힘) → byResolution. 목소리 레퍼런스 · 동작 따라 하기 · 아바타 · 4.5 의 초안 → 본편(Draft to Video) 같은 다른 기능 줄은 안 읽음
  const videoSlot = (f) => {
    if (/^hdr/.test(f)) return "hdrByResolution";
    if (/draft to video|motion control|with voice reference|avatar|lip sync|tts|recognition|custom voice|text to audio|video to audio|multi-element/.test(f)) return null;
    if (/^with (input|reference) video/.test(f)) return "withVideoByResolution";
    if (/no native audio/.test(f)) return "silentByResolution";
    return "byResolution";
  };
  for (const t of mdTables(md)) {
    const [head, ...rows] = t.rows;
    const H = (head || []).map((c) => clean(c).toLowerCase());
    const iModel = H.indexOf("model"), iFeat = H.findIndex((c) => /^(features?|function)$/.test(c));
    if (iModel < 0 || iFeat < 0) continue;
    const priceCols = H.map((c, i) => [i, /price\s*\((\d{3,4}p|\d+k)\)/.exec(c)?.[1]]).filter(([, r]) => r);
    const iRes = H.findIndex((c) => /resolution/.test(c)), iOut = H.findIndex((c) => /^output price/.test(c)), iIn = H.findIndex((c) => /input price/.test(c));
    for (const r of rows) {
      const name = clean(r[iModel] ?? ""), feat = clean(r[iFeat] ?? "").toLowerCase();
      if (!/^kling\b/i.test(name)) continue;   // 아바타 · 립싱크 · 소리 만들기 같은 다른 상품 줄
      if (priceCols.length) {
        const which = videoSlot(feat);
        if (!which) continue;
        const m = (video[name] ??= {});
        if (which === "withVideoByResolution" && /input duration/.test(feat)) m.twice = true;   // 4.x 꼴 — 과금 초가 출력 2배(넣은 영상이 길면 넣은+출력)
        for (const [i, res] of priceCols) { const usd = dollars(r[i]); if (usd >= 0) (m[which] ??= {})[resKey(res)] ??= usd; }
      } else if (iRes >= 0 && iOut >= 0 && /^(single image|text-to-image)/.test(feat)) {
        // 한 장(4.0) · 글→그림 줄(3.0 · 3.0 Omni · O1 · 2.1) — 묶음 · 긴 그림 · 그림→그림만 · 여러 그림 줄은 안 읽음
        const m = (image[name] ??= {}), usd = dollars(r[iOut]), ref = dollars(r[iIn]);
        for (const res of clean(r[iRes]).split(/[、,/ ]+/).filter((x) => /^\d+k$/i.test(x))) if (usd >= 0) (m.byResolution ??= {})[res.toUpperCase()] ??= usd;
        if (ref >= 0) m.refImageUsd = Math.max(m.refImageUsd ?? 0, ref);
      }
    }
  }
  const out = {};
  for (const [id, m] of Object.entries(video)) {
    const noAudio = !m.byResolution && !!m.silentByResolution;   // 소리 없는 값만 있는 모델(2.5 Turbo) — 그 값이 기본
    const base = m.byResolution || m.silentByResolution;
    if (!base) continue;
    const tw = m.twice && twice;
    out[id] = { vendor: "Kling", kind: "video", unit: "per_second", currency: "USD", byResolution: base,
      ...(m.silentByResolution && !noAudio ? { silentByResolution: m.silentByResolution } : {}),
      ...(m.withVideoByResolution ? { withVideoByResolution: m.withVideoByResolution, ...(tw ? { withVideoSeconds: "max(2×출력, 넣은 영상+출력)" } : {}) } : {}),
      ...(m.hdrByResolution ? { hdrByResolution: m.hdrByResolution } : {}),
      basis: [noAudio ? "출력 초당(소리 없음)" : m.silentByResolution ? "출력 초당(소리 켬 — 끄면 낮은 값)" : "출력 초당",
        m.withVideoByResolution ? (tw ? "넣은 영상(레퍼런스 · 편집 원본 · 영상 엘리먼트)이 있으면 낮은 초당 값 × (출력 2배, 넣은 영상이 더 길면 넣은+출력)" : "레퍼런스 영상이 있으면 그 줄의 초당 값") : "",
        m.hdrByResolution ? "HDR 은 출력 초당 더함" : ""].filter(Boolean).join(" · "), source: "kling-video" };
  }
  for (const [id, m] of Object.entries(image)) {
    if (!m.byResolution) continue;
    out[id] = { vendor: "Kling", kind: "image", unit: "per_image", currency: "USD", byResolution: m.byResolution,
      ...(m.refImageUsd > 0 ? { refImageUsd: m.refImageUsd, refNote: "레퍼런스 그림 · 엘리먼트마다(엘리먼트 1개 = 그림 1장)" } : {}),
      basis: m.refImageUsd > 0 ? "출력 장당(한 장 · 묶음 같은 값) · 레퍼런스 그림 · 엘리먼트도 장당" : "출력 장당", source: "kling-image" };
  }
  return out;
}
// ---------------------------------------------------------------- 이미지 새 회사 넷(12/25 — 앱 v2026-12-2501: FLUX · Recraft · Ideogram · Muse)
// 품질마다 값이 다른 표는 byQuality(그 안이 해상도별 장당 값). byResolution 에는 앱 시작 품질의 값을 같이 둔다 — byQuality 를 모르는 옛 스크립트 · 커넥터도 맞는 값을 보게.
const perImage = (vendor, more) => ({ vendor, kind: "image", unit: "per_image", currency: "USD", ...more });

// BFL(FLUX) — docs 의 마크다운 표는 칸이 비어 있어 값 페이지(HTML) 안의 자료(imageTierRates)를 읽는다. 단위는 크레딧, 1크레딧 = $0.01.
// 카드마다 apiEndpoint("/v1/flux-3.1-image") · 구간 값 · 제목("FLUX 3.1 Image Fast"). 행사 할인은 빼고 정가를 쓴다 — 할인 문구는 값 기준에.
export function parseBfl(html) {
  const u = String(html).replace(/\\+"/g, '"').replace(/\\+n/g, " "), out = {};
  const cards = [...u.matchAll(/"apiEndpoint":"\/v1\/([\w.-]+)"/g)];
  cards.forEach((c, i) => {
    const s = u.slice(c.index, cards[i + 1]?.index ?? c.index + 8000), id = c[1];
    const v = /"videoRates":\[\{([^}]*)\}/.exec(s)?.[1];
    if (v) return bflVideo(out, s, v, new RegExp(`"/v1/${id.replace(/[.]/g, "\\.")}":\\{[^}]*"badge":"([^"]+)"`).exec(u)?.[1]);
    const rates = /"imageTierRates":\{([^}]*)\}/.exec(s)?.[1];
    if (!rates) return;
    const at = s.indexOf('"title":['), title = at < 0 ? "" : /"text":"([^"]+)"/.exec(s.slice(at))?.[1] || "";
    const tbl = Object.fromEntries([...rates.matchAll(/"tier(\d+)(?:_(\d+))?k":([\d.]+)/g)].map((m) => [`${m[1]}${m[2] ? `.${m[2]}` : ""}K`, round4(num(m[3]) / 100)]).sort((a, b) => parseFloat(a[0]) - parseFloat(b[0])));
    if (!Object.keys(tbl).length) return;
    const q = /\b(fast|quality)\s*$/i.exec(title)?.[1].toLowerCase();
    const mp = Object.fromEntries([...(/"footnotes":\[([^\]]*)\]/.exec(s)?.[1] || "").matchAll(/(\d+(?:\.\d+)?K)≈(\d+(?:\.\d+)?) MP/g)].map((m) => [m[1], num(m[2]) * 1e6]));
    const badge = new RegExp(`"/v1/${id.replace(/[.]/g, "\\.")}":\\{[^}]*"badge":"([^"]+)"`).exec(u)?.[1];
    const m = (out[id] ??= perImage("Black Forest Labs", { byResolution: tbl, ...(Object.keys(mp).length ? { tierPixels: mp, tierPick: "nearest" } : {}),
      basis: `장당 · 출력 크기가 구간 사이면 가까운 구간 · 레퍼런스 값 없음${badge ? ` · 행사 할인(${badge}) 전 정가` : ""}` }));
    if (q) { (m.byQuality ??= {})[q] = tbl; if (q === "quality") m.byResolution = tbl; }
  });
  return out;
}

// FLUX 영상(12/25) — 카드의 videoRates 한 줄이 초당 크레딧: t2v = 글 · 시작 그림, r2v = 레퍼런스 · 편집(3.1), v2v = 이어 만들기(3).
// 모델 ID 는 분류 이름에서("FLUX 3.1 Video" → flux-3.1-video — 3 은 apiEndpoint 가 /v1/flux-3 이라 모델 이름과 다르다). effort: quality · fast(3.1) / standard · draft(3).
const BFL_RES = { 720: "720p", 1080: "1080p", 1440: "1440p", 2160: "4k" };
function bflVideo(out, s, row, badge) {
  const name = /"category":\{[^}]*?"name":"(FLUX [\d.]+ Video)"/.exec(s)?.[1];
  if (!name) return;
  const id = name.toLowerCase().replace(/ /g, "-"), effort = /"effort":"(\w+)"/.exec(row)?.[1].toLowerCase() || "";
  const tbl = (k) => { const o = Object.fromEntries([...row.matchAll(new RegExp(`"${k}(\\d+)":([\\d.]+)`, "g"))].filter((m) => BFL_RES[m[1]]).sort((a, b) => a[1] - b[1]).map((m) => [BFL_RES[m[1]], round4(num(m[2]) / 100)])); return Object.keys(o).length ? o : null; };
  const base = tbl("t2v"), refs = tbl("r2v"), ext = tbl("v2v");
  if (!base) return;
  const m = (out[id] ??= { vendor: "Black Forest Labs", kind: "video", unit: "per_second", currency: "USD", byResolution: {}, basis: "" });
  if (effort === "draft") { m.draftByResolution = base; return; }
  if (effort === "fast" || effort === "quality") { (m.byQuality ??= {})[effort] = base; if (refs) (m.withRefByQuality ??= {})[effort] = refs; }
  if (effort !== "fast" || !Object.keys(m.byResolution).length) Object.assign(m, { byResolution: base, ...(refs ? { withRefByResolution: refs } : {}), ...(ext ? { extendByResolution: ext } : {}) });
  m.basis = `출력 초당${refs ? " · 레퍼런스 · 편집이면 그 줄의 초당 값(넣은 파일 값은 따로 없음)" : ""}${ext ? " · 이어 만들기는 그 줄의 초당 값" : ""}${badge ? ` · 행사 할인(${badge}) 전 정가` : ""}`;
  // 앱(시댄스 26.12.2501~)은 빠른 판을 다른 모델로 둔다 — flux-3.1-video-fast. 값도 그 이름으로 하나 더(같은 줄의 fast)
  if (effort === "fast") out[`${id}-fast`] = { vendor: m.vendor, kind: "video", unit: "per_second", currency: "USD", byResolution: base, ...(refs ? { withRefByResolution: refs } : {}), basis: m.basis };
}

// Recraft — 값 문서의 "| [V4.1](…) | \$0.035 | 35 |" 줄. 이름 → 앱 모델 ID 는 규칙(recraft + 이름의 점 · 빈칸을 _ 로): V4.1 Pro Vector → recraftv4_1_pro_vector.
export function parseRecraft(md) {
  const text = unescape(md), out = {};
  // 앱은 레퍼런스를 그림체로 보낸다 — 요청마다 그림체를 만드는 값이 한 번 붙는다(장수와 상관없음)
  const once = num(/style references?[^.\n]*creates a style, which adds \$([\d.]+) per request/i.exec(text)?.[1] ?? NaN);
  for (const m of text.matchAll(/^\|\s*\[?(V\d+(?:\.\d+)?(?: [\w ]+?)?)\]?(?:\([^)]*\))?\s*\|\s*\$([\d.]+)\s*\|/gm)) {
    const id = `recraft${m[1].trim().toLowerCase().replace(/[. ]+/g, "_")}`;
    out[id] ??= perImage("Recraft", { perImageUsd: num(m[2]), ...(once > 0 ? { refOnceUsd: once, refNote: "그림체로 — 장수와 상관없이 한 번" } : {}), basis: "장당 · 크기와 상관없음" });
  }
  return out;
}

// Ideogram — 값 페이지(HTML)의 줄마다 data-pricing-price="US $0.06" data-pricing-search="ideogram 4.6 generate medium 2k [with source images] /v2/image/generate/ideogram-4-6".
// 레퍼런스가 있으면 'with source images' 값(high 는 두 배가 넘는다). 크기는 1024² · 2048² · 4096² 을 넘을 때마다 다음 구간.
export function parseIdeogram(html) {
  const out = {};
  for (const m of String(html).matchAll(/data-pricing-price="US \$([\d.]+)"\s+data-pricing-search="ideogram [\d.]+ generate (low|medium|high) (\d)k( with source images)? \/v\d+\/image\/generate\/([\w.-]+)"/gi)) {
    const [, usd, q, k, ref, id] = m;
    const o = (out[id] ??= perImage("Ideogram", { byResolution: {}, byQuality: {}, tierPixels: { "1K": 1024 ** 2, "2K": 2048 ** 2, "4K": 4096 ** 2 }, tierPick: "up",
      basis: "장당 · 품질과 레퍼런스가 있는지에 따라 다름" }));
    const t = ref ? (o.withRefByQuality ??= {}) : o.byQuality;
    (t[q.toLowerCase()] ??= {})[`${k}K`] = num(usd);
  }
  for (const o of Object.values(out)) o.byResolution = o.byQuality.high || Object.values(o.byQuality).at(-1) || {};   // 대표 값 = 우리 기본 품질(비우면 high) — medium 으로 두면 목록 값이 실제보다 싸게 보인다(12/25)
  return out;
}

// Meta — "| `muse-image-2.0` | Generated image | $0.01 per image |"
export function parseMeta(md) {
  const out = {};
  for (const m of unescape(md).matchAll(/^\|\s*`?(muse-image-[\w.-]+)`?\s*\|[^|\n]*\|\s*\$([\d.]+) per image/gim)) out[m[1]] = perImage("Meta", { perImageUsd: num(m[2]), basis: "장당 · 크기와 상관없음" });
  // 영상(12/25) — 표에 모델 이름이 없다: "Model: `muse-video-2.0`." 다음 표의 Generated video · Input video 줄. 720p 하나뿐
  const v = /Model:\s*`(muse-video-[\w.-]+)`([\s\S]*?)(?=\n#{2,3} |$)/.exec(unescape(md));
  const usdOf = (k) => num(new RegExp(`^\\|\\s*${k}\\s*\\|\\s*\\$([\\d.]+) per second`, "im").exec(v?.[2] || "")?.[1] ?? NaN);
  if (usdOf("Generated video") > 0) out[v[1]] = { vendor: "Meta", kind: "video", unit: "per_second", currency: "USD", byResolution: { "720p": usdOf("Generated video") },
    ...(usdOf("Input video") > 0 ? { inputVideoByResolution: { "720p": usdOf("Input video") } } : {}), basis: "출력 초당 · 넣은 영상(편집 · 이어 만들기)도 초당 · 소리와 그림은 무료" };
  return out;
}

const PARSERS = { byteplus: parseBytePlus, google: parseGoogle, openai: parseOpenAI, minimax: parseMiniMax, "kling-video": parseKling,
  bfl: parseBfl, recraft: parseRecraft, ideogram: parseIdeogram, meta: parseMeta };
// 알리바바는 모델마다 문서가 따로라 sources.json 의 pricing 항목(vendor "Alibaba", model, region)마다 파서를 만든다 — 키 "alibaba-<모델 ID>"
const parserFor = (name, sources = []) => PARSERS[name] || (() => {
  const s = sources.find((x) => x.vendor === "Alibaba" && `alibaba-${x.model}` === name);
  return s ? (doc) => parseAlibaba(doc, s.model, s.region) : null;
})();

// docs = { byteplus, google, openai, alibaba-… } 문서 글(못 받았으면 null). appModelIds = 앱이 쓰는 모델 ID 목록.
// 문서 이름과 앱 ID 는 그대로 같거나 modelKey 가 같으면 잇는다(대응표 없음).
// prev = 지금 pricing.json(있으면) — 오늘 못 읽은 모델은 지우지 않고 어제 값을 둔다(stale: 처음 못 읽은 날). 12/5 엔 문서 한 장에서 이미지는 읽히고
// 영상만 못 읽어 '출처 실패'로 안 잡혔고, 그래서 시댄스 값이 통째로 빠졌다 — 이제 모델마다 본다.
// 돌려주는 것: { sources, models, missing, stale, failed: [출처 이름], warnings: [검산 · 어림], hints: { 모델 ID: [문서의 비슷한 이름] } } (updated 는 쓰는 쪽에서)
export function buildPricing(docs, appModelIds, urls = {}, prev = null, sources = [], { today = new Date().toISOString().slice(0, 10) } = {}) {
  const found = {}, failed = [];
  for (const name of [...new Set([...Object.keys(PARSERS), ...Object.keys(docs)])]) {
    const parse = parserFor(name, sources);
    if (!parse) continue;
    let got = {};
    try { got = docs[name] ? parse(docs[name]) : {}; } catch { got = {}; }
    if (!Object.keys(got).length) { failed.push(name); continue; }
    Object.assign(found, got);
  }
  // 이름 열쇠가 같은 문서 항목이 여럿(같은 모델의 날짜 다른 판)이면 앱 ID 와 날짜가 같은 것, 없으면 날짜가 늦은 것
  const byKey = new Map(), dateOf = (k) => Number((/(\d{6})$/.exec(clean(k)) || [])[1] || 0);
  for (const [k, v] of Object.entries(found)) {
    const mk = modelKey(k);
    if (!byKey.has(mk)) byKey.set(mk, []);
    byKey.get(mk).push({ v, date: dateOf(k) });
  }
  const pick = (id) => {
    const list = byKey.get(modelKey(id)) || [];
    return (list.find((x) => x.date && x.date === dateOf(id)) || [...list].sort((a, b) => b.date - a.date)[0])?.v;
  };
  const models = {}, missing = [], stale = [], longStale = [], warnings = [], hints = {};
  for (const id of appModelIds) {
    const hit = found[id] || pick(id), old = prev?.models?.[id];
    if (hit) {
      const { _warn, ...m } = hit;
      models[id] = m;
      if (_warn) warnings.push(..._warn);
    } else if (old && docs[old.source] == null && failed.includes(old.source)) {
      models[id] = old;   // 문서를 못 받은 날(네트워크) — 어제 값을 표시 없이 그대로(받기 실패 알림은 따로). 하루 끊김에 '지난 값' 알림이 오가지 않게
    } else {
      // 지난 값 유지 — 보내기 · 앱 읽기 스크립트가 늘 찍는 '값 기준' 줄(basis)에 붙여 카드에 '지난 값'으로 보이게(스크립트는 손대지 않음)
      if (old) {
        models[id] = old.stale ? old : { ...old, stale: today, basis: `${old.basis ? `${old.basis} · ` : ""}지난 값(${today}부터 공식 문서에서 못 읽음)` };
        stale.push(id);
        if ((Date.parse(today) - Date.parse(models[id].stale)) / 864e5 >= LONG_STALE_DAYS) longStale.push(id);
      } else missing.push(id);
      hints[id] = nearNames(id, Object.keys(found));
    }
  }
  return { sources: urls, models, missing, stale, longStale, failed, warnings, hints };
}
const LONG_STALE_DAYS = 14;   // 지난 값이 이만큼 오래되면 한 번 더 세게 알린다(문서에서 영영 빠진 모델일 수 있음)

// 못 찾은 앱 모델과 낱말이 많이 겹치는 문서 이름(알림에 — 표기가 바뀐 건지, 아직 값이 안 올라온 새 모델인지 사람이 바로 보게)
function nearNames(id, names) {
  const a = new Set(modelKey(id).split(" "));
  return names.map((n) => {
    const b = new Set(modelKey(n).split(" "));
    return [n, [...a].filter((x) => b.has(x)).length / new Set([...a, ...b]).size];
  }).filter(([, s]) => s >= 0.4).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([n]) => n);
}

// 동기화 알림(이슈) 글 — 값을 못 찾음 · 지난 값을 씀 · 검산이 안 맞음. 무엇을 보면 되는지까지 적는다(12/5 알림은 '대응표에 한 줄'이라 틀린 길로 보냈다).
export function pricingAlerts(result) {
  const out = [];
  const near = (id) => (result.hints?.[id]?.length ? ` — 문서에 비슷한 이름: ${result.hints[id].join(", ")}` : " — 문서에 비슷한 이름도 없음");
  if (result.stale?.length) {
    out.push(`- ⚠️ **값(달러)** 오늘 공식 값 문서에서 못 읽어 **지난 값**을 그대로 쓰는 앱 모델 ${result.stale.length}개(확인 카드의 '값 기준' 줄에 '지난 값'으로 나옴):\n` +
      result.stale.map((id) => `  - \`${id}\` (${result.models[id]?.stale || "?"}부터)${near(id)}`).join("\n") +
      `\n  → 비슷한 이름이 있으면 문서 표기 · 표 모양이 바뀐 것: \`sync/pricing.mjs\` 를 고치고 \`node tools/price-follow-test.mjs\` · \`node sync/pricing-test.mjs\`. 없으면 값표에서 빠진 모델인지 문서 확인`);
  }
  if (result.longStale?.length) {
    out.push(`- 🔴 **값(달러)** 지난 값이 ${LONG_STALE_DAYS}일 넘게 그대로인 앱 모델 ${result.longStale.length}개: ${result.longStale.map((id) => `\`${id}\``).join(", ")}\n` +
      "  → 문서에서 영영 빠졌거나(앱에서도 내릴 모델인지) 표 읽기가 계속 깨진 것 — 이대로 두면 카드의 예상 값이 틀릴 수 있다");
  }
  if (result.missing?.length) {
    out.push(`- ⚠️ **값(달러)** 공식 값 문서에서 못 찾은 앱 모델 ${result.missing.length}개(확인 카드에 '값 정보 없음'):\n` +
      result.missing.map((id) => `  - \`${id}\`${near(id)}`).join("\n") +
      `\n  → 비슷한 이름이 있으면 표기가 바뀐 것(\`sync/pricing.mjs\` 의 modelKey · 표 읽기). 없으면 값이 아직 안 올라온 새 모델 — 값 문서를 \`sync/sources.json\` 의 pricing 에 더하거나 기다림`);
  }
  if (result.warnings?.length) out.push(`- ⚠️ **값(달러) 검산**:\n${result.warnings.map((w) => `  - ${w}`).join("\n")}\n  → \`sync/pricing.mjs\` 의 BytePlus 표 읽기 확인`);
  return out;
}

// 앱 코드(글) → 앱 모델 ID 목록
export function appModelIds({ nanobanana, seedance }) {
  return [...readNanobanana(nanobanana).models.map((m) => m.id), ...readSeedance(seedance).map((m) => m.id)];
}

// 앱 모델 + 추천표(models.json)에 미리 적은 모델 — 앱에 들어오기 전에 값을 받아 둔다(12/9 나노바나나 3: 앱 추가 예정, 값은 지금부터)
const MODELS_PATH = path.join(SYNC_DIR, "..", "plugins", "freewill-studio", "skills", "freewill-generate", "models.json");
export function withCatalogIds(appIds, file = MODELS_PATH) {
  let extra = [];
  try { extra = Object.keys(JSON.parse(fs.readFileSync(file, "utf8").replace(/^﻿/, "")).models || {}); } catch { /* 추천표가 없으면 앱 모델만 */ }
  return [...new Set([...appIds, ...extra])];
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
    const key = s.key || (s.vendor === "Alibaba" ? `alibaba-${s.model}` : s.vendor.toLowerCase());   // key — 한 회사 값표가 여러 장일 때(클링 영상 · 이미지)
    files[key] ??= `${key}.html`;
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
  const body = { sources: result.sources, models: result.models, missing: result.missing, ...(result.stale?.length ? { stale: result.stale } : {}) };
  const same = prev && JSON.stringify({ sources: prev.sources, models: prev.models, missing: prev.missing, ...(prev.stale?.length ? { stale: prev.stale } : {}) }) === JSON.stringify(body);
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
  const ids = withCatalogIds(appModelIds(await appCode(offlineDir)));
  const result = buildPricing(docs, ids, urls, readPricingFile(), sources);
  if (args.includes("--write")) {
    const changed = writePricing(result);
    console.log(changed ? `pricing.json 씀 — 모델 ${Object.keys(result.models).length}개` : "pricing.json 같음 — 안 씀");
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
  if (Object.keys(errors).length) console.log("받기 실패:", errors);
  console.log(`못 찾은 모델 ${result.missing.length}개${result.missing.length ? ": " + result.missing.join(", ") : ""}${result.failed.length ? ` · 못 읽은 출처: ${result.failed.join(", ")}` : ""}`);
  for (const line of pricingAlerts(result)) console.log(line);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) cli().catch((e) => { console.error(e); process.exit(1); });
