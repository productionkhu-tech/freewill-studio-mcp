// 프리윌 보드(개발판)의 실제 동작 — server.mjs 가 부를 때마다 새로 읽는다(고쳐도 대화를 다시 열 필요 없음).
// 읽기: make-review.mjs --board-json(작업 폴더를 읽기만) · 반영: make-review.mjs --apply(검수 페이지 저장과 같음).
// 화면(ui://freewill/board.html)이 데이터 · 그림을 받는 세 길:
//   A. 화면 → 이 PC 그림 서버 직접(흉내 호스트) · R. 화면 → resources/read(Codex) · C. 도구 결과 _meta(Claude Code — 썸네일 + 앞 6초 미리보기)
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto";
import { spawnSync, spawn } from "node:child_process"; import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MR = path.resolve(HERE, "../scripts/make-review.mjs");
const STATE = path.join(os.homedir(), ".freewill-studio", "board");   // 마지막 작업 · 고르던 것 · 기록(사람이 열 일 없음)
const CACHE = path.join(os.tmpdir(), "freewill-board");               // 썸네일 · 미리보기 · 보기용 영상(7일 지나면 지움)
export const UI = "ui://freewill/board.html";
export const port = () => globalThis.__fwPort || 7961;
export const origin = () => `http://127.0.0.1:${port()}`;
const G = (globalThis.__fw ||= { work: "", model: null, modelAt: 0, byId: new Map(), refs: new Map(), inflight: new Map(), slots: 0, queue: [], hits: [], swept: 0 });

export const note = (s) => { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "mcp.log"), `${new Date().toISOString().slice(0, 19)} ${s}\n`); } catch {} };
const readJson = (p, d = {}) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const sha = (s, n = 12) => crypto.createHash("sha1").update(String(s)).digest("hex").slice(0, n);
export const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".mov": "video/quicktime",
  ".m4v": "video/mp4", ".webm": "video/webm", ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript; charset=utf-8" };
const APP_VER = () => Math.round(Math.max(...["app.js", "app.css"].map((f) => fs.statSync(path.join(HERE, f)).mtimeMs)) / 1000).toString(36);
const UI_VER = () => Math.round(fs.statSync(path.join(HERE, "board.html")).mtimeMs / 1000).toString(36);
const app = () => ({ js: fs.readFileSync(path.join(HERE, "app.js"), "utf8"), css: fs.readFileSync(path.join(HERE, "app.css"), "utf8"), ver: APP_VER() });
const client = () => String(globalThis.__fwClient?.info?.name || "");
const isCodex = () => /codex|openai|chatgpt/i.test(client());

export const INSTRUCTIONS = [
  "프리윌 보드(개발판) — 작업 폴더의 생성 결과(이미지 · 영상)를 채팅 안 검수 보드로 띄운다. 생성 · 과금 없음.",
  "1) 사용자가 보드 · 검수 · 결과 보기를 원하면 freewill_board(work=작업 폴더 절대 경로)를 부른다. 작업 폴더를 모르면 묻는다(한 번 연 폴더는 기억).",
  "2) 보드에서 사용자가 '채팅으로 보내기'를 누르면 '[검수 N회차] …' 글이 온다 → freewill_board_apply(text=그 글 그대로)로 반영하고 결과를 짧게 알린다.",
  "   반영 = 검수 페이지 저장과 같다: OK 는 제자리, 보류는 hold/ 로, 다시는 탈락(우리 사본만 지움 — 앱 원본은 앱에 남음), 받지 않은 영상은 OK · 보류만 받는다.",
  "   다시 고른 컷은 다시 만들기를 제안만 한다(돈이 듦 — 사용자 확인 없이 보내지 않는다).",
  "3) '… 를 다음 컷 레퍼런스로 써 줘 — id X' → freewill_board_take(id=X)로 파일 경로를 받아 다음 작업의 레퍼런스로 쓴다.",
  "4) '… 원본 받아 줘 — id X' → board_save(id=X). '… 전체 길이로 보여 줘 — id X' → board_open(id=X).",
  "5) 보드는 스스로 채팅에 글을 보내지 않는다. 사용자가 보드에서 고르기만 하고 다음 일을 시키면, 짐작하지 말고 '채팅으로 보내기'를 먼저 눌러 달라고 한다.",
  "6) 화면(보드)이 안 보이는 환경(CLI 등)이면 요약을 글로 알리고 작업 페이지(make-review --serve)를 연다.",
].join("\n");

