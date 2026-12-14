// 값 문서 모양이 바뀌어도 따라가는지(12/8, 요구 R22) — 네트워크 없이 글 조각으로.
//   node tools/price-follow-test.mjs
// 12/5 BytePlus 가 모델 이름 표기를 「Dreamina Seedance 2.5」→「Dreamina\-Seedance\-2.5」로 바꾸자 시댄스 값이 통째로 빠졌고(이미지는 읽혀 '출처 실패'로도 안 잡힘),
// 알림은 '이름 대응표에 한 줄'이라는 틀린 길을 줬다. 그래서: 대응표 없이 이름 열쇠로 잇기 · 예시 값표와 토큰 값표 두 길 + 검산 · 못 읽은 날은 지난 값 · 알림에 비슷한 이름.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { parseBytePlus, buildPricing, pricingAlerts, modelKey } = await import(new URL(`file:///${path.join(REPO, "sync", "pricing.mjs").replace(/\\/g, "/")}`).href);
const out = [];
const ok = (cond, name, detail = "") => out.push(`${cond ? "✓" : "✗"} ${name}${cond ? "" : `\n    ${String(detail).slice(0, 1500).replace(/\n/g, "\n    ")}`}`);

const APP = ["dreamina-seedance-2-5-260628", "dreamina-seedance-2-5-flash-261115", "dreamina-seedance-2-0-mini-260615", "seedream-5-5-261028"];
const S25 = "dreamina-seedance-2-5-260628", FLASH = "dreamina-seedance-2-5-flash-261115", MINI = "dreamina-seedance-2-0-mini-260615";

// 12/3 모양 — 이름에 빈칸, 굵은 글 아래 예시 값표(초당 값만)
const OLD = `## Video generation models

### Billing examples

**Input without video**

|Resolution |480p |720p |1080p |4K |
|---|---|---|---|---|
|Aspect ratio |16:9 |16:9 |16:9 |16:9 |
|Output video duration (seconds) |5 |5 |5 |5 |
|Dreamina Seedance 2.5 |* $0.514 per video<br><br>* $0.103 per second |* $1.156 per video<br><br>* $0.231 per second |* $2.843 per video<br><br>* $0.569 per second |* $4.568 per video<br><br>* $0.914 per second |
|Dreamina Seedance 2.5 Flash |* $0.34 per video<br><br>* $0.07 per second |* $0.76 per video<br><br>* $0.15 per second |Not supported |Not supported |
|Dreamina Seedance 2.0 Mini |* $0.18 per video<br><br>* $0.04 per second |* $0.38 per video<br><br>* $0.08 per second |Not supported |Not supported |

**Input with video**

|Resolution |480p |720p |1080p |4K |
|---|---|---|---|---|
|Output duration (seconds) |5 |5 |5 |5 |
|Dreamina Seedance 2.5 |$0.553\\-$2.152 |$1.244\\-$4.838 |$3.062\\-$11.907 |$5.074\\-$19.732 |
`;

