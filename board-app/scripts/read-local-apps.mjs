#!/usr/bin/env node
// 이 PC 에 깔린 나노바나나·시댄스에서 "지금 이 앱의" 규칙을 읽어 온다.
//
// 저장소가 아니라 로컬 앱을 보는 이유: 생성은 이 PC 의 앱이 한다. 저장소에 새 기능이 올라가
// 있어도 이 PC 가 아직 업데이트 전이면 그 기능은 없다. 그래서 규칙은 항상 로컬 앱에서 읽고,
// 저장소(GitHub 릴리즈)는 "업데이트가 있다"고 알려줄 때만 쓴다.
//
// 읽기만 한다. 나노바나나의 /api/status 와 /api/events 는 절대 부르지 않는다 — status 는 읽는
// 순간 앱의 '창 닫기 요청' 신호를 지우고, events 는 꺼내 가는 큐라 앱 화면의 팝업을 가로챈다.
//
//   node read-local-apps.mjs              두 앱 다
//   node read-local-apps.mjs nanobanana   나노바나나만
//   node read-local-apps.mjs seedance     시댄스만
//   node read-local-apps.mjs --model <id> 그 모델 하나만(앱 사양 전문 + 추천 + 값) — 작고 빠르다
//   --json                                마크다운 대신 JSON 객체 하나(로컬 MCP 서버의 도구용). --json --model <id> 도 된다

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// 모델 카탈로그(추천 · 공식 값) — 커넥터가 아래 줄을 JSON 으로 바꿔 내려준다(FREEWILL_GUIDE 와 같은 방식).
// 커넥터 없이 시험할 때는 환경변수 FREEWILL_CATALOG_FILE 에 같은 모양의 JSON 파일 경로. 둘 다 없으면 카탈로그 없이 예전 그대로 출력한다.
const FREEWILL_CATALOG = null;
const CATALOG = (() => {
  try {
    return FREEWILL_CATALOG ?? (process.env.FREEWILL_CATALOG_FILE ? JSON.parse(fs.readFileSync(process.env.FREEWILL_CATALOG_FILE, "utf8").replace(/^\uFEFF/, "")) : null);
  } catch { return null; }
})();

const ARGS = process.argv.slice(2);
const mi = ARGS.indexOf("--model");
const ONLY_MODEL = mi >= 0 ? ARGS[mi + 1] || "" : null;
const JSON_MODE = ARGS.includes("--json");
// --json 일 때 읽은 값을 모으는 곳 (마크다운 출력은 그대로 두고 옆에서 채운다)
const J = { apps: {}, models: [] };
const which = ARGS.find((a, i) => !a.startsWith("--") && !(mi >= 0 && i === mi + 1)) || "all";
// 주소를 바꾸는 환경변수는 시험용이다 (가짜 서버로 읽기 부분을 확인할 때).
const NB = process.env.FREEWILL_NB_URL || "http://127.0.0.1:5656";
const SD = process.env.FREEWILL_SD_URL || "http://127.0.0.1:3000";

// ------------------------------------------------------------------ 나노바나나

