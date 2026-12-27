// 쓰는 법을 필요한 절만 주는가(요구 R42) — freewill_models(model, guide). 가짜 홈 · 가짜 앱, 문서는 GitHub 대신 이 저장소 파일로(네트워크 없음).
//   node tools/guide-read-test.mjs
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath, pathToFileURL } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate"), ROOT = path.join(REPO, "board-app");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "fw-guide-home-")), TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-guide-fx-")); fs.mkdirSync(path.join(HOME, "Documents"));
process.env.USERPROFILE = HOME; process.env.HOME = HOME;
const fake = (n, s) => { const f = path.join(TMP, n); fs.writeFileSync(f, s); return f; };
const SEND = fake("send.mjs", "console.log('확인 카드(가짜)'); process.exit(0);\n");
const APPS = fake("apps.mjs", "const i = process.argv.indexOf('--model'), id = i > 0 ? process.argv[i + 1] : ''; console.log(JSON.stringify({ apps: { nanobanana: { running: true }, seedance: { running: true } }, models: [], ...(id ? { inApp: true, model: { app: 'seedance', kind: 'video', id, detail: 'x' } } : {}) }));\n");
globalThis.__fwFile = (rel) => (rel.startsWith("scripts/send-to-") ? SEND : rel === "scripts/read-local-apps.mjs" ? APPS : path.join(ROOT, rel));
let session = {}; globalThis.__fwSession = () => session;   // 대화 하나 = 세션 하나
let offline = false; const changed = new Map(), hits = [];
globalThis.fetch = async (u) => {
  const rel = decodeURIComponent(String(u).split("?")[0].split("/main/")[1] || ""), f = path.join(REPO, rel);
  if (offline || !rel || !fs.existsSync(f)) throw new Error("네트워크 없음(시험)");
  hits.push(path.basename(rel));
  return new Response((changed.get(path.basename(rel)) || ((x) => x))(read(f)));
};
process.chdir(HOME);
const L = await import(pathToFileURL(path.join(ROOT, "board", "logic.mjs")).href);
const out = [], ok = (c, name, why = "") => out.push(`${c ? "✓" : "✗"} ${name}${c ? "" : `\n    ${String(why).slice(0, 2000).replace(/\n/g, "\n    ")}`}`);
const T = (r) => r.content?.[0]?.text || "", ask = (model, guide = "need", part) => L.callTool("freewill_models", { model, guide, ...(part ? { part } : {}) });
const whole = async (model, guide = "need") => { const ts = []; for (let p = 1; p < 9; p++) { const t = T(await ask(model, guide, p > 1 ? p : undefined)); ts.push(t); if (!/이어서 freewill_models\(/.test(t)) break; } return ts; };
const len = (ts) => ts.reduce((a, t) => a + t.length, 0), fresh = () => { session = {}; };
const dropCache = () => { for (const f of ["seedance-quality.md", "seedance-prompting.md", "image-prompting.md", "versions.md"]) fs.rmSync(path.join(HOME, ".freewill-studio", "board", f), { force: true }); };

const docs = { video: read(GEN, "references", "seedance-prompting.md"), image: read(GEN, "references", "image-prompting.md") };
const models = Object.entries(JSON.parse(read(GEN, "models.json")).models).map(([id, m]) => ({ id, kind: m.kind }));
const headOf = (d, n) => d.match(new RegExp(`^## ${n}\\. .*$`, "m"))?.[0] || "(없음)";

// 1) 나누기
ok(["video", "image"].every((k) => L.guidePieces(docs[k], k).map((p) => p.text).join("") === docs[k] + "\n") && new Set(L.guidePieces(docs.video, "video").map((p) => p.key)).size === L.guidePieces(docs.video, "video").length &&
  ["8-0", "8-5", "8-10", "17공통", "17", "19"].every((k) => L.guidePieces(docs.video, "video").some((p) => p.key === k && p.text.length > 200)), "절 나누기: 나눈 조각을 이으면 문서와 똑같음", L.guidePieces(docs.video, "video").map((p) => `${p.key}:${p.text.length}`).join(" "));

// 2) 읽을 곳 표와 같은가 — 표는 도구 없는 곳이 쓰는 같은 규칙이라 둘이 어긋나면 안 된다
const WHO = [[/seedance-2-6/, /2\.6/], [/seedance/, /2\.5 .*2\.0/], [/^happywan/, /해피완/], [/^minimax/i, /MiniMax/], [/^kling/, /클링/], [/^flux.*video/, /FLUX 비디오/], [/^muse-video/, /Muse 비디오/], [/omni/, /Omni/],
  [/^seedream/, /Seedream/], [/^flux.*image/, /^FLUX$/], [/^recraft/, /Recraft/], [/^ideogram/, /Ideogram/], [/^muse-image/, /^Muse$/], [/^gpt-image/, /GPT/], [/^gemini/, /Nano Banana/]];
const rows = (d) => { const ls = d.slice(d.indexOf("**읽을 곳")).split("\n"), s = ls.findIndex((l) => l.startsWith("|")), e = ls.findIndex((l, i) => i > s && !l.startsWith("|")); return ls.slice(s + 2, e).map((l) => l.split("|").slice(1, -1).map((c) => c.trim())); };
const nums = (s) => { const n = new Set(); for (const m of s.replace(/\([^)]*\)/g, "").matchAll(/(\d+)\s*~\s*(\d+)|(\d+)/g)) if (m[1]) for (let i = +m[1]; i <= +m[2]; i++) n.add(i); else n.add(+m[3]); return n; };
const off = [];
for (const { id, kind } of models) {
  const w = WHO.find(([re]) => re.test(id)), row = rows(docs[kind]).find((r) => w?.[1].test(r[0])), want = nums(row?.[1] || ""); if (kind === "image") for (let i = 1; i <= 4; i++) want.add(i);   // 5 · 6 · 8 · 9절은 이번 일이 맞을 때만(문서의 '이럴 때만' — start-guide-test 가 도구 안내와 맞춰 본다)
  const got = new Set(L.guideNeed(id, kind, L.guidePieces(docs[kind], kind).map((p) => p.key)).filter((k) => k !== "머리").map((k) => parseInt(k, 10)));
  if (!row || want.size !== got.size || [...want].some((n) => !got.has(n))) off.push(`${id}: 표 ${[...want].sort((a, b) => a - b)} / 도구 ${[...got]}`);
}
ok(models.length > 30 && !off.length, "필요한 절: 모든 모델이 읽을 곳 표와 같은 절을 받음", off.join("\n"));

