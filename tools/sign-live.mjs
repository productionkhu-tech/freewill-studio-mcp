#!/usr/bin/env node
// 프리윌 보드 서명하기(관리 PC 전용 — 설치물에 안 들어감). 보드 서버 속(logic · make-review · board.html)이나 화면(app.js · app.css)을 고쳤으면 올리기 전에 돌린다.
// 보드 파일은 board-app/ (설치 자리 ~/.freewill-studio/board-app 과 같은 모양). board-app/scripts/make-review.mjs 는 플러그인 것과 바이트까지 같아야 한다(여기서 확인).
//   node tools/sign-live.mjs            바뀐 게 있으면 새 판 번호로 board/live.json 에 서명(없으면 그대로)
//   node tools/sign-live.mjs --check    live.json 이 지금 파일과 맞는지만(안 맞으면 실패 — 커밋 전 검사)
// 보드 설치(install/install-board.ps1)가 받는 파일 묶음(board/install.json)도 같이 서명한다 — 화면(app.js · app.css)만 고쳐도 다시 서명.
//   node tools/sign-live.mjs --shell    껍데기(server.mjs · live.mjs)를 일부러 바꿨을 때 — SHELL 을 올린 뒤
//   node tools/sign-live.mjs --shell-same  껍데기를 고쳤지만 속과 주고받는 건 그대로일 때(SHELL 그대로 — 옛 껍데기도 새 속을 계속 받고,
//                                          새로 설치한 PC 만 고친 껍데기). 12/4 받기 주소 꼬리표처럼. SHELL 을 올리면 옛 설치가 새 속을 거절한다
// 비밀 열쇠: ~/.freewill-studio/signing/live-ed25519.pem (저장소 밖 · 이 PC 만). 공개 열쇠는 board/live.mjs 에 박혀 있다.
// 껍데기는 사용자 PC 에서 설치 스크립트를 다시 돌려야만 바뀐다 — 그래서 실수로 바뀌면 여기서 막는다(사용자에게 "이것도 해 주세요"가 생기지 않게).
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto"; import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUG = path.join(REPO, "board-app");
const COPIES = ["make-review.mjs", "send-to-nanobanana.mjs", "send-to-seedance.mjs", "read-local-apps.mjs"];   // 플러그인 scripts 의 사본(보내기 = 보드 12/3 — 보드가 보내기 스크립트를 직접 돌린다)
const LIVE_FILES = ["board/logic.mjs", "board/board.html", ...COPIES.map((c) => `scripts/${c}`)];
const SHELL_FILES = ["board/server.mjs", "board/live.mjs", "board/daemon.mjs"];   // daemon = 공유 보드 서버(12/3)
const INSTALL_FILES = [...LIVE_FILES, "board/live.json", "board/server.mjs", "board/live.mjs", "board/daemon.mjs", "board/app.js", "board/app.css"];
const installText = (m) => `freewill-install\n${m.seq}\n` + Object.keys(m.files).sort().map((k) => `${k} ${m.files[k]}`).join("\n");   // install-board.ps1 의 확인과 똑같이
const INST = path.join(PLUG, "board", "install.json");
const LOCK = path.join(REPO, "tools", "shell.lock.json");
const MANI = path.join(PLUG, "board", "live.json");
const KEY = path.join(os.homedir(), ".freewill-studio", "signing", "live-ed25519.pem");
const args = new Set(process.argv.slice(2));

// 깃허브가 내주는 것 = 커밋에 들어가는 그대로(줄 끝 CRLF/LF 포함 — 이 저장소엔 CRLF 로 들어간 파일도 있음 12/2).
// 그래서 디스크 파일이 아니라 git 이 담을 내용(인덱스)을 잰다. 서명할 땐 먼저 git add.
const IN_REPO = (rel) => `board-app/${rel}`;
const git = (a, o = {}) => execFileSync("git", a, { cwd: REPO, maxBuffer: 64e6, ...o });
const hashOf = (rel) => crypto.createHash("sha256").update(git(["cat-file", "blob", `:${IN_REPO(rel)}`])).digest("hex");
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const { SHELL, signText } = await import(pathToFileURL(path.join(PLUG, "board", "live.mjs")).href);
const fail = (s) => { console.error(`✗ ${s}`); process.exit(1); };
// 보드가 쓰는 make-review · 보내기 스크립트는 플러그인 것의 사본 — 다르면 서명하지 않는다(고칠 땐 플러그인 것을 고치고 board-app 으로 복사)
for (const c of COPIES) { const a = fs.readFileSync(path.join(REPO, "plugins", "freewill-studio", "scripts", c), "utf8").replace(/\r\n/g, "\n");
  const b = fs.readFileSync(path.join(PLUG, "scripts", c), "utf8").replace(/\r\n/g, "\n");
  if (a !== b) fail(`board-app/scripts/${c} 가 plugins/freewill-studio/scripts/${c} 와 다름 — 플러그인 것을 board-app 으로 복사한 뒤 다시`); }
if (!args.has("--check")) git(["add", "--", ...LIVE_FILES.map(IN_REPO), ...SHELL_FILES.map(IN_REPO), IN_REPO("board/app.js"), IN_REPO("board/app.css")]);   // 지금 파일을 담고 잰다(--check 는 담긴 그대로)

