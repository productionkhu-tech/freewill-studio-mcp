// 회사 공식 문서에서 프롬프트 가이드 부분만 뽑는다 — sync(매일 바뀜 확인·구글 문서 보관)와 커넥터(바로 받아 내려주기)가 같이 쓴다.
// 순수 함수라 Node·워커 어디서나 돈다. d = sources.json 의 docs 한 줄:
//   format "byteplus-doc"  BytePlus 문서 사이트 — 화면은 스크립트로 그리지만 페이지 데이터에 마크다운 원문(MDContent)이 있다
//   sections · drop        "## 제목" 이 sections 로 시작하는 절만, 그 안의 drop 제목(### Python 등) 아래는 버린다
//   dropFences             이 언어의 코드 블록(```python 등)은 버린다 — 프롬프트 예시(```text)는 남긴다
//   imageLines "drop"      그림이 든 줄을 통째로 버린다(기본은 그림 표시만 지우고 글은 남김 — 예시 표의 프롬프트를 살리려고)
//   html "strip"           마크다운 사이의 화면 틀 HTML(<div> · <img> · 영상 단추 · ::: 컨테이너 줄)을 걷는다 — 글은 남김(클링 문서)
//   (구글 문서 Markdoc 꼬리표 {% … %} — 12/3 형식이 바뀜) 코드 탭({% tab label="Python" %} 등, 이름은 drop)은 통째로 버리고,
//   Prompt · Template 같은 다른 탭과 표 · 알림 상자는 꼬리표만 지워 글을 남긴다. 그림 링크 끝에 붙은 제목(…jpg)#### 4.)은 줄을 뗀다.
export function extractDoc(text, d) {
  let md = d.format === "byteplus-doc" ? byteplusMarkdown(text) : text.replace(/\r\n/g, "\n");
  if (md.includes("{%")) md = markdoc(md, d.drop);
  // 제목 끝의 id 꼬리표 `{#prompt-guide}`(12/14 AI Studio 새 모양 — 옛 `{% id="…" %}` 대신)를 뗀다 — 절 이름 · drop 제목이 그대로 맞게
  md = md.replace(/^(#{1,6} .*?)[ \t]*\{#[\w.-]+\}[ \t]*$/gm, "$1");
  if (d.dropFences) md = dropFences(md, d.dropFences);
  if (d.html === "strip") md = stripHtml(md);
  md = md
    .replace(/<header\b[\s\S]*?<\/header>/g, (blk) => { const t = blk.match(/\{"([^"]+)"\}/); return t ? `# ${t[1]}` : ""; })
    .replace(/<figure\b[\s\S]*?<\/figure>/g, "")
    .replace(/<\/?(?:figure|figcaption|columns?)\b[^>]*>/g, "");
  if (d.sections) md = extractSections(md, d.sections, d.drop, d.imageLines === "drop");
  else md = d.imageLines === "drop" ? md.split("\n").filter((l) => !l.includes("![")).join("\n") : md;
  md = md.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  return `${md.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

function byteplusMarkdown(html) {
  const key = '"MDContent":';
  const at = html.indexOf(key);
  if (at < 0) throw new Error("페이지에 MDContent 가 없음 — BytePlus 문서 형식이 바뀌었는지 확인");
  const start = at + key.length;
  let end = start + 1, esc = false;
  for (; end < html.length; end++) {
    const c = html[end];
    if (esc) { esc = false; continue; }
    if (c === "\\") { esc = true; continue; }
    if (c === '"') break;
  }
  return JSON.parse(html.slice(start, end + 1))
    .replace(/<span id="[^"]*"><\/span>\n?/g, "")
    .replace(/\\([-.()[\]_*#+!>|])/g, "$1");
}

function markdoc(md, dropLabels) {
  if (dropLabels) {
    const tab = new RegExp(`^[ \\t]*\\{%\\s*tab\\s+label="(?:${dropLabels})"\\s*%\\}[\\s\\S]*?^[ \\t]*\\{%\\s*/tab\\s*%\\}[ \\t]*\\n?`, "gim");
    md = md.replace(tab, "");
  }
  return md
    .replace(/\{%\s*button\b[^%]*%\}[\s\S]*?\{%\s*\/button\s*%\}/g, "")
    .replace(/\)(#{2,6} )/g, ")\n\n$1")
    .replace(/[ \t]*\{%\s*(?:id|align)=[^%]*%\}/g, "")
    .replace(/^[ \t]*\{%\s*tab\s+label="([^"]+)"\s*%\}[ \t]*$/gm, "**$1**")   // 남기는 탭은 이름(Template · Prompt)을 굵게 — 틀과 예시를 가른다
    .replace(/^[ \t]*\{%\s*\/?(?:tabs|tab|table|callout)\b[^%]*%\}[ \t]*$/gm, "");
}

// html "strip" — 문서 사이트가 마크다운 사이에 화면 틀을 HTML 로 둔 경우(12/15 클링: <div class="guide-case-…"> · <img> · <button> 영상 단추 ·
// ::: 컨테이너 줄 · "API example"). 틀만 걷고 글(<p>Video 1</p> → Video 1 — 어느 입력이 Video 1 인지)은 남긴다. 코드 블록(```text 프롬프트) 안은 그대로.
function stripHtml(md) {
  const out = [];
  let inFence = false;
  for (const line of md.split("\n")) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (inFence || /^\s*```/.test(line)) { out.push(line); continue; }
    if (/^\s*:{3,}/.test(line) || /^\s*API example\s*$/i.test(line)) continue;
    const t = line
      .replace(/<button\b[^>]*>[\s\S]*?<\/button>/g, "").replace(/<(?:img|video|source)\b[^>]*>/g, "").replace(/<\/video>/g, "")
      .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/g, "$1").replace(/<\/?(?:div|span|ul|li|section)\b[^>]*>/g, "");
    if (line.trim() && !t.trim()) continue;   // 틀만 있던 줄
    out.push(t);
  }
  return out.join("\n");
}

function dropFences(md, langs) {
  const re = new RegExp(`^\\s*\`\`\`(?:${langs})\\b`, "i");
  const out = [];
  let skipping = false, inFence = false;
  for (const line of md.split("\n")) {
    if (/^\s*```/.test(line)) {
      if (!inFence) { inFence = true; skipping = re.test(line); if (skipping) { dropTabLabel(out); continue; } }
      else { inFence = false; if (skipping) { skipping = false; continue; } }
    }
    if (!skipping) out.push(line);
  }
  return out.join("\n");
}

// 버리는 코드 블록 바로 위의 탭 이름 줄(Python · JavaScript · REST …)도 같이 버린다 — 12/14 AI Studio 문서가 탭 꼬리표({% tab label="Python" %})
// 대신 맨 줄 하나로 바뀌었다. 남기는 블록(```none — Template · Prompt) 위의 이름은 그대로 둔다.
function dropTabLabel(out) {
  let i = out.length - 1;
  while (i >= 0 && !out[i].trim()) i--;
  // 알려진 탭 이름만(검토 12/14 — 한 단어 줄을 다 지우면 나중에 'Request' 같은 진짜 글이 빠질 수 있다)
  if (i >= 0 && /^\s*(?:Python|JavaScript|TypeScript|Java|Go|REST|CLI|cURL|Curl|Shell|Bash|Node(?:\.js)?|Kotlin|Swift|C#|Dart|Ruby|PHP)\s*$/.test(out[i])) out.splice(i);
}

const bareTitle = (s) => String(s).trim().replace(/^\d+(?:\.\d+)*\.?\s*/, "");
const sameTitle = (t, s) => t.startsWith(s) || bareTitle(t).startsWith(bareTitle(s));

// 뽑은 글에 없는 절 이름 — 원문이 절 제목을 바꾸거나 지우면 조용히 빠진다. 동기화가 알린다.
export function missingSections(body, sections) {
  const titles = [...body.matchAll(/^## (.*)$/gm)].map((m) => m[1].trim());
  return (sections || []).filter((s) => !titles.some((t) => sameTitle(t, s)));
}
// 문서가 아니라 웹 화면(없는 주소에 200 으로 주는 안내 화면 등)이거나 너무 짧은가
export const brokenDoc = (body) => (/^\s*<(?:!doctype|html)\b/i.test(body) ? "문서 대신 웹 화면이 옴" : body.trim().length < 500 ? `뽑은 내용이 ${body.trim().length}자뿐` : "");

function extractSections(text, sections, drop, dropImageLines) {
  const dropRe = drop ? new RegExp(`^#{2,4} (${drop})\\s*$`, "i") : null;
  const out = [];
  let on = false, skip = false;
  for (const line of text.split("\n")) {
    const h = line.match(/^(#{1,6}) (.*)$/);
    // 절 번호는 빼고도 맞춘다 — 문서가 절을 하나 넣어 번호가 밀려도(클링 "8. Prompt Tips" → "9. …") 그대로 잡히게(12/15)
    if (h && h[1].length === 2) { const t = h[2].trim(); on = sections.some((s) => sameTitle(t, s)); skip = false; }
    if (!on) continue;
    if (h) { skip = !!dropRe?.test(line); if (skip) continue; }
    if (skip || (dropImageLines && line.includes("!["))) continue;
    out.push(line);
  }
  return out.join("\n");
}