// 3) 모든 모델 — 제 절이 정말 오고, 한 번에 주는 양이 한도 안
const lack = [];
for (const { id, kind } of models) { fresh(); const ts = await whole(id), t = ts.join("\n"), [n] = L.guideSection(id, kind); if (!t.includes(headOf(docs[kind], n)) || !t.includes(headOf(docs[kind], 1)) || ts.some((x) => x.length > 37500) || /\*\*읽을 곳/.test(t)) lack.push(`${id}: ${n}절 · ${ts.map((x) => x.length)}`); }
ok(!lack.length, "받은 글: 모델마다 공통 절과 제 절이 다 오고 한 번에 주는 양이 한도 안", lack.join("\n"));

// 4) 되풀이하지 않기
fresh(); const SD = "dreamina-seedance-2-5-260628", first = await whole(SD), again = await whole(SD);
ok(len(first) > 40000 && again.length === 1 && again[0].length < 700 && /이미 다 줬다/.test(again[0]) && /guide="all"/.test(again[0]), "이미 준 절: 같은 모델이면 짧은 안내만", `${len(first)} → ${len(again)}\n${again[0].slice(0, 400)}`);
const mm = await whole("MiniMax-H3"), tm = mm.join("\n");
ok(tm.includes(headOf(docs.video, 14)) && !tm.includes(headOf(docs.video, 2)) && !tm.includes(headOf(docs.video, 13)) && !tm.includes(headOf(docs.video, 15)) && /이미 준 절\(다시 안 줌\): 0~/.test(tm) && /14절의 틀로 쓴다/.test(tm), "모델 바꾸기: 새 모델의 절만 옴", tm.slice(0, 400));
const one = await whole(SD, "8-5"), re = await whole(SD, "all");
ok(one.length === 1 && /\*\*8-5\. /.test(one[0]) && !/\*\*8-6\. /.test(one[0]) && one[0].length < 8000 && len(re) > 40000 && (await ask(SD, "77")).isError && (await L.callTool("freewill_models", { guide: "need" })).isError, "골라 받기: 절 하나만 · 전부 다시 · 없는 절은 알림", `${one[0]?.length} · ${len(re)}`);

