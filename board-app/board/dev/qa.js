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
  // Claude 누름 규칙: 앞 시험의 키 입력에서 5초 넘게 떨어진 뒤에 채팅 단추를 누른다(실제 사용자와 같게)
  // Claude 는 채팅 넣기를 안 하고 복사(12/2) — 복사한 글을 엿본다
  // 12/3 — Claude 도 먼저 채팅 입력칸에 넣어 본다(도장 찍은 ui/message). 막히면 같은 누름으로 복사, 그 뒤 이 보드에선 바로 복사(msgBlocked)
  const BLOCKED = () => W().eval("msgBlocked") === true;
  const spyCopy = () => { const box = { texts: [] }; W().navigator.clipboard.writeText = async (t) => { box.texts.push(String(t)); }; return box; };
  const since = (t, method) => window.__reqs.filter((r) => r.at >= t && (!method || r.method === method));
  const CODEX = new URLSearchParams(location.search).has("codex");
  const APPTOOLS = !CODEX && ["real", "tools"].some((k) => new URLSearchParams(location.search).get(k) === "1");   // 흉내 Claude 가 앱 도구를 받아 줌   // Codex 흉내(리소스 · 도구 됨, blob 영상 막힘, 이 PC 링크는 안 열림)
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
  // 전체 화면으로 — 12/4 부터 채팅 안 머리엔 크게 단추가 없어(크게일 때만 '작게') 보드 함수로 들어간다. 돌아올 땐 머리 '작게' 단추
  const goBig = async () => { if (!ev("canBig()")) return false; ev("toggleDisplay()"); await sleep(600); return ev("st.display") === "fullscreen"; };
  const rect = (el) => el.getBoundingClientRect();
  const overlap = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  // 화면이 깨졌는지: 가로 넘침 · 틀(또는 크게 보기) 밖으로 나간 단추 · 풍선말 없이 잘린 글 · 카드 표시 겹침
  // 초점 테두리: 화면에 보이는 모든 단추 · 입력칸에 초점(키보드처럼)을 줘서 ① 초점 표시가 있는지 ② 둘러싼 스크롤 · 잘림 칸에 테두리가 잘리지 않는지
  // 숨은 창에선 진짜 초점이 안 잡혀(문서에 초점 없음) 초점 스타일이 안 먹는다 → CSS 의 :focus · :focus-visible · :focus-within 규칙을 클래스(__fv · __fw)로 옮겨 그대로 입혀 본다
  const fakeFocus = () => {
    if (D().getElementById("__fvcss")) return;
    const out = [];
    const walk = (rules, wrap) => { for (const r of rules) {
      if (r.cssRules && r.media) { walk(r.cssRules, (t) => wrap(`@media ${r.media.mediaText}{${t}}`)); continue; }
      if (r.selectorText && /:focus/.test(r.selectorText)) out.push(wrap(`${r.selectorText.replace(/:focus-visible|:focus-within|:focus/g, (m) => (m === ":focus-within" ? ".__fw" : ".__fv"))}{${r.style.cssText}}`));
    } };
    for (const sh of D().styleSheets) { try { walk(sh.cssRules, (t) => t); } catch {} }
    const st = D().createElement("style"); st.id = "__fvcss"; st.textContent = out.join(" "); D().head.appendChild(st);
  };
  const focusProblems = () => {
    const P = [], nm = (el) => (el.getAttribute("aria-label") || el.textContent || el.className || el.tagName).trim().replace(/\s+/g, " ").slice(0, 16);
    const els = [...D().querySelectorAll("#app button, #app textarea, #app input, #app [tabindex]:not([tabindex='-1'])")].filter((el) => !el.disabled && !el.hidden && el.offsetParent && rect(el).width);
    for (const el of els) {
      fakeFocus(); el.classList.add("__fv"); for (let p = el.parentElement; p; p = p.parentElement) p.classList?.add("__fw");
      const cs = W().getComputedStyle(el), r = rect(el);
      const ol = cs.outlineStyle !== "none" ? parseFloat(cs.outlineWidth) || 0 : 0, off = ol ? parseFloat(cs.outlineOffset) || 0 : 0;
      const sh = [...String(cs.boxShadow).matchAll(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px(?! inset)/g)].map((m) => +m[4]);
      const out = Math.max(ol ? ol + off : 0, ...sh, 0);
      if (!ol && !sh.length && !/inset/.test(cs.boxShadow)) P.push(`초점 표시 없음 「${nm(el)}」`);
      if (out > 0) for (let a = el.parentElement; a && a !== D().documentElement; a = a.parentElement) {
        const ac = W().getComputedStyle(a); if (ac.overflowX === "visible" && ac.overflowY === "visible") continue;
        const ar = rect(a), L = ar.left + a.clientLeft, T0 = ar.top + a.clientTop, R = L + a.clientWidth, Bm = T0 + a.clientHeight;
        const visible = r.left >= L - 0.5 && r.right <= R + 0.5 && r.top >= T0 - 0.5 && r.bottom <= Bm + 0.5;   // 스크롤로 가려진 건 빼고, 다 보이는 것만
        if (visible && (r.left - out < L - 0.5 || r.right + out > R + 0.5 || r.top - out < T0 - 0.5 || r.bottom + out > Bm + 0.5)) P.push(`초점 테두리 잘림 「${nm(el)}」`);
        break;
      }
      el.classList.remove("__fv"); for (const p of D().querySelectorAll(".__fw")) p.classList.remove("__fw");
    }
    return [...new Set(P)];
  };
  const layoutProblems = () => {
    const P = [], app = D().getElementById("app"), A = rect(app), de = D().documentElement;
    if (de.scrollWidth > de.clientWidth + 1) P.push("가로 넘침");
    const inside = (el, box, name) => { if (!el) return; const r = rect(el); if (!r.width) return; if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) P.push(`${name} 밖으로`); };
    const ov = D().getElementById("ov");
    if (!ov) { inside(D().querySelector(".foot"), A, "보내기 줄"); inside(D().querySelector("[data-send]"), A, "보내기 단추"); inside(D().querySelector(".tools"), A, "도구 줄"); inside(D().querySelector(".title"), A, "제목"); }
    else { const O = rect(ov); for (const [sel, n] of [[".v-top", "크게 머리줄"], [".v-strip", "썸네일 줄"], ["[data-close]", "닫기"], ['[data-nav="1"]', "다음"], [".choice", "고르기"]]) inside(D().querySelector(sel), O, n); }
    for (const el of D().querySelectorAll("#app button, #app .sum, #app .scene-hd span, #app .title, #app .chip, #app .tag")) {
      const cs = W().getComputedStyle(el); if (cs.display === "none" || el.hidden || !el.offsetParent) continue;
      if (el.scrollWidth > el.clientWidth + 1 && !(el.title || el.closest("[title]"))) P.push(`글 잘림 "${el.textContent.trim().slice(0, 14)}"`);
    }
    // 바깥으로 나가는 테두리 · 고리(그림자 퍼짐 · outline)가 있는 모든 요소 — 둘러싼 스크롤 · 잘림 칸에 잘리지 않는지(초점과 상관없이 늘 보이는 것)
    for (const el of D().querySelectorAll("#app *")) {
      const cs = W().getComputedStyle(el); if (cs.display === "none" || !el.offsetParent) continue;
      const ol = cs.outlineStyle !== "none" ? (parseFloat(cs.outlineWidth) || 0) + (parseFloat(cs.outlineOffset) || 0) : 0;
      const sh = [...String(cs.boxShadow).matchAll(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px(?! inset)/g)].map((m) => Math.abs(+m[1]) + Math.abs(+m[2]) + +m[4]);
      const out = Math.max(ol, ...sh.filter((x) => x > 0 && x < 12), 0); if (!out) continue;   // 큰 그림자(떠 있는 창)는 장식이라 뺌
      const r = rect(el);
      for (let a = el.parentElement; a && a !== D().documentElement; a = a.parentElement) {
        const ac = W().getComputedStyle(a); if (ac.overflowX === "visible" && ac.overflowY === "visible") continue;
        const ar = rect(a), L = ar.left + a.clientLeft, T0 = ar.top + a.clientTop, R = L + a.clientWidth, Bm = T0 + a.clientHeight;
        const vis = r.left >= L - 0.5 && r.right <= R + 0.5 && r.top >= T0 - 0.5 && r.bottom <= Bm + 0.5;
        if (vis && (r.left - out < L - 0.5 || r.right + out > R + 0.5 || r.top - out < T0 - 0.5 || r.bottom + out > Bm + 0.5)) P.push(`테두리 잘림 「${(typeof el.className === "string" ? el.className : el.tagName).slice(0, 14)}」`);
        break;
      }
    }
    for (const th of D().querySelectorAll(".grid .thumb")) {
      const tags = [...th.querySelectorAll(".tag")].filter((t) => W().getComputedStyle(t).opacity !== "0").map((t) => rect(t)).filter((r) => r.width);
      let hit = false; for (let a = 0; a < tags.length && !hit; a++) for (let b = a + 1; b < tags.length; b++) if (overlap(tags[a], tags[b])) { hit = true; break; }
      if (hit) { P.push("카드 표시 겹침"); break; }
    }
    return [...new Set(P)];
  };

  // 점검 창 크기 먼저 — 숨은 창(브라우저 패널)은 폭이 0이라 자리 · 크기 시험이 거짓으로 실패함(12/2: 42/47 이 다 이것). 크기를 정하고(예: 1280×900) 다시
  if (innerWidth < 400 || innerHeight < 400) {
    results.push({ name: "점검 창 크기", ok: false, note: `창 ${innerWidth}×${innerHeight} — 숨은 창이면 크기를 정해(예: 1280×900) 다시 돌려 주세요. 이대로면 자리 · 크기 시험을 믿을 수 없어 멈춤` });
    draw(true); window.__qa = results; try { await fetch("/api/qa", { method: "POST", body: JSON.stringify({ at: new Date().toISOString(), pass: 0, total: 1, results }) }); } catch {} return;
  }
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
  await test("아래 줄(판 · 기능 시험) 없음 · 판은 제목 풍선말 · 고르기 이름 OK · KEEP · NG", async () => {
    const fine = !!D().querySelector(".fine,[data-selftest]"), ver = D().querySelector(".title")?.getAttribute("title") || "", sum = D().querySelector(".foot .sum")?.textContent || "";
    return { ok: !fine && /판 \w+/.test(ver) && /KEEP/.test(sum) && /NG/.test(sum), note: `아래 줄 ${fine} · ${ver} · ${sum.trim().slice(0, 40)}` };
  });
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
    if (/claude/i.test(ev("diag.host") || "")) {   // Claude: 보드 안 크게 단추는 없다(호스트 위젯 머리의 크게 단추와 겹치고, 보드 요청은 늘 거절 — 12/2)
      const none = !D().querySelector("[data-vfull]") && !D().querySelector("[data-display]") && !D().querySelector(".hd .icon"); await closeViewerIfOpen();   // 12/3 사용자 "이 버튼 좀 없애" — 머리 단추 없음
      return { ok: none, note: none ? "Claude — 보드 안 크게 단추 없음(호스트 단추 하나만)" : "Claude 인데 보드 안 크게 단추가 있음" };
    }
    const noHdInline = !D().querySelector(".hd [data-display]");   // 12/4 사용자 — 채팅 안 머리엔 크게 단추 없음(크게일 때만 '작게')
    const t0 = Date.now(); D().querySelector("[data-vfull]").click(); await sleep(400);
    const fsReq = since(t0, "ui/request-display-mode").filter((r) => r.params.mode === "fullscreen").length, fsNow = ev("st.display") === "fullscreen";
    const vr = rect(D().querySelector(".viewer")), fills = vr.top <= 1 && Math.abs(vr.height - W().innerHeight) <= 2;
    key("Escape"); await until(() => !D().querySelector(".viewer"), 2000); await sleep(300);
    const stay = ev("st.display") === "fullscreen" && D().querySelectorAll(".panel").length > 0, inlReq = since(t0, "ui/request-display-mode").filter((r) => r.params.mode === "inline").length;
    const t1 = Date.now(); D().querySelector("[data-display]").click(); await sleep(400);
    const back = ev("st.display") === "inline" && since(t1, "ui/request-display-mode").some((r) => r.params.mode === "inline");
    await sleep(200);
    const noHdAgain = !D().querySelector(".hd [data-display]");
    return { ok: noHdInline && fsReq === 1 && fsNow && fills && stay && inlReq === 0 && back && noHdAgain, note: `채팅 안 머리 크게 단추 없음 ${noHdInline && noHdAgain} · 크게 요청 ${fsReq} · 화면 꽉 ${fills} · 닫아도 패널 유지 ${stay}(작게 요청 ${inlReq}) · 작게 단추로 복귀 ${back}` };
  });
  await test("새로 도착 알림 — 카드 자리 · 보드 높이 안 밀림(엉뚱한 단추 누름 방지)", async () => {
    await closeViewerIfOpen();
    const pos = () => [...D().querySelectorAll(".thumb, [data-send], [data-selftest]")].map((e) => Math.round(rect(e).top)).join(",");
    const p0 = pos(), h0 = H();
    ev("st.arrivals = [T.find((t) => t.state !== 'running' && t.state !== 'failed').id]; render({ keepMedia: true });"); await sleep(150);
    const shown = !!D().querySelector(".arrive"), p1 = pos(), h1 = H();
    const ar = rect(D().querySelector(".arrive")), sc = rect(D().getElementById("scroll") || D().body);
    const clear = [...D().querySelectorAll(".thumb")].map(rect).filter((r) => r.bottom > sc.top && r.top < sc.bottom).map((r) => ({ left: r.left, right: r.right, top: Math.max(r.top, sc.top), bottom: Math.min(r.bottom, sc.bottom) })).every((r) => !overlap(ar, r));   // 스크롤 칸 안에 실제로 보이는 부분만   // 보이는 카드 어느 것도 안 가림
    D().querySelector("[data-arrive-close]").click(); await sleep(150);
    return { ok: shown && p0 === p1 && h0 === h1 && clear && !D().querySelector(".arrive"), note: `알림 ${shown} · 카드 자리 같음 ${p0 === p1} · 높이 ${h0}→${h1} · 카드 안 가림 ${clear}` };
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
    const vid = ev("visibleList().find((t) => t.kind === 'video' && !t.broken && t.state !== 'failed' && t.state !== 'running')?.id");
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
  await test("레퍼런스로 — 누름 하나에 채팅 하나(막히면 같은 누름으로 복사 하나 + 붙여넣기 안내)", async () => {
    const cp = spyCopy(); const t0 = Date.now(); D().querySelector("[data-ref]").click(); await sleep(400);
    const msgs = since(t0, "ui/message"), other = since(t0).filter((r) => ["ui/open-link", "ui/request-display-mode", "ui/download-file"].includes(r.method));
    if (cp.texts.length) { const toast = D().querySelector(".viewer .toast, .toast")?.textContent || "";
      return { ok: msgs.length <= 1 && cp.texts.length === 1 && /레퍼런스로/.test(cp.texts[0]) && /Ctrl\+V/.test(toast) && !other.length, note: `채팅 ${msgs.length} · 복사 ${cp.texts.length}: ${(cp.texts[0] || "").slice(0, 40)}` }; }
    return { ok: msgs.length === 1 && /레퍼런스로/.test(msgs[0].params.content[0].text) && !other.length, note: msgs[0]?.params.content[0].text.slice(0, 60) };
  });
  const LINK_OK = new URLSearchParams(location.search).get("link") === "ok";
  // 폴더 열기 · 전체 길이: 도구를 부를 수 있는 호스트(Codex)는 서버가 바로, 못 부르는 호스트(Claude)는 이 누름에 채팅 부탁 하나(이 PC 링크는 안 씀 — Claude 가 거절)
  const askCase = async (sel, phrase) => {
    const b = D().querySelector(sel); if (!b) return { ok: false, note: `${sel} 단추 없음` };
    const t0 = Date.now(); b.click(); await sleep(500);
    const links = since(t0, "ui/open-link"), msgs = since(t0, "ui/message"), dlf = since(t0, "ui/download-file");
    return { ok: !links.length && msgs.length === 1 && new RegExp(phrase).test(msgs[0].params.content[0].text) && !dlf.length,
      note: `링크 ${links.length} · 채팅 ${msgs.length}: ${msgs[0]?.params.content[0].text.slice(0, 40)}` };
  };
  await test("받기 · 폴더 열기 단추 없음 — 대신 '경로 복사'", async () => ({ ok: !D().querySelector("[data-dl]") && !D().querySelector("[data-folder]") && !!D().querySelector("[data-copypath]"), note: `받기 ${!!D().querySelector("[data-dl]")} · 폴더 열기 ${!!D().querySelector("[data-folder]")} · 경로 복사 ${!!D().querySelector("[data-copypath]")}` }));
  await test("프롬프트 복사 — 되면 '복사됨', 클립보드가 막혀도 예비 방식 또는 프롬프트를 골라 두고 Ctrl+C 안내('복사 안 됨'으로 끝나지 않음)", async () => {
    const id = ev("visibleList().find((t) => t.prompt && !/^\\(/.test(t.prompt))?.id"); if (!id) return { ok: true, note: "프롬프트 있는 테이크 없음 — 건너뜀" };
    ev(`openViewer('${id}')`); await sleep(300);
    const want = ev(`T.find((t) => t.id === '${id}').prompt`);
    let got = null; W().navigator.clipboard.writeText = async (t) => { got = t; };
    D().querySelector("[data-copy]").click(); await sleep(150);
    const okText = D().querySelector("[data-copy]")?.textContent || "";
    W().navigator.clipboard.writeText = async () => { throw new Error("막힘(흉내)"); };
    const ex = W().document.execCommand; W().document.execCommand = () => false;
    D().querySelector("[data-copy]").click(); await sleep(150);
    const failText = D().querySelector("[data-copy]")?.textContent || "", sel = String(W().getSelection()), open = !!D().querySelector("details.pr")?.open;
    W().document.execCommand = ex; await closeViewerIfOpen();
    return { ok: got === want && /복사됨/.test(okText) && /골라 둠/.test(failText) && sel.trim() === String(want).trim() && open && !/복사 안 됨/.test(failText),
      note: `복사됨 ${got === want} · 막혔을 때 "${failText}" · 골라 둔 글 = 프롬프트 ${sel.trim() === String(want).trim()} · 펼침 ${open}` };
  });
  await test("경로 복사 — 누르면 이 파일의 전체 경로가 복사됨(채팅 · 링크 · 도구 안 씀) · 경로가 칸 밖으로 안 나감", async () => {
    if (!D().querySelector(".viewer")) { ev("openViewer(visibleList().find((t) => t.state !== 'running' && t.state !== 'failed').id)"); await sleep(250); }   // 앞 시험이 크게 보기를 닫았어도
    const b = D().querySelector("[data-copypath]"); if (!b) return { ok: false, note: "단추 없음" };
    let copied = null; W().navigator.clipboard.writeText = async (t) => { copied = t; };
    const id = D().querySelector(".viewer")?.dataset.for, want = ev(`T.find((t) => t.id === '${id}').path`);
    const t0 = Date.now(); b.click(); await sleep(300);
    const other = since(t0).filter((r) => ["ui/message", "ui/open-link", "tools/call"].includes(r.method)).length, pth = D().querySelector(".viewer .toast .path"), side = D().querySelector(".v-side");
    const inside = !!pth && rect(pth).right <= rect(side).right + 1;
    return { ok: !!want && copied === want && /^[A-Za-z]:\\|^\//.test(want) && !other && inside, note: `복사 "${String(copied).slice(-40)}" · 다른 요청 ${other} · 칸 안 ${inside}` };
  });
  // 12/2 실제 GPT(폭 736)에서 찾음: 크게 보기 안을 내려서 단추를 누르면 맨 위로 튀어 알림이 안 보임 · 프롬프트가 칸 밖에서 펼쳐짐 · 메모 칸이 아래 띠에 반쯤 가려짐
  await test("크게 보기 안 스크롤 — 아래로 내려 누른 단추(경로 복사)에 맨 위로 안 튐 · 새 알림 · 펼친 프롬프트 · 누른 메모 칸이 칸 안에 다 보임 · 다시 그려도 프롬프트 펼침 그대로(폭 736 · 기본)", async () => {
    const bad = [], seen = [];
    const id = ev("visibleList().find((t) => t.prompt && t.state !== 'running' && t.state !== 'failed')?.id"); if (!id) return { ok: true, note: "프롬프트 있는 테이크 없음 — 건너뜀" };
    W().navigator.clipboard.writeText = async () => {};
    const scOf = (el) => { for (let p = el?.parentElement; p && p !== D().body; p = p.parentElement) { const o = W().getComputedStyle(p).overflowY; if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight + 1) return p; } return null; };   // 화면 코드에 기대지 않고 스스로 찾음(고치기 전 코드에서도 같은 이유로 재게)
    const inBox = (el, sc) => { if (!el) return false; const r = rect(el), a = sc ? rect(sc) : rect(D().querySelector(".ov .viewer")); return r.top >= a.top - 1 && r.bottom <= a.bottom + 1; };
    for (const w of ["736px", ""]) {
      f.style.width = w; await sleep(300); ev("st.prOpen = false"); await closeViewerIfOpen(); ev(`openViewer('${id}')`); await sleep(350);
      const tag = w || "기본";
      let sc = scOf(D().querySelector(".ov .acts"));
      if (sc) { sc.scrollTop = sc.scrollHeight; await sleep(80); }
      const top0 = sc ? sc.scrollTop : 0;
      D().querySelector("[data-copypath]").click(); await sleep(300);
      sc = scOf(D().querySelector(".ov .acts"));
      const top1 = sc ? sc.scrollTop : 0, toast = D().querySelector(".ov .toast");
      if (top0 > 20 && top1 < top0 - 20) bad.push(`${tag}: 경로 복사 뒤 맨 위로 튐 ${Math.round(top0)}→${Math.round(top1)}`);
      if (!inBox(toast, sc)) bad.push(`${tag}: '경로 복사됨' 알림이 칸 밖`);
      if (sc) { sc.scrollTop = 0; await sleep(60); }
      const sum = D().querySelector("details.pr summary"); sum.click(); await sleep(250);
      sc = scOf(D().querySelector(".ov .acts"));
      if (!inBox(D().querySelector("details.pr pre"), sc)) bad.push(`${tag}: 펼친 프롬프트가 칸 밖`);
      ev("render({ keepMedia: true })"); await sleep(150);
      if (!D().querySelector("details.pr")?.open) bad.push(`${tag}: 다시 그리면 프롬프트가 접힘`);
      sc = scOf(D().querySelector(".ov .acts")); if (sc) { sc.scrollTop = sc.scrollHeight; await sleep(60); sc.scrollTop = 0; await sleep(60); }
      const memo = D().querySelector(".ov .memo"); memo.dispatchEvent(new (W().FocusEvent)("focus")); await sleep(200);
      if (!inBox(memo, scOf(D().querySelector(".ov .memo")))) bad.push(`${tag}: 누른 메모 칸이 가려짐`);
      seen.push(`${tag} 스크롤 칸 ${sc ? sc.className : "없음(다 보임)"}`);
    }
    ev("st.prOpen = false; st.toast = ''"); f.style.width = ""; await closeViewerIfOpen();
    return { ok: !bad.length, note: bad.slice(0, 6).join(" | ") || `튐 없음 · 알림 · 프롬프트 · 메모 칸 다 보임 (${seen.join(" · ")})` };
  });
  // 12/8 사용자 "1080p 면 그거 원본으로 보드에서 봐야지" — Claude 는 첫 결과에 원본이 실려 오면 크게 보기가 원본(전체 길이) · '원본' 표시,
  // 안 실린 것(많은 보드)은 '원본으로 보기' 누름 하나에 부탁 하나(→ 에이전트가 그 테이크만 원본으로 다시 띄움). Codex 는 원본을 바로 받으니 단추 없음
  await test("원본 — 실려 왔으면 크게 보기가 원본(전체 길이) · 아니면 '원본으로 보기' 누름 하나에 부탁 하나 · Codex 는 단추 없음", async () => {
    const vid = ev("visibleList().find((t) => t.kind === 'video' && !t.broken && t.state !== 'failed' && t.state !== 'running' && PREVIEWS[t.play])?.id");
    ev(`st.open = '${vid}'; render();`); await sleep(200);
    if (CODEX) return { ok: !D().querySelector("[data-full]"), note: "원본을 바로 받아 재생하는 길이라 단추 없음" };
    const b = D().querySelector("[data-full]"), hi = ev("hiCapable()"), orig = ev(`ORIG.has('${vid}')`);
    if (hi) return { ok: !b, note: "서버가 원본을 줌 — 단추 없음" };
    if (orig) {
      const v = () => D().querySelector(".v-media video[data-detail]");
      await until(() => (v()?.readyState || 0) >= 1, 6000);
      const full = (v()?.duration || 0) > 6.5 || !!D().querySelector(".acts .orig-tag");
      return { ok: !b && !!D().querySelector(".acts .orig-tag") && full, note: `원본 실림 — 단추 없음 · '원본' 표시 · 길이 ${Math.round((v()?.duration || 0) * 10) / 10}초 · 폭 ${v()?.videoWidth || 0}px` };
    }
    if (!b) return { ok: false, note: "원본도 안 실렸는데 '원본으로 보기' 단추 없음" };
    const cp = spyCopy(), t0 = Date.now(); b.click(); await sleep(500);
    const links = since(t0, "ui/open-link"), msgs = since(t0, "ui/message");
    if (cp.texts.length) return { ok: !links.length && msgs.length <= 1 && cp.texts.length === 1 && /원본으로 보여 줘/.test(cp.texts[0] || ""), note: `링크 ${links.length} · 채팅 ${msgs.length} · 복사 "${(cp.texts[0] || "").slice(0, 40)}"` };
    return { ok: !links.length && msgs.length === 1 && /원본으로 보여 줘/.test(msgs[0].params.content[0].text), note: `링크 ${links.length} · 채팅 ${msgs.length}` };
  });
  // 12/8 사용자 "화질이 왜 이래 · 화질 좋게 해 달라고 분명 했었음" — 12/3 가볍게 이후 Claude 크게 보기가 480px 썸네일을 늘려 보였는데 '빈 그림 아님'만 봐서 못 잡았다.
  // 이제 폭까지 본다(시험 작업의 그림은 1280px 넘음): 이미지 1000px 이상 · 영상 600px 이상
  // 원본이 작은 그림도 있으니(12/8 최악 데이터) 큰 그림판(large)을 직접 받아 비교: 크게 보기가 큰 그림판 이상이고, 큰 그림판이 1000px 넘으면 1000px 이상.
  // 큰 그림판을 못 받으면(가볍게에서 Claude 가 board_heavy 를 못 부르던 퇴보) 실패.
  await test("이미지 크게 보기 — 빈 그림 아님 · 화질(폭 1000px 이상, 썸네일을 늘린 것 아님)", async () => {
    const img = ev("visibleList().find((t) => t.kind === 'image' && !t.broken)?.id"); if (!img) return { ok: true, note: "이미지 없음 — 건너뜀" };
    const lg = ev(`T.find((x) => x.id === '${img}')?.large || ''`);
    const lu = lg ? await W().mediaUrl(lg).catch(() => "") : "";
    const ref = new (W().Image)(); if (lu) ref.src = lu; await until(() => ref.complete && ref.naturalWidth > 0, 4000);
    ev(`st.open = '${img}'; render();`); await sleep(600);
    await until(() => (D().querySelector(".v-media img")?.naturalWidth || 0) >= Math.min(1000, ref.naturalWidth || 1000), 4000);
    const el = D().querySelector(".v-media img"); const src = el?.getAttribute("src") || "", nw = el?.naturalWidth || 0;
    return { ok: !!lu && !!src && nw >= ref.naturalWidth && (nw >= 1000 || ref.naturalWidth < 1000), note: `src ${src.slice(0, 24)} · 폭 ${nw}px · 큰 그림판 ${ref.naturalWidth || "못 받음"}px` };
  });
  await test("깨진 파일 — 까만 칸 대신 '파일을 못 읽음'(카드 · 크게 보기)", async () => {
    const id = ev("visibleList().find((t) => t.broken)?.id"); if (!id) return { ok: true, note: "깨진 파일 없음 — 건너뜀" };
    const card = D().querySelector(`[data-open="${id}"] .broken-box`);
    ev(`openViewer('${id}')`); await sleep(300); const view = D().querySelector(".v-media .broken-box");
    const r = { ok: !!card && !!view && /못 읽음/.test(view.textContent), note: `카드 ${!!card} · 크게 보기 ${!!view}` }; await closeViewerIfOpen(); return r;
  });
  await test("영상 크게 보기 — 화질(폭 600px 이상)", async () => {
    const vid = ev("visibleList().find((t) => t.kind === 'video' && !t.broken && t.state !== 'failed' && t.state !== 'running')?.id"); if (!vid) return { ok: true, note: "영상 없음 — 건너뜀" };
    ev(`openViewer('${vid}')`); await sleep(300);
    const w = () => { const v = D().querySelector(".v-media video[data-detail], video[data-detail]"); return v?.videoWidth || 0; };
    await until(() => w() >= 600, 6000);
    const r = { ok: w() >= 600, note: `영상 폭 ${w()}px · 방식 ${ev("MEDIA")}` }; await closeViewerIfOpen(); return r;
  });
  await test("크게 단추 — 누르면 전체화면 요청만(채팅 안 보냄) · 막혀도 기다리라는 말 없음", async () => {
    const b = D().querySelector("[data-vfull]"); if (!b) return { ok: true, note: "크게 단추 없음(호스트가 전체화면 없음)" };
    const t0 = Date.now(); b.click(); await sleep(400);
    const msgs = since(t0, "ui/message"), modes = since(t0, "ui/request-display-mode"), toast = D().querySelector(".toast")?.textContent || "";
    if (modes.length) { D().querySelector("[data-vfull]")?.click(); await sleep(300); }
    if (/초 뒤|기다/.test(toast)) return { ok: false, note: `기다리라는 말: ${toast.slice(0, 60)}` };
    return { ok: !msgs.length && modes.length >= 1, note: `채팅 ${msgs.length} · 크게 요청 ${modes.length}` };
  });
  await closeViewerIfOpen();
  await test("채팅으로 보내기 — 먼저 보낼 글 창(안 보냄 · 고칠 수 있음) → '보내기' 누름 하나에 글 하나(Claude 는 입력칸 · 막히면 같은 누름으로 복사), 다른 요청 안 붙임, 뒤에 '보냄'·'입력칸에 넣음'·'복사함'", async () => {
    const blocked = BLOCKED(), cp = spyCopy(), t0 = Date.now(); D().querySelector("[data-send]").click(); await sleep(300);
    const first = since(t0, "ui/message").length, txt = D().querySelector(".sendp-txt")?.value || "", label = D().querySelector("[data-sendgo]")?.textContent || "";
    if (first || !/^\[검수 \d+회차\]/.test(txt)) return { ok: false, note: `창 없이 바로 보냄 ${first} · 글 "${txt.slice(0, 30)}"` };
    D().querySelector("[data-sendgo]").click(); await sleep(400);
    const closed = !D().querySelector(".sendp");
    const msgs = since(t0, "ui/message"), other = since(t0).filter((r) => ["ui/open-link", "ui/request-display-mode", "ui/download-file", "ui/update-model-context"].includes(r.method));
    const sum = D().querySelector(".foot .sum")?.textContent || "", btn = D().querySelector("[data-send]")?.textContent || "";
    if (cp.texts.length) return { ok: (blocked ? /복사하기/.test(label) && !msgs.length : /보내기/.test(label) && msgs.length === 1) && cp.texts.length === 1 && /^\[검수 \d+회차\]/.test(cp.texts[0]) && !other.length && /복사함/.test(sum) && !/안 보낸/.test(btn) && closed,
      note: `단추 "${label}" · 넣어 봄 ${msgs.length}${msgs.length ? "(막힘)" : ""} · 복사 ${cp.texts.length} · ${sum.trim().slice(-24)} · 창 닫힘 ${closed}` };
    return { ok: msgs.length === 1 && /^\[검수 \d+회차\]/.test(msgs[0].params.content[0].text) && !other.length && /보냄|입력칸에 넣음/.test(sum) && !/안 보낸/.test(btn) && closed, note: `창 먼저 · ${msgs[0]?.params.content[0].text.slice(0, 50)}… · ${sum.trim()} · 창 닫힘 ${closed}` };
  });
  // ---- GPT QA 12/2 ----
  const pickNew = async (q = "ok") => { const p = [...D().querySelectorAll(".panel")].find((x) => x.dataset.state === "new" && x.querySelector(`[data-q="${q}"]`)); if (!p) return null; const b = p.querySelector(`[data-q="${q}"]`), id = b.dataset.id; b.click(); await sleep(150); return id; };
  await test("보내기 연타 — 응답 전에 두 번 눌러도 글은 하나(보내는 중엔 단추 꺼짐 · 막힌 보드는 복사 하나)", async () => {
    await pickNew("ok");
    D().querySelector("[data-send]").click(); await sleep(200);
    const cp = spyCopy(), t0 = Date.now(), b = D().querySelector("[data-sendgo]"); b.click(); const off = b.disabled; b.click(); await sleep(500);
    const n = Math.max(cp.texts.length, since(t0, "ui/message").length);
    if (D().querySelector(".sendp")) D().querySelector("[data-sendx]").click();
    return { ok: n === 1 && off, note: `${cp.texts.length ? "복사" : "채팅"} ${n} · 누른 뒤 단추 꺼짐 ${off}` };
  });
  await test("보낼 글 창에서 OK 를 KEEP 으로 고쳐 보내면 카드도 KEEP · 메모 · '안 보낸' 없음", async () => {
    const id = await pickNew("ok"); if (!id) return { ok: true, note: "고를 카드 없음 — 건너뜀" };
    D().querySelector("[data-send]").click(); await sleep(200);
    const take = ev(`(() => { const t = T.find((x) => x.id === '${id}'); return t.scene + ' ' + t.cut + ' ' + t.take; })()`), ta = D().querySelector(".sendp-txt");
    ta.value = ta.value.split("\n").map((l) => l.startsWith(take + " · ") ? `${take} · KEEP — QA 고침` : l).join("\n"); ta.dispatchEvent(new (W().Event)("input", { bubbles: true }));
    const cp = spyCopy(), t0 = Date.now(); D().querySelector("[data-sendgo]").click(); await sleep(500);
    const sent = (cp.texts[0] ?? since(t0, "ui/message")[0]?.params.content[0].text) || "", stt = ev(`T.find((x) => x.id === '${id}').state`), memo = ev(`T.find((x) => x.id === '${id}').memo`), btn = D().querySelector("[data-send]")?.textContent || "";
    return { ok: /KEEP — QA 고침/.test(sent) && stt === "hold" && memo === "QA 고침" && !/안 보낸/.test(btn), note: `보낸 글에 KEEP ${/KEEP — QA 고침/.test(sent)} · 카드 ${stt} · 메모 "${memo}" · "${btn.trim()}"` };
  });
  await test("카드를 본 뒤 보내기 단추에 초점 두고 Enter — 크게 보기가 열리지 않음", async () => {
    const card = D().querySelector(".thumb"); card.focus(); await sleep(50);
    const b = D().querySelector("[data-send]"); b.focus();
    b.dispatchEvent(new (W().KeyboardEvent)("keydown", { key: "Enter", bubbles: true })); await sleep(200);
    const opened = !!D().querySelector(".viewer"); await closeViewerIfOpen();
    return { ok: !opened, note: `크게 보기 열림 ${opened}` };
  });
  await test("거르기를 누르면 초점이 그 단추에 남음 · 단추에 수", async () => {
    D().querySelector('.tools [data-kind="video"]').click(); await sleep(150);
    const a = D().activeElement, on = a?.dataset?.kind === "video" && a.closest(".tools"), label = D().querySelector('.tools [data-kind="image"]')?.textContent || "";
    D().querySelector('.tools [data-kind="all"]').click(); await sleep(150);
    return { ok: !!on && /이미지 \d+/.test(label), note: `초점 ${a?.dataset?.kind || a?.tagName} · "${label.trim()}"` };
  });
  await test("보낼 글 창 — 열면 글 칸에 초점 · Tab 은 창 안에서만 · Esc 는 보내기 단추로", async () => {
    if (!ev("toSend().length")) await pickNew("ok");
    D().querySelector("[data-send]").click(); await sleep(200);
    const first = D().activeElement?.classList.contains("sendp-txt"), name = D().querySelector(".sendp-txt")?.getAttribute("aria-label") || "";
    let inside = true; for (let i = 0; i < 4; i++) { key("Tab"); await sleep(30); inside = inside && !!D().activeElement?.closest(".sendp"); }
    key("Escape"); await sleep(150);
    const back = D().activeElement?.matches("[data-send]"), closed = !D().querySelector(".sendp");
    return { ok: first && inside && back && closed && !!name, note: `처음 글 칸 ${first} · Tab 창 안 ${inside} · 닫힘 ${closed} · 돌아온 곳 보내기 ${back} · 이름 "${name.slice(0, 14)}"` };
  });
  await test("빈 거르기 — '영상 0개' + 이미지 보기 단추 · 보낼 것 없으면 보내기 꺼짐 · 아래 합계는 '전체'", async () => {
    const keep = ev("JSON.stringify({ k: T.map((t) => t.kind), s: T.map((t) => [t.state, t.memo || '']), lastSent })");
    ev("T.forEach((t) => (t.kind = 'image')); st.kind = 'video'; render();"); await sleep(100);
    const txt = D().querySelector(".loading.empty")?.textContent || "", sum = D().querySelector(".foot .sum")?.textContent || "", go = D().querySelector('.loading.empty [data-kind="image"]');
    go?.click(); await sleep(100); const back = ev("st.kind");
    ev("T.forEach((t) => { if (['ok','hold','redo'].includes(t.state)) t.state = t.saved || 'new'; t.memo = ''; }); T.forEach((t) => { if (t.state !== 'new' && t.state === (t.saved || 'new')) {} }); render();"); await sleep(100);
    const none = ev("toSend().length"), off = D().querySelector("[data-send]")?.disabled;
    ev(`(() => { const k = ${keep}; T.forEach((t, i) => { t.kind = k.k[i]; [t.state, t.memo] = k.s[i]; }); lastSent = k.lastSent; st.kind = 'all'; render(); })()`); await sleep(100);
    return { ok: /영상 0개/.test(txt) && !!go && back === "image" && /^전체 OK/.test(sum.trim()) && (none > 0 || off === true), note: `"${txt.trim()}" · 이미지 보기 → ${back} · 합계 "${sum.trim().slice(0, 14)}" · 보낼 것 ${none} · 단추 꺼짐 ${off}` };
  });
  await test("안 고르고 메모만 적은 테이크는 '메모' 줄로 실림 · 안 고르고 메모도 없는 건 안 실림", async () => {
    const id = ev("T.find((t) => t.state === 'new')?.id"); if (!id) return { ok: true, note: "안 고른 테이크 없음 — 건너뜀" };
    ev(`(() => { const t = T.find((x) => x.id === '${id}'); t.memo = 'QA 메모만'; })()`);
    const lines = ev("toSend().map(sendLine)"), quiet = ev("T.filter((t) => t.state === 'new' && !String(t.memo || '').trim()).length");
    ev(`(() => { const t = T.find((x) => x.id === '${id}'); t.memo = ''; })()`);
    const memoLine = lines.find((l) => / · 메모 — QA 메모만$/.test(l));
    return { ok: !!memoLine && lines.length === ev("toSend().length") + 1 && quiet > 0, note: `${memoLine || "메모 줄 없음"} · 실린 줄 ${lines.length}` };
  });
  await test("'안 보낸' 수 — 하나 고르면 1(두 배로 안 셈) · 이미 그 상태로 반영된 건 안 셈", async () => {
    const keep = ev("JSON.stringify({ T: T.map((t) => [t.state, t.saved, t.memo]), lastSent })");
    ev("for (const t of T) { t.state = t.saved = 'new'; t.memo = ''; } lastSent = ''; T[0].state = 'ok';");
    const one = ev("unsentCount()");
    ev("T[0].saved = 'ok';"); const zero = ev("unsentCount()"), lines = ev("toSend().length");
    ev(`(() => { const k = ${keep}; T.forEach((t, i) => { [t.state, t.saved, t.memo] = k.T[i]; }); lastSent = k.lastSent; })()`);
    return { ok: one === 1 && zero === 0 && lines === 0, note: `하나 고름 ${one} · 이미 반영된 OK ${zero} · 보낼 줄 ${lines}` };
  });
  const CLAUDE_HOST = /claude/i.test(ev("diag.host") || "");
  await test("막히면 같은 누름으로 글을 복사 · '채팅창에 Ctrl+V' 안내 · 다른 누름으로 다시 안 보냄 · 기다리라는 말 없음", async () => {
    const p = [...D().querySelectorAll(".panel")].find((x) => x.dataset.state === "new" && x.querySelector('[data-q="redo"]'));
    p.querySelector('[data-q="redo"]').click(); await sleep(150);
    D().dispatchEvent(new (W().KeyboardEvent)("keydown", { key: "a", bubbles: true }));   // 메모를 막 친 것처럼 — 그래도 기다리지 않음
    let copied = null; W().navigator.clipboard.writeText = async (t) => { copied = t; };   // 복사 엿보기(이 시험만)
    D().querySelector("[data-send]").click(); await sleep(200);
    const blocked = BLOCKED(); window.__rejectNext = !blocked; const t0 = Date.now();
    D().querySelector("[data-sendgo]").click(); await sleep(400);
    const tried = since(t0, "ui/message").length, toast = D().querySelector(".toast")?.textContent || "", closed = !D().querySelector(".sendp");
    D().querySelector(".title").click(); await sleep(300); D().querySelector(".title").click(); await sleep(300);
    const flood = since(t0, "ui/message").length;
    let again = "", tried2 = 0;
    if (CLAUDE_HOST) {   // Claude 는 한 번 막히면 이 보드에선 넣어 보지 않고 바로 복사 · 단추 이름 '복사하기'
      copied = null; D().querySelector("[data-send]").click(); await sleep(200);
      again = D().querySelector("[data-sendgo]")?.textContent || ""; const t1 = Date.now();
      D().querySelector("[data-sendgo]").click(); await sleep(400); tried2 = since(t1, "ui/message").length;
      ev("msgBlocked = false");
    }
    const okClaude = !CLAUDE_HOST || (/복사하기/.test(again) && tried2 === 0 && /^\[검수 \d+회차\]/.test(copied || ""));
    return { ok: tried === (blocked ? 0 : 1) && flood === tried && closed && /Ctrl\+V/.test(toast) && !/초 뒤|잠깐만요|기다/.test(toast) && okClaude && (CLAUDE_HOST || /^\[검수 \d+회차\]/.test(copied || "")),
      note: `넣어 봄 ${tried} · 다른 누름으로 다시 보낸 것 ${flood - 1} · 창 닫힘 ${closed} · "${toast.trim().slice(0, 36)}…"${CLAUDE_HOST ? ` · 다음엔 '${again}' · 넣어 봄 ${tried2}` : ""}` };
  });
  await test("다시 열어도(새 도구 호출) 고른 것 · 메모 · '보냄' 유지", async () => {
    const before = ev("JSON.stringify(T.filter((t) => ['ok','hold','redo'].includes(t.state)).map((t) => [t.id, t.state, t.memo || '']))");
    f.src = f.src; await sleep(300); await until(() => W().__appReady && D().querySelectorAll(".panel").length > 0, 8000); await sleep(200);
    const after = ev("JSON.stringify(T.filter((t) => ['ok','hold','redo'].includes(t.state)).map((t) => [t.id, t.state, t.memo || '']))");
    const b = JSON.parse(before), a = JSON.parse(after), diff = [...b.filter((x) => !a.some((y) => JSON.stringify(y) === JSON.stringify(x))).map((x) => `-${x.join("/")}`), ...a.filter((x) => !b.some((y) => JSON.stringify(y) === JSON.stringify(x))).map((x) => `+${x.join("/")}`)];
    return { ok: before === after, note: `고른 것 ${a.length}개${diff.length ? ` · 다름 ${diff.join(" ")}` : ""}` };
  });
  if (CODEX) await test("새로 확인(폴링) — 리소스로 조용히 확인함(7초 동안 1번 이상)", async () => {
    const t0 = Date.now(); await sleep(7000); const n = since(t0, "resources/read").filter((r) => r.params.uri === "freewill://board/state").length;
    return { ok: n >= 1, note: `확인 ${n}번` };
  });
  // 12/3 — 실제 Claude 는 기능 목록에 serverTools 가 없어도 앱 도구를 부를 수 있다(real=1 · tools=1). 그땐 도구로 새로 확인해야 '만드는 중'이 안 멈춘다
  else if (APPTOOLS) await test("새로 확인(폴링) — 기능 목록에 serverTools 가 없어도 앱 도구(board_data)로 확인함(7초 동안 1번 이상)", async () => {
    const t0 = Date.now(); await sleep(7000); const n = since(t0, "tools/call").filter((r) => r.params?.name === "board_data").length;
    return { ok: n >= 1, note: `확인 ${n}번` };
  });
  // 도구도 막힌 호스트 — 보드는 한 번 불러 보고 막히면 멈춘다(그 한 번은 폴링이 아님)
  else await test("이 PC 막힌 호스트에서 새로 확인(폴링) 안 함 — 도구가 막히면 한 번 불러 보고 멈춤(7초 동안 요청 ≤1 · 멈춤)", async () => {
    const t0 = Date.now(); await sleep(7000); const n = since(t0, "resources/read").length + since(t0, "tools/call").filter((r) => r.params?.name !== "board_heavy").length;   // 미리보기 받기(한 번씩)는 폴링이 아님
    const stopped = ev("diag.toolPoll") === false;
    return { ok: n <= 1 && stopped, note: `요청 ${n} · ${stopped ? "멈춤" : "계속 확인함"}` };
  });
  await test("버그 제보 — 열어도 보드 높이 그대로(창이 보드 안) · 기록 · 로그 복사, 바깥 요청 없음 · Esc 로 닫으면 스크롤 · 연 카드 그대로", async () => {
    await closeViewerIfOpen(); await sleep(150);
    const app = () => D().getElementById("app"), h0 = app().offsetHeight, y0 = W().scrollY, t0 = Date.now();
    const b = D().querySelector("[data-log]"); if (!b) return { ok: false, note: "버그 제보 단추 없음" };
    b.click(); await sleep(250);
    const p = D().querySelector(".logp"), txt = p?.querySelector(".logp-txt")?.textContent || "", hOpen = app().offsetHeight, inside = p ? p.offsetTop >= 0 && p.offsetTop + p.offsetHeight <= app().offsetHeight + 1 : false;
    D().querySelector("[data-logcopy]")?.click(); await sleep(350);
    const msg = D().querySelector(".logp .toast")?.textContent || "";
    const ext = since(t0, "ui/message").length + since(t0, "ui/open-link").length + since(t0, "ui/request-display-mode").length + since(t0, "tools/call").length;
    const s0 = ev("JSON.stringify(T.map((t) => t.state))"); key("1"); key("3"); await sleep(120); const keyIgnored = s0 === ev("JSON.stringify(T.map((t) => t.state))");
    key("Escape"); await sleep(300);
    const gone = !D().querySelector(".logp,.logbg"), h1 = app().offsetHeight, y1 = W().scrollY;
    // 크게 보기를 연 채로 열고 닫아도 크게 보기는 그대로
    const first = ev("visibleList()[0]?.id"); ev(`openViewer('${first}', document.querySelector('.thumb'))`); await sleep(300);
    ev("openLog()"); await sleep(200); key("Escape"); await sleep(250);
    const viewerKept = !!D().querySelector(".viewer") && ev("st.open") === first && !D().querySelector(".logp");
    await closeViewerIfOpen();
    return { ok: !!p && /판 \w+/.test(txt) && /최근 기록/.test(txt) && /복사/.test(msg) && ext === 0 && keyIgnored && gone && hOpen === h0 && inside && Math.abs(h1 - h0) <= 2 && y1 === y0 && viewerKept,
      note: `창 ${!!p} · 기록 ${txt.split("\n").length}줄 · "${msg.trim().slice(0, 24)}" · 바깥 요청 ${ext} · 닫힘 ${gone} · 높이 ${h0}→열림 ${hOpen}→${h1} · 창이 보드 안 ${inside} · 스크롤 ${y0}→${y1} · 크게 보기 유지 ${viewerKept}` };
  });
  await test("판 정보(12/2 · 12/3 쉬운 말) — 누르기 전엔 안 보임 · 누르면 보드 · 앱 · 문의할 때 · 보드 높이 그대로 · 복사 · Esc 로 닫히면 단추로 초점 · 바깥 요청 없음", async () => {
    await closeViewerIfOpen();
    const before = !D().querySelector(".verp"), b = D().querySelector("[data-ver]"); if (!b) return { ok: false, note: "판 정보 단추 없음" };
    const h0 = H(), t0 = Date.now(); b.click(); await sleep(250);
    const p = D().querySelector(".verp"), txt = p?.innerText || "", h1 = H();
    const has = /보드/.test(txt) && /앱/.test(txt) && /문의할 때/.test(txt) && /단계 [0-9]/.test(txt);
    let copied = null; W().navigator.clipboard.writeText = async (t) => { copied = t; };
    D().querySelector("[data-vercopy]").click(); await sleep(200);
    const other = since(t0).filter((r) => ["ui/message", "ui/open-link", "tools/call", "ui/request-display-mode"].includes(r.method)).length;
    key("Escape"); await sleep(200);
    const closed = !D().querySelector(".verp"), focus = !!D().activeElement?.hasAttribute?.("data-ver");
    return { ok: before && !!p && has && h0 === h1 && /보드: /.test(copied || "") && !other && closed && focus,
      note: `처음 안 보임 ${before} · 보임 ${!!p} · 내용 ${has} · 높이 ${h0}→${h1} · 복사 "${(copied || "").split(String.fromCharCode(10))[1] || "없음"}" · 바깥 요청 ${other} · 닫힘 ${closed} · 초점 ${focus}` };
  });
  await test("크기 알림 = 실제 높이", async () => { await sleep(300); const last = window.__sizes.at(-1), h = H(); return { ok: Math.abs(last - h) <= 4, note: `알림 ${last} · 실제 ${h}` }; });
  await test("틀 높이 고정 — 거르기 · 보기 · 볼 것만 · 고르기 · 크게 보기 · 보낼 글 창 · 버그 제보에서 보드 높이 · 알린 높이 그대로(가운데만 스크롤)", async () => {
    const app = () => D().getElementById("app"), h0 = Math.round(rect(app()).height), sent0 = window.__sizes.at(-1), hs = [];
    const step = async (name, fn) => { await fn(); await sleep(200); hs.push([name, Math.round(rect(app()).height)]); };
    await step("영상만", () => D().querySelector('.tools [data-kind="video"]').click());
    await step("이미지만", () => D().querySelector('.tools [data-kind="image"]').click());
    await step("전체", () => D().querySelector('.tools [data-kind="all"]').click());
    await step("시간순", () => D().querySelector('.tools [data-layout="time"]').click());
    await step("스토리보드", () => D().querySelector('.tools [data-layout="board"]').click());
    await step("볼 것만", () => D().querySelector(".tools [data-todo]").click());
    await step("볼 것만 끔", () => D().querySelector(".tools [data-todo]").click());
    await step("크게 보기", () => D().querySelector(".thumb").click());
    await step("다음", () => D().querySelector('[data-nav="1"]')?.click());
    await step("닫기", () => key("Escape"));
    if (ev("toSend().length")) { await step("보낼 글 창", () => D().querySelector("[data-send]").click()); await step("창 닫기", () => key("Escape")); }
    await step("버그 제보", () => D().querySelector("[data-log]").click()); await step("제보 닫기", () => key("Escape"));
    const moved = hs.filter(([, h]) => Math.abs(h - h0) > 1), sentAfter = window.__sizes.at(-1), sc = D().getElementById("scroll");
    return { ok: !moved.length && sentAfter === sent0 && !!sc && W().getComputedStyle(sc).overflowY === "auto", note: `높이 ${h0} · 바뀐 것 ${moved.map(([n, h]) => `${n} ${h}`).join(", ") || "없음"} · 알린 높이 ${sent0}→${sentAfter} · 가운데 스크롤 ${sc ? `${sc.scrollHeight}/${sc.clientHeight}` : "없음"}` };
  });
  await test("옆 패널(호스트가 '전체 화면' 신호 없이 큰 칸을 줌) — 보드가 그 칸을 꽉 채우고 보내기 줄은 바닥 · 칸이 다시 작아지면 채팅 안 모양으로", async () => {
    const app = () => D().getElementById("app"), h0 = Math.round(rect(app()).height);
    document.body.classList.add("full"); f.style.height = "1000px"; await sleep(150); ev("render({ keepMedia: true })"); await sleep(250);
    const big = Math.round(rect(app()).height), footGap = Math.round(1000 - rect(D().querySelector(".foot")).bottom), sent = window.__sizes.at(-1);
    document.body.classList.remove("full"); f.style.height = ""; await sleep(150); ev("render({ keepMedia: true })"); await sleep(250);
    await until(() => window.__sizes.at(-1) === ev("frameH"), 1500); await sleep(200);
    const back = Math.round(rect(app()).height), fh = ev("frameH");   // 알리는 높이는 늘 채팅 안 높이(꽉 채운 동안에도) — 되먹임으로 커진 채 굳지 않게
    return { ok: Math.abs(big - 1000) <= 2 && footGap <= 24 && window.__sizes.at(-1) === fh && back === fh, note: `채팅 안 ${h0} → 큰 칸 ${big}(보내기 줄 바닥까지 ${footGap}px · 그동안 알린 높이 ${sent}) → 다시 ${back}(알린 높이 ${window.__sizes.at(-1)} = 채팅 안 높이 ${fh})` };
  });
  await test("카드 모양이 고름(테이크 수와 상관없이 같은 높이 · 이름표 한 줄) · 크게 보기 썸네일 줄의 고른 칸 테두리 안 잘림", async () => {
    const hs = [...D().querySelectorAll(".grid > .panel")].map((p) => { const t = rect(p.querySelector(".thumb")), c = p.querySelector(".chips"); return Math.round((c ? rect(c).bottom : t.bottom) - t.top); });
    const even = hs.length && Math.max(...hs) - Math.min(...hs) <= 1, oneLine = [...D().querySelectorAll(".chips")].every((r) => r.scrollWidth <= r.clientWidth + 1 || !!r.querySelector(".more"));
    const id = ev("visibleList().find((t) => t.state !== 'running' && t.state !== 'failed').id"); ev(`openViewer('${id}')`); await sleep(300);
    const s = D().querySelector(".v-strip"), on = D().querySelector(".v-th.on"); let ring = false;
    if (s && on) { const sr = rect(s), or = rect(on); ring = or.top - 2 >= sr.top - 0.5 && (s.scrollLeft > 0 || or.left - 2 >= sr.left - 0.5); }
    await closeViewerIfOpen();
    return { ok: even && oneLine && ring, note: `카드 겉높이 ${[...new Set(hs)].join("/")} · 이름표 한 줄 ${oneLine} · 고른 칸 테두리 ${ring ? "안 잘림" : "잘림"}` };
  });
  await test("전체 화면(옆 패널) — 크기가 바뀌어도 틀 = 창 높이 · 보내기 줄 · 썸네일 줄은 바닥에 붙고 그림이 가운데를 채움 · 가로 넘침 없음", async () => {
    if (!(await goBig())) return { ok: true, note: "이 호스트는 전체 화면을 안 줌 — 건너뜀" };
    const bad = [], seen = [];
    for (const [w, h] of [[500, 1000], [380, 700], [1200, 800]]) {
      f.style.width = w + "px"; f.style.height = h + "px"; await sleep(400);
      const app = rect(D().getElementById("app")), foot = rect(D().querySelector(".foot"));
      ev("openViewer(visibleList().find((t) => t.state !== 'running' && t.state !== 'failed').id)"); await sleep(400);
      const m = rect(D().querySelector(".v-media")), strip = rect(D().querySelector(".v-strip")), side = rect(D().querySelector(".v-side"));
      const over = D().documentElement.scrollWidth > D().documentElement.clientWidth + 1;
      seen.push(`${w}×${h}: 틀 ${Math.round(app.height)} · 그림 ${Math.round(m.height)} · 빈 곳 ${Math.round(strip.top - side.bottom)}`);
      if (Math.abs(app.height - h) > 2 || h - foot.bottom > 24 || h - strip.bottom > 24 || strip.top - side.bottom > 40 || m.height < 160 || over) bad.push(w + "×" + h);
      await closeViewerIfOpen();
    }
    f.style.width = ""; f.style.height = ""; D().querySelector(".hd [data-display]")?.click(); await sleep(600);
    return { ok: !bad.length && ev("st.display") !== "fullscreen", note: `${seen.join(" / ")}${bad.length ? ` · 어긋남 ${bad.join(", ")}` : ""}` };
  });
  await test("모든 단추 · 입력칸 — 초점을 주면 테두리가 보이고 어디서도 잘리지 않음(보드 · 크게 보기 · 보낼 글 창 · 버그 제보 · 폭 320 · 720 · 전체 화면)", async () => {
    const bad = [];
    const look = async (tag) => {
      for (const p of focusProblems()) bad.push(`${tag}: ${p}`);
      ev("openViewer(visibleList().find((t) => t.kind === 'image').id)"); await sleep(300); for (const p of focusProblems()) bad.push(`${tag} 크게(이미지): ${p}`);
      ev("openViewer(visibleList().find((t) => t.kind === 'video' && !t.broken && t.state !== 'failed' && t.state !== 'running').id)"); await sleep(300); for (const p of focusProblems()) bad.push(`${tag} 크게(영상): ${p}`);
      await closeViewerIfOpen();
      if (!ev("toSend().length")) ev("T.find((t) => t.state === 'new' && t.kind === 'image') && (T.find((t) => t.state === 'new').state = 'ok'); render();");
      D().querySelector("[data-send]")?.click(); await sleep(250); for (const p of focusProblems()) bad.push(`${tag} 보낼 글: ${p}`); key("Escape"); await sleep(150);
      D().querySelector("[data-log]")?.click(); await sleep(250); for (const p of focusProblems()) bad.push(`${tag} 버그 제보: ${p}`); key("Escape"); await sleep(150);
    };
    for (const w of [720, 320]) { f.style.width = w + "px"; await sleep(300); await look(`폭 ${w}`); }
    f.style.width = "";
    if (await goBig()) { f.style.width = "500px"; f.style.height = "1000px"; await sleep(300); await look("전체 500×1000"); f.style.width = ""; f.style.height = ""; D().querySelector(".hd [data-display]")?.click(); await sleep(600); }
    return { ok: !bad.length, note: bad.slice(0, 10).join(" | ") || "모든 단추 · 입력칸 초점 테두리 보임 · 잘림 없음" };
  });
  await test("아주 작은 크기(폭 240)부터 4K 전체 화면까지 — 다 보이고 안 깨짐(가로 넘침 · 밖으로 나간 단추 · 풍선말 없는 잘린 글 · 카드 표시 겹침 없음)", async () => {
    const bad = [];
    const look = async (tag) => {
      for (const p of layoutProblems()) bad.push(`${tag}: ${p}`);
      ev("openViewer(visibleList().find((t) => t.state !== 'running' && t.state !== 'failed').id)"); await sleep(300);
      for (const p of layoutProblems()) bad.push(`${tag} 크게: ${p}`);
      await closeViewerIfOpen();
    };
    for (const w of [240, 280, 320, 375, 480, 768, 1024, 1440]) { f.style.width = w + "px"; await sleep(300); await look(`채팅 안 ${w}`); }
    f.style.width = ""; await sleep(200);
    let big = "";
    if (await goBig()) {
      {
        for (const [w, h] of [[240, 360], [375, 667], [768, 1024], [1440, 900], [2560, 1440], [3840, 2160]]) { f.style.width = w + "px"; f.style.height = h + "px"; await sleep(350); await look(`전체 ${w}×${h}`); }
        const card = rect(D().querySelector(".grid .thumb")); big = ` · 4K 카드 폭 ${Math.round(card.width)}`; if (card.width < 240) bad.push(`4K 카드가 작음 ${Math.round(card.width)}`);
        f.style.width = ""; f.style.height = ""; D().querySelector(".hd [data-display]")?.click(); await sleep(600);
      } }
    return { ok: !bad.length, note: (bad.slice(0, 8).join(" | ") || "채팅 안 240~1440 · 전체 화면 240×360~3840×2160 모두 이상 없음") + big };
  });
  const tick = (n = 6) => new Promise((r) => { let k = 0; const c = new MessageChannel(); c.port1.onmessage = () => (++k >= n ? r() : c.port2.postMessage(0)); c.port2.postMessage(0); });   // 숨은 창에서도 안 느려지는 짧은 기다림
  await test("모든 단추 전수 — 상태마다 보이는 단추를 하나씩 눌러: 반응 없는 단추 0 · 오류 0 · '안 됨'만 알리는 단추 0", async () => {
    const rows = [], bad = [];
    const keyOf = (el) => [...el.attributes].filter((a) => a.name.startsWith("data-") || a.name === "aria-label").map((a) => a.value ? `${a.name}=${a.value}` : a.name).join(" ") + " 「" + (el.getAttribute("aria-label") || el.textContent).trim().replace(/\s+/g, " ").slice(0, 16) + "」";
    const snap = () => ({ html: D().getElementById("app").innerHTML.length + ":" + D().getElementById("app").innerHTML.slice(0, 2000).length, st: ev("JSON.stringify({ o: st.open, k: st.kind, v: st.view, t: st.todo, l: st.log, s: st.sendOpen, vr: st.ver, toast: st.toast, d: st.display, a: st.arrivals.length, T: T.map((t) => t.state + (t.memo || '')).join() })"), reqs: window.__reqs.length, focus: D().activeElement?.outerHTML.slice(0, 60), copied: window.__copied, errs: window.__errors.length, sel: String(W().getSelection()) });
    const reset = async () => { ev("st.open = null; st.log = false; st.sendOpen = false; st.ver = false; st.toast = ''; st.kind = 'all'; st.todo = false; st.arrivals = []; render();"); await tick(); };
    W().navigator.clipboard.writeText = async (t) => { window.__copied = (window.__copied || 0) + 1; };
    const states = {
      "보드": async () => { await reset(); },
      "크게(이미지)": async () => { await reset(); ev("openViewer(visibleList().find((t) => t.kind === 'image').id)"); await tick(10); },
      "크게(영상)": async () => { await reset(); ev("openViewer(visibleList().find((t) => t.kind === 'video' && !t.broken && t.state !== 'failed' && t.state !== 'running').id)"); await tick(10); },
      "보낼 글": async () => { await reset(); if (!ev("toSend().length")) { ev("T.find((t) => t.state === 'new').state = 'ok'; render();"); await tick(); } D().querySelector("[data-send]").click(); await tick(10); },
      "버그 제보": async () => { await reset(); D().querySelector("[data-log]").click(); await tick(10); },
      "판 정보": async () => { await reset(); D().querySelector("[data-ver]").click(); await tick(10); },
      "새로 도착": async () => { await reset(); ev("st.arrivals = [T.find((t) => t.state !== 'running' && t.state !== 'failed').id]; render();"); await tick(8); },
      "빈 거르기": async () => { await reset(); ev("st.todo = true; T.forEach((t) => { t._s = t.state; t.state = 'ok'; }); render();"); await tick(8); },
    };
    const keepT = ev("JSON.stringify(T.map((t) => [t.state, t.memo || '']))");
    for (const [name, setup] of Object.entries(states)) {
      await setup();
      const keys = [...new Set([...D().querySelectorAll("#app button, #app [role=button], #app .thumb[tabindex]")].filter((el) => !el.disabled && el.offsetParent && rect(el).width && !el.closest("[inert]") && el.getAttribute("aria-current") !== "true").map(keyOf))];
      for (const k of keys) {
        await setup();
        const el = [...D().querySelectorAll("#app button, #app [role=button], #app .thumb[tabindex]")].find((x) => keyOf(x) === k && !x.disabled && x.offsetParent && !x.closest("[inert]")); if (!el) continue;   // 가려져 막힌 단추(inert)는 사람도 못 누름 — 빼고
        const a = snap(); el.click(); await tick(12); const b = snap();
        const changed = a.html !== b.html || a.st !== b.st || a.reqs !== b.reqs || a.focus !== b.focus || a.copied !== b.copied || a.sel !== b.sel;
        const toast = (D().querySelector(".toast, .sendp .toast, .logp .toast")?.textContent || "").trim();
        const failOnly = /막혔|막힘|못 받|못 씀|실패|안 됨|안 받아|refused|거절/.test(toast) && !/복사해 뒀어요|붙여넣기|골라 두었|골라 둠|보드 안에서 크게/.test(toast);
        const err = b.errs > a.errs;
        const reqs = window.__reqs.slice(a.reqs).map((r) => r.method + (r.params?.name ? ":" + r.params.name : "")).join(",");
        rows.push({ 상태: name, 단추: k, 반응: changed, 요청: reqs, 알림: toast.slice(0, 50), 오류: err });
        if (!changed || err || failOnly) bad.push(`${name} ${k}${!changed ? " — 반응 없음" : ""}${err ? " — 오류 " + window.__errors.at(-1) : ""}${failOnly ? " — 실패만 알림: " + toast.slice(0, 40) : ""}`);
      }
    }
    ev(`(() => { const k = ${keepT}; T.forEach((t, i) => { [t.state, t.memo] = k[i]; delete t._s; }); })()`); await reset();
    window.__sweep = rows;
    return { ok: !bad.length, note: `단추 ${rows.length}번 눌러 봄${bad.length ? " · 문제 " + bad.length + ": " + bad.slice(0, 8).join(" | ") : " · 모두 반응 · 오류 0"}` };
  });
  await test("폭 380 · 900 — 가로 넘침 없음, 열 수 맞음", async () => {
    const cols = () => new Set([...D().querySelectorAll(".panel")].map((p) => Math.round(rect(p).left))).size;
    f.style.width = "380px"; await sleep(300); const o380 = D().documentElement.scrollWidth <= D().documentElement.clientWidth + 1, c380 = cols();
    const sm = D().querySelector(".foot .sum"), cut380 = sm ? sm.scrollWidth > sm.clientWidth + 1 : false;
    f.style.width = "900px"; await sleep(300); const o900 = D().documentElement.scrollWidth <= D().documentElement.clientWidth + 1, c900 = cols();
    f.style.width = ""; await sleep(200);
    return { ok: o380 && o900 && c380 <= 2 && c900 >= 3 && !cut380, note: `380: 넘침 ${!o380} · ${c380}열 · 합계 잘림 ${cut380} / 900: 넘침 ${!o900} · ${c900}열` };
  });
  await test("콘솔 오류 0", async () => ({ ok: window.__errors.length === 0, note: window.__errors.slice(0, 3).join(" | ") || "0" }));
  draw(true);
  window.__qa = results;
  try { await fetch("/api/qa", { method: "POST", body: JSON.stringify({ at: new Date().toISOString(), pass: results.filter((r) => r.ok).length, total: results.length, results }) }); } catch {}
})();