async function nanobanana() {
  const out = ["## 나노바나나 (이미지)"];
  const [probe, latest] = await Promise.all([reach(`${NB}/api/version`, 1500), latestRelease("freewill-nanobanana")]);
  const ver = probe.json;
  const A = J.apps.nanobanana = { running: false, version: null, latest: latest || null, updateAvailable: false, currentTab: null, tabs: [], inFlight: null, sendable: false, notes: [] };
  if (!ver) {
    A.notes.push(probe.off ? "꺼져 있음 — 규칙·설정을 읽으려면 나노바나나를 켜 달라고 할 것" : `연결 못 함 (${probe.code}) — 실행 환경이 네트워크를 막았을 수 있다. 허용된 상태로 다시 실행할 것`);
    out.push(probe.off
      ? "- **꺼져 있음** — 이 PC 앱의 규칙·설정을 읽으려면 나노바나나를 켜 달라고 할 것. 그 전까지는 `references/app-rules.md` 스냅샷."
      : `- **연결 못 함 (${probe.code})** — ${BLOCKED}`);
    if (latest) out.push(`- 최신 릴리즈: ${latest}`);
    return out;
  }
  out.push(`- 실행 중 · 이 PC 버전 **${ver.version}**${releaseNote(ver.version, latest)}`);
  A.running = true; A.version = ver.version; A.updateAvailable = !!(latest && compareVersions(ver.version, latest) < 0);

  const [catalog, projects, settings, js] = await Promise.all([
    getJson(`${NB}/api/billing/catalog`, 3000),
    getJson(`${NB}/api/projects`, 1500),
    getJson(`${NB}/api/settings`, 1500),
    getText(`${NB}/static/app.js`, 4000),
  ]);
  const tabs = projects?.projects || [];
  const tab = tabs.find((p) => p.pid === projects.active);
  if (tab) out.push(`- 지금 탭: "${tab.name}"${tab.generating ? ` (생성 중 ${tab.done}/${tab.total})` : ""}`);
  // 탭마다 과금이 따로다 — 앱 화면의 이름으로(명단을 못 읽으면 id)
  const named = (id, list) => list?.find((x) => x.id === id)?.name || id;
  if (JSON_MODE) {
    A.currentTab = tab?.name ?? null;
    A.tabs = tabs.map((t) => { const ok = !!(t.billing_team_id && t.billing_project_id); return { name: t.name, billing: ok ? `${named(t.billing_team_id, catalog?.teams)} · ${named(t.billing_project_id, catalog?.projects)}` : null, confirmed: ok }; });
    A.inFlight = projects ? tabs.reduce((n, t) => n + (t.generating ? Math.max(0, (t.total || 0) - (t.done || 0)) : 0), 0) : null;
    A.sendable = !!(tab && tab.billing_team_id && tab.billing_project_id);
    if (tabs.some((t) => !(t.billing_team_id && t.billing_project_id))) A.notes.push("과금이 안 골라진 탭이 있다 — send-to-nanobanana --choices 명단으로 사용자에게 묻는다");
    A.notes.push("과금은 짐작해 넣지 않는다");
    for (const t of projects?.waiting_tabs || []) A.notes.push(`연결 대기 탭 "${t.name}" — 저장 폴더가 연결되지 않아 아직 안 열렸다. 새로 만들지 말고 사용자에게 드라이브를 물을 것`);
    if (projects?.restoring) A.notes.push("앱이 지난 탭을 여는 중 — 탭 목록이 덜 왔을 수 있다. 잠시 뒤 다시 읽을 것");
    if (settings) A.settings = { model: settings.model, resolution: settings.resolution, aspect: settings.aspect, count: settings.count, refLimit: settings.ref_limit ?? null, note: "사람이 앱 탭에서 쓰는 값 — MCP 요청에는 안 쓰인다" };
  }
  if (tabs.length) {
    out.push("- 탭 · 과금:");
    for (const t of tabs) {
      out.push(`  - "${t.name}" — ${t.billing_team_id && t.billing_project_id ? `${named(t.billing_team_id, catalog?.teams)} · ${named(t.billing_project_id, catalog?.projects)}` : "**안 골라짐**"}`);
    }
    out.push("- 어느 탭에 둘지 · 안 골라진 탭의 과금은 `send-to-nanobanana --choices` 명단으로 사용자에게 묻는다. 과금은 짐작해 넣지 않는다.");
  }
  const specs = js ? cutAfter(js, SPECS_DEF, "{", "}") : null;
  const parsed = specs ? parseSpecs(specs) : [];
  // 앱이 회사마다 정한 최고 모델(모델 메뉴의 별표, v2026-11-0502~) — 있으면 이것이 정답, 없는 계열 · 옛 앱은 이름으로 고른다
  const pinned = js?.match(/SOTA_MODELS\s*=\s*\[([^\]]*)\]/)?.[1].match(/[\w.-]+/g) || [];
  if (settings) {
    const s = settings;
    for (const t of projects?.waiting_tabs || []) out.push(`- 연결 대기 탭 "${t.name}" — 저장 폴더가 연결되지 않아 아직 안 열렸다. 새로 만들지 말고 사용자에게 드라이브를 물을 것`);
    if (projects?.restoring) out.push("- 앱이 지난 탭을 여는 중 — 위 탭 목록이 아직 덜 왔을 수 있다. 없는 탭으로 단정하지 말고 잠시 뒤 다시 읽을 것");
    out.push("- 아래 '지금 설정'은 사람이 앱 탭에서 쓰는 값 — MCP 요청에는 안 쓰인다. jobs.json 에 비운 칸은 그 모델의 맨 위 · 기본(`send-to-nanobanana --dry-run` 줄에 나온 값이 실제 값)");
    out.push(`- 지금 설정: 모델 \`${s.model}\` · 해상도 ${s.resolution} · 비율 ${s.aspect}` +
      `${s.quality && parsed.find((m) => m.id === s.model)?.fields.includes("qualities") ? ` · 품질 ${s.quality}` : ""}${s.complexity && parsed.find((m) => m.id === s.model)?.fields.includes("complexities") ? ` · complexity ${s.complexity}` : ""}${s.output_format && s.output_format !== "png" ? ` · 형식 ${s.output_format}` : ""} · 장수 ${s.count} · 레퍼런스 상한 ${s.ref_limit ?? "?"}` +
      `${s.openai_bg_transparent ? " · 투명 배경" : ""}`);
    if (s.output_dir) out.push(`- 저장 폴더: ${s.output_dir}`);
    if (s.gif_limits?.sizes) {
      out.push(`- GIF · SVG(GPT 2.6 이상, 시켰을 때만 — \`references/image-prompting.md\` 9절): GIF 크기별 최대 프레임 ${(s.gif_limits.order || Object.keys(s.gif_limits.sizes)).map((k) => `${k} ${s.gif_limits.sizes[k]}`).join(" · ")}, ` +
        `프레임당 ${(s.gif_limits.frame_ms || []).join("~")}ms. SVG 는 레퍼런스 불가`);
    }
  }
  if (JSON_MODE) for (const m of parsed) addModel("nanobanana", "image", m.id, m.id, nbSpecs(m));
  if (parsed.length) {
    out.push("", "### 계열 SOTA — 모델 추천은 이것부터 (이 PC 앱 기준)", ...sotaLines(parsed.map((m) => m.id), pinned).map((l) => `- ${l}`),
      "- 문서에 적힌 모델 이름으로 짐작하지 않는다. 사용자가 모델을 말하면 그것이 먼저, 빠른 시안이면 '빠른 것'.");
    const fresh = [...new Set(parsed.flatMap((m) => m.fields))].filter((f) => !KNOWN_SPEC_FIELDS.has(f));
    if (fresh.length) {
      out.push(`- **사내 문서에 아직 없는 앱 옵션: ${fresh.map((f) => `\`${f}\` (${parsed.filter((m) => m.fields.includes(f)).map((m) => m.id).join(", ")})`).join(" · ")}** — ` +
        "쓰는 법은 image-prompting 의 그 모델 절에서 본다. jobs.json 에 앱 설정 이름으로 적으면 보내기 스크립트가 그대로 넘긴다");
    }
  }
  if (specs && CATALOG && parsed.length) {
    out.push("", "### 모델 목록 (등급 · 순위 순) — 한 모델의 앱 사양 전문 · 값은 `node read-local-apps.mjs --model <id>`",
      ...sortByRank(parsed.map((m) => m.id)).map((id) => nbLine(parsed.find((m) => m.id === id))));
  } else if (specs) out.push("", "### 모델 사양 — 앱 화면 코드 `MODEL_SPECS` 원문", "```js", `MODEL_SPECS = ${specs}`, "```");
  else out.push("- 모델 사양을 앱 화면 코드에서 찾지 못함 → 스냅샷을 쓰고 앱 화면으로 확인");
  return out;
}

// ------------------------------------------------------------------ 시댄스

async function seedance() {
  const out = ["## 시댄스 (영상)"];
  const res = seedanceResources();
  const version = res ? asarVersion(path.join(res, "app.asar")) : null;
  const [probe, latest] = await Promise.all([reach(`${SD}/api/team`, 1500), latestRelease("freewill-seedance")]);
  const team = probe.json;
  const A = J.apps.seedance = { running: !!team, version, latest: latest || null, updateAvailable: !!(version && latest && compareVersions(version, latest) < 0), project: null, billing: null, sendable: false, models: null, manualVersion: null, notes: [] };
  if (!team && !probe.off) A.notes.push(`연결 못 함 (${probe.code}) — 실행 환경이 네트워크를 막았을 수 있다. 허용된 상태로 다시 실행할 것`);
  if (!team && !probe.off) out.push(`- **연결 못 함 (${probe.code})** — ${BLOCKED}`);
  // 개인판(본인 키로 쓰는 공개 배포판, 26.10.2005~)에는 MCP 가 붙지 않는다(사용자 11/23) — 상태 · 설명서 · 화면 코드를 읽지 않는다
  if (team?.team === "개인") {
    A.notes.push("개인판이 응답함 — MCP 대상 아님. 회사판(Freewill Seedance 2.0)을 켜 달라고 할 것");
    out.push("- **개인판(Freewill Seedance Personal)이 응답함 — MCP 대상 아님.** 프리윌 스튜디오 MCP 는 회사판 시댄스에만 붙는다(send-to-seedance 도 멈춘다). " +
      "MCP 로 만들려면 회사판(Freewill Seedance 2.0)을 켜 달라고 하고, 개인판은 앱 화면에서 직접 쓰게 한다. 개인판에 붙는 다른 길을 찾지 말 것.");
    return out;
  }

  if (!res && !team) {
    out.push("- **설치돼 있지 않거나 찾지 못함** — 사용자에게 시댄스 설치 여부를 확인할 것.");
    A.notes.push("설치돼 있지 않거나 찾지 못함 — 사용자에게 시댄스 설치 여부를 확인할 것");
    if (latest) out.push(`- 최신 릴리즈: ${latest}`);
    return out;
  }
  out.push(`- ${team ? "실행 중" : probe.off ? "꺼져 있음 (설치 파일에서 읽음)" : "연결 못 함 (설치 파일에서 읽음)"} · 이 PC 버전 **${version || "?"}**${releaseNote(version, latest)}`);
  if (team?.known) out.push(`- 팀: ${team.team}`);
  if (!team) A.notes.push(probe.off ? "꺼져 있음 (설치 파일에서 읽음) — 보내려면 앱을 켜야 한다" : "연결 못 함 (설치 파일에서 읽음)");
  A.notes.push("어느 사이드바 프로젝트에 둘지는 send-to-seedance --choices 명단으로 묻는다. 과금은 앱 전체에 하나고 사람이 앱에서 고른다 — 권한 없는 모델은 앱이 막는다");
  out.push("- 어느 사이드바 프로젝트에 둘지는 `send-to-seedance --choices` 명단으로 사용자에게 묻는다. 과금('프로젝트 코드')은 앱 전체에 하나고 사람이 앱에서 고른다 — 권한 없는 모델은 앱이 막는다.");
  // 자동 보내기(에이전트 작업함, 26.10.304~). 켜져 있으면 지금 화면 상태까지, 꺼져 있으면 버전으로만 판단한다.
  const agent = team ? await getJson(`${SD}/api/agent/status`, 1500) : null;
  if (agent?.ok) {
    const where = !agent.screenAlive ? "앱 화면이 응답하지 않음(창이 닫혔나?)"
      : !agent.project ? "열린 프로젝트 없음"
      : `프로젝트 "${agent.project}" · 과금 ${agent.billing ? `"${agent.billing}"` : "**선택 안 됨 — 앱에서 먼저 고르게 할 것**"}${agent.composer === false ? " · 갤러리 화면" : ""}`;
    out.push(`- 자동 보내기: **가능** (send-to-seedance) — ${where}`);
    A.project = agent.project || null; A.billing = agent.billing || null;
    A.sendable = !!(agent.screenAlive && agent.project && agent.billing && agent.billingReady !== false);
    A.notes.push(`자동 보내기 가능 — ${where.replace(/\*\*/g, "")}`);
    if (agent.billingReady === false) A.notes.push("앱이 프로젝트 코드 목록(시트)을 아직 못 받아 요청을 가져가지 못한다 — 앱의 인터넷 · 시트 연결을 확인해 달라고 할 것");
    A.notes.push("앱에서 가져오는 건 과금뿐 — 모델 · 모드 · 초안 · 해상도 · 비율 · 길이 · 개수 · 오디오 · 출력 형식(고를 수 있는 모델만 — FLUX · Muse · MiniMax · Omni 는 칸이 없어 적으면 멈춘다)을 jobs.json 에 전부 적는다(비면 보내지 않는다)");
    if (Array.isArray(agent.allowedModels)) { A.models = agent.allowedModels; if (agent.fourK) A.notes.push("4K 가능"); }
    if (agent.billingReady === false) out.push("- 앱이 프로젝트 코드 목록(시트)을 아직 못 받아 요청을 가져가지 못한다 — 앱의 인터넷 · 시트 연결을 확인해 달라고 할 것");
    out.push("- 앱에서 가져오는 건 과금(프로젝트 코드)뿐 — 프로젝트의 지금 설정은 쓰지 않는다. 모델 · 모드 · 초안 · 해상도 · 비율 · 길이 · 개수 · 오디오 · 출력 형식(고를 수 있는 모델만 — FLUX · Muse · MiniMax · Omni 는 칸이 없어 적으면 멈춘다)을 jobs.json 에 전부 적는다(비면 보내지 않는다)");
    if (Array.isArray(agent.allowedModels)) out.push(`- 이 과금 프로젝트로 쓸 수 있는 모델: ${agent.allowedModels.join(", ") || "(없음)"}${agent.fourK ? " · 4K 가능" : ""}`);
    if (agent.allowedModels?.length) out.push(`- 계열 SOTA(모델 추천은 이것부터): ${sotaLines(agent.allowedModels).join(" / ")}`);
    // 앱이 직접 낸 사용 설명서가 있으면 그게 정답이다 — 화면 코드를 긁어 올 필요가 없다.
    const manual = await getJson(`${SD}/api/agent/manual`, 3000);
    if (manual?.ok && manual.text) {
      const running = manual.manual?.appVersion;
      if (running && version && running !== version) out.push(`- 지금 떠 있는 앱은 **${running}** — 설치 파일(${version})과 다르다(업데이트 직후이거나 개발 실행). 아래 설명서가 지금 앱 기준이다.`);
      A.manualVersion = manual.version || null;
      out.push(`- 앱 사용 설명서 버전 **${manual.version}** — 보낼 때 jobs.json 의 "manual" 에 그대로 적는다(앱이 바뀌면 앱이 다시 읽으라고 돌려보낸다).`);
      const body = manual.text.replace(/^# .*\n/, "");
      const sdAll = seedanceSplit(body);
      if (JSON_MODE) for (const m of sdAll?.models || []) addModel("seedance", "video", m.id, m.name, sdSpecs(m.text));
      const sd = CATALOG ? sdAll : null;
      if (sd?.models.length) {
        out.push("", "### 앱이 낸 사용 설명서 (모델별 사양 · 모드 표는 아래 목록 밖 — `node read-local-apps.mjs --model <id>`)", "", sd.head.trimEnd(),
          "", "### 모델 목록 (등급 · 순위 순)", ...sortByRank(sd.models.map((m) => m.id)).map((id) => sdLine(sd.models.find((m) => m.id === id))));
      } else out.push("", "### 앱이 낸 사용 설명서", "", body);
      return out;
    }
  } else if (version && compareVersions(version, "26.10.304") >= 0) {
    A.notes.push(team ? "자동 보내기: 작업함 응답 없음, 앱을 다시 켜 볼 것" : "자동 보내기: 이 버전은 가능하지만 보내려면 앱을 켜야 한다");
    out.push(`- 자동 보내기: 이 버전은 가능 (send-to-seedance) — ${team ? "작업함 응답 없음, 앱을 다시 켜 볼 것" : "보내려면 앱을 켜야 한다"}`);
  } else {
    A.notes.push("자동 보내기 안 됨 — 26.10.304 이상 필요(앱을 껐다 켜면 업데이트). 그 전엔 설정·프롬프트를 정리해 옮겨 적게 한다");
    out.push("- 자동 보내기: **안 됨** — 26.10.304 이상 필요(앱을 껐다 켜면 업데이트). 그 전엔 설정·프롬프트를 정리해 옮겨 적게 한다.");
  }

  // 화면 코드: 켜져 있으면 앱이 서빙하는 것, 아니면 설치 폴더의 것. 같은 파일이다.
  let bundle = null;
  if (team) {
    const html = await getText(`${SD}/`, 2000);
    const src = html?.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    if (src) bundle = await getText(`${SD}${src}`, 8000);
    // 앱 화면 코드가 index-*.js 와 App-*.js 로 나뉘었다(26.12.2x~) — 모델 목록은 App 쪽에 있다
    const part = bundle && !bundle.includes('id:"dreamina-seedance-') && bundle.match(/["'`]\.\/(App-[^"'`]+\.js)["'`]/)?.[1];
    if (part) bundle = await getText(`${SD}/assets/${part}`, 8000);
  }
  if (!bundle && res) {
    const dir = path.join(res, "dist", "assets");
    // 이름이 아니라 내용으로 고른다 — 모델 목록이 든 파일(빌드마다 index-* · App-* 로 나뉘는 꼴이 바뀐다)
    const files = !fs.existsSync(dir) ? [] : fs.readdirSync(dir).filter((n) => n.endsWith(".js")).map((n) => path.join(dir, n)).sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
    for (const f of files) { const t = fs.readFileSync(f, "utf8"); if (t.includes('id:"dreamina-seedance-')) { bundle = t; break; } }
  }
  const rules = bundle ? seedanceRules(decodeEscapes(bundle)) : null;
  // 설명서가 없어 화면 코드에서 읽은 경우 — 모델 목록 코드 조각을 그대로(구조를 지어내지 않는다)
  if (JSON_MODE && rules?.length) {
    const list = rules.find(([t]) => t === "모델 목록")?.[1] || "";
    const hits = [...list.matchAll(/\{id:"([^"]+)",name:"([^"]+)"/g)];   // 회사 이름으로 거르지 않는다 — 새 회사 모델이 빠지지 않게
    hits.forEach((h, i) => { const seg = list.slice(h.index, i + 1 < hits.length ? hits[i + 1].index : list.length); if (/retired:(?:!0|true)/.test(seg) || h[1] === "magi-2") return; addModel("seedance", "video", h[1], seg.match(/name:"([^"]+)"/)?.[1] || h[1], { raw: seg.slice(0, 2000) }); });
  }
  if (!rules?.length) {
    out.push("- 모델 규칙을 화면 코드에서 찾지 못함 → 스냅샷을 쓰고 앱 화면으로 확인");
    return out;
  }
  out.push("", "### 모델 규칙 — 앱 화면 코드에서 잘라 온 원문 (압축된 코드라 이름이 짧다)");
  for (const [title, code] of rules) out.push("", `**${title}**`, "```js", code, "```");
  return out;
}

// ------------------------------------------------------------------ 모델 카탈로그 (추천 · 값)

const TIER_ORDER = { sota: 0, recommended: 1, other: 2 };
const TIER_NAME = { sota: "SOTA", recommended: "추천", other: "기타" };
const recOf = (id) => CATALOG?.recommend?.[id] || null;
// 등급 먼저, 같은 등급이면 순위. 카탈로그에 없는 모델(추천 미정)은 맨 뒤(앱에 나온 차례 그대로).
function sortByRank(ids) {
  const key = (id) => { const r = recOf(id); return r ? [TIER_ORDER[r.tier] ?? 2, r.rank ?? 999] : [9, 0]; };
  return ids.map((id, i) => [id, i]).sort(([a, i], [b, j]) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || i - j; }).map(([id]) => id);
}
const recText = (id) => { const r = recOf(id); return r ? `${TIER_NAME[r.tier] || r.tier}${r.rank != null ? ` ${r.rank}위` : ""}${r.useFor?.length ? ` · ${r.useFor.join(", ")}` : ""}` : "추천 미정"; };
function priceText(id, withBasis) {
  const p = CATALOG?.pricing?.[id];
  if (!p) return "값 미확인";
  const suf = p.unit === "per_second" ? "/초" : "";
  const parts = [];
  // 품질마다 값이 다르면(FLUX · Ideogram) 앱에서 고르는 해상도(1K · 2K · 4K)만 품질별로
  const mains = (o) => Object.entries(o).filter(([k]) => !/\./.test(k)).map(([k, v]) => `${k} $${v}`).join(" · ");
  if (p.byQuality) parts.push(...Object.entries(p.byQuality).map(([q, o]) => `${q} ${mains(o)}${suf}`));
  else if (p.byResolution) parts.push(...Object.entries(p.byResolution).map(([k, v]) => `${k} $${v}${suf}`));
  if (p.withRefByQuality) parts.push(`레퍼런스가 있으면 ${Object.entries(p.withRefByQuality).map(([q, o]) => `${q} ${mains(o)}`).join(" / ")}${suf}`);
  if (p.refOnceUsd) parts.push(`레퍼런스 쓰면 +$${p.refOnceUsd}(장수와 상관없이)`);
  if (p.pixelTiers?.length) parts.push(...p.pixelTiers.map((t) => `${t.maxPixels ? `~${+(t.maxPixels / 1e6).toFixed(1)}MP` : "그 위"} $${t.usd}`));
  if (p.perImageUsd != null) parts.push(`장당 $${p.perImageUsd}`);
  if (p.refImageUsd) parts.push(`레퍼런스 그림 +$${p.refImageUsd}${p.refNote ? `(${p.refNote})` : ""}`);
  // 넣은 영상이 있으면 초당 값이 바뀌고 과금 초가 느는 표(클링 4.0) · HDR 더하는 값
  const tbl = (o) => Object.entries(o).map(([k, v]) => `${k} $${v}`).join(" · ");
  if (p.withVideoByResolution) parts.push(`넣은 영상이 있으면 ${tbl(p.withVideoByResolution)}${suf}${p.withVideoSeconds ? `(과금 초 ${p.withVideoSeconds})` : ""}`);
  // FLUX 3 Video — 이어 만들기 · 초안은 값이 따로(12/25)
  if (p.extendByResolution) parts.push(`이어 만들기 ${tbl(p.extendByResolution)}${suf}`);
  if (p.draftByResolution) parts.push(`초안 ${tbl(p.draftByResolution)}${suf}`);
  if (p.hdrByResolution) parts.push(`HDR 더하면 +${tbl(p.hdrByResolution)}${suf}`);
  if (p.silentByResolution) parts.push(`소리 끄면 ${tbl(p.silentByResolution)}${suf}`);
  let t = parts.join(" · ");
  if (p.unit === "per_mtok") t = "토큰 값만 공개 — 장당 어림" + (t ? ` ${t}` : "");
  else if (!t) t = "값 미확인";
  else if (p.approx) t += " (어림)";
  if (withBasis && p.basis) t += ` — ${p.basis}`;
  return t;
}
function nbLine(m) {
  const res = m.block.match(/resolutions:\s*\[([^\]]*)\]/)?.[1].match(/[\w.]+/g);
  const ref = m.block.match(/refLimit:\s*(\d+)/)?.[1], start = m.block.match(/\bstartResolution:\s*"([^"]+)"/)?.[1];   // 시작 해상도(앱 v2026-12-0901~ — 비우면 이 값)
  const extra = [listOf(m.block, "qualities")?.length ? `품질 ${listOf(m.block, "qualities").join("/")}` : "", /\bshowBackground:\s*true/.test(m.block) ? "투명" : "", listOf(m.block, "formats")?.includes("gif") ? "GIF/SVG" : "", /\bsource:\s*true/.test(m.block) ? "원본 크기" : "", customOf(m.block) ? "custom 크기" : ""].filter(Boolean);
  return `- \`${m.id}\` · ${recText(m.id)}${res ? ` · 해상도 ${res.join("/")}${start ? `(비우면 ${start})` : ""}` : ""}${ref ? ` · 레퍼런스 상한 ${ref}장` : ""}${listOf(m.block, "opts")?.length ? ` · 전용 칸 ${listOf(m.block, "opts").join("/")}` : ""}${extra.length ? ` · ${extra.join(" · ")}` : ""} · ${priceText(m.id)}`;
}
// 시댄스 설명서: '## 모델' 앞이 공통 규칙 · 설정 키 · 명령, 뒤가 '### 이름 · `id`' 모델별 절
function seedanceSplit(body) {
  const at = body.search(/^## 모델\s*$/m);
  if (at < 0) return null;
  const rest = body.slice(at), heads = [...rest.matchAll(/^### (.+?) · `([^`]+)`\s*$/gm)];
  const models = heads.map((h, i) => ({ id: h[2], name: h[1], text: rest.slice(h.index, i + 1 < heads.length ? heads[i + 1].index : rest.length).trimEnd() }));
  return { head: body.slice(0, at), models };
}
function sdLine(m) {
  const spec = m.text.match(/^- 길이 (.*?) · 해상도 (.*?)(?: · 기본[^\n]*)?$/m);
  const res = spec?.[2].replace(/\s*\([^)]*\)/g, "");
  return `- \`${m.id}\` (${m.name}) · ${recText(m.id)}${spec ? ` · 길이 ${spec[1]} · 해상도 ${res}` : ""} · ${priceText(m.id, true)}`;
}
// ---- --json 도우미: 모델 한 줄(추천 · 값 · 사양)을 한 모양으로
const listOf = (b, k) => { const m = b.match(new RegExp(`\\b${k}:\\s*\\[([^\\]]*)\\]`)); return m ? [...m[1].matchAll(/"([^"]*)"|'([^']*)'/g)].map((x) => x[1] ?? x[2]) : undefined; };
const strOf = (b, k) => b.match(new RegExp(`\\b${k}:\\s*"([^"]*)"`))?.[1];
// 픽셀을 직접 적는 비율(custom) — 한도가 모델 표에 있으면 숫자로, 비율 목록에만 있으면 true(숫자는 app-rules)
const customOf = (b) => { const c = b.match(/\bcustom:\s*\{([^}]*)\}/)?.[1]; return c ? Object.fromEntries([...c.matchAll(/(\w+):\s*([\d.]+)/g)].map((x) => [x[1], Number(x[2])])) : listOf(b, "aspects")?.includes("custom") || undefined; };
function nbSpecs(m) {
  const b = m.block, ref = b.match(/\brefLimit:\s*(\d+)/)?.[1];
  return { aspects: listOf(b, "aspects"), resolutions: listOf(b, "resolutions"), counts: listOf(b, "counts")?.map(Number), refLimit: ref ? Number(ref) : undefined,
    formats: listOf(b, "formats"), qualities: listOf(b, "qualities"), options: listOf(b, "opts"), sourceSize: /\bsource:\s*true/.test(b) || undefined, transparent: /\bshowBackground:\s*true/.test(b) || undefined, custom: customOf(b), complexities: listOf(b, "complexities"),
    defaultAspect: strOf(b, "defaultAspect"), defaultResolution: strOf(b, "defaultResolution"), startResolution: strOf(b, "startResolution"), defaultQuality: strOf(b, "defaultQuality"), defaultComplexity: strOf(b, "defaultComplexity"),
    hint: strOf(b, "hint"), fields: m.fields };
}
function sdSpecs(text) {
  const spec = text.match(/^- 길이 (.*?) · 해상도 (.*?)(?: · 기본([^\n]*))?$/m);
  const modes = [...text.matchAll(/^\| `([^`|]+)` \| ([^|]*) \| ([^|]*) \| ([^|]*) \| ([^|]*) \|$/gm)].map((x) => ({ id: x[1], name: x[2].trim(), refs: x[3].trim(), conditions: x[4].trim(), lastFrame: x[5].trim() }));
  const fmt = text.match(/^- 출력 형식\(output_format\): (.*)$/m)?.[1];
  return { guide: text.match(/프롬프트 가이드: ([\w.-]+)/)?.[1], duration: spec?.[1], resolutions: spec?.[2].replace(/\s*\([^)]*\)/g, "").split(" / "), defaults: spec?.[3]?.trim() || undefined,
    draft: /^- 초안\(draft\): 있음/m.test(text) ? true : /초안\(draft\)이 없다/.test(text) ? false : undefined,
    outputFormats: fmt ? [...fmt.matchAll(/(\w+)\(/g)].map((x) => x[1]) : undefined, modes: modes.length ? modes : undefined, raw: text.slice(0, 2000) };
}
function modelEntry(app, kind, id, name, specs) {
  const r = recOf(id), hasPrice = !!CATALOG?.pricing?.[id];
  return { app, kind, id, name, tier: r?.tier ?? null, rank: r?.rank ?? null, useFor: r?.useFor || [], summary: r?.summary ?? null, price: hasPrice ? priceText(id) : null, specs };
}
function addModel(app, kind, id, name, specs) { if (!J.models.some((m) => m.id === id)) J.models.push(modelEntry(app, kind, id, name, specs)); }
const INSTRUCTION = "사용자가 말한 모델이 있으면 그것이 먼저이고, 목록에 없으면 지어내지 말 것. 말이 없으면 하려는 일로 — 두 '찾아보기' 표(이미지 image-prompting 1절 · 영상 seedance-prompting 8-0 — 프리윌 도구가 있으면 freewill_models(app, guide=\"pick\") 로 그 표만)가 그 일에 적은 모델. 표에 없는 일이면 tier sota → recommended → other, 같은 등급이면 낮은 rank. 과금(팀 · 프로젝트)은 짐작하지 않고 사용자에게 묻는다. price 는 공식 달러 어림이며 실제 청구는 앱 기록.";
function rulesBlock() {
  return ["## 모델 고르기", ...(CATALOG.rules || []).map((r) => `- ${r}`), "- 값은 공식 달러(`basis`) — 실제 청구는 앱 기록"];
}

// --model <id>: 그 모델 하나만 — 앱 사양 전문 + 추천 + 값 전체. 다른 건 안 읽는다.
async function onlyModel(id) {
  const [js, manual] = await Promise.all([getText(`${NB}/static/app.js`, 4000), getJson(`${SD}/api/agent/manual`, 3000)]);
  const out = [`# 모델 ${id}`];
  const specs = js ? cutAfter(js, SPECS_DEF, "{", "}") : null;
  const nb = specs ? parseSpecs(specs).find((m) => m.id === id) : null;
  const sd = manual?.ok && manual.text ? seedanceSplit(manual.text)?.models.find((m) => m.id === id) : null;
  if (nb) out.push("", "## 앱 사양 — 나노바나나 `MODEL_SPECS` 의 이 모델", "```js", `"${id}": ${nb.block}`, "```");
  if (sd) out.push("", "## 앱 사양 — 시댄스 설명서의 이 모델", "", sd.text);
  if (!nb && !sd) {
    const known = [...(specs ? parseSpecs(specs).map((m) => m.id) : []), ...(manual?.text ? seedanceSplit(manual.text)?.models.map((m) => m.id) || [] : [])];
    out.push("", known.length ? `- 이 PC 앱에 \`${id}\` 모델이 없다. 앱에 있는 모델: ${known.join(", ")}` : "- 앱 두 곳 다 못 읽었다(꺼져 있거나 네트워크 차단) — 앱을 켜고 다시");
  }
  if (JSON_MODE) {
    const rec = CATALOG?.recommend?.[id];
    const app = nb ? "nanobanana" : sd ? "seedance" : rec?.app || null, kind = nb ? "image" : sd ? "video" : rec?.kind || null;
    const entry = modelEntry(app, kind, id, sd?.name || id, nb ? nbSpecs(nb) : sd ? sdSpecs(sd.text) : null);
    entry.detail = nb ? nb.block : sd ? sd.text : null;
    if (CATALOG?.pricing?.[id]) entry.pricing = CATALOG.pricing[id];
    const res = { at: new Date().toISOString(), model: entry, instruction: INSTRUCTION };
    // 앱을 읽었는데 그 목록에 없으면 '없다'고 못 박는다 — 추천표엔 앱에 들어올 모델도 미리 적혀 있어(FLUX Video · Muse Video, 12/25) 되는 모델로 보일 수 있다
    const seen = { nanobanana: specs ? parseSpecs(specs) : null, seedance: manual?.ok && manual.text ? seedanceSplit(manual.text)?.models : null };
    res.inApp = nb || sd ? true : (app ? seen[app]?.length : seen.nanobanana?.length && seen.seedance?.length) ? false : null;   // 추천표에도 없는 이름(kling 같은 것)은 두 앱을 다 읽었을 때만 '없다'(12/25 LLM 시험 — 앱이 켜져 있는데 '꺼져 있거나'라고 했다)
    if (res.inApp === false) res.note = "이 모델은 지금 이 PC 앱 목록에 없다 — 앱으로 만들 수 없으니 확인 카드 · 보내기로 가지 않는다. 사용자에게 먼저 알리고 프롬프트만 써 주거나 앱에 있는 모델을 권한다(추천 · 값은 카탈로그 기준)";
    else if (!nb && !sd) res.note = "이 PC 앱에서 이 모델을 못 읽었다(앱이 꺼져 있거나 앱에 없는 모델) — 추천 · 값은 카탈로그 기준";
    console.log(JSON.stringify(res));
    return;
  }
  if (CATALOG) {
    out.push("", "## 추천", CATALOG.recommend?.[id] ? "```json\n" + JSON.stringify(CATALOG.recommend[id], null, 2) + "\n```" : "- 추천 미정");
    out.push("", "## 값 (공식 달러 — 실제 청구는 앱 기록)", CATALOG.pricing?.[id] ? "```json\n" + JSON.stringify(CATALOG.pricing[id], null, 2) + "\n```" : "- 값 미확인");
  }
  console.log(out.join("\n"));
}

function seedanceRules(src) {
  const parts = [];
  // 모델 목록: 'dreamina-seedance-' 모델들이 든 배열. 압축된 변수 이름은 빌드마다 바뀌므로
  // 이름이 아니라 내용으로 찾는다.
  const anchor = src.indexOf('id:"dreamina-seedance-');
  if (anchor < 0) return parts;
  // 바로 앞 [ 는 앞 모델 설명 글의 [Video 1] 일 수 있다 — 시댄스 모델이 정말 든 배열까지 거슬러 올라간다
  let open = anchor, list = null;
  for (let n = 0; open > 0 && n < 500 && !list; n++) { open = src.lastIndexOf("[", open - 1); const c = open < 0 ? null : cut(src, open, "[", "]", 200000); if (c?.includes('id:"dreamina-seedance-')) list = c; }
  if (!list) return parts;
  const name = src.slice(Math.max(0, open - 40), open).match(/([A-Za-z_$][\w$]*)\s*=\s*$/)?.[1];
  parts.push(["모델 목록", `${name || "models"}=${list}`]);

  // 목록 안에서 펼쳐 쓰는 값 (...kA 같은 것 — Seedance 2.5 사양이 여기 있었다)
  for (const id of new Set([...list.matchAll(/\.\.\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]))) {
    const def = findDef(src, id);
    if (def) parts.push([`${id} — 목록이 펼쳐 쓰는 값`, `${id}=${def}`]);
  }

  // 목록을 읽어서 기본값을 정하는 함수들 (길이 범위, 해상도, 레퍼런스 상한 등)
  if (name) {
    const fns = new Set();
    let i = -1;
    while ((i = src.indexOf(`${name}.find(`, i + 1)) >= 0 && fns.size < 25) {
      const f = src.lastIndexOf("function ", i);
      if (f < 0 || i - f > 600) continue;
      const brace = src.indexOf("{", f);
      const body = cut(src, brace, "{", "}", 1200);
      // 가까이 있는 엉뚱한 함수(화면 컴포넌트, 날짜 표시 등)는 버린다 — 몸통 안에서 목록을 읽어야 한다
      if (body && body.includes(`${name}.find(`)) fns.add(src.slice(f, brace) + body);
    }
    if (fns.size) parts.push(["목록을 읽는 함수 (기본값·범위)", [...fns].join("\n")]);
  }

  const ratio = src.indexOf('"adaptive","21:9"');
  if (ratio >= 0) parts.push(["비율 선택지", cut(src, src.lastIndexOf("[", ratio), "[", "]")]);
  const modes = src.indexOf('text_to_video:"');
  if (modes >= 0) parts.push(["Omni 작업 이름", cut(src, src.lastIndexOf("{", modes), "{", "}")]);
  const seedanceModes = src.indexOf('id:"multimodal_reference"');
  if (seedanceModes >= 0) parts.push(["시댄스 모드", cut(src, src.lastIndexOf("[", seedanceModes), "[", "]")]);
  return parts.filter(([, code]) => code);
}

function seedanceResources() {
  const candidates = [
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs", "Freewill Seedance 2.0", "resources"),
    "/Applications/Freewill Seedance 2.0.app/Contents/Resources",
    path.join(os.homedir(), "Applications", "Freewill Seedance 2.0.app", "Contents", "Resources"),
  ].filter(Boolean);
  return candidates.find((d) => fs.existsSync(path.join(d, "app.asar"))) || null;
}

function asarVersion(file) {
  // app.asar 머리말(JSON)에서 package.json 위치를 찾아 version 만 읽는다. 75MB 를 통째로 읽지 않는다.
  let fd;
  try {
    fd = fs.openSync(file, "r");
    const head = Buffer.alloc(16);
    fs.readSync(fd, head, 0, 16, 0);
    const headerSize = head.readUInt32LE(4);
    const jsonLen = head.readUInt32LE(12);
    const json = Buffer.alloc(jsonLen);
    fs.readSync(fd, json, 0, jsonLen, 16);
    const entry = JSON.parse(json.toString("utf8")).files?.["package.json"];
    if (!entry) return null;
    if (entry.unpacked) return JSON.parse(fs.readFileSync(`${file}.unpacked/package.json`, "utf8")).version || null;
    const buf = Buffer.alloc(entry.size);
    fs.readSync(fd, buf, 0, entry.size, 8 + headerSize + Number(entry.offset));
    return JSON.parse(buf.toString("utf8")).version || null;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

// ------------------------------------------------------------------ 공통

// 계열 SOTA — 그 계열에서 가장 좋은 모델을 추천한다(사용자 11/5 "계열 최신이 아니라 계열 SOTA"). 모델이 늘어도 문서를 안 고치게 이름으로 고른다:
// 등급이 먼저, 같은 등급이면 높은 버전. 날짜로 고르면 안 된다 — Seedream 은 9월에 나온 Flash 가 6월에 나온 Pro 보다 새것이다.
const FAMILIES = [["GPT Image", /^gpt-image/], ["Seedream", /seedream/], ["Seedance", /seedance/], ["Kling", /^kling/i], ["Gemini Omni", /omni/], ["HappyWan", /happywan/], ["MiniMax", /^minimax/i], ["Nano Banana", /^gemini-.*image|nano-banana/],
  ["FLUX", /^flux/], ["Recraft", /^recraft/], ["Ideogram", /^ideogram/], ["Muse Image", /^muse-image/], ["Muse Video", /^muse-video/]];
// 기본 추천이 아닌 계열(선택지)은 같은 앱의 다른 계열 뒤에 — "추천은 이것부터" 줄 맨 앞에 오지 않게(사용자 12/8 "해피완은 하나의 옵션 · 기본은 시댄스 초안", 12/14 MiniMax 도)
const LATER = new Set(["HappyWan", "MiniMax", "Kling", "FLUX", "Recraft", "Ideogram", "Muse Image", "Muse Video"]);
const familyOf = (id) => FAMILIES.find(([, re]) => re.test(id))?.[0] || id.split("-")[0];
// 등급 낱말은 대소문자를 안 가린다(MiniMax 는 'MiniMax-H3-Highspeed' 처럼 대문자 — Highspeed = 빠른 것)
const tierOf = (id) => { const s = String(id).toLowerCase(); return /(^|-)(lite|mini)(-|$)/.test(s) ? 0 : /(^|-)(flare|flash|fast|turbo|prime|highspeed)(-|$)/.test(s) ? 1 : /(^|-)(sunburst|pro|ultra)(-|$)/.test(s) ? 3 : 2; };
const versionOf = (id) => { const m = id.match(/(?<!\d)(\d{1,2})(?:[.-](\d{1,2})(?!\d))?(?!\d)/); return m ? Number(m[1]) + Number(m[2] || 0) / 100 : 0; };
// 단, 등급 표시가 없거나 Pro 급인 모델끼리는 버전이 먼저 — 새 세대가 옛 세대 Pro 를 이긴다(사용자 11/10 "시드림 5.5 가 시드림의 새 SOTA",
// 이름에 Pro 가 안 붙어 나와도). 빠른 것 · 가벼운 것은 그대로 등급이 먼저.
const rankOf = (id) => (tierOf(id) >= 2 ? [1, versionOf(id), tierOf(id)] : [0, tierOf(id), versionOf(id)]);
const bestOf = (ids) => [...ids].sort((a, b) => { const x = rankOf(a), y = rankOf(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; })[0];
function sotaLines(ids, pinned = []) {
  const fams = new Map();
  for (const id of ids) fams.set(familyOf(id), [...(fams.get(familyOf(id)) || []), id]);
  return [...fams].sort(([a], [b]) => LATER.has(a) - LATER.has(b)).map(([name, list]) => {
    const top = list.find((x) => pinned.includes(x)) || bestOf(list);
    const fast = tierOf(top) > 1 ? list.filter((x) => tierOf(x) === 1) : [], light = list.filter((x) => tierOf(x) === 0 && x !== top);
    // 추천표(카탈로그)의 sota 1순위가 별표와 다르면 기본은 추천표 쪽(사용자 12/21 — 시댄스 기본 2.5, 2.6 은 콕 집을 때)
    const def = list.filter((x) => recOf(x)?.tier === "sota").sort((a, b) => (recOf(a).rank ?? 999) - (recOf(b).rank ?? 999))[0];
    return `${name}: \`${top}\`${fast.length ? ` · 빠른 것 \`${bestOf(fast)}\`` : ""}${light.length ? ` · 가장 가벼운 것 \`${bestOf(light)}\`` : ""}` +
      (def && def !== top ? ` — 기본 추천은 \`${def}\`(추천표 1순위 · 별표 모델은 사용자가 콕 집었을 때)` : "");
  });
}

// 사내 문서가 아는 앱 사양 칸 — 여기 없는 칸이 생기면 에이전트에게 알린다
const KNOWN_SPEC_FIELDS = new Set(["formats", "refLimit", "aspects", "resolutions", "counts", "showQuality", "qualities", "showBackground", "complexities", "defaultAspect", "defaultResolution", "startResolution", "defaultQuality", "defaultComplexity", "hint", "refHint",
  "vendor", "opts", "source", "custom", "align", "grid", "min_px", "max_px", "min_side", "max_side", "ratio", "showResolution"]);   // 앱 v2026-12-2501~ FLUX · Recraft · Ideogram · Muse
// MODEL_SPECS 에서 모델 이름과 칸 이름만 글로 뽑는다(코드를 실행하지 않는다)
function parseSpecs(specs) {
  const out = [], head = /"([a-z0-9][\w.-]*)"\s*:\s*\{/g;
  for (let m; (m = head.exec(specs));) {
    const open = m.index + m[0].length - 1, block = cut(specs, open, "{", "}");
    if (!block) break;
    head.lastIndex = open + block.length;
    const bare = block.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|\/\/[^\n]*/g, (x) => (x.startsWith("//") ? "" : '""'));
    out.push({ id: m[1], block, fields: [...new Set([...bare.matchAll(/([A-Za-z_]\w*)\s*:/g)].map((x) => x[1]))] });
  }
  return out;
}

// 이 스크립트가 인터넷에서 부르는 곳은 이 주소 아래 릴리스 페이지뿐이다 — 커넥터·Actions 의 통신 검사가 이걸 확인한다.
const GITHUB_ORG = "https://github.com/productionkhu-tech/";

async function latestRelease(repo) {
  // GitHub API 는 쓰지 않는다 — 로그인 없이 IP 당 시간 60회라, 사무실처럼 한 IP 를 여럿이 쓰면
  // 금방 막힌다. releases/latest 페이지가 최신 태그로 넘겨 주는 주소만 본다. 한 시간은 기억해 둔다.
  const cacheFile = path.join(os.tmpdir(), "freewill-studio-releases.json");
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(cacheFile, "utf8")); } catch {}
  const hit = cache[repo];
  if (hit && Date.now() - hit.at < 3600_000) return hit.tag;
  let tag = null;
  try {
    const r = await fetch(`${GITHUB_ORG}${repo}/releases/latest`, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(4000) });
    tag = decodeURIComponent(r.headers.get("location")?.match(/\/releases\/tag\/([^/?#]+)/)?.[1] || "") || null;
  } catch {}
  if (tag) {
    cache[repo] = { tag, at: Date.now() };
    try { fs.writeFileSync(cacheFile, JSON.stringify(cache)); } catch {}
  }
  return tag;
}

function releaseNote(local, latest) {
  if (!local || !latest) return "";
  const cmp = compareVersions(local, latest);
  if (cmp < 0) return ` — ⬆ 최신 릴리즈 **${latest}** 가 있다. 이 PC 는 아직 업데이트 전이라 그 기능은 없다. 규칙은 이 PC 버전 기준으로 쓴다 (새 기능이 필요하면 앱을 다시 켜서 업데이트).`;
  return " (최신)";
}

function compareVersions(a, b) {
  const na = String(a).match(/\d+/g)?.map(Number) || [];
  const nb = String(b).match(/\d+/g)?.map(Number) || [];
  for (let i = 0; i < Math.max(na.length, nb.length); i++) {
    const d = (na[i] || 0) - (nb[i] || 0);
    if (d) return d;
  }
  return 0;
}

// 앱이 켜져 있는지 — 연결 거부(ECONNREFUSED)만 "꺼짐" 이다. 그 밖의 실패(EACCES·시간 초과 등)는 이 실행 환경이 네트워크를
// 막은 것일 수 있어서(Codex 샌드박스) "꺼짐" 이라고 하지 않는다 — 그렇게 말하면 에이전트가 사람에게 앱을 다시 켜라고만 한다.
// 보드 서버가 돌릴 때(FREEWILL_FROM_BOARD=1)는 샌드박스 밖이다 — 연결이 끊기면 앱 쪽 문제(12/6 시나리오 QA: "샌드박스가 막는다"고 잘못 안내함)
const BLOCKED = process.env.FREEWILL_FROM_BOARD === "1"
  ? "앱이 답하지 않는다(켜는 중 · 멈춤 · 다른 프로그램이 그 주소를 씀) — 프리윌 도구 서버는 샌드박스 밖에서 돌아 실행 환경 문제가 아니다. 사용자에게 앱 창이 떠 있는지 보고, 멈췄으면 앱을 껐다 켜 달라고 한 뒤 같은 도구를 다시 부를 것"
  : "이 실행 환경이 네트워크를 막고 있다(예: Codex 샌드박스 — network_access 꺼짐). 앱이 켜져 있어도 이렇게 나온다. 네트워크가 허용된 상태(샌드박스 밖, 실행 승인)로 이 명령을 다시 실행할 것";
async function reach(url, ms) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
    const t = r.ok ? await r.text() : null;
    let json = null;
    try { json = t ? JSON.parse(t) : null; } catch {}
    return { json, off: false, code: `HTTP ${r.status}` };
  } catch (e) {
    const code = e?.cause?.code || (e?.name === "TimeoutError" ? "시간 초과" : e?.name || "오류");
    return { json: null, off: code === "ECONNREFUSED", code };
  }
}

async function getText(url, ms, headers = {}) {
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(ms) });
    return r.ok ? await r.text() : null;
  } catch {
    return null;
  }
}
async function getJson(url, ms, headers) {
  const t = await getText(url, ms, headers);
  try { return t ? JSON.parse(t) : null; } catch { return null; }
}

