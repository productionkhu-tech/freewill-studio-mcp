// board-app level 6 —이 화면이 기대하는 서버 기능 단계(logic.mjs SERVER_LEVEL 과 맞춘다)
// ---------- MCP Apps 연결(호스트와 JSON-RPC, postMessage) ----------
const Bridge = window.Bridge;

const I = {
  prev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
  bug:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="6" width="8" height="14" rx="4"/><path d="M12 6V3M8 10H4M16 10h4M8 15H4M16 15h4M9 4l1.5 2M15 4l-1.5 2"/></svg>',
  video:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-2.5v8l-5-2.5"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  expand:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
  shrink:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
  ref:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h12M12 6l6 6-6 6"/></svg>',
  ext:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/></svg>',
};
const LABEL = { new:"새로", ok:"OK", hold:"KEEP", redo:"NG", running:"만드는 중", failed:"실패" };   // 현장 말 그대로 — KEEP 보류, NG 안 씀(탈락)
const COLOR = { new:"var(--font-02)", ok:"var(--ok)", hold:"var(--hold)", redo:"var(--err)", running:"var(--font-05)", failed:"var(--err)" };
const PRIO = { new:0, hold:1, redo:2, failed:3, running:4, ok:5 };
const TODO = new Set(["new","hold","redo","failed","running"]);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const qs = new URLSearchParams(location.search);

// ---------- 상태 ----------
const st = { kind:"all", todo:false, open:null, sel:{}, display:"inline", toast:"", help:false, arrivals:[], view:(() => { try { return localStorage.getItem("freewill-board:view") || "board"; } catch { return "board"; } })() };
const diag = { host:"(없음)", path:"?", fetchA:null, fetchErr:"", resR:null, metaC:null, message:null, context:null, link:null, display:null, csp:[], caps:{}, live:0 };
const LOG = [];   // 버그 제보용 최근 기록 — 이 화면 안에만 두고, 사람이 '로그 복사'를 누를 때만 밖으로
const logEv = (k, v = "") => { LOG.push(`${new Date().toTimeString().slice(0, 8)} ${k}${v ? ` ${String(v).replace(/\s+/g, " ").slice(0, 160)}` : ""}`); if (LOG.length > 80) LOG.shift(); };
window.addEventListener("error", (e) => logEv("오류", `${e.message} @${String(e.filename || "").split("/").pop()}:${e.lineno || ""}`));
window.addEventListener("unhandledrejection", (e) => logEv("오류", String(e.reason?.message || e.reason)));
if (window.Bridge && !Bridge.__logged) {   // 호스트와 주고받은 것을 남긴다(그림 · 영상 읽기는 실패만)
  const _req = Bridge.request; Bridge.__logged = true;
  Bridge.request = async (m, p, ms) => {
    if (m !== "ui/message") window.__fwLastReq = Date.now();   // 같은 누름을 다른 요청이 썼는지(Claude 규칙) 가릴 때 씀
    const t0 = Date.now(), quiet = m === "resources/read" && /^freewill:\/\/((media|wc|report)\/|board\/state$)/.test(p?.uri || "");   // 그림 · 영상 · 새로 확인(3초마다)은 실패만
    const what = m === "tools/call" ? ` ${p?.name}` : m === "ui/request-display-mode" ? ` ${p?.mode}` : m === "resources/read" ? ` ${String(p?.uri || "").slice(0, 32)}` : "";
    try { const r = await _req(m, p, ms); if (!quiet || r?.isError) logEv(m, `${r?.isError ? `거절 ${r._reason || ""}` : "됨"}${what}${r?.mode ? ` →${r.mode}` : ""} ${Date.now() - t0}ms`); return r; }
    catch (e) { logEv(m, `실패${what} ${e.message}`); throw e; }
  };
}
let DATA = null, T = [], byCut = {}, SERVER = "http://127.0.0.1:7961", MEDIA = "C", META = null, THUMBS = {}, PREVIEWS = {}, UIVER = "", HOSTCTX = null, ORIG = new Set(), ORIGHOW = {};   // ORIG = 원본이 실려 온 테이크(12/8 — 크게 보기가 원본 그대로)
document.addEventListener("securitypolicyviolation", (e) => {
  if (!diag.policy && e.originalPolicy) diag.policy = String(e.originalPolicy).slice(0, 1800);   // 호스트 보안 규칙 원문(무엇이 허락되는지 정확히 알려고)
  logEv("막힘", `${e.effectiveDirective || e.violatedDirective} ${String(e.blockedURI).slice(0, 50)}`);
  if (diag.csp.length < 6) diag.csp.push(`${e.effectiveDirective || e.violatedDirective} ← ${String(e.blockedURI).slice(0, 50)}`);
  if (MEDIA === "R" && VID === "data" && /media-src/.test(e.effectiveDirective || "") && /^data/.test(String(e.blockedURI))) { VID = diag.probe?.direct ? "direct" : wcOK() ? "wc" : "direct"; blobCache.clear(); if (DATA) render({ keepMedia: true }); }
});
const wcOK = () => typeof VideoDecoder === "function" && typeof EncodedVideoChunk === "function";
const caps = () => diag.caps || {};

// ---------- 받는 길: R(Claude 를 거쳐 리소스 읽기) · A(이 PC 주소 직접) · C(도구 결과에 실린 썸네일) ----------
const readRes = async (uri, ms = 30000) => { const r = await Bridge.request("resources/read", { uri }, ms); return r?.contents?.[0]; };
const blobCache = new Map();
const b64ToUrl = (b64, mime) => { const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([u8], { type: mime })); };
// R 길 영상 방식(VID): data(기본) → direct(이 PC 주소가 닿으면) → wc(<video> 길이 다 막힌 화면)
//   Codex 12/2: blob · data 는 보안 규칙(media-src), 이 PC 주소는 브라우저(로컬 주소 차단), 작업자 MediaSource 도 blob 으로 쳐서 막힘.
//   wc = 화면이 영상을 직접 푼다 — WebCodecs VideoDecoder → canvas, 소리는 WebAudio. 시계는 소리 기준(소리가 못 켜지면 화면 시계).
let VID = "data";
const b64ToBytes = (b64) => { const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
const wcCache = new Map();
let wcLive = [];
async function wcData(p) {
  if (wcCache.has(p)) return wcCache.get(p);
  const r = await readRes(`freewill://wc/${p}`, 30000); const j = JSON.parse(r.text);
  const d = { codec: j.codec, width: j.width, height: j.height, duration: j.duration, samples: j.samples, bytes: b64ToBytes(j.data), desc: b64ToBytes(j.description), audio: j.audio ? b64ToBytes(j.audio) : null };
  wcCache.set(p, d); return d;
}
const fmt = (s) => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, "0")}`;
class WCPlayer {
  constructor(box, p, { muted = false, autoplay = true, start = 0, controls = true, loop = false } = {}) {
    Object.assign(this, { box, p, muted, loop, pos: start, paused: true, readyState: 0, q: [], raf: 0, dead: false, shown: false, next: 0, skip: 0, ended: false });
    box.player = this;
    box.innerHTML = `<canvas class="wc-c"></canvas>` + (controls ? `<div class="wc-ctl"><button class="wc-pp" aria-label="재생">▶</button><span class="wc-t">0:00 / 0:00</span>` +
      `<input class="wc-seek" type="range" min="0" max="1000" value="0" aria-label="탐색"><button class="wc-mute" aria-label="소리 끄기">소리</button></div>` : "");
    this.cv = box.querySelector("canvas"); this.g = this.cv.getContext("2d");
    if (controls) {
      const q = (c) => box.querySelector(c);
      q(".wc-pp").onclick = () => (this.paused ? this.play() : this.pause());
      const sk = q(".wc-seek"); sk.oninput = () => { this.drag = true; q(".wc-t").textContent = `${fmt(sk.value / 1000 * this.duration)} / ${fmt(this.duration)}`; };
      sk.onchange = () => { this.drag = false; this.currentTime = sk.value / 1000 * this.duration; };
      q(".wc-mute").onclick = () => { this.muted = !this.muted; if (this.gain) this.gain.gain.value = this.muted ? 0 : 1; q(".wc-mute").textContent = this.muted ? "소리 꺼짐" : "소리"; };
      this.cv.onclick = () => (this.paused ? this.play() : this.pause());
    }
    wcLive.push(this);
    this.ready = this.init(autoplay).catch((e) => { diag.wcErr = String(e.message || e); this.box.classList.add("wc-fail"); });
  }
  async init(autoplay) {
    const d = (this.d = await wcData(this.p)); if (this.dead) return;
    this.cv.width = d.width; this.cv.height = d.height; this.duration = d.duration;
    if (d.audio && !this.muted) {
      try { this.ac = new AudioContext(); this.ab = await this.ac.decodeAudioData(d.audio.slice().buffer); this.gain = this.ac.createGain(); this.gain.connect(this.ac.destination); }
      catch (e) { this.ac = null; diag.wcAudioErr = String(e.message || e); }
    }
    this.cfg(); this.seekTo(this.pos); this.tick();
    if (autoplay) this.play();
  }
  cfg() {
    if (!this.dec) this.dec = new VideoDecoder({ output: (f) => { if (this.dead || f.timestamp < this.skip) { f.close(); return; } this.q.push(f); }, error: (e) => { diag.wcErr = String(e.message || e); } });
    this.dec.configure({ codec: this.d.codec, description: this.d.desc, codedWidth: this.d.width, codedHeight: this.d.height });
  }
  seekTo(t) {
    const S = this.d.samples; t = Math.max(0, Math.min(t, Math.max(0, this.duration - 0.05))); this.pos = t;
    let k = 0; for (let i = 0; i < S.length; i++) if (S[i][3] && S[i][2] <= t + 1e-6) k = i;   // 앞쪽 가장 가까운 키프레임부터 다시 푼다
    for (const f of this.q) f.close(); this.q = [];
    try { this.dec.reset(); } catch {} this.cfg();
    this.skip = Math.round((t - 0.045) * 1e6); this.next = k; this.shown = false; this.ended = false;
  }
  feed() {
    const S = this.d.samples;
    while (this.next < S.length && this.dec.decodeQueueSize < 6 && this.q.length < 10) {
      const [pos, size, t, key] = S[this.next++];
      try { this.dec.decode(new EncodedVideoChunk({ type: key ? "key" : "delta", timestamp: Math.round(t * 1e6), data: this.d.bytes.subarray(pos, pos + size) })); } catch (e) { diag.wcErr = String(e.message || e); }
    }
    if (this.next >= S.length && this.dec.decodeQueueSize === 0 && !this.flushed) { this.flushed = true; this.dec.flush().catch(() => {}); }   // 끝 몇 장을 내보내게
  }
  clock() { if (this.paused) return this.pos; return this.audioOn ? this.ac.currentTime - this.t0 : performance.now() / 1000 - this.t0; }
  get currentTime() { return this.clock(); }
  set currentTime(t) { const was = !this.paused; this.pause(); this.flushed = false; this.seekTo(t); if (was) this.play(); }
  async play() {
    if (this.dead || !this.d) return;
    if (this.ended || this.pos >= this.duration - 0.05) { this.flushed = false; this.seekTo(0); }
    this.paused = false; this.audioOn = false;
    if (!this.muted && !this.reported) { this.reported = true; const p0 = this.pos; setTimeout(() => { if (this.dead) return;   // 실제 호스트에서 재생되는지 스스로 남김(1.5초 뒤 한 번)
      report("wc-play", { file: this.p, from: p0, t: +this.currentTime.toFixed(2), rs: this.readyState, audio: this.audioOn, ac: this.ac?.state || "없음", q: this.q.length, next: this.next, err: diag.wcErr || "", aerr: diag.wcAudioErr || "" }); }, 1500); }
    if (this.ac && this.ab) {
      try { await Promise.race([this.ac.resume(), new Promise((r) => setTimeout(r, 300))]); } catch {}
      if (this.ac.state === "running" && !this.paused) {
        this.src = this.ac.createBufferSource(); this.src.buffer = this.ab; this.src.connect(this.gain); this.src.start(0, Math.min(this.pos, this.ab.duration));
        this.t0 = this.ac.currentTime - this.pos; this.audioOn = true; return;
      }
    }
    this.t0 = performance.now() / 1000 - this.pos;   // 소리를 못 켜면(사용자 누름 없이 열린 때 등) 화면 시계로
  }
  pause() { if (this.paused) return; this.pos = this.clock(); this.paused = true; try { this.src?.stop(); } catch {} this.src = null; }
  tick() {
    if (this.dead) return;
    this.feed();
    const t = this.clock(); let draw = null;
    while (this.q.length && this.q[0].timestamp / 1e6 <= t + 0.005) { const f = this.q.shift(); if (draw) draw.close(); draw = f; }
    if (!draw && !this.shown && this.q.length) draw = this.q.shift();   // 멈춘 채 탐색한 직후 — 그 자리 한 장
    if (draw) { this.g.drawImage(draw, 0, 0, this.cv.width, this.cv.height); draw.close(); this.shown = true; this.readyState = 4; }
    if (!this.paused && t >= this.duration - 0.02 && this.next >= this.d.samples.length && !this.q.length) {
      if (this.loop) { this.pause(); this.flushed = false; this.seekTo(0); this.play(); } else { this.pause(); this.pos = this.duration; this.ended = true; }
    }
    // 다음 장: 화면 갱신(rAF)과 짧은 타이머 중 먼저 오는 쪽 — 창이 가려져 rAF 가 멈춰도 멈추지 않게
    this.ui(); const id = (this.tid = (this.tid || 0) + 1);
    this.raf = requestAnimationFrame(() => { if (id === this.tid) this.tick(); }); this.to = setTimeout(() => { if (id === this.tid) this.tick(); }, 50);
  }
  ui() {
    this.box.classList.toggle("paused", this.paused);
    const pp = this.box.querySelector(".wc-pp"); if (!pp) return;
    const s = this.paused ? "▶" : "❚❚"; if (pp.textContent !== s) { pp.textContent = s; pp.setAttribute("aria-label", this.paused ? "재생" : "멈춤"); }
    if (!this.drag) { const t = this.clock(); this.box.querySelector(".wc-t").textContent = `${fmt(t)} / ${fmt(this.duration)}`; this.box.querySelector(".wc-seek").value = String(Math.round(t / (this.duration || 1) * 1000)); }
  }
  destroy() {
    this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.to); try { this.src?.stop(); } catch {} try { this.ac?.close(); } catch {}
    for (const f of this.q) f.close(); this.q = []; try { this.dec?.close(); } catch {}
  }
}
function wcSweep() { wcLive = wcLive.filter((p) => { if (p.box.isConnected) return true; p.destroy(); return false; }); }   // 화면에서 빠진 재생기 정리
async function setVideo(v, p, opt = {}) { v.src = await mediaUrl(p, opt); }
async function mediaUrl(p, { small = false, preview = false } = {}) {
  if (!p) return "";
  if (small && THUMBS[p] && MEDIA !== "A") return THUMBS[p];
  if (preview && PREVIEWS[p] && MEDIA !== "A" && !(MEDIA === "R" && VID !== "data")) return PREVIEWS[p];   // 마우스 올림 미리보기는 실려 온 짧은 것(바로 뜸)
  if (MEDIA === "A") return `${SERVER}/${p}`;
  if (MEDIA === "R") {
    if (VID === "direct") return `${SERVER}/${p}`;
    if (blobCache.has(p)) return blobCache.get(p);
    const c = await readRes(`freewill://media/${p}`); const url = `data:${c.mimeType};base64,${c.blob}`; blobCache.set(p, url); return url;
  }
  if (PREVIEWS[p]) return PREVIEWS[p];   // 리소스가 막힌 호스트: 도구 결과에 실려 온 짧은 미리보기
  return THUMBS[p] || THUMBS[(T.find((x) => x.large === p) || {}).thumb] || "";   // 큰 그림이 안 실려 왔으면 썸네일로(빈 그림 대신)
}
// 가볍게 받는 보드(LAZY)는 미리보기가 곧 온다 — 처음부터 재생 자리를 두고(받은 뒤 다시 그리지 않게), 마우스를 올린 것부터 받는다
const canPlay = (p) => MEDIA === "A" || MEDIA === "R" || !!PREVIEWS[p] || (MEDIA === "C" && LAZY() && diag.heavy !== false);