// 1) 껍데기 검사
const shellNow = Object.fromEntries(SHELL_FILES.map((f) => [f, hashOf(f)]));
const lock = readJson(LOCK);
const shellChanged = !lock || SHELL_FILES.some((f) => lock.files?.[f] !== shellNow[f]);
if (shellChanged) {
  if (!args.has("--shell") && !args.has("--shell-same")) fail(`껍데기 파일이 바뀌었어요: ${SHELL_FILES.filter((f) => lock?.files?.[f] !== shellNow[f]).join(", ")}\n  사용자 PC 에선 설치 스크립트를 다시 돌려야 퍼집니다. 정말 바꾼 거면 board/live.mjs 의 SHELL 을 올리고 --shell 로(속이 새 껍데기를 요구할 때),\n  속과 주고받는 게 그대로면 --shell-same 으로 다시.`);
  // 껍데기 파일을 새로 더하기만 했으면(있던 것은 그대로) SHELL 은 그대로 — 옛 설치도 새 속을 계속 받는다
  const changedOld = SHELL_FILES.filter((f) => lock?.files?.[f] && lock.files[f] !== shellNow[f]);
  if (lock && changedOld.length && SHELL <= lock.shell && !args.has("--shell-same")) fail(`껍데기를 바꿨으면 SHELL 을 올려야 해요(지금 ${SHELL}, 잠금 ${lock.shell}) — 속과 주고받는 게 그대로면 --shell-same`);
  if (args.has("--shell-same") && lock && SHELL !== lock.shell) fail(`--shell-same 인데 SHELL 이 바뀜(지금 ${SHELL}, 잠금 ${lock.shell})`);
}

// 2) 서명할 내용
const files = Object.fromEntries(LIVE_FILES.map((f) => [f, hashOf(f)]));
const cur = readJson(MANI);
const same = cur && cur.shell === SHELL && LIVE_FILES.every((f) => cur.files?.[f] === files[f]) && Object.keys(cur.files || {}).length === LIVE_FILES.length;
if (args.has("--check")) {
  if (shellChanged) fail("껍데기 잠금이 안 맞음 — node tools/sign-live.mjs --shell");
  if (!same) fail("서버 판 서명이 지금 파일과 안 맞음 — node tools/sign-live.mjs 로 서명한 뒤 커밋");
  const inst = readJson(INST);
  if (!inst || INSTALL_FILES.some((f) => inst.files?.[f] !== hashOf(f)) || Object.keys(inst.files || {}).length !== INSTALL_FILES.length) fail("설치 묶음(board/install.json) 서명이 지금 파일과 안 맞음 — node tools/sign-live.mjs 로 서명한 뒤 커밋");
  console.log("✓ 서버 판 서명 · 설치 묶음 서명 · 껍데기 잠금 맞음"); process.exit(0);
}
if (!fs.existsSync(KEY)) fail(`비밀 열쇠가 없음: ${KEY}`);
const PRIV = crypto.createPrivateKey(fs.readFileSync(KEY));
const pubB64 = /const PUB = [^"]*"([A-Za-z0-9+/=]+)"/.exec(fs.readFileSync(path.join(PLUG, "board", "live.mjs"), "utf8"))?.[1];
const pubOk = (text, sig) => pubB64 && crypto.verify(null, Buffer.from(text), crypto.createPublicKey({ key: Buffer.from(pubB64, "base64"), format: "der", type: "spki" }), Buffer.from(sig, "base64"));
// 설치 묶음 — 서버 판(live.json)을 정한 뒤에 잰다
function signInstall() {
  const files = Object.fromEntries(INSTALL_FILES.map((f) => [f, hashOf(f)]));
  const old = readJson(INST);
  if (old && INSTALL_FILES.every((f) => old.files?.[f] === files[f]) && Object.keys(old.files || {}).length === INSTALL_FILES.length) return `설치 묶음 ${old.seq} 그대로`;
  const m = { seq: Date.now(), files };
  m.sig = crypto.sign(null, Buffer.from(installText(m)), PRIV).toString("base64");
  if (!pubOk(installText(m), m.sig)) fail("설치 묶음 서명이 live.mjs 의 공개 열쇠로 확인이 안 됨 — 열쇠 짝이 안 맞음");
  fs.writeFileSync(INST, JSON.stringify(m, null, 2) + "\n"); git(["add", "--", IN_REPO("board/install.json")]);
  return `설치 묶음 ${m.seq} 서명함(${INSTALL_FILES.length}개)`;
}
if (same && !shellChanged) { console.log(`✓ 서버 판 ${cur.seq} 그대로 · ${signInstall()}`); process.exit(0); }

const m = { seq: Date.now(), shell: SHELL, files };
m.sig = crypto.sign(null, Buffer.from(signText(m)), PRIV).toString("base64");
// 공개 열쇠로 다시 확인(열쇠가 짝이 맞는지)
if (!pubOk(signText(m), m.sig)) fail("서명이 live.mjs 의 공개 열쇠로 확인이 안 됨 — 열쇠 짝이 안 맞음");
fs.writeFileSync(MANI, JSON.stringify(m, null, 2) + "\n");
if (shellChanged) fs.writeFileSync(LOCK, JSON.stringify({ shell: SHELL, files: shellNow }, null, 2) + "\n");
git(["add", "--", IN_REPO("board/live.json"), path.relative(REPO, LOCK).split(path.sep).join("/")]);
const instMsg = signInstall();
console.log(`✓ ${instMsg} · 새 서버 판 ${m.seq} 서명함(${LIVE_FILES.length}개)${shellChanged ? ` · 껍데기 잠금 ${SHELL}` : ""} — 이제 커밋 · 올리면 새 채팅부터 퍼짐`);