// ---------- 작업 폴더 ----------
const isWork = (w) => !!w && (fs.existsSync(path.join(w, "05_prompts", "review")) || fs.existsSync(path.join(w, "_검수")));
function findWork(start) {
  let w = path.resolve(String(start || ""));
  for (let i = 0; i < 6; i++) { if (isWork(w)) return w; const up = path.dirname(w); if (up === w) break; w = up; }
  return "";
}
function useWork(arg) {
  if (arg) {
    const w = findWork(arg);
    if (!w) return { error: `작업 폴더가 아님(또는 없음): ${arg} — 05_prompts/review(예전 틀 _검수)가 있는 폴더를 준다` };
    G.work = w; try { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(path.join(STATE, "last.json"), JSON.stringify({ work: w, at: new Date().toISOString() })); } catch {}
    return { work: w };
  }
  const w = G.work || readJson(path.join(STATE, "last.json")).work;
  if (w && isWork(w)) { G.work = w; return { work: w }; }
  return { error: "작업 폴더를 모름 — freewill_board(work=<작업 폴더 절대 경로>)로 한 번 알려 준다" };
}
function model(force = false) {
  if (!G.work) return null;
  if (!force && G.model && G.model.work === G.work && Date.now() - G.modelAt < 1500) return G.model;
  const r = spawnSync(process.execPath, [MR, G.work, "--board-json"], { encoding: "utf8", maxBuffer: 256e6, timeout: 60000, windowsHide: true });
  if (r.status !== 0) throw new Error(`make-review 읽기 실패: ${String(r.stderr || r.error || "").trim().slice(0, 300)}`);
  G.model = JSON.parse(r.stdout); G.modelAt = Date.now(); return G.model;
}

// ---------- 그림 · 영상(이 PC 의 ffmpeg — 한 번 만들면 임시 폴더에 둔다) ----------
const ENC = (s) => encodeURIComponent(s);
const srcOf = (m) => (m.remote ? `${m.sd || "http://127.0.0.1:3000"}/api/media/${ENC(m.task)}?ext=${ENC(path.extname(m.file))}` : m.abs);
const keyOf = (m) => { if (m.remote) return sha(`task:${m.task}`, 16); try { const s = fs.statSync(m.abs); return sha(`${m.abs}|${s.size}|${s.mtimeMs}`, 16); } catch { return sha(m.abs, 16); } };
async function slot(fn) {   // 한 번에 ffmpeg 넷까지
  if (G.slots >= 4) await new Promise((r) => G.queue.push(r));
  G.slots++; try { return await fn(); } finally { G.slots--; G.queue.shift()?.(); }
}
function ffmpeg(args, ms = 180000) {
  return new Promise((res) => {
    const p = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    let err = ""; p.stderr.on("data", (d) => (err += d)); const to = setTimeout(() => p.kill(), ms);
    p.on("close", (code) => { clearTimeout(to); res({ code, err }); }); p.on("error", (e) => { clearTimeout(to); res({ code: -1, err: String(e.message || e) }); });
  });
}
async function ensure(out, args) {   // out 이 없으면 ffmpeg 로 만든다(같은 것을 동시에 두 번 만들지 않음)
  if (fs.existsSync(out) && fs.statSync(out).size > 0) return out;
  if (G.inflight.has(out)) return G.inflight.get(out);
  const job = slot(async () => {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const tmp = out.replace(/(\.\w+)$/, `.part${process.pid}$1`);
    const r = await ffmpeg([...args, tmp]);
    if (r.code === 0 && fs.existsSync(tmp) && fs.statSync(tmp).size > 0) { try { fs.renameSync(tmp, out); } catch {} }
    else { try { fs.unlinkSync(tmp); } catch {} note(`ffmpeg 실패 ${path.basename(out)}: ${r.err.trim().slice(0, 160)}`); }
    return fs.existsSync(out) ? out : null;
  });
  G.inflight.set(out, job); try { return await job; } finally { G.inflight.delete(out); }
}
const thumbOf = (m) => ensure(path.join(CACHE, "th", keyOf(m) + ".jpg"), [...(m.video ? ["-ss", "0.4"] : []), "-i", srcOf(m), "-frames:v", "1", "-vf", "scale=320:-2", "-q:v", "7"]);
const largeOf = (m) => ensure(path.join(CACHE, "lg", keyOf(m) + ".jpg"), ["-i", srcOf(m), "-frames:v", "1", "-vf", "scale='min(1600,iw)':-2", "-q:v", "3"]);
const viewOf = (m) => ensure(path.join(CACHE, "vw", keyOf(m) + ".mp4"), ["-i", srcOf(m), "-vf", "scale='min(1280,iw)':-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "24",
  "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"]);
const previewOf = (m) => ensure(path.join(CACHE, "pv", keyOf(m) + ".mp4"), ["-i", srcOf(m), "-t", "6", "-vf", "scale=480:-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "31",
  "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart"]);
const refThumbOf = (p) => ensure(path.join(CACHE, "rf", sha(p, 16) + ".jpg"), ["-i", p, "-frames:v", "1", "-vf", "scale=240:-2", "-q:v", "7"]);
async function originalOf(m) {   // 받기 — 받은 파일은 그대로, 받지 않은 영상은 앱에서 한 번 받아 임시 폴더에
  if (!m.remote) return fs.existsSync(m.abs) ? m.abs : null;
  const out = path.join(CACHE, "orig", keyOf(m) + path.extname(m.file));
  if (fs.existsSync(out)) return out;
  const r = await fetch(srcOf(m)); if (!r.ok) throw new Error(`앱에서 못 받음(HTTP ${r.status}) — 시댄스 앱이 켜져 있어야 한다`);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); return out;
}
// 화면이 부르는 그림 주소(th/<id>.jpg · vw/<id>.mp4 · lg/<id>.jpg · rf/<id>.jpg) → 이 PC 파일
export async function safeMedia(rel) {
  const m = /^(th|vw|lg|rf|pv)\/([a-z0-9]+)\.(jpg|mp4)$/.exec(String(rel || ""));
  if (!m) return null;
  if (m[1] === "rf") { const p = G.refs.get(m[2]); return p && fs.existsSync(p) ? refThumbOf(p) : null; }
  if (!G.byId.size && G.work) data();
  const t = G.byId.get(m[2]); if (!t) return null;
  return m[1] === "th" ? thumbOf(t) : m[1] === "lg" ? largeOf(t) : m[1] === "pv" ? previewOf(t) : t.video ? viewOf(t) : null;
}