async function firstData() {
  // 리소스(Claude 를 거쳐) → 이 PC 주소 직접. 둘 다 안 되면 실려 온 것(META)만으로 간다.
  if (META) { DATA = META; diag.metaC = true; }
  if (caps().serverResources || qs.has("forceR")) {
    try { const c = await readRes("freewill://board/state", 3000); const d = JSON.parse(c.text); DATA = d; MEDIA = "R"; diag.resR = true; diag.path = "R(리소스)"; }
    catch (e) { diag.resR = false; }
  }
  if (MEDIA !== "R" && !qs.has("forceC")) {
    try { const ctl = new AbortController(); setTimeout(() => ctl.abort(), 2500); const r = await fetch(`${SERVER}/api/board${workQ()}`, { signal: ctl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
      DATA = await r.json(); MEDIA = "A"; diag.fetchA = true; diag.path = "A(직접)"; }
    catch (e) { diag.fetchA = false; diag.fetchErr = `${e.name}: ${e.message}`.slice(0, 60); }
  }
  if (MEDIA === "C") diag.path = "C(썸네일만)";
  return !!DATA;
}
function adopt(d) { DATA = d; T = d.takes; byCut = {}; for (const t of T) (byCut[t.scene] ??= {}, byCut[t.scene][t.cut] ??= []).push(t); }
// freewill_send 가 보내지 못했으면(표 승인 · 과금 · 설명서 바뀜 등) 머리줄 아래에 까닭 한 줄 — 에이전트가 고쳐 다시 보내면 새 보드가 뜬다
// 12/5 — 표 승인으로 멈춘 것은 에이전트가 바로 승인받고 다시 보낸다: 에이전트용 지시문 대신 사람 말로. 그리고 이 보드가 저절로 새로 고쳐지지 못하는데(Claude —
// 'IPC not available') 만드는 중 · 승인 중 카드가 있으면 굳은 보드라고 알린다(다 되면 에이전트가 결과 보드를 아래에 새로 띄움)
const frozenNote = () => (diag.toolPoll === false && MEDIA === "C" && T.some((t) => t.state === "running")
  ? `<div class="toast" role="status">이 보드는 저절로 안 바뀌어요 — 다 되면 아래에 <b>결과 보드</b>가 새로 떠요</div>` : "");
const sendStop = () => { const s = window.__tr?.structuredContent?.send; if (!s?.failed) return frozenNote();
  if (window.__tr?.structuredContent?.recovery?.tool === "freewill_ticket") return `<div class="toast send-stop" role="status"><b>사용 승인 받는 중</b> — 에이전트가 승인받고 곧 다시 보내요</div>`; const why = String(s.stop || "").split("\n").map((l) => l.trim()).filter(Boolean)[0] || "까닭은 채팅에";
  return `<div class="toast send-stop" role="status"><b style="color:var(--err)">보내지 못했어요</b> — ${esc(why.slice(0, 160))}</div>`; };
// 카드 · 크게 보기 · 미리보기 줄은 모두 16:9 틀에 그림 전체(contain, 안 자름) — 사용자 12/3 "비율이 다양하고 커스텀이 많으니 16:9 기준으로 다".
// (작업 비율대로 칸을 바꾸던 것은 뺌. 예전 21:9 고정은 시댄스 시네마 영상 기준으로 처음 잡았던 값)

// ---------- 새로 도착(보드가 보이는 동안만 조용히 확인) ----------
let liveTimer = null, liveStart = Date.now(), lastVersion = "", liveFails = 0;
// 이 보드의 작업 — 이 PC 주소로 받을 때도 알려 준다(다른 작업 · 다시 켜진 서버에서도 맞는 작업). 브라우저에서 혼자 열면 ?work=
const boardWork = () => window.__tr?.structuredContent?.work || qs.get("work") || "";
const workQ = () => (boardWork() ? `?work=${encodeURIComponent(boardWork())}` : "");
async function liveTick() {
  if (document.visibilityState === "hidden") return schedule();
  try {
    let d = null;
    try {
      if (MEDIA === "R") d = JSON.parse((await readRes("freewill://board/state", 8000)).text);
      else if (MEDIA === "A") { const r = await fetch(`${SERVER}/api/board${workQ()}`); if (!r.ok) throw new Error(`HTTP ${r.status}`); d = await r.json(); }
      else if (toolPoll()) d = await toolData();
      liveFails = 0;
    } catch (e) {
      // 12/3 사용자 "다 끝났는데 계속 만드는 중": 보드 서버가 다시 켜지면(대화마다 뜨는 서버 — 열쇠 · 포트가 바뀜) 이 PC 주소 · 리소스 길이 막힌다.
      // 같은 실패를 되풀이하지 않고 도구 길(C — 이 보드의 작업을 알려 묻는다)로 옮긴다. 그림도 다시 받는다(옛 주소 그림은 이제 404)
      logEv("새로 확인 실패", `${MEDIA} — ${String(e.message || e).slice(0, 80)}`);
      if (MEDIA !== "C" && ++liveFails >= 2 && Bridge.inFrame && diag.toolPoll !== false) {
        MEDIA = "C"; diag.path = "C(옮김)"; logEv("도구 길로 옮김", "이 PC 주소 · 리소스가 막혀서");
        d = await toolData(true); if (d && d !== STOP) { lastVersion = ""; render({ keepMedia: false }); }
      }
    }
    if (d === STOP) return;   // 같은 대화에서 다른 작업 보드를 새로 띄움 — 이 보드는 여기서 멈춤
    if (d && d.version !== lastVersion) { lastVersion = d.version; merge(d); }
    diag.live++;
  } catch {}
  schedule();
}
// 도구로 새로 확인(C 길) — 서버 4단계면 이 보드의 작업 · 이미 가진 테이크를 알려 새 것의 그림만 받는다. 한 번 막히면(호스트가 거절) 더 안 부른다.
const STOP = Symbol("stop");
const SLEVEL = () => window.__tr?._meta?.["freewill/app"]?.level || 3;
// 기능 목록의 serverTools 로 가르지 않는다 — 실제 Claude 는 목록에 없는데 앱 도구 부르기는 된다(12/3 "영원히 만드는 중": 이 조건 때문에 새로 확인을 아예 안 했다).
// 불러 보고 막히면(오류) 그때 멈춘다
const toolPoll = () => MEDIA === "C" && diag.toolPoll !== false && Bridge.inFrame;
async function toolData(all = false) {   // all: 그림을 다 다시 받는다(길을 옮겼을 때 — 가진 것도 옛 주소라)
  const args = SLEVEL() >= 4 ? { work: window.__tr?.structuredContent?.work || "", have: all ? [] : T.map((t) => t.id), ...(SLEVEL() >= 5 ? { round: DATA?.round } : {}), ...(SLEVEL() >= 6 ? { light: true } : {}), ...(window.__tr?.structuredContent?.all ? { all: true } : {}) } : {};   // all = 지난 회차까지 띄운 보드(12/8)
  let r;
  const frozen = () => { if (T.some((t) => t.state === "running")) render({ keepMedia: true }); };   // 굳은 보드 알림을 보이게
  try { r = await Bridge.request("tools/call", { name: "board_data", arguments: args }, 20000); }
  catch (e) { diag.toolPoll = false; logEv("새로 확인 막힘", String(e.message || e).slice(0, 120)); frozen(); return STOP; }
  if (r?.isError) { diag.toolPoll = false; logEv("새로 확인 막힘", JSON.stringify(r.content || r).slice(0, 160)); frozen(); return STOP; }
  if (r?.structuredContent?.stale) { logEv("새로 확인 멈춤", r.structuredContent.round ? `이 판 뒤에 반영됨(${r.structuredContent.round}회차) — 이 보드는 이대로` : "다른 작업 보드가 새로 뜸"); return STOP; }
  diag.toolPoll = true;
  const m = r?._meta || {}; Object.assign(THUMBS, m["freewill/thumbs"] || {}); Object.assign(PREVIEWS, m["freewill/previews"] || {});
  return r?.structuredContent?.board || null;
}
function schedule() { const age = Date.now() - liveStart; clearTimeout(liveTimer); liveTimer = setTimeout(liveTick, age < 120000 ? 3000 : age < 600000 ? 6000 : 15000); }
function merge(d) {
  const old = new Map(T.map((t) => [t.id, t])); const arrived = [];
  for (const n of d.takes) {
    const o = old.get(n.id);
    if (!o) { n.fresh = true; arrived.push(n); continue; }
    if ((o.state === "running" || o.state === "failed") && n.state === "new") { n.fresh = true; arrived.push(n); }
    else if (["ok","hold","redo"].includes(o.state) || o.memo) { n.state = o.state; n.memo = o.memo; }   // 내가 고른 건 그대로
    if (o.fresh) n.fresh = true;
  }
  if (!arrived.length && d.takes.length === T.length && d.takes.every((n) => old.get(n.id)?.state === n.state)) return;
  adopt(d);
  for (const a of arrived) {
    st.arrivals.push(a.id);
    const key = `${a.scene}/${a.cut}`, openHere = st.open && T.find((x) => x.id === st.open && `${x.scene}/${x.cut}` === key);
    if (!openHere) st.sel[key] = a.id;   // 그 컷을 보고 있지 않으면 카드가 도착한 테이크를 보여 준다
  }
  render({ keepMedia: true });
  fillHeavy(arrived.map((a) => a.id));
}
// 가볍게(12/3, 서버 6단계): 도구 결과(대화 기록)엔 썸네일만 실려 온다 — 미리보기 영상 · 큰 그림은 보드가 뜬 뒤 board_heavy 로 몇 개씩 받는다(기록에 안 남음).
// 영상 먼저. 받아도 다시 그리지 않는다(재생 자리는 처음부터 있음 — 마우스를 올릴 때 받은 것을 씀). 막히면(호스트가 거절) 더 안 부르고
// 재생 자리를 빼려고 한 번만 다시 그린다(썸네일로).
const LAZY = () => !!window.__tr?._meta?.["freewill/lazy"];
const heavyAsked = new Set(), heavyQ = []; let heavyBusy = false;
async function heavyNow(id, p) {   // 마우스를 올린 테이크 — 줄 맨 앞으로, 올 때까지(최대 8초) 기다림
  if (!id || PREVIEWS[p] || diag.heavy === false) return;
  if (!heavyAsked.has(id)) { heavyAsked.add(id); heavyQ.unshift(id); } else { const i = heavyQ.indexOf(id); if (i > 0) { heavyQ.splice(i, 1); heavyQ.unshift(id); } }
  if (!heavyBusy) heavyLoop();
  for (let i = 0; i < 53 && !PREVIEWS[p] && diag.heavy !== false; i++) await new Promise((r) => setTimeout(r, 150));
}
function fillHeavy(ids) {
  if (!LAZY() || MEDIA !== "C" || !Bridge.inFrame || diag.heavy === false) return;
  const want = new Set(ids);
  const list = T.filter((t) => want.has(t.id) && !heavyAsked.has(t.id) && ((t.kind === "video" && t.play && !PREVIEWS[t.play]) || (t.kind === "image" && t.large && !THUMBS[t.large])))
    .sort((a, b) => (a.kind === "video" ? 0 : 1) - (b.kind === "video" ? 0 : 1));
  for (const t of list) { heavyAsked.add(t.id); heavyQ.push(t.id); }
  if (heavyQ.length && !heavyBusy) heavyLoop();
}
async function heavyLoop() {
  heavyBusy = true;
  while (heavyQ.length) {
    const ids = heavyQ.splice(0, 3);   // 조금씩 — 마우스를 올린 것이 오래 안 기다리게
    let r;
    try { r = await Bridge.request("tools/call", { name: "board_heavy", arguments: { ids, work: window.__tr?.structuredContent?.work || "" } }, 90000); }
    catch (e) { blocked(String(e.message || e)); break; }
    if (r?.isError) { blocked(JSON.stringify(r.content || r)); break; }
    diag.heavy = true;
    const m = r?._meta || {}; Object.assign(THUMBS, m["freewill/thumbs"] || {}); Object.assign(PREVIEWS, m["freewill/previews"] || {});
  }
  heavyBusy = false;
}
function blocked(why) {
  diag.heavy = false; heavyQ.length = 0; logEv("미리보기 받기 막힘", why.slice(0, 160));
  const a = document.activeElement, again = () => render({ keepMedia: true });   // 재생 자리를 빼고 썸네일로 — 메모를 쓰는 중이면 다 쓴 뒤에
  if (a && /^(TEXTAREA|INPUT)$/.test(a.tagName)) a.addEventListener("blur", () => setTimeout(again, 50), { once: true }); else again();
}

// ---------- 그리기 ----------
const show = (t) => (st.kind === "all" || t.kind === st.kind) && (!st.todo || TODO.has(t.state));
const order = (a, b) => (a.kind === b.kind ? 0 : a.kind === "image" ? -1 : 1) || String(a.take).localeCompare(String(b.take));
const visibleList = () => {
  if (st.view === "time") return T.filter(show).slice().sort((a, b) => (b.at || 0) - (a.at || 0) || String(a.id).localeCompare(String(b.id))); const out = []; for (const sc of Object.keys(byCut)) for (const c of Object.keys(byCut[sc]).sort()) for (const t of byCut[sc][c].slice().sort(order)) if (show(t)) out.push(t); return out; };
function header() {
  const n = (s) => T.filter((t) => t.state === s).length, look = T.filter((t) => ["new","hold","redo"].includes(t.state)).length;
  const bits = [`<span><b>${T.length}</b>개 · 볼 것 <b>${look}</b></span>`];
  for (const s of ["ok","hold","redo"]) if (n(s)) bits.push(`<span><i style="background:${COLOR[s]}"></i>${LABEL[s]} ${n(s)}</span>`);
  for (const s of ["running","failed"]) if (n(s)) bits.push(`<button data-jump="${s}"><i style="background:${COLOR[s]}"></i>${LABEL[s]} ${n(s)}</button>`);
  const arr = st.arrivals.map((id) => T.find((t) => t.id === id)).filter(Boolean);
  // 새로 도착 알림은 머리줄 아래에 떠 있는 띠(자리를 차지하지 않음) — 카드가 밀려 엉뚱한 단추를 누르는 일이 없게(Codex QA 12/2)
  // 머리 오른쪽 단추: 채팅 안에선 없음(12/4 사용자 "그 버튼 없애달라고 하지 않았나" — 12/3 엔 Claude 만 뺐음), 크게 본 상태에서만 '작게'(돌아갈 길)
  return `<div class="top"><div class="hd"><h1 class="title" title="판 ${esc(UIVER || "?")}"><span class="tt" title="${esc(DATA.title)}">${esc(DATA.title)}</span><small>${esc(DATA.work)} · ${DATA.round}회차</small></h1>
    <div class="tools"><div class="seg" role="group" aria-label="보기">${[["board","스토리보드"],["time","시간순"]].map(([k, l]) => `<button data-layout="${k}" aria-pressed="${st.view === k}">${l}</button>`).join("")}</div><div class="seg" role="group" aria-label="종류">${[["all","전체"],["video","영상"],["image","이미지"]].map(([k, l]) => `<button data-kind="${k}" aria-pressed="${st.kind === k}">${l} <span class="n">${k === "all" ? T.length : T.filter((t) => t.kind === k).length}</span></button>`).join("")}</div>
    <div class="seg"><button data-todo aria-pressed="${st.todo}">볼 것만</button></div>
</div>${canBig() && st.display === "fullscreen" ? `<button class="icon" data-display aria-label="작게" title="작게(채팅 안으로)">${I.shrink}</button>` : ""}</div>
    <div class="line">${bits.join("")}</div>${sendStop()}
</div>`;
}
function panel(key, cut, list) {
  const sel = list.find((t) => t.id === st.sel[key]) || list.slice().sort((a, b) => PRIO[a.state] - PRIO[b.state])[0];
  st.sel[key] = sel.id;
  const pickable = sel.state !== "running" && sel.state !== "failed";
  let inner;
  // 실패 · 만드는 중은 오른쪽 위 표시가 이미 말해 주므로 본문은 이유 한두 줄만(컷 번호와 안 겹치게 아래로)
  if (sel.state === "running") inner = `<div class="state-box"><span class="one">${esc(sel.wait)}</span><div class="bar"><i></i></div></div>`;
  else if (sel.state === "failed") inner = `<div class="state-box"><span class="one">${esc(sel.hint)}</span></div>`;
  else if (sel.broken) inner = brokenBox(sel);   // 12/8 — 비었거나 깨진 파일은 까만 칸 대신 까닭
  else inner = `<img data-m="${esc(sel.thumb)}" data-small="1" alt="">` + (sel.play && canPlay(sel.play) ? `<video muted loop playsinline preload="none" data-v="${esc(sel.play)}"></video>` : "")
    + (sel.kind === "video" && sel.spec?.dur && sel.spec.dur !== "—" ? `<span class="tag dur">${esc(sel.spec.dur)}</span>` : "");
  const stTag = sel.state === "new" ? "" : `<span class="tag st ${sel.state}">${LABEL[sel.state]}</span>`;
  const quick = pickable ? `<div class="quick">${["ok","hold","redo"].map((s) => `<button data-q="${s}" data-id="${sel.id}" aria-pressed="${sel.state === s}" data-s="${s}">${LABEL[s]}</button>`).join("")}</div>` : "";
  const chips = list.length ? `<div class="chips">${list.map((t) => `<button class="chip" data-cut="${key}" data-take="${t.id}" aria-pressed="${t.id === sel.id}"><i style="background:${t.fresh ? "var(--info)" : COLOR[t.state]}"></i>${esc(t.take)}${t.fresh ? " 방금" : ""}</button>`).join("")}</div>` : "";
  return { sel, html: `<div class="panel${st.open === sel.id ? " open" : ""}" data-state="${sel.state}">
    <div class="thumb" tabindex="0" role="button" title="${esc(sel.brief || "")}" aria-label="${cut} ${esc(sel.take)}" data-open="${sel.id}">${inner}<span class="tag cutno">${cut}</span>${stTag}${sel.fresh ? `<span class="tag fresh">방금</span>` : ""}${quick}</div>${chips}</div>` };
}
function detail(t) {
  let vis = visibleList().filter((x) => (x.state !== "running" && x.state !== "failed") || x.id === t.id), i = vis.findIndex((x) => x.id === t.id);
  if (i < 0) { vis = [t, ...vis]; i = 0; }   // 거르기로 빠진 테이크를 열었을 때(만드는 중 · 실패 바로가기 등)
  const pickable = t.state !== "running" && t.state !== "failed";
  const media = t.state === "failed" ? `<div class="state-box" style="position:relative"><b style="color:var(--err)">${I.alert}실패</b>${esc(t.hint)}</div>`
    : t.state === "running" ? `<div class="state-box" style="position:relative"><b>${I.clock}만드는 중</b>${esc(t.wait)}<div class="bar"><i></i></div></div>`
    : t.broken ? brokenBox(t, true)
    : t.kind === "video" && canPlay(t.play) ? `<video controls playsinline autoplay data-v="${esc(t.play)}" data-detail="1"></video>`
    : `<img data-m="${esc(t.kind === "video" ? t.thumb : (t.large || t.thumb))}" alt="">`;
  const spec = [t.spec?.model, t.spec?.res, t.spec?.ratio, t.spec?.dur, t.spec?.audio ? `오디오 ${t.spec.audio}` : ""].filter((v) => v && v !== "—" && v !== "오디오 —").join(" · ");
  // 크기는 바깥 틀(.ov)이 정한다 — 보드 안에 덮어 열림(호스트 패널 · 전체화면은 '크게'를 누를 때만)
  const big = st.display === "fullscreen";
  return `<div class="detail viewer" data-for="${t.id}">
    <div class="v-top"><b>${t.scene} ${t.cut} · ${esc(t.take)}</b><span class="tag-s ${t.state}">${LABEL[t.state]}</span><span class="sp"></span>
      <span class="v-count">${i + 1} / ${vis.length}</span><button class="icon" data-nav="-1" aria-label="이전" title="이전 (←)">${I.prev}</button><button class="icon" data-nav="1" aria-label="다음" title="다음 (→)">${I.next}</button>
      ${canBig() ? `<button class="icon" data-vfull aria-label="${big ? "작게" : "크게"}" title="${big ? "작게(채팅 안으로)" : "크게(옆 패널 · 전체 화면)"}">${I.expand}</button>` : ""}
      <button class="icon" data-log aria-label="버그 제보" title="버그 제보 — 로그 보기 · 복사">${I.bug}</button>
      <button class="btn2" data-close>닫기 <span style="color:var(--font-06);font-weight:500">Esc</span></button></div>
    <div class="v-body"><div class="v-media">${media}</div>
      <div class="v-side">
        ${pickable ? `<div class="choice" role="group" aria-label="고르기">${[["ok",1],["hold",2],["redo",3]].map(([s, k]) => `<button data-s="${s}" aria-pressed="${t.state === s}">${LABEL[s]} <span style="opacity:.5">${k}</span></button>`).join("")}</div>` : ""}
        ${pickable ? `<label class="memo-l">메모<textarea class="memo" rows="2" placeholder="고칠 점 · 남길 말(안 써도 됨) — 채팅으로 보낼 때 같이 감">${esc(t.memo)}</textarea></label>` : ""}
        ${t.brief ? `<p>${esc(t.brief)}</p>` : ""}${spec ? `<div class="spec">${esc(spec)}</div>` : ""}
        ${(t.refs || []).length ? `<div class="mats">${t.refs.map((r) => `<img data-m="${esc(r.thumb)}" data-small="1" alt="" title="${esc(r.name)} — ${esc(r.why)}">`).join("")}</div>` : ""}
        ${pickable ? `<div class="acts"><button class="btn2" data-copypath title="${esc(t.path || t.file || "")}">경로 복사</button>${MEDIA === "C" && !hiCapable() ? (ORIG.has(t.id) ? `<span class="orig-tag" title="${ORIGHOW[t.id] === "원본 해상도" ? "원본 해상도 그대로(용량만 줄임 — 채팅 응답 한도)" : "원본 파일 그대로"}${t.kind === "video" ? " · 전체 길이" : ""}">${esc(ORIGHOW[t.id] || "원본")}</span>` : (t.kind === "image" || PREVIEWS[t.play]) ? `<button class="btn2" data-full title="여기선 미리보기 — 누르면 에이전트가 이 테이크를 원본으로 다시 띄워 줌">원본으로 보기</button>` : "") : ""}<button class="btn2" data-ref>${I.ref}레퍼런스로</button></div>` : ""}
        ${st.toast ? `<div class="toast" style="margin-top:0">${st.toast}</div>` : ""}
        ${t.prompt ? `<details class="pr"${st.prOpen ? " open" : ""}><summary>프롬프트 보기 <button class="lnk" data-copy>복사</button></summary><pre>${esc(t.prompt)}</pre></details>` : ""}
      </div></div>
    <div class="v-strip">${vis.map((x) => `<button class="v-th${x.id === t.id ? " on" : ""}"${x.id === t.id ? " aria-current=\"true\"" : ""} data-jump-to="${x.id}" title="${x.scene} ${x.cut} ${esc(x.take)}"><img data-m="${esc(x.thumb)}" data-small="1" alt=""><span>${x.cut.replace("C0", "")}</span></button>`).join("")}</div>
  </div>`;
}
const yn = (v) => (v === null || v === undefined ? "?" : v ? "됨" : "안 됨");
const diagText = () => `연결 ${diag.path} · 리소스 ${yn(diag.resR)} · 직접 ${yn(diag.fetchA)}${diag.fetchErr && !diag.fetchA ? `(${diag.fetchErr})` : ""} · 도구결과 데이터 ${yn(diag.metaC)} · ` +
  `채팅 ${yn(diag.message)} · 문맥 ${yn(diag.context)} · 링크 ${yn(diag.link)} · 크게 ${yn(diag.display)} · 새로 확인 ${diag.live}회 · 위반 ${diag.csp.join(" / ") || "없음"} · ${diag.host} · ${Object.keys(caps()).join(",")}`;
function emptyView() {
  const KN = { video: "영상", image: "이미지" }, other = st.kind === "video" ? "image" : "video", n = T.filter((t) => t.kind === other).length;
  const why = !T.length && DATA?.round > 1 ? "새 결과를 기다리는 중 — 나오면 여기 바로 떠요(지난 판은 채팅 위 보드에서)" : st.todo ? "볼 것이 없음 — 다 골랐음" : st.kind !== "all" ? `${KN[st.kind]} 0개` : "보여 줄 것이 없음";
  const go = st.todo ? `<button class="btn2" data-todo>모두 보기</button>` : st.kind !== "all" && n ? `<button class="btn2" data-kind="${other}">${KN[other]} ${n}개 보기</button>` : "";
  return `<div class="loading empty">${why}${go ? ` ${go}` : ""}</div>`;
}
// 테이크 이름표 줄을 한 줄로 — 넘치면 고른 것은 남기고 뒤에서부터 접어 '+N' 으로(카드 높이가 테이크 수에 따라 들쭉날쭉하지 않게)
function fitChips() {
  for (const row of document.querySelectorAll(".chips")) {
    row.querySelector(".more")?.remove();
    const chips = [...row.querySelectorAll(".chip")]; chips.forEach((c) => (c.hidden = false));
    if (row.scrollWidth <= row.clientWidth + 1) continue;
    const more = document.createElement("button"); more.className = "chip more"; more.textContent = "+0"; row.appendChild(more);
    const sel = chips.find((c) => c.getAttribute("aria-pressed") === "true");
    for (let i = chips.length - 1; i >= 0 && row.scrollWidth > row.clientWidth + 1; i--) {
      if (chips[i] === sel) continue; chips[i].hidden = true; more.textContent = `+${chips.filter((c) => c.hidden).length}`;
    }
    const n = chips.filter((c) => c.hidden).length; more.title = more.ariaLabel = `테이크 ${n}개 더 — 크게 보기에서 다 보임`;
    more.onclick = () => { const th = row.closest(".panel")?.querySelector(".thumb"); if (th) openViewer(th.dataset.open, th); };
  }
}
addEventListener("resize", () => { if (DATA) fitChips(); });
// ---------- 틀 높이 고정 — 힉스필드 위젯처럼 칸은 그대로, 안에서만 스크롤(사용자 12/2) ----------
// 처음 그릴 때 내용 높이를 재서 FRAME_MIN~FRAME_MAX 사이로 정하고 잠근다. 테이크가 새로 늘 때만 (최대까지) 늘 수 있고, 누르는 것으로는 절대 안 바뀜.
// 전체 화면(옆 패널)에선 창 높이 그대로.
const FRAME_MIN = 360, FRAME_MAX = 640;
const VIEW0 = st.view;
let frameH = 0, lockKey = "";
const hostMaxH = () => { const d = HOSTCTX?.containerDimensions || {}; const m = d.maxHeight ?? d.height; return typeof m === "number" && m > 0 ? m : Infinity; };
const atDefault = () => st.kind === "all" && !st.todo && st.view === VIEW0;
function sizeFrame(reason = "") {
  const app = document.getElementById("app"), sc = document.getElementById("scroll"); if (!app || !sc) return;
  const fill = st.display === "fullscreen" || (frameH > 0 && innerHeight > frameH + 24);   // 옆 패널처럼 받은 칸이 더 크면 꽉 채움(Claude 는 옆 패널로 옮길 때 신호가 안 올 때가 있음 — 12/2 사용자 화면)
  app.classList.toggle("fs", fill);
  if (st.display === "fullscreen") { app.style.height = "100vh"; return markScroll(); }   // 창 높이를 CSS 로 — 창(옆 패널) 크기가 바뀌면 바로 따라감
  const cap = Math.min(FRAME_MAX, hostMaxH()), key = `${T.length}|${innerWidth}|${cap}`;
  if (!frameH || (key !== lockKey && atDefault())) {
    const top0 = sc.scrollTop;
    app.style.height = "";   // 제 높이로 재 본다(힉스필드처럼 내용 높이)
    const natural = Math.ceil(app.getBoundingClientRect().height);
    requestAnimationFrame(() => { sc.scrollTop = top0; markScroll(); });
    frameH = Math.max(Math.min(FRAME_MIN, cap), Math.min(cap, natural)); lockKey = key;
    if (reason) logEv("틀 높이", `${reason} → ${frameH}(내용 ${natural} · 한도 ${cap === Infinity ? "없음" : cap})`);
  }
  app.style.height = fill ? "100vh" : frameH + "px";
  markScroll();
}
// 더 있음 표시 — 위/아래로 더 있을 때만 그쪽 가장자리를 흐리게(힉스필드 hf-widget-scroll 과 같은 방식)
function markScroll() {
  const sc = document.getElementById("scroll"); if (!sc) return;
  sc.dataset.moreAbove = String(sc.scrollTop > 1); sc.dataset.moreBelow = String(sc.scrollHeight - sc.clientHeight - sc.scrollTop > 1);
}
document.addEventListener("scroll", (e) => { if (e.target?.id === "scroll") markScroll(); }, true);
addEventListener("resize", () => { if (DATA) { sizeFrame("폭 바뀜"); notifySize(); } });
// 스크롤 칸 안에서만 보이게 옮긴다(scrollIntoView 는 채팅 화면까지 끌고 움직여서 안 씀)
// 크게 보기 안(좁을 때 .v-body · 넓을 때 .v-side)도 — 그 요소를 품은 가장 가까운 스크롤 칸(12/2 GPT: 펼친 프롬프트 · 메모 칸이 칸 밖에 있어 '안 된 것처럼' 보임)
function scrollerOf(el) {
  for (let p = el?.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight + 1) return p; }
  return el?.closest(".ov") ? null : document.getElementById("scroll");   // 크게 보기 안이 이미 다 보이면 뒤의 보드는 안 건드림
}
function revealIn(el) {
  const sc = el && scrollerOf(el); if (!sc || !el) return;
  const a = sc.getBoundingClientRect(), r = el.getBoundingClientRect(), pad = 8;
  if (r.top < a.top + pad) sc.scrollTop -= a.top + pad - r.top; else if (r.bottom > a.bottom - pad) sc.scrollTop += r.bottom - (a.bottom - pad);
}
// 새로 도착 알림 — 아래 줄 합계 자리에(떠서 첫 카드를 가리던 것 12/2). 보기 · 닫기, 이름이 길면 말줄임
function arrivalBar() {
  const arr = st.arrivals.map((id) => T.find((t) => t.id === id)).filter(Boolean); if (!arr.length) return "";
  const names = arr.map((t) => `${t.scene} ${t.cut} ${t.take}`).join(" · ");
  return `<div class="arrive"><b>새로 도착 ${arr.length}</b><span class="arr-names" title="${esc(names)}">${esc(names)}</span><button data-arrive="${arr[0].id}">보기</button><button data-arrive-close aria-label="새로 도착 알림 닫기">닫기</button></div>`;
}
let lastToast = "";
function render(opt = {}) {
  const openT = st.open ? T.find((x) => x.id === st.open) : null; if (!openT) st.open = null;
  // 다시 그릴 때(새로 도착 · 고르기) 크게 보기 영상 위치를 지킨다 — 같은 테이크일 때만
  const dv = document.querySelector("[data-detail]"), dvFor = dv?.closest(".viewer")?.dataset.for, pl = dv?.player || dv;
  const keep = opt.keepMedia && pl && dvFor === st.open ? { id: st.open, t: pl.currentTime || 0, paused: !!pl.paused } : null;
  const scrollTop = document.getElementById("scroll")?.scrollTop || 0;
  // 같은 테이크를 다시 그릴 때(경로 복사 · 고르기 · 레퍼런스로 등) 크게 보기 안 스크롤도 지킨다 — 안 그러면 맨 위로 튀어 방금 누른 단추 · 알림이 안 보임(12/2 GPT)
  const vw0 = document.querySelector(".ov .viewer"), vKeep = vw0 && vw0.dataset.for === st.open ? { b: vw0.querySelector(".v-body")?.scrollTop || 0, s: vw0.querySelector(".v-side")?.scrollTop || 0 } : null;
  const toastNew = !!st.toast && (st.toast !== lastToast || st.revealToast); lastToast = st.toast; st.revealToast = false;
  let body = "";
  if (st.view === "time") body = timeline();
  else for (const sc of Object.keys(byCut)) {
    const cuts = Object.keys(byCut[sc]).sort(); let cells = "";
    for (const c of cuts) { const list = byCut[sc][c].slice().sort(order).filter(show); if (!list.length) continue;
      const p = panel(`${sc}/${c}`, c, list); cells += p.html; }
    if (!cells) continue;
    const all = Object.values(byCut[sc]).flat();
    body += `<section class="scene"><div class="scene-hd"><b>${sc}</b><span title="${esc(DATA.scenes?.[sc] || "")}">${esc(DATA.scenes?.[sc] || "")}</span><span>${cuts.length}컷 · ${all.length}개</span></div><div class="grid">${cells}</div></section>`;
  }
  const picked = T.filter((t) => ["ok","hold","redo"].includes(t.state));
  document.getElementById("app").innerHTML = header() + `<div class="scroll" id="scroll">${body || emptyView()}</div>` + `
    ${st.toast && !openT ? `<div class="toast">${st.toast}</div>` : ""}
    <div class="foot">${arrivalBar() || `<div class="sum" title="고른 수 — 전체 기준(거르기와 상관없이)">${st.kind !== "all" || st.todo ? "전체 " : ""}OK <b>${picked.filter((t) => t.state === "ok").length}</b> · KEEP <b>${picked.filter((t) => t.state === "hold").length}</b> · NG <b>${picked.filter((t) => t.state === "redo").length}</b>${MEDIA === "C" && Object.keys(PREVIEWS).length ? ` · <span style="color:var(--font-04)">영상은 앞 6초 미리보기</span>` : ""}${lastSent && !unsentCount() ? (sentVia === "copy" ? ` · <span style="color:var(--info)" title="채팅창에 붙여 넣고 Enter 하면 반영돼요">복사함 — 붙여 넣으면 반영</span>` : sentVia === "box" ? ` · <span style="color:var(--info)" title="채팅 입력칸에서 Enter 하면 반영돼요">입력칸에 넣음 — Enter 하면 반영</span>` : ` · <span style="color:var(--ok)">보냄</span>`) : ""}</div>`}
      <span class="foot-r"><button class="icon" data-ver aria-label="판 정보" title="판 정보 — 화면 · 서버 판">${I.info}</button><button class="icon" data-log aria-label="버그 제보" title="버그 제보 — 로그 보기 · 복사">${I.bug}</button><button class="btn1" data-send${toSend().length ? "" : ` disabled title="먼저 OK · KEEP · NG 를 고르거나 메모를 적어 주세요"`}>${unsentCount() ? `채팅으로 보내기 · 안 보낸 ${unsentCount()}` : "채팅으로 보내기"}</button></span></div>
   `
    + (openT ? `<div class="ov-bg${st.display === "fullscreen" ? " fs" : ""}" data-ovbg></div><div class="ov${st.display === "fullscreen" ? " fs" : ""}" id="ov">${detail(openT)}</div>` : "");
  if (st.log) document.getElementById("app").insertAdjacentHTML("beforeend", logPanel());
  else if (st.sendOpen) document.getElementById("app").insertAdjacentHTML("beforeend", sendPanel());
  else if (st.ver) document.getElementById("app").insertAdjacentHTML("beforeend", verPanel());
  sizeFrame(); const sc = document.getElementById("scroll"); if (sc) sc.scrollTop = scrollTop;
  placeViewer(); placeLog();
  if (vKeep) { const v = document.querySelector(".ov .viewer"), b = v?.querySelector(".v-body"), s = v?.querySelector(".v-side"); if (b) b.scrollTop = vKeep.b; if (s) s.scrollTop = vKeep.s; }
  if (openT && toastNew) revealIn(document.querySelector(".ov .toast"));   // 새 알림(경로 복사됨 등)이 칸 밖이면 보이게
  const covered = !!(st.log || st.sendOpen || st.ver);   // (이름 주의: panel 은 카드 그리는 함수)
  for (const el of document.querySelectorAll("#app > .top, #app > #scroll, #app > .foot, #app > .toast")) el.inert = !!openT || covered;
  const ovEl = document.getElementById("ov"); if (ovEl) ovEl.inert = covered;   // 버그 제보 · 보낼 글 창이 떠 있으면 그 뒤(크게 보기 포함)도 막음   // 크게 보기 뒤에 가려진 단추로 Tab · Enter 가 가지 않게
  wire(); hydrate(keep); fitChips();
  const strip = document.querySelector(".v-strip"), on = strip?.querySelector(".on");   // 썸네일 줄은 가로로만 맞춘다(scrollIntoView 는 채팅까지 끌고 움직일 수 있어 안 씀)
  if (strip && on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2;
}
// 크게 보기 자리: 틀 안을 꽉 덮는다(12/2 틀 높이 고정) — ovY 는 연 카드 기억용으로만 남김
let ovY = null;
// Claude 는 보드 안 크게 단추를 두지 않는다(호스트 위젯 머리에 제 단추가 있음 · 12/3 '브라우저에서 크게' 단추는 사용자 요청으로 뺌)
const canBig = () => Bridge.inFrame && !/claude/i.test(diag.host || "") && (!Array.isArray(HOSTCTX?.availableDisplayModes) || HOSTCTX.availableDisplayModes.includes("fullscreen"));
// ---------- 버그 제보: 로그 보기 · 복사 — 보드 위에 덮어 열고, 닫으면 높이 · 스크롤 · 연 카드 그대로 ----------
const logCount = (s) => T.filter((t) => t.state === s).length;
function logText() {
  const o = T.find((x) => x.id === st.open);
  return [`[프리윌 보드 버그 제보] ${new Date().toLocaleString()}`,
    `판 ${UIVER || "?"} · 서버 ${srvText()} · 호스트 ${diag.host} · 화면 ${innerWidth}×${innerHeight} · ${st.display === "fullscreen" ? "크게" : "채팅 안"}`,
    `작업 ${DATA?.work || "?"} ${DATA?.round || "?"}회차 · 테이크 ${T.length} · OK ${logCount("ok")} · KEEP ${logCount("hold")} · NG ${logCount("redo")} · 보는 중 ${o ? `${o.scene} ${o.cut} ${o.take}` : "없음"}`,
    `길 ${diagText()}`,
    `영상 ${typeof VID === "undefined" ? "?" : VID} · 미리보기 ${Object.keys(PREVIEWS).length} · 썸네일 ${Object.keys(THUMBS).length}${diag.msgWhy ? ` · 채팅 거절 이유 ${diag.msgWhy}` : ""}`,
    "최근 기록:", ...(LOG.length ? LOG.slice(-40).map((l) => `  ${l}`) : ["  (없음)"]),
    "서버 쪽 기록은 이 PC 의 ~/.freewill-studio/board/mcp.log — 에이전트에게 '보드 로그 봐 줘'라고 하면 읽는다",
  ].join("\n");
}
// ---------- 판 정보(12/2 사용자: 눌러야 보이게, 시험하기 쉽게) — 화면 판 · 서버 판(받은 판 · 설치된 판 · 껍데기) ----------
// 서버 판 번호 = 서명한 시각. 새 채팅을 열 때마다 서버가 최신 판을 받으니 '받은 판' 시각이 최근이면 최신.
const seqTime = (n) => (n > 1e12 ? new Date(n).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }) : n ? String(n) : "없음");
const appMeta = () => window.__tr?._meta?.["freewill/app"] || {};
function srvText() {
  const s = appMeta().srv;
  if (!s) return "옛 껍데기 — 이 PC 플러그인이 '새 채팅마다 최신' 전 판";
  if (typeof s === "string") return s;
  if (s.dev) return "개발 폴더(저장소에서 띄움)";
  return s.using === "받은 판" ? `받은 판 ${seqTime(s.live)}` : `설치된 판 ${seqTime(s.bundled)}`;
}
// 12/3 사용자 "판 정보가 이해가 안 됨" — 사람이 읽는 두 줄(보드 · 앱) + TA팀이 보는 한 줄(문의할 때)
function verInfo() {
  const a = appMeta(), s = a.srv && typeof a.srv === "object" ? a.srv : null;
  const board = !a.srv ? "옛 설치 — '프리윌 보드 깔아 줘'라고 하면 새로 깔려요"
    : !s ? srvText()
    : s.dev ? "개발 폴더(시험용)"
    : s.using === "받은 판" ? `최신 — ${seqTime(s.live)}에 나온 판(새 대화를 열 때마다 저절로 받아요)`
    : `설치할 때 받은 판(${seqTime(s.bundled)}) — 새 판이 나오면 새 대화부터 받아요`;
  const code = [s && !s.dev ? `판 ${s.live || s.bundled || "-"}` : "", `화면 ${a.ver || UIVER || "?"}${a.from ? `(${a.from})` : ""}`, `단계 ${a.level || SLEVEL()}`, s ? `껍데기 ${s.shell}` : ""].filter(Boolean).join(" · ");
  return [["보드", board], ["앱", diag.host || "?"], ["문의할 때", code]];
}
const verPanel = () => `<div class="logbg${st.display === "fullscreen" ? " fs" : ""}" data-verbg></div><div class="logp verp${st.display === "fullscreen" ? " fs" : ""}" role="dialog" aria-modal="true" aria-label="판 정보">
  <div class="logp-hd"><b>판 정보</b><span class="sp"></span><button class="btn1" data-vercopy>복사</button><button class="btn2" data-verclose>닫기 <span style="color:var(--font-06);font-weight:500">Esc</span></button></div>
  <dl class="verl" tabindex="-1">${verInfo().map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
  <p>할 일은 없어요 — 새 대화를 열면 보드가 저절로 최신이 돼요. 이상한 게 있으면 '복사'를 눌러 TA팀에 붙여 주세요.</p>${st.verMsg ? `<div class="toast" style="margin:0">${st.verMsg}</div>` : ""}</div>`;
