#!/usr/bin/env node
// 공식 프롬프팅 스킬 동기화.
//
// sources.json 의 공식 스킬을 원본에서 받아 지난번에 반영한 것과 지문(해시)을 비교한다.
// 바뀌었으면 mode 에 따라 바로 반영(auto)하거나 검토 대기(review)로 둔다. 원본 목록에
// 새 스킬이 생겼는지도 같이 본다 — 시댄스 3 이 나오면 BytePlus 목록에 sd3-pe 같은 게
// 올라올 테니, 그걸 사람이 놓치지 않게 하는 게 이 스크립트의 절반이다.
//
// 받는 일은 skills CLI 에 맡긴다. 원본 형식(GitHub, well-known 주소)이 무엇이든 CLI 가
// 풀고 해시까지 계산해 준다. 여기서는 비교·검사·반영·기록만 한다.
//
// 2026-10-12 부터: 스킬을 내지 않는 회사(구글 나노바나나 등)는 공식 문서(docs)에서 프롬프트 절만 뽑아 같은 방식으로
// 반영하고, adopt=true 원본에 새 프롬프트 스킬이 올라오면 사람 손 없이 tracked 에 붙인다(앱 모델 ID 계열은 이름·설명으로
// 짐작). 끝에 official/VERSIONS.md 에 '앱 모델 → 가이드' 표를 새로 쓴다 — 모델 안내(freewill_models 의 promptGuides)와 커넥터
// topic versions 가 이 표를 읽으므로 새 모델·새 가이드가 지침 수정 없이 연결된다.
//
//   node sync/sync.mjs                 평소 실행 (GitHub Actions 가 매일)
//   node sync/sync.mjs --accept a,b    검토 대기 중인 스킬을 사람이 보고 반영
//   node sync/sync.mjs --dry-run       받아서 비교만 하고 아무것도 안 바꿈
//   node sync/sync.mjs --only a,b      이 원본만 받아 본다(새로 붙인 원본 시험용 — 새 스킬 감지는 건너뜀)
//
// 2026-10-14 부터: skills CLI 가 못 찾는 저장소 하위 폴더 스킬(커뮤니티 저장소 등)은 tracked 에 "path" 를 적어
// GitHub 에서 그 폴더의 .md 만 받는다(스크립트·글꼴·평가 파일은 안 받음). "community": true 면 설치·원격 실행 명령이
// 새로 생길 때도 자동 반영을 멈춘다 — 공식 회사가 아닌 개인·팀 저장소라서.

import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pickSections } from "../connector/sections.js";
import { brokenDoc, extractDoc, missingSections } from "../connector/docs.js";
import { readSeedance, renderAppRules } from "./app-tables.js";
import { allText, dirSize, jumped, newRisks, runnable, sameFile, walk } from "./handoff.mjs";
import { startGuideLength } from "./start-len.mjs";
import { appModelIds, buildPricing, fetchDocs, pricingAlerts, readPricingFile, withCatalogIds, writePricing } from "./pricing.mjs";

const SYNC_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SYNC_DIR, "..");
const PLUGIN_DIR = path.join(ROOT, "plugins", "freewill-studio");
const OFFICIAL_DIR = path.join(PLUGIN_DIR, "skills", "freewill-generate", "official");
const STAGING = path.join(SYNC_DIR, ".staging");
const LOCK_PATH = path.join(SYNC_DIR, "official.lock.json");
const CHANGELOG_PATH = path.join(SYNC_DIR, "CHANGELOG.md");
const ATTENTION_PATH = path.join(SYNC_DIR, "attention.md");
const PLUGIN_JSON = path.join(PLUGIN_DIR, ".claude-plugin", "plugin.json");
const MARKETPLACE_JSON = path.join(ROOT, ".claude-plugin", "marketplace.json");
const APP_RULES = path.join(PLUGIN_DIR, "skills", "freewill-generate", "references", "app-rules.md");

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const acceptAt = args.indexOf("--accept");
const ACCEPT = new Set(acceptAt >= 0 ? (args[acceptAt + 1] || "").split(",").map((s) => s.trim()).filter(Boolean) : []);
const onlyAt = args.indexOf("--only");
const ONLY = new Set(onlyAt >= 0 ? (args[onlyAt + 1] || "").split(",").map((s) => s.trim()).filter(Boolean) : []);

const houseAt = args.indexOf("--house");   // 사내 절을 공식에 맞춘 뒤: node sync/sync.mjs --house 이름,이름 (네트워크 안 씀)
const HOUSE = houseAt >= 0 ? (args[houseAt + 1] || "").split(",").map((s) => s.trim()).filter(Boolean) : null;

// 공식 문서 서버는 한 번씩 끊기거나 빈 쪽을 준다(알림 17번 'fetch failed' · 20번 'MDContent 가 없음' — 다음 날엔 멀쩡했다).
// 끊김 · 5xx · 429 만 두 번까지 쉬었다 다시 받는다. 404 처럼 분명한 답은 그대로 넘긴다.
const WAIT = Number(process.env.FREEWILL_SYNC_WAIT_MS ?? 2000);
const fetch = (url, { signal, ...o } = {}) => again(async () => {
  const r = await globalThis.fetch(url, { ...o, signal: AbortSignal.timeout(30000) });
  if (r.status === 429 || r.status >= 500) throw Object.assign(new Error(`HTTP ${r.status}`), { response: r });
  return r;
}).catch((e) => { if (e.response) return e.response; throw e; });
async function again(job, times = 3) {
  for (let i = 1; ; i++) {
    try { return await job(); } catch (e) { if (i >= times) throw e; await new Promise((r) => setTimeout(r, WAIT * i)); }
  }
}

const today = new Date().toISOString().slice(0, 10);
const sources = readJson(path.join(SYNC_DIR, "sources.json"));
const lock = fs.existsSync(LOCK_PATH) ? readJson(LOCK_PATH) : {};
lock.skills ??= {};   // 반영된 것: 해시·버전·날짜
lock.held ??= {};     // 검토 대기: 이미 알린 해시 (같은 걸 매일 다시 알리지 않게)
lock.known ??= {};    // 원본별로 지금까지 본 스킬 이름 (새 스킬 감지용)
lock.failing ??= {};  // 받기 실패: 이미 알린 오류 (복구되면 지움)

const changelog = [];   // 이번 실행에 반영된 것
const attention = [];   // 사람이 볼 것 (검토 대기, 새 스킬, 오류)
const log = (...m) => console.log(...m);

// ------------------------------------------------------------------ 받기

// 외부 패키지를 돌리는 자식에게는 토큰 · 비밀을 넘기지 않는다(공개 저장소를 git clone 으로 받아 토큰이 필요 없다).
// GITHUB_ 로 시작하는 것은 통째로 — 토큰뿐 아니라 GITHUB_ENV · GITHUB_PATH 로 다음 단계의 환경을 바꿀 수 있다. GitHub 읽기는 아래 ghHeaders 만 토큰을 쓴다.
const SECRET_ENV = /^(ACTIONS|GITHUB|GH)_|TOKEN|SECRET|PASSWORD|PASSWD|PASSPHRASE|CREDENTIAL|(^|_)(API)?KEY(_|$)|_PAT$|_AUTH/i;
const childEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !SECRET_ENV.test(k)));

function npx(argv, cwd) {
  // Windows 의 npx 는 npx.cmd 라 shell 없이는 실행이 안 된다 (Node 20+ 보안 수정).
  const win = process.platform === "win32";
  const quoted = win ? argv.map((a) => (/[\s&|<>^]/.test(a) ? `"${a}"` : a)) : argv;
  const r = spawnSync(win ? "npx.cmd" : "npx", quoted, {
    cwd, encoding: "utf8", shell: win, timeout: 300_000,
    env: { ...childEnv(), CI: "1", DO_NOT_TRACK: "1" },
  });
  return { ok: r.status === 0, out: `${r.stdout || ""}${r.stderr || ""}`.slice(-2000) };
}

