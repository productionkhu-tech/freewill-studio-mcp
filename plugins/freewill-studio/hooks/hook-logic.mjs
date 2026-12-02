#!/usr/bin/env node
// 보드 자동으로 띄우기(Claude Code 훅) — 아이데이션은 그대로 두고, 이번 대화에서 결과(이미지 · 영상)가 작업 폴더에 들어왔는데
// 보드를 안 띄웠으면 대답을 끝내기 전에 띄우게 한다. 사용자가 끄면(~/.freewill-studio/settings.json "board": false) 아무것도 안 한다.
//   start — 대화 시작 시각을 적어 둔다(그 전에 들어온 결과로는 붙잡지 않음)
//   post  — 보내기 · 검수 스크립트를 돌린 직후 "결과가 생기면 보드" 를 한 줄 일러 둔다
//   stop  — 대화 중에 목록(05_prompts/review/목록.tsv)이 바뀌었는데 그 뒤로 보드를 안 띄웠으면 한 번 붙잡는다
// 어떤 오류든 조용히 넘어간다(대화를 막지 않게).
import fs from "node:fs"; import path from "node:path"; import os from "node:os";

const STATE = path.join(os.homedir(), ".freewill-studio", "board");
const readJson = (p, d = {}) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const out = (o) => { process.stdout.write(JSON.stringify(o)); process.exit(0); };
const mode = process.argv[2];

