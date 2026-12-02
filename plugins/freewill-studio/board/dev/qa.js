// 보드 자동 QA — host-sim.html?claude=1&forceC=1&qa=1 에서 돈다(실제 Claude Code 규칙 흉내 + 이 PC 주소 막힘).
// 항목은 힉스필드 기록부(interactions/*.md)와 우리 설계(보드설계_2026-12-02.md) · 12/2 실제 Claude 기능 시험에서 뽑았다.
(async () => {
  const f = document.getElementById("f");
  const W = () => f.contentWindow, D = () => f.contentWindow.document;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (fn()) return true; } catch {} await sleep(50); } return false; };
  const ev = (s) => W().eval(s);
  const key = (k) => D().dispatchEvent(new (W().KeyboardEvent)("keydown", { key: k, bubbles: true }));
  const H = () => D().documentElement.scrollHeight;
  const since = (t, method) => window.__reqs.filter((r) => r.at >= t && (!method || r.method === method));
  const CODEX = new URLSearchParams(location.search).has("codex");   // Codex 흉내(리소스 · 도구 됨, blob 영상 막힘, 이 PC 링크는 안 열림)
  const results = [];
  const box = document.getElementById("qa");
  const draw = (done) => { box.innerHTML = `<b>보드 자동 QA ${done ? "끝" : "도는 중…"}</b> — 통과 ${results.filter((r) => r.ok).length} / ${results.length}<table>${results.map((r, i) =>
    `<tr><td>${i + 1}</td><td class="${r.ok ? "ok" : "no"}">${r.ok ? "통과" : "실패"}</td><td>${r.name}</td><td>${r.note || ""}</td></tr>`).join("")}</table>`; };
  const test = async (name, fn) => {
    try { const r = await fn(); results.push({ name, ok: r === true || r?.ok === true, note: r === true ? "" : r?.note ?? String(r) }); }
    catch (e) { results.push({ name, ok: false, note: "예외: " + (e.message || e) }); }
    draw(false);
  };
  const closeViewerIfOpen = async () => { if (D().querySelector(".viewer")) { key("Escape"); await until(() => !D().querySelector(".viewer"), 2000); await sleep(150); } };
  const rect = (el) => el.getBoundingClientRect();
  const overlap = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);

  // 깨끗한 상태로 한 번 다시 연다(앞 시험에서 고른 것 지우기)
  await until(() => W().__appReady, 6000);
  try { W().localStorage.clear(); } catch {}
  f.src = f.src; await sleep(300);
  await until(() => W().__appReady && D().querySelectorAll(".panel").length > 0, 8000);
  if (CODEX) await until(() => ev("!!diag.probe"), 8000);   // 영상 길 고르기가 끝난 뒤 시험
  const H0 = H();

  await test("부팅 — 고정 틀이 실려 온 보드를 띄움, 카드 수 = 컷 수", async () => {
    const cuts = ev("Object.values(byCut).reduce((n, c) => n + Object.keys(c).length, 0)"), n = D().querySelectorAll(".panel").length;
    return { ok: cuts === n && n > 0, note: `컷 ${cuts} · 카드 ${n}` };
  });
  await test("판 번호가 보임", async () => { const t = D().querySelector(".fine")?.textContent || ""; return { ok: /판 \w+/.test(t), note: t.trim().slice(0, 50) }; });
  await test("첫 화면 그림이 2초 안에 다 뜸(실려 온 썸네일)", async () => {
    const ok = await until(() => [...D().querySelectorAll(".thumb img")].every((i) => i.src.startsWith("data:") && i.complete && i.naturalWidth > 0), 2000);
    return { ok, note: `${D().querySelectorAll(".thumb img").length}장` };
  });
  await test("카드 글자 겹침 없음(컷 번호 · 상태 · 실패 이유)", async () => {
    const bad = [];
    for (const th of D().querySelectorAll(".thumb")) {
      const no = th.querySelector(".cutno"), others = [th.querySelector(".st"), th.querySelector(".state-box .one"), th.querySelector(".dur")].filter(Boolean);
      for (const o of others) if (no && overlap(rect(no), rect(o))) bad.push(th.getAttribute("aria-label"));
    }
    return { ok: !bad.length, note: bad.join(", ") || "겹침 0" };
  });
  await test("거르기 — 영상 · 이미지 · 볼 것만", async () => {
    const click = (s) => D().querySelector(s).click();
    click('[data-kind="video"]'); await sleep(100); const v = ev("visibleList().every((t) => t.kind === 'video')");
    click('[data-kind="image"]'); await sleep(100); const im = ev("visibleList().every((t) => t.kind === 'image')") && D().querySelectorAll(".panel").length > 0;
    click('[data-kind="all"]'); await sleep(100);
    click("[data-todo]"); await sleep(100); const todo = ev("visibleList().every((t) => TODO.has(t.state))");
    click("[data-todo]"); await sleep(100);
    return { ok: v && im && todo, note: `영상 ${v} · 이미지 ${im} · 볼 것만 ${todo}` };
  });
  await test("보기 — 기본 스토리보드, 시간순으로 바꾸면 최근 것 먼저 · 테이크마다 카드, 다시 스토리보드", async () => {
    const def = ev("st.view") === "board" && D().querySelectorAll(".scene").length >= 2;
    D().querySelector('[data-layout="time"]').click(); await sleep(150);
    const ats = ev("visibleList().map((t) => t.at || 0)"), sorted = ats.every((v, i) => i === 0 || ats[i - 1] >= v);
    const cards = D().querySelectorAll(".panel").length, takes = ev("visibleList().length");
    const firstLabel = D().querySelector(".thumb .cutno")?.textContent;
    D().querySelector('[data-layout="board"]').click(); await sleep(150);
    const back = ev("st.view") === "board";
    return { ok: def && sorted && cards === takes && back, note: `기본 스보 ${def} · 시간순 카드 ${cards}=테이크 ${takes} · 최근 먼저 ${sorted} · 첫 카드 ${firstLabel}` };
  });
  await test("마우스 올리면 그 자리에서 영상(앞 6초 미리보기) 재생", async () => {
    const th = [...D().querySelectorAll(".thumb")].find((t) => t.querySelector("video[data-v]")); if (!th) return { ok: false, note: "영상 카드 없음" };
    th.dispatchEvent(new (W().MouseEvent)("mouseenter")); const v = th.querySelector("video");
    const ok = await until(() => th._wc ? th._wc.readyState === 4 && th._wc.currentTime > 0.1 : (v.src.startsWith("data:video") || (CODEX && v.src.startsWith("http"))) && !v.paused && v.currentTime > 0, 6000);
    const how = th._wc ? "화면이 직접 풂(wc)" : v.src.slice(0, 12);
    th.dispatchEvent(new (W().MouseEvent)("mouseleave"));
    return { ok, note: ok ? `재생 됨 · ${how}` : `src ${v.src.slice(0, 20)} paused ${v.paused}` };
  });
  await test("카드에서 바로 고르기(OK) — 상태 · 숫자 바뀌고 보드 높이 그대로", async () => {
    const p = [...D().querySelectorAll(".panel")].find((x) => x.dataset.state === "new" && x.querySelector('[data-q="ok"]'));
    if (!p) return { ok: false, note: "새로 카드 없음" };
    const id = p.querySelector("[data-q]").dataset.id, h = H(), before = ev("T.filter((t) => t.state === 'ok').length");
    p.querySelector('[data-q="ok"]').click(); await sleep(150);
    const st = ev(`T.find((t) => t.id === '${id}').state`), after = ev("T.filter((t) => t.state === 'ok').length");
    return { ok: st === "ok" && after === before + 1 && Math.abs(H() - h) <= 2, note: `${id} → ${st} · OK ${before}→${after} · 높이 ${h}→${H()}` };
  });
  await test("보드에서 화살표 — 카드 사이 이동만, 높이 그대로(흔들림 없음)", async () => {
    const first = D().querySelector(".thumb[data-open]"); first.focus(); await sleep(50);
    const h = H(), seen = new Set(); const heights = [];
    for (const k of ["ArrowRight", "ArrowRight", "ArrowDown", "ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"]) { key(k); await sleep(60); heights.push(H()); seen.add(ev("focusId")); }
    return { ok: new Set(heights).size === 1 && heights[0] === h && seen.size >= 3 && !D().querySelector(".viewer"), note: `높이 ${[...new Set(heights)].join(",")} · 지나간 카드 ${seen.size}` };
  });
  await test("포커스된 카드에서 숫자키 2 = 보류, 다시 2 = 되돌림", async () => {
    const id = ev("focusId"); const s0 = ev(`T.find((t) => t.id === '${id}').state`);
    if (["running", "failed"].includes(s0)) return { ok: true, note: "실패·만드는 중 카드라 건너뜀" };
    key("2"); await sleep(80); const s1 = ev(`T.find((t) => t.id === '${id}').state`);
    key("2"); await sleep(80); const s2 = ev(`T.find((t) => t.id === '${id}').state`);
    return { ok: s1 === "hold" && s2 === "new" || (s0 === "hold" && s1 === "new"), note: `${s0} → ${s1} → ${s2}` };
  });
  await test("크게 보기 — Enter 로 보드 안에서 열림(패널 · 전체화면 요청 없음) · 연 카드 자리 · 넘겨도 크기 · 자리 · 보드 높이 그대로 · 실패/만드는 중 건너뜀 · Esc 로 제자리", async () => {
    await closeViewerIfOpen();
    const startId = ev("focusId"), t0 = Date.now(), hBefore = H();
    const card = rect(D().querySelector(`.thumb[data-open="${startId}"]`)), cardMid = card.top + card.height / 2;
    key("Enter"); const opened = await until(() => D().querySelector(".viewer"), 2000); await sleep(400);
    const v0 = rect(D().querySelector(".viewer")), onCard = v0.top <= cardMid && cardMid <= v0.bottom, hOpen = H();
    const boxes = [], states = [];
    for (let i = 0; i < 8; i++) { key("ArrowRight"); await sleep(120); const r = rect(D().querySelector(".viewer")); boxes.push(`${Math.round(r.top)}/${Math.round(r.height)}`); states.push(ev("T.find((t) => t.id === st.open).state")); }
    const lastId = ev("st.open"); key("Escape"); const closed = await until(() => !D().querySelector(".viewer"), 2000); await sleep(400);
    const modeReqs = since(t0, "ui/request-display-mode").length;
    const focused = D().activeElement?.dataset?.open;
    const hAfter = H();
    const ok = opened && modeReqs === 0 && onCard && hOpen === hBefore && new Set(boxes).size === 1 && !states.some((s) => s === "running" || s === "failed") && closed && Math.abs(hAfter - hBefore) <= 2 && focused === lastId;
    return { ok, note: `열림 ${opened} · 표시 방식 요청 ${modeReqs} · 연 카드 위 ${onCard} · 높이 ${hBefore}→열림 ${hOpen}→닫힘 ${hAfter} · 자리/크기 ${[...new Set(boxes)].join(",")} · 실패/만드는 중 ${states.filter((s) => s === "running" || s === "failed").length} · 제자리 ${focused === lastId} (${startId}→${lastId})` };
  });
  await test("크게 단추 — 그때만 전체화면(옆 패널) 요청 · 그 안에서 닫으면 패널 안 보드로(채팅으로 안 튕김) · 작게로 돌아옴", async () => {
    await closeViewerIfOpen();
    D().querySelector(".thumb[data-open]").click(); await until(() => D().querySelector(".viewer"), 2000); await sleep(200);
    const t0 = Date.now(); D().querySelector("[data-vfull]").click(); await sleep(400);
    const fsReq = since(t0, "ui/request-display-mode").filter((r) => r.params.mode === "fullscreen").length, fsNow = ev("st.display") === "fullscreen";
    const vr = rect(D().querySelector(".viewer")), fills = vr.top <= 1 && Math.abs(vr.height - W().innerHeight) <= 2;
    key("Escape"); await until(() => !D().querySelector(".viewer"), 2000); await sleep(300);
    const stay = ev("st.display") === "fullscreen" && D().querySelectorAll(".panel").length > 0, inlReq = since(t0, "ui/request-display-mode").filter((r) => r.params.mode === "inline").length;
    const t1 = Date.now(); D().querySelector("[data-display]").click(); await sleep(400);
    const back = ev("st.display") === "inline" && since(t1, "ui/request-display-mode").some((r) => r.params.mode === "inline");
    await sleep(200);
    return { ok: fsReq === 1 && fsNow && fills && stay && inlReq === 0 && back, note: `크게 요청 ${fsReq} · 화면 꽉 ${fills} · 닫아도 패널 유지 ${stay}(작게 요청 ${inlReq}) · 작게 단추로 복귀 ${back}` };
  });
  await test("새로 도착 알림 — 카드 자리 · 보드 높이 안 밀림(엉뚱한 단추 누름 방지)", async () => {
    await closeViewerIfOpen();
    const pos = () => [...D().querySelectorAll(".thumb, [data-send], [data-selftest]")].map((e) => Math.round(rect(e).top)).join(",");
    const p0 = pos(), h0 = H();
    ev("st.arrivals = [T.find((t) => t.state !== 'running' && t.state !== 'failed').id]; render({ keepMedia: true });"); await sleep(150);
    const shown = !!D().querySelector(".arrive"), p1 = pos(), h1 = H();
    const ar = rect(D().querySelector(".arrive")), firstCard = rect(D().querySelector(".thumb")), clear = ar.bottom <= firstCard.top;
    D().querySelector("[data-arrive-close]").click(); await sleep(150);
    return { ok: shown && p0 === p1 && h0 === h1 && clear && !D().querySelector(".arrive"), note: `알림 ${shown} · 카드 자리 같음 ${p0 === p1} · 높이 ${h0}→${h1} · 첫 카드 안 가림 ${clear}` };
  });
  await test("크게 보기 — 아래 썸네일 줄 누르면 그 테이크로", async () => {
    D().querySelector(".thumb[data-open]").click(); await until(() => D().querySelector(".viewer"), 2000); await sleep(300);
    const ths = D().querySelectorAll(".v-th"); const target = ths[Math.min(3, ths.length - 1)].dataset.jumpTo; ths[Math.min(3, ths.length - 1)].click(); await sleep(150);
    const now = ev("st.open"); return { ok: now === target, note: `→ ${now}` };
  });
  await test("크게 보기 — 보류 고르면 메모 칸, 쓴 메모는 넘겼다 돌아와도 남음", async () => {
    const id = ev("st.open"); ev("T.find((t) => t.id === st.open).state = 'new'; render({ keepMedia: true });"); await sleep(80);   // 앞 시험(다른 흉내 호스트)이 남긴 고르기와 무관하게
    D().querySelector('.choice [data-s="hold"]').click(); await sleep(100);
    const m = D().querySelector(".memo"); if (!m) return { ok: false, note: "메모 칸 없음" };
    m.value = "QA 메모 — 반 박자 늦게"; m.dispatchEvent(new (W().Event)("input", { bubbles: true })); await sleep(50);
    key("ArrowRight"); await sleep(120); key("ArrowLeft"); await sleep(120);
    const back = ev("st.open"), memo = D().querySelector(".memo")?.value;
    return { ok: back === id && memo === "QA 메모 — 반 박자 늦게", note: `${back} · 메모 "${memo}"` };
  });
  await test("크게 보기 영상이 실제로 재생됨(호스트 보안 규칙 안에서) — 영상 막힘 0", async () => {
    const vid = ev("visibleList().find((t) => t.kind === 'video' && t.state !== 'failed' && t.state !== 'running')?.id");
    ev(`openViewer('${vid}')`); await sleep(100);
    const el = () => D().querySelector("[data-detail]"), v = () => el()?.player || el();
    const t0 = Date.now(), cspBefore = ev("diag.csp.length");
    const ok = await until(() => { const x = v(); if (!x || x.readyState < 2) return false; if (x.paused) { x.muted = true; Promise.resolve(x.play()).catch(() => {}); } return x.currentTime > 0.2; }, 8000);
    // 처음 길 고르기(일부러 막혀 보는 것)는 빼고, 이 영상을 여는 동안 새로 막힌 것만 센다
    const viol = ev(`diag.csp.slice(${cspBefore}).filter((x) => /media-src/.test(x)).length`);
    const how = el()?.player ? "화면이 직접 풂(wc · canvas)" : String(el()?.src || "").slice(0, 22);
    // 탐색: 절반으로 옮기면 그 자리 근처에서 이어짐
    let seekOk = true; if (ok) { const x = v(); const half = (x.duration || 6) / 2; x.currentTime = half; await sleep(700); seekOk = Math.abs(x.currentTime - half) < 1.2; }
    return { ok: ok && viol === 0 && seekOk, note: `재생 ${ok} · ${how} · 영상 막힘 ${viol} · 탐색 ${seekOk} · 방식 ${ev("MEDIA")}/${ev("VID")} · ${Date.now() - t0}ms${ok ? "" : " · 상태 " + ev("(() => { const p = document.querySelector('[data-detail]')?.player; return p ? JSON.stringify({ rs: p.readyState, q: p.q.length, next: p.next, dq: p.dec?.decodeQueueSize, ds: p.dec?.state, paused: p.paused, d: !!p.d, err: diag.wcErr || '' }) : 'no player · ' + (document.querySelector('[data-detail]')?.tagName || 'none'); })()")}` };
  });
  await test("레퍼런스로 — 누름 하나에 채팅 하나", async () => {
    const t0 = Date.now(); D().querySelector("[data-ref]").click(); await sleep(400);
    const msgs = since(t0, "ui/message"), other = since(t0).filter((r) => ["ui/open-link", "ui/request-display-mode", "ui/download-file"].includes(r.method));
    return { ok: msgs.length === 1 && /레퍼런스로/.test(msgs[0].params.content[0].text) && !other.length, note: msgs[0]?.params.content[0].text.slice(0, 60) };
  });
  const LINK_OK = new URLSearchParams(location.search).get("link") === "ok";
  // 받기 · 전체 길이: 누름 하나에 링크 하나. 링크가 되면 채팅 안 보냄, 막히면 다음 누름에 채팅 부탁 한 번
  const linkCase = async (sel, phrase) => {
    const b = D().querySelector(sel); if (!b) return { ok: false, note: `${sel} 단추 없음` };
    const t0 = Date.now(); b.click(); await sleep(400);
    const links = since(t0, "ui/open-link"), msgs1 = since(t0, "ui/message"), dlf = since(t0, "ui/download-file");
    if (LINK_OK) return { ok: links.length === 1 && msgs1.length === 0 && !dlf.length, note: `링크 ${links.length} · 채팅 ${msgs1.length} · ${String(links[0]?.params.url || "").split("/").slice(3).join("/")}` };
    D().querySelector(".v-top b, .title").click(); await sleep(500);
    const msgs2 = since(t0, "ui/message");
    return { ok: links.length === 1 && msgs1.length === 0 && msgs2.length === 1 && new RegExp(phrase).test(msgs2[0].params.content[0].text) && !dlf.length,
      note: `링크 거절 → 다음 누름에 채팅 ${msgs2.length}: ${msgs2[0]?.params.content[0].text.slice(0, 40)}` };
  };
  if (CODEX) await test("받기 — 서버 도구로 다운로드 폴더에 저장(링크 · 채팅 안 씀) · '폴더 열기' 보임", async () => {
    const b = D().querySelector("[data-dl]"); if (!b) return { ok: false, note: "받기 단추 없음" };
    const t0 = Date.now(); b.click(); await sleep(500);
    const calls = since(t0, "tools/call").filter((r) => r.params.name === "board_save"), links = since(t0, "ui/open-link"), msgs = since(t0, "ui/message");
    const toast = D().querySelector(".viewer .toast")?.textContent || "";
    return { ok: calls.length === 1 && !links.length && !msgs.length && /받음/.test(toast) && !!D().querySelector("[data-reveal]"), note: `저장 요청 ${calls.length} · 링크 ${links.length} · 채팅 ${msgs.length} · "${toast.trim().slice(0, 40)}"` };
  });
  else await test(`받기 — 누름 하나에 링크 하나(${LINK_OK ? "링크 되는 경우" : "링크 막힌 경우: 다음 누름에 채팅 부탁"})`, async () => linkCase("[data-dl]", "원본 받아 줘"));
  await test(`전체 길이 — 누름 하나에 링크 하나(${LINK_OK ? "링크 되는 경우" : "막힌 경우: 채팅 부탁"})`, async () => {
    const vid = ev("visibleList().find((t) => t.kind === 'video' && t.state !== 'failed' && t.state !== 'running' && PREVIEWS[t.play])?.id");
    ev(`st.open = '${vid}'; render();`); await sleep(200);
    if (CODEX) return { ok: !D().querySelector("[data-full]"), note: "원본을 바로 받아 재생하는 길이라 '전체 길이' 단추 없음" };
    return linkCase("[data-full]", "전체 길이로 보여 줘");
  });
  await closeViewerIfOpen();
  await test("채팅으로 보내기 — 누름 하나에 채팅 하나, 다른 요청 안 붙임, 보낸 뒤 '보냄'", async () => {
    const t0 = Date.now(); D().querySelector("[data-send]").click(); await sleep(400);
    const msgs = since(t0, "ui/message"), other = since(t0).filter((r) => ["ui/open-link", "ui/request-display-mode", "ui/download-file", "ui/update-model-context"].includes(r.method));
    const sum = D().querySelector(".foot .sum")?.textContent || "", btn = D().querySelector("[data-send]")?.textContent || "";
    return { ok: msgs.length === 1 && /^\[검수 \d+회차\]/.test(msgs[0].params.content[0].text) && !other.length && /보냄/.test(sum) && !/안 보낸/.test(btn), note: `${msgs[0]?.params.content[0].text.slice(0, 50)}… · ${sum.trim()}` };
  });
  await test("거절되면 다음 누름에 다시 보냄(Claude 안내대로) — 두 번 보내지 않음", async () => {
    const p = [...D().querySelectorAll(".panel")].find((x) => x.dataset.state === "new" && x.querySelector('[data-q="redo"]'));
    p.querySelector('[data-q="redo"]').click(); await sleep(150);
    window.__rejectNext = true; const t0 = Date.now();
    D().querySelector("[data-send]").click(); await sleep(400);
    const toast = D().querySelector(".toast")?.textContent || "";
    D().querySelector(".title").click(); await sleep(500);
    const msgs = since(t0, "ui/message"), pend = ev("pendingMsg");
    D().querySelector(".title").click(); await sleep(300);
    const msgs2 = since(t0, "ui/message");
    return { ok: msgs.length === 2 && pend === null && msgs2.length === 2 && /한 번 더/.test(toast), note: `보낸 시도 ${msgs.length} · 남은 것 ${pend === null ? "없음" : "있음"} · 한 번 더 눌러도 ${msgs2.length}` };
  });
  await test("다시 열어도(새 도구 호출) 고른 것 · 메모 · '보냄' 유지", async () => {
    const before = ev("JSON.stringify(T.filter((t) => ['ok','hold','redo'].includes(t.state)).map((t) => [t.id, t.state, t.memo || '']))");
    f.src = f.src; await sleep(300); await until(() => W().__appReady && D().querySelectorAll(".panel").length > 0, 8000); await sleep(200);
    const after = ev("JSON.stringify(T.filter((t) => ['ok','hold','redo'].includes(t.state)).map((t) => [t.id, t.state, t.memo || '']))");
    return { ok: before === after, note: `고른 것 ${JSON.parse(after).length}개` };
  });
  if (CODEX) await test("새로 확인(폴링) — 리소스로 조용히 확인함(7초 동안 1번 이상)", async () => {
    const t0 = Date.now(); await sleep(7000); const n = since(t0, "resources/read").filter((r) => r.params.uri === "freewill://board/state").length;
    return { ok: n >= 1, note: `확인 ${n}번` };
  });
  else await test("이 PC 막힌 호스트에서 새로 확인(폴링) 안 함 — 7초 동안 리소스 요청 0", async () => {
    const t0 = Date.now(); await sleep(7000); const n = since(t0, "resources/read").length + since(t0, "tools/call").length;
    return { ok: n === 0, note: `요청 ${n}` };
  });
  await test("크기 알림 = 실제 높이", async () => { await sleep(300); const last = window.__sizes.at(-1), h = H(); return { ok: Math.abs(last - h) <= 4, note: `알림 ${last} · 실제 ${h}` }; });
  await test("폭 380 · 900 — 가로 넘침 없음, 열 수 맞음", async () => {
    const cols = () => new Set([...D().querySelectorAll(".panel")].map((p) => Math.round(rect(p).left))).size;
    f.style.width = "380px"; await sleep(300); const o380 = D().documentElement.scrollWidth <= D().documentElement.clientWidth + 1, c380 = cols();
    f.style.width = "900px"; await sleep(300); const o900 = D().documentElement.scrollWidth <= D().documentElement.clientWidth + 1, c900 = cols();
    f.style.width = ""; await sleep(200);
    return { ok: o380 && o900 && c380 <= 2 && c900 >= 3, note: `380: 넘침 ${!o380} · ${c380}열 / 900: 넘침 ${!o900} · ${c900}열` };
  });
  await test("콘솔 오류 0", async () => ({ ok: window.__errors.length === 0, note: window.__errors.slice(0, 3).join(" | ") || "0" }));
  draw(true);
  window.__qa = results;
  try { await fetch("/api/qa", { method: "POST", body: JSON.stringify({ at: new Date().toISOString(), pass: results.filter((r) => r.ok).length, total: results.length, results }) }); } catch {}
})();