// 12/5~ 모양 — 토큰 값표(모델 ID · 「480p and 720p」 묶음 열 · 오프라인 열) + 계열마다 #### 아래 예시 값표, 이름은 \\- 탈출
const TOKEN_TABLE = `**Input without video**

|Model |<br>Online inference<br> |||<br>Offline inference<br> |
|---|---|---|---|---|
| |<br>480p and 720p<br> |<br>1080p<br> |<br>4K<br> | |
|dreamina\\-seedance\\-2\\-5\\-flash\\-261115 |<br>$7.00<br> |<br>Not supported<br> |<br>Not supported<br> |<br>Not supported<br> |
|dreamina\\-seedance\\-2\\-5\\-260628 |<br>$10.70<br> |<br>$11.70<br> |<br>$4.70<br> |<br>Not supported<br> |
|dreamina\\-seedance\\-2\\-0\\-mini\\-260615 |<br>$3.50<br> |<br>Not supported<br> |<br>Not supported<br> |<br>Not supported<br> |

**Input with video**

|Model |<br>Online inference<br> |||<br>Offline inference<br> |
|---|---|---|---|---|
| |<br>480p and 720p<br> |<br>1080p<br> |<br>4K<br> | |
|dreamina\\-seedance\\-2\\-5\\-260628 |<br>$6.40<br> |<br>$7.00<br> |<br>$2.90<br> |<br>Not supported<br> |
`;
const EXAMPLES = (s25 = "* $0.514 per video<br><br>* $0.103 per second") => `#### Dreamina\\-Seedance\\-2.5 series

**Input without video**

|Resolution |480p |720p |1080p |4K |
|---|---|---|---|---|
|Aspect ratio |16:9 |16:9 |16:9 |16:9 |
|Output video duration (seconds) |5 |5 |5 |5 |
|Dreamina\\-Seedance\\-2.5 |${s25} |* $1.156 per video<br><br>* $0.231 per second |* $2.843 per video<br><br>* $0.569 per second |* $4.568 per video<br><br>* $0.914 per second |
|Dreamina\\-Seedance\\-2.5\\-flash |* $0.34 per video<br><br>* $0.07 per second |* $0.76 per video<br><br>* $0.15 per second |Not supported |Not supported |

#### Dreamina\\-Seedance\\-2.0 series

**Input without video**

|Resolution |480p |720p |1080p |4K |
|---|---|---|---|---|
|Output video duration (seconds) |5 |5 |5 |5 |
|Dreamina\\-Seedance\\-2.0\\-mini |* $0.18 per video<br><br>* $0.04 per second |* $0.38 per video<br><br>* $0.08 per second |Not supported |Not supported |
`;
const IMAGES = `## Image generation models

### Pricing

|Model |Input image |Output image |
|---|---|---|
|\`dola-seedream-5-5-261028\` |$0.008 |$0.035 |
`;
const NEW = `## Video generation models\n\n### Pricing\n\n${TOKEN_TABLE}\n### Billing examples\n\n${EXAMPLES()}\n${IMAGES}`;

// 1) 표기가 바뀌어도 같은 값 — 옛 모양 · 새 모양 모두 앱 ID 로 이어지고, 입력 영상 있는 표는 안 섞인다
const rOld = buildPricing({ byteplus: OLD + IMAGES }, APP), rNew = buildPricing({ byteplus: NEW }, APP);
const vals = (r) => APP.slice(0, 3).map((id) => JSON.stringify(r.models[id]?.byResolution));
ok(rOld.missing.length === 0 && rNew.missing.length === 0 && JSON.stringify(vals(rOld)) === JSON.stringify(vals(rNew)) &&
  rNew.models[S25].byResolution["480p"] === 0.1028 && rNew.models[S25].byResolution["4k"] === 0.9136 && rNew.models[MINI].byResolution["480p"] === 0.036 &&
  rNew.models[FLASH].byResolution["1080p"] === undefined && !rNew.models[S25].approx,
  "표기 바뀜: 「Dreamina Seedance 2.5」 · 「Dreamina\\-Seedance\\-2.5」 · 모델 ID 모두 같은 앱 모델 · 같은 값(입력 영상 있는 표는 안 섞임)",
  JSON.stringify({ old: vals(rOld), new: vals(rNew), missing: [rOld.missing, rNew.missing] }));
ok(["Dreamina Seedance 2.5", "Dreamina\\-Seedance\\-2.5", "dreamina-seedance-2-5-260628", "DREAMINA_SEEDANCE 2.5"].every((n) => modelKey(n) === "dreamina seedance 2 5") &&
  modelKey("dola-seedream-5-5-261028") === modelKey("seedream-5-5-261028") && modelKey("Dreamina-Seedance-2.5-flash") !== modelKey("Dreamina-Seedance-2.5"),
  "이름 열쇠: 대소문자 · 탈출 · 날짜 꼬리 · dola- 앞머리를 지우고, flash 같은 다른 모델은 안 섞음");
ok(rNew.models["seedream-5-5-261028"]?.perImageUsd === 0.035 && rNew.models["seedream-5-5-261028"]?.refImageUsd === 0.008,
  "대응표 없음: 시드림 문서 ID(dola-…)도 앱 ID 로 이어짐", JSON.stringify(rNew.models["seedream-5-5-261028"]));

