// 고정 껍데기(SHELL) — 서버 속(logic · make-review · 훅 · board.html)을 깃허브에서 받아, 우리 서명이 맞을 때만 쓴다.
// 그래서 서버를 고쳐 올리면 사용자는 아무것도 안 해도 "새 채팅"부터 새 서버로 돈다(Claude · GPT 둘 다 새 채팅마다 서버를 새로 띄움 — 12/2 확인).
// 받은 것이 서명 · 내용 확인에 걸리거나, 이 껍데기보다 새 껍데기를 요구하거나, 인터넷이 없으면 → 전에 받아 둔 판 → 플러그인에 든 판.
// ⚠ 이 파일 · server.mjs 는 "껍데기"라 바꾸면 설치 스크립트를 다시 돌려야 퍼진다 — 바꿀 땐 SHELL 을 올리고 tools/sign-live.mjs --shell.
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";

export const SHELL = 1;
const TEST = process.env.FREEWILL_LIVE_TEST === "1";   // 자동 시험에서만 주소 · 열쇠 · 저장 자리를 바꿀 수 있음
const PUB = (TEST && process.env.FREEWILL_LIVE_PUB) || "MCowBQYDK2VwAyEAwBFy75LSFxn2MtAul9JnvTSFfWthCGUox4DSUWUExaw=";
const RAW = (TEST && process.env.FREEWILL_LIVE_RAW) || "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main/board-app/";
export const ROOT = (TEST && process.env.FREEWILL_LIVE_ROOT) || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // 플러그인 뿌리
const STATE = (TEST && process.env.FREEWILL_LIVE_STATE) || path.join(os.homedir(), ".freewill-studio", "board");
const LIVE = path.join(STATE, "live-server");
const DEV = !TEST && (fs.existsSync(path.join(ROOT, "..", ".git")) || process.env.FREEWILL_BOARD_LIVE === "0");   // 저장소(board-app/../.git)에서 띄우면 받지 않음
const CHECK_EVERY = 60e3;   // 새 채팅이 몰려도 1분에 한 번만 묻기(깃허브 파일 서버가 5분 동안 같은 사본을 내줌)

const note = (s) => { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "mcp.log"), `${new Date().toISOString().slice(0, 19)} [껍데기] ${s}\n`); } catch {} };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");
// 서명하는 글 — 순서가 늘 같게(scripts/sign-live.mjs 와 똑같이)
export const signText = (m) => `freewill-live\n${m.seq}\n${m.shell}\n` + Object.keys(m.files).sort().map((k) => `${k} ${m.files[k]}`).join("\n");
function verify(m) {
  try {
    if (!m || !Number.isFinite(m.seq) || !Number.isFinite(m.shell) || !m.files || typeof m.sig !== "string") return false;
    for (const [k, v] of Object.entries(m.files)) if (!/^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/i.test(k) || k.includes("..") || !/^[0-9a-f]{64}$/.test(v)) return false;   // 플러그인 밖 경로 · 이상한 이름 막음
    return crypto.verify(null, Buffer.from(signText(m)), crypto.createPublicKey({ key: Buffer.from(PUB, "base64"), format: "der", type: "spki" }), Buffer.from(m.sig, "base64"));
  } catch { return false; }
}
const bundledSeq = () => readJson(path.join(ROOT, "board", "live.json"))?.seq || 0;
// 받아 둔 판 — 플러그인 판보다 새것이고, 이 껍데기로 돌 수 있고, 파일이 다 있을 때만
function current() {
  const c = readJson(path.join(LIVE, "current.json"));
  if (!c || !(c.seq > bundledSeq()) || !(c.shell <= SHELL) || !c.files) return null;
  const dir = path.join(LIVE, String(c.seq));
  for (const k of Object.keys(c.files)) if (!fs.existsSync(path.join(dir, k))) return null;
  return { ...c, dir };
}
let PIN;   // 서버: 대화를 시작할 때 정한 판을 그 대화 끝까지(대화 중간에 바뀌지 않게)
export const pin = () => (PIN = current() || false);
export function resolve(rel) {
  const c = PIN === undefined ? current() : PIN;
  return c && c.files[rel] && !BAD.has(rel) ? path.join(c.dir, rel) : path.join(ROOT, rel);
}
const BAD = new Set();   // 받은 판이 실제로 안 돌면(불러오기 오류) 그 대화에선 플러그인 판으로
export const markBad = (rel, why) => { BAD.add(rel); note(`받은 판 ${rel} 이 안 돌아 플러그인 판으로: ${String(why).slice(0, 160)}`); };
export const info = () => { const c = PIN === undefined ? current() : PIN; return { shell: SHELL, bundled: bundledSeq(), live: c ? c.seq : 0, using: c ? "받은 판" : "플러그인 판", dev: DEV }; };