// Codex 는 <video> 로 가는 길을 다 막는다(12/2 확인) — 화면이 직접 푼다(WebCodecs → canvas, 소리 WebAudio).
// 보기용 영상(H.264 · faststart)에서 샘플 위치표(ffprobe) + avcC + 소리(m4a)를 한 묶음으로. 다시 인코딩 없음.
function codecOf(p) {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=profile,level", "-of", "json", p], { encoding: "utf8", windowsHide: true });
  let x = {}; try { x = JSON.parse(r.stdout || "{}").streams?.[0] || {}; } catch {}
  const pi = { Baseline: 0x42, "Constrained Baseline": 0x42, Main: 0x4d, High: 0x64 }[x.profile] ?? 0x64, cf = x.profile === "Constrained Baseline" ? 0xe0 : 0;
  return "avc1." + [pi, cf, x.level > 0 ? x.level : 40].map((n) => n.toString(16).padStart(2, "0")).join("");
}
export async function wcPack(rel) {
  const src = await safeMedia(rel); if (!src || !/\.mp4$/.test(src)) return null;
  const cache = src.replace(/\.mp4$/, ".wc.json");
  if (fs.existsSync(cache) && fs.statSync(cache).mtimeMs >= fs.statSync(src).mtimeMs) return fs.readFileSync(cache, "utf8");
  const pr = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height:packet=pts_time,size,pos,flags:format=duration",
    "-show_packets", "-of", "json", src], { encoding: "utf8", maxBuffer: 128e6, windowsHide: true });
  let j; try { j = JSON.parse(pr.stdout); } catch { return null; }
  const vs = j.streams?.[0]; if (!vs || vs.codec_name !== "h264") return null;
  const buf = fs.readFileSync(src);
  let i = -1; do { i = buf.indexOf("avcC", i + 1); } while (i >= 4 && buf[i + 4] !== 1);
  if (i < 4) return null;
  const desc = buf.subarray(i + 4, i - 4 + buf.readUInt32BE(i - 4));
  const samples = (j.packets || []).map((p) => [+p.pos, +p.size, +p.pts_time, String(p.flags).includes("K") ? 1 : 0]).filter((s) => s[0] >= 0);
  const aout = src.replace(/\.mp4$/, ".m4a");
  if (!fs.existsSync(aout)) await ffmpeg(["-i", src, "-vn", "-c:a", "copy", aout]);
  const audio = fs.existsSync(aout) && fs.statSync(aout).size > 0 ? fs.readFileSync(aout).toString("base64") : null;
  const out = JSON.stringify({ codec: codecOf(src), description: desc.toString("base64"), width: vs.width, height: vs.height, duration: +j.format?.duration || 0, samples, data: buf.toString("base64"), audio });
  fs.writeFileSync(cache, out); return out;
}

