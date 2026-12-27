// 저장소(GitHub raw) 글 받기 — 시간 제한 · 한 번 더 · 마지막으로 잘 받은 사본.
//
// 12/27 까지는 파일 하나만 못 받아도(503 · 404) 시작 지침 전체가 실패했고, 하나가 멈추면 답이 오지 않았다(Claude 는 도구 한 번을 60초에 끊는다).
// 사본은 OAUTH_KV 에 이름을 따로(freewill:repo:<경로>) 둔다. Cache API 는 안 쓴다 — 문서가 되는 곳으로 적은 것은 사용자 도메인뿐이고(여기는
// workers.dev), 데이터센터끼리 나누지도 않는다. 공개 저장소의 글이라 비밀은 없다. 무료 KV 쓰기(하루 1,000번)는 로그인도 쓰므로 글이 바뀐 때만 쓴다.

const KEY = "freewill:repo:";
const WAIT_MS = [5000, 3000];     // 첫 번 · 한 번 더. 보내기 스크립트가 /usage/me(지침 버전)를 15초만 기다려서 합쳐 8초
const SOON_MS = 5 * 60e3;         // 이 안에 받은 글은 평소의 캐시(cacheTtl 300)와 같은 것으로 본다
const REST_MS = 60e3;             // 방금 못 받은 파일은 이동안 기다리지 않고 바로 사본 — 다 멈췄을 때 부를 때마다 8초씩 쌓이지 않게
const LAG_MS = 15 * 60e3;         // 저장소가 바뀐 뒤 어떤 데이터센터는 아직 옛 글을 받을 수 있는 시간
const HOUR = 3600e3;

let kv = null;
const got = new Map();            // 경로 → { text, at 받은 때, kept 사본과 같다고 본 때 }
const rest = new Map();           // 경로 → 이때까지는 다시 받아 보지 않는다
export const useCopies = (store) => { kv = store || null; };

export const digest = async (s) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].slice(0, 5).map((b) => b.toString(16).padStart(2, "0")).join("");

async function within(ms, work) {
  const stop = new AbortController();
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => { no(new Error(`${ms / 1000}초 안에 안 옴`)); stop.abort(); }, ms); });
  try { return await Promise.race([work(stop.signal), late]); } finally { clearTimeout(timer); }
}

async function read(url, again, signal) {
  // 다시 받을 때는 캐시를 거치지 않는다 — 캐시에 남은 오류 · 웹 화면을 또 받지 않게
  const r = await fetch(url, again ? { cache: "no-store", signal } : { cf: { cacheTtl: 300, cacheEverything: true }, signal });
  if (!r.ok) throw new Error(String(r.status));
  const text = await r.text();
  if (!/\S/.test(text)) throw new Error("빈 글이 옴");
  if (/^\s*<(?:!doctype|html)\b/i.test(text)) throw new Error("글 대신 웹 화면이 옴");
  return text;
}

// used(Set)를 주면 사본으로 준 경로를 적어 준다 — 부른 쪽이 '최신'이라고 말하지 않게
async function copyOf(path, used) {
  const mem = got.get(path);
  if (mem && Date.now() - mem.at < SOON_MS) return mem.text;
  const text = (kv && await within(3000, () => kv.get(KEY + path)).catch(() => null)) || mem?.text || null;
  if (text) used?.add(path);
  return text;
}

export async function getRepo(base, path, used) {
  if (rest.get(path) > Date.now()) {
    const text = await copyOf(path, used);
    if (text) return text;
  }
  let why = "";
  for (const [i, ms] of WAIT_MS.entries()) {
    try {
      const text = await within(ms, (signal) => read(`${base}/${path}`, i > 0, signal));
      const old = got.get(path);
      if (old?.text === text) old.at = Date.now(); else got.set(path, { text, at: Date.now(), kept: 0 });
      rest.delete(path);
      return text;
    } catch (e) { why = String(e?.message || e); }
  }
  console.error("repo", path, why);
  rest.set(path, Date.now() + REST_MS);
  const text = await copyOf(path, used);
  if (text) return text;
  throw new Error(`저장소에서 ${path} 를 못 받음 (${why}) — 잠시 뒤 다시 받는다`);
}

// 답을 준 뒤(waitUntil)에 부른다. warm = 부르는 일이 드물어도 사본이 묵으면 안 되는 파일 — 한 시간에 한 번 같이 받아 둔다.
export async function keepCopies(base, warm = []) {
  if (!kv) return;
  await Promise.allSettled(warm.filter((p) => !(Date.now() - got.get(p)?.at < HOUR)).map((p) => getRepo(base, p)));
  await Promise.all([...got].filter(([, g]) => !(Date.now() - g.kept < HOUR)).map(async ([path, g]) => {
    g.kept = Date.now();   // 먼저 적는다 — 같이 도는 다른 요청이 또 쓰지 않게
    try {
      const { value, metadata } = await kv.getWithMetadata(KEY + path);
      if (value === g.text) return;
      // 바뀐 지 얼마 안 됐는데 지난 글이 또 왔으면 늦은 캐시다 — 새 사본을 옛 글로 덮지 않는다
      const was = metadata?.was || [];
      if (Date.now() - metadata?.at < LAG_MS && was.includes(await digest(g.text))) { g.kept = 0; return; }
      await kv.put(KEY + path, g.text, { metadata: { at: Date.now(), was: [...was, ...(value ? [await digest(value)] : [])].slice(-5) } });
    } catch { g.kept = 0; }   // 사본을 못 둬도 답은 막지 않는다 — 다음에 다시
  }));
}
