#!/usr/bin/env node
// 서버 판에 서명하기(개발용 — 플러그인에 안 들어감). 보드 서버 속(logic · make-review · 훅 · board.html)을 고쳤으면 올리기 전에 돌린다.
//   node tools/sign-live.mjs            바뀐 게 있으면 새 판 번호로 board/live.json 에 서명(없으면 그대로)
//   node tools/sign-live.mjs --check    live.json 이 지금 파일과 맞는지만(안 맞으면 실패 — 커밋 전 검사)
//   node tools/sign-live.mjs --shell    껍데기(server.mjs · live.mjs · board-hook.mjs · hooks.json · .codex-mcp.json · plugin.json)를 일부러 바꿨을 때 — SHELL 을 올린 뒤
// 비밀 열쇠: ~/.freewill-studio/signing/live-ed25519.pem (저장소 밖 · 이 PC 만). 공개 열쇠는 board/live.mjs 에 박혀 있다.
// 껍데기는 사용자 PC 에서 플러그인 업데이트로만 바뀐다 — 그래서 실수로 바뀌면 여기서 막는다(사용자에게 "이것도 해 주세요"가 생기지 않게).
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto"; import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUG = path.join(REPO, "plugins", "freewill-studio");
const LIVE_FILES = ["board/logic.mjs", "board/board.html", "scripts/make-review.mjs", "hooks/hook-logic.mjs"];
const SHELL_FILES = ["board/server.mjs", "board/live.mjs", "hooks/board-hook.mjs", "hooks/hooks.json", ".codex-mcp.json", ".claude-plugin/plugin.json"];
const LOCK = path.join(REPO, "tools", "shell.lock.json");
const MANI = path.join(PLUG, "board", "live.json");
const KEY = path.join(os.homedir(), ".freewill-studio", "signing", "live-ed25519.pem");
const args = new Set(process.argv.slice(2));

// 깃허브가 내주는 것 = 커밋에 들어가는 그대로(줄 끝 CRLF/LF 포함 — 이 저장소엔 CRLF 로 들어간 파일도 있음 12/2).
// 그래서 디스크 파일이 아니라 git 이 담을 내용(인덱스)을 잰다. 서명할 땐 먼저 git add.
const IN_REPO = (rel) => `plugins/freewill-studio/${rel}`;
const git = (a, o = {}) => execFileSync("git", a, { cwd: REPO, maxBuffer: 64e6, ...o });
const hashOf = (rel) => crypto.createHash("sha256").update(git(["cat-file", "blob", `:${IN_REPO(rel)}`])).digest("hex");
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const { SHELL, signText } = await import(pathToFileURL(path.join(PLUG, "board", "live.mjs")).href);
const fail = (s) => { console.error(`✗ ${s}`); process.exit(1); };
if (!args.has("--check")) git(["add", "--", ...LIVE_FILES.map(IN_REPO), ...SHELL_FILES.map(IN_REPO)]);   // 지금 파일을 담고 잰다(--check 는 담긴 그대로)

// 1) 껍데기 검사
const shellNow = Object.fromEntries(SHELL_FILES.map((f) => [f, hashOf(f)]));
const lock = readJson(LOCK);
const shellChanged = !lock || SHELL_FILES.some((f) => lock.files?.[f] !== shellNow[f]);
if (shellChanged) {
  if (!args.has("--shell")) fail(`껍데기 파일이 바뀌었어요: ${SHELL_FILES.filter((f) => lock?.files?.[f] !== shellNow[f]).join(", ")}\n  사용자 PC 에선 플러그인 업데이트가 있어야 퍼집니다. 정말 바꾼 거면 board/live.mjs 의 SHELL 을 올리고 --shell 로 다시.`);
  if (lock && SHELL <= lock.shell) fail(`껍데기를 바꿨으면 SHELL 을 올려야 해요(지금 ${SHELL}, 잠금 ${lock.shell})`);
}

// 2) 서명할 내용
const files = Object.fromEntries(LIVE_FILES.map((f) => [f, hashOf(f)]));
const cur = readJson(MANI);
const same = cur && cur.shell === SHELL && LIVE_FILES.every((f) => cur.files?.[f] === files[f]) && Object.keys(cur.files || {}).length === LIVE_FILES.length;
if (args.has("--check")) {
  if (shellChanged) fail("껍데기 잠금이 안 맞음 — node tools/sign-live.mjs --shell");
  if (!same) fail("서버 판 서명이 지금 파일과 안 맞음 — node tools/sign-live.mjs 로 서명한 뒤 커밋");
  console.log("✓ 서버 판 서명 · 껍데기 잠금 맞음"); process.exit(0);
}
if (same && !shellChanged) { console.log(`✓ 바뀐 것 없음 — 판 ${cur.seq} 그대로`); process.exit(0); }

if (!fs.existsSync(KEY)) fail(`비밀 열쇠가 없음: ${KEY}`);
const m = { seq: Date.now(), shell: SHELL, files };
m.sig = crypto.sign(null, Buffer.from(signText(m)), crypto.createPrivateKey(fs.readFileSync(KEY))).toString("base64");
// 공개 열쇠로 다시 확인(열쇠가 짝이 맞는지)
const pubB64 = /const PUB = [^"]*"([A-Za-z0-9+/=]+)"/.exec(fs.readFileSync(path.join(PLUG, "board", "live.mjs"), "utf8"))?.[1];
if (!pubB64 || !crypto.verify(null, Buffer.from(signText(m)), crypto.createPublicKey({ key: Buffer.from(pubB64, "base64"), format: "der", type: "spki" }), Buffer.from(m.sig, "base64"))) fail("서명이 live.mjs 의 공개 열쇠로 확인이 안 됨 — 열쇠 짝이 안 맞음");
fs.writeFileSync(MANI, JSON.stringify(m, null, 2) + "\n");
if (shellChanged) fs.writeFileSync(LOCK, JSON.stringify({ shell: SHELL, files: shellNow }, null, 2) + "\n");
git(["add", "--", IN_REPO("board/live.json"), path.relative(REPO, LOCK).split(path.sep).join("/")]);
console.log(`✓ 새 서버 판 ${m.seq} 서명함(${LIVE_FILES.length}개)${shellChanged ? ` · 껍데기 잠금 ${SHELL}` : ""} — 이제 커밋 · 올리면 새 채팅부터 퍼짐`);
