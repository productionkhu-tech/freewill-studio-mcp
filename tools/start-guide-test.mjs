// 시작 지침 시험(12/25, 요구 R45) — 시작에 꼭 필요한 것만 두고, 옮긴 규칙은 그 단계의 문서에 있으며 그 일을 하는 모든 모델에 닿는가.
//   node tools/start-guide-test.mjs      네트워크 · 진짜 앱 · 사용자 폴더를 안 건드린다
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"), ref = (n) => read(GEN, "references", `${n}.md`);
const { startGuideLength, START_MAX } = await import(pathToFileURL(path.join(REPO, "sync", "start-len.mjs")).href);
const L = await import(pathToFileURL(path.join(REPO, "board-app", "board", "logic.mjs")).href);
const out = [], ok = (c, name, why = "") => out.push(`${c ? "✓" : "✗"} ${name}${c ? "" : `\n    ${String(why).slice(0, 2000)}`}`);
const G = read(GEN, "GUIDE.md"), conn = read(REPO, "connector", "mcp.js");

// 1) 크기 — 힉스필드 시작 지침(9,383자)만 하게. 한도를 올려 통과시키지 않게 숫자도 못 박는다
const s = await startGuideLength();
ok(START_MAX === 10000 && s.limit === START_MAX && s.length <= START_MAX && Buffer.byteLength(s.text) <= 35000, "크기: 시작 지침이 1만 자 안 · GPT 도 한 번에 받는 크기", `${s.length}자 · ${Buffer.byteLength(s.text)}바이트`);
ok(!/<!-- MODEL_GUIDES/.test(G) && !/official:[a-z]/.test(G) && !s.text.includes("| 앱 모델 ID 에 이게 들어가면 |"), "크기: 공식 가이드 표는 시작 지침에 끼우지 않음(versions · promptGuides 로)");

// 2) 단계 번호 — 다른 문서 · 스크립트가 "지침 N단계"로 가리킨다
const heads = [...G.matchAll(/^## (\d+)\. /gm)].map((m) => +m[1]);
ok(heads.join() === "0,1,2,3,4,5,6,7,8,9" && /'앱에 맞춘 규칙'/.test(G.slice(G.indexOf("## 4."), G.indexOf("## 5."))), "단계: 0~9 번호와 4단계 '앱에 맞춘 규칙' 이름이 그대로", heads.join());

// 3) 가리키는 것이 모두 실제로 있나 — 지침 이름 · 도구 · 도구 인자 · 절 번호
const topics = new Set([...conn.slice(conn.indexOf("const GUIDES = {"), conn.indexOf("const SCRIPTS")).matchAll(/^\s+"?([\w:/-]+)"?: /gm)].map((m) => m[1]));
const named = [...G.matchAll(/(?:freewill_guide)?\("([a-z-]+)"\)/g)].map((m) => m[1]).filter((t) => t !== "이름");
const lost = named.filter((t) => !topics.has(t));
ok(named.length > 12 && !lost.length, "가리킴: 지침 이름이 모두 커넥터에 있음", `${named.length}개 · ${lost.join(" · ")}`);
const tools = new Map(L.TOOLS.map((t) => [t.name, Object.keys(t.inputSchema.properties)]));
const connTools = [...fs.readdirSync(path.join(REPO, "connector")).filter((f) => /\.js$/.test(f)).map((f) => read(REPO, "connector", f)).join("\n").matchAll(/name: "(freewill_\w+)"/g)].map((m) => m[1]);
const used = [...new Set([...G.matchAll(/freewill_\w+/g)].map((m) => m[0]))], ghost = used.filter((t) => !tools.has(t) && !connTools.includes(t));
const badArgs = [];
for (const [, t, a] of G.matchAll(/(freewill_\w+)\(([^)]*)\)/g)) for (const x of a.replace(/"[^"]*"/g, '""').replace(/\[[^\]]*\]|<[^>]*>/g, "").split(",").map((y) => y.trim()).filter(Boolean)) {
  const k = x.replace(/\?$/, "").split("=")[0].trim(); if (/^[a-z_]+$/.test(k) && tools.has(t) && !tools.get(t).includes(k)) badArgs.push(`${t}(${k})`);
}
// 꼭 줄 인자가 빠진 보기도 — 그대로 부르면 오류다(12/25 freewill_estimate(base=…) 에 app 이 없었다). 따옴표 값은 차례대로 채운 것으로 본다
for (const [, t, a] of G.matchAll(/(freewill_\w+)\(([^)]+)\)/g)) { const need = L.TOOLS.find((x) => x.name === t)?.inputSchema.required || [], ks = a.replace(/"[^"]*"/g, '""').split(",").map((y) => y.trim().replace(/\?$/, "").split("=")[0].trim()), bare = ks.filter((k) => k === '""').length;
  const lack = need.filter((k) => !ks.includes(k)); if (lack.length > bare) badArgs.push(`${t}(${a}) — ${lack.join(" · ")} 빠짐`); }