// 12/4 — 깃허브 원본 주소(CDN, 서울)가 gzip 으로 달라는 요청에만 live.json 옛 사본(12/3)을 12시간 넘게 내줬다(압축 안 함 · br 은 새것).
// Node 는 늘 gzip 을 달라고 해서 이 PC 의 보드 서버가 그동안 새 판을 하나도 못 받았다. 2분 단위 꼬리표(?v=)로 묻는다 — 같은 2분 안의
// PC 들은 한 사본을 나눠 받아 깃허브엔 거의 안 닿고, 옛 사본이 끼어도 2분 뒤엔 새 열쇠라 새로 받는다(받은 것은 어차피 서명 · 해시로 확인).
async function get(rel, ms) {
  const r = await fetch(`${RAW}${rel}?v=${Math.floor(Date.now() / 120e3)}`, { signal: AbortSignal.timeout(ms), redirect: "error" });
  if (!r.ok) throw new Error(`${rel} HTTP ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer()); if (b.length > 4e6) throw new Error(`${rel} 너무 큼`); return b;
}
// 새 판이 있으면 받는다 — 서명 확인 → 파일마다 내용 확인 → 다 맞을 때만 바꿔 끼움. 실패하면 아무것도 안 바뀜.
export async function refresh(ms = 2500) {
  if (DEV) return "개발 폴더";
  const stamp = path.join(STATE, "live-check.json"), last = readJson(stamp);
  if (last && Date.now() - last.at < CHECK_EVERY) return "방금 확인함";
  try { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(stamp, JSON.stringify({ at: Date.now() })); } catch {}
  const t0 = Date.now();
  try {
    const m = JSON.parse((await get("board/live.json", ms)).toString("utf8"));
    if (!verify(m)) throw new Error("서명이 안 맞음 — 안 씀");
    if (m.shell > SHELL) return `새 판이 새 껍데기(${m.shell})를 요구 — 플러그인이 업데이트될 때까지 지금 판`;
    const have = Math.max(bundledSeq(), current()?.seq || 0);
    if (m.seq <= have) return `최신(${m.seq})`;
    const dir = path.join(LIVE, String(m.seq)), left = Math.max(800, ms - (Date.now() - t0));
    const files = await Promise.all(Object.entries(m.files).map(async ([k, h]) => {
      const p = path.join(dir, k); if (fs.existsSync(p) && sha256(fs.readFileSync(p)) === h) return [k, null];
      const b = await get(k, left); if (sha256(b) !== h) throw new Error(`${k} 내용이 서명과 다름(아직 퍼지는 중일 수 있음)`); return [k, b];
    }));
    for (const [k, b] of files) if (b) { const p = path.join(dir, k), tmp = `${p}.${process.pid}.tmp`; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(tmp, b); fs.renameSync(tmp, p); }
    const cur = path.join(LIVE, "current.json"), tmp = `${cur}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ seq: m.seq, shell: m.shell, files: m.files, at: new Date().toISOString() })); fs.renameSync(tmp, cur);
    try { for (const d of fs.readdirSync(LIVE)) if (/^\d+$/.test(d) && Number(d) < m.seq - 7 * 864e5) fs.rmSync(path.join(LIVE, d), { recursive: true, force: true }); } catch {}   // 일주일 넘은 옛 판 정리
    note(`새 서버 판 ${m.seq} 받음(${Date.now() - t0}ms) — 이 대화부터`);
    return `새 판 ${m.seq}`;
  } catch (e) { note(`새 서버 판 확인 못 함(지금 판 그대로): ${e.message || e}`); return "실패"; }
}