function openVer() { st.ver = true; st.verMsg = ""; logEv("판 정보 열림"); render({ keepMedia: true }); document.querySelector("[data-verclose]")?.focus({ preventScroll: true }); }
function closeVer() { st.ver = false; st.verMsg = ""; render({ keepMedia: true }); document.querySelector("[data-ver]")?.focus({ preventScroll: true }); }
async function copyVer() {
  const ok = await copyText(verInfo().map(([k, v]) => `${k}: ${v}`).join("\n"));
  st.verMsg = ok ? "<b>복사됨</b> — 채팅이나 제보에 붙여 넣으면 돼요" : "<b>자동 복사가 막힘</b> — 글을 골라 두었어요. Ctrl+C 로 복사해 주세요"; logEv("판 정보 복사", ok ? "됨" : "막힘");
  render({ keepMedia: true });
  if (!ok) { const dl = document.querySelector(".verl"); if (dl) { const r = document.createRange(); r.selectNodeContents(dl); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); dl.focus({ preventScroll: true }); } }
  else document.querySelector("[data-vercopy]")?.focus({ preventScroll: true });
}
const logPanel = () => `<div class="logbg${st.display === "fullscreen" ? " fs" : ""}" data-logbg></div><div class="logp${st.display === "fullscreen" ? " fs" : ""}" role="dialog" aria-label="버그 제보">
  <div class="logp-hd"><b>버그 제보</b><span class="sp"></span><button class="btn1" data-logcopy>로그 복사</button><button class="btn2" data-logclose>닫기 <span style="color:var(--font-06);font-weight:500">Esc</span></button></div>
  <p>복사해서 채팅이나 제보에 붙여 넣어 주세요. 화면 기록만 담기고 메모 내용은 안 들어가요.</p>
  <pre class="logp-txt" tabindex="0">${esc(logText())}</pre>${st.logMsg ? `<div class="toast" style="margin:0">${st.logMsg}</div>` : ""}</div>`;