// 2) 대응표 없이 새 모델 — 문서와 앱에 같은 이름이 생기면 코드 수정 없이 값이 붙는다
const NEW_MODEL = NEW.replace("|Dreamina\\-Seedance\\-2.5\\-flash |", "|Dreamina\\-Seedance\\-3.0 |* $0.9 per video<br><br>* $0.18 per second |* $1.5 per video<br><br>* $0.3 per second |Not supported |Not supported |\n|Dreamina\\-Seedance\\-2.5\\-flash |");
const r3 = buildPricing({ byteplus: NEW_MODEL }, [...APP, "dreamina-seedance-3-0-270101"]);
ok(r3.models["dreamina-seedance-3-0-270101"]?.byResolution?.["720p"] === 0.3 && r3.missing.length === 0, "새 모델: 대응표에 손대지 않아도 값이 붙음", JSON.stringify(r3.missing));

// 3) 예시 값표가 깨지면 토큰 값표로(어림) + 알림 · 둘이 다르면 검산 알림
const rTok = buildPricing({ byteplus: `## Video generation models\n\n${TOKEN_TABLE}\n${IMAGES}` }, APP);
const t25 = rTok.models[S25]?.byResolution || {};
ok(rTok.missing.length === 0 && rTok.models[S25]?.approx === true && Math.abs(t25["720p"] - 0.2312) / 0.2312 < 0.02 && Math.abs(t25["480p"] - 0.1028) / 0.1028 < 0.1 &&
  rTok.warnings.some((w) => /토큰 값표로 계산한 어림/.test(w)) && pricingAlerts(rTok).some((l) => /검산/.test(l)),
  "둘째 길: 예시 값표를 못 읽으면 토큰 값표 × 문서 공식으로 어림 값 + 알림", JSON.stringify({ t25, w: rTok.warnings }));
const rOff = buildPricing({ byteplus: NEW.replace("* $0.514 per video<br><br>* $0.103 per second", "* $5.14 per video<br><br>* $1.03 per second") }, APP);
ok(rOff.warnings.some((w) => /480p 예시 값 \$1\.028\/초 ↔ 토큰 값 계산/.test(w)) && rNew.warnings.length === 0 && rOld.warnings.length === 0,
  "검산: 예시 값과 토큰 계산이 15% 넘게 다르면 알림(맞으면 조용)", JSON.stringify({ off: rOff.warnings, ok: rNew.warnings }));

// 4) 12/5 회귀 — 이미지는 읽히고 영상만 못 읽어도 시댄스 값을 지우지 않는다(지난 값 · 값 기준 줄에 표시) + 알림에 문서의 비슷한 이름
const BROKEN = NEW.replace(/Dreamina\\-Seedance\\-2\.5 |dreamina\\-seedance\\-2\\-5\\-260628 /g, (m) => m.replace(/2\\?[.-]5/, "2.5\\-pro"))
  .replace(/\$[\d.]+ per second/g, "per second");   // 예시 값 · 토큰 값표 모두에서 2.5 를 못 찾게(이름이 「…2.5-pro」로 바뀐 셈)
const prev = { models: Object.fromEntries(APP.map((id) => [id, rNew.models[id]])) };
const rBroken = buildPricing({ byteplus: BROKEN }, APP, {}, prev, [], { today: "2026-12-05" });
const kept = rBroken.models[S25];
const alerts = pricingAlerts(rBroken).join("\n");
ok(!rBroken.failed.includes("byteplus") && rBroken.stale.includes(S25) && kept?.byResolution?.["480p"] === 0.1028 && kept.stale === "2026-12-05" &&
  /지난 값\(2026-12-05부터 공식 문서에서 못 읽음\)/.test(kept.basis) && !rBroken.missing.includes(S25),
  "지난 값: 문서 한 장에서 이미지는 읽혀도 못 읽은 영상 모델은 어제 값 그대로(값 기준 줄에 '지난 값')", JSON.stringify({ stale: rBroken.stale, missing: rBroken.missing, kept }));
const again = buildPricing({ byteplus: BROKEN }, APP, {}, { models: rBroken.models }, [], { today: "2026-12-06" });
ok(again.models[S25].stale === "2026-12-05" && (again.models[S25].basis.match(/지난 값/g) || []).length === 1,
  "지난 값: 다음 날도 처음 못 읽은 날 그대로(꼬리가 겹치지 않고 pricing.json 이 매일 바뀌지 않음)", again.models[S25].basis);