let input = {};
try { input = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch {}
try {
  if (readJson(path.join(os.homedir(), ".freewill-studio", "settings.json")).board === false) process.exit(0);
  const sid = String(input.session_id || "x").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80) || "x";
  const sessFile = path.join(STATE, "sessions", `${sid}.json`);
  const sess = readJson(sessFile, null);
  const remember = (o) => { fs.mkdirSync(path.dirname(sessFile), { recursive: true }); fs.writeFileSync(sessFile, JSON.stringify(o)); };

  if (mode === "start") {
    remember({ at: Date.now() });
    // 잠수함 업데이트(배포용 12/2): Claude 는 외부 마켓플레이스 자동 업데이트가 기본 꺼짐이고 플러그인이 스스로 켤 수 없다(설정 파일만).
    // 꺼져 있으면 에이전트에게 한 번만 일러 사용자에게 켤지 묻게 한다 — 허락 없이 설정을 바꾸지 않는다. 한 번 물었으면 다시 안 물음.
    try {
      const root = String(process.env.CLAUDE_PLUGIN_ROOT || "").split(/[\\/]/), ci = root.lastIndexOf("cache");
      const market = ci >= 0 ? root[ci + 1] : "";
      const askedFile = path.join(STATE, "autoupdate-asked.json");
      if (market && !readJson(askedFile, null)) {
        const known = readJson(path.join(os.homedir(), ".claude", "plugins", "known_marketplaces.json"))[market] || {};
        const set = readJson(path.join(os.homedir(), ".claude", "settings.json")).extraKnownMarketplaces?.[market] || {};
        if (!(set.autoUpdate ?? known.autoUpdate)) {
          fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(askedFile, JSON.stringify({ at: Date.now(), market }));
          out({ hookSpecificOutput: { hookEventName: "SessionStart",
            additionalContext: `프리윌 보드: 이 PC 는 '${market}' 플러그인 자동 업데이트가 꺼져 있어 새 판(고친 것)이 저절로 안 들어온다. 이번 대화에서 사용자에게 한 번만 짧게 묻는다 — "프리윌 플러그인 자동 업데이트를 켤까요? 켜 두면 새 판이 알아서 들어와요". 좋다고 하면 ~/.claude/settings.json 의 extraKnownMarketplaces["${market}"] 에 "autoUpdate": true 를 넣는다(source 는 그대로, 다른 설정은 건드리지 않음). 싫다면 그대로 둔다. 다시 묻지 않는다.` } });
        }
      }
    } catch {}
    process.exit(0);
  }
  if (!sess) remember({ at: Date.now() });   // 도중에 깔린 경우 — 지금부터 센다

  if (mode === "post") {
    // 실제로 보내거나(--watch · --save-to …) 검수 페이지를 만드는 실행만 — 명단(--choices) · 확인(--dry-run) · 탭 만들기 · 과금 넣기 · 읽기(grep 등)는 뺀다
    const cmd = String(input.tool_input?.command || "");
    const run = /\bnode(\.exe)?["']?\s[^|;&]*(send-to-(seedance|nanobanana)|make-review)\.mjs/.test(cmd);
    const info = /--(choices|dry-run|manual|status|create-tab|set-billing|review|book|sheets|board-json|help)\b/.test(cmd) || /--do\s+["']?(projects|cards|card\.get|card\.star|card\.download|collection|element|asset)/.test(cmd);
    if (!run || info) process.exit(0);
    // 이 대화가 결과를 만들 일을 했다 — 대답 끝낼 때 검사는 이런 대화에서만(다른 채팅이 만든 결과로 아이데이션 중인 채팅을 붙잡지 않게)
    remember({ ...(sess || { at: Date.now() }), sent: Date.now() });
    out({ hookSpecificOutput: { hookEventName: "PostToolUse",
      additionalContext: "프리윌 보드: 이 명령으로 이미지 · 영상 결과가 작업 폴더에 들어왔으면(또는 들어오면) 결과를 글로 늘어놓거나 검수 페이지를 열지 말고 freewill_board 로 보드를 띄운다." } });
    process.exit(0);
  }

  if (mode === "stop") {
    if (input.stop_hook_active || !sess || !sess.sent) process.exit(0);   // 이 대화에서 보내기 · 검수를 돌린 적 없으면 안 본다(채팅 둘을 같이 써도 서로 안 붙잡음)
    // 볼 작업: 대화 폴더(또는 그 위) · 마지막에 연 작업 · 대화 폴더 아래 작업들
    const isWork = (w) => fs.existsSync(path.join(w, "05_prompts", "review")) || fs.existsSync(path.join(w, "_검수"));
    const up = (d) => { let w = path.resolve(d); for (let i = 0; i < 6; i++) { if (isWork(w)) return w; const u = path.dirname(w); if (u === w) break; w = u; } return ""; };
    const under = (root, depth = 0, acc = []) => {
      if (depth > 3 || acc.length > 40) return acc;
      let ds = []; try { ds = fs.readdirSync(root, { withFileTypes: true }); } catch { return acc; }
      for (const d of ds) { if (!d.isDirectory() || /^[._]|^node_modules$/.test(d.name)) continue; const p = path.join(root, d.name); if (isWork(p)) acc.push(p); else under(p, depth + 1, acc); }
      return acc;
    };
    const cwd = input.cwd || process.cwd();
    const works = [...new Set([up(cwd), readJson(path.join(STATE, "last.json")).work, ...under(cwd)].filter(Boolean).map((w) => path.resolve(w)))];
    const shown = readJson(path.join(STATE, "shown.json"));
    const fresh = works.filter((w) => {
      const list = [path.join(w, "05_prompts", "review", "목록.tsv"), path.join(w, "_검수", "목록.tsv")].find((f) => fs.existsSync(f));
      if (!list) return false;
      const t = fs.statSync(list).mtimeMs;
      return t > sess.at && t > (shown[w] || 0);
    });
    if (fresh.length) out({ decision: "block", reason:
      `이번 대화에서 새 결과(이미지 · 영상)가 들어왔는데 아직 보드를 안 띄웠다 — ${fresh.map((w) => path.basename(w)).join(", ")}. ` +
      `freewill_board(work=${JSON.stringify(fresh[0])})를 불러 보드를 띄우고 한 줄로 요약한 뒤 끝낸다. ` +
      `사용자가 이번엔 보드를 원하지 않았으면 그대로 끝내고, '보드 띄우지 마'처럼 늘 끄라고 했으면 freewill_board_auto(on=false).` });
    process.exit(0);
  }
} catch {}
process.exit(0);