function placeLog() {   // 보드 높이는 절대 안 바꾼다 — GPT 는 채팅이 맨 아래에 붙어 있으면 보드가 커질 때 화면이 위로 튐(12/2 실제 확인)
  const app = document.getElementById("app"), sp = document.querySelector(".sendp");
  if (sp) { if (st.display !== "fullscreen" && app.offsetHeight < 560) Object.assign(sp.style, { top: "8px", bottom: "8px", maxHeight: "none" }); else Object.assign(sp.style, { top: "auto", bottom: "84px", maxHeight: "460px" });
    if (st.sendFocus) { st.sendFocus = false; const ta = sp.querySelector(".sendp-txt"); if (ta) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); } }
    if (st.sendSelect) { st.sendSelect = false; const ta = sp.querySelector(".sendp-txt"); if (ta) { ta.focus({ preventScroll: true }); ta.select(); } } }   // 복사까지 막히면 글을 골라 둔다(Ctrl+C)
  const lp = document.querySelector(".logp:not(.sendp)"); if (!lp) return;
  // 창을 보드 안에 맞춘다: 짧은 보드면 보드를 꽉 채우고(기록 칸만 스크롤), 긴 보드면 아래 단추 위로
  if (st.display !== "fullscreen" && app.offsetHeight < 560) Object.assign(lp.style, { top: "8px", bottom: "8px", maxHeight: "none" });
  else Object.assign(lp.style, { top: "auto", bottom: "84px", maxHeight: "460px" });
  if (st.logSelect) { st.logSelect = false; const pre = lp.querySelector(".logp-txt"), r = document.createRange(); r.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); pre.focus({ preventScroll: true }); }
}
// ---------- 보낼 글 — '채팅으로 보내기'를 누르면 먼저 보드 안에서 보여 주고(고칠 수 있음) '보내기'를 눌러야 채팅으로 간다 ----------
// GPT 는 보드가 보낸 글을 받는 즉시 채팅으로 넣고 에이전트가 바로 반영한다. Claude 는 채팅 입력칸에 넣어 두고 Enter 는 사람이(12/3 Claude 앱 코드 — onPrefillComposer).
const sendPanel = () => `<div class="logbg${st.display === "fullscreen" ? " fs" : ""}" data-sendbg></div><div class="logp sendp${st.display === "fullscreen" ? " fs" : ""}" role="dialog" aria-modal="true" aria-label="채팅으로 보낼 글">
  <div class="logp-hd"><b>채팅으로 보낼 글</b><span class="sp"></span><button class="btn1" data-sendgo>${copyOnly() ? "복사하기" : "보내기"}</button><button class="btn2" data-sendx>취소 <span style="color:var(--font-06);font-weight:500">Esc</span></button></div>
  <p>${copyOnly() ? "Claude 앱은 보드가 채팅창에 바로 넣는 걸 막아서, <b>복사하기</b>를 누르면 복사돼요 → 채팅창에 <b>Ctrl+V</b> → <b>Enter</b> 하면 에이전트가 반영해요." : isClaude() ? "<b>보내기</b>를 누르면 글이 채팅 입력칸에 들어가요 → <b>Enter</b> 하면 에이전트가 반영해요(앱이 막으면 같은 누름으로 복사해 드려요)." : "보내면 에이전트가 바로 작업 폴더에 반영해요."} 고쳐도 돼요 — 한 줄에 테이크 하나(씬 컷 테이크 · OK/KEEP/NG — 메모).</p>
  <textarea class="sendp-txt" rows="${Math.min(12, String(st.sendText || "").split("\n").length + 1)}" spellcheck="false" aria-label="채팅으로 보낼 글 — 한 줄에 테이크 하나">${esc(st.sendText || "")}</textarea>${st.sendMsg ? `<div class="toast" style="margin:0">${st.sendMsg}</div>` : ""}</div>`;