// 5) 양 — 커넥터로 부분째 받을 때와 견준다(앞 모델을 읽은 뒤 다른 모델로 바꾸는 일)
const size = (d, n) => { const parts = []; let b = ""; for (const l of d.split("\n")) { if (b.length + l.length + 1 > 36000 && b) { parts.push(b); b = ""; } b += (b ? "\n" : "") + l; } parts.push(b); return L.partsOf(d, n).reduce((a, p) => a + parts[p - 1].length, 0); };
let mine = 0, old = 0; const heavy = [];
for (const [kind, base] of [["video", SD], ["image", "seedream-5-5-261028"]]) for (const n of [...new Set(models.filter((m) => m.kind === kind).map((m) => L.guideSection(m.id, kind)[0]))]) {
  const id = models.find((m) => m.kind === kind && L.guideSection(m.id, kind)[0] === n).id; if (n === L.guideSection(base, kind)[0]) continue;
  fresh(); await whole(base); const got = len(await whole(id)); mine += got; old += size(docs[kind], n); if (got > 30000) heavy.push(`${id} ${got}`);
}
ok(mine > 0 && mine < old / 2 && !heavy.length, "양: 모델을 바꿔도 커넥터로 받을 때의 절반이 안 됨", `도구 ${mine} / 커넥터 ${old} · ${heavy.join(", ")}`);

// 12/26 실사용 검수 — 1부분 뒤에 품질(quality)을 받고 "이어서 part=2" 를 부르니 "이미 다 줬다"만 와서 연기 절(11절)이 빠졌다. 사이에 무엇을 받든, mode 를 빠뜨리든 뒷부분은 온다
const mr = (a) => L.callTool("freewill_models", { model: SD, guide: "need", ...a }).then(T), MR = { mode: "multimodal_reference" }, h11 = headOf(docs.video, 11);
fresh(); await L.callTool("freewill_models", { app: "seedance", guide: "pick" }); const r1 = await mr(MR), skip9 = await mr({ ...MR, part: 9 }); await whole(SD, "quality"); await whole(SD, "8-5"); const r2 = await mr({ ...MR, part: 2 }), done9 = await mr({ ...MR, part: 9 });
fresh(); await mr(MR); const r3 = await mr({ part: 2 });
ok(/이어서 freewill_models\([^)]*part=2\)/.test(r1) && !r1.includes(h11) && r2.includes(h11) && r3.includes(h11) && /아직 안 준 부분/.test(skip9) && /part=2/.test(skip9) && /이미 다 줬다/.test(done9), "나눠 받기: 사이에 다른 지침을 받아도 · mode 를 빠뜨려도 뒷부분이 빠지지 않음",
  [r1.slice(-200), skip9.slice(0, 200), r2.slice(0, 200), r3.slice(0, 200), done9.slice(0, 200)].join("\n---\n"));

