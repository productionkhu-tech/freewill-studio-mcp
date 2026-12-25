// 지침의 표가 낡지 않았는가(요구 R38 · R39) — 네트워크 없이, 파일만 읽는다.
//   node tools/guide-tables-test.mjs
// 찾아보기 표(하려는 일 → 모델 · 첫 문장 · 볼 절)와 '읽을 곳' 표(모델 → 절 · 부분 번호)는 손으로 적은 것이라, 절을 옮기거나 글이 길어지면 조용히 틀린다. 그때 여기서 걸린다.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const out = []; const ok = (c, name, why = "") => out.push(`${c ? "✓" : "✗"} ${name}${c ? "" : `\n    ${String(why).slice(0, 3000).replace(/\n/g, "\n    ")}`}`);
const ref = (n) => read(GEN, "references", `${n}.md`);
const video = ref("seedance-prompting"), image = ref("image-prompting"), quality = ref("seedance-quality"), rules = ref("app-rules"), assets = ref("assets");
const models = JSON.parse(read(GEN, "models.json")).models;

const heads = (d) => new Set([...d.matchAll(/^## (\d+)\./gm)].map((m) => +m[1]));
const section = (d, n) => { const a = d.search(new RegExp(`^## ${n}\\.`, "m")); if (a < 0) return ""; const e = d.slice(a + 4).search(/^## /m); return e < 0 ? d.slice(a) : d.slice(a, a + 4 + e); };
const cells = (row) => row.replace(/^\||\|\s*$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());
const tableAfter = (d, mark) => { const i = d.indexOf(mark); if (i < 0) return []; const ls = d.slice(i).split("\n"); const s = ls.findIndex((l) => l.startsWith("|")); const e = ls.findIndex((l, k) => k > s && !l.startsWith("|")); return s < 0 ? [] : ls.slice(s + 2, e).map(cells); };

// ------------------------------------------------------------------ 1) 영상 찾아보기 표
const vt = tableAfter(video, "**찾아보기 — 하려는 일로 찾는다.**"), vh = heads(video), qh = heads(quality), s8 = section(video, 8);
const badRef = (where) => { // '8-4 ① · 13 ⑤ · quality 3 · 2절 · app-rules' 를 하나씩 확인
  const bad = []; let last = null;
  for (const t of where.split(/\s*·\s*/)) {
    let m;
    if (t === "—" || t === "") continue;
    if (/^app-rules$/.test(t)) { if (!rules) bad.push(t); continue; }
    if ((m = t.match(/^quality (\d+)$/))) { if (!qh.has(+m[1])) bad.push(t); continue; }
    if ((m = t.match(/^8-(\d+)(?:\s*([①-⑳]))?$/))) { last = s8.slice(Math.max(0, s8.indexOf(`**8-${m[1]}.`))).split(/\n\*\*8-\d+\. /)[0]; if (!s8.includes(`**8-${m[1]}.`) || (m[2] && !last.includes(`**${m[2]}`))) bad.push(t); continue; }
    if ((m = t.match(/^(\d+)(?:절)?(?:\s*([①-⑳]))?$/))) { const s = section(video, +m[1]); if (!vh.has(+m[1]) || (m[2] && !s.includes(`**${m[2]}`))) bad.push(t); continue; }
    bad.push(`읽을 수 없는 자리: ${t}`);
  }
  return bad;
};
const bad1 = vt.flatMap((r) => badRef(r[4] || "").map((b) => `${r[0]} → ${b}`));
ok(vt.length >= 40 && vt.every((r) => r.length === 5) && !bad1.length, "영상 찾아보기 표: 하려는 일 40줄 넘게, 가리키는 절이 모두 실제로 있음", bad1.join("\n") || `${vt.length}줄 · 칸 수 ${[...new Set(vt.map((r) => r.length))]}`);

// 첫 문장이 본문에도 있는가 — 표만 남고 본문이 바뀌면 에이전트가 옛 문장을 쓴다. 앞 네 낱말이 표 밖 어딘가에 있으면 된다
const at0 = video.indexOf("**찾아보기 — 하려는 일로"), at1 = video.indexOf("**8-1. ", at0), outside = (video.slice(0, at0) + video.slice(at1) + quality).toLowerCase();
const key = (s) => s.replace(/…/g, "").trim().split(/\s+/).slice(0, 4).join(" ").toLowerCase().replace(/[.:,;]+$/, "");
const lost = vt.flatMap((r) => [...(r[3] || "").matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((s) => s.split(/\s+/).length >= 3 && !outside.includes(key(s))).map((s) => `${r[0]}: ${s}`));
ok(!lost.length, "영상 찾아보기 표: 첫 문장이 본문 예문과 이어짐(표에만 남은 옛 문장이 없음)", lost.join("\n"));

// ------------------------------------------------------------------ 2) 이미지 찾아보기 표
const it = tableAfter(image, "### 찾아보기 — 하려는 일"), ih = heads(image);
const bad2 = it.flatMap((r) => { const g = (r.at(-1).match(/\(([^()]*)\)\s*$/) || [])[1] || ""; return g.split(/\s*·\s*/).filter(Boolean).filter((t) => /^\d+$/.test(t) ? !ih.has(+t) : /^assets$/.test(t) ? !assets : false).map((t) => `${r[0]} → ${t}`); });
ok(it.length >= 25 && !bad2.length, "이미지 찾아보기 표: 가리키는 절이 모두 실제로 있음", bad2.join("\n") || `${it.length}줄`);

// ------------------------------------------------------------------ 3) '읽을 곳' 표 — 부분 번호가 커넥터가 실제로 자르는 자리와 같은가
const PART = +read(REPO, "connector", "mcp.js").match(/const PART_CHARS = (\d+)/)[1];
const partsAt = (d) => { const at = {}; let buf = "", part = 1, cur = 0; for (const l of d.split("\n")) { if (buf.length + l.length + 1 > PART && buf) { part++; buf = ""; } buf += (buf ? "\n" : "") + l; const m = l.match(/^## (\d+)\./); if (m) cur = +m[1]; (at[cur] ??= new Set()).add(part); } return at; };
const nums = (s) => { const n = new Set(); for (const m of s.matchAll(/(\d+)\s*~\s*(\d+)|(\d+)/g)) { if (m[1]) for (let i = +m[1]; i <= +m[2]; i++) n.add(i); else n.add(+m[3]); } return n; };
const reading = (d, always) => tableAfter(d, "**읽을 곳").map(([who, secs, parts]) => { const s = nums(secs.replace(/\([^)]*\)/g, "")), p = nums(parts), at = partsAt(d), need = new Set([...s, ...always].flatMap((n) => [...(at[n] || [])])); return { who, secs: s, p, need, bad: [...s].filter((n) => !at[n]) }; });
const rv = reading(video, []), ri = reading(image, []);
const same = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
const wrong = [...rv, ...ri].filter((r) => r.bad.length || !same(r.p, r.need)).map((r) => `${r.who}: 표 ${[...r.p].join("·")} / 실제 ${[...r.need].sort().join("·")}${r.bad.length ? ` · 없는 절 ${r.bad}` : ""}`);
ok(rv.length >= 8 && ri.length >= 7 && !wrong.length, "읽을 곳 표: 부분 번호가 커넥터가 자르는 자리와 같음(글이 길어져 밀리면 여기서 걸린다)", wrong.join("\n") || `영상 ${rv.length}줄 · 이미지 ${ri.length}줄`);
ok(ih.size > 10 && [1, 2, 3, 4, 5, 6, 7, 8, 9].every((n) => [...partsAt(image)[n]].every((p) => p === 1)), "읽을 곳 표: 이미지 1~9절(늘 읽는 곳)은 모두 부분 1 에 있음", JSON.stringify(Object.fromEntries(Object.entries(partsAt(image)).map(([k, v]) => [k, [...v]]))));

// 추천표의 모든 모델이 제 절을 '읽을 곳' 에서 찾을 수 있는가
const logic = read(REPO, "board-app", "board", "logic.mjs"), gs = logic.match(/^(?:export )?const GUIDE_SECTIONS = [\s\S]*?\n\};|^(?:export )?const GUIDE_SECTIONS = [\s\S]*?\];/m)?.[0] || "";
const WHO = [[/^dreamina-seedance-2-6/, /2\.6/], [/^dreamina-seedance/, /2\.5 .*2\.0/], [/^happywan/, /해피완/], [/^MiniMax/, /MiniMax/], [/^kling/, /클링/], [/^flux-3(\.1)?-video/, /FLUX 비디오/], [/^muse-video/, /Muse 비디오/], [/omni/, /Omni/],
  [/^seedream/, /Seedream/], [/^flux.*image/, /^FLUX$/], [/^recraft/, /Recraft/], [/^ideogram/, /Ideogram/], [/^muse-image/, /^Muse$/], [/^gpt-image/, /GPT/], [/^gemini/, /Nano Banana/]];
const noRow = Object.entries(models).filter(([id, m]) => { const w = WHO.find(([re]) => re.test(id)); return !w || !(m.kind === "video" ? rv : ri).some((r) => w[1].test(r.who)); }).map(([id]) => id);
ok(gs && !noRow.length, "읽을 곳 표: 추천표의 모든 모델이 제 줄을 가짐", noRow.join(", ") || "GUIDE_SECTIONS 를 못 찾음");

// ------------------------------------------------------------------ 4) '앱에 없다' 는 말이 지금 앱 표와 맞는가
const auto = rules.match(/<!-- AUTO:seedance-models[\s\S]*?<!-- \/AUTO:seedance-models -->/)?.[0] || "";
const absent = /앱에 없다|아직 못 고른다|앱 목록에 없/;
const stale = Object.entries(models).filter(([, m]) => m.kind === "video").flatMap(([id, m]) => { const inApp = auto.includes(`\`${id}\``), says = /^(앱에 없다|앱에서 아직 못 고른다)/.test(m.summary) || /앱에 없다/.test(m.summary); return inApp && says ? [`${id}: 앱 표에 있는데 '앱에 없다' 고 적혀 있다`] : !inApp && !absent.test(m.summary) ? [`${id}: 앱 표에 없는데 그 말이 없다`] : []; });
ok(auto.length > 500 && !stale.length, "추천표: '앱에 없다' 는 말이 지금 앱 모델 표와 맞음(앱에 들어오면 고치라고 걸린다)", stale.join("\n") || "AUTO 표를 못 읽음");
ok(!/magi-2/i.test(auto + video + JSON.stringify(models)), "개인판 전용 모델(magi-2)은 회사판 표 · 지침 · 추천표에 없음");

// ------------------------------------------------------------------ 5) 넣는 파일 — 앱이 안 받는 형식을 된다고 적지 않는다
const heic = [["seedance-prompting", video], ["image-prompting", image], ["app-rules", rules]].flatMap(([n, d]) => d.split("\n").filter((l) => /HEIC/.test(l) && !/안 받|않는다|바꿔|JPG 나 PNG 로|JPG · PNG 로|거절|못 읽/.test(l)).map((l) => `${n}: ${l.slice(0, 160)}`));
ok(/\| HEIC/.test(rules) && !heic.length, "넣는 파일: HEIC 는 어디서나 '안 받는다 · 바꿔 넣는다' 로 적혀 있음", heic.join("\n") || "app-rules 에 넣는 파일 표가 없음");
const keys = ["ratio", "duration", "generate_audio", "return_last_frame", "output_format", "audio_mode", "multi_shot", "dynamic_range", "draft", "resolution"].filter((k) => !new RegExp(`^\\| [^|]*\`${k}\``, "m").test(rules));
ok(!keys.length, "설정 키 표: 앱이 받는 칸이 모두 적혀 있음", keys.join(", "));

console.log(out.join("\n"));
const pass = out.filter((x) => x.startsWith("✓")).length;
console.log(`${pass} / ${out.length}`);
process.exit(pass === out.length ? 0 : 1);
