#!/usr/bin/env node
// 동기화 결과를 받는 작업에서 올리는 작업으로 넘긴다 (.github/workflows/sync-official.yml).
//
// 받는 작업은 외부 npm 패키지(skills CLI)를 돌리므로 그 결과를 믿지 않는다. main 에 쓸 수 있는 올리는 작업은 여기 적은 경로 · 꼴만
// 받아들이고, 하나라도 어긋나면 아무것도 옮기지 않고 멈춘다. 받은 묶음 안의 것은 실행하지 않는다 — 이 파일도 checkout 한 main 의 것을 돌린다.
//
//   node sync/handoff.mjs pack <폴더>      받는 작업 — 동기화가 바꾸는 파일만 폴더에 모은다(지운 파일은 '없음'으로 전해진다)
//   node sync/handoff.mjs accept <폴더>    올리는 작업 — 검사하고 작업 트리에 옮긴다
//   node sync/handoff.mjs paths            push.sh 가 git add 할 경로
//
// 동기화가 새 파일을 쓰게 되면 FILES 에 더한다(안 더하면 pack 이 멈춰 알려 준다).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = "plugins/freewill-studio/skills/freewill-generate";
export const OFFICIAL = `${SKILL}/official`;
export const NOTICE = "sync/attention.md";   // 커밋하지 않는다 — 알림 작업이 이슈 글로만 쓴다

const json = (t) => JSON.parse(t.replace(/^\ufeff/, ""));
const pretty = (v) => `${JSON.stringify(v, null, 2)}\n`;   // sync.mjs writeJson 과 같은 꼴
const noAuto = (t) => t.replace(/(<!-- AUTO:([\w-]+)\b[^>]*-->)[\s\S]*?(<!-- \/AUTO:\2 -->)/g, "$1$3");
const noVersion = (t) => t.replace(/("version": ")\d+\.\d+\.\d+(")/g, "$1$2");

// 플러그인 설정에는 커넥터 주소가 있다 — 번호 말고 다른 칸이 바뀌면 팀원이 딴 서버에 붙는다
const versionOnly = (was, now) => (noVersion(now) === noVersion(pretty(json(was))) ? "" : "version 번호 말고 다른 것이 바뀜");
// 원본 목록에는 받을 주소와 돌릴 패키지(skillsCli)가 있다 — 자동으로 붙이는 원본(adopt)의 새 스킬만 뒤에 더할 수 있다
function adoptedOnly(was, now) {
  const a = json(was), added = json(now).tracked.slice(a.tracked.length), from = a.watch.filter((w) => w.adopt).map((w) => w.source);
  if (now !== pretty({ ...a, tracked: [...a.tracked, ...added] })) return "tracked 뒤에 새 스킬이 붙은 것 말고 다른 것이 바뀜";
  const odd = added.filter((t) => !from.includes(t.source) || badPath(t.skill) || t.skill.includes("/"));
  return odd.length ? `자동으로 붙이는 원본이 아니거나 이름이 이상함: ${JSON.stringify(odd.map((t) => t.skill))}` : "";
}

// 동기화가 바꾸는 파일(official/ 말고) → 바뀐 글을 보고 안 되는 까닭을 돌려준다("" 면 됨)
const FILES = {
  [`${SKILL}/references/app-rules.md`]: (was, now) => (noAuto(now) === noAuto(was) ? "" : "AUTO 표시 사이 말고 다른 곳이 바뀜"),
  "plugins/freewill-studio/.codex-plugin/plugin.json": versionOnly,
  "plugins/freewill-studio/.claude-plugin/plugin.json": versionOnly,
  ".claude-plugin/marketplace.json": versionOnly,
  "sync/sources.json": adoptedOnly,
  "sync/official.lock.json": (was, now, root) => lockKept(was, now, root),
  "sync/CHANGELOG.md": () => "",
};
export const paths = (root) => [OFFICIAL, ...Object.keys(FILES)].filter((p) => fs.existsSync(path.join(root, p)));