function openSend(text) { st.sendOpen = true; st.sendText = text; st.sendMsg = ""; st.sendFocus = true; logEv("보낼 글 열림"); render({ keepMedia: true }); }
function closeSend() { st.sendOpen = false; st.sendMsg = ""; render({ keepMedia: true }); document.querySelector("[data-send]")?.focus({ preventScroll: true }); }
// 창에서 고쳐 보낸 대로 카드도 맞춘다 — 보낸 글과 보드 표시가 같게(GPT QA 12/2: KEEP 으로 고쳐 보냈는데 카드는 OK 로 남음)
const STATE_BY = { OK: "ok", KEEP: "hold", 보류: "hold", NG: "redo", 다시: "redo", 탈락: "redo" };
function applySentText(text) {
  const names = T.map((t) => ({ t, s: `${t.scene} ${t.cut} ${t.take} · ` })).sort((a, b) => b.s.length - a.s.length);
  for (const line of String(text).split(/\r?\n/).slice(1).map((l) => l.trim()).filter(Boolean)) {
    const n = names.find((x) => line.startsWith(x.s)); if (!n || n.t.state === "running" || n.t.state === "failed") continue;
    const m = /^(OK|KEEP|NG|보류|다시|탈락|메모)(?: — (.*))?$/.exec(line.slice(n.s.length)); if (!m) continue;
    if (m[1] !== "메모") n.t.state = STATE_BY[m[1]];
    n.t.memo = (m[2] || "").trim(); n.t.fresh = false;
  }
  savePicks();
}
async function sendFromPanel() {
  const text = String(st.sendText || "").trim(); if (!text || chatBusy) return;
  const b = document.querySelector("[data-sendgo]"); if (b) { b.disabled = true; b.textContent = "보내는 중…"; }
  const r = await chatGate(text, "검수");
  if (r === "busy") return;
  if (r === "sent" || r === "copied" || r === "box") { applySentText(text); lastSent = pickLine(); sentAt = Date.now(); sentVia = r === "copied" ? "copy" : r === "box" ? "box" : "chat"; armAutoSend(); st.sendOpen = false; st.sendMsg = ""; st.toast = r === "box" ? BOX_TOAST : r === "sent" ? "<b>채팅으로 보냈음</b> — 에이전트가 작업 폴더에 반영하면 채팅에 결과가 나와요" : PASTE_TOAST; }
  else { st.sendMsg = COPY_FAIL; st.sendSelect = true; }
  render({ keepMedia: true });
}
function openLog() { st.log = true; st.logMsg = ""; logEv("버그 제보 열림"); render({ keepMedia: true }); }
function closeLog() { st.log = false; st.logMsg = ""; render({ keepMedia: true }); document.querySelector("[data-log]")?.focus({ preventScroll: true }); }
async function copyText(txt) {   // ① 클립보드 ② 막히면 예전 방식(복사 명령) — 둘 다 막히면 false
  try { await navigator.clipboard.writeText(txt); return true; } catch {}
  try { const ta = document.createElement("textarea"); ta.value = txt; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0"; document.body.appendChild(ta); ta.focus({ preventScroll: true }); ta.setSelectionRange(0, ta.value.length);   /* 숨긴 칸에 초점을 줄 때 화면(채팅)이 그쪽으로 튀지 않게 */ const ok = document.execCommand("copy"); ta.remove(); return ok; } catch { return false; }
}
async function copyLog() {   // 복사가 다 막히면 기록을 골라 두고 Ctrl+C 안내
  const ok = await copyText(logText());
  st.logMsg = ok ? "<b>복사됨</b> — 채팅이나 제보에 붙여 넣으면 돼요" : "<b>자동 복사가 막힘</b> — 기록을 골라 두었어요. Ctrl+C 로 복사해 주세요"; st.logSelect = !ok;
  logEv("로그 복사", ok ? "됨" : "막힘");
  render({ keepMedia: true });
}
function placeViewer() {   // 크게 보기는 틀 안을 덮는다(CSS) — 틀 높이는 안 바꾼다
  const ov = document.getElementById("ov");
  document.documentElement.classList.toggle("lock", !!ov && st.display === "fullscreen");
}
function anchorY(el) { if (!el) return null; const a = document.getElementById("app").getBoundingClientRect(), r = el.getBoundingClientRect(); return r.top - a.top + r.height / 2; }
// 크게 보기 고화질 — 리소스 · 직접이 막힌 곳(C)에서 그 한 장만 서버 도구로 받아 갈아 끼운다(이미지 2560px · 영상 전체 길이). 받은 건 기억.
const HI = new Map();
const hiCapable = () => MEDIA === "C" && diag.toolPoll !== false && diag.hiOK !== false && SLEVEL() >= 4 && Bridge.inFrame;
async function upgradeViewer() {
  if (!hiCapable()) return;
  const v = document.querySelector(".viewer"), id = v?.dataset.for; if (!id) return;
  let u = HI.get(id);
  if (!u) {
    try { const r = await Bridge.request("tools/call", { name: "board_media", arguments: { id } }, 60000); u = r?._meta?.["freewill/media"]; if (!u || r?.isError) throw new Error(JSON.stringify(r?.content || "").slice(0, 120)); HI.set(id, u); logEv("고화질", `${id} ${Math.round((r.structuredContent?.bytes || 0) / 1024)}KB`); }
    catch (e) { if (/refused|Method not found/i.test(String(e.message || e))) diag.hiOK = false; logEv("고화질 못 받음", String(e.message || e).slice(0, 120)); return; }   // 호스트가 막으면 다시 안 물음
  }
  const cur = document.querySelector(".viewer"); if (cur?.dataset.for !== id) return;   // 그 사이 다른 테이크로 넘김
  const img = cur.querySelector(".v-media img"), vid = cur.querySelector(".v-media video[data-detail]");
  if (img) { const pre = new Image(); pre.onload = () => { if (document.querySelector(".viewer")?.dataset.for === id) img.src = u; }; pre.src = u; }
  else if (vid) { const t = vid.currentTime || 0, paused = vid.paused; vid.src = u; vid.addEventListener("loadedmetadata", () => { try { vid.currentTime = t; } catch {} if (!paused) vid.play().catch(() => {}); }, { once: true }); }
}
async function hydrate(keep) {
  setTimeout(notifySize, 0);   // 그릴 때마다 높이를 직접 재서 알린다(크기 감시가 안 도는 상황 — 화면이 가려져 그리기가 멈춘 때 — 대비)
  const app = document.getElementById("app");
  for (const el of app.querySelectorAll("img[data-m]")) { const p = el.dataset.m; el.src = await mediaUrl(p, { small: !!el.dataset.small }).catch(() => "") || ""; }
  const dv = app.querySelector("video[data-detail]");
  wcSweep();
  if (dv && MEDIA === "R" && VID === "wc") {
    const box = document.createElement("div"); box.className = "wcp"; box.dataset.detail = "1"; box.dataset.v = dv.dataset.v; dv.replaceWith(box);
    const k = keep && keep.id === st.open ? keep : null; new WCPlayer(box, dv.dataset.v, { start: k ? k.t : 0, autoplay: !(k && k.paused) });
  } else if (dv) { try {
    if (keep && keep.id === st.open) dv.addEventListener("loadedmetadata", () => { dv.currentTime = keep.t; if (keep.paused) dv.pause(); }, { once: true });
    await setVideo(dv, dv.dataset.v);
  } catch {} }
  upgradeViewer();
}

// ---------- 동작 ----------
let saveTimer = null;
function savePicks() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const picks = T.filter((t) => ["ok","hold","redo"].includes(t.state)).map((t) => ({ id: t.id, scene: t.scene, cut: t.cut, take: t.take, state: t.state, memo: t.memo || "" }));
    try {
      if (MEDIA === "R") { const b = btoa(unescape(encodeURIComponent(JSON.stringify(picks)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); await readRes(`freewill://pick/${b}`, 8000); }
      else if (MEDIA === "A") await fetch(`${SERVER}/api/pick`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ picks }) });
    } catch {}
  }, 400);
}
function setState(t, s) { t.state = t.state === s ? "new" : s; t.fresh = false; savePicks(); armAutoSend(); render({ keepMedia: true }); }

