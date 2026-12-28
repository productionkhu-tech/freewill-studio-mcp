// 공식 문서 · 스킬이 바뀌면 따라가는 장치 — 어느 사내 절을 고칠지 알리고, 맞춘 뒤 표시가 풀리고, 깨진 문서는 옛것을 지키는지.
//   node tools/sync-follow-test.mjs
// sync.mjs 는 부르면 네트워크로 실제 일을 해서 실행하지 않는다 — 임시 폴더 사본에서 맨 아래 main() 부르는 줄을 떼고 함수만 가져와 가짜 답으로 돌린다.
// 커넥터도 사본(로그인 패키지는 빈 껍데기). 바깥 주소 · npx · 사용자 폴더 · 저장소 파일은 안 건드린다(R16).
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath, pathToFileURL } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), SKILL = "plugins/freewill-studio/skills/freewill-generate";
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"), J = (...p) => JSON.parse(read(...p)), clone = (x) => JSON.parse(JSON.stringify(x));
const out = [], ok = (c, s, why = "") => out.push(`${c ? "✓" : "✗"} ${s}${c || !why ? "" : `\n    ${String(why).slice(0, 2500).replace(/\n/g, "\n    ")}`}`);
const throws = async (fn) => { try { await fn(); return ""; } catch (e) { return String(e.message || e) || "(말 없음)"; } };
const src = J(REPO, "sync", "sources.json"), lock0 = J(REPO, "sync", "official.lock.json"), models = J(REPO, SKILL, "models.json").models;

// ------------------------------------------------------------------ 1) sources.json — 이어져 있는가
const nameOf = (x) => x.skill || x.name || `${x.vendor} 길`, all = [...src.tracked, ...src.docs, ...src.routes, ...src.watchFiles], names = new Set([...src.tracked, ...src.docs].map(nameOf));
const officialOf = (id) => all.filter((x) => !x.community && (x.families || []).some((f) => new RegExp(f, "i").test(id)));
const real = (x) => !x.guides || x.guides.some((g) => names.has(g.replace(/^official:/, "").split("/")[0]));   // 길(routes)은 가리키는 공식이 정말 있어야
const loose = Object.keys(models).filter((id) => !officialOf(id).some(real));
ok(Object.keys(models).length > 30 && !loose.length, "이어짐: 추천표의 모든 모델에 공식 문서나 스킬이 하나 이상", loose.join(", "));
ok(!officialOf("newco-video-1").length && !officialOf("happy-video-9").length, "이어짐: 처음 보는 이름에는 아무 가이드나 붙지 않음");
const heading = (h) => { const [doc, n] = String(h).split("#"), f = path.join(REPO, SKILL, "references", `${doc}.md`); return /^\d+$/.test(n || "") && fs.existsSync(f) ? new RegExp(`^## ${n}\\. (.+)$`, "m").exec(read(f))?.[1] || "" : ""; };
const housed = all.filter((x) => x.house), lost = housed.filter((x) => !heading(x.house)).map((x) => `${nameOf(x)} → ${x.house}`);
ok(housed.length > 30 && !lost.length && !heading("seedance-prompting#99"), "사내 절: house 칸이 가리키는 문서와 절이 모두 있음", lost.join("\n"));
// 모델 안내가 먼저 읽으라는 사내 절 = 공식이 바뀌었을 때 고치라고 알리는 절
const logic = read(REPO, "board-app", "board", "logic.mjs");
const pick = (text, name) => { const at = text.search(new RegExp(`^(?:export )?(?:async )?(?:const|function) ${name}\\b`, "m")); if (at < 0) throw new Error(`소스에 ${name} 이 없다`);
  const ls = text.slice(at).split("\n"), n = /;\s*(\/\/.*)?$/.test(ls[0]) ? 0 : ls.findIndex((l, i) => i && /^\}/.test(l)); return ls.slice(0, n + 1).join("\n").replace(/^export /, ""); };
const { guideSection, partsOf } = new Function(`${["GUIDE_SECTIONS", "guideSection", "partsOf"].map((n) => pick(logic, n)).join("\n")}\nreturn { guideSection, partsOf };`)();
const astray = Object.entries(models).filter(([id, m]) => { const want = `${m.kind === "video" ? "seedance" : "image"}-prompting#${guideSection(id, m.kind)[0]}`; return !officialOf(id).some((x) => x.house === want); }).map(([id, m]) => `${id}(${guideSection(id, m.kind)[0]}절): ${officialOf(id).map((x) => `${nameOf(x)}→${x.house || "없음"}`).join(", ")}`);
ok(!astray.length, "사내 절: 모델 안내가 먼저 읽으라는 절과 공식이 바뀌면 고치라는 절이 모델마다 같음", astray.join("\n"));