const tiny = []; for (const { id, kind } of models) for (const m of kind === "video" ? ["", "text_to_video", "image_to_video_first", "multimodal_reference", "edit_video", "extend_video"] : [""]) { fresh(); const ts = []; for (let p = 1; p < 9; p++) { const t = T(await L.callTool("freewill_models", { model: id, guide: "need", ...(m ? { mode: m } : {}), part: p })); ts.push(t); if (!/이어서 freewill_models\(/.test(t)) break; } if (ts.length > 1 && ts.at(-1).length < 1200 || ts.some((t) => t.length > 37500)) tiny.push(`${id} ${m}: ${ts.map((t) => t.length)}`); }
ok(!tiny.length, "나누기: 몇 줄 받으러 한 번 더 부르지 않음", tiny.join("\n"));

fresh(); const i1 = await whole("seedream-5-5-261028"), i5 = await whole("seedream-5-5-261028", "5 6"), over = T(await L.callTool("freewill_models", { model: "seedream-5-5-261028", guide: "5 6", part: 9 })), again1 = await L.callTool("freewill_models", { model: "seedream-5-5-261028", guide: "need" });
ok(len(i1) < 34000 && /guide="5"/.test(i1[0]) && /guide="6"/.test(i1[0]) && [5, 6].every((n) => i5.join("\n").includes(headOf(docs.image, n))) && ![1, 7].some((n) => i5.join("\n").includes(headOf(docs.image, n))) && /부분뿐이다/.test(over) && over.length < 300 && (() => { const g = T(again1); return /이미 다 줬다/.test(g) && /guide="8"/.test(g) && !/guide="6"/.test(g); })(),
  "이럴 때만: 이미지는 늘 보는 절만 오고 더 읽을 절을 이름으로 알려 줌 · 여러 절을 한 번에 · 없는 부분을 부르면 짧게 · 같은 대화의 다음 일에도 아직 안 준 절을 알려 줌", `${len(i1)} · ${i5.map((t) => t.length)} · ${over.slice(0, 120)}`);

// 5-1) 모드 · 품질 — 시댄스는 모드를 같이 주면 그 모드 것만, 품질 규칙은 모델에 맞는 절만
const withMode = async (mode, model = SD) => { const ts = []; for (let p = 1; p < 9; p++) { const t = T(await L.callTool("freewill_models", { model, guide: "need", mode, part: p })); ts.push(t); if (!/이어서 freewill_models\(/.test(t)) break; } return ts; }, modesIn = (t) => [...t.matchAll(/^\*\*(8-[1-9])\. /gm)].map((m) => m[1]).join(" ");
fresh(); const t1 = await withMode("text_to_video"), t2 = await withMode("edit_video"), t3 = await withMode("extend_video"), t4 = await withMode("edit_video"), all2 = await whole(SD);
ok(modesIn(t1.join("\n")) === "8-1" && t1.join("\n").includes(headOf(docs.video, 9)) && !t1.join("\n").includes(headOf(docs.video, 2)) && t2.join("\n").includes(headOf(docs.video, 2)) && len(t1) < 36000 && modesIn(t2.join("\n")) === "8-5 8-6" && len(t2) < 15000 && modesIn(t3.join("\n")) === "8-7 8-8" && len(t3) < 4500 && /이미 다 줬다/.test(t4[0]) && /guide="8-5"/.test(t4[0]) && t4[0].length < 900 && modesIn(all2.join("\n")) === "8-2 8-3 8-4 8-9",
  "모드: 시댄스는 고른 모드의 절만 오고, 모드가 바뀌면 그 모드 것만 더 옴", [t1, t2, t3, t4, all2].map((t) => `${modesIn(t.join("\n"))} · ${len(t)}`).join("\n"));
fresh(); const m20 = await withMode("text_to_video", "dreamina-seedance-2-0-260128"); fresh(); const m26 = await withMode("multimodal_reference", "dreamina-seedance-2-6-261215"); fresh(); const odd = await withMode("<고른 모드 ID>");
ok(modesIn(m20.join("\n")) === "8-1 8-9" && modesIn(m26.join("\n")) === "8-4" && m26.join("\n").includes(headOf(docs.video, 16)) && len(odd) > 50000, "모드: 2.0 은 2.0 절까지 · 2.6 은 16절까지 · 모르는 모드면 전부", [m20, m26, odd].map((t) => `${modesIn(t.join("\n"))} · ${len(t)}`).join("\n"));
const Q = read(GEN, "references", "seedance-quality.md"); fresh(); await whole(SD); const qs = await whole(SD, "quality"), qa = await whole(SD, "quality"), q10 = await whole(SD, "quality 10"), after = T(await L.callTool("freewill_models", { model: "kling-4.0", guide: "need" })); fresh(); const before2 = T(await L.callTool("freewill_models", { model: "kling-4.0", guide: "15" })), qk = await whole("kling-4.0", "quality");
ok(qs.length === 1 && [1, 2, 3, 4, 6].every((n) => qs[0].includes(headOf(Q, n))) && [5, 7, 8, 9, 10].every((n) => !qs[0].includes(headOf(Q, n))) && /guide="quality 5 7"/.test(qs[0]) && len(qs) < 27000 && /이미 다 줬다/.test(qa[0]) && q10[0].includes(headOf(Q, 10)) && len(q10) < 6000 && !qk[0].includes(headOf(Q, 3)) && qk[0].includes(headOf(Q, 2)) && /옮기지 않는다/.test(qk[0]) &&
  /guide="quality"\)/.test(before2) && !/guide="quality"\)/.test(after) && (await ask("seedream-5-5-261028", "quality")).isError, "품질: 모델에 맞는 절만 한 번 · 증상표는 따로 · 이미 줬으면 다시 권하지 않음", `${qs.map((t) => t.length)} · ${qk[0].slice(0, 400)}\n${after.slice(-300)}`);