// ---------- 보드 데이터 ----------
export const idOf = (key) => "t" + sha(`${G.work}\n${key}`, 10);
const picksFile = () => path.join(STATE, "picks", sha(G.work, 12) + ".json");
const prettyModel = (s) => String(s || "").replace(/^dreamina-/, "").replace(/-\d{6}$/, "").replace(/^seedance-(\d)-(\d)/i, "Seedance $1.$2");
const IMG = /\.(png|jpe?g|webp)$/i;
const sceneOrder = (s) => (/^S\d{3}$/.test(s) ? `1${s}` : `0${s}`);   // 에셋 먼저, 씬은 번호 순
export function data() {
  const m = model(); if (!m) return null;
  const picks = new Map((readJson(picksFile()).picks || []).map((p) => [p[0], p]));
  G.byId = new Map(); G.refs = new Map();
  const takes = m.takes.map((x) => {
    const id = idOf(x.key); G.byId.set(id, { ...x, sd: m.sd });
    const parts = x.label.split(" · ");
    const scene = x.scene || parts[0] || "기타", cut = x.cutNo || parts.slice(1).join(" ") || x.job || "—";
    const p = x.prompt && !x.prompt.why ? x.prompt : null;
    const refs = (p?.refs || []).filter((r) => IMG.test(r) && fs.existsSync(r)).slice(0, 6).map((r) => { const rid = sha(r, 16); G.refs.set(rid, r); return { name: path.basename(r), why: "", thumb: `rf/${rid}.jpg` }; });
    const t = { id, scene, cut, kind: x.video ? "video" : "image", take: x.take, brief: [x.label, x.job && x.job !== cut ? x.job : ""].filter(Boolean).join(" · "),
      file: x.file, state: x.status === "OK" ? "ok" : x.status === "보류" ? "hold" : "new", memo: "", at: x.at || 0, isNew: x.isNew, remote: x.remote,
      thumb: `th/${id}.jpg`, ...(x.video ? { play: `vw/${id}.mp4` } : { large: `lg/${id}.jpg` }),
      spec: { model: prettyModel(p?.model || x.model), res: /^\d+$/.test(x.res) ? `${x.res}p` : x.res, ratio: p?.ratio || "", dur: p?.duration ? `${p.duration}초` : "", record: p?.file || "" },
      prompt: p?.text || (x.prompt?.why ? `(${x.prompt.why})` : ""), refs };
    const k = picks.get(id); if (k && ["new", "ok", "hold", "redo"].includes(k[1])) { t.state = k[1]; t.memo = k[2] || ""; }
    return t;
  }).sort((a, b) => sceneOrder(a.scene).localeCompare(sceneOrder(b.scene)) || String(a.cut).localeCompare(String(b.cut)) || String(a.take).localeCompare(String(b.take)));
  const version = sha(takes.map((t) => `${t.id}:${t.state}`).join("|"), 12);
  return { work: m.name, title: m.title, round: m.round, scenes: {}, takes, version };
}
const summary = (d) => {
  const n = (s) => d.takes.filter((t) => t.state === s).length;
  return `검수 보드 — ${d.title} ${d.round}회차 · ${d.takes.length}개(영상 ${d.takes.filter((t) => t.kind === "video").length} · 이미지 ${d.takes.filter((t) => t.kind === "image").length}) · 볼 것 ${n("new") + n("hold")} · OK ${n("ok")}`;
};
const dataUrl = (p, mime) => (p && fs.existsSync(p) ? `data:${mime};base64,${fs.readFileSync(p).toString("base64")}` : null);
async function withDeadline(list, fn, ms) {   // 시간 안에 된 것만 — 나머지는 뒤에서 계속 만들어 다음 번에 싣는다
  const out = new Map(); const end = Date.now() + ms;
  await Promise.race([Promise.all(list.map(async (x) => { const r = await fn(x).catch(() => null); if (r && Date.now() < end) out.set(x, r); })), new Promise((r) => setTimeout(r, ms))]);
  return out;
}

