// 공개 저장소에 새면 안 되는 것이 없는지(12/27) — 실제 과금 코드 꼴 · 사무실 인원 · 키 꼴. 예시에는 가짜 이름(A팀 · [00P00])만 쓴다.
//   node tools/public-repo-test.mjs
// 고객사 · 프로젝트 이름 자체는 여기 적을 수 없으니(적으면 그게 새는 것) 꼴로만 본다 — 이름은 사람이 본다. 걸려도 찾은 글은 찍지 않고 자리만 알린다(로그도 공개).
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RULES = [
  ["과금: 실제 과금 코드 꼴이 없음(예시는 [00P00])", /\[(?!00P00\])\d{2}[A-Z]\d{2}\]/],
  ["사무실: 인원수가 없음", /사무실\s*(?:사람\s*)?\d+\s*명/],
  ["키: API 키 · 토큰 꼴이 없음", /AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|gh[pousr]_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{40}|sk-(?:ant-|proj-)?[0-9A-Za-z_-]{32}|-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
const find = (re, text) => text.split("\n").flatMap((l, i) => (re.test(l) ? [i + 1] : []));
// 꼴을 잡는지부터 — 정규식이 틀려 늘 통과하는 일이 없게(글자를 이어 붙여 이 파일은 안 걸린다)
const bait = ["과금 [" + "12P34]", "사무실 " + "12명", "AKIA" + "A".repeat(16)];
let bad = 0; const ok = (c, s, why = "") => { if (!c) bad++; console.log(`${c ? "✓" : "✗"} ${s}${c ? "" : `\n    ${why}`}`); };
ok(RULES.every(([, re], i) => find(re, bait[i]).length === 1) && !find(RULES[0][1], "과금 [00P00]").length, "바탕: 넣어 보면 잡고, 가짜 예시는 안 잡음");
const files = execFileSync("git", ["-c", "core.quotepath=off", "ls-files", "-co", "--exclude-standard", "-z"], { cwd: REPO, encoding: "utf8", maxBuffer: 64e6 }).split("\0").filter((f) => f && !/\.(png|jpe?g|gif|webp|ico|mp4|mov|woff2?|zip|pdf)$/i.test(f) && fs.existsSync(path.join(REPO, f)));
const texts = files.map((f) => [f, fs.readFileSync(path.join(REPO, f), "utf8")]);
for (const [name, re] of RULES) { const hit = texts.flatMap(([f, t]) => find(re, t).map((n) => `${f}:${n}`)); ok(!hit.length, name, hit.slice(0, 20).join("\n    ")); }
console.log(`\n파일 ${files.length}개 · ${bad ? `✗ ${bad}개` : "통과"}`);
process.exit(bad ? 1 : 0);
