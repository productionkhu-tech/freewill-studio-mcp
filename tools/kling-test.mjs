// 클링(Kling 4.0 · 4.0 Flash — 영상만, 클링 이미지는 쓰지 않음) 도입 준비 시험(12/15) — 요구 대장 R28.
//   node tools/kling-test.mjs
// 1) 저장소: 추천표 · 계열 · 공식 문서 연결(원문에서 바로 — 복사 안 함) · 문서 뽑기(HTML 틀 걷기 · 절 번호가 밀려도) · 사내 쓰는 법(영상 15절) · 값(클링 영상 값표)
// 2) 보내기 점검: 가짜 시댄스 앱(클링 판 설명서 · 상태 · 프로젝트 목록만 답함)에 send-to-seedance.mjs --dry-run.
//    진짜 앱 · 돈 · 사용자 폴더 · 사용 기록은 안 건드린다(가짜 집 · 가짜 임시 폴더 · 표 없음 — 커넥터에 안 닿음, R16).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const TMP = path.join(os.tmpdir(), `fw-kling-${process.pid}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const out = []; const ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 900).replace(/\n/g, "\n    ")}`}`);
const read = (p) => fs.readFileSync(p, "utf8").replace(/\r/g, "");
const imp = (p) => import(new URL(`file:///${path.join(REPO, p).replace(/\\/g, "/")}`).href);
const K4 = "kling-4.0", KF = "kling-4.0-flash", K45 = "kling-4.5-preview", KI = "kling-image-4.0";

// ------------------------------------------------------------------ 1) 저장소
const models = JSON.parse(read(path.join(GEN, "models.json")));
const tierN = (t) => ({ sota: 0, recommended: 1, other: 2 })[t] ?? 3;
const byKind = (k) => Object.entries(models.models).filter(([, m]) => m.kind === k).sort(([, a], [, b]) => tierN(a.tier) - tierN(b.tier) || (a.rank ?? 99) - (b.rank ?? 99));
const video = byKind("video"), image = byKind("image");
ok(/seedance/.test(video[0]?.[0] || "") && [K4, KF].every((id) => models.models[id]?.app === "seedance" && models.models[id].kind === "video" && models.models[id].tier !== "sota") &&
  !Object.keys(models.models).some((id) => /kling/i.test(id) && models.models[id].kind === "image") && image[0][1].tier === "sota" &&
  models.models[K4].useFor.includes("4K HDR") && !models.models[KF].useFor.some((u) => /4K|HDR/.test(u)),
  "추천: 기본 1순위는 그대로(영상 시댄스) · 클링 영상 둘은 선택지(HDR 은 4.0 만) · 클링 이미지는 없음", JSON.stringify(video.slice(0, 2)));