const SPECS_DEF = /\bMODEL_SPECS\s*=\s*\{/;   // 나노바나나 화면 코드의 모델 표 '정의' 자리
// marker 가 정규식이면 그 자리(정의)부터 — 'MODEL_SPECS' 글자만 찾으면 앞쪽의 쓰는 자리(MODEL_SPECS[…])를 잡는다(나노바나나 v2026-12-0901~, 12/14 발견)
function cutAfter(src, marker, open, close) {
  const at = marker instanceof RegExp ? src.search(marker) : src.indexOf(marker);
  if (at < 0) return null;
  const start = src.indexOf(open, at);
  return start < 0 ? null : cut(src, start, open, close);
}

// 여는 괄호에서 짝이 맞는 닫는 괄호까지. 문자열·주석 안의 괄호는 세지 않는다.
// (주석을 안 건너뛰면 "the user's choice" 같은 작은따옴표를 문자열 시작으로 착각해 끝을 지나친다.)
function cut(src, start, open, close, max = 30000) {
  if (start < 0 || src[start] !== open) return null;
  let depth = 0, q = null;
  for (let i = start; i < src.length && i - start < max; i++) {
    const c = src[i];
    if (q) {
      if (c === "\\") i++;
      else if (c === q) q = null;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") { const nl = src.indexOf("\n", i); i = nl < 0 ? src.length : nl; continue; }
    if (c === "/" && src[i + 1] === "*") { const end = src.indexOf("*/", i + 2); i = end < 0 ? src.length : end + 1; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return src.slice(start, i + 1);
  }
  return null;
}

function findDef(src, id) {
  const m = new RegExp(`[,;\\s(]${id.replace(/[$]/g, "[$]")}=([\\[{])`).exec(src);
  if (!m) return null;
  const at = m.index + m[0].length - 1;
  return cut(src, at, m[1], m[1] === "[" ? "]" : "}");
}

function decodeEscapes(s) {
  // 압축된 코드는 한글을 이스케이프로 적는다. 원문 그대로 보이게 푼다.
  // (이 줄을 정규식 리터럴로 쓰지 않는 이유: 도구가 그 이스케이프를 글자로 바꿔 버린 적이 있다.)
  const re = new RegExp(`${String.fromCharCode(92)}u([0-9a-fA-F]{4})`, "g");
  return s.replace(re, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

// ------------------------------------------------------------------

if (ONLY_MODEL !== null) {
  if (!ONLY_MODEL || ONLY_MODEL.startsWith("--")) console.log("--model 뒤에 모델 ID 를 적을 것");
  else await onlyModel(ONLY_MODEL);
} else {
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const sections = [];
  if (CATALOG) sections.push(rulesBlock());
  if (which === "all" || which === "nanobanana") sections.push(await nanobanana());
  if (which === "all" || which === "seedance") sections.push(await seedance());
  // 검수 화면(make-review --serve 로 띄우는 검수 페이지)을 쓸지 — 사용자가 처음 한 번 고르고 기억한다(10/22 "극 초반부에 물어보기").
  // 아직 안 정했으면 에이전트가 첫 질문에 같이 묻게 여기서 알린다.
  // 프롬프트 북도 같은 식(10/22 "프롬프트북이랑 검수 둘다 처음에 선택") — OK 한 것만(OK 를 저장할 때마다 사내 양식으로 채움) / 만들지 않음(11/2).
  let set = {};
  {
    try { set = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".freewill-studio", "settings.json"), "utf8").replace(/^[^{]*/, "")); } catch {}
    const pick = (v, on, off) => (typeof v === "boolean" ? (v ? on : off) : "아직 안 정함 — 처음 질문에 같이 묻고 답을 freewill_prefs(set)로 남긴다('추천대로'면 검수 늘 씀 · 북 만들지 않음으로 남긴다 · 답이 없으면 남기지 않고 이번만 그렇게)");
    J.userSettings = { review: pick(set.review, "늘 씀", "안 씀"), book: pick(set.book, "OK 한 것만", "만들지 않음") };
    sections.push([
      "## 검수 화면 · 프롬프트 북",
      typeof set.review === "boolean"
        ? `- 검수 화면: ${set.review ? "늘 씀" : "안 씀"}(이 PC 사용자 설정) — 사용자가 바꾸라고 할 때만 make-review --review ${set.review ? "off" : "on"}`
        : "- 검수 화면: 아직 안 정함 → 처음 질문에 같이 묻는다: \"결과를 검수 화면(서버로 띄우는 검수 페이지)에서 볼까요? 늘 쓰기 / 안 쓰기\" — " +
          "답을 make-review --review on|off 로 남기면 다음부터 묻지 않는다",
      typeof set.book === "boolean"
        ? `- 프롬프트 북: ${set.book ? "OK 한 것만(OK 를 저장할 때마다 05_prompts 에 사내 양식으로)" : "만들지 않음(권하지도 않음 — 사용자가 직접 만들어 달라고 할 때만)"}(이 PC 사용자 설정) — 바꾸라고 할 때만 make-review --book ${set.book ? "off" : "on"}`
        : "- 프롬프트 북: 아직 안 정함 → 처음 질문에 같이 묻는다: \"프롬프트 북(사내 양식 HTML)을 만들까요? " +
          "OK 한 것만 — OK 를 저장할 때마다 그 컷의 프롬프트·설정·결과를 채움 / 만들지 않음\" — " +
          "답을 make-review --book on|off 로 남기면 다음부터 묻지 않는다",
    ]);
  }
  // 프리윌 도구 서버(12/3 — 플러그인이 아니라 설치 스크립트로 ~/.freewill-studio/board-app 에 깔고 Claude · Codex 에 등록 · 등록 이름 freewill-tools — 12/21 전엔 freewill-board, 서버가 저절로 바꿈 · 요구 R32) — 깔렸는지 설정 파일만 읽는다.
  // 이 스크립트는 작업을 시작할 때마다 늘 최신본이 돌아서, 새 대화에서 생성할 때 도구가 자연스럽게 깔리게 하는 자리다
  // (사용자 12/3 "새 채팅에서 생성하면 자연스럽게 설치로 · 말할 때마다 '확인할게요' 하지 않기"). 설치는 지금 Windows 만. 12/8 — 채팅 안 결과 보드는 뺐다(도구 서버는 그대로).
  if (process.platform === "win32") {
    const read = (p) => { try { return fs.readFileSync(p, "utf8"); } catch { return ""; } };
    const fw = path.join(os.homedir(), ".freewill-studio");
    const app = fs.existsSync(path.join(fw, "board-app", "board", "server.mjs"));
    // 공유 보드 서버(12/3 — PC 에 하나, 모든 대화가 붙음). daemon.json 이 없으면 옛 방식(대화마다 서버 — 무거움)
    let dconf = null; try { dconf = JSON.parse(read(path.join(fw, "board", "daemon.json")) || "null"); } catch {}
    let up = null;
    if (dconf?.port) {
      const u = new URL("/health", "http://127.0.0.1:47961"); u.port = String(dconf.port);
      try { const j = await (await fetch(u, { signal: AbortSignal.timeout(1200) })).json(); if (j?.app === "freewill-board") up = j; } catch {}
    }
    let claude = false;
    try { const sv = JSON.parse(read(path.join(process.env.CLAUDE_CONFIG_DIR || os.homedir(), ".claude.json")) || "{}").mcpServers || {}; claude = !!(sv["freewill-tools"] || sv["freewill-board"]); } catch {}   // 새 이름 · 옛 이름(바꾸기 전) 둘 다
    const ctoml = read(path.join(process.env.CODEX_HOME || path.join(os.homedir(), ".codex"), "config.toml")), codex = ctoml.includes("[mcp_servers.freewill_tools]") || ctoml.includes("[mcp_servers.freewill_board]");
    const reg = `Claude ${claude ? "등록" : "없음"} · Codex(GPT) ${codex ? "등록" : "없음"}`;
    const vbs = process.env.APPDATA ? path.join(process.env.APPDATA, "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "Freewill Board.vbs") : "";
    const state = !app ? "안 깔림"
      : !dconf ? `옛 방식(대화마다 서버 — 무거움) — ${reg}`
      : up ? `깔림 — 도구 서버 켜짐(포트 ${up.port} · 대화 ${up.sessions}개 · ${up.rss}MB) · ${reg}`
      : `깔림 — 도구 서버 꺼짐 · ${reg}`;
    J.board = { installed: app, mode: !app ? null : dconf ? "daemon" : "per-chat", running: dconf ? !!up : null, registered: { claude, codex } };
    sections.push([
      "## 프리윌 도구(이 PC 도구 서버)",
      `- 이 PC: ${state}`,
      "- 이 대화에 이름이 freewill_send 로 끝나는 도구가 있으면 보내기는 freewill_estimate → 확인 카드 → freewill_send 로만(스크립트 명령으로 보내지 않는다). " +
      "결과는 채팅 안 보드로 띄우지 않는다 — 앱 화면에서 보고(나노바나나 즐겨찾기 · 시댄스 카드 ★), 고르기 · 정리 · 저장은 freewill_review(work). 있는지 확인한다는 말은 하지 않는다(도구 목록만 본다).",
      "- 위가 '안 깔림' · '옛 방식'이거나, 도구가 없고 지금 쓰는 앱이 '없음'이면 → 보내기 전에 묻지 않고 freewill_guide(\"board\") 대로 깐다. 한 대화에 한 번, 알리는 말은 한 줄.",
      ...(app && dconf && !up ? [`- '도구 서버 꺼짐'이면 보내기 전에 창 없이 켠다(묻지 않음): ${fs.existsSync(vbs) ? `wscript "${vbs}"` : `"${dconf.node}" "${dconf.daemon}"`} — 이 대화에 도구가 없으면 새 대화부터 붙는다.`] : []),
      "- 도구가 없는데 지금 쓰는 앱이 '등록'이면 다시 깔지 않는다(이 대화가 설치 전에 열림) — 한 번만: Claude \"새 대화부터 프리윌 도구가 붙어요\" · GPT \"앱을 한 번 껐다 켜면 프리윌 도구가 붙어요\".",
    ]);
  }
  if (JSON_MODE) {
    const key = (m) => [TIER_ORDER[m.tier] ?? 9, m.rank ?? 999];
    const models = J.models.map((m, i) => [m, i]).sort(([a, i], [b, j]) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || i - j; }).map(([m]) => m);
    console.log(JSON.stringify({ at: now.toISOString(), apps: J.apps, models, rules: CATALOG?.rules || [],
      userSettings: J.userSettings,   // 검수 화면 · 프롬프트 북을 정했는지(지침 3단계)
      board: J.board || { installed: false, mode: null, running: null, registered: { claude: false, codex: false } },
      prefs: { review: typeof set.review === "boolean" ? set.review : null, book: typeof set.book === "boolean" ? set.book : null }, instruction: INSTRUCTION }));
  } else
  console.log([`# 이 PC 의 앱 (${stamp} 읽음)`, "", ...sections.map((s) => s.join("\n")).join("\n\n").split("\n")].join("\n"));
}