ok(/지난 값/.test(alerts) && new RegExp(`${S25}.*비슷한 이름: dreamina-seedance-2\.5-pro-260628`).test(alerts) && !/대응표에 한 줄/.test(alerts) && /sync\/pricing\.mjs/.test(alerts),
  "알림: 지난 값을 쓰는 모델 · 문서의 비슷한 이름 · 고칠 곳(틀린 길 '대응표에 한 줄' 없음)", alerts);
const rMiss = buildPricing({ byteplus: BROKEN }, APP);
ok(rMiss.missing.includes(S25) && /값 정보 없음/.test(pricingAlerts(rMiss).join("\n")) && /비슷한 이름/.test(pricingAlerts(rMiss).join("\n")),
  "알림: 지난 값도 없으면 '못 찾음' + 비슷한 이름", pricingAlerts(rMiss).join("\n"));

// 검토(12/8)에서 나온 것 — 하루 받기 실패엔 조용히 · 오래된 지난 값은 한 번 더 · 날짜 다른 판은 늦은 것 · 오프라인 열 빼기 · 예시 표에 없는 해상도 채우기
const rDown = buildPricing({ byteplus: null }, APP, {}, prev, [], { today: "2026-12-05" });
ok(rDown.stale.length === 0 && rDown.models[S25]?.byResolution?.["480p"] === 0.1028 && !rDown.models[S25].stale && pricingAlerts(rDown).length === 0,
  "받기 실패: 문서를 못 받은 날은 어제 값을 표시 없이(받기 실패 알림만 — 하루 끊김에 '지난 값'이 오가지 않음)", JSON.stringify({ stale: rDown.stale, alerts: pricingAlerts(rDown) }));
const rLong = buildPricing({ byteplus: BROKEN }, APP, {}, { models: rBroken.models }, [], { today: "2026-12-20" });
ok(rLong.longStale.includes(S25) && /14일 넘게/.test(pricingAlerts(rLong).join("\n")) && rBroken.longStale.length === 0,
  "오래된 지난 값: 14일이 넘으면 한 번 더 세게 알림", pricingAlerts(rLong).join("\n"));
const TWO_SNAPS = NEW.replace("|`dola-seedream-5-5-261028` |$0.008 |$0.035 |", "|`dola-seedream-5-5-261028` |$0.008 |$0.035 |\n|`dola-seedream-5-5-270101` |$0.008 |$0.05 |");
const snap = (id) => buildPricing({ byteplus: TWO_SNAPS }, [id]).models[id]?.perImageUsd;
ok(snap("seedream-5-5-261028") === 0.035 && snap("seedream-5-5-270101") === 0.05 && snap("seedream-5-5-290101") === 0.05,
  "날짜 다른 판: 앱 ID 와 날짜가 같은 판이 먼저(dola- 앞머리가 붙어도), 없으면 날짜가 늦은 판", JSON.stringify([snap("seedream-5-5-261028"), snap("seedream-5-5-270101"), snap("seedream-5-5-290101")]));
const OFFLINE_RES = `## Video generation models\n\n**Input without video**\n\n|Model |Online inference |||Offline inference |||\n|---|---|---|---|---|---|---|\n| |480p and 720p |1080p |4K |480p and 720p |1080p |4K |\n|dreamina\\-seedance\\-2\\-5\\-260628 |$10.70 |$11.70 |$4.70 |$5.35 |$5.85 |$2.35 |\n`;
const rOffline = buildPricing({ byteplus: OFFLINE_RES }, [S25]).models[S25]?.byResolution || {};
ok(Math.abs(rOffline["720p"] - 0.2312) < 0.001 && Math.abs(rOffline["4k"] - 0.9137) < 0.001,
  "오프라인 열: 묶음 머리가 Offline 인 열은 해상도가 있어도 안 읽음(온라인 값이 덮이지 않음)", JSON.stringify(rOffline));
