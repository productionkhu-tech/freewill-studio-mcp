// 요구 대장 검사(12/8) — REQUIREMENTS.md 의 요구마다 적힌 시험이 실제로 있는지 본다.
//   node tools/req-check.mjs        (Actions '요구 대장 검사'도 같은 것)
// - "### R<번호>." 마다 "- 시험:" 줄이나 "- 시험 없음:" 줄이 있어야 한다(둘 다 없으면 실패).
// - "- 시험:" 줄의 `파일` 「글」 — 그 파일이 있고 그 글(시험 이름 일부)이 들어 있어야 한다. 이름을 바꾸거나 시험을 지우면 여기서 걸린다.
// - "- 시험 없음:" 은 실패가 아니라 경고 — 시험이 아직 없는 요구를 드러낸다.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const doc = fs.readFileSync(path.join(REPO, "REQUIREMENTS.md"), "utf8").replace(/\r/g, "");
const sections = doc.split(/^### /m).slice(1);
let bad = 0, warn = 0, checked = 0;
const ids = new Set();
for (const sec of sections) {
  const head = sec.split("\n")[0].trim(), id = (head.match(/^(R\d+)\./) || [])[1];
  if (!id) { console.log(`✗ 번호 없는 요구: ${head}`); bad++; continue; }
  if (ids.has(id)) { console.log(`✗ 번호가 겹침: ${id}`); bad++; }
  ids.add(id);
  const tests = sec.split("\n").filter((l) => /^- 시험:/.test(l)), none = sec.split("\n").filter((l) => /^- 시험 없음:/.test(l));
  if (!tests.length && !none.length) { console.log(`✗ ${head} — 시험도 '시험 없음:'도 없음`); bad++; continue; }
  for (const n of none) { console.log(`! ${head} — ${n.replace(/^- /, "")}`); warn++; }
  for (const line of tests) {
    // `파일` 다음에 오는 「글」들은 그 파일에서 찾는다
    const parts = [...line.matchAll(/`([^`]+)`|「([^」]+)」/g)];
    let file = null, any = false;
    for (const m of parts) {
      if (m[1]) { file = m[1]; continue; }
      if (!file) { console.log(`✗ ${head} — 파일 없이 시험 글: ${m[2]}`); bad++; continue; }
      const p = path.join(REPO, file);
      if (!fs.existsSync(p)) { console.log(`✗ ${head} — 파일이 없음: ${file}`); bad++; continue; }
      const src = fs.readFileSync(p, "utf8");
      if (!src.includes(m[2])) { console.log(`✗ ${head} — ${file} 에 시험이 없음: 「${m[2]}」`); bad++; continue; }
      any = true; checked++;
    }
    if (!any && !parts.some((m) => m[2])) { console.log(`✗ ${head} — 시험 줄에 「시험 이름」이 없음`); bad++; }
  }
}
console.log(`\n요구 ${ids.size}개 · 확인한 시험 ${checked}개 · 시험 없는 요구 ${warn}개${bad ? ` · ✗ ${bad}개` : ""}`);
process.exit(bad ? 1 : 0);