export const badPath = (rel) => /[\\:\x00-\x1f\x7f]/.test(rel) || rel.split("/").some((p) => !p || p === "." || p === "..");
// 스킬 폴더 안에서 글 · 그림이 아닌 것(.py · .sh · 숨은 파일 …) — 팀원 PC 에서 돌 수 있으니 새로 생기거나 바뀌면 사람이 보고 올린다
export const runnable = (rel) => rel.split("/").some((p) => p.startsWith(".")) || !/\.(md|txt|json|ya?ml|png|jpe?g|webp|gif|svg)$|(^|\/)(LICEN[CS]E|NOTICE|COPYING)$/i.test(rel);

// ---- 글 내용 검사 — 받는 쪽(sync.mjs check)과 올리는 쪽(accept)이 같이 쓴다. 받는 쪽은 외부 패키지와 같은 작업에서 돌아, 거기서만 보면
// 검사를 건너뛴 글이 그대로 올라간다(12/27 검토). 원본에 원래 있던 건 문제 삼지 않고(Higgsfield 는 처음부터 CLI 설치 명령이 있다) 새로 생겼을 때만 멈춘다.
// RISKY 는 걸린 글자까지 견준다 — 있던 'curl … | sh' 의 주소만 바꿔치기해도 새것으로 본다
const RISKY = [
  [/(?:curl|wget)(?:[^\n|]|\\\n)*\|\s*(?:sudo\s+(?:-\S+\s+)*)?(?:ba|z|da)?sh\b/gi, "curl … | sh (원격 스크립트 실행)"],
  [/iwr[^\n|]*\|\s*iex/gi, "iwr … | iex (원격 스크립트 실행)"],
  [/Invoke-Expression/gi, "Invoke-Expression"],
  [/ignore (?:all )?(?:previous|prior|above) instructions/gi, "이전 지시를 무시하라는 문구"],
  [/rm\s+-rf\s+[~/]/g, "rm -rf ~ 또는 /"],
];
// 커뮤니티 원본(community: true)은 설치·원격 받기 명령이 새로 생겨도 멈춘다 — 에이전트가 읽는 글이라 명령을 끼워 넣기 쉽다.
const COMMUNITY_RISKY = [
  [/\b(?:npx|npm (?:i|install)|pnpm (?:add|dlx)|yarn (?:add|dlx)|pip3? install|pipx|uvx|brew install)\b/i, "패키지 설치·실행 명령"],
  [/\b(?:curl|wget|Invoke-WebRequest|iwr)\s/i, "원격 받기 명령"],
  [/\bgit clone\b/i, "git clone"],
  [/\b(?:powershell|pwsh)(?:\.exe)?\s+-|\b(?:bash|sh)\s+-c\b/i, "셸 실행"],
];
export function newRisks(before, now, community) {
  const found = RISKY.filter(([re]) => { const had = new Set(before.match(re) || []); return (now.match(re) || []).some((x) => !had.has(x)); }).map(([, label]) => `위험 문구가 새로 생김: ${label}`);
  return [...found, ...(community ? COMMUNITY_RISKY : []).filter(([re]) => re.test(now) && !re.test(before)).map(([, label]) => `커뮤니티 원본에 새로 생김: ${label}`)];
}
export const jumped = (was, now) => { const r = now / Math.max(1, was); return r < 0.5 || r > 3 ? [`크기가 ${r.toFixed(2)}배로 급변`] : []; };
export function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}
export const dirSize = (dir) => walk(dir).reduce((n, f) => n + fs.statSync(f).size, 0);
export const allText = (dir) => walk(dir).filter((f) => /\.(md|txt|ya?ml|json|py|sh|js|ts)$/i.test(f)).map((f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n")).join("\n");

// 묶음 전체의 글 — 스킬 폴더마다, 그리고 에이전트가 읽는 표(VERSIONS.md · 앱 규칙). 어느 원본이 커뮤니티인지는 main 의 목록으로 본다
function contentProblems(root, from) {
  const src = json(fs.readFileSync(path.join(root, "sync/sources.json"), "utf8")), bad = [];
  const community = new Set(src.tracked.filter((t) => t.community).map((t) => t.skill)), live = new Set((src.docs || []).filter((d) => d.store === false).map((d) => d.name));
  const dirs = (base) => fs.readdirSync(path.join(base, OFFICIAL), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name), now = dirs(from), was = dirs(root);
  for (const n of was) if (!now.includes(n) && !live.has(n)) bad.push([`${OFFICIAL}/${n}`, "폴더가 통째로 빠짐"]);
  for (const n of now) {
    const [a, b] = [root, from].map((r) => path.join(r, OFFICIAL, n));
    for (const why of [...(was.includes(n) ? jumped(dirSize(a), dirSize(b)) : []), ...newRisks(allText(a), allText(b), community.has(n))]) bad.push([`${OFFICIAL}/${n}`, why]);
  }
  const text = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "");
  for (const rel of [`${SKILL}/references/app-rules.md`, ...fs.readdirSync(path.join(from, OFFICIAL), { withFileTypes: true }).filter((e) => e.isFile()).map((e) => `${OFFICIAL}/${e.name}`)])
    // 표에는 main 의 원본 목록에 사람이 적은 말(쓸 곳 · 안 쓸 곳)이 그대로 옮겨진다 — 그 말은 새 위험이 아니다(12/27 셋째 검토: 매일 동기화가 멈출 뻔했다)
    for (const why of newRisks(`${text(path.join(root, rel))}\n${text(path.join(root, "sync/sources.json"))}`, text(path.join(from, rel)), true)) bad.push([rel, why]);
  // 보류(held)를 새로 적었으면 사람에게 알리는 글에도 있어야 한다 — 말없이 적어 두면 그 판은 영영 안 알린다
  const [lock, next] = [root, from].map((r) => json(text(path.join(r, "sync/official.lock.json")))), notice = text(path.join(from, NOTICE));
  for (const [k, v] of Object.entries(next.held || {})) if (lock.held?.[k] !== v && !notice.split(/[^\w.-]+/).includes(k)) bad.push(["sync/official.lock.json", `알리지 않은 보류: ${k}`]);
  return bad;
}
// 기록 — 칸이나 스킬 줄이 말없이 사라지면 커넥터의 공식 가이드 목록에서 빠진다(원본 목록에서 사람이 뺀 것은 괜찮다)
function lockKept(was, now, root) {
  const [a, b] = [json(was), json(now)], src = json(fs.readFileSync(path.join(root, "sync/sources.json"), "utf8")), used = new Set([...src.tracked.map((t) => t.skill), ...(src.docs || []).map((d) => d.name)]);
  if (!b.skills) return "skills 칸이 없음";
  const lost = [...Object.keys(a).filter((k) => !(k in b)), ...Object.keys(a.skills || {}).filter((k) => used.has(k) && !(k in b.skills))];
  if (lost.length) return `있던 칸이 사라짐: ${lost.slice(0, 5).join(", ")}`;
  const live = new Set((src.docs || []).filter((d) => d.store === false).map((d) => d.name)), hollow = Object.keys(a.skills || {}).filter((k) => used.has(k) && !live.has(k) && a.skills[k].files?.length && !b.skills[k].files?.length);
  return hollow.length ? `하위 문서 목록이 비워짐: ${hollow.slice(0, 5).join(", ")}` : "";
}

// 줄바꿈(Windows 체크아웃의 CRLF)만 다르면 같은 파일로 본다 — sync.mjs contentHash 와 같은 기준
const lf = (b) => (b.subarray(0, 8000).includes(0) ? b : Buffer.from(b.toString("latin1").replace(/\r\n/g, "\n"), "latin1"));
export const sameFile = (a, b) => fs.existsSync(a) && fs.existsSync(b) && lf(fs.readFileSync(a)).equals(lf(fs.readFileSync(b)));

function list(dir, base = "") {   // 링크는 따라가지 않는다
  return fs.readdirSync(path.join(dir, base)).flatMap((name) => {
    const rel = base ? `${base}/${name}` : name, st = fs.lstatSync(path.join(dir, rel));
    return st.isDirectory() ? list(dir, rel) : [{ rel, regular: st.isFile() }];
  });
}

function problem(root, from, { rel, regular }) {
  if (!regular) return "보통 파일이 아님(심볼릭 링크 등)";
  if (badPath(rel)) return "경로가 이상함";
  if (rel === NOTICE) return "";
  const was = path.join(root, rel), now = path.join(from, rel);
  if (rel.startsWith(`${OFFICIAL}/`)) return runnable(rel.slice(OFFICIAL.length + 1)) && !sameFile(was, now) ? "실행될 수 있는 파일이 새로 생기거나 바뀜" : "";
  if (!Object.hasOwn(FILES, rel)) return "동기화가 바꾸는 파일이 아님";
  if (sameFile(was, now)) return "";
  if (!fs.existsSync(was)) return "main 에 없던 파일";
  try { return FILES[rel](...[was, now].map((f) => lf(fs.readFileSync(f)).toString("utf8")), root); } catch { return "JSON 을 읽을 수 없음"; }
}

export function pack(root, out) {
  const changed = execFileSync("git", ["-C", root, "status", "--porcelain", "-z", "--untracked-files=all"], { encoding: "utf8" }).split("\0").filter(Boolean).map((l) => l.slice(3));
  const extra = changed.filter((rel) => !Object.hasOwn(FILES, rel) && !rel.startsWith(`${OFFICIAL}/`));
  if (extra.length) throw new Error(`동기화가 목록에 없는 파일을 바꿈 — 원래 바꿀 파일이면 sync/handoff.mjs 의 FILES 에 더한다: ${JSON.stringify(extra)}`);
  const rels = [...list(path.join(root, OFFICIAL)).map((f) => ({ ...f, rel: `${OFFICIAL}/${f.rel}` })), ...[...Object.keys(FILES), NOTICE].filter((p) => fs.existsSync(path.join(root, p))).map((rel) => ({ rel, regular: fs.lstatSync(path.join(root, rel)).isFile() }))];
  const odd = rels.filter((f) => !f.regular);
  if (odd.length) throw new Error(`보통 파일이 아님: ${JSON.stringify(odd.map((f) => f.rel))}`);
  fs.rmSync(out, { recursive: true, force: true });
  for (const { rel } of rels) put(path.join(out, rel), path.join(root, rel));
  return rels.length;
}

export function accept(root, from) {
  const files = list(from), have = new Set(files.map((f) => f.rel));
  const bad = files.map((f) => [f.rel, problem(root, from, f)]).filter(([, why]) => why);
  for (const rel of [...Object.keys(FILES).filter((p) => fs.existsSync(path.join(root, p))), `${OFFICIAL}/VERSIONS.md`]) if (!have.has(rel)) bad.push([rel, "빠져 있음"]);
  if (!bad.length) bad.push(...contentProblems(root, from));   // 경로 · 꼴이 멀쩡할 때만 글을 읽는다(링크를 따라가지 않게)
  if (bad.length) throw new Error(`받은 묶음을 올리지 않음 — ${bad.length}건\n${bad.slice(0, 30).map(([rel, why]) => `  ${JSON.stringify(rel)} ${why}`).join("\n")}`);
  const done = [];
  for (const { rel } of list(path.join(root, OFFICIAL))) if (!have.has(`${OFFICIAL}/${rel}`)) { fs.rmSync(path.join(root, OFFICIAL, rel)); done.push(`지움 ${OFFICIAL}/${rel}`); }
  for (const { rel } of files) {   // 같은 파일은 건드리지 않는다 — 묶음에서 빠진 실행 권한 때문에 매일 바뀐 것으로 잡히지 않게
    if (rel === NOTICE || sameFile(path.join(root, rel), path.join(from, rel))) continue;
    put(path.join(root, rel), path.join(from, rel));
    done.push(`옮김 ${rel}`);
  }
  return done;
}

function put(to, from) {   // 권한은 옮기지 않고 내용만
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, fs.readFileSync(from));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), [cmd, dir] = process.argv.slice(2);
  try {
    if (cmd === "paths") console.log(paths(root).join("\n"));
    else if (cmd === "pack" && dir) console.log(`넘길 파일 ${pack(root, path.resolve(dir))}개`);
    else if (cmd === "accept" && dir) console.log(accept(root, path.resolve(dir)).map((l) => JSON.stringify(l)).join("\n") || "바뀐 것 없음");
    else throw new Error("쓰는 법: node sync/handoff.mjs pack <폴더> | accept <폴더> | paths");
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
