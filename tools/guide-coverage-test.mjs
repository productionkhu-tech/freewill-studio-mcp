// 모든 모델 · 모드의 쓰는 법이 사내 지침 안에 다 있는가(요구 R38) — 네트워크 없이, 파일만 읽는다.
//   node tools/guide-coverage-test.mjs
// 사용자 12/25 "이런식으로 빠져 있으면 안 된다 … 공식 가이드에만 있다는 말은 납득할 수 없다".
// 새 모델이 추천표 · 앱 표에 들어왔는데 쓰는 법이 비어 있으면 여기서 걸린다.
//   있던 모델에 모드가 늘어난 것은 앱 메모(app-rules)에 모드가 적힌 모델만 저절로 걸린다 — 나머지(실행하면 ! 줄에 나온다)는 VIDEO 표를 손으로 고쳐야 걸린다.
//   모델을 더할 때: 아래 VIDEO(모델 → 받는 모드) 또는 IMAGE(모델 → 절 제목)에 한 줄 + 그 절에 모드 · 쓰임마다 대목과 영어 예문.
//   대목은 굵은 이름표(`- **편집**(`edit_video`) — …`)나 ### 제목으로 시작한다. 예문은 백틱이나 코드 블록 안, 영어 낱말 5개 이상.
//   예문이 다른 대목에 있으면 대목 첫 줄이나 '예 — ' 줄에서 가리킨다(위 '틀' · 아래 '레퍼런스' · `- 예 — 위 '예 — 글→영상'`).
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const out = [], notes = [];
const ok = (cond, name, detail = "") => out.push(`${cond ? "✓" : "✗"} ${name}${cond ? "" : `\n    ${String(detail).slice(0, 4000).replace(/\n/g, "\n    ")}`}`);