function fetchSkill(t) {
  // npx 가 아무 말 없이 한 번씩 죽는다(12/25 — 돌릴 때마다 다른 스킬에서 '출력 없음'). 말없이 죽은 것만 두 번까지 다시 받는다.
  let r;
  for (let i = 0; i < 3; i++) {
    r = npx(["--yes", sources.skillsCli, "add", t.source, "--skill", t.skill, "-a", "claude-code", "--copy", "-y"], STAGING);
    if (r.ok || r.out.trim()) break;
  }
  const dir = path.join(STAGING, ".claude", "skills", t.skill);
  const stagingLock = path.join(STAGING, "skills-lock.json");
  const entry = fs.existsSync(stagingLock) ? readJson(stagingLock).skills?.[t.skill] : null;
  if (!r.ok || !entry || !fs.existsSync(path.join(dir, "SKILL.md"))) {
    throw new Error(`받기 실패 — ${r.out.split(/\r?\n/).filter(Boolean).slice(-3).join(" / ") || "출력 없음"}`);
  }
  // CLI 가 주는 computedHash 는 쓰지 않는다 — Windows 와 Linux 에서 값이 달라서(하위 폴더가 있는
  // 스킬만), 내용이 그대로인데도 GitHub Actions 에서 "바뀜"으로 잡혔다. 내용으로 직접 센다.
  return { dir, hash: contentHash(dir), digest: entry.wellKnownDigest || null, version: versionOf(dir) };
}