// ---------- 고른 결과 반영(make-review --apply) ----------
const STATE_OF = { OK: "OK", 보류: "보류", 다시: "탈락" };
function parsePicks(text, d) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const head = /\[검수\s*(\d+)\s*회차\]/.exec(lines[0] || ""); if (!head) return { error: "'[검수 N회차]' 로 시작하는 보드 글이 아님" };
  // 줄마다 "<씬> <컷> <테이크> · <OK|보류|다시>[ — 메모]" — 보드 표시 이름이 긴 것부터 맞춘다(이름에 빈칸이 있어도)
  const names = d.takes.map((t) => ({ t, s: `${t.scene} ${t.cut} ${t.take}` })).sort((a, b) => b.s.length - a.s.length);
  const out = [], miss = [], dup = [];
  for (const line of lines.slice(1)) {
    const hit = names.filter((n) => line.startsWith(n.s + " · "));
    const m = hit.length ? new RegExp(`^ · (OK|보류|다시)(?: — (.*))?$`).exec(line.slice(hit[0].s.length)) : null;
    if (!hit.length || !m) { miss.push(line); continue; }
    const same = hit.filter((h) => h.s === hit[0].s);
    if (same.length > 1) { dup.push(line); continue; }
    out.push({ t: hit[0].t, status: STATE_OF[m[1]], redo: m[1] === "다시", memo: (m[2] || "").trim() });
  }
  return { round: +head[1], picks: out, miss, dup };
}
function apply(text, force) {
  const d = data(); if (!d) return { error: "작업 폴더를 모름" };
  const r = parsePicks(text, d); if (r.error) return r;
  if (r.round < d.round && !force) return { error: `이 글은 ${r.round}회차 것인데 작업은 이미 ${d.round}회차 — 이미 반영한 글 같음. 그래도 넣으려면 force:true` };
  if (!r.picks.length) return { error: `반영할 줄을 못 찾음${r.miss.length ? ` — 모르는 줄: ${r.miss.slice(0, 3).join(" / ")}` : ""}` };
  const takes = {}, cuts = {};
  for (const p of r.picks) {
    const x = G.byId.get(p.t.id); if (!x) continue;
    takes[x.key] = { status: p.status, memo: p.memo };
    if (p.redo && p.memo) cuts[`${x.folder}/${x.job}`] = `다시: ${p.memo}`;   // 다시 만들 때 볼 컷 메모(다음 회차의 '지난 피드백')
  }
  const at = new Date().toISOString();
  const file = path.join(STATE, "saved", `보드_${at.replace(/[:.]/g, "-")}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ page: "검수", from: "board", work: d.work, round: d.round, saved_at: at, takes, cuts }, null, 1));
  const run = spawnSync(process.execPath, [MR, G.work, "--apply", file], { encoding: "utf8", maxBuffer: 64e6, timeout: 600000, windowsHide: true });
  const outText = `${run.stdout || ""}${run.stderr ? `\n${run.stderr}` : ""}`.trim();
  note(`반영 ${r.picks.length}개 → ${run.status} ${outText.split("\n")[0]}`);
  if (run.status === 0) { try { fs.unlinkSync(picksFile()); } catch {} G.modelAt = 0; }
  return { ok: run.status === 0, text: outText, n: r.picks.length, miss: r.miss, dup: r.dup, redo: r.picks.filter((p) => p.redo).map((p) => `${p.t.scene} ${p.t.cut} ${p.t.take}`) };
}

// ---------- 다운로드 폴더 ----------
let DL_DIR = null;
function downloadsDir() {
  if (DL_DIR) return DL_DIR;
  if (process.platform === "win32") try {
    const r = spawnSync("powershell", ["-NoProfile", "-Command", "(New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path"], { encoding: "utf8", timeout: 8000, windowsHide: true });
    const p = String(r.stdout || "").trim(); if (p && fs.existsSync(p)) DL_DIR = p;
  } catch {}
  return (DL_DIR ||= path.join(os.homedir(), "Downloads"));
}
function saveToDownloads(src, name) {
  const dir = downloadsDir(); fs.mkdirSync(dir, { recursive: true });
  const ext = path.extname(name), base = path.basename(name, ext); let out = base + ext, n = 1;
  while (fs.existsSync(path.join(dir, out))) out = `${base} (${n++})${ext}`;   // 덮어쓰지 않음
  fs.copyFileSync(src, path.join(dir, out)); return { dir, name: out, path: path.join(dir, out) };
}
const openSystem = (target) => {
  try {
    if (process.platform === "win32") spawn("explorer.exe", [target], { detached: true, stdio: "ignore" }).unref();
    else spawn(process.platform === "darwin" ? "open" : "xdg-open", [target], { detached: true, stdio: "ignore" }).unref();
  } catch {}
};

// ---------- 도구 ----------
const APP_ONLY = { ui: { visibility: ["app"] } }, BOTH = { ui: { visibility: ["model", "app"] } };
const obj = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
export const TOOLS = [
  { name: "freewill_board", title: "프리윌 보드",
    description: "작업 폴더의 생성 결과(이미지 · 영상)를 채팅 안 검수 보드로 띄운다 — 씬 · 컷 번호대로 카드, OK · 보류 · 다시 고르기, 받기, 레퍼런스로. " +
      "사용자가 보드 · 검수 · 결과 보기를 원하면 부른다. 고른 결과는 사용자가 보드의 '채팅으로 보내기'를 누를 때만 이 대화에 '[검수 N회차] …' 글로 온다(→ freewill_board_apply). 생성 · 과금 없음.",
    inputSchema: obj({ work: { type: "string", description: "작업 폴더 절대 경로(05_prompts/review 가 있는 폴더, 그 안 아무 폴더도 됨). 비우면 마지막에 연 작업" },
      scene: { type: "string", description: "이 씬만(예: S030 또는 S030,S040). 비우면 전부" } }),
    annotations: { readOnlyHint: true, openWorldHint: false },
    get _meta() { const u = `${UI}?v=${UI_VER()}`; return { ui: { resourceUri: u }, "ui/resourceUri": u, "openai/outputTemplate": u }; } },
  { name: "freewill_board_apply", title: "보드 고른 것 반영",
    description: "보드에서 사용자가 '채팅으로 보내기'를 눌러 온 '[검수 N회차] …' 글을 작업 폴더에 반영한다(검수 페이지 저장과 같음): OK 제자리 · 보류 hold/ · 다시 = 탈락(우리 사본만 지움, 앱 원본은 남음) · 받지 않은 영상은 OK · 보류만 받음 · 회차 기록. " +
      "그 글이 왔을 때만, 받은 글을 그대로 text 에 넣어 부른다.",
    inputSchema: obj({ text: { type: "string", description: "보드가 보낸 글 전체('[검수 N회차]' 로 시작)" }, work: { type: "string", description: "비우면 보드를 연 작업" },
      force: { type: "boolean", description: "이미 지난 회차 글을 그래도 넣을 때만 true" } }, ["text"]),
    annotations: { destructiveHint: true, idempotentHint: true, openWorldHint: false }, _meta: BOTH },
  { name: "freewill_board_take", title: "보드 테이크 정보",
    description: "보드 글에 나온 id(예: '— id t1a2b3c4d5e')의 파일 경로 · 프롬프트 · 설정을 돌려준다. '다음 컷 레퍼런스로' 요청을 받았을 때 쓴다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), annotations: { readOnlyHint: true }, _meta: BOTH },
  { name: "board_save", title: "원본 받기", description: "보드 테이크(id)의 원본을 이 PC 의 다운로드 폴더에 복사한다(받지 않은 영상은 시댄스 앱에서 받아서). 보드의 '받기' · '원본 받아 줘' 글에 쓴다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), _meta: BOTH },
  { name: "board_open", title: "전체 길이로 보기", description: "보드 테이크(id)를 이 PC 의 브라우저에서 전체 길이로 연다. '전체 길이로 보여 줘' 글에 쓴다.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]), _meta: BOTH },
  { name: "board_reveal", title: "받은 파일 폴더 열기(화면 전용)", description: "보드가 받은 파일을 탐색기에서 보여 줄 때 쓴다. 에이전트는 부르지 않는다.",
    inputSchema: obj({ name: { type: "string" } }, ["name"]), _meta: APP_ONLY },
  { name: "board_pick", title: "고르던 것 저장(화면 전용)", description: "보드에서 고르던 것을 이 PC 에 잠시 저장한다(반영 아님). 에이전트는 부르지 않는다.",
    inputSchema: obj({ picks: { type: "array" } }, ["picks"]), _meta: APP_ONLY },
  { name: "board_data", title: "보드 데이터(화면 전용)", description: "보드 화면이 새로 도착한 결과를 확인할 때 쓴다. 에이전트는 부르지 않는다.",
    inputSchema: obj({}), annotations: { readOnlyHint: true }, _meta: APP_ONLY },
];
const text = (t, extra = {}) => ({ content: [{ type: "text", text: t }], ...extra });
const fail = (t) => text(t, { isError: true });
const savePicks = (picks) => { fs.mkdirSync(path.dirname(picksFile()), { recursive: true }); fs.writeFileSync(picksFile(), JSON.stringify({ at: new Date().toISOString(), picks }, null, 1)); };

export async function callTool(name, args = {}) {
  note(`tools/call ${name} ${client()}`);
  if (name === "freewill_board") {
    const w = useWork(args.work); if (w.error) return fail(w.error);
    let d; try { d = data(); } catch (e) { return fail(String(e.message || e)); }
    if (args.scene) { const want = new Set(String(args.scene).split(/[,\s]+/).filter(Boolean).map((s) => s.toUpperCase())); d.takes = d.takes.filter((t) => want.has(String(t.scene).toUpperCase())); }
    // 화면 전용 짐(_meta — 모델에겐 안 감): 썸네일 전부 · 미리보기 영상(앞 6초)은 Claude 처럼 영상 길이 막힌 곳에만, 볼 것 먼저 24개까지
    const thumbs = {}, previews = {};
    const tm = await withDeadline(d.takes, (t) => safeMedia(t.thumb), 60000);
    for (const [t, p] of tm) { const u = dataUrl(p, "image/jpeg"); if (u) thumbs[t.thumb] = u; }
    for (const t of d.takes) for (const r of t.refs || []) if (!thumbs[r.thumb]) { const p = await safeMedia(r.thumb).catch(() => null); const u = dataUrl(p, "image/jpeg"); if (u) thumbs[r.thumb] = u; }
    if (!isCodex()) {
      const want = d.takes.filter((t) => t.kind === "video").sort((a, b) => (a.state === "ok") - (b.state === "ok") || (b.at || 0) - (a.at || 0)).slice(0, 24);
      const pm = await withDeadline(want, (t) => previewOf(G.byId.get(t.id)), 60000);
      for (const [t, p] of pm) { const u = dataUrl(p, "video/mp4"); if (u) previews[t.play] = u; }
    }
    const s = summary(d);
    return text(`${s}. 사용자가 보드에서 고르고 '채팅으로 보내기'를 누르면 결과가 이 대화로 온다(그때 freewill_board_apply).`, {
      structuredContent: { summary: s, work: G.work, round: d.round, server: origin(),
        ifNoBoard: "화면(보드)이 안 보이는 환경이면 사용자에게 요약을 글로 알리고 작업 페이지(make-review --serve)를 열어 준다" },
      _meta: { "freewill/board": d, "freewill/thumbs": thumbs, "freewill/previews": previews, "freewill/ui": APP_VER(), "freewill/app": app() } });
  }
  if (name === "freewill_board_apply") {
    if (args.work) { const w = useWork(args.work); if (w.error) return fail(w.error); } else if (useWork().error) return fail("작업 폴더를 모름 — work 를 준다");
    let r; try { r = apply(args.text, !!args.force); } catch (e) { return fail(String(e.message || e)); }
    if (r.error) return fail(r.error);
    const tail = [r.miss?.length ? `못 찾은 줄 ${r.miss.length}: ${r.miss.slice(0, 5).join(" / ")}` : "", r.dup?.length ? `이름이 겹쳐 건너뜀 ${r.dup.length}: ${r.dup.slice(0, 5).join(" / ")}` : "",
      r.redo?.length ? `다시 고른 것 ${r.redo.length}개(${r.redo.slice(0, 6).join(" · ")}) — 다시 만들지 사용자에게 묻는다(돈이 듦)` : ""].filter(Boolean).join("\n");
    return text(`${r.ok ? "반영함" : "반영 실패"} — ${r.n}개\n${r.text}${tail ? `\n${tail}` : ""}`, { structuredContent: { ok: r.ok, n: r.n, redo: r.redo }, ...(r.ok ? {} : { isError: true }) });
  }
  if (["freewill_board_take", "board_save", "board_open"].includes(name)) {
    if (!G.byId.size) { if (useWork().error) return fail("작업 폴더를 모름"); data(); }
    const id = String(args.id || "").replace(/^id\s*/, "").trim(), x = G.byId.get(id);
    if (!x) return fail(`모르는 id: ${id} — 보드를 다시 열어 본다`);
    if (name === "freewill_board_take") {
      const p = x.prompt && !x.prompt.why ? x.prompt : null;
      return text([`${x.label} ${x.take} — ${x.status || "미정"}${x.remote ? " · 아직 받지 않음(앱에 있음)" : ""}`, `파일: ${x.remote ? `(받지 않음) ${x.abs}` : x.abs}`,
        p ? `설정: ${[prettyModel(p.model), p.mode, p.ratio, p.duration ? `${p.duration}초` : ""].filter(Boolean).join(" · ")} · 보낸 기록 ${p.file}` : "", p ? `프롬프트:\n${p.text}` : ""].filter(Boolean).join("\n"),
        { structuredContent: { id, key: x.key, path: x.abs, remote: x.remote, task: x.task || undefined, status: x.status } });
    }
    if (name === "board_save") {
      let src; try { src = await originalOf(x); } catch (e) { return fail(String(e.message || e)); }
      if (!src) return fail("원본 없음");
      const r = saveToDownloads(src, x.file); note(`받기 ${r.path}`);
      return text(`다운로드 폴더에 저장: ${r.name}`, { structuredContent: { saved: true, name: r.name, dir: r.dir } });
    }
    openSystem(`${origin()}/view/${x.video ? `vw/${id}.mp4` : `lg/${id}.jpg`}`);
    return text("이 PC 의 브라우저에서 열었음", { structuredContent: { ok: true } });
  }
  if (name === "board_reveal") {
    const p = path.join(downloadsDir(), path.basename(String(args.name || "")));
    if (!fs.existsSync(p)) return fail("파일 없음");
    if (process.platform === "win32") try { spawn("explorer.exe", [`/select,${p}`], { detached: true, stdio: "ignore" }).unref(); } catch {}
    else openSystem(path.dirname(p));
    return text("폴더 열었음", { structuredContent: { ok: true } });
  }
  if (name === "board_pick") { if (useWork().error) return fail("작업 폴더를 모름"); savePicks(args.picks || []); return text(`저장 ${args.picks?.length ?? 0}건`, { structuredContent: { saved: args.picks?.length ?? 0 } }); }
  if (name === "board_data") { if (useWork().error) return fail("작업 폴더를 모름"); return text("보드 데이터", { structuredContent: { board: data() } }); }
  return fail(`모르는 도구 ${name}`);
}

// ---------- 리소스(화면이 호스트를 거쳐 읽는 길 — Codex) ----------
export const TEMPLATES = [
  { uriTemplate: "freewill://media/{file}", name: "보드 그림 · 영상", mimeType: "application/octet-stream" },
  { uriTemplate: "freewill://wc/{file}", name: "보드 영상(화면이 직접 푸는 묶음)", mimeType: "application/json" },
  { uriTemplate: "freewill://board/state", name: "보드 상태", mimeType: "application/json" },
];
const b64json = (s) => JSON.parse(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
export async function readResource(uri) {
  uri = String(uri || "");
  if (uri.startsWith(UI)) return [{ ...resource(), uri }];
  if (uri === "freewill://board/state") { if (useWork().error) return null; return [{ uri, mimeType: "application/json", text: JSON.stringify(data()) }]; }
  let m = /^freewill:\/\/media\/(.+)$/.exec(uri);
  if (m) { const p = await safeMedia(decodeURIComponent(m[1])); return p ? [{ uri, mimeType: MIME[path.extname(p).toLowerCase()] || "application/octet-stream", blob: fs.readFileSync(p).toString("base64") }] : null; }
  m = /^freewill:\/\/wc\/(.+)$/.exec(uri);
  if (m) { const j = await wcPack(decodeURIComponent(m[1])); return j ? [{ uri, mimeType: "application/json", text: j }] : null; }
  m = /^freewill:\/\/report\/([A-Za-z0-9_-]+)$/.exec(uri);   // 보드가 스스로 남기는 진단 한 줄
  if (m) { try { fs.mkdirSync(STATE, { recursive: true }); fs.appendFileSync(path.join(STATE, "report.jsonl"), JSON.stringify({ at: new Date().toISOString(), client: client(), ...b64json(m[1]) }) + "\n"); } catch {} return [{ uri, mimeType: "application/json", text: "{\"ok\":true}" }]; }
  m = /^freewill:\/\/pick\/([A-Za-z0-9_-]+)$/.exec(uri);   // 도구를 못 부르는 화면의 고르던 것 저장 — 읽기 한 번 = 저장 한 번
  if (m) { if (useWork().error) return null; const picks = b64json(m[1]); savePicks(picks); return [{ uri, mimeType: "application/json", text: JSON.stringify({ saved: picks.length }) }]; }
  return null;
}
export const resource = () => {
  const dom = [origin(), `http://localhost:${port()}`];
  return { uri: UI, mimeType: "text/html;profile=mcp-app", text: fs.readFileSync(path.join(HERE, "board.html"), "utf8"),
    _meta: { ui: { csp: { connectDomains: dom, resourceDomains: dom }, prefersBorder: false },
      "openai/widgetCSP": { connect_domains: dom, resource_domains: dom }, "openai/widgetPrefersBorder": false } };
};

// ---------- 그림 서버(127.0.0.1) — 흉내 호스트 · 전체 길이 보기 · 받기 링크 ----------
const cors = (req) => ({ "Access-Control-Allow-Origin": req.headers.origin || "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range", "Access-Control-Allow-Private-Network": "true", "Cross-Origin-Resource-Policy": "cross-origin", Vary: "Origin" });
function sendFile(req, res, p, extra = {}) {
  const size = fs.statSync(p).size, type = MIME[path.extname(p).toLowerCase()] || "application/octet-stream";
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (m) { const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : size - 1;
    res.writeHead(206, { ...cors(req), ...extra, "Content-Type": type, "Content-Range": `bytes ${a}-${b}/${size}`, "Accept-Ranges": "bytes", "Content-Length": b - a + 1 });
    return fs.createReadStream(p, { start: a, end: b }).pipe(res); }
  res.writeHead(200, { ...cors(req), ...extra, "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" });
  fs.createReadStream(p).pipe(res);
}
const body = async (req) => { let b = ""; for await (const c of req) b += c; return b; };
function sweep() {   // 임시 폴더의 7일 지난 그림 · 영상은 지운다(하루 한 번)
  if (Date.now() - G.swept < 864e5) return; G.swept = Date.now();
  for (const d of ["th", "lg", "vw", "pv", "rf", "orig"]) { const dir = path.join(CACHE, d); if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); try { if (Date.now() - fs.statSync(p).mtimeMs > 7 * 864e5) fs.unlinkSync(p); } catch {} } }
}
export async function serve(req, res) {
  sweep();
  const u = new URL(req.url, origin());
  G.hits.push({ at: Date.now(), m: req.method, p: u.pathname, origin: req.headers.origin || "" }); if (G.hits.length > 300) G.hits.shift();
  if (req.method === "OPTIONS") { res.writeHead(204, cors(req)); return res.end(); }
  const json = (o, s = 200) => { res.writeHead(s, { ...cors(req), "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(o)); };
  const page = (f, csp) => { res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "text/html; charset=utf-8", "Cache-Control": "no-cache", ...(csp ? { "Content-Security-Policy": csp } : {}) }); res.end(fs.readFileSync(f, "utf8")); };
  if (u.pathname === "/api/board") { if (u.searchParams.get("work")) useWork(u.searchParams.get("work")); return useWork().error ? json({ error: "작업 폴더를 모름" }, 404) : json(data()); }
  if (u.pathname === "/api/hits") return json(G.hits.slice(-80));
  const mm = /^\/((?:th|vw|lg|rf|pv)\/[a-z0-9]+\.(?:jpg|mp4))$/.exec(u.pathname);
  if (mm) { const p = await safeMedia(mm[1]); return p ? sendFile(req, res, p) : json({ error: "없음" }, 404); }
  if (u.pathname.startsWith("/dl/")) {   // 받기 링크 — 시스템 브라우저가 이 주소를 연다
    const x = G.byId.get(decodeURIComponent(u.pathname.slice(4))); let p = null; try { p = x && (await originalOf(x)); } catch {}
    return p ? sendFile(req, res, p, { "Content-Disposition": `attachment; filename*=UTF-8''${ENC(x.file)}` }) : json({ error: "원본 없음" }, 404);
  }
  if (u.pathname.startsWith("/view/")) {   // 전체 길이로 보기 — 시스템 브라우저에서 한 장
    const rel = decodeURIComponent(u.pathname.slice(6)); if (!/^(vw|lg)\/[a-z0-9]+\.(mp4|jpg)$/.test(rel)) return json({ error: "없음" }, 404);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(`<!doctype html><meta charset="utf-8"><title>프리윌 보드</title><body style="margin:0;background:#000;display:grid;place-items:center;height:100vh">` +
      (rel.endsWith(".mp4") ? `<video src="/${rel}" controls autoplay style="max-width:100%;max-height:100vh"></video>` : `<img src="/${rel}" style="max-width:100%;max-height:100vh">`));
  }
  if (u.pathname === "/api/pick" && req.method === "POST") { const r = await callTool("board_pick", JSON.parse((await body(req)) || "{}")); return json(r.structuredContent || {}); }
  if (u.pathname === "/api/report" && req.method === "POST") { try { fs.appendFileSync(path.join(STATE, "report.jsonl"), (await body(req)).replace(/\n/g, " ") + "\n"); } catch {} return json({ ok: true }); }
  if (u.pathname === "/board.html") return page(path.join(HERE, "board.html"));
  // 흉내 호스트(개발 · 자동 점검용) — ?codex=1 이면 Codex 처럼 영상 blob 을 막는 CSP, nodirect 면 이 PC 주소까지 막음
  if (u.pathname === "/board-codex.html") return page(path.join(HERE, "board.html"), u.searchParams.has("nodirect") ? "media-src 'none'; img-src data:; connect-src 'none'" : `media-src ${origin()}`);
  if (u.pathname === "/sim") return page(path.join(HERE, "dev", "host-sim.html"));
  if (u.pathname === "/qa.js") return page(path.join(HERE, "dev", "qa.js"));
  if (u.pathname === "/api/qa" && req.method === "POST") { fs.mkdirSync(STATE, { recursive: true }); fs.writeFileSync(path.join(STATE, "qa-result.json"), await body(req)); return json({ ok: true }); }
  if (u.pathname === "/sim/read" && req.method === "POST") { const c = await readResource(JSON.parse((await body(req)) || "{}").uri); return c ? json({ contents: c }) : json({ error: "없는 리소스" }, 404); }
  if (u.pathname === "/sim/call" && req.method === "POST") { const { name, arguments: a } = JSON.parse((await body(req)) || "{}"); return json(await callTool(name, a)); }
  json({ error: "없는 주소" }, 404);
}