const rule = models.rules.find((r) => /^Kling 계열/.test(r)) || "";
ok(/기본 추천이 아니다/.test(rule) && /HDR/.test(rule) && /중간 키프레임/.test(rule) && /목소리 프로필/.test(rule) && /영상만, 클링 이미지는 쓰지 않는다/.test(rule) &&
  /소리를 끌 수 없고/.test(rule) && /자막 · 배경 음악/.test(rule) && /넣은 영상이 있으면 값이 는다\(출력보다 짧으면 약 1\.2배/.test(rule) && /키프레임 · 목소리 복제는 안 된다/.test(models.models[KF].summary) && /앱 목록에 없으면 권하지 않는다/.test(rule) && !/21:9/.test(rule),
  "추천: 클링은 장점이 필요할 때만(규칙 한 줄 — 다른 점 · 시댄스도 되는 21:9 는 장점에서 뺌)", rule);
const ranks = Object.values(models.models).filter((m) => m.kind === "video").map((m) => `${m.tier}${m.rank}`);
ok(new Set(ranks).size === ranks.length && new Set(Object.values(models.models).filter((m) => m.kind === "image").map((m) => `${m.tier}${m.rank}`)).size === image.length,
  "추천: 순위가 겹치지 않음(클링을 넣으며 밀린 순위)", ranks.join(" "));
const { sotaParts } = await imp("sync/app-tables.js");
const fam = sotaParts([K4, KF, "dreamina-seedance-2-5-260628", "dreamina-seedance-2-5-flash-261115", "gemini-omni-1.2-flash", "kling-3.0-omni"]);
const rla = read(path.join(REPO, "plugins", "freewill-studio", "scripts", "read-local-apps.mjs"));
ok(/^Seedance /.test(fam[0]) && fam.some((x) => /^Kling `kling-4\.0`/.test(x)) && fam.some((x) => /^Gemini Omni `gemini-omni/.test(x)) && !fam.some((x) => /Gemini Omni[^·]*kling/.test(x)) &&
  /\["Kling", \/\^kling\/i\], \["Gemini Omni", \/omni\/\]/.test(rla) && /LATER = new Set\(\[[^\]]*"Kling"/.test(rla),
  "계열: 클링은 시댄스 뒤 · kling-3.0-omni 같은 이름이 Gemini Omni 로 묶이지 않음(옴니보다 먼저 봄)", fam.join(" · "));

// 공식 문서 — 원문에서 바로(라이선스 표시가 없어 저장소에 복사 안 함). 영상 · 이미지 계열을 가른다
const sources = JSON.parse(read(path.join(REPO, "sync", "sources.json")));
// 서버(board/logic.mjs guideTopicsFor)가 고르는 방식 그대로 — 글자 · 숫자 · . * - 만 된 패턴을 대소문자 없이 정규식으로(\ ^ ( 같은 글자가 든 패턴은 서버가 버린다)
const versions = read(path.join(GEN, "official", "VERSIONS.md"));
const topicsFor = (id) => {
  const rows = versions.split("\n"), start = rows.findIndex((l) => /^\| 앱 모델 ID/.test(l)), out = [];
  for (const l of start < 0 ? [] : rows.slice(start + 2)) {
    if (!l.startsWith("|")) break;
    const [pat, top] = l.split("|").slice(1, 3).map((c) => [...c.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
    if ((pat || []).some((p) => /^[\w.*-]{1,60}$/.test(p) && new RegExp(p, "i").test(id))) for (const t of top || []) if (/^official:/.test(t)) out.push(t.replace("official:", ""));
  }
  return out.sort().join(",");
};
const V4T = "kling-ai-generate-video,kling-video,kling-video-prompts", V45T = "kling-ai-generate-video,kling-v45-preview-prompt,kling-video-4-5-preview";   // 4.5 는 4.0 설명서(키프레임 10장 · HDR)를 안 받는다 — 되는 것이 다르다
const want = { [K4]: V4T, [KF]: V4T, "kling-video-v4_0": V4T, "kling-video-v4_0_flash": V4T, "kling-video-v4_5_preview": V45T, [K45]: V45T, "kling-v4-5-preview": V45T, "kling-v3-omni": "kling-video-3-omni", "kling-3.0": "kling-video-3-omni",
  "kling-3.0-turbo": "kling-video-3-omni", "kling-video-o1": "kling-video-o1", "kling-image-o1": "", "kling-image-v3-omni": "" };
const kDocs = sources.docs.filter((d) => d.vendor === "Kling");
const allPats = [...kDocs, ...sources.tracked.filter((t) => /klingai-tech/.test(t.source || ""))].flatMap((d) => d.families);
const gotT = Object.fromEntries(Object.keys(want).map((id) => [id, topicsFor(id)]));
ok(Object.entries(want).every(([id, w]) => gotT[id] === w) && allPats.every((p) => /^[\w.*-]{1,60}$/.test(p)) && kDocs.length === 6 && !kDocs.some((d) => /image(?!-to-video)/.test(d.name + d.url)) && kDocs.every((d) => d.store === false && (d.html === "strip" || /raw\.githubusercontent\.com/.test(d.url))) &&
  !fs.existsSync(path.join(GEN, "official", "kling-video")),
  "공식 문서: 세대 · 이름 꼴마다 맞는 가이드(서버가 고르는 방식 그대로 — 4.x · 3.0 · O1, kling-4.0 · kling-video-v4_0 · kling-v3-omni … · 이미지 ID 는 안 감)", JSON.stringify(gotT, null, 1));
// 공식 Claude 플러그인(MIT) — 쓰는 법만 받음(실행 절차는 안 씀) · ClawHub 실행 스킬은 안 받음
const plugT = sources.tracked.filter((t) => t.source === "klingai-tech/claude-plugin");
const copied = (n) => { const d = path.join(GEN, "official", n); return fs.existsSync(d) ? [...fs.readdirSync(d), ...fs.readdirSync(path.join(d, "references")).map((f) => `references/${f}`)].sort().join(",") : ""; };
const tpn = read(path.join(REPO, "THIRD_PARTY_NOTICES.md"));
ok(plugT.map((t) => t.skill).join() === "kling-ai-generate-video" && !fs.existsSync(path.join(GEN, "official", "kling-ai-generate-image")) && plugT.every((t) => /^MIT/.test(t.license) && /MCP/.test(t.skip)) &&
  copied("kling-ai-generate-video") === "LICENSE.md,SKILL.md,references,references/motion-and-shots.md,references/scene-patterns.md" &&
  /KLING AI Pte Ltd/.test(read(path.join(GEN, "official", "kling-ai-generate-video", "LICENSE.md"))) && /## MIT License — kling-ai-generate-video/.test(tpn) && /klingai-tech\/claude-plugin/.test(tpn) &&
  sources.watch.some((w) => w.source === "klingai-tech/claude-plugin" && w.adopt === false) && !sources.tracked.some((t) => /clawhub/i.test(t.source || "")),
  "공식 플러그인: 영상 쓰는 법 스킬만(MIT) 사본 · 실행 절차는 건너뜀 · 제3자 고지 · 새 스킬 감시", JSON.stringify({ v: copied("kling-ai-generate-video") }));
const { extractDoc } = await imp("connector/docs.js");
const FIX = "# Kling 4.0 Video User Manual\n\n::: info-box\n\nIntro.\n\n## 1. Model Access Requirements\n\nBuy a pack.\n\n## 2. Before You Start\n\n### 2.1 Task Types\n\n| A | B |\n| - | - |\n| x | y |\n\n" +
  "### 2.3 Error Handling\n\nRetry stuff.\n\n## 3. Getting Started\n\n```bash\ncurl -X POST\n```\n\n## 9. Prompt Tips and Writing Suggestions\n\n::::: container guide-case\n\n<p class=\"guide-case-label\">Input</p>\n\n" +
  "<div class=\"guide-case-shot\">\n\n<button type=\"button\" class=\"guide-video-poster\" data-src=\"x.mp4\"><img src=\"p.webp\" alt=\"\" /></button>\n\n<p>Video 1</p>\n</div>\n\n" +
  "```text\nReference the camera path of @Video1. <keep> this.\n```\n\n```json\n{ \"settings\": {} }\n```\n\nAPI example\n\n## 10. FAQ\n\nNo music upload.\n";
const got = extractDoc(FIX, kDocs.find((d) => d.name === "kling-video"));
ok(/Task Types/.test(got) && !/Retry stuff/.test(got) && !/Buy a pack/.test(got) && !/curl/.test(got) && /Reference the camera path of @Video1\. <keep> this\./.test(got) &&
  /^Video 1$/m.test(got) && /^Input$/m.test(got) && !/<div|<img|<button|:::|API example|"settings"/.test(got) && /Prompt Tips/.test(got) && /No music upload/.test(got),
  "문서 뽑기: 화면 틀 HTML · ::: 줄 · API 코드는 걷고 글 · 프롬프트는 남김, 절 번호가 밀려도(8. → 9.) 잡힘", got);
const mm = extractDoc("## 1. Supported Generation Modes\n\nKeep.\n\n## Features\n\n<div>stay</div>\n", { sections: ["Supported Generation Modes"] });
ok(/Keep\./.test(mm) && !/stay/.test(mm) && /<div>stay<\/div>/.test(extractDoc("## A\n\n<div>stay</div>\n", {})),
  "문서 뽑기: 다른 문서는 그대로(HTML 걷기는 html:strip 일 때만 · 번호 없는 절 이름도 맞음)", mm);

// 사내 쓰는 법 — 영상 15절(클링 이미지는 쓰지 않음)
const sp = read(path.join(GEN, "references", "seedance-prompting.md"));
const s15 = sp.slice(sp.indexOf("## 15. 클링"));
ok(s15.length > 2000 && ["[Asset roles]", "[Overall settings]", "[Sequence of events]", "[Audio]"].every((k) => s15.includes(k)) && /official:kling-video`/.test(s15) && /official:kling-video-prompts/.test(s15) &&
  /Edit \[Video 1\]\./.test(s15) && /'Reference' 만 쓰면 편집이 아니라 새로 만들기로 갈 수 있다/.test(s15) && /컷은 모델이 알아서 나눈다/.test(s15) && /One continuous shot, no cuts\./.test(s15) && /no duplicates/.test(s15) && /한 몫으로 5개 · 합계 30초/.test(s15) && /One speaker at a time/.test(s15) && /한국어 포함/.test(s15) && /Keep everything else unchanged\./.test(s15) && /완성 화면으로 내라고 꼭 쓴다/.test(s15) &&
  /No subtitles\./.test(s15) && /No background music\./.test(s15) && /목소리 프로필은 \*\*말하는 사람의 목소리만\*\*/.test(s15) && /중간 키프레임/.test(s15) && 
  /3~30초 정수/.test(s15) && /3~20초 정수/.test(s15) && /\*\*HDR\*\*\(1080p · 4K\)/.test(s15) && /과금 초가 출력의 2배/.test(s15) && /실측 전/.test(s15) && /ClawHub/.test(s15) && /소수 초 점검은 클링에 쓰지 않는다/.test(s15) &&
  /`@image_1`/.test(s15) && /26,000/.test(s15) &&
  /\*\*편집 원본 · 레퍼런스 영상 조건\*\*/.test(s15) && /\*\*짧은 변 700px 이상\*\*/.test(s15) && /\*\*시댄스 480p 초안은 원본으로 못 쓴다\*\*/.test(s15) && /3~15\.5초 · 가로 · 세로 700~4,553px/.test(s15) && /3~10초 · 가로 · 세로 700~2,160px/.test(s15) && /30초 넘는 영상은 잘라서/.test(s15) && /가로세로 비 2:5~5:2/.test(s15) &&
  /\*\*세대마다\*\*/.test(s15) && /클링 웹 · 앱과 API/.test(s15) && !/클링 자기 앱에서만\*\*/.test(s15) && /\*\*3,072자\*\*/.test(s15) && /\*\*2,500자\*\*/.test(s15) && /shot 1, 3, …; shot 2, 4, …;/.test(s15) &&
  /움직임 먼저 순서/.test(s15) && /5초 컷에 카메라 동사를 쌓지 않는다/.test(s15) && /\*\*길이 합 = 전체\*\*/.test(s15) && /no burned-in subtitles, clean frame/.test(s15) && /훅 · 맥락 · 증거 · 마무리/.test(s15) && /official:kling-ai-generate-video/.test(s15),
  "사내 쓰는 법: 영상 15절 — 공식 네 칸 · 편집은 Edit · 편집 원본 조건(700px · 480p 초안 안 됨) · 콘티는 완성 화면 · 자막 · 음악 · 한도 · 세대마다 · 플러그인 요령 · 값 · 실측 전", s15.slice(0, 300));
// 12/30 사용자 "일단 우리도 이 4.5 mcp에 넣긴 해둬야할듯" — 여러 그림 레퍼런스(Multi-Ref 베타)는 웹 · API 다 된다. 첫 화면까지 그림으로 정할 때만 한 장에 모은다
const s45 = s15.slice(s15.indexOf("**4.5 Preview — 레퍼런스 그림이 여럿일 때"), s15.indexOf("**틀 — 공식 네 칸.**"));
const way1 = s45.slice(s45.indexOf("**① "), s45.indexOf("**② ")), way2 = s45.slice(s45.indexOf("**② "), s45.indexOf("**받은 뒤 앞부분"));
ok(/Multi-Ref 베타/.test(way1) && /9장까지 따로/.test(way1) && /웹은 옴니 레퍼런스가 아니라 \*\*키프레임\*\*에서[^\n]*다중 이미지 참조 Beta/.test(way1) && /API 도 된다/.test(way1) && /첫 · 끝 프레임과 같이 못 넣는다/.test(way1) && /@image_1 is /.test(way1) && /합칠 필요가 없다/.test(way1) && /`refer_image`/.test(way1) && /Open with the composition of @image_1/.test(way1) && /보통은 ①/.test(s45) &&
  ![s15, models.models[K45]?.summary || "", read(path.join(REPO, "REQUIREMENTS.md"))].some((x) => /웹은 키프레임 모드뿐|API 만 (?:그림|여러)/.test(x)),
  "4.5: 레퍼런스가 여럿이면 Multi-Ref 먼저(웹 · API, 9장) — '웹엔 없다'는 틀린 말이 없음", way1.slice(0, 400));
ok(/①은 첫 프레임을 못 받는다/.test(way2) && /합친 그림 전체의 비율이 영상 비율/.test(way2) && /글자 · 번호 · 테두리/.test(way2) && /자리로 부르고/.test(way2) && /reference only/.test(way2) && /already fills the frame at 00:00/.test(way2) && !/@image_\d is/.test(way2) && /실측 전/.test(s45),
  "4.5: 한 장에 모아 첫 프레임으로 — 언제 · 그림 만들기 · 프롬프트 순서", way2.slice(0, 400));
ok(/다시 인코딩/.test(s45) && /-c copy/.test(s45) && /영상마다 다르/.test(s45) && /trim=start_frame=/.test(s45) && /atrim=start=/.test(s45) && /원본은 그대로/.test(s45) && /14일/.test(s45) && /같은 초안/.test(s45),
  "4.5: 앞에 비친 시트 잘라 내기 · 초안 → 1080p 본편", s45.slice(-600));
ok(/앱 목록에 없으면 프롬프트만/.test(s45) && /official:kling-v45-preview-prompt/.test(s15) && /official:kling-video-4-5-preview/.test(s15) && models.models[K45]?.tier === "other" && models.models[K45].kind === "video" && /앱 목록에 없으면 권하지 않는다/.test(models.models[K45].summary),
  "4.5: 앱 목록에 없으면 프롬프트만 — 기본 추천이 아니고 공식 스킬 · API 문서로 이어짐", JSON.stringify(models.models[K45] || null));
const w45 = (sources.watchFiles || []).filter((w) => /^kling-(?:45-reference-sheet|skills-page)$/.test(w.name)), idxK = sources.index.find((w) => w.vendor === "Kling");
ok(w45.length === 2 && w45.every((w) => w.house === "seedance-prompting#15" && w.urls.every((u) => /^https:\/\/(?:raw\.githubusercontent\.com\/klingai-dev|kling\.ai\/document-api)\//.test(u))) &&
  new RegExp(idxK.match, "i").test("https://kling.ai/document-api/api/video/5-0/image-to-video.md") && !["kling-v45-preview-prompt", "kling-v45-preview-multi-image-ref-video", "kling-v45-preview-intro-trim"].some((n) => fs.existsSync(path.join(GEN, "official", n))) &&
  !/docs\.google\.com|qingque/.test(JSON.stringify(sources)),
  "4.5: 새 세대 API 문서 · 클링 스킬 쪽 · 한 장 모으기 스킬을 감시(라이선스 표시가 없어 사본은 없음)", JSON.stringify(w45.map((w) => w.name)));
const ip = read(path.join(GEN, "references", "image-prompting.md"));
ok(!/클링|kling/i.test(ip) && !/kling-image/.test(read(path.join(GEN, "GUIDE.md"))) && !(sources.pricing || []).some((p) => p.key === "kling-image") &&
  /클링 이미지는 쓰지 않는다/.test(read(path.join(REPO, "CLAUDE.md"))) && /official:kling-ai-generate-image/.test(s15) === false,
  "클링 이미지는 쓰지 않음 — 이미지 지침 · 문서 · 스킬 · 값 · 추천표에 없음(사용자 12/15)");
const guide = read(path.join(GEN, "GUIDE.md"));
ok(/클링 15절/.test(guide) && /클링은 같은 mode · 같은 표기/.test(read(path.join(GEN, "references", "app-rules.md"))) &&
  /클링\(Kling 4\.0 · 4\.0 Flash\)/.test(read(path.join(GEN, "references", "send-seedance.md"))),
  "지침: 시작 지침 · 보내기 안내에 클링 갈래(15절)");
// 12/30 사용자 — 고를 수 있는지는 앱이 정한다. 지침이 '잠겨 있다'고 적어 두면 앱이 연 뒤에 앱 목록과 다른 말을 한다
const mdIn = (dir) => fs.readdirSync(dir).filter((f) => /\.(md|json)$/.test(f)).map((f) => path.join(dir, f));
const locked = [...mdIn(GEN), ...mdIn(path.join(GEN, "references"))].flatMap((f) => read(f).split(/\r?\n/).filter((l) => /클링|kling/i.test(l))
  .flatMap((l) => l.split(/(?<=[.다요])\s|\|/)).filter((x) => /클링|kling/i.test(x) && /잠겨|잠김|잠금|출시 예정|못 고[르른름]|못 골라|고를 수 (?:없|있는 것이 없)|지금은 권하지 않/.test(x)).map((x) => `${path.basename(f)}: ${x.trim().slice(0, 120)}`));
ok(!locked.length, "지침: 클링이 잠겼다는 말을 적지 않는다(앱 목록이 정한다)", locked.join("\n"));
ok(["kling-3.0", "kling-3.0-omni"].every((id) => /해상도를 안 말하면 1080p 바로 최종/.test(models.models[id].summary)) && /해상도를 따로 말하지 않았으면 1080p/.test(rule) &&
  /\*\*해상도를 따로 말하지 않았으면 1080p 바로 최종\*\*/.test(s15) && /첫 프레임 · 첫끝 · 편집만 `adaptive`/.test(s15) && /클링 3\.0 · 3\.0 Omni\*\* 는 초안이 없다 — 해상도를 안 말했으면 1080p/.test(read(path.join(GEN, "references", "send-seedance.md"))),
  "지침: 클링은 해상도 말이 없으면 1080p(추천표 · 15절 · 보내기 안내가 같은 말) · 비율 adaptive 는 프레임 · 편집만");

// 값 — 클링 값표 두 장(마크다운 표 · "1.0 Unit ($0.157) /s" 칸)
const { parseKling } = await imp("sync/pricing.mjs");
const VID = "Kling 4.0 and Kling 4.0 Flash are billed ...\n\n- No input video: price × output duration\n- Input video duration ≤ output duration: price × output duration × 2\n- Input video duration > output duration: price × (input video duration + output duration)\n\n" +
  "| Model | Features | Billing Type | Price (720p) | Price (1080p) | Price (4K) |\n| --- | --- | --- | --- | --- | --- |\n" +
  "| Kling 4.0 | No Input Video (Input videos include …) | Per second | 1.0 Unit ($0.157) /s | 1.5 Units ($0.235) /s | 3.5 Units ($0.549) /s |\n" +
  "| Kling 4.0 | With Input Video (Input Duration ≤ Output Duration) | Per second | 0.6 Units ($0.094) /s | 0.9 Units ($0.141) /s | 2.1 Units ($0.329) /s |\n" +
  "| Kling 4.0 | HDR Output (Additional charges apply) | Per second | - | + 0.3 Units ($0.047) /s | + 0.5 Units ($0.078) /s |\n" +
  "| Kling 4.0 Flash | No Input Video | Per second | 0.6 Units ($0.094) /s | - | - |\n| Kling 3.0 | No Native Audio | Per second | 0.6 Units ($0.084) /s | 0.8 Units ($0.112) /s | 3.0 Units ($0.42) /s |\n" +
  "| Kling 3.0 | With Native Audio | Per second | 0.9 Units ($0.126) /s | 1.2 Units ($0.168) /s | 3.0 Units ($0.42) /s |\n| Kling 3.0 | Motion Control | Per second | 0.9 Units ($0.126) /s | 1.2 Units ($0.168) /s | - |\n" +
  "| Kling 3.0 Omni | No Reference Video Input x No Native Audio (Reference videos include …) | Per second | 0.6 Units ($0.084) /s | 0.8 Units ($0.112) /s | 3.0 Units ($0.42) /s |\n" +
  "| Kling 3.0 Omni | No Reference Video Input x With Native Audio | Per second | 0.8 Units ($0.112) /s | 1.0 Unit ($0.14) /s | 3.0 Units ($0.42) /s |\n" +
  "| Kling 3.0 Omni | With Reference Video Input x No Native Audio | Per second | 0.9 Units ($0.126) /s | 1.2 Units ($0.168) /s | 3.0 Units ($0.42) /s |\n" +
  "| Kling 4.5 Preview | Draft to Video | Per second (Total duration = Output duration) | - | 1.2 Units ($0.199) /s | - |\n| Kling 4.5 Preview | No Input Video | Per second (Total duration = Output duration) | - | 1.57 Units ($0.246) /s | - |\n" +
  "| Kling 2.6 | With Native Audio x With Voice Reference | Per second | - | 1.2 Units ($0.168) /s | - |\n| Avatar | Avatar | Per second | 0.4 Units ($0.056) /s | 0.8 Units ($0.112) /s | - |\n";
const IMG = "| Model | Function | Billing Method | Reference Image/Element Input Price | Output Specs - Length | Output Specs - Resolution | Output Price |\n| --- | --- | --- | --- | --- | --- | --- |\n" +
  "| Kling Image 4.0 | Single Image (Text-to-Image, Image-to-Image) | Total | 0.8 Units ($0.003) / image | - | 2K | 16 Units ($0.063) / image |\n" +
  "| Kling Image 4.0 | Image Series (Text-to-Image, Image-to-Image) | Total | 0.8 Units ($0.003) / image | - | 4K | 24 Units ($0.094) / image |\n" +
  "| Kling Image 4.0 | Single Image (Text-to-Image, Image-to-Image) | Total | 0.8 Units ($0.003) / image | - | 8K | 40 Units ($0.157) / image |\n" +
  "| Kling Image 4.0 | Long Image · Webpage Design | Total | 0.8 Units ($0.003) / image | - | 2K | 152 Units ($0.596) / image |\n| Kling Image 3.0 | Text-to-Image, Image-to-Image | Total | - | - | 1K、2K | 8 Units ($0.028) / image |\n";
const pv = parseKling(VID), pi = parseKling(IMG);
ok(pv["Kling 4.0"]?.byResolution["1080p"] === 0.235 && pv["Kling 4.0"].withVideoByResolution["4k"] === 0.329 && pv["Kling 4.0"].hdrByResolution["4k"] === 0.078 && pv["Kling 4.0"].hdrByResolution["720p"] === undefined &&
  /2×출력/.test(pv["Kling 4.0"].withVideoSeconds) && pv["Kling 4.0 Flash"]?.byResolution["720p"] === 0.094 && pv["Kling 3.0"]?.byResolution["1080p"] === 0.168 && pv["Kling 3.0"].silentByResolution["1080p"] === 0.112 &&
  pv["Kling 3.0 Omni"]?.byResolution["1080p"] === 0.14 && pv["Kling 3.0 Omni"].withVideoByResolution["1080p"] === 0.168 && !pv["Kling 3.0 Omni"].withVideoSeconds && !pv["Kling 2.6"] && !pv.Avatar &&
  pi["Kling Image 4.0"]?.byResolution["2K"] === 0.063 && pi["Kling Image 4.0"].byResolution["8K"] === 0.157 && pi["Kling Image 4.0"].byResolution["4K"] === undefined && pi["Kling Image 4.0"].refImageUsd === 0.003 && pi["Kling Image 3.0"]?.byResolution["2K"] === 0.028 && !pi["Kling Image 3.0"].refImageUsd,
  "값: 클링 값표 — 4.x(넣은 영상 없음 · 있음 · HDR), 3세대(소리 켬 · 끔 · 레퍼런스 영상 줄), 이미지(한 장 · 3.0) · 목소리 레퍼런스 · 동작 따라 하기 · 아바타 · 긴 그림은 안 읽음", JSON.stringify({ pv, pi }));
const { modelKey } = await imp("sync/pricing.mjs");
const sameKey = (a, b) => modelKey(a) === modelKey(b);
ok(sameKey("kling-video-v4_0", "Kling 4.0") && sameKey(K4, "Kling 4.0") && sameKey("kling-video-v4_0_flash", "Kling 4.0 Flash") && sameKey("kling-v3-omni", "Kling 3.0 Omni") &&
  sameKey("kling-video-v4_5_preview", "Kling 4.5 Preview") && sameKey(K45, "Kling 4.5 Preview") && !sameKey(K45, "Kling 4.0") && sameKey("kling-video-o1", "Kling O1") && sameKey("kling-image-o1", "Kling Image O1") && sameKey(KI, "Kling Image 4.0") && !sameKey("kling-video-v4_0", "Kling 4.0 Flash") &&
  modelKey("dreamina-seedance-2-5-260628") === "dreamina seedance 2 5" && modelKey("gemini-3-pro-image") === "gemini 3 pro image",
  "값: 앱 ID 꼴이 달라도 같은 값(kling-video-v4_0 · kling-v3-omni · kling-video-o1 ↔ 값표 이름), 다른 회사 이름은 그대로");
const pricing = JSON.parse(read(path.join(GEN, "official", "pricing.json")));
ok(pricing.models[K4]?.source === "kling-video" && pricing.models[K4].withVideoByResolution && pricing.models[KF]?.byResolution?.["720p"] > 0 && 
  sources.pricing.filter((p) => p.vendor === "Kling").map((p) => p.key).join() === "kling-video" && !pricing.models[KI],
  "값: 공식 값표에 클링 영상 둘(앱 배포 전에도 추천표에 있어 미리 · 이미지 값표는 안 받음)", JSON.stringify({ k4: pricing.models[K4]?.byResolution, kf: pricing.models[KF]?.byResolution, ki: pricing.models[KI]?.byResolution }));

ok(pv["Kling 4.5 Preview"]?.byResolution["1080p"] === 0.246 && pricing.models[K45]?.source === "kling-video" && pricing.models[K45].byResolution["480p"] > 0 && pricing.models[K45].byResolution["1080p"] > pricing.models[K45].byResolution["480p"],
  "값: 4.5 Preview — 480p 초안 · 1080p(초안 → 본편 줄은 따로라 섞지 않음)", JSON.stringify({ a: pv["Kling 4.5 Preview"], b: pricing.models[K45] }));

// ------------------------------------------------------------------ 2) 가짜 시댄스 앱(클링 판 — 설명서 칸은 앱이 정하기 전이라 시댄스 꼴 + provider "kling")
const VERSION = "26.12.1501-test";
const mode = (id, image, vid, aud, extra = {}) => ({ id, name: id, refs: { image, video: vid, audio: aud }, ratioLocked: false, durationLocked: false, returnLastFrame: false, ...extra });
const kModes = [mode("text_to_video", 0, 0, 0), mode("image_to_video_first", 1, 0, 0, { ratioLocked: true }), mode("image_to_video_first_last", 2, 0, 0, { ratioLocked: true }),
  mode("multimodal_reference", 10, 5, 0), mode("edit_video", 9, 5, 0)];
const kModel = (id, name, res, max) => ({ id, name, provider: "kling", guide: null, needsGrant: false, duration: { min: 3, max, auto: false }, resolutions: res, fourKNeedsGrant: false,
  defaults: { resolution: res[0], ratio: "16:9", duration: 5 }, draft: null, outputFormats: [], modes: kModes, tasks: null, notes: [] });
const sd25 = { id: "dreamina-seedance-2-5-260628", name: "Seedance 2.5", provider: "byteplus", guide: "sd25-pe", needsGrant: true, duration: { min: 4, max: 30, auto: true },
  resolutions: ["480p", "720p", "1080p", "4k"], fourKNeedsGrant: true, defaults: { resolution: "720p", ratio: "16:9", duration: 5 },
  draft: { defaultOn: true, resolution: "480p", final: "1080p", finals: ["1080p", "4k"] }, outputFormats: [{ id: "mov", label: "mov", isDefault: true }, { id: "mp4", label: "", isDefault: false }],
  modes: [mode("text_to_video", 0, 0, 0)], tasks: null, notes: [] };
const FEATURES = ["send-any-project", "agent_model_defaults", "asset_refs", "wait_reason", "card_flags"];
const manual = { app: "seedance", appVersion: "26.12.1501", version: VERSION, features: FEATURES, ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] },
  outputCount: { min: 1, max: 3 }, settings: Object.fromEntries(["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format", "dynamic_range", "audio_mode", "multi_shot"].map((k) => [k, k])),
  models: [sd25, kModel(K4, "Kling 4.0", ["720p", "1080p", "4k"], 30), kModel(KF, "Kling 4.0 Flash", ["720p"], 20), kModel("kling-v3-omni", "Kling 3.0 Omni", ["720p", "1080p"], 15), kModel("kling-video-o1", "Kling O1", ["720p", "1080p"], 10), kModel(K45, "Kling 4.5 Preview", ["480p", "1080p"], 45)] };
const ALLOWED = [sd25.id, K4, KF, "kling-v3-omni", "kling-video-o1", K45];
const project = () => ({ id: "p1", name: "시험", group: "", billing: { name: "시험 코드", id: "b1" }, allowedModels: ALLOWED, fourK: true, fourK25: false, current: true, shown: true });
const json = (res, code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "GET" && u.pathname === "/api/agent/manual") return json(res, 200, { ok: true, version: VERSION, manual, text: "# 가짜 설명서" });
  if (req.method === "GET" && u.pathname === "/api/agent/status") return json(res, 200, { ok: true, screenAlive: true, project: "시험", billing: "시험 코드", allowedModels: ALLOWED,
    fourK: true, fourK25: false, generating: 0, billingReady: true, composer: true, pending: 0, features: FEATURES, manualVersion: VERSION, manualStale: false });
  if (req.method === "POST" && u.pathname === "/api/agent/commands") {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
      const { command } = JSON.parse(b || "{}");
      const result = command === "projects.list" ? { projects: [project()] } : command === "collections.list" ? { collections: [] } : command === "cards.list" ? { cards: [] } : {};
      json(res, 200, { ok: true, id: "c1", status: "done", result });
    });
    return;
  }
  if (req.method === "POST" && u.pathname === "/api/agent/jobs") return json(res, 500, { error: "시험 서버는 보내기를 받지 않는다" });   // dry-run 만 — 혹시 나가면 실패로 드러나게
  json(res, 404, { error: "없음" });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const SD = `http://127.0.0.1:${server.address().port}`;
const HOME = path.join(TMP, "home"); fs.mkdirSync(HOME, { recursive: true });
const FAKE_TEMP = path.join(TMP, "temp"); fs.mkdirSync(FAKE_TEMP, { recursive: true });
const catalog = path.join(TMP, "catalog.json");
fs.writeFileSync(catalog, JSON.stringify({ rules: models.rules, recommend: models.models, pricing: { ...pricing.models, "kling-v3-omni": pv["Kling 3.0 Omni"], "kling-video-o1": { ...pv["Kling 3.0 Omni"], silentByResolution: undefined } } }));
let n = 0;
const dry = (jobs, env = {}) => new Promise((done) => {
  const f = path.join(TMP, `jobs_${++n}.json`);
  fs.writeFileSync(f, JSON.stringify({ manual: VERSION, project: "시험", billing: "시험 코드", defaults: {}, jobs }, null, 2));
  const p = spawn(process.execPath, [path.join(REPO, "plugins", "freewill-studio", "scripts", "send-to-seedance.mjs"), f, "--dry-run"], {
    env: { ...process.env, FREEWILL_SD_URL: SD, USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "AppData"), TEMP: FAKE_TEMP, TMP: FAKE_TEMP, TMPDIR: FAKE_TEMP,
      FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog, ...env },
  });
  let o = ""; p.stdout.on("data", (c) => (o += c)); p.stderr.on("data", (c) => (o += c));
  const t = setTimeout(() => p.kill(), 90000); p.on("close", () => { clearTimeout(t); done(o); });
});
const PROMPT = "[Overall settings]\nScene: a florist's shop after the rain, wet pavement. Style: 35mm film. Camera tone: calm handheld.\n\n[Sequence of events]\n0–3s: She sets a wooden sign outside.\n" +
  "3s–end: Close-up as she looks up and says \"Doors open.\"\n\n[Audio]\nAmbient: light rain from the awning. Music: a soft acoustic guitar. No subtitles.";
const kJob = (extra = {}) => ({ name: "k", model: K4, mode: "text_to_video", ratio: "16:9", resolution: "1080p", duration: 5, output_count: 1, generate_audio: true, prompt: PROMPT, ...extra });
const files = (kind, k) => Array.from({ length: k }, (_, i) => { const p = path.join(TMP, `${kind}${i + 1}.${kind === "img" ? "png" : "mp4"}`); fs.writeFileSync(p, "x"); return { path: p, why: "시험용 — 인물 얼굴만, 다른 것은 가져오지 않는다" }; });
const STOP = /한 개도 보내지 않았다|고칠 것|멈춤/;
const cost = (x) => `$${x.toFixed(x < 0.1 ? 3 : 2)}`;

let t = await dry([kJob(), kJob({ name: "k2", model: KF, resolution: "720p" })]);
ok(/1\. k · model=kling-4\.0 [^\n]*초안=없음\(바로 최종\)/.test(t) && t.includes(`예상 값(공식 달러): 약 ${cost(0.235 * 5)} (1080p 5초 × 1편)`) &&
  (t.match(/클링은 아직 우리 작업으로 실측 전이다/g) || []).length === 1 && !/소수 초|【|SCENE CONTEXT|DECISIVE|output_format|자막 말이 없다|음악 말이 없다/.test(t) && !STOP.test(t),
  "점검: 클링 작업은 시댄스 점검 없이 카드까지(초안 없음 · 예상 값 · 실측 전 알림은 한 번)", t);
t = await dry([kJob({ prompt: PROMPT.replace(" Music: a soft acoustic guitar. No subtitles.", "") })]);
ok(/자막 말이 없다 — 클링은 자막을 저절로 넣을 수 있다/.test(t) && /음악 말이 없다 — 클링은 배경 음악을 저절로 붙일 수 있다/.test(t) && !STOP.test(t),
  "점검: 대사에 자막 말 · 음악 말이 없으면 확인할 것(막지 않음)", t);
t = await dry([kJob({ resolution: "720p", dynamic_range: "hdr" }), kJob({ name: "hdr4k", resolution: "4k", dynamic_range: "hdr" })]);
ok(/k: HDR 은 1080p · 4K 에서만 된다\(지금 720p\)/.test(t) && !/hdr4k: HDR 은/.test(t), "점검: 720p HDR → 보내기 전 멈춤(4K HDR 은 통과)", t);
t = await dry([kJob({ name: "hdr4k", resolution: "4k", dynamic_range: "hdr" })]);
ok(t.includes(`약 ${cost(0.549 * 5 + 0.078 * 5)} (4k 5초 × 1편) · HDR 초당 $0.078 포함`), "값: 카드 예상 값에 HDR 초당 더함", t);
const REF = "[Asset roles]\n[Image 1] is the florist — keep her face and green apron. Reference only the camera path of [Video 1]; do not carry over its people.\n\n" + PROMPT;
t = await dry([kJob({ mode: "multimodal_reference", ratio: "adaptive", refs: [...files("img", 1), ...files("vid", 1)], prompt: REF })]);
ok(t.includes(`약 ${cost(0.141 * 2 * 5)} 부터 (1080p 5초 × 1편) · 넣은 영상이 있어 초당 ${cost(0.141)} × 출력의 2배`) && !STOP.test(t),
  "값: 넣은 영상이 있으면 낮은 초당 값 × 출력 2배 '부터'", t);
t = await dry([kJob({ prompt: `${PROMPT} ${"Soft light falls across the counter. ".repeat(720)}` })]);
ok(/클링 프롬프트가 한도\(8,000토큰/.test(t), "점검: 클링 프롬프트 한도(영어 26,000자 꼴) → 보내기 전 멈춤", t.slice(0, 600));
t = await dry([kJob({ mode: "multimodal_reference", ratio: "adaptive", refs: [{ asset: "asset://asset-20261215-abc", type: "image", why: "확정 인물 — 얼굴만, 다른 것은 가져오지 않는다" }, ...files("vid", 1)], prompt: REF })]);
ok(/클링은 BytePlus 에셋 ID 레퍼런스를 받지 않는다/.test(t), "점검: 클링에 BytePlus 에셋 ID → 보내기 전 멈춤", t);
t = await dry([kJob({ mode: "multimodal_reference", ratio: "adaptive", refs: [...files("img", 1), ...files("vid", 1)], prompt: REF.replace("[Image 1]", "@image_1") })]);
ok(/@image_1 은 공식 문서의 표기다 — 앱에서는 \[Image 1\]/.test(t) && STOP.test(t), "점검: 공식 표기 @image_1 → 보내기 전 멈춤(앱 표기 [Image N])", t);
const EDIT = (first) => kJob({ name: "ed", mode: "edit_video", ratio: "adaptive", refs: [...files("vid", 2), ...files("img", 1)], prompt: `${first} Replace the woman's coat with the coat in [Image 1].\n\n[Audio]\nKeep the original rain ambience. No background music. No subtitles.` });
t = await dry([EDIT("Reference [Video 1].")]);
ok(/ed: 클링 편집은 첫 문장을 'Edit \[Video 1\]\.' 로 연다/.test(t) && /ed: 편집인데 지킬 것이 없다/.test(t), "점검: 클링 편집 — 첫 문장 'Edit' · 지킬 것이 없으면 확인할 것", t);
t = await dry([kJob({ ...EDIT("Edit [Video 1]."), prompt: EDIT("Edit [Video 1].").prompt.replace("[Image 1].", "[Image 1]. Keep everything else unchanged.") })]);
ok(!/클링 편집은 첫 문장을|편집인데 지킬 것이 없다|편집 원본은 하나뿐/.test(t) && !STOP.test(t), "점검: 'Edit [Video 1]. … Keep everything else unchanged.' 는 통과", t);

const P3 = (extra = {}) => kJob({ name: "k3", model: "kling-v3-omni", ...extra });
t = await dry([P3({ generate_audio: false })]);
ok(t.includes(`약 ${cost(0.112 * 5)} (1080p 5초 × 1편 · 소리 끔)`), "값: 3세대 — 소리를 끄면 낮은 초당 값", t);
t = await dry([P3({ generate_audio: false, mode: "multimodal_reference", ratio: "16:9", refs: [...files("img", 1), ...files("vid", 1)], prompt: REF })]);
ok(t.includes(`약 ${cost(0.168 * 5)} (1080p 5초 × 1편 · 소리 끔) · 레퍼런스 영상이 있어 초당 ${cost(0.168)}`) && !/부터/.test(t.split("예상 값")[1] || ""), "값: 3.0 Omni 레퍼런스 영상 — 그 줄의 초당 값 그대로(2배 아님)", t);
t = await dry([P3({ prompt: `${PROMPT} ${"Soft light falls across the counter. ".repeat(80)}` }), kJob({ name: "o1", model: "kling-video-o1", prompt: `${PROMPT} ${"Soft light falls across the counter. ".repeat(70)}` }), kJob({ name: "k4ok", prompt: `${PROMPT} ${"Soft light falls across the counter. ".repeat(80)}` })]);
ok(/k3: 클링 3\.0 프롬프트는 3,072자까지다/.test(t) && /o1: 클링 O1 프롬프트는 2,500자까지다/.test(t) && !/k4ok: 클링/.test(t), "점검: 세대마다 프롬프트 한도(3.0 3,072자 · O1 2,500자 · 4.0 은 글자 비율)", t);

t = await dry([kJob({ name: "k45ok", model: K45, prompt: `${PROMPT} ${"Soft light falls across the counter. ".repeat(1000)}` }), kJob({ name: "k45en", model: K45, prompt: `${PROMPT} ${"Soft light falls across the counter. ".repeat(1500)}` }), kJob({ name: "k45etc", model: K45, prompt: `${PROMPT} ${"é".repeat(22100)}` })]);
ok(!/k45ok: 클링 4\.5 프롬프트/.test(t) && /k45en: 클링 4\.5 프롬프트가 한도\(16,000토큰/.test(t) && /k45etc: 클링 4\.5 프롬프트가 한도/.test(t), "점검: 4.5 Preview 프롬프트 한도(영어 52,000자 · 그 밖 22,000자 꼴) → 보내기 전 멈춤", t.slice(0, 900));

t = await dry([P3({ name: "noRes", resolution: undefined }), kJob({ name: "flashNoRes", model: KF, resolution: undefined })]);
ok(/noRes: resolution 를? ?[^\n]*안 적었다[^\n]*말하지 않았으면 1080p\(사용자 12\/30\)/.test(t) && /flashNoRes: resolution/.test(t) && !/flashNoRes: resolution[^\n]*1080p\(사용자/.test(t) && STOP.test(t),
  "점검: 해상도 없는 클링 → 보내기 전 멈추고 1080p 를 알림(720p 뿐인 Flash 엔 안 붙임)", t);

// 앱에 든 3.0 · 3.0 Omni 의 소리(audio_mode) · 멀티샷(multi_shot) — 앱 src/lib/kling.ts 규칙 그대로(12/25)
t = await dry([P3({ generate_audio: undefined, audio_mode: "off", multi_shot: true })]);
ok(t.includes(`약 ${cost(0.112 * 5)} (1080p 5초 × 1편 · 소리 끔)`) && /audio_mode=off/.test(t) && /multi_shot=true/.test(t) && !STOP.test(t), "점검: 3.0 은 audio_mode 만 적어도 되고(generate_audio 없이) 끄면 낮은 값 · 멀티샷은 카드에 보인다", t);
const VREF = { mode: "multimodal_reference", ratio: "16:9", refs: [...files("img", 1), ...files("vid", 1)], prompt: REF };
t = await dry([P3({ ...VREF, name: "vOn" }), P3({ ...VREF, name: "vOff", audio_mode: "off" }), P3({ ...VREF, name: "vMs", audio_mode: "off", multi_shot: false })]);
ok(/vOn: 클링 3\.0 은 레퍼런스 영상이 있으면 소리를 못 만든다/.test(t) && !/vOff: 클링/.test(t) && /vMs: 클링 3\.0 은 레퍼런스 영상이 있으면 멀티샷을 끌 수 없다/.test(t) && STOP.test(t),
  "점검: 3.0 Omni 레퍼런스 영상 — 소리 만들기 · 멀티샷 끄기는 보내기 전 멈춤, 무음은 통과", t);
const E3 = (extra) => P3({ mode: "edit_video", ratio: "adaptive", refs: files("vid", 1), prompt: "Edit [Video 1]. Change the rain to snow. Keep everything else unchanged. No background music. No subtitles.", ...extra });
t = await dry([E3({ name: "eNew", audio_mode: "native" }), E3({ name: "eKeep", audio_mode: "original" }), E3({ name: "eMs", audio_mode: "off", multi_shot: true })]);
ok(/eNew: 클링 3\.0 편집은 새 소리를 못 만든다/.test(t) && !/eKeep: 클링 3/.test(t) && /eMs: 클링 3\.0 편집은 멀티샷이 안 된다/.test(t), "점검: 3.0 Omni 편집 — 원본 소리 유지는 통과, 새 소리 · 멀티샷은 보내기 전 멈춤", t);

server.close();
fs.rmSync(TMP, { recursive: true, force: true });
console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
