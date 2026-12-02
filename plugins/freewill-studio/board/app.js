// ---------- MCP Apps 연결(호스트와 JSON-RPC, postMessage) ----------
const Bridge = window.Bridge;

const I = {
  video:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-2.5v8l-5-2.5"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  expand:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
  ref:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h12M12 6l6 6-6 6"/></svg>',
  ext:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};
const LABEL = { new:"새로", ok:"OK", hold:"보류", redo:"다시", running:"만드는 중", failed:"실패" };
const COLOR = { new:"var(--font-02)", ok:"var(--ok)", hold:"var(--hold)", redo:"var(--info)", running:"var(--font-05)", failed:"var(--err)" };
const PRIO = { new:0, hold:1, redo:2, failed:3, running:4, ok:5 };
const TODO = new Set(["new","hold","redo","failed","running"]);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const qs = new URLSearchParams(location.search);

// ---------- 상태 ----------
const st = { kind:"all", todo:false, open:null, sel:{}, display:"inline", toast:"", help:false, arrivals:[], view:(() => { try { return localStorage.getItem("freewill-board:view") || "board"; } catch { return "board"; } })() };
const diag = { host:"(없음)", path:"?", fetchA:null, fetchErr:"", resR:null, metaC:null, message:null, context:null, link:null, display:null, csp:[], caps:{}, live:0 };
let DATA = null, T = [], byCut = {}, SERVER = "http://127.0.0.1:7961", MEDIA = "C", META = null, THUMBS = {}, PREVIEWS = {}, UIVER = "", HOSTCTX = null;
document.addEventListener("securitypolicyviolation", (e) => {
  if (!diag.policy && e.originalPolicy) diag.policy = String(e.originalPolicy).slice(0, 1800);   // 호스트 보안 규칙 원문(무엇이 허락되는지 정확히 알려고)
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
  return THUMBS[p] || "";
}
const canPlay = (p) => MEDIA === "A" || MEDIA === "R" || !!PREVIEWS[p];

async function firstData() {
  // 리소스(Claude 를 거쳐) → 이 PC 주소 직접. 둘 다 안 되면 실려 온 것(META)만으로 간다.
  if (META) { DATA = META; diag.metaC = true; }
  if (caps().serverResources || qs.has("forceR")) {
    try { const c = await readRes("freewill://board/state", 3000); const d = JSON.parse(c.text); DATA = d; MEDIA = "R"; diag.resR = true; diag.path = "R(리소스)"; }
    catch (e) { diag.resR = false; }
  }
  if (MEDIA !== "R" && !qs.has("forceC")) {
    try { const ctl = new AbortController(); setTimeout(() => ctl.abort(), 2500); const r = await fetch(`${SERVER}/api/board`, { signal: ctl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
      DATA = await r.json(); MEDIA = "A"; diag.fetchA = true; diag.path = "A(직접)"; }
    catch (e) { diag.fetchA = false; diag.fetchErr = `${e.name}: ${e.message}`.slice(0, 60); }
  }
  if (MEDIA === "C") diag.path = "C(썸네일만)";
  return !!DATA;
}
function adopt(d) { DATA = d; T = d.takes; byCut = {}; for (const t of T) (byCut[t.scene] ??= {}, byCut[t.scene][t.cut] ??= []).push(t); }

// ---------- 새로 도착(보드가 보이는 동안만 조용히 확인) ----------
let liveTimer = null, liveStart = Date.now(), lastVersion = "";
async function liveTick() {
  if (document.visibilityState === "hidden") return schedule();
  try {
    let d = null;
    if (MEDIA === "R") d = JSON.parse((await readRes("freewill://board/state", 8000)).text);
    else if (MEDIA === "A") d = await (await fetch(`${SERVER}/api/board`)).json();
    if (d && d.version !== lastVersion) { lastVersion = d.version; merge(d); }
    diag.live++;
  } catch {}
  schedule();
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
  return `<div class="top"><div class="hd"><h1 class="title">${esc(DATA.title)}<small>${esc(DATA.work)} · ${DATA.round}회차</small></h1>
    <div class="tools"><div class="seg" role="group" aria-label="보기">${[["board","스토리보드"],["time","시간순"]].map(([k, l]) => `<button data-layout="${k}" aria-pressed="${st.view === k}">${l}</button>`).join("")}</div><div class="seg" role="group" aria-label="종류">${[["all","전체"],["video","영상"],["image","이미지"]].map(([k, l]) => `<button data-kind="${k}" aria-pressed="${st.kind === k}">${l}</button>`).join("")}</div>
    <div class="seg"><button data-todo aria-pressed="${st.todo}">볼 것만</button></div>
    <button class="icon" data-display aria-label="${st.display === "fullscreen" ? "작게" : "크게 보기"}" title="${st.display === "fullscreen" ? "작게" : "크게 보기"}">${I.expand}</button></div></div>
    <div class="line">${bits.join("")}</div>
    ${arr.length ? `<div class="arrive"><span><b>새로 도착</b> ${arr.map((t) => `${t.scene} ${t.cut} ${esc(t.take)}`).join(" · ")}</span><span class="sp"></span><button data-arrive="${arr[0].id}">보기</button><button data-arrive-close aria-label="닫기">닫기</button></div>` : ""}</div>`;
}
function panel(key, cut, list) {
  const sel = list.find((t) => t.id === st.sel[key]) || list.slice().sort((a, b) => PRIO[a.state] - PRIO[b.state])[0];
  st.sel[key] = sel.id;
  const pickable = sel.state !== "running" && sel.state !== "failed";
  let inner;
  // 실패 · 만드는 중은 오른쪽 위 표시가 이미 말해 주므로 본문은 이유 한두 줄만(컷 번호와 안 겹치게 아래로)
  if (sel.state === "running") inner = `<div class="state-box"><span class="one">${esc(sel.wait)}</span><div class="bar"><i></i></div></div>`;
  else if (sel.state === "failed") inner = `<div class="state-box"><span class="one">${esc(sel.hint)}</span></div>`;
  else inner = `<img data-m="${esc(sel.thumb)}" data-small="1" alt="">` + (sel.play && canPlay(sel.play) ? `<video muted loop playsinline preload="none" data-v="${esc(sel.play)}"></video>` : "")
    + (sel.kind === "video" && sel.spec?.dur && sel.spec.dur !== "—" ? `<span class="tag dur">${esc(sel.spec.dur)}</span>` : "");
  const stTag = sel.state === "new" ? "" : `<span class="tag st ${sel.state}">${LABEL[sel.state]}</span>`;
  const quick = pickable ? `<div class="quick">${["ok","hold","redo"].map((s) => `<button data-q="${s}" data-id="${sel.id}" aria-pressed="${sel.state === s}" data-s="${s}">${LABEL[s]}</button>`).join("")}</div>` : "";
  const chips = list.length > 1 ? `<div class="chips">${list.map((t) => `<button class="chip" data-cut="${key}" data-take="${t.id}" aria-pressed="${t.id === sel.id}"><i style="background:${t.fresh ? "var(--info)" : COLOR[t.state]}"></i>${esc(t.take)}${t.fresh ? " 방금" : ""}</button>`).join("")}</div>` : "";
  return { sel, html: `<div class="panel${st.open === sel.id ? " open" : ""}" data-state="${sel.state}">
    <div class="thumb" tabindex="0" role="button" title="${esc(sel.brief || "")}" aria-label="${cut} ${esc(sel.take)}" data-open="${sel.id}">${inner}<span class="tag cutno">${cut}</span>${stTag}${sel.fresh ? `<span class="tag fresh">방금</span>` : ""}${quick}</div>${chips}</div>` };
}
function detail(t) {
  const vis = visibleList().filter((x) => (x.state !== "running" && x.state !== "failed") || x.id === t.id), i = vis.findIndex((x) => x.id === t.id);
  const pickable = t.state !== "running" && t.state !== "failed";
  const media = t.state === "failed" ? `<div class="state-box" style="position:relative"><b style="color:var(--err)">${I.alert}실패</b>${esc(t.hint)}</div>`
    : t.state === "running" ? `<div class="state-box" style="position:relative"><b>${I.clock}만드는 중</b>${esc(t.wait)}<div class="bar"><i></i></div></div>`
    : t.kind === "video" && canPlay(t.play) ? `<video controls playsinline autoplay data-v="${esc(t.play)}" data-detail="1"></video>`
    : `<img data-m="${esc(t.kind === "video" ? t.thumb : (t.large || t.thumb))}" alt="">`;
  const spec = [t.spec?.model, t.spec?.res, t.spec?.ratio, t.spec?.dur, t.spec?.audio ? `오디오 ${t.spec.audio}` : ""].filter((v) => v && v !== "—" && v !== "오디오 —").join(" · ");
  // 크기는 바깥 틀(.ov)이 정한다 — 보드 안에 덮어 열림(호스트 패널 · 전체화면은 '크게'를 누를 때만)
  const big = st.display === "fullscreen";
  return `<div class="detail viewer" data-for="${t.id}">
    <div class="v-top"><b>${t.scene} ${t.cut} · ${esc(t.take)}</b><span class="tag-s ${t.state}">${LABEL[t.state]}</span><span class="sp"></span>
      <span class="v-count">${i + 1} / ${vis.length}</span><button class="icon" data-nav="-1" aria-label="이전">←</button><button class="icon" data-nav="1" aria-label="다음">→</button>
      ${canBig() ? `<button class="icon" data-vfull aria-label="${big ? "작게" : "크게"}" title="${big ? "작게(채팅 안으로)" : "크게(옆 패널 · 전체 화면)"}">${I.expand}</button>` : ""}
      <button class="btn2" data-close>닫기 <span style="color:var(--font-06);font-weight:500">Esc</span></button></div>
    <div class="v-body"><div class="v-media">${media}</div>
      <div class="v-side">
        ${pickable ? `<div class="choice" role="group" aria-label="고르기">${[["ok",1],["hold",2],["redo",3]].map(([s, k]) => `<button data-s="${s}" aria-pressed="${t.state === s}">${LABEL[s]} <span style="opacity:.5">${k}</span></button>`).join("")}</div>` : ""}
        ${t.state === "hold" || t.state === "redo" ? `<input class="memo" placeholder="고칠 점 한 줄(안 써도 됨)" value="${esc(t.memo)}">` : ""}
        ${t.brief ? `<p>${esc(t.brief)}</p>` : ""}${spec ? `<div class="spec">${esc(spec)}</div>` : ""}
        ${(t.refs || []).length ? `<div class="mats">${t.refs.map((r) => `<img data-m="${esc(r.thumb)}" data-small="1" alt="" title="${esc(r.name)} — ${esc(r.why)}">`).join("")}</div>` : ""}
        ${pickable ? `<div class="acts">${t.file ? `<button class="btn2" data-dl>${I.down}받기</button>` : ""}${t.kind === "video" && MEDIA === "C" && PREVIEWS[t.play] ? `<button class="btn2" data-full title="여기선 앞 6초 미리보기 — 전체 길이는 에이전트가 열어 줌">전체 길이</button>` : ""}<button class="btn2" data-ref>${I.ref}레퍼런스로</button></div>` : ""}
        ${st.toast ? `<div class="toast" style="margin-top:0">${st.toast}</div>` : ""}
        ${t.prompt ? `<details class="pr"><summary>프롬프트 보기 <button class="lnk" data-copy>복사</button></summary><pre>${esc(t.prompt)}</pre></details>` : ""}
      </div></div>
    <div class="v-strip">${vis.map((x) => `<button class="v-th${x.id === t.id ? " on" : ""}" data-jump-to="${x.id}" title="${x.scene} ${x.cut} ${esc(x.take)}"><img data-m="${esc(x.thumb)}" data-small="1" alt=""><span>${x.cut.replace("C0", "")}</span></button>`).join("")}</div>
  </div>`;
}
const yn = (v) => (v === null || v === undefined ? "?" : v ? "됨" : "안 됨");
const diagText = () => `연결 ${diag.path} · 리소스 ${yn(diag.resR)} · 직접 ${yn(diag.fetchA)}${diag.fetchErr && !diag.fetchA ? `(${diag.fetchErr})` : ""} · 도구결과 데이터 ${yn(diag.metaC)} · ` +
  `채팅 ${yn(diag.message)} · 문맥 ${yn(diag.context)} · 링크 ${yn(diag.link)} · 크게 ${yn(diag.display)} · 새로 확인 ${diag.live}회 · 위반 ${diag.csp.join(" / ") || "없음"} · ${diag.host} · ${Object.keys(caps()).join(",")}`;
function render(opt = {}) {
  const openT = st.open ? T.find((x) => x.id === st.open) : null; if (!openT) st.open = null;
  // 다시 그릴 때(새로 도착 · 고르기) 크게 보기 영상 위치를 지킨다 — 같은 테이크일 때만
  const dv = document.querySelector("[data-detail]"), dvFor = dv?.closest(".viewer")?.dataset.for, pl = dv?.player || dv;
  const keep = opt.keepMedia && pl && dvFor === st.open ? { id: st.open, t: pl.currentTime || 0, paused: !!pl.paused } : null;
  const scrollY = window.scrollY;
  let body = "";
  if (st.view === "time") body = timeline();
  else for (const sc of Object.keys(byCut)) {
    const cuts = Object.keys(byCut[sc]).sort(); let cells = "";
    for (const c of cuts) { const list = byCut[sc][c].slice().sort(order).filter(show); if (!list.length) continue;
      const p = panel(`${sc}/${c}`, c, list); cells += p.html; }
    if (!cells) continue;
    const all = Object.values(byCut[sc]).flat();
    body += `<section class="scene"><div class="scene-hd"><b>${sc}</b><span>${esc(DATA.scenes?.[sc] || "")}</span><span>${cuts.length}컷 · ${all.length}개</span></div><div class="grid">${cells}</div></section>`;
  }
  const picked = T.filter((t) => ["ok","hold","redo"].includes(t.state));
  document.getElementById("app").innerHTML = header() + (body || `<div class="loading">${st.todo ? "볼 것이 없음 — 다 골랐음" : "보여 줄 것이 없음"}</div>`) + `
    <div class="foot"><div class="sum">OK <b>${picked.filter((t) => t.state === "ok").length}</b> · 보류 <b>${picked.filter((t) => t.state === "hold").length}</b> · 다시 <b>${picked.filter((t) => t.state === "redo").length}</b>${lastSent && !unsentCount() ? ` · <span style="color:var(--ok)">보냄</span>` : ""}</div>
      <button class="btn1" data-send>${unsentCount() ? `채팅으로 보내기 · 안 보낸 ${unsentCount()}` : "채팅으로 보내기"}</button></div>
    ${st.toast && !openT ? `<div class="toast">${st.toast}</div>` : ""}
    <div class="fine"><span>${MEDIA === "C" && Object.keys(PREVIEWS).length ? "영상은 앞 6초 미리보기 · " : ""}판 ${esc(UIVER || "?")}</span><button class="lnk" data-help>단축키</button><button class="lnk" data-selftest>기능 시험</button>${lastTest ? `<button class="lnk" data-testsend style="color:var(--key-primary)">결과 채팅으로</button>` : ""}</div>    ${st.help ? `<div class="help">카드 위에서 1 OK · 2 보류 · 3 다시 · Enter 열기 · ←/→ 다음 테이크 · Space 재생 · Esc 닫기</div>` : ""}`
    + (openT ? `<div class="ov-bg${st.display === "fullscreen" ? " fs" : ""}" data-ovbg></div><div class="ov${st.display === "fullscreen" ? " fs" : ""}" id="ov">${detail(openT)}</div>` : "");
  window.scrollTo(0, scrollY);
  placeViewer();
  wire(); hydrate(keep);
  const strip = document.querySelector(".v-strip"), on = strip?.querySelector(".on");   // 썸네일 줄은 가로로만 맞춘다(scrollIntoView 는 채팅까지 끌고 움직일 수 있어 안 씀)
  if (strip && on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2;
}
// 크게 보기 자리: 보드 안, 연 카드 높이에 맞춰 한 번 정하고(ovY) 넘겨도 그대로 · 보드 높이는 안 바꿈(보드가 아주 짧을 때만 한 번 늘림)
let ovY = null;
const canBig = () => !Array.isArray(HOSTCTX?.availableDisplayModes) || HOSTCTX.availableDisplayModes.includes("fullscreen");
function placeViewer() {
  const app = document.getElementById("app"), ov = document.getElementById("ov");
  document.documentElement.classList.toggle("lock", !!ov && st.display === "fullscreen");
  if (!ov) { app.style.minHeight = ""; return; }
  if (st.display === "fullscreen") { ov.style.top = ov.style.height = ""; return; }
  app.style.minHeight = "";
  const boardH = app.offsetHeight, vh = Math.min(620, Math.max(460, boardH));
  if (boardH < vh) app.style.minHeight = vh + "px";
  const y = ovY ?? 0;
  ov.style.height = vh + "px"; ov.style.top = Math.max(0, Math.min(y - vh / 2, Math.max(boardH, vh) - vh)) + "px";
}
function anchorY(el) { if (!el) return null; const a = document.getElementById("app").getBoundingClientRect(), r = el.getBoundingClientRect(); return r.top - a.top + r.height / 2; }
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
let lastSent = "", autoTimer = null;
const pickLine = () => T.filter((t) => ["ok","hold","redo"].includes(t.state)).map((t) => `${t.scene} ${t.cut} ${t.take} ${LABEL[t.state]}${t.memo ? ` — ${t.memo}` : ""}`).join(" · ");
const unsentCount = () => { const sent = new Set(lastSent.split(" · ")); return pickLine() ? pickLine().split(" · ").filter((x) => !sent.has(x)).length : 0; };
const LKEY = () => `freewill-board:${DATA?.work}:${DATA?.round}`;
function armAutoSend() {   // 이름은 그대로 두고, 하는 일은 '이 화면 안에 남기기'만
  try { localStorage.setItem(LKEY(), JSON.stringify({ picks: T.filter((t) => ["new","ok","hold","redo"].includes(t.state)).map((t) => [t.id, t.state, t.memo || ""]), lastSent })); } catch {}   // 모든 카드 상태(고르기를 취소한 것도)
}
function restoreLocal() {
  try { const j = JSON.parse(localStorage.getItem(LKEY()) || "null"); if (!j) return;
    for (const [id, s, mm] of j.picks || []) { const t = T.find((x) => x.id === id); if (t && t.state !== "running" && t.state !== "failed") { t.state = s; t.memo = mm; } }
    lastSent = j.lastSent || ""; } catch {}
}

// ---------- 기능 시험 2차(12/2) — 바깥 동작(채팅 · 링크)은 누른 그 순간에, 리소스는 주소 종류별로 ----------
let lastTest = null;
async function selfTest() {
  const R = { 판: UIVER, 시각: new Date().toLocaleTimeString() };
  // ① 누른 그 순간에 채팅 보내기 · 링크 열기를 같이 보낸다(앞에 기다리는 일이 없게)
  const msgP = Bridge.request("ui/message", { role: "user", content: [{ type: "text", text: "[보드 기능 시험] 채팅 보내기 확인 — 답은 '받음' 한 마디만" }] }, 10000);   // 이 누름은 채팅 하나에만
  const res = async (p) => { try { const r = await p; return r?.isError ? `거절 — ${r._reason || JSON.stringify(r)}` : "됨"; } catch (e) { return `안 됨: ${String(e.message || e).slice(0, 80)}`; } };
  R.채팅_즉시 = await res(msgP);
  // ② 리소스 읽기 — 주소 종류별로(호스트가 ui:// 만 받아 주는지)
  const tryRead = async (uri) => { try { const c = await readRes(uri, 4000); return c ? `됨(${(c.text || c.blob || "").length}자)` : "빈 응답"; } catch (e) { return `안 됨: ${String(e.message || e).slice(0, 60)}`; } };
  R.리소스_보드틀 = await tryRead("ui://freewill/board.html");
  R.리소스_ui상태 = await tryRead("ui://freewill/state.json");
  R.리소스_영상 = T[0] ? await tryRead(`freewill://media/${T[0].thumb}`) : "테이크 없음";
  R.리소스_freewill = await tryRead("freewill://board/state");
  R.위반 = diag.csp.slice(-4);
  lastTest = R;
  st.toast = `<b>기능 시험 2차 끝</b> — 아래 <b>결과 채팅으로</b>를 한 번 눌러 주세요
${esc(JSON.stringify(R, null, 1))}`;
  render({ keepMedia: true });
}
async function sendTestResult() {
  if (!lastTest) return;
  const p = Bridge.request("ui/message", { role: "user", content: [{ type: "text", text: `[보드 기능 시험 결과] ${JSON.stringify(lastTest)}` }] }, 10000);   // 누른 그 순간
  let ok = false, why = ""; try { const r = await p; ok = !r?.isError; why = r?._reason || ""; } catch (e) { why = String(e.message || e); }
  lastTest.결과보내기_누르는순간 = ok ? "됨" : `거절 — ${why}`;
  st.toast = ok ? "<b>결과를 채팅에 남겼음</b>" : `<b>채팅으로 못 보냄 — 이 화면을 캡처해 주세요</b>
${esc(JSON.stringify(lastTest, null, 1))}`;
  render({ keepMedia: true });
}
// Claude 규칙(12/2 확인): 사람이 이 보드 안을 누른 직후에만 · 누름 하나에 요청 하나 · 보드 밖 입력 뒤 5초쯤은 거절.
// 그래서 누를 때 ui/message 하나만 보내고(다른 요청을 같은 누름에 붙이지 않음), 거절되면 다음 누름에 다시 보낸다.
let pendingMsg = null;
async function sendChat(text) {
  let r = null, why = "";
  try { r = await Bridge.request("ui/message", { role: "user", content: [{ type: "text", text }] }, 10000); } catch (e) { why = String(e.message || e); }
  if (r && !r.isError) { diag.message = true; pendingMsg = null; return true; }
  diag.message = false; pendingMsg = text; diag.msgWhy = r?._reason || why;
  return false;
}
document.addEventListener("click", (e) => {   // 다음 누름 — 보낼 게 남아 있으면 이 누름으로 다시
  if (!pendingMsg || e.target.closest?.("[data-send],[data-ref],[data-testsend]")) return;
  const text = pendingMsg;
  sendChat(text).then((ok) => { st.toast = ok ? "<b>채팅에 보냈음</b>" : "<b>아직 못 보냄</b> — 보드를 한 번 더 눌러 주세요"; render({ keepMedia: true }); });
});
async function openLink(url) { try { const r = await Bridge.request("ui/open-link", { url }, 8000); if (r?.isError) throw 0; diag.link = true; return true; } catch { diag.link = false; return false; } }
// 받기 · 전체 길이: Claude Code 화면은 이 PC 로 가는 링크 · 받기 창이 다 막혀 있다(12/2 기능 시험) → 채팅으로 에이전트에게 부탁(에이전트가 PC 에서 처리)
const chatAsk = async (t, what) => {
  const ok = await sendChat(`${t.scene} ${t.cut} ${t.take} ${what} — id ${t.id}`);
  st.toast = ok ? `<b>${what.replace(/ 줘$/, "")}</b> — 채팅으로 부탁했음` : `<b>Claude 가 한 번 더 눌러 달라고 함</b> — 보드 아무 곳이나 한 번 누르면 보냄`;
  render({ keepMedia: true });
};
async function linkOrAsk(t, url, what, label) {
  let ok = false; try { const r = await Bridge.request("ui/open-link", { url }, 8000); ok = !r?.isError; } catch {}
  diag.link = ok;
  if (ok) st.toast = `<b>${label}</b> — 브라우저에서 시작함`;
  else { pendingMsg = `${t.scene} ${t.cut} ${t.take} ${what} — id ${t.id}`; st.toast = `<b>${label}</b> — 링크가 막혀서 에이전트에게 부탁함 · 보드를 한 번 더 누르면 보냄`; }
  render({ keepMedia: true });
}
// 받기 순서: ① 화면이 서버 도구를 부를 수 있으면(Codex 등) 서버가 원본을 다운로드 폴더에 복사 — 크기 제한 · 브라우저 없음
//            ② 아니면 링크(누름 하나에 링크 하나) ③ 링크도 막히면 다음 누름에 채팅으로 에이전트에게 부탁
// (Codex 는 이 PC 주소 링크에 '됨'이라 답하고 실제로는 안 엶 — 12/2 확인. 그래서 ①을 먼저)
let lastSaved = "";
async function download(t) {
  if (caps().serverTools) {
    try {
      const r = await Bridge.request("tools/call", { name: "board_save", arguments: { id: t.id } }, 60000), s = r?.structuredContent;
      if (s?.saved) { lastSaved = s.name; diag.save = true; st.toast = `<b>받음</b> — 다운로드 폴더 · ${esc(s.name)} <button class="lnk" data-reveal>폴더 열기</button>`; return render({ keepMedia: true }); }
    } catch {}
    diag.save = false;
  }
  return linkOrAsk(t, `${SERVER}/dl/${encodeURIComponent(t.id)}`, "원본 받아 줘", "받기");
}
async function reveal() { if (!lastSaved) return; try { await Bridge.request("tools/call", { name: "board_reveal", arguments: { name: lastSaved } }, 8000); } catch {} }
async function toggleDisplay() {
  const want = st.display === "fullscreen" ? "inline" : "fullscreen";
  try { const r = await Bridge.request("ui/request-display-mode", { mode: want }, 5000); st.display = r?.mode || want; diag.display = true; }
  catch { diag.display = false; st.toast = "이 화면에서는 크게 보기를 못 씀"; }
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
  app.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => { st.kind = b.dataset.kind; render(); }));
  app.querySelectorAll("[data-layout]").forEach((b) => (b.onclick = () => { st.view = b.dataset.layout; try { localStorage.setItem("freewill-board:view", st.view); } catch {} render(); }));
  (app.querySelector("[data-todo]") || {}).onclick = () => { st.todo = !st.todo; render(); };
  (app.querySelector("[data-display]") || {}).onclick = toggleDisplay;
  app.querySelectorAll("[data-jump]").forEach((b) => (b.onclick = () => { const t = T.find((x) => x.state === b.dataset.jump); if (t) openViewer(t.id, b); }));
  const ar = app.querySelector("[data-arrive]"); if (ar) ar.onclick = () => { const id = ar.dataset.arrive; st.arrivals = []; openViewer(id, ar); };
  (app.querySelector("[data-ovbg]") || {}).onclick = closeViewer;
  (app.querySelector("[data-reveal]") || {}).onclick = reveal;
  (app.querySelector("[data-vfull]") || {}).onclick = toggleDisplay;
  const ac = app.querySelector("[data-arrive-close]"); if (ac) ac.onclick = () => { st.arrivals = []; render({ keepMedia: true }); };
  app.querySelectorAll(".chip").forEach((b) => (b.onclick = () => { st.sel[b.dataset.cut] = b.dataset.take; if (st.open) st.open = b.dataset.take; render(); }));
  app.querySelectorAll("[data-q]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const t = T.find((x) => x.id === b.dataset.id); if (t) { focusId = t.id; setState(t, b.dataset.q); } }));
  app.querySelectorAll(".thumb").forEach((el) => {
    const v = el.querySelector("video[data-v]");
    if (v) { el.onmouseenter = async () => { try {
               if (MEDIA === "R" && VID === "wc") { if (!el._wc) { const box = document.createElement("div"); box.className = "wc-hover"; el.insertBefore(box, v); el._wc = new WCPlayer(box, v.dataset.v, { muted: true, controls: false, loop: true }); } el.classList.add("playing"); return; }
               if (!v.src) await setVideo(v, v.dataset.v, { preview: true }); el.classList.add("playing"); v.play().catch(() => {}); } catch {} };
             el.onmouseleave = () => { el.classList.remove("playing"); if (el._wc) { el._wc.destroy(); el._wc.box.remove(); el._wc = null; return; } v.pause(); v.currentTime = 0; }; }
    el.onfocus = () => (focusId = el.dataset.open);
    el.onclick = () => openViewer(el.dataset.open, el);
    if (focusId === el.dataset.open) el.focus({ preventScroll: true });
  });
  const d = app.querySelector(".detail");
  if (d) {
    const t = T.find((x) => x.id === d.dataset.for);
    d.querySelectorAll(".choice button").forEach((b) => (b.onclick = () => setState(t, b.dataset.s)));
    d.querySelectorAll("[data-nav]").forEach((b) => (b.onclick = () => openAt(+b.dataset.nav)));
    const memo = d.querySelector(".memo"); if (memo) memo.oninput = () => { t.memo = memo.value; savePicks(); };
    const dl = d.querySelector("[data-dl]"); if (dl) dl.onclick = () => download(t);
    const vw = d.querySelector("[data-view]"); if (vw) vw.onclick = async () => { await openLink(`${SERVER}/view/${t.play}`); };
    const fl = d.querySelector("[data-full]"); if (fl) fl.onclick = () => linkOrAsk(t, `${SERVER}/view/${t.play}`, "전체 길이로 보여 줘", "전체 길이");
    const rf = d.querySelector("[data-ref]"); if (rf) rf.onclick = async () => {
      const ok = await sendChat(`${t.scene} ${t.cut} ${t.take} 를 다음 컷 레퍼런스로 써 줘 — id ${t.id}`, { reference: { id: t.id, scene: t.scene, cut: t.cut, take: t.take } });
      st.toast = ok ? "<b>레퍼런스로</b> — 채팅에 보냈음" : "<b>레퍼런스로</b> — Claude 가 한 번 더 눌러 달라고 함(보드를 한 번 누르면 보냄)"; render({ keepMedia: true }); };
    const cl = d.querySelector("[data-close]"); if (cl) cl.onclick = closeViewer;
    d.querySelectorAll("[data-jump-to]").forEach((b) => (b.onclick = () => { const n = T.find((x) => x.id === b.dataset.jumpTo); if (n) { st.open = n.id; st.sel[`${n.scene}/${n.cut}`] = n.id; render(); } }));
    const cp = d.querySelector("[data-copy]"); if (cp) cp.onclick = async (e) => { e.preventDefault(); try { await navigator.clipboard.writeText(t.prompt); cp.textContent = "복사됨"; } catch { cp.textContent = "복사 안 됨"; } setTimeout(() => (cp.textContent = "복사"), 1400); };
  }
  (app.querySelector("[data-send]") || {}).onclick = async () => {
    const picked = T.filter((t) => ["ok","hold","redo"].includes(t.state));
    if (!picked.length) { st.toast = "먼저 하나 이상 고르세요"; return render({ keepMedia: true }); }
    // 한 줄에 하나 — 받는 쪽(freewill_board_apply)이 줄마다 정확히 찾게. 메모의 줄바꿈은 빈칸으로
    const text = `[검수 ${DATA.round}회차] ${picked.length}개\n` + picked.map((t) => `${t.scene} ${t.cut} ${t.take} · ${LABEL[t.state]}${t.memo ? ` — ${String(t.memo).replace(/\s+/g, " ").trim()}` : ""}`).join("\n");
    const ok = await sendChat(text, { review_picks: picked.map((t) => ({ id: t.id, state: t.state, memo: t.memo || "" })), round: DATA.round });
    if (ok) { lastSent = pickLine(); armAutoSend(); }
    st.toast = ok ? `<b>채팅으로 보냈음</b>` : `<b>Claude 가 한 번 더 눌러 달라고 함</b> — 보드 아무 곳이나 한 번 누르면 보냄`; render({ keepMedia: true });
  };
  (app.querySelector("[data-help]") || {}).onclick = () => { st.help = !st.help; render({ keepMedia: true }); };
  (app.querySelector("[data-selftest]") || {}).onclick = selfTest;
  const ts = app.querySelector("[data-testsend]"); if (ts) ts.onclick = sendTestResult;
}
document.addEventListener("keydown", (e) => {
  if (!DATA || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")) return;
  const t = T.find((x) => x.id === (st.open || focusId));
  const arrows = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  if (arrows[e.key]) { e.preventDefault(); if (st.open) { if (arrows[e.key][0]) openAt(arrows[e.key][0]); } else moveFocus(...arrows[e.key]); }
  else if (e.key === "Escape") { if (st.open) closeViewer(); }
  else if (e.key === "Enter" && focusId && !st.open) { openViewer(focusId, document.querySelector(`.thumb[data-open="${focusId}"]`)); }
  else if (t && t.state !== "running" && t.state !== "failed") {
    if (e.key === "1") setState(t, "ok"); else if (e.key === "2") setState(t, "hold"); else if (e.key === "3") setState(t, "redo");
    else if (e.key === " ") { const el = document.querySelector("[data-detail]"), v = el?.player || (el?.tagName === "VIDEO" ? el : null); if (v) { e.preventDefault(); v.paused ? v.play() : v.pause(); } }
  }
});

// ---------- 크기 알림 · 시작 ----------
new ResizeObserver(() => Bridge.notify("ui/notifications/size-changed", { height: Math.ceil(document.documentElement.scrollHeight) })).observe(document.body);
function onToolResult(p) {
  const s = p?.structuredContent?.server; if (s) SERVER = s;
  const m = p?._meta || {}; if (m["freewill/board"]) { META = m["freewill/board"]; THUMBS = m["freewill/thumbs"] || {}; PREVIEWS = m["freewill/previews"] || {}; UIVER = m["freewill/ui"] || ""; }
}
Bridge.on("ui/notifications/tool-result", onToolResult);
Bridge.on("ui/notifications/tool-input", () => {});
Bridge.on("ui/notifications/host-context-changed", (p) => { if (p?.displayMode) { st.display = p.displayMode; if (DATA) render({ keepMedia: true }); } });
Bridge.on("ui/resource-teardown", () => ({}));
(async () => {
  if (Bridge.inFrame) {
    const h = window.__host || {};
      diag.host = `${h?.hostInfo?.name || "?"} ${h?.hostInfo?.version || ""}`.trim(); diag.caps = h?.hostCapabilities || {};
      HOSTCTX = h?.hostContext || null; if (h?.hostContext?.displayMode) st.display = h.hostContext.displayMode;
      if (window.__tr) onToolResult(window.__tr);
  } else if (/^https?:\/\/127\.0\.0\.1/.test(location.origin)) { SERVER = location.origin; }
  // 실려 온 데이터(META)가 있으면 바로 그린다 — 다른 길(리소스 · 직접)은 뒤에서 시험하고 되면 올라탄다
  if (Bridge.inFrame) for (let i = 0; i < 20 && !META; i++) await new Promise((r) => setTimeout(r, 100));
  if (META && !qs.has("forceB")) {
    adopt(META); restoreLocal(); diag.metaC = true; diag.path = "C(실려 온 것)"; lastVersion = META.version || ""; render();
    const keepPicks = () => T.filter((t) => ["ok","hold","redo"].includes(t.state) || t.memo).map((t) => [t.id, t.state, t.memo]);
    firstData().then((ok) => {
      if (MEDIA === "R" || MEDIA === "A") { const kp = keepPicks(); adopt(DATA); for (const [id, s, mm] of kp) { const t = T.find((x) => x.id === id); if (t) { t.state = s; t.memo = mm; } } render({ keepMedia: true }); schedule(); }
      probe();
    });
  } else {
    if (!(await firstData())) { document.getElementById("app").innerHTML = `<div class="loading">보드 데이터를 못 받았음<br><br>${esc(diagText())}</div>`; return; }
    adopt(DATA); lastVersion = DATA.version || ""; render(); if (MEDIA === "R" || MEDIA === "A") schedule();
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
  st.open = id; t.fresh = false; st.sel[`${t.scene}/${t.cut}`] = id; st.toast = ""; boardScroll = window.scrollY; render();
}
function closeViewer() {
  const id = st.open; st.open = null; ovY = null; st.toast = "";
  render(); window.scrollTo(0, boardScroll); focusId = id; document.querySelector(`.thumb[data-open="${id}"]`)?.focus({ preventScroll: true });
}
function moveFocus(dx, dy) {
  const els = [...document.querySelectorAll(".thumb[data-open]")]; if (!els.length) return;
  const i = els.findIndex((e) => e.dataset.open === focusId); if (i < 0) { els[0].focus(); focusId = els[0].dataset.open; return; }
  const cur = els[i].getBoundingClientRect(); let best = null, bd = 1e9;
  els.forEach((e, j) => { if (j === i) return; const r = e.getBoundingClientRect(); const ddx = r.left - cur.left, ddy = r.top - cur.top;
    if (dx && (Math.sign(ddx) !== dx || Math.abs(ddy) > 8)) return; if (dy && Math.sign(ddy) !== dy) return;
    const d = dx ? Math.abs(ddx) : Math.abs(ddy) + Math.abs(ddx) * 0.5; if (d < bd) { bd = d; best = e; } });
  if (!best && dx) best = els[(i + dx + els.length) % els.length];
  if (best) { best.focus({ preventScroll: true }); focusId = best.dataset.open; best.scrollIntoView({ block: "nearest" }); }
}

let lastSentH = 0;
function notifySize() { const h = Math.ceil(document.documentElement.scrollHeight); if (h && h !== lastSentH) { lastSentH = h; Bridge.notify("ui/notifications/size-changed", { height: h }); } }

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