// 5-2) 고르기 전 — 표만, 그리고 그 절은 나중에 다시 안 줌
fresh(); const pv = await L.callTool("freewill_models", { app: "seedance", guide: "pick" }), pi = await L.callTool("freewill_models", { app: "nanobanana", guide: "pick" }), afterPick = await whole("kling-4.0");
ok(/\*\*8-0\. /.test(T(pv)) && T(pv).length < 8000 && T(pi).includes(headOf(docs.image, 1)) && !T(pi).includes(headOf(docs.image, 2)) && T(pi).length < 11000 && !/\*\*8-0\. /.test(afterPick.join("\n")) && afterPick.join("\n").includes(headOf(docs.video, 15)) && (await L.callTool("freewill_models", { guide: "pick" })).isError,
  "고르기: 모델을 정하기 전엔 하려는 일 → 모델 표만", `${T(pv).slice(0, 300)}\n${T(pi).length}`);
// 다른 문서의 절 번호 — '컷 잇기'는 품질 문서의 그 제목 절을 가리킨다
const cutNo = read(GEN, "references", "seedance-quality.md").match(/^## (\d+)\. 컷 잇기/m)?.[1], cutRefs = [...docs.video.matchAll(/컷 잇기[^\n]{0,40}?\`seedance-quality\.md\` (\d+)절/g)].map((m) => m[1]);
ok(cutNo && cutRefs.length >= 2 && cutRefs.every((n) => n === cutNo), "절 번호: 컷 잇기가 품질 문서의 맞는 절을 가리킴", `제목 ${cutNo}절 / 가리킴 ${cutRefs}`);

// 6) 나눠 받다 만 것 · 대화마다 따로 · 바뀐 글
fresh(); const p1 = T(await ask(SD)), rest = await whole(SD), tr = rest.join("\n");
ok(/이어서 freewill_models/.test(p1) && !tr.includes(headOf(docs.video, 1)) && tr.includes(headOf(docs.video, 12)), "이어 받기: 앞부분만 받고 다시 부르면 못 받은 절만", tr.slice(0, 300));
const a = session; fresh(); const other = await whole(SD); const b = session; session = a;
ok(len(other) > 40000 && /이미 다 줬다/.test(T(await ask(SD))) && a !== b, "대화마다 따로 기억", String(len(other)));
changed.set("seedance-prompting.md", (s) => s.replace(headOf(docs.video, 5), (h) => `${h}\n\n(시험으로 더한 줄)`)); dropCache();
const upd = (await whole(SD)).join("\n"); changed.clear(); dropCache();
ok(upd.includes("(시험으로 더한 줄)") && !upd.includes(headOf(docs.video, 4)) && !upd.includes(headOf(docs.video, 6)), "글이 바뀐 절만 다시 줌", upd.slice(0, 400));
fresh(); offline = true; const no = await ask("kling-4.0"); offline = false;
const cached = !no.isError; dropCache(); offline = true; const none = await ask("kling-4.0"); offline = false;
ok((cached || no.isError) && none.isError && /freewill_guide\("seedance-prompting"\)/.test(T(none)), "문서를 못 받으면 커넥터로 받을 길을 알림", T(none));

// 6-1) 모델끼리 안 섞임 — 모든 모델 쌍(A 를 읽은 뒤 B 로)
const OWN = { video: [13, 14, 15, 16, 17, 18, 19], image: [10, 11, 12, 13, 14, 15, 16] }, headsOf = (s) => [...s.matchAll(/^## (\d+)\. /gm)].map((m) => +m[1]), mixed = []; let pairs = 0, unsaid = [];
hits.length = 0; dropCache();
for (const a of models) {
  fresh(); const [na] = L.guideSection(a.id, a.kind), ex = headsOf((await whole(a.id)).join("\n")).filter((x) => OWN[a.kind].includes(x) && x !== na); if (ex.length) mixed.push(`처음 ${a.id}: ${ex}`);
  const had = session.guideRead;
  for (const b of models) { if (a === b) continue; pairs++; session = { guideRead: new Map(had) }; const t = (await whole(b.id)).join("\n"), [nb] = L.guideSection(b.id, b.kind), h = headsOf(t);
    if (h.some((x) => OWN[b.kind].includes(x) && x !== nb) || (nb !== 8 && !(na === nb && a.kind === b.kind) && !h.includes(nb))) mixed.push(`${a.id} → ${b.id}: ${h}`);
    if (!/이번 일은 (시댄스 틀|\d+절의 틀)/.test(t) || (a.kind === b.kind && na !== nb && na !== 8 && !t.includes(`${na}절)의 틀 · 표기는 섞지 않는다`))) unsaid.push(`${a.id} → ${b.id}: ${t.slice(0, 160)}`); }
}
ok(pairs > 1500 && !mixed.length, "안 섞임: 어느 모델에서 어느 모델로 바꿔도 남의 절이 안 옴", `${pairs}쌍 · ${mixed.slice(0, 8).join("\n")}`);
ok(!unsaid.length, "안 섞임: 바꾸면 어느 절의 틀로 쓸지 먼저 적음", unsaid.slice(0, 6).join("\n"));
const per = {}; for (const h of hits) per[h] = (per[h] || 0) + 1;
ok(per["seedance-prompting.md"] === 1 && per["image-prompting.md"] === 1, "받는 길: 절을 여러 번 받아도 문서마다 GitHub 에 한 번", JSON.stringify(per));

// 7) 모델 답의 다음 도구 · 공식 가이드는 바뀌었을 때만
const sc = (await L.callTool("freewill_models", { model: SD })).structuredContent;
ok(sc?.next?.tool === "freewill_models" && sc.next.args.guide === "need" && sc.promptGuides?.length && /예시를 더 볼 때만/.test(sc.next.then), "모델 답: 다음은 쓰는 법(need) · 공식 가이드는 예시를 더 볼 때만", JSON.stringify(sc?.next));
changed.set("VERSIONS.md", (s) => s.split("\n").map((l) => (/^\|.*sd25-pe/.test(l) && /seedance-2-5/.test(l) ? l.replace(/\|\s*$/, "★ |") : l)).join("\n")); dropCache(); fresh();
const st = (await L.callTool("freewill_models", { model: SD })).structuredContent, tail = (await whole(SD)).at(-1); changed.clear(); dropCache();
ok(/★ 공식 가이드도 읽고/.test(st.next.then) && /공식이 바뀌었으니 이번엔 freewill_guide\("official:sd25-pe/.test(tail), "공식이 바뀐 모델: 이번엔 읽으라고 두 곳에서 알림", `${st.next.then}\n${tail.slice(-400)}`);

// 7-1) 12/25 순회 점검 — 나눠 받는 사이 다른 모델 · 문서가 바뀜 · 이상한 답 · 모르는 이름
fresh(); await ask(SD); const other2 = T(await ask("kling-4.0", "need", 2));
ok(!/이어서[^\n]*seedance-2-5/.test(other2) && (await whole("kling-4.0")).concat(other2).join("\n").includes(headOf(docs.video, 15)), "이어 받기: 다른 모델의 나눠 받기를 이어 쓰지 않음", other2.slice(0, 300));
fresh(); dropCache(); await ask(SD); changed.set("seedance-prompting.md", (s) => s.replace(headOf(docs.video, 12), (h) => `${h}\n\n(받는 사이 바뀐 줄)`)); dropCache(); for (let p = 2; p < 9; p++) if (!/이어서 freewill_models/.test(T(await ask(SD, "need", p)))) break;
const mid = (await whole(SD)).join("\n"); changed.clear(); dropCache();
ok(mid.includes("(받는 사이 바뀐 줄)"), "글이 받는 사이 바뀌면 다음에 새 절을 줌", mid.slice(0, 300));
fresh(); await whole("kling-4.0"); const cf = path.join(HOME, ".freewill-studio", "board", "seedance-prompting.md"), odds = [];
for (const body of ["", "<!DOCTYPE html><html><body>" + "로그인 ".repeat(100) + "</body></html>"]) { const old = Date.now() / 1000 - 3600; fs.utimesSync(cf, old, old); changed.set("seedance-prompting.md", () => body); fresh(); const r = await ask("kling-4.0", "15"); if (r.isError || !T(r).includes(headOf(docs.video, 15)) || fs.readFileSync(cf, "utf8").length < 1000) odds.push(T(r).slice(0, 120)); }
changed.clear(); dropCache(); ok(!odds.length, "이상한 답: 빈 글 · 웹 화면이 와도 옛 사본을 지킴", odds.join("\n"));
fresh(); const unk = await ask("시댄스 2.5"), spaced = T(await ask(" kling-4.0", "15")), newbie = T(await L.callTool("freewill_models", { model: "brand-new-video", guide: "need", app: "seedance" })), ctor = await L.callTool("freewill_models", { model: SD, guide: "8-5", mode: "constructor" });
ok(unk.isError && /앱 모델 ID/.test(T(unk)) && spaced.includes(headOf(docs.video, 15)) && newbie.includes(headOf(docs.video, 1)) && !ctor.isError, "모르는 이름: 이미지 쓰는 법으로 넘기지 않고 앱 모델 ID 를 물음", `${T(unk).slice(0, 200)}\n${newbie.slice(0, 200)}`);

// 8) 확인할 때 한 번만 짚기
fresh(); const est = (jobs) => L.callTool("freewill_estimate", { app: "seedance", title: "시험", jobs }), J = (x = {}) => ({ project: "p", billing: "b", defaults: { model: SD }, jobs: [{ name: "a", prompt: "x" }], ...x });
const n1 = T(await est(J())), n2 = T(await est(J())); fresh(); const n3 = [T(await est(J({ user_format: true }))), T(await est(J({ defaults: { model: SD, user_format: true } }))), T(await est(J({ jobs: [{ name: "a", prompt: "x", user_format: true }] })))].join("\n"); fresh(); await whole(SD); const n4 = T(await est(J()));
const hit = (t) => /쓰는 법 — 이 도구로 .* 준 적이 없다/.test(t);
ok(/확인 끝/.test(n1) && hit(n1) && !hit(n2) && !hit(n3) && !hit(n4), "확인: 쓰는 법을 안 받은 모델은 한 번만 짚고, 사용자 프롬프트 그대로면 안 짚음", [n1, n2, n3, n4].map((t) => hit(t)).join(" ") + "\n" + n1.slice(0, 600));

process.chdir(REPO); for (const d of [HOME, TMP]) try { fs.rmSync(d, { recursive: true, force: true }); } catch {}
console.log(out.join("\n")); const pass = out.filter((x) => x.startsWith("✓")).length; console.log(`${pass} / ${out.length}`); process.exit(pass === out.length ? 0 : 1);