// 토큰 없이는 IP 당 시간 60회라 로컬에서 몇 번 돌리면 막힌다. Actions 는 GITHUB_TOKEN, 로컬은 GH_TOKEN.
function ghHeaders() {
  const headers = { "User-Agent": "freewill-sync", Accept: "application/vnd.github+json" };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

// skills CLI 가 못 찾는 저장소 하위 폴더 스킬 — 그 폴더의 .md 만 받고(only 정규식으로 더 좁힐 수 있음), 저장소의 LICENSE 를
// LICENSE.md 로 같이 둔다(MIT 등은 사본에 저작권·허락 문구를 같이 두는 게 조건).
async function fetchGithubPath(t) {
  const res = await fetch(`https://api.github.com/repos/${t.source}/git/trees/HEAD?recursive=1`, { headers: ghHeaders() });
  if (!res.ok) throw new Error(`GitHub 목록 ${res.status}`);
  const tree = (await res.json()).tree || [];
  const base = t.path ? `${t.path.replace(/\/+$/, "")}/` : "";
  const want = tree.filter((e) => e.type === "blob" && e.path.startsWith(base) && /\.md$/i.test(e.path) &&
    (!t.only || t.only.some((re) => new RegExp(re).test(e.path.slice(base.length)))));
  if (!want.some((e) => e.path === `${base}SKILL.md`)) throw new Error(`${base}SKILL.md 가 없음 — 경로가 바뀌었는지 확인`);
  const lic = tree.find((e) => e.type === "blob" && /^LICEN[CS]E(\.md|\.txt)?$/i.test(e.path));
  const dir = path.join(STAGING, "github", t.skill);
  fs.rmSync(dir, { recursive: true, force: true });
  const raw = (p) => `https://raw.githubusercontent.com/${t.source}/HEAD/${p.split("/").map(encodeURIComponent).join("/")}`;
  for (const [from, to] of [...want.map((e) => [e.path, e.path.slice(base.length)]), ...(lic ? [[lic.path, "LICENSE.md"]] : [])]) {
    const r = await fetch(raw(from), { headers: { "User-Agent": "freewill-sync" } });
    if (!r.ok) throw new Error(`${from} ${r.status}`);
    const out = path.join(dir, ...to.split("/"));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  }
  return { dir, hash: contentHash(dir), digest: null, version: versionOf(dir) };
}

// 스킬을 내지 않는 회사의 공식 문서 — 프롬프트 가이드 부분만 뽑는다(connector/docs.js). 자유 이용 라이선스(구글 CC BY)는
// GUIDE.md 로 보관하고, 아닌 것(store:false — OpenAI·BytePlus 문서)은 저장소에 복사하지 않고 지문만 기록한다 — 내용은 커넥터가
// 그때그때 원문에서 같은 방식으로 뽑아 내려준다. 어느 쪽이든 바뀌면 반영 기록이 남고 표의 버전이 바뀐다.
async function fetchDoc(d) {
  const body = await again(async () => {   // 빈 쪽 · 모양이 깨진 쪽도 잠깐 그런 것일 수 있어 다시 받아 본다
    const res = await fetch(d.url, { headers: { "User-Agent": "freewill-sync" } });
    if (!res.ok) throw new Error(`문서 ${res.status}`);
    const text = extractDoc(await res.text(), d), bad = brokenDoc(text);
    if (bad) throw new Error(`${bad} — 문서 주소 · 구조(절 제목·형식)가 바뀌었는지 확인`);
    return text;
  });
  const gone = missingSections(body, d.sections);
  if (gone.length) noteFailure(`절:${d.name}`, `**${d.name}** 문서에서 절을 못 찾음: ${gone.join(", ")} — ${d.url} 를 보고 \`sync/sources.json\` 의 sections 를 새 제목으로`);
  else clearFailure(`절:${d.name}`);
  const dir = path.join(STAGING, "docs", d.name);
  fs.mkdirSync(dir, { recursive: true });
  const file = d.store === false ? "SOURCE.md" : "GUIDE.md";
  fs.writeFileSync(path.join(dir, file),
    d.store === false
      ? `<!-- 원본: ${d.url} · ${d.vendor} — 저장소에는 복사하지 않음(커넥터가 원문에서 바로). 이 파일은 지문 계산용. -->

${body}`
      : `<!-- 원본: ${d.url} · ${d.vendor} · ${d.license || "원본 라이선스를 따름"} — sync/sync.mjs 가 매일 받아 프롬프트 절만 뽑은 것. 손으로 고치지 말 것. -->

${body}`);
  return { dir, hash: contentHash(dir), digest: null, version: null, chars: body.length, heads: headHashes(body), print: textPrint(body) };
}

// 글만의 지문 — 링크가 가리키는 주소는 빼고 본다. BytePlus 가 문서 안 링크의 # 뒤만 바꿔(#9695d195 → #text-to-image) 글은 그대로인데 네 쪽이
// 한꺼번에 '사내 절 맞추기'로 알려졌다(12/28 이슈 #25). 링크 글자는 남기니 새 안내서가 걸리면 그대로 잡힌다.
const noLinks = (text) => text.replace(/\]\((?:[^()\s]|\([^()\s]*\))*(?:\s+"[^"]*")?\)/g, "]");
const textPrint = (text) => crypto.createHash("sha256").update(noLinks(text)).digest("hex");

// 절마다 지문 — 원문을 보관하지 않는 문서도 '어느 절이 바뀌었는지' 는 알려 줄 수 있게(글은 저장하지 않는다)
function headHashes(body) {
  const out = {};
  for (const part of noLinks(body).split(/^(?=#{1,3} )/m)) {
    const t = (/^#{1,3} (.*)/.exec(part)?.[1] || "(머리)").trim().slice(0, 60);
    out[t] = crypto.createHash("sha256").update((out[t] || "") + part.trim()).digest("hex").slice(0, 8);
  }
  return out;
}

// 폴더 내용의 지문. 경로는 / 로 맞추고 텍스트 파일의 줄바꿈(Windows 체크아웃의 CRLF)은 LF 로 맞춘다.
// 파일 권한(실행 비트)은 보지 않는다. 어느 OS 에서 계산해도 같은 내용이면 같은 값이 나와야 한다.
function contentHash(dir) {
  if (!fs.existsSync(dir)) return null;
  const h = crypto.createHash("sha256");
  const files = walk(dir).map((f) => path.relative(dir, f).split(path.sep).join("/")).sort();
  for (const rel of files) {
    const buf = fs.readFileSync(path.join(dir, rel));
    // 텍스트인지는 확장자가 아니라 내용으로 본다 (git 과 같은 기준: 앞부분에 0 바이트가 없으면 텍스트).
    // 확장자 목록으로 했더니 .svg 가 빠져서 Windows 체크아웃의 CRLF 가 그대로 지문에 들어갔다.
    // latin1 은 바이트를 1:1 로 옮기므로 인코딩과 무관하게 CRLF 만 LF 로 바뀐다.
    const body = buf.subarray(0, 8000).includes(0)
      ? buf
      : Buffer.from(buf.toString("latin1").replace(/\r\n/g, "\n"), "latin1");
    h.update(rel).update("\0").update(body).update("\0");
  }
  return h.digest("hex");
}

// ------------------------------------------------------------------ 새 스킬 감지

async function listSource(w) {
  if (w.type === "well-known") {
    const base = w.source.replace(/\/+$/, "");
    for (const p of [".well-known/agent-skills/index.json", ".well-known/skills/index.json"]) {
      const res = await fetch(`${base}/${p}`);
      if (res.ok) {
        const j = await res.json();
        return (j.skills || []).map((s) => ({ name: s.name, description: s.description || "" }));
      }
    }
    throw new Error("well-known 목록 주소를 찾지 못함");
  }
  const res = await fetch(`https://api.github.com/repos/${w.source}/git/trees/HEAD?recursive=1`, { headers: ghHeaders() });
  if (!res.ok) throw new Error(`GitHub 목록 ${res.status}`);
  const j = await res.json();
  return j.tree
    .filter((e) => e.type === "blob" && /(^|\/)SKILL\.md$/.test(e.path) && e.path.includes("/"))
    .map((e) => ({ name: path.posix.basename(path.posix.dirname(e.path)), description: "" }));
}

async function discover() {
  const tracked = new Set(sources.tracked.map((t) => t.skill));
  for (const w of sources.watch) {
    let list;
    try {
      list = await listSource(w);
    } catch (e) {
      noteFailure(`목록:${w.source}`, `${w.source} 목록을 못 읽음 — ${e.message}`);
      continue;
    }
    clearFailure(`목록:${w.source}`);
    const names = [...new Set(list.map((s) => s.name))];
    const prev = lock.known[w.source];
    lock.known[w.source] = [...new Set([...(prev || []), ...names])].sort();
    if (!prev) continue; // 처음 보는 원본: 지금 있는 걸 기준으로만 잡는다
    const re = new RegExp(w.filter || ".", "i");
    const fresh = list.filter((s) => !prev.includes(s.name) && !tracked.has(s.name) && re.test(`${s.name} ${s.description}`));
    for (const s of fresh) {
      if (w.adopt) {
        // 공식 회사 원본 — 사람 손 없이 붙인다. 모델 계열을 못 짐작하면 표에 "모델 미지정" 으로 올라가 에이전트가 설명을 보고 고른다.
        const families = inferFamilies(s);
        sources.tracked.push({
          skill: s.name, vendor: vendorOf(w.source), source: w.source, mode: "auto", families, models: [],
          use: "전체", skip: "—", adoptedAt: today,
        });
        tracked.add(s.name);
        sourcesChanged = true;
        attention.push(`- 🆕 **${s.name}** — ${w.source} 에 새로 올라와 자동으로 연결함 (모델 계열: ${families.join(", ") || "짐작 못 함"})${s.description ? `\n  ${s.description}` : ""}\n  → 확인만: 계열이 틀리면 \`sync/sources.json\` 의 families 를 고친다`);
      } else {
        attention.push(`- 🆕 **${s.name}** — ${w.source} 에 새로 올라옴${s.description ? `: ${s.description}` : ""}\n  → 필요하면 \`sync/sources.json\` tracked 에 추가`);
      }
    }
    for (const t of sources.tracked.filter((t) => t.source === w.source && !names.includes(t.skill))) {
      noteFailure(`사라짐:${t.skill}`, `**${t.skill}** 이 ${w.source} 목록에서 사라짐 — 이름이 바뀌었거나 새 버전으로 대체됐는지 확인`);
    }
  }
}

// 새 스킬이 어느 앱 모델 계열용인지 이름·설명으로 짐작한다 (앱 모델 ID 에 들어갈 글자, 정규식).
function inferFamilies(s) {
  const t = `${s.name} ${s.description || ""}`;
  const out = new Set();
  const sd = t.match(/^sd(\d)(\d)?-pe\b/i) || t.match(/seedance[\s-]*(\d)(?:[.\s-](\d))?/i);
  if (sd) out.add(sd[2] ? `seedance-${sd[1]}-${sd[2]}` : `seedance-${sd[1]}`);
  if (/seedream/i.test(t)) out.add("seedream");
  if (/nano.?banana|gemini[^.]*\bimage/i.test(t)) out.add("gemini-.*image");
  if (/\bveo\b/i.test(t)) out.add("veo");
  if (/\bomni\b/i.test(t)) out.add("gemini-omni");
  if (/gpt.?image|imagegen/i.test(t)) out.add("gpt-image");
  if (/\bsora\b/i.test(t)) out.add("sora");
  if (/\bkling\b/i.test(t)) out.add("kling");
  const fx = /\bflux\b/i.test(t) && (/video/i.test(t) ? "flux-.*video" : /image/i.test(t) ? "flux-.*image" : "");
  if (fx) out.add(fx);
  // 해피완(알리바바) — 프롬프트 스킬만 모델에 붙인다. 화이트박스 같은 작업 스킬은 계열 없이(표 아래 목록으로)
  if (/happy.?wan/i.test(t) && /-pe\b|\bprompts?\b/i.test(t)) out.add("happywan");
  return [...out];
}
function vendorOf(source) {
  if (/volces|byteplus/i.test(source)) return "BytePlus";
  if (/google/i.test(source)) return "Google";
  if (/openai/i.test(source)) return "OpenAI";
  if (/higgsfield/i.test(source)) return "Higgsfield";
  if (/happywan/i.test(source)) return "HappyWan(알리바바)";
  if (/black-forest/i.test(source)) return "Black Forest Labs";
  if (/kling/i.test(source)) return "Kling";
  if (/minimax/i.test(source)) return "MiniMax";
  return source;
}

// ------------------------------------------------------------------ 검사

function check(t, got, oldDir) {
  const newDir = got.dir;
  const problems = [];
  if (t.kind !== "doc") {
    const text = fs.readFileSync(path.join(newDir, "SKILL.md"), "utf8");
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const name = fm?.[1].match(/^name:\s*["']?([^"'\r\n]+?)["']?\s*$/m)?.[1];
    if (name !== t.skill) problems.push(`SKILL.md 의 name 이 다름 (${name || "없음"})`);
  }
  const hadOld = oldDir && fs.existsSync(oldDir);
  if (hadOld) problems.push(...jumped(dirSize(oldDir), dirSize(newDir)));
  const was = t.live && lock.skills[t.skill]?.chars;   // 보관하지 않는 문서는 옛 폴더가 없어 글자 수로 본다
  if (was && (got.chars / was < 0.5 || got.chars / was > 3)) problems.push(`글자 수가 ${was} → ${got.chars}자로 급변`);
  // 돌 수 있는 파일(.py 등)이 새로 생기거나 바뀌면 사람이 본 뒤에만 — 올리는 작업(handoff.mjs)도 받지 않아, 여기서 안 멈추면 그날 동기화가 통째로 멈춘다
  const code = walk(newDir).map((f) => path.relative(newDir, f)).filter((f) => runnable(f.split(path.sep).join("/")) && !(hadOld && sameFile(path.join(oldDir, f), path.join(newDir, f))));
  if (code.length) problems.push(`실행될 수 있는 파일이 새로 생기거나 바뀜: ${code.slice(0, 5).join(", ")}${code.length > 5 ? ` 외 ${code.length - 5}` : ""}`);
  const now = allText(newDir);
  const before = hadOld ? allText(oldDir) : "";
  return [...problems, ...newRisks(before, now, t.community)];
}

// ------------------------------------------------------------------ 반영

function apply(t, got, note) {
  const dest = path.join(OFFICIAL_DIR, t.skill);
  if (t.live) {
    // 저장소에 복사하지 않는 공식 문서 — 지문·날짜만 남긴다(전에 보관하던 사본이 있으면 지운다)
    if (!DRY) fs.rmSync(dest, { recursive: true, force: true });
    const prev = lock.skills[t.skill];
    changelog.push(`- **${t.skill}** (${t.vendor} 공식 문서 · 커넥터가 원문에서 바로) ${prev ? `${short(prev.hash)} → ` : "처음 연결 "}${short(got.hash)} · ${got.chars}자${note ? ` · ${note}` : ""}`);
    lock.skills[t.skill] = {
      kind: "doc", live: true, vendor: t.vendor, source: t.source, mode: t.mode, models: [], families: t.families || [],
      version: null, hash: got.hash, digest: null, appliedAt: today, chars: got.chars, heads: got.heads, print: got.print,
    };
    delete lock.held[t.skill];
    return;
  }
  const before = snapshot(dest);
  if (!DRY) {
    fs.rmSync(dest, { recursive: true, force: true });
    copyDir(got.dir, dest);
  }
  const d = diffStats(before, DRY ? snapshot(got.dir) : snapshot(dest));
  const prev = lock.skills[t.skill];
  const from = prev ? `${prev.version || short(prev.hash)} → ` : "처음 반영 ";
  changelog.push(`- **${t.skill}** (${t.vendor}) ${from}${got.version || short(got.hash)} · 파일 ${d.files}개, +${d.add} −${d.del}줄${note ? ` · ${note}` : ""}`);
  lock.skills[t.skill] = {
    kind: t.kind || "skill", vendor: t.vendor, source: t.source, mode: t.mode, models: t.models, families: t.families || [],
    version: got.version, hash: got.hash, digest: got.digest, appliedAt: today, ...(got.heads ? { heads: got.heads, print: got.print } : {}),
  };
  delete lock.held[t.skill];
}

let sourcesChanged = false;

// 앱에 새 모델 · 옵션이 들어오면 사람에게 알린다(이슈). 추천(계열 SOTA)과 옵션 전달은 자동이고, 사용 요령만 사람이 사내 문서에 적을 일이다(사용자 11/5).
const APP_WATCH = [
  { key: "nanobanana", name: "나노바나나", url: "https://raw.githubusercontent.com/productionkhu-tech/freewill-nanobanana/main/static/app.js",
    known: ["refLimit"],   // 스크립트가 이미 쓰는 칸 — 앱 배포 때 알리지 않는다
    read: (s) => {
      const at = s.indexOf("{", s.search(/\bMODEL_SPECS\s*=\s*\{/));   // 정의 자리 — 글자만 찾으면 앞쪽의 쓰는 자리를 잡는다(앱 v2026-12-0901~, 12/9 알림이 옵션 칸을 엉뚱하게 냈다)
      const block = s.slice(at, s.indexOf("\n};", at));
      const bare = block.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|\/\/[^\n]*/g, (x) => (x.startsWith("//") ? "" : '""'));
      return { models: [...new Set([...block.matchAll(/^\s*"([a-z0-9][\w.-]*)"\s*:\s*\{/gm)].map((m) => m[1]))], fields: [...new Set([...bare.matchAll(/([A-Za-z_]\w*)\s*:/g)].map((m) => m[1]))].sort() };
    } },
  { key: "seedance", name: "시댄스", url: "https://raw.githubusercontent.com/productionkhu-tech/freewill-seedance/main/src/store.ts",
    read: (s) => ({ models: readSeedance(s).map((m) => m.id), fields: [] }) },   // 회사를 가리지 않고 — 전에는 시댄스 · Omni 이름만 세어 FLUX · Muse · MAGI 가 들어와도 몰랐다
];
const appSource = {};   // 받은 앱 코드 — 사내 고정 문서의 모델 표를 다시 쓸 때 쓴다(writeAppRules)
async function watchApps() {
  lock.apps ??= {};
  for (const app of APP_WATCH) {
    const key = `앱:${app.key}`;
    let now;
    try {
      const r = await fetch(app.url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const text = await r.text();
      now = app.read(text);
      appSource[app.key] = text;
      if (!now.models.length) throw new Error("모델 목록을 못 찾음 — 앱 코드 모양이 바뀌었는지 확인");
      clearFailure(key);
    } catch (e) {
      noteFailure(key, `**${app.name}** 앱 모델 목록을 못 읽음: ${e.message}`);
      continue;
    }
    const prev = lock.apps[app.key];
    const models = prev ? now.models.filter((m) => !prev.models.includes(m)) : [];
    const fields = prev ? now.fields.filter((f) => !prev.fields.includes(f) && !(app.known || []).includes(f)) : [];
    if (models.length || fields.length) {
      attention.push(`- 🆕 **${app.name} 앱**에 새로 들어옴${models.length ? ` — 모델 ${models.join(", ")}` : ""}${fields.length ? ` — 옵션 칸 ${fields.join(", ")}` : ""}\n` +
        "  → 추천(계열 SOTA) · 옵션 전달 · `app-rules.md` 의 모델 표는 자동으로 따라간다. 사용 요령은 `references/" + (app.key === "seedance" ? "seedance" : "image") + "-prompting.md` 에 그 모델 절로 적고, SOTA 가 맞게 골랐는지 · `read-local-apps.mjs` 의 `KNOWN_SPEC_FIELDS` 를 볼 것");
    }
    lock.apps[app.key] = now;
    log(`  앱     ${app.name} 모델 ${now.models.length}개${models.length + fields.length ? ` · 새로 ${models.length + fields.length}건` : ""}`);
  }
}

// 사내 고정 문서(app-rules.md)의 모델 표 · 계열 SOTA 줄을 앱 코드에서 다시 쓴다(사용자 11/17 "이게 왜 자동으로 안 됐던 거임?" —
// 전엔 손으로 옮긴 사본이라 시드림 5.5 가 들어온 뒤에도 5.0 Pro 를 SOTA 로 적고 있었다). 앱을 못 받은 날은 그 앱 칸을 그대로 둔다.
function writeAppRules() {
  if (!Object.keys(appSource).length) return;
  const before = fs.readFileSync(APP_RULES, "utf8");
  let after;
  try {
    after = renderAppRules(before, appSource);
    clearFailure("앱 표");
  } catch (e) {
    noteFailure("앱 표", `**앱 표**(references/app-rules.md)를 앱 코드에서 못 다시 씀: ${e.message}`);
    return;
  }
  if (after === before) { log("  앱 표  같음"); return; }
  if (DRY) {
    fs.writeFileSync(path.join(STAGING, "app-rules.md"), after);
    log(`  앱 표  바뀜 — 미리보기 ${path.relative(ROOT, path.join(STAGING, "app-rules.md"))}`);
    return;
  }
  fs.writeFileSync(APP_RULES, after);
  changelog.push("- **앱 표** — `references/app-rules.md` 의 모델 표 · 계열 SOTA 를 앱 코드에서 다시 씀");
  log("  앱 표  다시 씀");
}

// 공식 값(달러) 문서 → official/pricing.json (sync/pricing.mjs). 앱 모델 ID 는 watchApps 가 받은 앱 코드에서 읽고, 추천표에 미리 적은 모델(앱 추가 예정)도 더한다.
// 못 찾은 앱 모델 · 지난 값을 쓰는 모델 · 검산 · 못 읽은 출처는 알림(이슈)으로 — 내용이 달라진 날만 알려 매일 같은 알림이 쌓이지 않게 한다(lock.pricingAlert).
async function syncPricing() {
  if (!appSource.nanobanana || !appSource.seedance) { log("  값     앱 코드를 못 받아 건너뜀"); return; }
  try {
    const { docs, urls, errors } = await fetchDocs(sources.pricing || [], null);
    for (const k of Object.keys(docs)) {
      if (errors[k]) noteFailure(`값:${k}`, `**값 문서(${k})** 를 못 받음: ${errors[k]}`);
      else clearFailure(`값:${k}`);
    }
    const prev = readPricingFile();
    const result = buildPricing(docs, withCatalogIds(appModelIds(appSource)), urls, prev, sources.pricing || []);
    for (const k of Object.keys(docs)) {
      if (!errors[k] && result.failed.includes(k)) noteFailure(`값읽기:${k}`, `**값 문서(${k})** 를 받았지만 표를 못 읽음 — 문서 모양이 바뀌었는지 확인(\`sync/pricing.mjs\` 파서)`);
      else clearFailure(`값읽기:${k}`);
    }
    // 못 찾음 · 지난 값 · 검산 · 오래된 지난 값(14일) — 내용이 달라진 날만 알린다(같은 이슈가 매일 쌓이지 않게). 고칠 곳 · 문서의 비슷한 이름까지(pricingAlerts)
    const key = JSON.stringify([result.missing, result.stale, result.warnings, result.longStale]);
    if (key !== (lock.pricingAlert || JSON.stringify([[], [], [], []]))) {
      attention.push(...pricingAlerts(result));
      lock.pricingAlert = key;
    }
    delete lock.pricingMissing;   // 12/8 전 이름
    const n = Object.keys(result.models).length;
    if (writePricing(result, { prev, dry: DRY })) {
      changelog.push(`- **값** — \`official/pricing.json\` 을 공식 값 문서에서 다시 씀 (모델 ${n}개${result.missing.length ? `, 못 찾음 ${result.missing.length}` : ""}${result.stale.length ? `, 지난 값 ${result.stale.length}` : ""})`);
      log(`  값     ${DRY ? "바뀜 — dry-run 이라 안 씀" : "다시 씀"} (모델 ${n}개 · 못 찾음 ${result.missing.length}개 · 지난 값 ${result.stale.length}개)`);
    } else log(`  값     같음 (모델 ${n}개 · 못 찾음 ${result.missing.length}개 · 지난 값 ${result.stale.length}개)`);
  } catch (e) {
    noteFailure("값", `**값(달러) 동기화**가 실패: ${e.message}`);
  }
}

// BytePlus 문서 목록에 시드림 · 시댄스 새 페이지가 생기면 알린다. 동기화가 받는 공식 문서는 sources.json 에 주소를 적은 것뿐이라
// 새 모델 튜토리얼(11/13 「Dola Seedream 5.5 tutorial」)은 사람이 붙이기 전엔 아무도 몰랐다(사용자 11/17). 처음 돌 때는 목록만 적는다.
const BYTEPLUS_NAV = "https://docs.byteplus.com/en/docs/modelark/image-generation-tutorial";
const BYTEPLUS_WATCH = /seedream|seedance|dreamina/i;
const BYTEPLUS_SKIP = /purchase|discount|refund|resource pack|activat|diagnostic|quality (?:issue|report)|\bAPI\b/i;   // 결제 · 이벤트 · 품질 신고(12/25 알림 24번) · API 참조는 알리지 않는다
async function watchByteplusDocs() {
  const key = "BytePlus 문서 목록";
  let pages;
  try {
    const r = await fetch(BYTEPLUS_NAV, { headers: { "User-Agent": "freewill-sync" }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const html = await r.text();
    pages = new Map([...html.matchAll(/"DocumentCode":"([^"]+)"[^{}]*?"Title":"((?:[^"\\]|\\.)*)"/g)].map((m) => [m[1], JSON.parse(`"${m[2]}"`)]));
    if (pages.size < 50) throw new Error(`문서가 ${pages.size}개만 보임 — 페이지 모양이 바뀌었는지 확인`);
    clearFailure(key);
  } catch (e) {
    noteFailure(key, `**${key}**을 못 읽음: ${e.message}`);
    return;
  }
  const watched = [...pages].filter(([, t]) => BYTEPLUS_WATCH.test(t) && !BYTEPLUS_SKIP.test(t));
  const linked = new Set((sources.docs || []).map((d) => d.url.split("/").pop().toLowerCase()));
  const prev = lock.byteplusDocs;
  const fresh = prev ? watched.filter(([code]) => !prev.includes(code) && !linked.has(code.toLowerCase())) : [];
  for (const [code, title] of fresh) {
    attention.push(`- 🆕 **BytePlus 문서**에 새 페이지: ${title} — https://docs.byteplus.com/en/docs/modelark/${code}\n` +
      "  → 모델 쓰는 법 · 프롬프트 예시가 있으면 `sync/sources.json` 의 docs 에 붙인다(official:<이름>, sections 로 필요한 절만)");
  }
  lock.byteplusDocs = watched.map(([code]) => code).sort();
  log(`  문서   BytePlus 목록 ${pages.size}개 · 시드림 · 시댄스 ${watched.length}개${prev ? (fresh.length ? ` · 새로 ${fresh.length}개` : "") : " (처음 — 목록만 적음)"}`);
}

async function main() {
  if (HOUSE) return markHouse(HOUSE);
  fs.rmSync(STAGING, { recursive: true, force: true });
  fs.mkdirSync(STAGING, { recursive: true });

  if (!ONLY.size) await discover(); // 새 공식 스킬을 먼저 붙여서 같은 실행에서 받는다

  const items = [
    ...sources.tracked.map((t) => ({ t, get: () => (t.path !== undefined ? fetchGithubPath(t) : fetchSkill(t)) })),
    ...(sources.docs || []).map((d) => ({
      t: { skill: d.name, kind: "doc", live: d.store === false, vendor: d.vendor, source: d.url, mode: d.mode || "auto", models: [], families: d.families || [] },
      get: () => fetchDoc(d),
    })),
  ].filter(({ t }) => !ONLY.size || ONLY.has(t.skill));
  for (const { t, get } of items) {
    let got;
    try {
      got = await get();
    } catch (e) {
      noteFailure(t.skill, `**${t.skill}** ${e.message}`);
      continue;
    }
    clearFailure(t.skill);
    const prev = lock.skills[t.skill];
    const accepted = ACCEPT.has(t.skill);
    // 기준은 기록(lock)이 아니라 플러그인에 실제로 들어 있는 내용이다. 같으면 할 일이 없다.
    const current = t.live ? (fs.existsSync(path.join(OFFICIAL_DIR, t.skill)) ? null : prev?.hash) : contentHash(path.join(OFFICIAL_DIR, t.skill));
    if (!accepted && got.hash === current) {
      if (prev && got.heads) Object.assign(prev, { heads: got.heads, print: got.print }); // 같은 글 — 절 · 글 지문 계산 방식이 바뀌어도 조용히 맞춘다
      if (prev && prev.hash !== got.hash) prev.hash = got.hash; // 지문 계산 방식이 바뀐 경우 조용히 맞춘다
      delete lock.held[t.skill];
      log(`  같음   ${t.skill} ${got.version || short(got.hash)}`);
      continue;
    }
    const problems = check(t, got, path.join(OFFICIAL_DIR, t.skill));
    if (accepted) {
      apply(t, got, problems.length ? `검사 경고를 확인하고 수동 반영: ${problems.join(", ")}` : "수동 반영");
      log(`  반영   ${t.skill} (수동)`);
    } else if (t.mode === "auto" && !problems.length) {
      apply(t, got);
      log(`  반영   ${t.skill} ${got.version || short(got.hash)}`);
    } else {
      const why = t.mode === "auto" ? `자동 반영 멈춤 — ${problems.join(", ")}` : "검토 후 반영하는 원본";
      log(`  대기   ${t.skill} (${why})`);
      if (lock.held[t.skill] !== got.hash) {
        attention.push(`- ⏸ **${t.skill}** (${t.vendor}) ${prev ? `${prev.version || short(prev.hash)} → ` : ""}${got.version || short(got.hash)} — ${why}\n  → 확인 후 \`node sync/sync.mjs --accept ${t.skill}\``);
        lock.held[t.skill] = got.hash;
      }
    }
  }

  // 커넥터가 topic(official:<이름>/<파일>)을 만들 수 있게 반영된 것마다 파일 목록·종류·계열을 지금 기준으로 적어 둔다.
  const meta = new Map([
    ...sources.tracked.map((t) => [t.skill, { kind: "skill", families: t.families || [] }]),
    ...(sources.docs || []).map((d) => [d.name, { kind: "doc", live: d.store === false, families: d.families || [] }]),
  ]);
  for (const [name, v] of Object.entries(lock.skills)) {
    const dir = path.join(OFFICIAL_DIR, name);
    v.files = walk(dir).map((f) => path.relative(dir, f).split(path.sep).join("/")).filter((f) => f.endsWith(".md")).sort();
    Object.assign(v, meta.get(name) || {});
  }

  // 모드별로 잘라 주는 스킬 — 원본이 바뀌어 절 이름이 사라졌으면 알린다(커넥터는 그때 전체를 읽으라고 덧붙인다).
  for (const t of sources.tracked.filter((x) => x.modes)) {
    const file = path.join(OFFICIAL_DIR, t.skill, "SKILL.md");
    if (!fs.existsSync(file)) continue;
    const md = fs.readFileSync(file, "utf8");
    const titles = [...new Set(Object.values(t.modes).flat())];
    const { missing } = pickSections(md, titles);
    if (missing.length) noteFailure(`모드:${t.skill}`, `**${t.skill}** 모드별 절 이름을 원본에서 못 찾음: ${missing.join(", ")} — \`sync/sources.json\` 의 modes 를 새 절 이름으로`);
    else clearFailure(`모드:${t.skill}`);
  }

  await watchApps();
  writeAppRules();
  await syncPricing();
  await watchByteplusDocs();
  await watchFiles();
  await watchIndex();
  checkHouse();
  checkGuides();

  if (DRY) {
    try { const { length, limit } = await startGuideLength(); log(`\n[dry-run] 지금 파일 기준 시작 지침 ${length}자 / 한도 ${limit}자${length > limit ? " — ★ 넘음" : ""}`); }
    catch (e) { log(`\n[dry-run] 시작 지침 길이를 못 잼 — ${e.message}`); }
    log(`\n[dry-run] 반영 예정 ${changelog.length}건, 알림 ${attention.length}건 — 파일은 그대로 둠`);
    [...changelog, ...attention].forEach((l) => log(l));
    return;
  }

  if (changelog.length) {
    const head = fs.existsSync(CHANGELOG_PATH) ? fs.readFileSync(CHANGELOG_PATH, "utf8") : "# 공식 스킬 반영 기록\n\n자동 생성 파일 — `sync/sync.mjs` 가 씀.\n";
    const [title, ...sections] = head.split(/\n(?=## )/).map((s) => s.trimEnd());
    if (sections[0]?.startsWith(`## ${today}`)) sections[0] += `\n${changelog.join("\n")}`; // 같은 날은 한 칸에
    else sections.unshift(`## ${today}\n\n${changelog.join("\n")}`);
    fs.writeFileSync(CHANGELOG_PATH, `${[title, ...sections].join("\n\n")}\n`);
    bumpVersion();
  }
  writeJson(LOCK_PATH, lock);
  if (sourcesChanged) writeJson(path.join(SYNC_DIR, "sources.json"), sources);
  writeVersions();
  await checkStartLength();   // 새로 쓴 표까지 넣어 잰다 — 알림 상태(lock.failing)도 다시 남긴다
  writeJson(LOCK_PATH, lock);
  if (attention.length) {
    fs.writeFileSync(ATTENTION_PATH, `공식 프롬프팅 스킬 동기화(${today})에서 사람이 볼 것:\n\n${attention.join("\n")}\n`);
  } else {
    fs.rmSync(ATTENTION_PATH, { force: true });
  }
  log(`\n반영 ${changelog.length}건, 알림 ${attention.length}건`);
  [...changelog, ...attention].forEach((l) => log(l));
}

// ------------------------------------------------------------------ 도움 함수

function noteFailure(key, msg) {
  log(`  오류   ${msg}`);
  if (lock.failing[key] !== msg) attention.push(`- ⚠️ ${msg}`);
  lock.failing[key] = msg;
}
function clearFailure(key) { delete lock.failing[key]; }

// 사내 절(references 의 '문서#절')이 공식을 따라가고 있는가(요구 R38) — sources.json 항목의 house 칸. 사내 절을 맞춘 때의 공식 지문을
// lock.house 에 두고, 지금 지문과 다르면 한 번 알리고(그대로면 14일마다 다시) 표(VERSIONS.md)에 ★ 를 단다. 맞춘 뒤 --house 이름.
const houseItems = () => [
  ...sources.tracked.map((t) => ({ name: t.skill, house: t.house, at: `https://github.com/${t.source}`, now: lock.skills[t.skill], stored: true })),
  ...(sources.docs || []).map((d) => ({ name: d.name, house: d.house, at: d.url, now: lock.skills[d.name], stored: d.store !== false })),
  ...(sources.watchFiles || []).map((w) => ({ name: w.name, house: w.house, at: w.urls[0], now: lock.watchFiles?.[w.name], note: w.note })),
].filter((x) => x.house && x.now);
const houseStale = (name) => { const h = lock.house?.[name], now = lock.skills[name] || lock.watchFiles?.[name]; return !!(h && now && h.hash !== now.hash && !(h.print && h.print === now.print)); };
const houseMark = (now) => ({ hash: now.hash, ...(now.print ? { print: now.print } : {}), ...(now.heads ? { heads: now.heads } : {}) });
function checkHouse() {
  lock.house ??= {};
  for (const x of houseItems()) {
    const h = (lock.house[x.name] ??= { ...houseMark(x.now), at: today });   // 처음 — 지금 사내 절이 맞는 것으로 친다
    if (!houseStale(x.name)) { delete h.told; Object.assign(h, houseMark(x.now)); continue; }   // 링크 주소만 바뀐 것도 여기 — 기록만 새것으로
    if (h.told && Date.parse(today) - Date.parse(h.told) < 14 * 864e5) continue;
    const a = h.heads || {}, b = x.now.heads || {};
    const diff = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((t) => a[t] !== b[t]).map((t) => (a[t] ? (b[t] ? t : `${t}(없어짐)`) : `${t}(새로)`));
    attention.push(`- 📝 **사내 절 맞추기** — \`references/${x.house.replace("#", ".md\` ")}절 ← **${x.name}** 공식이 바뀜(맞춘 날 ${h.at})${h.heads && diff.length ? ` · 바뀐 절: ${diff.slice(0, 8).join(", ")}${diff.length > 8 ? ` 외 ${diff.length - 8}` : ""}` : ""}\n` +
      `  → ${x.stored ? `\`official/${x.name}/\` 의 커밋 차이` : x.at} 를 보고 절을 고친 뒤 \`node sync/sync.mjs --house ${x.name}\`${x.note ? ` · ${x.note}` : ""}`);
    h.told = today;
  }
}
function markHouse(names) {
  const items = houseItems(), bad = names.filter((n) => !items.some((x) => x.name === n));
  if (!names.length || bad.length) { log(`house 칸이 없거나 모르는 이름: ${bad.join(", ") || "(비어 있음)"}\n쓸 수 있는 이름: ${items.map((x) => x.name).join(", ")}`); process.exitCode = 1; return; }
  lock.house ??= {};
  for (const x of items.filter((i) => names.includes(i.name))) { lock.house[x.name] = { ...houseMark(x.now), at: today }; log(`  맞춤   ${x.name} → ${x.house}절`); }
  writeJson(LOCK_PATH, lock);
  writeVersions();
}

// 회사 문서 목록(llms.txt)에 새 프롬프트 쪽이 생겼는지 — sources.json 의 docs 는 적어 둔 주소만 받아서, 새 모델 가이드가 올라와도 모른다.
async function watchIndex() {
  lock.index ??= {};
  for (const w of sources.index || []) {
    const key = `목차:${w.vendor}`;
    try {
      const res = await fetch(w.url, { headers: { "User-Agent": "freewill-sync" }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const re = new RegExp(w.match, "i");
      const pages = new Map([...(await res.text()).matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => [m[2].replace(/[?#].*$/, ""), m[1]]).filter(([u]) => re.test(u)));
      if (!pages.size) throw new Error("맞는 쪽이 하나도 없음 — 목록 모양이나 match 를 확인");
      clearFailure(key);
      const prev = lock.index[w.vendor], fresh = prev ? [...pages].filter(([u]) => !prev.includes(u)) : [];
      if (fresh.length) attention.push(`- 🆕 **${w.vendor} 문서**에 새 쪽: ${fresh.slice(0, 10).map(([u, t]) => `${t} — ${u}`).join(" · ")}${fresh.length > 10 ? ` 외 ${fresh.length - 10}` : ""}\n  → 앱 모델의 쓰는 법이면 \`sync/sources.json\` docs 에 붙이고 사내 절에 옮긴다`);
      lock.index[w.vendor] = [...pages.keys()].sort();
      log(`  목차   ${w.vendor} ${pages.size}쪽${prev ? (fresh.length ? ` · 새로 ${fresh.length}` : "") : " (처음 — 목록만 적음)"}`);
    } catch (e) { noteFailure(key, `**${w.vendor} 문서 목록**을 못 읽음: ${e.message}`); }
  }
}

// 앱 모델마다 공식 가이드 · 사내 절 · 추천표가 다 있는가(요구 R35 · R38) — 없으면 알리고, 채우면 알림 상태가 지워진다.
function checkGuides() {
  const cat = readJson(path.join(PLUGIN_DIR, "skills", "freewill-generate", "models.json")).models || {};
  const items = [...sources.tracked, ...(sources.docs || []), ...(sources.routes || []), ...(sources.watchFiles || [])].filter((x) => x.families?.length && !x.community);
  const sectionOf = (h) => { const [doc, n] = h.split("#"); return fs.readFileSync(path.join(PLUGIN_DIR, "skills", "freewill-generate", "references", `${doc}.md`), "utf8").includes(`\n## ${n}. `); };
  const ids = Object.values(lock.apps || {}).flatMap((a) => a.models);
  for (const id of ids) {
    const mine = items.filter((x) => x.families.some((f) => new RegExp(f, "i").test(id)));
    const lack = [!mine.length && "공식 가이드(sources.json)", !mine.some((x) => x.house && sectionOf(x.house)) && "사내 절(house)", !cat[id] && "추천표(models.json)"].filter(Boolean);
    if (lack.length) noteFailure(`모델:${id}`, `앱 모델 **${id}** 에 없음: ${lack.join(" · ")} — 새 회사 · 새 세대면 공식 문서 → 사내 절 → 추천표 순서로 채운다`);
    else clearFailure(`모델:${id}`);
  }
  for (const k of Object.keys(lock.failing)) if (k.startsWith("모델:") && !ids.includes(k.slice(3))) clearFailure(k);   // 앱에서 빠진 모델
}

// 복사하지 않는 공식 글의 지문만 본다(sources.json "watchFiles") — 라이선스상 저장소에 넣지 못하는 공식 스킬(MiniMax H3 의 h3-prompt-writing:
// 대한민국 제외, 12/14)은 사내 문서가 그 구조를 우리 말로 옮겨 쓴다. 원문이 바뀌면 그 문서를 다시 맞추라고 알린다. 내용은 어디에도 저장하지 않는다.
async function watchFiles() {
  lock.watchFiles ??= {};
  for (const w of sources.watchFiles || []) {
    try {
      const h = crypto.createHash("sha256"), words = [];
      for (const u of w.urls) {
        const res = await fetch(u, { headers: { "User-Agent": "freewill-sync" } });
        if (!res.ok) throw new Error(`${u} ${res.status}`);
        const body = (await res.text()).replace(/\r\n/g, "\n");
        const got = w.doc ? extractDoc(body, w.doc) : w.text ? pageText(body, w.text, u) : body;
        if (brokenDoc(got)) throw new Error(`${u} ${brokenDoc(got)}`);
        h.update(u).update("\0").update(got).update("\0");
        words.push(got);
      }
      const hash = h.digest("hex"), print = textPrint(words.join("\0")), prev = lock.watchFiles[w.name];
      clearFailure(`지문:${w.name}`);
      if (prev && prev.hash !== hash && !w.house) attention.push(`- 🔄 **${w.name}** 원문이 바뀜(${prev.hash.slice(0, 8)} → ${hash.slice(0, 8)}) — 복사하지 않는 공식 글이라 사람이 맞춘다: ${w.note}`);
      if (!prev || prev.hash !== hash) lock.watchFiles[w.name] = { hash, print, seen: today };
      else prev.print = print;
      log(`  지문   ${w.name} ${prev ? (prev.hash === hash ? "같음" : "바뀜") : "처음 — 기록만"}`);
    } catch (e) {
      noteFailure(`지문:${w.name}`, `**${w.name}** 원문 지문을 못 받음: ${e.message}`);
    }
  }
}

// 웹 화면(HTML) 설명서의 글만 — 화면 코드 · 추천 글은 볼 때마다 달라서 from ~ to 사이 글만 지문에 넣는다(12/25 클링 사용 설명서).
export function pageText(html, { from, to }, url = "") {
  const text = html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|[\u200b\ufeff]/g, " ").replace(/\s+/g, " ");
  const a = text.indexOf(from), b = text.lastIndexOf(to);
  if (a < 0 || b <= a || b - a < 2000) throw new Error(`${url} 글을 못 찾음(${from} ~ ${to}) — 화면 틀이 바뀌었는지 확인`);
  return text.slice(a, b).trim();
}

// 시작 지침 길이 — 시작에 꼭 필요한 것만 두는 한도(start-len.mjs 의 START_MAX, 요구 R45). 11/18 에 표 줄이 늘어 두 부분으로 나가는데 아무도 몰랐던 뒤로
// 매일 잰다(사용자 "자동 검사에 넣어"). 12/25 부터 공식 문서 표(VERSIONS.md)는 start 에 넣지 않는다. 넘으면 알림 이슈(저장소 주인 배정), 돌아오면 지운다.
async function checkStartLength() {
  try {
    const { length, limit } = await startGuideLength();
    clearFailure("시작 지침 길이 재기");
    log(`  시작 지침 ${length}자 / 한도 ${limit}자`);
    if (length <= limit) return clearFailure("시작 지침 길이");
    noteFailure("시작 지침 길이", `**시작 지침(start)이 ${length.toLocaleString("en-US")}자 — 한도 ${limit.toLocaleString("en-US")}자를 ${length - limit}자 넘었다.** ` +
      "시작 지침에는 시작에 꼭 필요한 것만 둔다 → 한도를 올리지 말고, 그 단계에서만 필요한 것을 GUIDE.md 에서 `references/` 로 옮기고 `node sync/start-len.mjs` 로 확인");
  } catch (e) {
    noteFailure("시작 지침 길이 재기", `시작 지침 길이를 못 잼 — ${e.message}`);
  }
}

function writeVersions() {
  // '앱 모델 → 가이드' 표. 커넥터 `freewill_guide("versions")` 로 내준다(플러그인 사본에는 이 파일이 같이 들어간다). 시작 지침에는 넣지 않는다(12/25).
  // 손으로 고칠 곳은 sources.json — 이 파일은 매일 새로 쓴다.
  const cell = (s) => String(s ?? "—").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  const fam = (fs_) => (fs_ || []).map((f) => `\`${f}\``).join(" · ");
  const ver = (name) => { const v = lock.skills[name]; return v ? `${v.version || short(v.hash)} · ${v.appliedAt}${houseStale(name) ? " ★" : ""}` : "아직 못 받음"; };
  const official = [
    ...sources.tracked.filter((t) => !t.role && !t.community).map((t) => ({ name: t.skill, kind: "공식 스킬", ...t })),
    ...(sources.docs || []).map((d) => ({ name: d.name, kind: d.store === false ? "공식 문서(원문에서 바로)" : "공식 문서", ...d })),
  ].filter((x) => lock.skills[x.name]);
  const stale = official.some((x) => houseStale(x.name));
  const covered = new Set(official.flatMap((x) => x.families || []));
  const topicOf = (x) => {
    const modes = Object.keys(x.modes || {}).filter((m) => m !== "_common");
    return modes.length
      ? `\`official:${x.name}/<앱 mode>\` — ${modes.map((m) => `\`${m}\``).join(" · ")} (그 모드에 필요한 절만) · 전체 \`official:${x.name}\``
      : `\`official:${x.name}\``;
  };
  const rows = [
    ...official.filter((x) => (x.families || []).length).map((x) =>
      `| ${fam(x.families)} | ${topicOf(x)} | ${cell(x.vendor)} ${x.kind} | ${cell(x.use)} | ${cell(x.skip)} | ${ver(x.name)} |`),
    ...(sources.routes || []).filter((r) => !r.families.some((f) => covered.has(f))).map((r) =>
      `| ${fam(r.families)} | ${r.guides.map((g) => `\`${g}\``).join(" + ")} | 공식 가이드 없음 (${cell(r.vendor)}) | ${cell(r.note)} | — | ${r.guides.some((g) => houseStale(g.replace(/^official:/, "").split("/")[0])) ? "— ★" : "—"} |`),
  ];
  const unknown = official.filter((x) => !(x.families || []).length);
  // 커뮤니티 원본(community: true) — 공식이 아니라 보충 자료. 하위 파일도 topic 으로 같이 적는다(LICENSE 는 빼고).
  const community = sources.tracked.filter((t) => t.community && lock.skills[t.skill]).map((t) => ({ name: t.skill, ...t }));
  // 폴더 안 파일이 여럿이면 폴더별로 묶어 짧게 — `official:higgsfield/templates/seedance/<이름>` (anime-animation · …)
  const subTopics = (name) => {
    const rels = (lock.skills[name]?.files || []).filter((f) => !/^(SKILL|LICENSE)\.md$/.test(f))
      .map((f) => f.replace(/^references\//, "").replace(/\.md$/, ""));
    const byDir = new Map();
    for (const r of rels) {
      const dir = r.includes("/") ? r.slice(0, r.lastIndexOf("/")) : "";
      byDir.set(dir, [...(byDir.get(dir) || []), r.slice(r.lastIndexOf("/") + 1)]);
    }
    return [...byDir].flatMap(([dir, names]) => (!dir || names.length === 1)
      ? names.map((n) => `\`official:${name}/${dir ? `${dir}/` : ""}${n}\``)
      : [`\`official:${name}/${dir}/<이름>\` (${names.join(" · ")})`]);
  };
  const fallback = sources.tracked.find((t) => t.role === "fallback");
  const body = [
    "# 앱 모델 → 공식 프롬프트 가이드",
    "",
    "자동 생성 — 저장소의 `sync/sync.mjs` 가 매일 공식 원본(BytePlus·Google·OpenAI·HappyWan 스킬 목록과 문서)과 비교해 새로 쓴다.",
    "손으로 고치지 말 것(바꿀 것은 `sync/sources.json`). 공식 원본에 새 가이드가 올라오면 다음 동기화 때 이 표에 저절로 붙는다.",
    "",
    "쓰는 법은 사내 절(`seedance-prompting.md` · `image-prompting.md` — 지침 4단계)이 먼저고 거기에 모드마다 다 있다. 이 표는 그 절의 근거인 공식 원문이다 —",
    "예시를 더 보거나 새 기능을 확인할 때 앱 모델 ID 에 왼쪽 글자(정규식)가 들어가는 줄의 가이드를 `freewill_guide(\"<topic>\")` 로 받는다(길면 part 이어서). 사내 절과 다르면 새로 바뀐 것일 수 있으니 한도는 앱 설명서로 확인한다.",
    "",
    ...(stale ? ["★ = 사내 절을 맞춘 뒤 공식이 바뀌었다 — 사내 절 다음에 이것도 읽고, 다른 곳은 앱 규칙 안에서 공식 쪽으로.", ""] : []),
    "| 앱 모델 ID 에 이게 들어가면 | 가이드 (topic) | 만든 곳 | 쓰는 부분 | 건너뛰는 부분 | 버전 · 반영일 |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    ...(unknown.length ? [
      "모델 하나에 매이지 않은 공식 가이드(작업 종류용) · 모델 계열을 못 짐작한 새 공식 가이드 — 설명을 보고 맞는 작업 · 모델이면 쓴다:",
      "",
      ...unknown.map((x) => `- \`official:${x.name}\` (${x.vendor})${x.use && x.use !== "전체" ? ` — ${cell(x.use)}` : ""} — ${ver(x.name)}`),
      "",
    ] : []),
    ...(community.length ? [
      "**커뮤니티 참고 가이드(MIT)** — 모델 회사 공식이 아니다. 사내 쓰는 법(`seedance-prompting`)·공식 가이드를 보충하는 작성법·어휘로 쓰고,",
      "그 안의 형식·길이 규칙, 다른 플랫폼 파라미터, `@Image 1` 표기는 따르지 않는다(사용자 지시 > 앱 규칙 > 사내 쓰는 법이 먼저).",
      "",
      "| 가이드 (topic) | 만든 곳 | 쓰는 부분 | 건너뛰는 부분 | 버전 · 반영일 |",
      "|---|---|---|---|---|",
      ...community.map((x) => `| \`official:${x.name}\`${subTopics(x.name).length ? ` · ${subTopics(x.name).join(" · ")}` : ""} | ${cell(x.vendor)} | ${cell(x.use)} | ${cell(x.skip)} | ${ver(x.name)} |`),
      "",
    ] : []),
    "**표에 없는 모델(새로 들어온 모델)** — ① 같은 회사·같은 계열의 가장 가까운 가이드(예: 새 시댄스 버전이면 가장 최근 시댄스 가이드)",
    fallback
      ? `② 힉스필드 \`official:${fallback.skill}/prompt-engineering\`(기본 원칙) · \`official:${fallback.skill}/model-catalog\`(모델별 성격) ③ 사용자에게 "이 모델 공식 가이드는 아직 연결 전" 이라고 한 줄 알린다.`
      : "② 사용자에게 \"이 모델 공식 가이드는 아직 연결 전\" 이라고 한 줄 알린다.",
    "",
  ].join("\n");
  fs.mkdirSync(OFFICIAL_DIR, { recursive: true });
  fs.writeFileSync(path.join(OFFICIAL_DIR, "VERSIONS.md"), body);
}

function bumpVersion() {
  // Codex·ChatGPT 용 매니페스트는 version 이 있어야 해서 공식 스킬이 바뀔 때마다 올린다.
  const codexJson = path.join(PLUGIN_DIR, ".codex-plugin", "plugin.json");
  if (fs.existsSync(codexJson)) {
    const cx = readJson(codexJson);
    const [x, y, z] = String(cx.version || "0.1.0").split(".").map((n) => parseInt(n, 10) || 0);
    cx.version = `${x}.${y}.${z + 1}`;
    writeJson(codexJson, cx);
    log(`  Codex 플러그인 버전 → ${cx.version}`);
  }
  // Claude 쪽은 version 을 비워 둬서 커밋마다 새 버전으로 잡힌다(커밋 SHA 기준) — 그럼 할 일이 없다.
  // 누가 version 을 박아 넣으면 그때부터는 올려 줘야 설치된 쪽이 새 버전을 받는다.
  const p = readJson(PLUGIN_JSON);
  if (!p.version) return;
  const [a, b, c] = String(p.version).split(".").map((n) => parseInt(n, 10) || 0);
  p.version = `${a}.${b}.${c + 1}`;
  writeJson(PLUGIN_JSON, p);
  if (fs.existsSync(MARKETPLACE_JSON)) {
    const m = readJson(MARKETPLACE_JSON);
    for (const pl of m.plugins || []) if (pl.name === p.name && pl.version) pl.version = p.version;
    writeJson(MARKETPLACE_JSON, m);
  }
  log(`  플러그인 버전 → ${p.version}`);
}

function versionOf(dir) {
  const text = fs.readFileSync(path.join(dir, "SKILL.md"), "utf8");
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "";
  return fm.match(/^\s*(?:skill_version|version):\s*["']?([0-9][\w.-]*)/m)?.[1] || null;
}

function copyDir(from, to) {
  // fs.cpSync 를 쓰지 않는다 — Windows 의 Node 25 에서 한글이 든 경로(…\기획 파일\…)로
  // 복사하면 아무 메시지 없이 프로세스가 죽었다(종료 코드 127). 파일 단위 복사는 멀쩡하다.
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

function snapshot(dir) {
  const out = new Map();
  for (const f of walk(dir)) out.set(path.relative(dir, f), fs.readFileSync(f, "utf8").split(/\r?\n/));
  return out;
}
function diffStats(before, after) {
  // 줄 단위 대략치 — 몇 줄이 들고 났는지만 본다.
  let files = 0, add = 0, del = 0;
  for (const k of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(k) || [], b = after.get(k) || [];
    const count = (xs) => xs.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
    const ca = count(a), cb = count(b);
    let plus = 0, minus = 0;
    for (const [x, n] of cb) plus += Math.max(0, n - (ca.get(x) || 0));
    for (const [x, n] of ca) minus += Math.max(0, n - (cb.get(x) || 0));
    if (plus || minus) files++;
    add += plus; del += minus;
  }
  return { files, add, del };
}
function short(h) { return h ? `#${String(h).slice(0, 8)}` : "?"; }
function readJson(p) { return JSON.parse(fs.readFileSync(p, "utf8").replace(new RegExp("^" + String.fromCharCode(0xfeff)), "")); }
function writeJson(p, v) { fs.writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`); }

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