// ------------------------------------------------------------------ 기대표
const T = "글→영상", F = "첫 프레임", FL = "첫·끝 프레임", R = "레퍼런스→영상", E = "편집", X = "연장", ALL6 = [T, F, FL, R, E, X];
// 앱이 받는 모드 — references/app-rules.md 의 모델 메모(앱 코드 notes)와 models.json 에서. 아직 앱 표에 없는 모델(kling-4.0 · flux-3-video 들)은 추천표 글과 그 절에서 옮긴 것이라 앱에 들어오면 다시 본다. 세대까지 적는다 — 새 세대는 여기 한 줄이 없으면 걸린다
const VIDEO = [
  [/^dreamina-seedance-2-6-/, /^시댄스 2\.6/, ALL6],            // 16절은 다른 점만 — 모드별은 8절을 가리킨다
  [/^dreamina-seedance-2-[05]-/, /^모드별/, ALL6],             // 문서 자체가 시댄스 문서라 절 제목은 '모드별'
  [/^happywan(-prime)?$/, /해피완|HappyWan/, ALL6],
  [/^MiniMax-H3(-Highspeed)?$/, /^MiniMax/, [T, F, FL, R]],
  [/^kling-3\.0$/, /클링|Kling/, [T, F, FL]],
  [/^kling-3\.0-omni$/, /클링|Kling/, [R, E]],
  [/^kling-4\.0$/, /클링|Kling/, [T, F, FL, R, E]],
  [/^kling-4\.0-flash$/, /클링|Kling/, [T, F, R, E]],
  [/^kling-4\.5-preview$/, /클링|Kling/, [T, F, FL]],            // 여러 그림 레퍼런스는 API 만 — 앱에 들어오면 다시 본다
  [/^flux-3\.1-video(-fast)?$/, /^FLUX.*Video/, [T, F, R, E]],
  [/^flux-3-video$/, /^FLUX.*Video/, [T, F, FL, X]],
  [/^muse-video-2\.0$/, /^Muse Video/, [T, R, E, X]],
  [/^gemini-omni-1\.2-/, /^Gemini Omni/, ALL6],
];
const NEW = "새로 만들기", FIX = "고치기", MANY = "레퍼런스 여러 장", TEXT = "그림 속 글자", USES = [NEW, FIX, MANY, TEXT];
// [모델, 절 제목, 그 모델이 못 하는 쓰임 — 예문 대신 '안 된다'가 적혀 있어야 한다]
const IMAGE = [
  [/^gpt-image-2/, /^GPT Image/, []], [/^gemini-.*image|^gemini-nano-banana-/, /^Nano Banana/, []], [/^seedream-[45]-/, /^Seedream/, []], [/^flux-3\.1-image$/, /^FLUX.*Image/, []],
  [/^recraftv4_1/, /^Recraft/, [FIX, MANY]], [/^ideogram-4-/, /^Ideogram/, []], [/^muse-image-2/, /^Muse Image/, []],
];
// 대목 이름표 — 앞 번호(8-1. · ① · 1.)는 떼고 본다. ids 는 앱 mode · omniTask 이름(이름표나 바로 뒤 괄호 안 백틱)
const LABEL = {
  [T]: { re: /^글\s*→\s*영상/, ids: ["text_to_video"] },
  [F]: { re: /^첫 프레임/, ids: ["image_to_video_first"] },
  [FL]: { re: /^첫\s*[·+]\s*끝|^첫 프레임\s*\/\s*첫\s*·\s*끝/, ids: ["image_to_video_first_last"] },
  [R]: { re: /^레퍼런스\s*→\s*영상|^레퍼런스\(Ref2VA\)/, ids: ["multimodal_reference", "reference_to_video"] },
  [E]: { re: /^편집\s*(?:$|[(`—·])/, ids: ["edit_video", "edit"] },
  [X]: { re: /^(?:연장|이어 만들기)|^편집\s*·\s*연장/, ids: ["extend_video", "extend"] },
  [NEW]: { re: /^(?:새로 (?:그리|만들)|틀(?:$|\s)|문장으로 쓸 때|실사|일러스트)/ },
  [FIX]: { re: /^(?:고치기|고칠 때|편집\s*(?:$|[(—·]))/ },
  [MANY]: { re: /^(?:여러 장|레퍼런스 역할|레퍼런스는)/, need: (s) => new Set([...s.matchAll(/image (\d)|\b(first|second|third)\b/gi)].map((m) => (m[1] || m[2]).toLowerCase())).size >= 2 },   // 두 장을 함께 부르는 예문
  [TEXT]: { re: /^(?:글자|색 · 글자|포스터)/, need: (s) => /["“]|letter|text|headline|title|\bsign\b|word|reading|serif|spelled|font/i.test(s) },                                // 글자를 다루는 예문
};

// ------------------------------------------------------------------ 문서 읽기
const sectionsOf = (doc) => {   // 번호 → { title, at(첫 줄), end }  — 코드 블록 안의 ## 은 제목이 아니다
  const lines = doc.split("\n"), map = new Map(); let cur = null, fence = false;
  lines.forEach((l, i) => {
    if (/^\s*```/.test(l)) fence = !fence;
    if (fence || !/^## /.test(l)) return;
    if (cur) cur.end = i;
    const m = /^## (\d+)\. (.*)/.exec(l); cur = m ? { title: m[2], at: i + 1, end: lines.length } : null;
    if (cur) map.set(+m[1], cur);
  });
  return { lines, map };
};
const blocksOf = (lines, { at, end }) => {   // 굵은 이름표로 시작하는 덩어리 — 같은 높이나 더 높은 다음 이름표 앞까지
  const bs = []; let fence = false;
  for (let i = at; i < end; i++) {
    const l = lines[i];
    if (/^\s*```/.test(l)) { fence = !fence; continue; }
    if (fence) continue;
    const h = /^###+ (.*)/.exec(l), m = h ? null : /^(\s*)((?:-|\d+\.) )?\*\*(.+?)\*\*(\s*\([^)]*\))?/.exec(l);
    if (!h && !m) continue;
    const label = (h ? h[1] : m[3]).replace(/^(?:\d+-\d+\.|\d+\.|[①-⑳])\s*/, "").trim();
    bs.push({ label, head: h ? h[1] : m[3] + (m[4] || ""), rank: h ? 0 : !m[1] && !m[2] ? 1 : 2 + (m[1].length >> 1), at: i, end });
  }
  bs.forEach((b, i) => { const next = bs.slice(i + 1).find((x) => x.rank <= b.rank); if (next) b.end = next.at; });
  return bs;
};
const english = (s) => s.replace(/<[^>]*>|\[[^\]]*\]/g, " ").split(/\s+/).map((w) => w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, (x) => (/[_=/\\@#\d]/.test(x) ? "0" : ""))).filter((w) => /^[A-Za-z]+(?:['’-][A-Za-z]+)*$/.test(w)).length;
const examplesIn = (lines, from, to, need = () => true) => {   // 예문 — '쓰지 말 것' 뒤와 ✗ 붙은 것은 세지 않는다
  const ex = []; let open = -1;
  for (let i = from; i < to; i++) {
    if (/^\s*```/.test(lines[i])) {
      if (open < 0) { open = i; continue; }
      const raw = lines.slice(open + 1, i).join("\n"); if (english(raw) >= 5 && need(raw)) ex.push({ at: open + 1, end: i, raw });
      open = -1; continue;
    }
    if (open >= 0) continue;
    const l = lines[i].split("쓰지 말 것")[0].replace(/```/g, "   ");
    for (const m of l.matchAll(/`([^`]+)`(?!\s*✗)/g)) if (english(m[1]) >= 5 && need(m[1])) ex.push({ at: i, raw: m[1], inline: true });
  }
  return ex;
};
const own = (bs, use) => bs.filter((b) => LABEL[use].re.test(b.label) || (LABEL[use].ids || []).some((id) => b.head.includes(`\`${id}\``)));
// 한 절 · 한 쓰임(모드)의 대목과 예문. 첫 줄이나 '예 — ' 줄이 '위 틀' · 아래 '레퍼런스' 처럼 가리키면 같은 절의 그 대목 예문까지
const coverage = (lines, sec, use) => {
  const bs = blocksOf(lines, sec), mine = own(bs, use), spans = [...mine];
  for (const b of mine) for (const m of lines.slice(b.at, b.end).filter((l, i) => !i || /^\s*(?:- )?예\s*[—:]/.test(l)).join("\n").matchAll(/(?:위|아래)\s*(?:((?:'[^']+'(?:와|과|\s|·|,)*)+)|(틀))/g))
    for (const name of m[2] ? [m[2]] : [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1])) spans.push(...bs.filter((x) => x.label.startsWith(name)));
  const seen = new Set(), ex = spans.flatMap((b) => examplesIn(lines, b.at, b.end, LABEL[use].need)).filter((x) => { const k = `${x.at}|${x.raw}`; return !seen.has(k) && seen.add(k); });
  // '편집·연장'처럼 한 대목이 여러 모드를 묶으면 모드 수만큼 예문이 있어야 한다
  const share = Math.min(...mine.map((b) => ALL6.filter((u) => own([b], u).length).length || 1));
  return { mine, ex, need: Number.isFinite(share) ? share : 1 };
};
const lack = (c) => (!c.mine.length ? "대목이 없다" : c.ex.length < c.need ? `대목은 있는데 영어 예문이 ${c.ex.length ? `${c.need}개 있어야 하는데 ${c.ex.length}개뿐이다` : "없다"}` : "");

// 서버 · 커넥터가 쓰는 규칙은 소스에서 그대로 뽑는다(불러오면 사용자 폴더에 열쇠 파일을 만들어서 — 내보내기 여부와도 상관없게)
const pick = (src, name) => {
  const at = src.search(new RegExp(`^(?:export )?(?:async )?(?:const|function) ${name}\\b`, "m")); if (at < 0) throw new Error(`소스에 ${name} 이 없다`);
  const ls = src.slice(at).split("\n"), n = /;\s*(\/\/.*)?$/.test(ls[0]) ? 0 : ls.findIndex((l, i) => i && /^\}/.test(l));
  return ls.slice(0, n + 1).join("\n").replace(/^export /, "");
};
const logic = read(REPO, "board-app", "board", "logic.mjs"), mcp = read(REPO, "connector", "mcp.js");
const { guideSection, partsOf } = new Function(`${["GUIDE_SECTIONS", "guideSection", "partsOf"].map((n) => pick(logic, n)).join("\n")}\nreturn { guideSection, partsOf };`)();
const paginateBy = (size) => new Function(`${pick(mcp, "PART_CHARS").replace(/=\s*[\d_]+/, (x) => (size ? `= ${size}` : x))}\n${pick(mcp, "paginate")}\nreturn paginate;`)();

const DOC = { video: "seedance-prompting", image: "image-prompting" };
const docs = { video: read(GEN, "references", "seedance-prompting.md"), image: read(GEN, "references", "image-prompting.md") };
const table = JSON.parse(read(GEN, "models.json")).models;
const rules = read(GEN, "references", "app-rules.md");
const listed = Object.entries(table).map(([id, m]) => ({ id, kind: m.kind, summary: m.summary || "" }));
const auto = (name) => (rules.split(`<!-- AUTO:${name}`)[1] || "").split(`<!-- /AUTO:${name}`)[0];
const inApp = [["nanobanana-models", "image"], ["seedance-models", "video"]].flatMap(([n, kind]) => [...auto(n).matchAll(/^\| `([^`]+)`/gm)].map((m) => ({ id: m[1], kind, summary: "" })));

// ------------------------------------------------------------------ 검사(문서 사본을 넣어 돌릴 수 있게 함수로) — { 이름표: 모자란 것 }
const linkGaps = (models, d = docs) => {
  const gaps = {}, secs = { video: sectionsOf(d.video), image: sectionsOf(d.image) };
  for (const { id, kind, summary } of models) {
    const [n] = guideSection(id, kind), sec = secs[kind]?.map.get(n), row = (kind === "video" ? VIDEO : IMAGE).find(([re]) => re.test(id));
    const cited = [...summary.matchAll(/(seedance|image)-prompting (\d+)절/g)].find((m) => +m[2] !== n || (m[1] === "image") !== (kind === "image"));
    const why = !n ? "이어지는 사내 절이 없다(GUIDE_SECTIONS)" : !sec ? `${n}절로 이어지는데 ${DOC[kind]} 에 ${n}절이 없다` : !row ? `이 시험의 기대표에 없다(${kind === "video" ? "VIDEO 에 받는 모드를" : "IMAGE 에"} 적는다)`
      : !row[1].test(sec.title) ? `${n}절 제목이 이 모델 얘기가 아니다: ${sec.title}` : cited ? `추천표 글은 ${cited[2]}절이라는데 ${n}절로 이어진다` : "";
    if (why) gaps[id] = why;
  }
  return gaps;
};
const modeGaps = (models, d = docs, extra = {}) => {   // 모델 × 모드
  const gaps = {}, { lines, map } = sectionsOf(d.video), memo = new Map();
  const cell = (n, use) => { const k = `${n}|${use}`; if (!memo.has(k)) memo.set(k, map.has(n) ? lack(coverage(lines, map.get(n), use)) : `${n}절이 없다`); return memo.get(k); };
  for (const { id } of models.filter((m) => m.kind === "video")) {
    const [n] = guideSection(id, "video"), modes = [...(VIDEO.find(([re]) => re.test(id))?.[2] || []), ...(extra[id] || [])];
    if (!modes.length) { gaps[`${id} · 모드`] = "기대표에 받는 모드가 없다"; continue; }
    const s = map.get(n), to8 = n === 16 && s && /(?<![\d~-])8(?:-\d+)?절|(?<!\d)8-\d/.test(lines.slice(s.at, s.end).join("\n"));   // 2.6 — 16절이 8절을 콕 집어 가리킨다
    for (const use of modes) {
      const why = cell(n, use) && n === 16 ? (to8 ? cell(8, use) && `16절이 가리키는 8절에 ${cell(8, use)}` : "16절에 그 모드 대목이 없고 '모드별은 8절'이라고 가리키지도 않는다") : cell(n, use);
      if (why) gaps[`${id} · ${use}`] = `${n}절 — ${why}`;
    }
  }
  return gaps;
};
const cannot = (n, map) => IMAGE.find(([, title]) => title.test(map.get(n)?.title || ""))?.[2] || [];
const NO = /안 된다|안 됨|못 한다|못한다|하지 못|고치지 못|할 수 없다|지원하지 않는다/;
const imageSections = [...new Set(listed.filter((m) => m.kind === "image").map((m) => guideSection(m.id, "image")[0]).filter(Boolean))].sort((a, b) => a - b);
const useGaps = (d = docs) => {   // 이미지 절 × 쓰임 넷
  const gaps = {}, { lines, map } = sectionsOf(d.image);
  for (const n of imageSections) for (const use of USES) {
    if (!map.has(n)) { gaps[`${n}절 · ${use}`] = "절이 없다"; continue; }
    const c = coverage(lines, map.get(n), use);
    const why = cannot(n, map).includes(use) ? (c.mine.some((b) => NO.test(lines[b.at])) ? "" : "못 하는 쓰임인데 대목 첫 줄에 '안 된다'가 없다") : lack(c);
    if (why) gaps[`${n}절(${map.get(n).title.split(/ (?:로|으로|—)/)[0]}) · ${use}`] = why;
  }
  return gaps;
};
const show = (g) => Object.entries(g).map(([k, v]) => `${k}: ${v}`).join("\n"), empty = (g) => !Object.keys(g).length;

// 1) 모델 → 절
// magi-2 는 개인판 앱에서 Atlas 로 보낼 때만 나온다(앱 store.ts atlasOnly — 회사판 목록 · 에이전트 설명서에는 없다). 이 MCP 는 회사판만 쓰므로 절을 두지 않는다. 회사판에 들어오면 이 줄을 지운다
const PERSONAL_ONLY = ["magi-2"];
const g1 = linkGaps(listed), g1app = linkGaps(inApp.filter((x) => !PERSONAL_ONLY.includes(x.id)));
ok(listed.length > 30 && empty(g1), "절 연결: 추천표의 모든 이미지 · 영상 모델이 있는 절 하나로 이어지고 제목이 그 모델 계열", show(g1));
ok(inApp.length > 30 && empty(g1app), "절 연결: 앱 표(app-rules)의 모델도 모두 사내 절로 이어짐", show(g1app));
const fake = (id, kind) => [{ id, kind, summary: "" }];
ok(["newmaker-video-1", "kling-9.0", "dreamina-seedance-9-0-991231"].every((id) => !empty(linkGaps(fake(id, "video")))) && ["newmaker-image-1", "recraftv9"].every((id) => !empty(linkGaps(fake(id, "image")))) &&
  !empty(linkGaps([{ id: "ideogram-4-6", kind: "image", summary: "프롬프트는 image-prompting 11절" }])),
  "절 연결: 추천표에 가짜 새 모델 · 새 세대 · 틀린 절 번호를 넣으면 걸림");

// 2) 영상 모델 × 모드
const g2 = modeGaps(listed);
ok(empty(g2), "영상: 모델이 받는 모드마다 그 절에 대목과 영어 예문이 있음(2.6 은 16절이 8절을 가리킴)", show(g2));
// 기대표가 앱과 같은가 — 앱이 모델마다 적어 둔 메모("모드는 …" · "… 만" · "… 없다")와 대조. 메모가 모드를 말하지 않는 모델은 대조할 것이 없다(아래 ! 줄로 알린다)
const memoModes = (text) => {
  const has = (s) => ALL6.filter((u) => ({ [T]: /글→영상/, [F]: /첫\(\+끝\) 프레임|첫 프레임|첫 · 끝 프레임/, [FL]: /첫\(\+끝\) 프레임|끝 프레임/, [R]: /(?:^|· )레퍼런스(?= ·|$)/, [E]: /편집(?= ·|$)/, [X]: /연장|이어 만들기/ })[u].test(s.trim()));
  const only = /모드는 ([^—.]+)/.exec(text)?.[1] || /(?:^|— )((?:글→영상|첫)[^—.]*?)만\./.exec(text)?.[1];
  return { only: only && has(only), no: [...text.matchAll(/([^—.,()]+?)[은는] 없다/g)].flatMap((m) => has(m[1])) };
};
const memoGaps = (text) => [...text.matchAll(/^- `([^`]+)` — (.+)$/gm)].flatMap(([, id, memo]) => {
  const modes = VIDEO.find(([re]) => re.test(id))?.[2]; if (!modes) return [];
  const { only, no } = memoModes(memo), bad = no.filter((u) => modes.includes(u)), diff = only ? ALL6.filter((u) => only.includes(u) !== modes.includes(u)) : [];
  return bad.length || diff.length ? [`${id}: ${bad.length ? `앱엔 없다는 ${bad.join(" · ")} 이 기대표에 있다 ` : ""}${diff.length ? `앱 메모의 모드(${only.join(" · ")})와 기대표가 ${diff.join(" · ")} 에서 다르다` : ""}`] : [];
});
const g2app = memoGaps(auto("seedance-models"));
ok(/모드는 /.test(auto("seedance-models")) && !g2app.length && memoGaps("- `flux-3.1-video` — 모드는 글→영상 · 첫 프레임 · 레퍼런스 · 편집 · 연장 — 끝 프레임은 없다.").length === 1 && memoGaps("- `kling-3.0-omni` — 레퍼런스 판 — 편집은 없다.").length === 1,
  "영상: 앱 메모(app-rules)에 모드가 적힌 모델은 기대표와 같음", g2app.join("\n"));
{ // 모드 목록이 통째로 적힌 메모만 '다 맞춰 봤다'고 친다 — '편집 · 연장은 없다' 는 일부만 본 것
  const memo = new Map([...auto("seedance-models").matchAll(/^- `([^`]+)` — (.+)$/gm)].map((m) => [m[1], memoModes(m[2])]));
  const ids = [...new Set([...listed, ...inApp].filter((m) => m.kind === "video" && VIDEO.some(([re]) => re.test(m.id))).map((m) => m.id))], open = ids.filter((id) => !memo.get(id)?.only);
  if (open.length) notes.push(`! 영상 모델 ${ids.length}개 가운데 ${open.length}개는 앱 메모에 모드 목록이 없어 기대표를 앱과 다 맞춰 보지 못했다(모드가 늘면 VIDEO 를 손으로): ${open.map((id) => id + (memo.get(id)?.no.length ? "(없는 모드만 확인)" : inApp.some((m) => m.id === id) ? "" : "(앱 표에 없음)")).join(" · ")}`);
}
{ // 기대표에 없는 모드를 절이 '되는 것'으로 적었는가 — 실패가 아니라 알림(!)
  const { lines, map } = sectionsOf(docs.video);
  for (const n of new Set(listed.filter((m) => m.kind === "video").map((m) => guideSection(m.id, "video")[0]))) {
    const models = listed.filter((m) => m.kind === "video" && guideSection(m.id, "video")[0] === n), want = new Set(models.flatMap((m) => VIDEO.find(([re]) => re.test(m.id))?.[2] || []));
    if (map.has(n)) for (const use of ALL6.filter((u) => !want.has(u))) for (const b of own(blocksOf(lines, map.get(n)), use)) if (!/없(?:다|음)|안 된다|안 됨/.test(lines[b.at])) notes.push(`! ${n}절에 '${b.label}' 대목이 있는데 ${models.map((m) => m.id).join(" · ")} 의 앱 모드에는 ${use} 이 없다`);
  }
}

// 3) 이미지 절 × 쓰임 넷
const g3 = useGaps();
ok(imageSections.length >= 7 && empty(g3), "이미지: 절마다 새로 만들기 · 고치기 · 레퍼런스 여러 장 · 그림 속 글자가 예문과 함께(못 하는 것은 '안 된다')", show(g3));

// 4) official: 이름 — 원본 목록(sync/sources.json) · 표(VERSIONS.md) · 하위 파일(커넥터가 쓰는 official.lock.json)
const TOPIC = /official:((?:[\w./-]|<[^>\n]*>|…)+)/g;
const topicsOf = (text) => [...text.matchAll(TOPIC)].flatMap((m) => {
  const t = m[1].replace(/[./-]+$/, (x) => (/[<…]/.test(m[1]) ? x : "")), list = /<([^>]* · [^>]*)>/.exec(t);
  return list ? list[1].split(" · ").map((x) => t.replace(list[0], x.trim())) : [t];
});
const versions = read(GEN, "official", "VERSIONS.md"), src = JSON.parse(read(REPO, "sync", "sources.json")), lock = JSON.parse(read(REPO, "sync", "official.lock.json"));
const known = new Set([...src.docs.map((d) => d.name), ...src.tracked.flatMap((t) => [t.skill, ...Object.keys(t.modes || {}).filter((m) => m !== "_common").map((m) => `${t.skill}/${m}`)]), ...topicsOf(versions).filter((t) => !/[<…]/.test(t)),
  ...Object.entries(lock.skills).flatMap(([k, v]) => (v.files || []).map((f) => `${k}/${f.replace(/^references\//, "").replace(/\.md$/, "")}`))]);
const unknown = (text) => [...new Set(topicsOf(text))].filter((t) => { const cut = t.search(/[<…]/); return cut < 0 ? !known.has(t) : ![...known].some((k) => k.length > cut && k.startsWith(t.slice(0, cut))); });   // <앱 mode> 같은 빈칸은 앞부분으로
const guides = [["GUIDE.md"], ["SKILL.md"], ["models.json"], ...fs.readdirSync(path.join(GEN, "references")).filter((f) => f.endsWith(".md")).map((f) => ["references", f])].map((p) => [p.at(-1), read(GEN, ...p)]);
const g4 = guides.flatMap(([f, t]) => unknown(t).map((x) => `${f}: official:${x}`));
ok(guides.length > 10 && topicsOf(docs.video).length > 20 && !g4.length, "공식 이름: 지침이 가리키는 official: 문서가 모두 실제로 있음(하위 이름까지)", g4.join("\n"));
ok(unknown("`official:no-such-doc` · `official:sd25-pe/no_such_mode` · `official:nope/<앱 mode>`").length === 3 && !unknown("`official:sd25-pe/<앱 mode>` · `official:sd25-pe/edit_video` · `official:higgsfield/…`").length, "공식 이름: 없는 문서 · 없는 하위 이름을 적으면 걸림");

// 5) 부분 번호 — 커넥터가 실제로 자른 조각에 그 절이 있는가
const realParts = (doc, n, paginate) => {   // 그 절의 글이 한 글자라도 든 조각 전부. [글이 든 것, 빈 줄까지 친 것]
  const { map, lines } = sectionsOf(doc), s = map.get(n); if (!s) return [[], []];
  const from = lines.slice(0, s.at - 1).join("\n").length + (s.at > 1 ? 1 : 0), whole = lines.slice(s.at - 1, s.end).join("\n"), hit = [[], []];
  for (let i = 1, pos = 0, total = 1; i <= total; i++) {
    const p = paginate(doc, i); total = p.total;
    [whole.trimEnd().length, whole.length + 1].forEach((len, k) => { if (pos < from + len && pos + p.body.length > from) hit[k].push(i); });
    pos += p.body.length + 1;
  }
  return hit;
};
const partGaps = (partsFn, sizes = [0, 20000, 9000, 4000]) => sizes.flatMap((size) => ["video", "image"].flatMap((kind) => [...sectionsOf(docs[kind]).map.keys()].flatMap((n) => {
  const [must, may] = realParts(docs[kind], n, paginateBy(size)), got = size ? partsFn(docs[kind], n, size) : partsFn(docs[kind], n);
  return must.length && must.every((p) => got.includes(p)) && got.every((p) => may.includes(p)) ? [] : [`${DOC[kind]} ${n}절(${size || "커넥터"}자씩): 실제 ${must.join("·")} / 알려 준 것 ${got.join("·") || "없음"}`];
})));
const g5 = partGaps(partsOf);
const spans = ["video", "image"].flatMap((kind) => [...sectionsOf(docs[kind]).map.keys()].filter((n) => partsOf(docs[kind], n).length > 1).map((n) => `${kind} ${n}절`));
ok(!g5.length && partGaps((d, n, s) => partsOf(d, n, s).slice(0, 1)).length > 0 && partGaps((d, n, s) => partsOf(d, n, s).map((p) => p + 1)).length > 0, "부분 번호: partsOf 가 커넥터가 자른 조각과 같고 두 부분에 걸친 절은 둘 다 알려 줌", g5.join("\n"));
const topicsFor = new Function("guideSection", "partsOf", "repoText", `${pick(logic, "guideTopicsFor")}\nreturn guideTopicsFor;`)(guideSection, partsOf, async (rel) => (rel.endsWith("VERSIONS.md") ? versions : docs[rel.includes("image") ? "image" : "video"]));
const g5b = [];
for (const { id, kind } of listed) {
  const [n, base] = guideSection(id, kind), first = (await topicsFor(id, kind))[0], [must] = n ? realParts(docs[kind], n, paginateBy(0)) : [[]];
  const told = (/part ([\d ·]+)/.exec(first.why)?.[1] || "").split("·").map((x) => +x.trim()).filter(Boolean);
  if (first.topic !== DOC[kind] || first.section !== n || !must.length || !must.every((p) => told.includes(p)) || (!base && first.part !== must[0])) g5b.push(`${id}: ${n}절 · 실제 part ${must.join("·")} / ${JSON.stringify(first)}`);
}
ok(!g5b.length, "부분 번호: 모델 안내(freewill_models)가 모델마다 맞는 문서 · 절 · part 를 알려 줌", g5b.join("\n"));

// 6) 쓰는 법을 공식 문서로 떠넘기는 말 — 12/25 에 실제로 있던 표현들. '예시를 더 볼 때' · '확인용' 은 정당한 가리킴
const sentences = (doc) => {   // 줄바꿈으로 나뉜 문장을 잇고 문장마다 — 코드 블록은 뺀다
  const ps = []; let fence = false, fresh = true;
  for (const l of doc.split("\n")) {
    if (/^\s*```/.test(l)) { fence = !fence; fresh = true; continue; }
    if (fence || !l.trim()) { fresh = true; continue; }
    if (fresh || /^\s*(?:[-*>] |\d+\. |#|\|)/.test(l)) ps.push(l.trim()); else ps[ps.length - 1] += ` ${l.trim()}`;
    fresh = /^(?:#|\|)/.test(l);
  }
  return ps.flatMap((p) => p.replace(/\*\*/g, "").split(/(?<=[.])\s+/));
};
const DOCS = "(?:가이드|문서|스킬|설명서|예시|플레이북)", MORE = /(?:예|예시|말)(?:가|를|을)? ?(?:더 )?(?:필요할 때|볼 때|고를 때)|확인용|확인하거나|읽지 않아도|읽지 않는다/;
const HARD = [/잇는 법만/, new RegExp(`공식 (?:모드별? )?(?:문장|틀|${DOCS})(?:\\s*\\([^)]*\\))?(?:이|가) 먼저`), new RegExp(`(?:공식|원문) ?${DOCS}?(?:\\s*\\([^)]*\\))?에만 (?:있|적|나와)`),
  new RegExp(`공식 ${DOCS}\\s*(?:\\([^)]*\\))?의 틀(?:\\s*\\+|대로|로 )`), new RegExp(`(?:쓰는 법|방법|자세한 (?:것|내용)|나머지)(?:은|는|도)? [^가-힣]*(?:공식|원문)(?: ${DOCS})?(?:\\s*\\([^)]*\\))?(?:에 있다|에서|을 (?:본|읽|따)|를 (?:본|읽|따))`)];
const SOFT = [/(?:공식|원문|official:|가이드를).*끝까지.*읽/, /(?:공식|원문|official:|가이드를).*(?:읽고|보고),? .*(?:방식|절|틀|템플릿|원칙)대로/, /쓰기 전에 .*(?:맞는|공식|official:).*(?:것을|문서를|가이드를|스킬을) 읽/];
const deferring = (doc) => sentences(doc).filter((s) => HARD.some((re) => re.test(s)) || (SOFT.some((re) => re.test(s)) && !MORE.test(s))).map((s) => s.slice(0, 260));
const BAD = ["- **편집·연장** — 공식 모드 문장이 먼저. 원본이 기준이다.", "공식 가이드 `official:x` 를\n**끝까지(part 이어서)** 읽고 그 방식대로 쓴다.", "이 절은 그것을 사내 규칙 · 앱과 잇는 법만 적는다.", "편집 쓰는 법은 공식 가이드에만 있다.", "공식 문서를 읽고 그 방식대로 쓴다.",
  "공식 가이드 `official:x` 를 끝까지 읽고, 하려는 일의 절대로 쓴다.", "**공식 문서** — `official:x`(틀). 쓰기 전에 하려는 일에 맞는 것을 읽는다.", "키프레임 쓰는 법은 공식 문서를 본다.", "2.5 공식 스킬\n(`official:x`)의 틀 + 이 문서로 쓴다."];
const FINE = ["모드마다 쓰는 법은 이 절에 다 있다 — 공식 가이드 `official:x` 는 긴 예가 더 필요할 때 본다.", "공식 문서는 예시를 더 볼 때 — `official:x`(설명서).", "모드마다 쓰는 법은 8절에 다 있다 — 공식은 확인용이다.", "공식 플러그인에만 있고 API 문서엔 없음.", "공식이 글자 그대로 쓰라는 문장이라 바꾸지 않는다.",
  "아래가 그 내용이라 공식 설명서를 끝까지 따로 읽지 않아도 된다."];
const g6 = Object.entries(docs).flatMap(([k, d]) => deferring(d).map((s) => `${DOC[k]}: ${s}`));
ok(!g6.length, "떠넘기기: 두 쓰는 법 문서에 '공식 문서를 읽고 그 방식대로' 같은 말이 없음", g6.join("\n"));
const g6b = [...guides.filter(([f]) => !Object.values(DOC).includes(f.replace(/\.md$/, "")) && f.endsWith(".md")), ["official/VERSIONS.md", versions]].flatMap(([f, d]) => deferring(d).map((s) => `${f}: ${s}`));
ok(!g6b.length, "떠넘기기: 시작 지침 · 다른 참고 문서 · 공식 가이드 표(VERSIONS.md)에도 없음", g6b.join("\n"));
ok(BAD.every((s) => deferring(s).length) && FINE.every((s) => !deferring(s).length), "떠넘기기: 예전에 있던 표현은 걸리고 '예시를 더 볼 때'는 통과", [...BAD.filter((s) => !deferring(s).length).map((s) => `못 잡음: ${s}`), ...FINE.filter((s) => deferring(s).length).map((s) => `잘못 잡음: ${s}`)].join("\n"));

// 7) 시험이 진짜로 잡는가 — 메모리 안 사본에서 절 · 대목 · 예문을 하나씩 지우고 같은 검사를 다시 돌린다(지금 통과하는 칸 전부)
const without = (doc, ranges) => { const ls = doc.split("\n"); for (const [a, b] of ranges) for (let i = a; i < b; i++) ls[i] = ""; return ls.join("\n"); };
const strip = (doc, ex) => { const ls = doc.split("\n"); for (const x of ex) if (x.inline) ls[x.at] = ls[x.at].replace(`\`${x.raw}\``, "(지움)"); else for (let i = x.at; i < x.end; i++) ls[i] = ""; return ls.join("\n"); };
const cells = [];   // { kind, n, use, gaps(문서) → 이 칸이 비었나 }
{ const v = sectionsOf(docs.video).map, im = sectionsOf(docs.image).map;
  for (const n of new Set(listed.filter((m) => m.kind === "video").map((m) => guideSection(m.id, "video")[0]).filter((n) => v.has(n)))) {
    const src = n === 16 ? 8 : n, models = listed.filter((m) => m.kind === "video" && guideSection(m.id, "video")[0] === n);
    for (const use of ALL6) { const one = models.filter((m) => VIDEO.find(([re]) => re.test(m.id))?.[2].includes(use)); if (one.length) cells.push({ kind: "video", n, src, use, miss: (d) => Object.keys(modeGaps(one, { ...docs, video: d })).filter((k) => k.endsWith(` · ${use}`)).length === one.length }); }
  }
  for (const n of imageSections.filter((n) => im.has(n))) for (const use of USES) cells.push({ kind: "image", n, src: n, use, no: cannot(n, im).includes(use), miss: (d) => Object.keys(useGaps({ ...docs, image: d })).some((k) => k.startsWith(`${n}절`) && k.endsWith(` · ${use}`)) });
}
const live = cells.filter((c) => !c.miss(docs[c.kind])), missed = { sec: [], block: [], ex: [] }; let single = 0;
for (const c of live) {
  const { lines, map } = sectionsOf(docs[c.kind]), sec = map.get(c.src), cov = coverage(lines, sec, c.use), at = `${c.kind} ${c.n}절 · ${c.use}`;
  if (!c.miss(without(docs[c.kind], [[sec.at - 1, sec.end]]))) missed.sec.push(at);
  if (!c.miss(without(docs[c.kind], cov.mine.map((b) => [b.at, b.end])))) missed.block.push(at);
  if (c.no) continue;   // '안 된다' 칸은 예문이 없는 게 맞다
  const few = strip(docs[c.kind], cov.ex.slice(cov.need));   // 꼭 있어야 할 만큼만 남기면 통과, 거기서 하나 더 지우면 실패
  if (c.miss(few) || !c.miss(strip(few, cov.ex.slice(0, 1)))) missed.ex.push(at); else single++;
}
ok(live.length >= 40 && !missed.sec.length, "거꾸로: 절 하나를 지운 사본은 걸림", missed.sec.join("\n") || `살아 있는 칸이 ${live.length}개뿐`);
ok(live.length >= 40 && !missed.block.length, "거꾸로: 모드 · 쓰임 대목 하나를 지운 사본은 걸림", missed.block.join("\n") || `살아 있는 칸이 ${live.length}개뿐`);
ok(single >= 40 && !missed.ex.length, "거꾸로: 하나 남은 영어 예문을 지운 사본은 걸림", missed.ex.join("\n") || `살아 있는 칸이 ${single}개뿐`);
const h3 = listed.filter((m) => m.id === "MiniMax-H3");
ok(h3.length === 1 && !empty(modeGaps(h3, docs, { "MiniMax-H3": [E] })) && !empty(modeGaps(fake("newmaker-video-1", "video"))), "거꾸로: 기대표에 모드를 더했는데 절이 비어 있으면 걸림");

console.log(out.join("\n"));
if (notes.length) console.log(notes.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