const NO_4K = NEW.replace("|* $2.843 per video<br><br>* $0.569 per second |* $4.568 per video<br><br>* $0.914 per second |", "|* $2.843 per video<br><br>* $0.569 per second |Not supported |");
const m4 = buildPricing({ byteplus: NO_4K }, [S25]).models[S25];
ok(m4.byResolution["1080p"] === 0.5686 && Math.abs(m4.byResolution["4k"] - 0.9137) < 0.001 && /4k 는 100만 토큰당 값으로 계산한 어림/.test(m4.basis),
  "채우기: 예시 표에 없는 해상도는 토큰 계산 어림으로(값 기준에 적음)", JSON.stringify(m4));

// 구글 값 문서 새 모양(12/14) — 제목 꼬리표 {% id="…" %} → {#…}, Markdoc 표 → HTML 표, 탭 꼬리표 → 맨 줄 Standard · Batch. 옛 모양과 같은 값이어야
const { parseGoogle } = await import(new URL(`file:///${path.join(REPO, "sync", "pricing.mjs").replace(/\\/g, "/")}`).href);
const G_OLD = `## Gemini Nano Banana 3  {% id="gemini-nano-banana-3" %}\n\n{% tabs %}\n{% tab title="Standard" %}\n{% table %}\n* Feature\n* Paid\n\n---\n\n* Output price\n* $7.50 (text and thinking)\n  $30.00 (images)\n  Equivalent to $0.0336 per 1K image, $0.0504 per 2K image, $0.113 per 4K image, and $0.3402 per 8K image.\n\n---\n\n* Used to improve our products\n* No\n{% /table %}\n{% /tab %}\n{% tab title="Batch" %}\n* Output price\n* $0.0168 per 1K image\n{% /tab %}\n`;
const G_NEW = `## Gemini Nano Banana 3 🍌 {#gemini-nano-banana-3}\n\nStandard\n\n<table>\n<tr>\n<td>\n\nOutput price\n\n</td>\n<td>\n\nNot available\n\n</td>\n<td>\n\n$7.50 (text and thinking)\n$30.00 (images)\nEquivalent to $0.0336 per 1K image, $0.0504 per 2K image, $0.113 per 4K image, and $0.3402 per 8K image.\n\n</td>\n</tr>\n<tr>\n<td>\n\nGrounding with Google Search\n\n</td>\n<td>\n\n$14 per 1,000 requests\n\n</td>\n</tr>\n</table>\n\nBatch\n\n<table><tr><td>Output price</td><td>$0.0168 per 1K image</td></tr></table>\n`;
const gO = parseGoogle(G_OLD)["gemini-nano-banana-3"]?.byResolution, gN = parseGoogle(G_NEW)["gemini-nano-banana-3"]?.byResolution;
ok(gN?.["1K"] === 0.0336 && gN["4K"] === 0.113 && gN["8K"] === 0.3402 && JSON.stringify(gO) === JSON.stringify(gN),
  "구글 값 문서 새 모양: {#id} 제목 · HTML 표 · 맨 줄 Batch — 옛 모양과 같은 값(Batch 값 · 검색 값은 안 섞임)", JSON.stringify({ gO, gN }));

// 5) 동기화가 이 알림을 쓴다 · 지금 값표에 시댄스가 다 있다
const sync = fs.readFileSync(path.join(REPO, "sync", "sync.mjs"), "utf8");
ok(/attention\.push\(\.\.\.pricingAlerts\(result\)\)/.test(sync) && /JSON\.stringify\(\[result\.missing, result\.stale, result\.warnings, result\.longStale\]\)/.test(sync),
  "동기화: 알림은 pricingAlerts(못 찾음 · 지난 값 · 검산 · 오래된 지난 값이 달라진 날만)");
const pricing = JSON.parse(fs.readFileSync(path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate", "official", "pricing.json"), "utf8"));
const sd = Object.keys(pricing.models).filter((id) => /seedance/.test(id));
ok(sd.length >= 5 && sd.every((id) => pricing.models[id].byResolution?.["720p"] > 0) && !pricing.missing.some((id) => /seedance/.test(id)),
  "값표: 시댄스 모델 값이 다 있음(12/5~12/8 처럼 빠지지 않음)", JSON.stringify({ sd, missing: pricing.missing }));

console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