// ---------- 보내기는 사람이 누를 때만(자동 전송 없음 — 사용자 12/2 "위험, 채팅으로 보내기가 제일 안전") ----------
// 대신 안 보낸 고르기가 있으면 버튼에 보이고, 고른 건 이 화면 안에 남겨 둔다(다시 그려도 · 다시 열어도)
let lastSent = "", autoTimer = null, sentAt = 0, sentVia = "chat";
// 보낼 것 = 고른 것 + 안 고르고 메모만 적은 것 — 단, 작업 폴더에 이미 그 상태로 반영된 것(saved)은 메모가 없으면 빼서 '안 보낸'으로 세지 않는다
const changedFromSaved = (t) => t.state !== (t.saved || "new") || !!String(t.memo || "").trim();
const toSend = () => T.filter((t) => (["ok","hold","redo"].includes(t.state) || (t.state === "new" && String(t.memo || "").trim())) && changedFromSaved(t));
const sendLine = (t) => `${t.scene} ${t.cut} ${t.take} · ${t.state === "new" ? "메모" : LABEL[t.state]}${String(t.memo || "").trim() ? ` — ${String(t.memo).replace(/\s+/g, " ").trim()}` : ""}`;
const pickLine = () => toSend().map(sendLine).join("\n");   // 줄 안에도 ' · ' 가 있어서 줄바꿈으로 나눈다(안 보낸 수가 두 배로 세지던 것)
const unsentCount = () => { const sent = new Set(lastSent.split("\n")); return pickLine() ? pickLine().split("\n").filter((x) => !sent.has(x)).length : 0; };
const LKEY = () => `freewill-board:${DATA?.work}:${DATA?.round}`;
function armAutoSend() {   // 이름은 그대로 두고, 하는 일은 '이 화면 안에 남기기'만
  try { localStorage.setItem(LKEY(), JSON.stringify({ picks: T.filter((t) => ["new","ok","hold","redo"].includes(t.state)).map((t) => [t.id, t.state, t.memo || ""]), lastSent, sentAt: lastSent ? (sentAt || Date.now()) : 0 })); } catch {}   // 모든 카드 상태(고르기를 취소한 것도)
}
function restoreLocal() {
  try { const j = JSON.parse(localStorage.getItem(LKEY()) || "null"); if (!j) return;
    for (const [id, s, mm] of j.picks || []) { const t = T.find((x) => x.id === id); if (t && t.state !== "running" && t.state !== "failed") { t.state = s; t.memo = mm; } }
    lastSent = j.lastSent || ""; sentAt = j.sentAt || 0;
    // 보냈는데 다시 열어 보니 작업 폴더에 반영이 안 돼 있음(반영 실패 — 예: 이름이 겹침 · 12/2) → 보냄으로 덮지 않고 알린다
    const sent = new Set(lastSent.split(/\r?\n/).filter(Boolean)), still = toSend().map(sendLine).filter((x) => sent.has(x));
    if (still.length && Date.now() - (sentAt || 0) > 60000) {
      lastSent = ""; sentAt = 0;
      st.toast = `<b>지난번에 보낸 고르기 ${still.length}개가 작업 폴더에 반영되지 않았어요</b> — 보낸 뒤 반영이 실패했어요(같은 이름 테이크 등). 고른 건 그대로 두었으니 확인하고 <b>채팅으로 보내기</b>를 다시 눌러 주세요`;
      logEv("반영 안 됨", `${still.length}개 — 보냄 표시 지움`);
    } } catch {}
}

