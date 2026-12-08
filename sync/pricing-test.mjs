// pricing.mjs 시험 — 받아 둔 문서로 값을 확인한다(네트워크 없음).
//   node sync/pricing-test.mjs <bp.md · g.md · oa.md 가 든 폴더>     알려진 값까지 확인
//   node sync/pricing-test.mjs                                        폴더가 없으면 공식 문서를 받아 모양만 확인
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseGoogle, parseOpenAI, buildPricing, fetchDocs } from "./pricing.mjs";

const SYNC_DIR = path.dirname(fileURLToPath(import.meta.url));
const sources = JSON.parse(fs.readFileSync(path.join(SYNC_DIR, "sources.json"), "utf8").replace(/^\ufeff/, "")).pricing;
const dir = process.argv[2] || null;

// 시험용 앱 모델 ID(12/3 앱 기준) — 앱이 모델을 더하면 여기에도 더한다. 실제 sync 는 앱 코드에서 읽는다.
const APP_IDS = [
  "gemini-2.5-flash-image", "gemini-3-pro-image", "gemini-3.1-flash-image", "gemini-nano-banana-2.1", "gemini-3.1-flash-lite-image",
  "seedream-5-5-261028", "seedream-5-0-pro-260628", "seedream-5-0-flash-260915", "seedream-4-5-251128",
  "gpt-image-2", "gpt-image-2.5-flare", "gpt-image-2.5-sunburst", "gpt-image-2.6-flare", "gpt-image-2.6-sunburst",
  "dreamina-seedance-2-5-260628", "dreamina-seedance-2-5-flash-261115", "dreamina-seedance-2-0-260128",
  "dreamina-seedance-2-0-fast-260128", "dreamina-seedance-2-0-mini-260615", "gemini-omni-1.2-flash", "happywan", "happywan-prime", "gemini-nano-banana-3",
];

const { docs, urls, errors } = await fetchDocs(sources, dir);
assert.deepEqual(errors, {}, "문서를 못 받음");
const g = parseGoogle(docs.google), oa = parseOpenAI(docs.openai);
const r = buildPricing(docs, APP_IDS, urls, null, sources);

// 모양(항상)
assert.deepEqual(r.failed, [], "못 읽은 출처");
assert.deepEqual([...r.missing, ...r.stale], [], "값을 못 찾은 앱 모델(지난 값 포함)");
for (const [id, m] of Object.entries(r.models)) {
  assert.ok(APP_IDS.includes(id), `앱 모델 ID 가 아님: ${id}`);
  assert.ok(["per_second", "per_image", "per_mtok"].includes(m.unit), `${id} unit`);
  const vals = [...Object.values(m.byResolution || {}), ...(m.pixelTiers || []).map((t) => t.usd), m.perImageUsd, m.inputPerMTok, m.outputPerMTok].filter((v) => v !== undefined);
  assert.ok(vals.length && vals.every((v) => typeof v === "number" && v >= 0), `${id} 값이 이상함`);
}
assert.ok(Object.keys(r.models).length + r.missing.length === APP_IDS.length);

if (dir) {
  // 알려진 값(12/3 · 12/8 문서 — 영상은 '한 편 값 ÷ 5초'라 문서의 반올림된 초당 값보다 정밀: 0.514/5 = 0.1028)
  const v = (id) => r.models[id].byResolution;
  assert.equal(v("dreamina-seedance-2-5-260628")["480p"], 0.1028);
  assert.equal(v("dreamina-seedance-2-5-260628")["1080p"], 0.5686);
  assert.equal(v("dreamina-seedance-2-5-260628")["4k"], 0.9136);
  assert.equal(v("dreamina-seedance-2-0-mini-260615")["480p"], 0.036);
  assert.equal(v("dreamina-seedance-2-0-mini-260615")["1080p"], undefined, "Not supported 는 없어야 함");
  assert.deepEqual(r.warnings, [], "예시 값 ↔ 토큰 값 검산");
  assert.equal(g["gemini-3.1-flash-image"].byResolution["1K"], 0.067);
  assert.equal(g["gemini-3.1-flash-image"].byResolution["2K"], 0.101);
  assert.equal(g["gemini-3-pro-image"].byResolution["1K"], 0.134, "입력 이미지 값(0.0011)이 섞이면 안 됨");
  assert.equal(g["gemini-3-pro-image"].byResolution["4K"], 0.24);
  assert.equal(g["gemini-nano-banana-3"].byResolution["4K"], 0.113);   // 12/9 — 8K 값은 읽지 않는다(앱은 4K 까지)
  assert.equal(Object.keys(g["gemini-nano-banana-3"].byResolution).some((k) => /8k/i.test(k)), false);
  assert.equal(g["gemini-omni-1.2-flash"].byResolution["1080p"], 0.104);
  assert.equal(oa["gpt-image-2.6-sunburst"].outputPerMTok, 30);
  assert.equal(oa["gpt-image-2.6-sunburst"].inputPerMTok, 8);
  assert.equal(oa["gpt-image-2.6-sunburst"].approx, true);
  assert.equal(r.models["seedream-5-5-261028"].refImageUsd, 0.008);   // 문서 ID 는 dola-seedream-… — modelKey 로 이어짐
  assert.deepEqual(r.models["seedream-5-5-261028"].pixelTiers.map((t) => t.usd), [0.02, 0.035, 0.079]);
  assert.equal(r.models["seedream-5-0-pro-260628"].pixelTiers.at(-1).maxPixels, null);
  assert.deepEqual(r.missing, [], "값을 못 찾은 앱 모델");
}
console.log(`통과 — 모델 ${Object.keys(r.models).length}개${dir ? " (알려진 값 확인 포함)" : " (모양만)"}`);