// 복사하지 않는 것 — 저장소에 글이 없고 지문만
const dirs = fs.readdirSync(path.join(REPO, SKILL, "official"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const NOCOPY = /복사하지 않|밝히지 않|표시 없음/, live = src.docs.filter((d) => d.store === false);
const copied = [...src.docs.filter((d) => NOCOPY.test(d.license || "") && d.store !== false).map((d) => `${d.name}: store:false 가 없음`), ...live.filter((d) => dirs.includes(d.name)).map((d) => `${d.name}: 사본 폴더가 있음`), ...src.docs.filter((d) => !d.license).map((d) => `${d.name}: 라이선스를 안 적음`),
  ...live.filter((d) => lock0.skills[d.name] && !(lock0.skills[d.name].live && /^[0-9a-f]{64}$/.test(lock0.skills[d.name].hash))).map((d) => `${d.name}: 지문이 아님`), ...src.docs.filter((d) => d.store !== false && !/CC BY|MIT|Apache/i.test(d.license || "")).map((d) => `${d.name}: 복사해도 되는 라이선스가 아님`)];
ok(live.length > 20 && !copied.length, "라이선스: 복사하면 안 되는 문서는 지문만 두고 사본 폴더가 없음", copied.join("\n"));
const wf = src.watchFiles.filter((w) => dirs.includes(w.name) || names.has(w.name) || (lock0.watchFiles[w.name] && Object.keys(lock0.watchFiles[w.name]).some((k) => !["hash", "seen", "print"].includes(k)))).map((w) => w.name);
ok(src.watchFiles.length > 3 && !wf.length && src.watchFiles.every((w) => w.house && w.note && w.urls?.length), "라이선스: 지문만 보는 글(watchFiles)은 저장소에 사본도 글 조각도 없고, 어느 절을 맞출지 적혀 있음", wf.join(", "));
const orphan = dirs.filter((d) => !names.has(d)), noLic = src.tracked.filter((t) => /MIT/.test(t.license || "") && dirs.includes(t.skill) && !fs.readdirSync(path.join(REPO, SKILL, "official", t.skill)).some((f) => /^LICENSE/i.test(f))).map((t) => t.skill);
ok(!orphan.length && !noLic.length, "라이선스: 사본 폴더는 모두 목록에 있고, MIT 사본에는 라이선스 글이 같이 있음", `목록에 없음: ${orphan.join(", ")}\n라이선스 글 없음: ${noLic.join(", ")}`);
const longText = (o) => (typeof o === "string" ? (o.length > 1500 ? [o] : []) : o && typeof o === "object" ? Object.values(o).flatMap(longText) : []);
ok(!longText(lock0).length, "라이선스: 기록(official.lock.json)에 원문 글이 들어 있지 않음", longText(lock0).map((x) => x.slice(0, 120)).join("\n"));

// ------------------------------------------------------------------ 2) sync.mjs — 임시 사본에서 함수만
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fw-follow-")), ROOT = path.join(TMP, "repo"); process.on("exit", () => fs.rmSync(TMP, { recursive: true, force: true }));
const put = (rel, text) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
for (const d of ["sync", "connector"]) for (const f of fs.readdirSync(path.join(REPO, d))) if (/\.(m?js|json)$/.test(f) && !/^package-lock/.test(f)) put(`${d}/${f}`, read(REPO, d, f));
for (const f of ["models.json", "official/pricing.json", ...fs.readdirSync(path.join(REPO, SKILL, "references")).map((x) => `references/${x}`)]) if (fs.statSync(path.join(REPO, SKILL, f)).isFile()) put(`${SKILL}/${f}`, read(REPO, SKILL, f));
put("package.json", '{"type":"module"}');
put("connector/node_modules/@cloudflare/workers-oauth-provider/package.json", '{"name":"@cloudflare/workers-oauth-provider","type":"module","main":"index.js"}');
put("connector/node_modules/@cloudflare/workers-oauth-provider/index.js", "export default class X {}\nexport const OAuthProvider = X;\nexport class AuthorizationError extends Error {}\n");
// main() 부르는 줄을 떼고, npx 는 가짜로, 오늘은 바꿀 수 있게
let code = read(ROOT, "sync", "sync.mjs"); const swaps = [[/^main\(\)\.catch\([\s\S]*$/m, ""], [/^function npx\(/m, "function realNpx("], [/^const today = /m, "let today = "]], unfit = swaps.filter(([re]) => !re.test(code)).map(([re]) => String(re));
for (const [re, to] of swaps) code = code.replace(re, to);
put("sync/sync.mjs", `${code}\nfunction npx(...a) { return globalThis.__npx(...a); }\nexport { sources, lock, attention, changelog, fetchSkill, fetchDoc, headHashes, houseItems, houseStale, checkHouse, markHouse, watchIndex, checkGuides, watchFiles, writeVersions };\nexport const setToday = (d) => { today = d; };\n`);
ok(!unfit.length && !/^main\(/m.test(read(ROOT, "sync", "sync.mjs")), "준비: sync.mjs 사본에서 실제 일을 시작하는 줄을 뗌(글로 봄)", `sync.mjs 모양이 바뀜 — 이 시험의 swaps 를 맞출 것: ${unfit.join(" ")}`);
if (unfit.length) { console.log(out.join("\n")); console.log(`\n${out.filter((l) => l.startsWith("✓")).length} / ${out.length}`); process.exit(1); }

process.env.FREEWILL_SYNC_WAIT_MS = "1";
const web = new Map(), hits = []; let npxReply = () => ({ ok: false, out: "부르면 안 됨" }), npxCalls = 0;
// 가짜 인터넷 — 적어 둔 주소만 답하고 나머지는 404. 진짜로는 아무 데도 안 간다
globalThis.fetch = async (url) => { const u = String(url), v = web.get(u); hits.push(u); const r = typeof v === "function" ? v() : v; if (r instanceof Error) throw r; return new Response(r === undefined || typeof r === "number" ? "" : r, { status: typeof r === "number" ? r : r === undefined ? 404 : 200 }); };
globalThis.__npx = (...a) => { npxCalls++; return npxReply(...a); };
const say = console.log; let said = []; const hush = async (fn) => { said = []; console.log = (...m) => said.push(m.join(" ")); try { return await fn(); } finally { console.log = say; } };
const S = await import(pathToFileURL(path.join(ROOT, "sync", "sync.mjs")).href), { lock, sources } = S;
const reset = () => { for (const k of Object.keys(lock)) delete lock[k]; Object.assign(lock, clone(lock0)); lock.house = {}; lock.failing = {}; S.attention.length = 0; S.setToday("2027-01-04"); };
const VERSIONS = () => read(ROOT, SKILL, "official", "VERSIONS.md"), LOCKED = () => J(ROOT, "sync", "official.lock.json"), alarm = (n) => S.attention.filter((a) => a.includes(`**${n}**`));

// 2-1) 절마다 지문
const DOC = "머리글\n\n# Guide\n\n## Lighting\n\nSay where the light is.\n\n## Camera\n\nOne move per shot.\n\n### Lens\n\n35mm.\n", h0 = S.headHashes(DOC), h1 = S.headHashes(DOC.replace("One move", "Two moves")), keys = Object.keys(h0);
ok(keys.join("|") === "(머리)|Guide|Lighting|Camera|Lens" && keys.filter((k) => h0[k] !== h1[k]).join() === "Camera" && S.headHashes(DOC + "\n## Lens\n\n50mm.\n").Lens !== h0.Lens && !JSON.stringify(h0).includes("light is"), "절 지문: 바뀐 절만 달라지고 글은 남기지 않음(같은 제목이 둘이어도)", JSON.stringify([h0, h1]));

// 2-2) 공식이 바뀜 → 알림 → 맞춤. 세 갈래: 사본을 두는 스킬 · 복사하지 않는 문서 · 지문만 보는 글
const LIVE = "flux-video", TRACK = "sd25-pe", WATCH = "h3-prompt-writing", houseOf = (n) => all.find((x) => nameOf(x) === n).house, secText = (n) => { const [d, s] = houseOf(n).split("#"); return `references/${d}.md\` ${s}절`; };
reset(); S.checkHouse();
ok(!S.attention.length && [LIVE, TRACK, WATCH].every((n) => lock.house[n]?.hash === (lock.skills[n] || lock.watchFiles[n]).hash) && Object.keys(lock.house).length === S.houseItems().length, "알림: 처음에는 지금 지문을 '맞춘 때'로만 적고 조용함", S.attention.join("\n"));
S.checkHouse(); ok(!S.attention.length, "알림: 안 바뀌면 조용함");
const change = () => { lock.skills[LIVE] = { ...lock.skills[LIVE], hash: "b".repeat(64), print: "b".repeat(64), heads: { ...h1, "New part": "12345678", Lens: undefined } }; lock.house[LIVE].heads = { ...h0 }; delete lock.skills[LIVE].heads.Lens; lock.skills[TRACK] = { ...lock.skills[TRACK], hash: "c".repeat(64), print: "c".repeat(64) }; lock.watchFiles[WATCH] = { hash: "d".repeat(64), print: "d".repeat(64), seen: "2027-01-05" }; };
S.setToday("2027-01-05"); change(); S.checkHouse();
const a1 = alarm(LIVE)[0] || "", a2 = alarm(TRACK)[0] || "", a3 = alarm(WATCH)[0] || "";
ok(S.attention.length === 3 && [[a1, LIVE], [a2, TRACK], [a3, WATCH]].every(([a, n]) => a.includes(secText(n)) && a.includes(`node sync/sync.mjs --house ${n}\``)), "알림: 바뀐 공식마다 고칠 사내 문서 · 절과 맞춘 뒤 할 명령이 나옴", S.attention.join("\n"));
ok(/바뀐 절: Camera, Lens\(없어짐\), New part\(새로\)/.test(a1) && /맞춘 날 2027-01-04/.test(a1) && !/Lighting/.test(a1), "알림: 바뀐 절 · 없어진 절 · 새 절만 짚음", a1);
ok(a1.includes(src.docs.find((d) => d.name === LIVE).url) && a2.includes(`official/${TRACK}/`) && a3.includes(src.watchFiles.find((w) => w.name === WATCH).urls[0]) && a3.includes(src.watchFiles.find((w) => w.name === WATCH).note), "알림: 사본이 있으면 커밋 차이를, 없으면 원문 주소를 가리킴", `${a1}\n${a2}\n${a3}`);
S.attention.length = 0; S.setToday("2027-01-06"); S.checkHouse(); const next = S.attention.length; S.setToday("2027-01-18"); S.checkHouse(); const d13 = S.attention.length; S.setToday("2027-01-19"); S.checkHouse(); const d14 = S.attention.length; S.setToday("2027-01-20"); S.checkHouse();
ok(next === 0 && d13 === 0 && d14 === 3 && S.attention.length === 3, "알림: 다음 날은 조용하고 안 맞춘 채 14일이 지나면 다시", `다음 날 ${next} · 13일 ${d13} · 14일 ${d14} · 그다음 날 ${S.attention.length}`);

// 2-3) 표의 ★ 와 모델 안내
const guide = async (id, kind, md = VERSIONS()) => new Function("guideSection", "partsOf", "repoText", `${pick(logic, "guideTopicsFor")}\nreturn guideTopicsFor;`)(guideSection, partsOf, async (rel) => (rel.endsWith("VERSIONS.md") ? md : read(REPO, SKILL, rel)))(id, kind);
const must = (list, topic) => list.filter((x) => x.topic === topic || !topic).some((x) => /사내 절을 맞춘 뒤 바뀌었다, 이번엔 꼭 읽기/.test(x.why));
S.writeVersions(); const v1 = VERSIONS(), row = (v, n) => v.split("\n").find((l) => l.startsWith("|") && l.includes(`\`official:${n}\``)) || "";
ok([LIVE, TRACK].every((n) => /★ \|$/.test(row(v1, n))) && !/★/.test(row(v1, "muse-video")) && /^★ = 사내 절을 맞춘 뒤 공식이 바뀌었다/m.test(v1), "표: 바뀐 공식 줄에만 ★ 와 그 뜻", `${row(v1, LIVE)}\n${row(v1, "muse-video")}`);
const g1 = await guide("flux-3.1-video", "video"), g2 = await guide("dreamina-seedance-2-5-260628", "video"), g3 = await guide("muse-video-2.0", "video");
ok(must(g1, `official:${LIVE}`) && !must(g1, "official:flux-video-refs") && must(g2, `official:${TRACK}`) && !must(g3), "모델 안내: ★ 가 붙은 공식만 '이번엔 꼭 읽기'(모드마다 나누는 스킬은 전체 topic 에)", JSON.stringify([g1, g2, g3], null, 1));
const g26 = await guide("dreamina-seedance-2-6-261215", "video");
ok(must(g26), "모델 안내: 시댄스 2.6 도 — 2.5 공식(sd25-pe)을 같이 쓰니 그 글이 바뀌면 '이번엔 꼭 읽기'", JSON.stringify(g26, null, 1));
ok(g1[0].topic === "seedance-prompting" && g1[0].section === 17 && !must([g1[0]]), "모델 안내: 공식이 바뀌어도 사내 절이 맨 앞", JSON.stringify(g1[0]));

// 2-4) --house — 맞춘 표시
S.setToday("2027-01-21"); S.attention.length = 0; await hush(() => S.markHouse([LIVE])); const v2 = VERSIONS(), saved = LOCKED();
ok(!S.houseStale(LIVE) && saved.house[LIVE].hash === "b".repeat(64) && saved.house[LIVE].at === "2027-01-21" && saved.house[LIVE].heads.Camera === h1.Camera && !saved.house[LIVE].told, "맞춤(--house): 그 이름의 지문 · 날짜 · 절 지문을 지금 것으로 적음", JSON.stringify(saved.house[LIVE]));
ok(!/★/.test(row(v2, LIVE)) && /★/.test(row(v2, TRACK)) && !must(await guide("flux-3.1-video", "video")) && must(await guide("dreamina-seedance-2-5-260628", "video")), "맞춤(--house): 그 줄의 ★ 와 '꼭 읽기'만 풀리고 다른 줄은 그대로", `${row(v2, LIVE)}\n${row(v2, TRACK)}`);
await hush(() => S.markHouse([TRACK, WATCH])); S.setToday("2027-02-20"); S.checkHouse(); ok(!S.attention.length && !/★/.test(VERSIONS()), "맞춤(--house): 다 맞추면 ★ 설명까지 사라지고 다시 알리지 않음", S.attention.join("\n"));
const before = JSON.stringify(LOCKED()), was = process.exitCode; await hush(() => S.markHouse(["없는-이름", LIVE])); const c1 = process.exitCode, m1 = said.join("\n"); process.exitCode = 0; await hush(() => S.markHouse([])); const c2 = process.exitCode; process.exitCode = was;
ok(c1 === 1 && c2 === 1 && /모르는 이름: 없는-이름/.test(m1) && m1.includes(TRACK) && JSON.stringify(LOCKED()) === before, "맞춤(--house): 모르는 이름 · 빈 이름은 실패하고 아무것도 안 바꾸며 쓸 수 있는 이름을 알려 줌", m1);
ok(/^\s*if \(HOUSE\) return markHouse\(HOUSE\);/m.test(code.slice(code.indexOf("async function main()"), code.indexOf("async function main()") + 120)) && /args\.indexOf\("--house"\)/.test(code), "맞춤(--house): 받기 · 네트워크 일보다 먼저 갈라짐(글로 봄)");
reset(); S.checkHouse(); const orig = lock.skills[LIVE]; lock.skills[LIVE] = { ...orig, hash: "e".repeat(64), print: "e".repeat(64) }; S.checkHouse(); lock.skills[LIVE] = orig; S.checkHouse(); lock.skills[LIVE] = { ...orig, hash: "f".repeat(64), print: "f".repeat(64) }; S.checkHouse();
ok(alarm(LIVE).length === 2, "알림: 되돌아온 뒤 또 바뀌면 14일을 기다리지 않고 새로 알림", S.attention.join("\n"));

// 2-5) 받기 — 스킬
const skill = src.tracked.find((t) => t.skill === "happywan-pe-en"), STAGE = path.join(ROOT, "sync", ".staging");
const drop = () => { const d = path.join(STAGE, ".claude", "skills", skill.skill); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "SKILL.md"), `---\nname: ${skill.skill}\nversion: 3.1.0\n---\n\nWrite one shot.\n`); fs.writeFileSync(path.join(STAGE, "skills-lock.json"), JSON.stringify({ skills: { [skill.skill]: { wellKnownDigest: "sha" } } })); return { ok: true, out: "done" }; };
const clean = () => { fs.rmSync(STAGE, { recursive: true, force: true }); npxCalls = 0; };
clean(); npxReply = () => (npxCalls < 3 ? { ok: false, out: " \n" } : drop()); let got = {}; const lostIt = await throws(async () => { got = S.fetchSkill(skill); });
ok(npxCalls === 3 && got.version === "3.1.0" && /^[0-9a-f]{64}$/.test(got.hash || "") && got.digest === "sha", "받기: 말없이 죽으면 두 번까지 다시 받아 옴", `${npxCalls}번 · ${lostIt || JSON.stringify(got)}`);
clean(); npxReply = () => ({ ok: false, out: "" }); const quiet = await throws(async () => S.fetchSkill(skill)), n3 = npxCalls; clean(); npxReply = () => ({ ok: false, out: "npm ERR! 404 Not Found\n" }); const loud = await throws(async () => S.fetchSkill(skill)), n1 = npxCalls;
ok(n3 === 3 && /출력 없음/.test(quiet) && n1 === 1 && /404 Not Found/.test(loud), "받기: 세 번 다 말없이 죽으면 멈추고, 까닭을 말한 실패는 되풀이하지 않음", `${n3}번 ${quiet}\n${n1}번 ${loud}`);
clean(); npxReply = () => ({ ok: true, out: "No skills found" }); ok(/No skills found/.test(await throws(async () => S.fetchSkill(skill))) && npxCalls === 1, "받기: 끝났다고 해도 스킬 파일이 없으면 실패");

// 2-6) 받기 — 문서: 잠깐 깨진 쪽은 다시, 계속 깨지면 옛것을 지킴, 절 제목이 바뀌면 알림
const doc = { name: "시험-문서", vendor: "NewCo", url: "https://docs.example.com/guide.md", sections: ["Lighting", "Camera"], store: false }, LONG = "Say where the light comes from and what it touches. ".repeat(12), PAGE = `# Guide\n\n## Lighting\n\n${LONG}\n\n## Camera\n\n${LONG}\n`, HTML = `<!DOCTYPE html><html><body>${"Sign in ".repeat(200)}</body></html>`;
let turn = 0; web.set(doc.url, () => (++turn < 3 ? (turn === 1 ? new Error("fetch failed") : HTML) : PAGE)); reset(); const d1 = await hush(() => S.fetchDoc(doc));
ok(turn === 3 && d1.chars > 500 && Object.keys(d1.heads).includes("Lighting") && !S.attention.length, "문서: 한 번 끊기거나 웹 화면이 와도 다시 받아 옴", `${turn}번 · ${JSON.stringify(d1)}`);
web.set(doc.url, HTML); const broken = await throws(() => hush(() => S.fetchDoc({ ...doc, sections: undefined }))); web.set(doc.url, PAGE.replace("## Camera", "## Framing")); reset(); await hush(() => S.fetchDoc(doc));
ok(/웹 화면이 옴/.test(broken) && S.attention.some((a) => /절을 못 찾음: Camera\b/.test(a)), "문서: 계속 웹 화면이면 실패, 절 제목이 바뀌면 어느 절인지 알림", `${broken}\n${S.attention.join("\n")}`);

// 2-6b) 링크 주소만 바뀐 것은 공식이 바뀐 게 아니다(12/28 이슈 #25 — BytePlus 가 문서 안 링크의 # 뒤만 바꿔 네 쪽이 한꺼번에 알림이 왔다). 글이 바뀌면 그대로 알린다
{
  const LINKED = (hash, word = "warm") => `${PAGE}\n## Links\n\nSee [Text-to-video](https://docs.example.com/tutorial#${hash}) for ${word} light.\n`;
  const D = { ...doc, name: LIVE, sections: undefined }, W = { name: WATCH, vendor: "NewCo", urls: ["https://docs.example.com/w.md"], house: houseOf(WATCH), note: "맞춘다" }, keep = sources.watchFiles;
  const day = async (body) => { web.set(D.url, body); web.set(W.urls[0], body); const g = await hush(() => S.fetchDoc(D)); lock.skills[LIVE] = { ...lock.skills[LIVE], hash: g.hash, heads: g.heads, print: g.print }; await hush(() => S.watchFiles()); S.checkHouse(); return [alarm(LIVE).length, alarm(WATCH).length].join(); };
  reset(); sources.watchFiles = [W]; const first = await day(LINKED("9695d195")), h = [lock.skills[LIVE].hash, lock.watchFiles[WATCH].hash], moved = await day(LINKED("text-to-video"));
  ok(first === "0,0" && moved === "0,0" && h[0] !== lock.skills[LIVE].hash && h[1] !== lock.watchFiles[WATCH].hash && !S.houseStale(LIVE) && !S.houseStale(WATCH), "알림: 문서 안 링크 주소만 바뀌면 조용함(★ 도 없음)", `${first} → ${moved}\n${S.attention.join("\n")}`);
  const real = await day(LINKED("text-to-video", "cold")), a = alarm(LIVE)[0] || "";
  ok(real === "1,1" && S.houseStale(LIVE) && S.houseStale(WATCH) && /바뀐 절: Links( |$|\n)/.test(a), "알림: 링크가 바뀐 뒤에 글이 바뀌면 그 절만 짚어 알림", `${real}\n${a}`);
  // 옛 기록(글 지문이 없던 때) — 같은 글이면 조용히 글 지문을 채우고, 그다음 링크만 바뀌어도 조용
  reset(); await day(LINKED("9695d195")); for (const x of [lock.house[LIVE], lock.house[WATCH], lock.skills[LIVE], lock.watchFiles[WATCH]]) delete x.print; await day(LINKED("9695d195"));
  ok(lock.house[LIVE].print && lock.house[WATCH].print && (await day(LINKED("text-to-video"))) === "0,0", "알림: 글 지문이 없던 옛 기록도 저절로 채워짐", JSON.stringify([lock.house[LIVE], lock.house[WATCH]]));
  sources.watchFiles = keep;
}

// 2-7) 지문만 보는 글
const watch = { name: "시험-글", vendor: "NewCo", urls: ["https://docs.example.com/a.md", "https://docs.example.com/b.md"], house: "seedance-prompting#14", note: "14절을 맞춘다" }, keepW = sources.watchFiles;
reset(); sources.watchFiles = [watch]; web.set(watch.urls[0], PAGE); web.set(watch.urls[1], PAGE + "b"); await hush(() => S.watchFiles()); S.checkHouse(); const w0 = lock.watchFiles[watch.name]?.hash, calm = S.attention.length;
web.set(watch.urls[1], (PAGE + "b").replace(/\n/g, "\r\n")); await hush(() => S.watchFiles()); const crlf = lock.watchFiles[watch.name].hash === w0;
web.set(watch.urls[1], HTML); await hush(() => S.watchFiles()); const kept = lock.watchFiles[watch.name].hash === w0, said1 = S.attention.join("\n"); await hush(() => S.watchFiles()); const once = S.attention.length;
web.set(watch.urls[1], PAGE + "c"); S.attention.length = 0; await hush(() => S.watchFiles()); S.checkHouse();
ok(calm === 0 && crlf && kept && /시험-글/.test(said1) && /웹 화면/.test(said1) && once === 1 && !lock.failing[`지문:${watch.name}`], "지문: 줄바꿈 꼴만 달라지면 같은 글, 깨진 쪽은 지문을 안 바꾸고 한 번만 알림", `${calm} ${crlf} ${kept} ${once}\n${said1}`);
ok(S.attention.length === 1 && /references\/seedance-prompting\.md` 14절/.test(S.attention[0]) && S.attention[0].includes(watch.note) && S.attention[0].includes(watch.urls[0]), "지문: 원문이 바뀌면 고칠 사내 절 · 원문 주소 · 할 일이 나옴", S.attention.join("\n"));
sources.watchFiles = keepW;

// 2-8) 문서 목록(목차) — 새 쪽
const IDX = { vendor: "NewCo", url: "https://docs.example.com/llms.txt", match: "/video/" }, keepI = sources.index, item = (t, u) => `- [${t}](https://docs.example.com${u}): x`;
reset(); sources.index = [IDX]; web.set(IDX.url, [item("Text to video", "/video/t2v.md"), item("Billing", "/billing.md")].join("\n")); await hush(() => S.watchIndex()); const i0 = S.attention.length, li = clone(lock.index.NewCo || []);
web.set(IDX.url, [item("Text to video", "/video/t2v.md?v=2"), item("Lip sync", "/video/lipsync.md"), item("Refunds", "/refunds.md")].join("\n")); await hush(() => S.watchIndex()); const i1 = [...S.attention]; await hush(() => S.watchIndex());
ok(i0 === 0 && li.join() === "https://docs.example.com/video/t2v.md" && i1.length === 1 && /NewCo 문서\*\*에 새 쪽: Lip sync — https:\/\/docs\.example\.com\/video\/lipsync\.md/.test(i1[0]) && !/Refunds|Text to video/.test(i1[0]) && S.attention.length === 1, "목차: 처음은 적기만, 새로 생긴 맞는 쪽만 한 번 알림", `${i0} · ${li}\n${S.attention.join("\n")}`);
S.attention.length = 0; const full = clone(lock.index.NewCo); web.set(IDX.url, HTML); await hush(() => S.watchIndex()); await hush(() => S.watchIndex()); const i2 = [...S.attention], held = JSON.stringify(lock.index.NewCo) === JSON.stringify(full); web.set(IDX.url, [item("Text to video", "/video/t2v.md"), item("Lip sync", "/video/lipsync.md")].join("\n")); await hush(() => S.watchIndex());
ok(i2.length === 1 && /문서 목록\*\*을 못 읽음/.test(i2[0]) && held && !lock.failing["목차:NewCo"] && S.attention.length === 1, "목차: 목록이 비거나 웹 화면이면 한 번 알리고 적어 둔 목록은 지킴 · 돌아오면 조용히 풀림", `${i2.join("\n")}\n${held}`);
sources.index = keepI; const badRe = src.index.filter((w) => { try { return !w.match || !/^https:/.test(w.url) || !(lock0.index[w.vendor] || []).every((u) => new RegExp(w.match, "i").test(u)); } catch { return true; } }).map((w) => w.vendor);
ok(src.index.length > 5 && !badRe.length, "목차: 회사마다 적은 주소 · 무늬가 지금 적어 둔 목록과 맞음", badRe.join(", "));

// 2-9) 앱의 모델마다 공식 · 사내 절 · 추천표
reset(); S.attention.length = 0; await hush(() => S.checkGuides()); ok(Object.values(lock.apps).flatMap((a) => a.models).length > 30 && !S.attention.length, "앱 모델: 지금 두 앱의 모든 모델에 공식 · 사내 절 · 추천표가 있음", S.attention.join("\n"));
const apps = clone(lock.apps); lock.apps.seedance.models.push("newco-video-1", "dreamina-seedance-2-5-ultra-270101"); await hush(() => S.checkGuides()); const n9 = [...S.attention]; await hush(() => S.checkGuides()); const again9 = S.attention.length; lock.apps = apps; await hush(() => S.checkGuides());
ok(n9.length === 2 && /newco-video-1\*\* 에 없음: 공식 가이드\(sources\.json\) · 사내 절\(house\) · 추천표\(models\.json\)/.test(n9[0]) && /ultra-270101\*\* 에 없음: 추천표\(models\.json\) —/.test(n9[1]) && again9 === 2 && !Object.keys(lock.failing).some((k) => /^모델:/.test(k)), "앱 모델: 새 회사 · 새 모델은 무엇이 비었는지 한 번 알리고, 앱에서 빠지면 풀림", n9.join("\n"));

// ------------------------------------------------------------------ 3) 문서 뽑기 도우미 · 커넥터
const D = await import(pathToFileURL(path.join(ROOT, "connector", "docs.js")).href);
ok(D.missingSections("## 1. Lighting basics\n\nx\n\n## Camera\n\ny\n", ["Lighting", "Camera", "Audio"]).join() === "Audio" && !D.missingSections(PAGE, undefined).length && D.missingSections("### Camera\n", ["Camera"]).length === 1, "문서: 없어진 절만 짚음(번호가 붙거나 제목이 길어져도 같은 절)");
ok(/웹 화면/.test(D.brokenDoc(HTML)) && /웹 화면/.test(D.brokenDoc(`\n <html lang="en">${LONG}`)) && /3자뿐/.test(D.brokenDoc(" abc ")) && D.brokenDoc(PAGE) === "" && D.brokenDoc(`# Tags\n\nUse <html> as text. ${LONG}`) === "", "문서: 웹 화면 · 너무 짧은 글은 깨진 것, 멀쩡한 글은 통과");
const M = await import(pathToFileURL(path.join(ROOT, "connector", "mcp.js")).href), BASE = "https://repo.example.com", flux = src.docs.find((d) => d.name === LIVE);
for (const f of ["sync/official.lock.json", "sync/sources.json"]) web.set(`${BASE}/${f}`, read(REPO, f));
const ask = async (topic) => { const r = await M.mcpHandler.fetch(new Request("https://mcp.example.com/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "freewill_guide", arguments: { topic } } }) }), { REPO_RAW: BASE }, { props: {}, waitUntil() {} }); const o = (await r.json()).result || {}; return { bad: o.isError === true, text: (o.content || []).map((c) => c.text).join("\n") }; };
const good = `# Text to video\n\n${(flux.sections || ["Guide"]).map((s) => `## ${s}\n\n${LONG}\n`).join("\n")}`;
web.set(flux.url, good); const r1 = await ask(`official:${LIVE}`); web.set(flux.url, HTML); const r2 = await ask(`official:${LIVE}`); web.set(flux.url, "# Moved\n\nSee the new page.\n"); const r3 = await ask(`official:${LIVE}`); web.set(flux.url, 404); const r4 = await ask(`official:${LIVE}`);
const muse = src.docs.find((d) => d.name === "muse-video"); web.set(muse.url, HTML); const r5 = await ask("official:muse-video");
ok(!r1.bad && r1.text.includes("what it touches") && r1.text.includes(flux.url), "커넥터: 멀쩡한 원문은 어디서 받았는지 적고 내려줌", r1.text.slice(0, 600));
ok([r2, r3, r5].every((r) => r.bad && /못 뽑음\((?:문서 대신 웹 화면이 옴|뽑은 내용이 \d+자뿐)\) — 사내 쓰는 법의 그 모델 절로/.test(r.text) && !/Sign in|See the new page/.test(r.text)) && /웹 화면이 옴/.test(r5.text), "커넥터: 원문이 웹 화면 · 빈 쪽이면 깨진 글 대신 사내 절로 쓰라고 답함", [r2, r3, r5].map((r) => r.text.slice(0, 400)).join("\n"));
ok(r4.bad && /문서를 못 받음 \(404\)/.test(r4.text) && r4.text.includes(flux.url), "커넥터: 원문 주소가 사라지면(404) 지어내지 않고 못 받았다고 답함", r4.text.slice(0, 400));

// ------------------------------------------------------------------ 4) 앱 표 — 개인판 전용 모델
const A = await import(pathToFileURL(path.join(ROOT, "sync", "app-tables.js")).href);
const RULES = "const a = m?.imgMax ?? 9;\nconst b = m?.vidMax ?? 3;\nconst c = m?.audMax ?? 3;\nconst d = p === 'gemini' ? [3, 10] : [4, 15];\nif (p === 'gemini') return ['720p'];\nif (model.includes('fast') || model.includes('mini')) return ['480p', '720p'];\nreturn ['480p', '720p', '1080p', '4k'];\n";
const TS = `const OWN = { provider: 'sandai', atlasOnly: true, res: ['1080p'], dur: [5, 30] };\n${RULES}export const MODELS: M[] = [\n  { id: 'magi-2', name: 'MAGI-2', ...OWN, notes: ['[Image 1] 처럼'] },\n  { id: 'solo-1', name: 'Solo', provider: 'solo', atlasOnly: true },\n  { id: 'old-1', name: 'Old', provider: 'byteplus', retired: true },\n  { id: 'newco-video-1', name: 'NewCo', provider: 'newco', res: ['1080p'], dur: [5, 20], imgMax: 4, atlasOnly: false },\n  { id: 'dreamina-seedance-2-5-260628', name: 'Seedance 2.5', provider: 'byteplus', guide: 'sd25-pe', notes: ['초안이 기본'] },\n];\n`;
let app = []; const appErr = await throws(async () => { app = A.readSeedance(TS); });
ok(app.map((m) => m.id).join() === "newco-video-1,dreamina-seedance-2-5-260628" && app[0].dur.join() === "5,20" && app[0].img === 4 && app[1].img === 9, "앱 표: 개인판 전용(atlasOnly — 펼친 값에 들어 있어도) · 물러난 모델은 빠지고 새 회사는 들어감", appErr || JSON.stringify(app));
ok(/기본값 규칙이 바뀜\(1곳\)/.test(await throws(async () => A.readSeedance(TS.replace("?? 9;", "?? 12;")))) && /MODELS/.test(await throws(async () => A.readSeedance(RULES))), "앱 표: 앱의 기본값 규칙이 바뀌거나 목록이 없으면 틀린 표 대신 실패");
ok(!Object.values(lock0.apps).flatMap((a) => a.models).includes("magi-2") && !models["magi-2"] && !read(REPO, SKILL, "references", "app-rules.md").includes("`magi-2`"), "앱 표: 지금 기록 · 추천표 · 앱 규칙에 개인판 전용 모델이 없음");
ok(!hits.some((u) => !/^https:\/\/(?:docs|repo)\.example\.com\//.test(u) && ![flux.url, muse.url].includes(u)), "바깥으로 나간 요청 0건(모두 가짜 답)", hits.join("\n"));

console.log(out.join("\n")); const bad = out.filter((l) => l.startsWith("✗")).length; console.log(`\n${out.length - bad} / ${out.length}`); process.exitCode = bad ? 1 : 0;