// ---------- 기능 시험 2차(12/2) — 바깥 동작(채팅 · 링크)은 누른 그 순간에, 리소스는 주소 종류별로 ----------
// ---------- 채팅으로 보내기 ----------
// Claude 앱(12/2 앱 코드 · 기록 확인): 보드 글을 채팅에 넣으려면 '앱 쪽' 누름 문이 열려 있어야 하는데, 12/2 Claude 대화에서 보드가 보낸 글은
// 140여 번 모두 거절됐다. 12/3 Claude 앱 코드(ion-dist)를 다시 보니: 앱 화면이 보낸 ui/message 는 '이 화면 안을 누른' 브라우저 도장
// (postMessage 의 includeUserActivation → 받는 쪽 MessageEvent.userActivation.isActive)이 있어야 받는다(ownPressOnly). 고정 틀(board.html)은
// 도장 없이 보내서 늘 거절 → 채팅 보내기만 도장을 찍어 직접 보낸다(postStamped — 옛 틀이 남아 있어도 됨). 받으면 Claude 는 글을 채팅 입력칸에 넣는다(_keptInBox).
// 그래도 막히면 같은 누름으로 글을 복사해 두고 '채팅창에 Ctrl+V → Enter' 안내. Claude 에서 한 번 막히면 이 보드에선 바로 복사(앱의 '다시 해 보라' 알림이 또 뜨지 않게).
// GPT 는 바로 들어간다. 보드는 스스로 보내지 않는다(누를 때만).
let stampId = 9e5;
function postStamped(method, params, timeout = 10000) {
  return new Promise((res, rej) => {
    if (!Bridge.inFrame) return rej(new Error("호스트 없음"));
    const id = stampId++, msg = { jsonrpc: "2.0", id, method, params };
    const done = () => { window.removeEventListener("message", on); clearTimeout(timer); };
    const on = (e) => { const m = e.data; if (e.source !== window.parent || !m || m.jsonrpc !== "2.0" || m.id !== id || m.method) return; done(); m.error ? rej(Object.assign(new Error(m.error.message || "error"), m.error)) : res(m.result); };
    const timer = setTimeout(() => { done(); rej(new Error(`시간 초과 ${method}`)); }, timeout);
    window.addEventListener("message", on);
    try { window.parent.postMessage(msg, { targetOrigin: "*", includeUserActivation: true }); } catch { window.parent.postMessage(msg, "*"); }
  });
}
const whyText = () => String(diag.msgWhy || "이유 없음").replace(/\s+/g, " ").slice(0, 140);   // 앱이 준 이유 그대로(버그 제보 로그에도 남음)
const BOX_TOAST = "<b>채팅 입력칸에 넣어 뒀어요</b> — 입력칸에서 <b>Enter</b> 를 누르면 에이전트가 작업 폴더에 반영해요";
const PASTE_TOAST = "<b>복사해 뒀어요 — 채팅창에 붙여넣기만 하면 돼요</b> · Claude 앱이 보드에서 채팅으로 바로 넣는 걸 막고 있어서, 채팅 입력칸을 누르고 <b>Ctrl+V</b> → <b>Enter</b>";
const COPY_FAIL = "<b>채팅으로도 · 복사로도 막혔어요</b> — 글을 골라 두었어요. <b>Ctrl+C</b> 로 복사해서 채팅창에 붙여 넣어 주세요";
const isClaude = () => /claude/i.test(diag.host || "");
let msgBlocked = false;
const copyOnly = () => msgBlocked;   // 이 보드에서 Claude 가 한 번 막았으면 그다음부턴 넣어 보지 않고 바로 복사(앱이 '다시 해 보라'는 알림을 또 띄우지 않게)
// true(채팅에 들어감) · "box"(Claude — 채팅 입력칸에 넣어 둠, Enter 는 사람이) · false(막힘)
async function sendChat(text) {
  let r = null, why = "";
  const t0 = Date.now(), ua = navigator.userActivation ? navigator.userActivation.isActive : "?";
  try { r = await postStamped("ui/message", { role: "user", content: [{ type: "text", text }] }, 10000); } catch (e) { why = String(e.message || e); }
  logEv("ui/message", `${r && !r.isError ? `됨${r._keptInBox ? " (입력칸)" : ""}` : `거절 ${r?._reason || why}`} · 도장 ${ua} ${Date.now() - t0}ms`);
  if (r && !r.isError) { diag.message = true; return r._keptInBox ? "box" : true; }
  diag.message = false; diag.msgWhy = r?._reason || why;
  return false;
}
// "sent"(채팅에 들어감) · "box"(Claude — 채팅 입력칸에 넣어 둠) · "copied"(막혀서 복사해 둠 → 붙여넣기) · "fail"(복사도 막힘)
let chatBusy = false;
async function chatGate(text, label) {
  if (chatBusy) { logEv("보내는 중 — 또 누름 무시", label); return "busy"; }
  chatBusy = true;
  try { return await chatGate1(text, label); } finally { chatBusy = false; }
}
async function chatGate1(text, label) {
  const ua = navigator.userActivation ? `${navigator.userActivation.isActive}` : "?";
  if (!copyOnly()) {
    const s = await sendChat(text);
    if (s) { logEv(s === "box" ? "입력칸에 넣음" : "보냄", label); return s === "box" ? "box" : "sent"; }
    if (isClaude()) msgBlocked = true;
    logEv("보내기 거절", `${label} · 보드 누름 ${ua} · ${whyText()}`);
  }
  const ok = await copyText(text);
  logEv("복사", `${label} · ${ok ? "됨" : "막힘"}`);
  return ok ? "copied" : "fail";
}
const askToast = (r, label, sentMsg = "에이전트에게 부탁함") => r === "busy" ? st.toast : r === "sent" ? `<b>${label}</b> — ${sentMsg}` : r === "box" ? `<b>${label}</b> — 채팅 입력칸에 넣어 뒀어요 · <b>Enter</b> 를 누르면 에이전트가 해요` : r === "copied" ? PASTE_TOAST : `<b>${label}</b> — 채팅으로도 · 복사로도 막혔어요`;
// 경로 복사 — 이 테이크 파일의 전체 경로를 복사한다(채팅 · 링크 · 도구 안 씀, 어느 앱에서나 같게). 파일이 없어졌으면 없어진 것.
// 아직 앱에만 있는 영상은 OK · KEEP 으로 반영하면 받아질 자리. 옛 서버(경로를 안 실어 줌)면 파일 이름만.
async function copyPath(t) {
  const p = t.path || "", what = p || t.file || `${t.scene} ${t.cut} ${t.take}`;
  const ok = await copyText(what);
  st.toast = !ok ? `<b>복사가 막혔어요</b> — 아래 경로를 골라 Ctrl+C 해 주세요<br><span class="path">${esc(what)}</span>`
    : !p ? `<b>파일 이름을 복사했어요</b> — ${esc(what)} · 전체 경로는 플러그인을 업데이트하면 복사돼요`
    : t.remote ? `<b>경로 복사됨</b> — 아직 앱에만 있는 영상이에요(OK · KEEP 으로 반영하면 이 자리로 받아져요)<br><span class="path">${esc(p)}</span>`
    : `<b>경로 복사됨</b><br><span class="path">${esc(p)}</span>`;
  logEv("경로 복사", ok ? "됨" : "막힘"); st.revealToast = true; render({ keepMedia: true });
}
async function askOrLink(t, url, what, label) {
  if (caps().serverTools) return linkOrAsk(t, url, what, label);
  const r = await chatGate(`${t.scene} ${t.cut} ${t.take} ${what} — id ${t.id}`, label);
  st.toast = askToast(r, label); render({ keepMedia: true });
}
async function linkOrAsk(t, url, what, label) {
  let ok = false; try { const r = await Bridge.request("ui/open-link", { url }, 8000); ok = !r?.isError; } catch {}
  diag.link = ok;
  if (ok) st.toast = `<b>${label}</b> — 브라우저에서 시작함`;
  else { const r = await chatGate(`${t.scene} ${t.cut} ${t.take} ${what} — id ${t.id}`, label); st.toast = r === "sent" ? `<b>${label}</b> — 링크가 막혀서 에이전트에게 부탁함` : askToast(r, label); }
  render({ keepMedia: true });
}
// 크게 보기(전체 화면) — 되면 되고, 막히면(Claude 는 12/2 오늘 모두 막음) 기다리게 하지 않고 보드 안 크게 보기를 알려 준다
async function toggleDisplay() {
  const want = st.display === "fullscreen" ? "inline" : "fullscreen";
  try { const r = await Bridge.request("ui/request-display-mode", { mode: want }, 5000); st.display = r?.mode || want; diag.display = st.display === want;
    st.toast = st.display !== want && want === "fullscreen" ? "<b>전체 화면</b> — 이 앱이 지금은 안 받아 줘요 · 사진 · 영상을 누르면 보드 안에서 크게 볼 수 있어요" : ""; }
  catch { diag.display = false; st.toast = "이 화면에서는 전체 화면을 못 써요 · 사진 · 영상을 누르면 보드 안에서 크게 볼 수 있어요"; }
  render({ keepMedia: true });
}
function openAt(delta) {
  // 화살표는 볼 수 있는 테이크만 오간다(실패 · 만드는 중은 건너뜀 — 카드가 갑자기 실패로 바뀌지 않게)
  const vis = visibleList().filter((t) => t.state !== "running" && t.state !== "failed" || t.id === st.open); if (!vis.length) return;
  const i = vis.findIndex((x) => x.id === st.open); const n = vis[(i < 0 ? 0 : (i + delta + vis.length) % vis.length)];
  st.open = n.id; st.sel[`${n.scene}/${n.cut}`] = n.id; n.fresh = false; render();
}
let focusId = null;
function wire() {
  const app = document.getElementById("app");
  const refocus = (sel) => document.querySelector(`.tools ${sel}`)?.focus({ preventScroll: true });
  app.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => { const k = b.dataset.kind; st.kind = k; render(); refocus(`[data-kind="${k}"]`); }));
  app.querySelectorAll("[data-layout]").forEach((b) => (b.onclick = () => { const k = b.dataset.layout; st.view = k; try { localStorage.setItem("freewill-board:view", st.view); } catch {} render(); refocus(`[data-layout="${k}"]`); }));
  app.querySelectorAll("[data-todo]").forEach((b) => (b.onclick = () => { st.todo = !st.todo; render(); refocus("[data-todo]"); }));
  (app.querySelector("[data-display]") || {}).onclick = toggleDisplay;
  app.querySelectorAll("[data-jump]").forEach((b) => (b.onclick = () => { const t = T.find((x) => x.state === b.dataset.jump); if (t) openViewer(t.id, b); }));
  const ar = app.querySelector("[data-arrive]"); if (ar) ar.onclick = () => { const id = ar.dataset.arrive; st.arrivals = []; openViewer(id, ar); };
  (app.querySelector("[data-ovbg]") || {}).onclick = closeViewer;
  (app.querySelector("[data-vfull]") || {}).onclick = toggleDisplay;
  const ac = app.querySelector("[data-arrive-close]"); if (ac) ac.onclick = () => { st.arrivals = []; render({ keepMedia: true }); };
  // 이름표: 다른 테이크면 카드가 그 테이크로 바뀌고, 이미 보이는 테이크면 크게 보기로(누르면 늘 무슨 일이 있게 — 시간순은 카드마다 이름표가 하나뿐)
  app.querySelectorAll(".chip").forEach((b) => (b.onclick = () => { if (b.classList.contains("more")) return; if (b.getAttribute("aria-pressed") === "true") return openViewer(b.dataset.take, b.closest(".panel")?.querySelector(".thumb")); st.sel[b.dataset.cut] = b.dataset.take; if (st.open) st.open = b.dataset.take; render(); }));
  app.querySelectorAll("[data-q]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const t = T.find((x) => x.id === b.dataset.id); if (t) { focusId = t.id; setState(t, b.dataset.q); } }));
  app.querySelectorAll(".thumb").forEach((el) => {
    const v = el.querySelector("video[data-v]");
    if (v) { el.onmouseenter = async () => { try {
               if (MEDIA === "R" && VID === "wc") { if (!el._wc) { const box = document.createElement("div"); box.className = "wc-hover"; el.insertBefore(box, v); el._wc = new WCPlayer(box, v.dataset.v, { muted: true, controls: false, loop: true }); } el.classList.add("playing"); return; }
               if (!v.src && !PREVIEWS[v.dataset.v] && LAZY()) await heavyNow(el.dataset.open, v.dataset.v);   // 아직 안 온 미리보기 — 이것부터 받는다
               if (!v.src) await setVideo(v, v.dataset.v, { preview: true }); el.classList.add("playing"); v.play().catch(() => {}); } catch {} };
             el.onmouseleave = () => { el.classList.remove("playing"); if (el._wc) { el._wc.destroy(); el._wc.box.remove(); el._wc = null; return; } v.pause(); v.currentTime = 0; }; }
    el.onfocus = () => (focusId = el.dataset.open);
    el.onclick = () => openViewer(el.dataset.open, el);
    if (focusId === el.dataset.open && !st.sendOpen && !st.log && !st.ver) el.focus({ preventScroll: true });   // 창이 열려 있으면 초점은 창 안에(글 칸)
  });
  const d = app.querySelector(".detail");
  if (d) {
    const t = T.find((x) => x.id === d.dataset.for);
    d.querySelectorAll(".choice button").forEach((b) => (b.onclick = () => setState(t, b.dataset.s)));
    d.querySelectorAll("[data-nav]").forEach((b) => (b.onclick = () => openAt(+b.dataset.nav)));
    const memo = d.querySelector(".memo"); if (memo) { memo.oninput = () => { t.memo = memo.value; savePicks(); }; memo.onfocus = () => revealIn(memo); }   // 메모 칸이 아래 띠에 반쯤 가려져 있어도 누르면 다 보이게(12/2 GPT)
    // 프롬프트 펼침은 다시 그려도 · 다음 테이크로 넘겨도 그대로, 펼치면 그 글이 보이게 칸을 옮김(12/2 GPT: 칸 밖에서 펼쳐져 아무 일 없는 것처럼 보임)
    const det = d.querySelector("details.pr"); if (det) det.ontoggle = () => { if (det.open === !!st.prOpen) return; st.prOpen = det.open; if (det.open) revealIn(det.querySelector("pre") || det); };
    const cpth = d.querySelector("[data-copypath]"); if (cpth) cpth.onclick = () => copyPath(t);
    const fl = d.querySelector("[data-full]"); if (fl) fl.onclick = () => askOrLink(t, t.kind === "video" ? `${SERVER}/view/${t.play}` : `${SERVER}/${t.large}`, "원본으로 보여 줘", "원본으로 보기");
    const rf = d.querySelector("[data-ref]"); if (rf) rf.onclick = async () => {
      const r = await chatGate(`${t.scene} ${t.cut} ${t.take} 를 다음 컷 레퍼런스로 써 줘 — id ${t.id}`, "레퍼런스로");
      st.toast = askToast(r, "레퍼런스로", "채팅에 보냈음"); st.revealToast = true; render({ keepMedia: true }); };
    const cl = d.querySelector("[data-close]"); if (cl) cl.onclick = closeViewer;
    d.querySelectorAll("[data-jump-to]").forEach((b) => (b.onclick = () => { const n = T.find((x) => x.id === b.dataset.jumpTo); if (n) { st.open = n.id; st.sel[`${n.scene}/${n.cut}`] = n.id; render(); } }));
    // 프롬프트 복사 — 다른 복사 단추와 같은 길(클립보드 → 막히면 복사 명령 → 그것도 막히면 프롬프트를 펼쳐 골라 두고 Ctrl+C 안내). 12/2 Claude 에서 "복사 안 됨"
    const cp = d.querySelector("[data-copy]"); if (cp) cp.onclick = async (e) => { e.preventDefault(); e.stopPropagation(); const ok = await copyText(t.prompt); logEv("프롬프트 복사", ok ? "됨" : "막힘");
      if (ok) { cp.textContent = "복사됨"; setTimeout(() => (cp.textContent = "복사"), 1400); return; }
      const det = cp.closest("details"), pre = det?.querySelector("pre"); if (det) det.open = true; if (pre) { const r = document.createRange(); r.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } cp.textContent = "골라 둠 — Ctrl+C"; setTimeout(() => (cp.textContent = "복사"), 2600); };
  }
  (app.querySelector("[data-send]") || {}).onclick = async () => {
    const picked = toSend();
    if (!picked.length) { st.toast = "먼저 하나 이상 고르거나 메모를 적어 주세요"; return render({ keepMedia: true }); }
    // 한 줄에 하나 — 받는 쪽(freewill_board_apply)이 줄마다 정확히 찾게. 안 고른 테이크는 안 실림(그대로 둠), 메모만 적은 건 '메모' 줄로
    openSend(`[검수 ${DATA.round}회차] ${picked.length}개\n` + picked.map(sendLine).join("\n"));   // 바로 안 보낸다 — 보낼 글 창에서 보고(고치고) '보내기'
  };
  const sg = app.querySelector("[data-sendgo]"); if (sg) sg.onclick = sendFromPanel;
  for (const el of app.querySelectorAll("[data-sendx],[data-sendbg]")) el.onclick = closeSend;
  const stx = app.querySelector(".sendp-txt"); if (stx) { stx.oninput = () => { st.sendText = stx.value; }; stx.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sendFromPanel(); } else if (e.key === "Escape") { e.preventDefault(); closeSend(); } }; }
  app.querySelectorAll("[data-ver]").forEach((b) => (b.onclick = openVer));
  for (const el of app.querySelectorAll("[data-verclose],[data-verbg]")) el.onclick = closeVer;
  const vcp = app.querySelector("[data-vercopy]"); if (vcp) vcp.onclick = copyVer;
  app.querySelectorAll("[data-log]").forEach((b) => (b.onclick = openLog));   // 아래 줄 · 크게 보기 머리줄 둘 다(크게 보기가 아래 줄을 덮음 — 12/2)
  const lgc = app.querySelector("[data-logcopy]"); if (lgc) lgc.onclick = copyLog;
  for (const el of app.querySelectorAll("[data-logclose],[data-logbg]")) el.onclick = closeLog;
}
document.addEventListener("keydown", (e) => {
  if ((st.log || st.sendOpen || st.ver) && e.key === "Tab") {
    const fs = [...document.querySelectorAll(".logp button, .logp textarea, .logp [tabindex]:not([tabindex='-1'])")].filter((x) => !x.disabled); if (!fs.length) return;
    e.preventDefault(); const i = fs.indexOf(document.activeElement); fs[(i < 0 ? 0 : i + (e.shiftKey ? -1 : 1) + fs.length) % fs.length].focus({ preventScroll: true }); return;
  }
  if (st.log) { if (e.key === "Escape") { e.preventDefault(); closeLog(); } return; }
  if (st.sendOpen) { if (e.key === "Escape") { e.preventDefault(); closeSend(); } return; }
  if (st.ver) { if (e.key === "Escape") { e.preventDefault(); closeVer(); } return; }
  if (!DATA || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")) return;
  const t = T.find((x) => x.id === (st.open || focusId));
  const arrows = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  if (arrows[e.key]) { e.preventDefault(); if (st.open) { if (arrows[e.key][0]) openAt(arrows[e.key][0]); } else moveFocus(...arrows[e.key]); }
  else if (e.key === "Escape") { if (st.open) closeViewer(); }
  else if ((e.key === "Enter" || (e.key === " " && document.activeElement?.classList.contains("thumb"))) && focusId && !st.open && (document.activeElement?.classList.contains("thumb") || document.activeElement === document.body)) { e.preventDefault(); openViewer(focusId, document.querySelector(`.thumb[data-open="${focusId}"]`)); }
  else if (t && t.state !== "running" && t.state !== "failed") {
    if (e.key === "1") setState(t, "ok"); else if (e.key === "2") setState(t, "hold"); else if (e.key === "3") setState(t, "redo");
    else if (e.key === " ") { const el = document.querySelector("[data-detail]"), v = el?.player || (el?.tagName === "VIDEO" ? el : null); if (v) { e.preventDefault(); v.paused ? v.play() : v.pause(); } }
  }
});

// ---------- 진행 카드(12/5) — 보내기 · 본편의 화면. 결과 보드는 다 끝난 뒤 한 번만 뜬다(사용자 "여러 작업 걸었는데 보드가 여러 개") ----------
// 이 카드는 그 순간 모습 그대로다(Claude 는 화면이 스스로 새로 고칠 수 없음) — 그래서 '결과는 아래 보드 하나로'를 늘 같이 적는다
function sendCardHtml(c) {
  const app = c.app === "seedance" ? "시댄스" : "나노바나나", what = c.kind === "final" ? "본편 올림" : `${app}로 보냄`;
  const n = c.total || 0, run = Math.max(0, n - (c.done || 0) - (c.failed || 0));
  const line = c.approval ? `<b>사용 승인 받는 중</b> — 에이전트가 승인받고 곧 다시 보내요`
    : c.why ? `<b style="color:var(--err)">보내지 못했어요</b> — ${esc(c.why)}`
    : c.finished ? `<b style="color:var(--ok)">다 됨</b> — ${n}개${c.failed ? ` 중 실패 ${c.failed}` : ""}`
    : `<b>만드는 중</b> — ${n}개${c.done ? ` · 다 됨 ${c.done}` : ""}${c.failed ? ` · 실패 ${c.failed}` : ""}${run && (c.done || c.failed) ? ` · 남음 ${run}` : ""}`;
  const foot = c.why && !c.approval ? "까닭을 고쳐 다시 보내면 결과는 아래 보드 하나로 모아 보여 드려요" : c.finished ? "결과는 아래 보드에서 봐요" : "다 끝나면 결과는 아래 보드 하나로 모아 보여 드려요";
  return `<div class="sendcard" role="status"><div class="sc-hd"><b>${what}</b>${c.title ? `<span class="sc-sub">${esc(c.title)}</span>` : ""}</div>` +
    `<div class="sc-line">${line}</div><div class="sc-foot">${foot}</div></div>`;
}
// 비었거나 깨진 파일(서버가 broken 으로 알려 줌) — 까만 칸 · 깨진 그림 표시 대신 까닭과 할 일(12/8 넓은 QA)
const brokenBox = (t, big) => `<div class="state-box broken-box"${big ? ' style="position:relative"' : ""}><b>${t.kind === "video" ? "영상" : "그림"} 파일을 못 읽음</b><span class="one">비었거나 깨진 파일 — ${big ? "경로 복사로 폴더에서 확인하거나 다시 만들어 주세요" : "다시 만들기 · 경로 확인"}</span></div>`;
// ---------- 선택 카드(12/6 사용자 "무슨 권한이든 당연히 옵션이") — freewill_choose 의 화면 ----------
// GPT '전체 권한'은 MCP 선택 창을 띄우지 않고 저절로 닫는다 → 같은 질문을 버튼으로. 누르면 답을 채팅 글로(GPT 는 바로 들어감 · Claude 는 입력칸 · 막히면 복사).
// 질문이 하나 · 하나 고르기 · 메모 칸 없음이면 누르는 즉시 보낸다. 그 밖엔 다 고르고 '보내기'.
function renderChoice(c) {
  const root = document.getElementById("app");
  const qs = (c.questions || []).filter((q) => q && Array.isArray(q.options) && q.options.length).slice(0, 4);
  const pick = qs.map((q) => new Set(q.default && q.options.includes(q.default) ? [q.options.indexOf(q.default)] : []));
  const instant = qs.length === 1 && !qs[0].multi && !c.note;
  let sent = false;
  root.innerHTML = `<div class="askcard" role="group" aria-label="${esc(qs[0]?.title || "선택")}">` +
    (c.message ? `<div class="ch-msg">${esc(c.message)}</div>` : "") +
    qs.map((q, i) => `<div class="ch-q"><div class="ch-t">${esc(q.title)}${q.multi ? ` <span class="ch-sub">여러 개 골라도 돼요</span>` : ""}</div><div class="ch-opts">` +
      q.options.map((o, k) => `<button type="button" class="ch-opt" data-q="${i}" data-o="${k}" aria-pressed="${pick[i].has(k) && !instant}">${esc(o)}</button>`).join("") + `</div></div>`).join("") +
    (c.note ? `<label class="ch-note"><span>${esc(c.note)}</span><input type="text" class="ch-in" maxlength="500"></label>` : "") +
    `<div class="ch-ft">${instant ? "" : `<button type="button" class="ch-send">보내기</button>`}<span class="ch-st" role="status"></span></div></div>`;
  const st1 = root.querySelector(".ch-st"), sendBtn = root.querySelector(".ch-send");
  const ready = () => pick.every((s) => s.size > 0);
  const refresh = () => { if (sendBtn) sendBtn.disabled = sent || !ready(); };
  const answer = () => {
    const memo = root.querySelector(".ch-in")?.value.trim() || "";
    const one = (q, i) => [...pick[i]].sort((a, b) => a - b).map((k) => q.options[k]).join(", ");
    const body = qs.length === 1 ? one(qs[0], 0) : qs.map((q, i) => `${q.title} → ${one(q, i)}`).join("\n");
    return memo ? `${body}\n${c.note}: ${memo}` : body;
  };
  const go = async () => {
    if (sent || !ready()) return;
    const r = await chatGate(answer(), "선택 카드");
    if (r === "busy") return;
    sent = r === "sent" || r === "box";
    st1.innerHTML = r === "sent" ? "보냈어요 — 채팅에서 이어져요" : r === "box" ? "채팅 입력칸에 넣어 뒀어요 · <b>Enter</b> 를 눌러 주세요"
      : r === "copied" ? "복사해 뒀어요 — 채팅창에 붙여 넣어 주세요" : "보내기가 막혔어요 — 고른 답을 채팅에 적어 주세요";
    if (sent) root.querySelectorAll("button, input").forEach((b) => (b.disabled = true));
    refresh(); notifySize();
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled || sent) return;
    if (b.classList.contains("ch-send")) { go(); return; }
    const i = +b.dataset.q, k = +b.dataset.o, q = qs[i]; if (!q) return;
    if (q.multi) { pick[i].has(k) ? pick[i].delete(k) : pick[i].add(k); } else { pick[i].clear(); pick[i].add(k); }
    root.querySelectorAll(`.ch-opt[data-q="${i}"]`).forEach((x) => x.setAttribute("aria-pressed", String(pick[i].has(+x.dataset.o))));
    if (instant) { go(); return; }
    refresh();
  });
  root.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList?.contains("ch-in")) { e.preventDefault(); go(); } });
  refresh(); logEv("선택 카드", `${qs.length}개 질문`); setTimeout(notifySize, 0);
}
// ---------- 크기 알림 · 시작 ----------
new ResizeObserver(() => notifySize()).observe(document.getElementById("app"));   // 보드 내용 높이 — 문서 높이는 틀이 커지면 같이 커져 다시 줄지 않았음(빈 여백)
function onToolResult(p) {
  const s = p?.structuredContent?.server; if (s) SERVER = s;
  const m = p?._meta || {}; if (m["freewill/board"]) { META = m["freewill/board"]; THUMBS = m["freewill/thumbs"] || {}; PREVIEWS = m["freewill/previews"] || {}; UIVER = m["freewill/ui"] || ""; ORIG = new Set(m["freewill/originals"] || []); ORIGHOW = m["freewill/originalHow"] || {}; }
}
Bridge.on("ui/notifications/tool-result", onToolResult);
Bridge.on("ui/notifications/tool-input", () => {});
Bridge.on("ui/notifications/host-context-changed", (p) => { HOSTCTX = { ...(HOSTCTX || {}), ...(p || {}) }; if (p?.displayMode) st.display = p.displayMode; if (DATA && (p?.displayMode || p?.containerDimensions)) render({ keepMedia: true }); });   // sizeFrame 이 전체 화면이면 창 높이, 아니면 잠근 높이로
Bridge.on("ui/resource-teardown", () => ({}));
(async () => {
  if (Bridge.inFrame) {
    const h = window.__host || {};
      diag.host = `${h?.hostInfo?.name || "?"} ${h?.hostInfo?.version || ""}`.trim(); diag.caps = h?.hostCapabilities || {};
      HOSTCTX = h?.hostContext || null; if (h?.hostContext?.displayMode) st.display = h.hostContext.displayMode;
      if (window.__tr) onToolResult(window.__tr);
      const card = window.__tr?.structuredContent?.sendCard;
      if (card) { document.getElementById("app").innerHTML = sendCardHtml(card); logEv("진행 카드", `${card.kind} ${card.total || 0}개`); setTimeout(notifySize, 0); return; }   // 보드 안 그림 · 새로 확인 안 함
      const choice = window.__tr?.structuredContent?.choice;
      if (choice) { renderChoice(choice); return; }   // 선택 카드(freewill_choose) — 보드 데이터를 안 받는다
  } else if (/^https?:\/\/127\.0\.0\.1/.test(location.origin)) { SERVER = location.href.replace(/\/board\.html.*$/, "").replace(/\/$/, ""); }   // /k/<열쇠> 까지(12/3 — 브라우저에서 혼자 열 때, 없으면 404)
  // 실려 온 데이터(META)가 있으면 바로 그린다 — 다른 길(리소스 · 직접)은 뒤에서 시험하고 되면 올라탄다
  if (Bridge.inFrame) for (let i = 0; i < 20 && !META; i++) await new Promise((r) => setTimeout(r, 100));
  if (META && !qs.has("forceB")) {
    adopt(META); restoreLocal(); diag.metaC = true; diag.path = "C(실려 온 것)"; lastVersion = META.version || ""; render(); setTimeout(() => fillHeavy(T.map((t) => t.id)), 400);
    const keepPicks = () => T.filter((t) => ["ok","hold","redo"].includes(t.state) || t.memo).map((t) => [t.id, t.state, t.memo]);
    firstData().then((ok) => {
      if (MEDIA === "R" || MEDIA === "A") { const kp = keepPicks(); adopt(DATA); for (const [id, s, mm] of kp) { const t = T.find((x) => x.id === id); if (t) { t.state = s; t.memo = mm; } } render({ keepMedia: true }); schedule(); }
      else if (toolPoll()) schedule();   // 12/3 — 실려 온 것(C)만 있는 Claude 는 여기서 새로 확인을 아예 안 걸어 '만드는 중'이 영원히 남았다
      probe();
    });
  } else {
    if (!(await firstData())) { document.getElementById("app").innerHTML = `<div class="loading">보드 데이터를 못 받았음<br><br>${esc(diagText())}</div>`; return; }
    adopt(DATA); lastVersion = DATA.version || ""; render(); if (MEDIA === "R" || MEDIA === "A" || toolPoll()) schedule();
  }
  // 스스로 남기는 시험 기록 — 처음 열 때, 영상이 처음 재생될 때, 1분 뒤(새로 확인 · 채팅 · 링크 결과까지)
  report("open"); setTimeout(() => report("1min"), 60000);
})();
// 이 호스트가 무엇을 허락하는지 한 번 재 본다(영상을 어떤 길로 틀지 정하려고) — 결과는 스스로 남기는 기록으로
async function probe() {
  const P = { vd: typeof VideoDecoder, ac: typeof AudioContext };
  if (MEDIA === "R" && diag.fetchA === null) {
    try { const ctl = new AbortController(); setTimeout(() => ctl.abort(), 2500); const r = await fetch(`${SERVER}/api/board?probe=1`, { signal: ctl.signal }); P.fetchProbe = r.ok; }
    catch (e) { P.fetchProbe = String(e.name || e).slice(0, 30); }
  }
  const t = T.find((x) => x.thumb);
  if (t) P.imgA = await new Promise((res) => { const i = new Image(), to = setTimeout(() => res("시간 초과"), 3000);
    i.onload = () => { clearTimeout(to); res(true); }; i.onerror = () => { clearTimeout(to); res(false); }; i.src = `${SERVER}/${t.thumb}?probe=1`; });
  // 규칙 원문을 얻으려고 일부러 막힐 만한 것을 한 번 써 본다(화면에 안 붙임)
  if (!diag.policy) { try { const v = document.createElement("video"); v.src = "data:video/mp4;base64,AAAA"; } catch {} await new Promise((r) => setTimeout(r, 400)); }
  P.policy = diag.policy || "(위반 없음 — 규칙 못 얻음)";
  diag.probe = P;
  // 영상 길 정하기: 이 PC 주소가 닿으면 direct(가장 가벼움) · 아니면 data 가 허락되면 data · 아니면 wc(화면이 직접 풂)
  P.wc = wcOK() ? await VideoDecoder.isConfigSupported({ codec: "avc1.64001f", codedWidth: 1280, codedHeight: 548 }).then((r) => r.supported).catch(() => false) : false;
  P.direct = P.fetchProbe === true || P.imgA === true;
  const mediaRule = (/media-src([^;]*)/.exec(diag.policy || "") || [])[1]; P.dataOK = !mediaRule || /data:/.test(mediaRule);
  if (MEDIA === "R") { const want = P.direct ? "direct" : P.dataOK ? "data" : P.wc ? "wc" : "data"; if (want !== VID) { VID = want; blobCache.clear(); render({ keepMedia: true }); } }
  report("probe", P);
}
async function report(ev, extra = {}) {
  const line = { ev, ...extra, path: diag.path, vid: VID, save: diag.save, resR: diag.resR, fetchA: diag.fetchA, fetchErr: diag.fetchErr, metaC: diag.metaC, message: diag.message, context: diag.context,
    link: diag.link, display: diag.display, live: diag.live, csp: diag.csp, host: diag.host, caps: Object.keys(caps()), media: MEDIA, w: innerWidth, h: document.documentElement.scrollHeight };
  const b = btoa(unescape(encodeURIComponent(JSON.stringify(line)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  let ok = false;
  try { if (MEDIA === "R" || !Bridge.inFrame) { await readRes(`freewill://report/${b}`, 5000); ok = true; } else if (MEDIA === "A") { await fetch(`${SERVER}/api/report`, { method: "POST", body: JSON.stringify(line) }); ok = true; } } catch {}
  // 리소스 · 직접 둘 다 막혔으면 모델 문맥으로 남긴다(대화 기록에 남아 내가 읽을 수 있음, 채팅에는 안 뜸)
  if (!ok && caps().updateModelContext && (ev === "open" || ev === "1min")) {
    try { await Bridge.request("ui/update-model-context", { content: [{ type: "text", text: `[보드 자동 기록 — 답하지 말 것] ${JSON.stringify(line)}` }] }, 3000); } catch {}
  }
}
let reportedPlay = false;
document.addEventListener("playing", (e) => { if (!reportedPlay) { reportedPlay = true; report("video-playing", { detail: !!e.target.dataset.detail }); } }, true);
document.addEventListener("error", (e) => { if (e.target?.tagName === "VIDEO" || e.target?.tagName === "IMG") report("media-error", { tag: e.target.tagName, src: String(e.target.src || "").slice(0, 40) }); }, true);

// 크게 보기 = 보드 안에 덮어 열기(호스트 표시 방식은 안 건드림 — Codex 는 전체화면이 옆 패널이라 열고 닫을 때마다 채팅 ↔ 패널을 오갔음, 사용자 12/2)
// 옆 패널 · 전체 화면은 '크게' 단추로만. 그 안에서 닫으면 패널 안 보드로 돌아감(채팅으로 안 튕김).
let boardScroll = 0;
function openViewer(id, anchor) {
  const t = T.find((x) => x.id === id); if (!t) return;
  ovY = anchorY(anchor || document.querySelector(`.thumb[data-open="${id}"]`)) ?? 0;
  st.open = id; t.fresh = false; st.sel[`${t.scene}/${t.cut}`] = id; st.toast = ""; boardScroll = document.getElementById("scroll")?.scrollTop || 0; render();
}
function closeViewer() {
  const id = st.open; st.open = null; ovY = null; st.toast = "";
  render(); const sc = document.getElementById("scroll"); if (sc) sc.scrollTop = boardScroll; focusId = id; const th = document.querySelector(`.thumb[data-open="${id}"]`); th?.focus({ preventScroll: true }); revealIn(th);
}
function moveFocus(dx, dy) {
  const els = [...document.querySelectorAll(".thumb[data-open]")]; if (!els.length) return;
  const i = els.findIndex((e) => e.dataset.open === focusId); if (i < 0) { els[0].focus({ preventScroll: true }); focusId = els[0].dataset.open; return; }
  const cur = els[i].getBoundingClientRect(); let best = null, bd = 1e9;
  els.forEach((e, j) => { if (j === i) return; const r = e.getBoundingClientRect(); const ddx = r.left - cur.left, ddy = r.top - cur.top;
    if (dx && (Math.sign(ddx) !== dx || Math.abs(ddy) > 8)) return; if (dy && Math.sign(ddy) !== dy) return;
    const d = dx ? Math.abs(ddx) : Math.abs(ddy) + Math.abs(ddx) * 0.5; if (d < bd) { bd = d; best = e; } });
  if (!best && dx) best = els[(i + dx + els.length) % els.length];
  if (best) { best.focus({ preventScroll: true }); focusId = best.dataset.open; revealIn(best); }
}

let lastSentH = 0;
const contentH = () => Math.ceil(document.getElementById("app")?.getBoundingClientRect().height || 0);
// 높이 알림은 이 화면만 한다 — 고정 틀(board.html)도 보드 실제 높이를 알리는데, 옆 패널에서 꽉 채운 높이를 알리면 채팅 안에서도 그 크기로 굳는다(12/2).
// 틀은 보낼 때마다 Bridge.notify 를 찾아 부르므로(옛 설치 틀도) 여기서 갈아 끼워 틀의 높이 알림만 버린다.
const rawNotify = Bridge.notify;
Bridge.notify = (method, params) => (method === "ui/notifications/size-changed" ? undefined : rawNotify(method, params));
// 채팅 안 높이만 알린다(꽉 채운 동안에도) — 호스트가 그 높이로 맞추면 다시 채팅 안 모양으로
function notifySize() { const h = st.display !== "fullscreen" && frameH ? frameH : contentH(); if (h && h !== lastSentH) { logEv("높이", `${lastSentH}→${h}`); lastSentH = h; rawNotify("ui/notifications/size-changed", { height: h }); } }

// 시간순 보기 — 테이크 하나 = 카드 하나, 최근 것 먼저, 시각 묶음(같은 시 단위)
function timeline() {
  const list = visibleList(); if (!list.length) return "";
  const label = (ms) => { const d = new Date(ms || 0); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours() < 12 ? "오전" : "오후"} ${((d.getHours() + 11) % 12) + 1}시`; };
  let out = "", cur = "", cells = "";
  const flush = () => { if (cells) out += `<section class="scene"><div class="scene-hd"><b>${cur}</b><span></span><span></span></div><div class="grid">${cells}</div></section>`; cells = ""; };
  for (const t of list) {
    const l = label(t.at); if (l !== cur) { flush(); cur = l; }
    const saved = st.sel[`time/${t.id}`]; st.sel[`time/${t.id}`] = t.id;
    cells += panel(`time/${t.id}`, `${t.scene} ${t.cut}`, [t]).html;
    if (saved === undefined) delete st.sel[`time/${t.id}`];
  }
  flush(); return out;
}

// 12/4 업데이트 퍼짐 시험(GPT 새 채팅에서 화면 판이 바뀌는지) — 기능 변화 없음