ok(used.length > 12 && !ghost.length && !badArgs.length, "가리킴: 도구 이름과 인자가 모두 실제로 있음", [...ghost, ...badArgs].join(" · "));
const secs = [["house-rules", 6, /^6\. /m], ["house-rules", 12, /^12\. /m], ["work-folder", 2, /^## 2\. /m], ["image-prompting", 6, /^## 6\. /m], ["seedance-quality", 10, /^## 10\. /m]];
ok(secs.every(([d, , re]) => re.test(ref(d))) && /`house-rules` 6/.test(G) && /`house-rules` 12/.test(G) && /`work-folder` 2절/.test(G), "가리킴: 절 번호가 실제로 그 문서에 있음");

// 스크립트가 내는 글(멈춤 · 확인할 것 · 명단)은 도구 답에서 도구 말로 — '--choices' '--manual' 이 그대로 나가면 있지도 않은 명령을 찾거나 설명서를 통째로 받는다(12/25)
const left = [];
for (const [f, app] of [["send-to-seedance", "seedance"], ["send-to-nanobanana", "nanobanana"], ["read-local-apps", "seedance"]]) read(REPO, "board-app", "scripts", `${f}.mjs`).split("\n").forEach((l, i) => {
  if (/^\s*(?:\/\/|const [A-Z_0-9]+ = (?:flag|opt|args)|if \(flag|if \(!name\) fail\("--)/.test(l) || /--no-board|A\.notes\.push|out\.push|make-review|"--(?:change|team|project|tab|json|model)"\)?/.test(l) && !/notes\.push/.test(l)) return;
  if (/indexOf\("--|--depth|쓰는 법: --(?:save-)?final|flag\("--wait"\)|--model 뒤에|--do 는 알아서/.test(l)) return;   // 도구로는 안 나오는 줄(인자 읽기 · 스크립트 쓰는 법)
  const t = l.replace(/\s\/\/ .*$/, ""); if (!/["'`].*--[a-z]{2}/.test(t)) return;
  const u = L.boardTalk(t.replace(/\\"/g, '"').replace(/\$\{[^{}]*\}/g, "가나다"), app); if (/--[a-z]{2}/.test(u)) left.push(`${f}:${i + 1} ${u.match(/.{0,50}--[a-z-]+.{0,40}/)[0]}`);
});
ok(!left.length, "가리킴: 스크립트의 멈춤 글이 도구 답에서는 도구 이름으로 나감(명령줄 옵션이 안 남음)", left.join("\n"));

// 4) 모델 → 절 표가 도구가 주는 절과 같은가
const step4 = G.slice(G.indexOf("## 4."), G.indexOf("## 5.")), row = [["시댄스", "dreamina-seedance-2-5-260628"], ["HappyWan", "happywan-1"], ["MiniMax", "MiniMax-H3"], ["클링", "kling-3.0"], ["시댄스 2.6", "dreamina-seedance-2-6-x"], ["FLUX Video", "flux-3.1-video"], ["Muse Video", "muse-video-2"], ["Gemini Omni", "gemini-omni-1.2-flash"]];
const irow = [["Seedream", "seedream-5-5"], ["FLUX", "flux-3.1-image"], ["Recraft", "recraftv4_1"], ["Ideogram", "ideogram-4"], ["Muse", "muse-image-2"], ["GPT", "gpt-image-2.6-sunburst"], ["Nano Banana", "gemini-3-pro-image"]];
const wrong = [...row.map((r) => [...r, "video"]), ...irow.map((r) => [...r, "image"])].filter(([n, id, k]) => !step4.split("\n").some((l) => l.includes(k === "video" ? "`seedance-prompting`" : "`image-prompting`") && new RegExp(`(?:\\| |· )${n} ${L.guideSection(id, k)[0]}절`).test(l)));
ok(!wrong.length, "표: 모델 → 절 번호가 도구가 주는 절과 같음", JSON.stringify(wrong));

// 5) 시작에 꼭 있어야 하는 것 — 이건 찾아보기로 미루지 않는다
const must = { "과금은 사람": /팀 · 과금 프로젝트는 사람이 고른다/, "카드 먼저": /생성\(💰\) 전에 확인 카드를 보여 주고 답을 받는다/, "띄워 둔 앱": /생성은 사용자가 띄워 둔 앱으로만/, "한도": /하루 · 동시 한도를 피해 가지 않는다/, "사용자 프롬프트 그대로": /사용자가 준 프롬프트는 그대로 보낸다/,
  "개인 스킬 먼저": /같은 일을 하는 개인 프롬프트 스킬이 이 대화에 있으면 그게 먼저/, "user_format": /"user_format": true/, "표 승인": /freewill_ticket/, "버튼 질문": /"이대로 생성할까요\?" 를 버튼으로/, "레퍼런스 먼저 보여 줌": /카드 전에 `freewill_review\(work\)` 로 그림을 보여 준다/,
  "달러는 물을 때만": /달러 가격은 물을 때만/, "옮겨 적지 않음": /프롬프트를 다시 옮겨 적지 않는다/, "결과는 앱 화면": /결과는 앱 화면에서 본다/, "본편도 카드 뒤": /본편 `freewill_final[^\n]*확인 카드 뒤에만/, "일이 바뀔 때마다": /일이나 모델이나 모드가 바뀔 때마다/,
  "모델은 하려는 일로": /아니면 \*\*하려는 일로\*\* — `pick` 표의 모델/, "모드도 표로": /freewill_models\("seedance", guide="pick"\)/, "설명서 통째로 안 받음": /앱 설명서를 통째로 받지 않는다/, "검수 안 씀이면 글로": /'안 씀'으로 정한 사용자면 카드에 파일 이름과 `why`/,
  "계획 승인은 상한까지": /상한 안에서 묻지 않는다/, "저절로 닫힌 창": /저절로 닫힌 창은 취소가 아니다/, "작업 페이지 하나": /작업 페이지는 작업마다 하나/ };
ok(Object.values(must).every((re) => re.test(G)), "시작: 꼭 지킬 것은 시작 지침에 그대로 있음", Object.entries(must).filter(([, re]) => !re.test(G)).map(([k]) => k).join(" · "));

// 6) 옮긴 규칙이 제자리에 있나 — 지우지 않고 옮겼다. 문서를 고치다 빠지면 여기서 걸린다
const MOVED = {
  interview: [/질문 1~4개, 질문마다 선택지 2~6개/, /`freewill_choose`\(같은 인자\)/, /이미지 1~10장, 영상 1~3개/, /MOV\(편집용, 추천\) \/ MP4/, /`workRoot` · 출력 형식 `videoFormat`/, /검수 씀 · 북 없음/, /과금은 앱 화면에 보이는 이름 그대로/, /프롬프트를 검토시키지 않는다/,
    /options: \["생성", "고치기", "취소"\]/, /창 닫힘 · 시간 넘김이면 보내지 않는다/, /어떤 걸 다시 만들까요\?/, /고른 것만 생성된다/, /edits=\[\{name, find, replace\}\]/, /prompt_file/, /계절 · 분위기를 가져오지 않는다/, /17초 = 입장 6/],
  "house-rules": [/그 스킬의 형식 · 밀도 · 말투를 그대로 따른다/, /"prompt_language": "ko"/, /"user_format": true/, /그 작업이 끝날 때까지 유지한다/, /자격 증명 유출\(Credential Leakage\)/, /'권한 묻기'로 바꿔 주시면/, /mcp login freewill/, /계정 불일치/, /30일/, /12시간마다/, /헤드리스/, /200토큰 이하/],
  "read-apps-without-node": [/freewill_guide\("board"\)/, /freewill_script\("install-board"\)/, /--no-board/, /freewill_guide\("models"\)/, /지어내지 말고 앱 화면에서 확인/, /옮겨 적기/, /설명서 버전을 기억해/, /`\/api\/status`/],
  "app-rules": [/### 모드별 바인딩/, /\| `image_to_video_first_last` \(`image_to_video`\) \|/, /\| `extend_video` \(`extend`\) \|/, /HappyWan 계열도 같은 mode · 같은 표기/],
  "seedance-quality": [/검수는 시간 구간으로 짚는다/, /의도를 과하게 해석하지 않는다/, /작업마다 매번 따로 볼 것/, /다시 만들기 전에/],
  "work-folder": [/종류 → 씬 → 컷/, /HTML 은 (?:작업마다 )?하나/, /--review on\|off/], "prompt-book": [/저장 위치는 매번 묻는다/, /만들지 않음/],
};
const gone = Object.entries(MOVED).flatMap(([d, res]) => { const t = ref(d); return res.filter((re) => !re.test(t)).map((re) => `${d}: ${re}`); });
ok(!gone.length, "옮긴 규칙: 질문 · 카드 · 로그인 · 도구 없는 길 · 검수 규칙이 그 단계 문서에 있음", gone.join("\n"));

// 7) 프롬프트 규칙은 도구가 그 모델에 실제로 주는 절 안에 있어야 닿는다 — 어느 모델 · 모드로 불러도
const models = Object.entries(JSON.parse(read(GEN, "models.json")).models), docs = { video: ref("seedance-prompting"), image: ref("image-prompting") };
const EVERY = { video: { "영어 본문": /\*\*본문은 영어\.\*\*/, "감싸는 표시": /감싸는 표시는 모델마다 다르다/, "표기": /레퍼런스는 앱 표기로/, "이 그림으로": /"이 그림으로" 는 두 가지다/, "파라미터": /파라미터는 본문에 쓰지 않는다/, "코드 틀": /코드 틀로 찍어내지 않는다/, "확정 에셋": /확정 에셋부터 찾는다/, "연출 기준": /연출 기준을 한 줄씩 정한다/, why: /why/, "자세하게": /자세하고 정성스럽게/, "한 호흡": /한 호흡/, "길이": /30초는 기본값이 아니라 상한/ },
  image: { "영어 본문": /\*\*본문은 영어\*\*/, "자세하게": /자세하고 정성스럽게/, "확정 에셋": /확정 에셋부터 찾는다/, "코드 틀": /코드 틀로 찍어내면/, why: /why/ } };
const miss = []; let cells = 0;
for (const [id, m] of models) for (const mode of /seedance/.test(id) ? ["", "text_to_video", "image_to_video_first", "image_to_video_first_last", "multimodal_reference", "edit_video", "extend_video"] : [""]) {
  const ps = L.guidePieces(docs[m.kind], m.kind), need = new Set(L.guideNeed(id, m.kind, ps.map((p) => p.key), mode)), got = ps.filter((p) => need.has(p.key)).map((p) => p.text).join("\n"); cells++;
  for (const [k, re] of Object.entries(EVERY[m.kind])) if (!re.test(got) && !(k === "why" && mode === "text_to_video")) miss.push(`${id} ${mode}: ${k}`);
}
ok(cells > 30 && !miss.length, "닿음: 옮긴 프롬프트 규칙이 모든 모델 · 모드가 받는 절에 있음", `${cells}칸\n${miss.slice(0, 12).join("\n")}`);

// 8) 이번 일이 맞을 때만 더 읽는 절(12/25 — 첫 이미지 한 장에 시트 · 콘티 · 고치기 절까지 6만 바이트가 갔다) — 도구 답의 안내와 문서의 '이럴 때만'이 같은 말이고, 빠진 절이 없다
const later = [], flat = (s) => s.replace(/\s+/g, " ");
for (const [kind, name] of [["image", "image-prompting"], ["quality", "seedance-quality"]]) {
  const doc = ref(name), when = flat(doc.match(/\*\*이럴 때만[\s\S]*?(?=\r?\n\r?\n)/)?.[0] || "").replace(/[()]/g, " "), ls = L.GUIDE_LATER[kind], words = (s) => s.split(/ · | — /).map((w) => w.trim()).filter(Boolean);
  for (const [k, why] of ls) { for (const n of k.split(" ")) if (!new RegExp(`^## ${n}\\. `, "m").test(doc)) later.push(`${name}: ${n}절이 없다`); for (const w of words(why)) if (!when.includes(w)) later.push(`${name} ${k}절: '${w}' 가 문서에 없다`); }
  const secs = [...doc.matchAll(/^## (\d+)\. (.*)$/gm)].map((m) => [m[1], m[2]]), told = new Set(ls.flatMap(([k]) => k.split(" ")));
  const given = kind === "image" ? L.guideNeed("seedream-5-5-261028", "image", secs.map(([n]) => n), "") : ["1", "2", "3", "4", "6"];
  for (const [n, t] of secs) if (!(kind === "image" && +n >= 10) && !given.includes(n) && !told.has(n) && !/근거|출처/.test(t)) later.push(`${name}: ${n}절(${t})은 주지도 가리키지도 않는다`);
}
ok(!later.length && /내가 쓴 문장부터 의심한다/.test(ref("image-prompting").split(/^## /m).find((s) => s.startsWith("6. ")) || "") && /내가 쓴 문장부터 의심한다/.test(G), "이럴 때만: 더 읽을 절의 안내가 문서와 같고 빠진 절이 없음", later.join("\n"));

// 9) 웹 · 맥 — 도구가 없으면 옮겨 적는 순서까지. 레퍼런스를 먼저 넣어야 붙여 넣은 [Image 1] 이 그 그림과 묶인다
ok(/레퍼런스를[^\n]*먼저/.test(G) && /못 보내/.test(G) && /레퍼런스[^\n]*먼저/.test(ref("read-apps-without-node")), "웹 · 맥: 못 보낸다고 말하고 앱에 옮겨 적는 순서(레퍼런스 먼저)를 줌");

console.log(out.join("\n")); console.log(`${out.filter((x) => x.startsWith("✓")).length} / ${out.length}`);
process.exit(out.some((x) => x.startsWith("✗")) ? 1 : 0);
