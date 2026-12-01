/* CMLI Pop Quiz – offline, no dependencies. */
(function () {
  "use strict";

  const LO_NAMES = {
    "1A": "Professionalism & ethics", "1B": "LI Code of Practice & Charter", "1C": "Wider landscape context (ELC)",
    "1D": "Working with other professionals", "1E": "Developing & maintaining competence",
    "2A": "Practice law: employment, PII, IP, data", "2B": "Legal liabilities & duties", "2C": "Health & safety",
    "2D": "Promoting services & winning work", "2E": "Selection, appointment & fees", "2F": "Quality & management",
    "3A": "Legislation, planning & policy", "3B": "Client requirements", "3C": "Stakeholders & engagement",
    "3D": "Assessing significance & context", "3E": "Recording & reporting findings",
    "4A": "Technical docs, insurance & budgets", "4B": "Tendering & sub-contractors", "4C": "Forms of contract & contract roles",
    "4D": "Monitoring & controlling projects", "4E": "Completion & handover",
    "5A": "Options & strategies", "6A": "Keeping informed", "6B": "Keeping up to date", "6C": "Reflective practice", "6D": "Developing others",
  };
  const LO_ORDER = Object.keys(LO_NAMES);
  const LO_GROUPS = [
    ["1 Professional judgement, ethics & values", ["1A", "1B", "1C", "1D", "1E"]],
    ["2 Organisation & management", ["2A", "2B", "2C", "2D", "2E", "2F"]],
    ["3 Assessment & analysis", ["3A", "3B", "3C", "3D", "3E"]],
    ["4 Implementation", ["4A", "4B", "4C", "4D", "4E"]],
    ["5 Options & strategies", ["5A"]],
    ["6 Continuing professional development", ["6A", "6B", "6C", "6D"]],
  ];

  const BANK = window.QB || [];
  const VIVA = (window.VIVA || []).map((v) => ({ id: "V-" + v.n, type: "viva", mod: v.mod, q: v.q, n: v.n }));
  const MODS = window.MODULES || {};
  const MOD_ORDER = window.MODULE_ORDER || Object.keys(MODS);
  const BYID = {};
  BANK.concat(VIVA).forEach((x) => (BYID[x.id] = x));
  BANK.forEach((x) => (x.los = (x.lo || "").split(",").map((s) => s.trim()).filter(Boolean)));

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  let progress = store.get("cmli.progress.v1", {});
  let settings = Object.assign({ mode: "quiz", mods: [], flash: true, weak: false, theme: "auto" }, store.get("cmli.settings.v1", {}));
  let daily = store.get("cmli.daily.v1", {});
  const saveP = () => store.set("cmli.progress.v1", progress);
  const saveS = () => store.set("cmli.settings.v1", settings);

  const today = () => new Date().toISOString().slice(0, 10);
  function bump() { daily[today()] = (daily[today()] || 0) + 1; store.set("cmli.daily.v1", daily); }
  function streak() {
    let n = 0; const d = new Date();
    if (!daily[d.toISOString().slice(0, 10)]) d.setDate(d.getDate() - 1);
    while (daily[d.toISOString().slice(0, 10)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function applyTheme() {
    if (settings.theme === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", settings.theme);
  }

  /* ---------- helpers ---------- */
  const $app = document.getElementById("app");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const box = (id) => (progress[id] ? progress[id].b : 0);
  function record(id, ok) {
    const p = progress[id] || { b: 0, s: 0, c: 0 };
    p.s++; if (ok) { p.c++; p.b = Math.min(5, (p.b || 0) + 1); } else p.b = 1;
    p.t = Date.now(); progress[id] = p; saveP(); bump();
  }
  const mastered = (id) => box(id) >= 3;

  /* ---------- pool & selection ---------- */
  let session = null; // {mode, pool, recent, n, right, filterLO, cur, answered}

  function buildPool(mode, filterLO) {
    let list;
    if (mode === "viva") list = VIVA;
    else if (mode === "flash") list = BANK.filter((q) => q.type === "fc");
    else list = BANK.filter((q) => q.type === "mc" || ((settings.flash || filterLO) && q.type === "fc"));
    if (settings.mods.length) list = list.filter((q) => settings.mods.includes(q.mod));
    if (filterLO) list = list.filter((q) => q.los && q.los.includes(filterLO));
    if (settings.weak) {
      const weak = list.filter((q) => progress[q.id] && box(q.id) <= 2);
      if (weak.length) list = weak;
    }
    return list;
  }
  function pick(s) {
    const cand = s.pool.filter((q) => !s.recent.includes(q.id));
    const list = cand.length ? cand : s.pool;
    const w = list.map((q) => { const b = box(q.id); return progress[q.id] ? [5, 5, 3, 1.5, 0.7, 0.3][Math.min(b, 5)] : 3.5; });
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }

  /* ---------- viva "closest notes" ---------- */
  const STOP = new Set("a an and are as at be by do does for from how i if in is it of on or that the this to was what when where which who why will with would you your can could should have has had not no there their they them we our us about into than then these those over under between during any all some more most other such own same so too very also may might must shall".split(" "));
  const tok = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  let idx = null;
  function related(q) {
    if (!idx) idx = BANK.map((c) => ({ c, t: new Set(tok(c.q + " " + (c.a || "") + " " + (c.e || ""))) }));
    const qt = tok(q.q); if (!qt.length) return [];
    const qs = new Set(qt);
    return idx.map((x) => { let n = 0; qs.forEach((w) => { if (x.t.has(w)) n++; }); return [n / Math.sqrt(qs.size * Math.max(8, x.t.size)), x.c]; })
      .filter((x) => x[0] > 0.14).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
  }

  /* ---------- views ---------- */
  function totals() {
    const all = BANK; const seen = all.filter((q) => progress[q.id]).length; const m = all.filter((q) => mastered(q.id)).length;
    return { total: all.length, seen, m };
  }
  function home() {
    session = null;
    const t = totals();
    const poolN = buildPool(settings.mode).length;
    const modeBtn = (m, l) => `<button data-act="mode" data-v="${m}" aria-pressed="${settings.mode === m}">${l}</button>`;
    const chips = MOD_ORDER.map((m) => `<button class="chip" data-act="mod" data-v="${m}" aria-pressed="${settings.mods.includes(m)}">${esc(MODS[m])}</button>`).join("");
    $app.innerHTML = `
      <div class="top"><h1>CMLI Pop Quiz</h1>
        <button class="icon-btn" data-act="coverage" aria-label="Syllabus coverage">📋</button>
        <button class="icon-btn" data-act="theme" aria-label="Toggle theme">${settings.theme === "dark" ? "☀️" : "🌙"}</button></div>
      <div class="screen">
        <div class="card stats">
          <div class="stat"><b>${streak()}</b><span>day streak</span></div>
          <div class="stat"><b>${daily[today()] || 0}</b><span>answered today</span></div>
          <div class="stat"><b>${Math.round((t.m / t.total) * 100)}%</b><span>mastered (${t.m}/${t.total})</span></div>
        </div>
        <div class="card"><h2>Mode</h2>
          <div class="seg">${modeBtn("quiz", "Pop quiz")}${modeBtn("flash", "Flashcards")}${modeBtn("viva", "Viva drill")}</div>
          <p class="muted" style="margin:10px 0 0">${{ quiz: "Multiple-choice and true/false, one tap each.", flash: "Recall the answer, then reveal and self-mark.", viva: "Past exam questions – answer out loud, then check the closest notes." }[settings.mode]}</p>
        </div>
        <div class="card"><h2>Modules <span class="small">(${settings.mods.length ? settings.mods.length + " selected" : "all"})</span></h2>
          <div class="chips">${chips}</div></div>
        <div class="card">
          <div class="row"><span>Focus on weak spots<br><span class="muted small">Only questions you've missed recently</span></span><button class="switch" role="switch" data-act="weak" aria-checked="${settings.weak}" aria-label="Weak spots"></button></div>
          ${settings.mode === "quiz" ? `<div class="row"><span>Mix in flashcards<br><span class="muted small">Open-answer cards between the MCQs</span></span><button class="switch" role="switch" data-act="flashmix" aria-checked="${settings.flash}" aria-label="Mix flashcards"></button></div>` : ""}
        </div>
        <button class="btn primary" data-act="start" ${poolN ? "" : "disabled"}>Start · ${poolN} cards</button>
        <div class="footer muted small">Offline-ready · progress is saved on this device only<br>
          <button class="chip" data-act="reset" style="margin-top:8px">Reset progress</button></div>
      </div>`;
  }

  function start(filterLO) {
    const mode = filterLO ? "quiz" : settings.mode;
    const pool = buildPool(mode, filterLO);
    if (!pool.length) return home();
    session = { mode, pool, recent: [], n: 0, right: 0, filterLO, cur: null, answered: false, t0: Date.now() };
    next();
  }
  function next() {
    const s = session;
    s.cur = pick(s); s.answered = false; s.revealed = false;
    s.recent.push(s.cur.id); if (s.recent.length > Math.min(12, s.pool.length - 1)) s.recent.shift();
    s.viewStart = Date.now();
    renderQ();
  }
  function tagsFor(q) {
    const parts = [`<span class="tag">${esc(MODS[q.mod] || q.mod)}</span>`];
    if (q.los && q.los.length) parts.push(`<span class="tag">LO ${esc(q.los.join(", "))}</span>`);
    if (q.upd) parts.push(`<span class="tag upd">Beyond the 2022 notes</span>`);
    return `<div class="tags">${parts.join("")}</div>`;
  }
  function bar() {
    const s = session;
    return `<div class="qbar"><button class="icon-btn" data-act="end" aria-label="End session">✕</button>
      <div class="grow"><div class="meter"><i style="width:${s.n ? Math.round((s.right / s.n) * 100) : 0}%"></i></div></div>
      <span class="muted small" style="min-width:74px;text-align:right">${s.right}/${s.n} ✔</span></div>`;
  }
  function renderQ() {
    const s = session, q = s.cur;
    let body = "";
    if (q.type === "mc") {
      q._opts = shuffle([q.a].concat(q.w));
      if (q.tf) q._opts = ["True", "False"];
      body = `<div class="opts">${q._opts.map((o, i) => `<button class="opt" data-act="opt" data-i="${i}"><span class="k">${i + 1}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="fb"></div>`;
    } else if (q.type === "fc") {
      body = `<div id="fb"></div><div class="dock" id="dock"><button class="btn primary" data-act="reveal">Show answer</button></div>`;
    } else {
      body = `<div class="timer" id="timer">Think it through… 0:00</div><div id="fb"></div><div class="dock" id="dock"><button class="btn primary" data-act="reveal">Check the notes</button></div>`;
    }
    $app.innerHTML = `${bar()}<div class="quiz"><div class="card qcard">${tagsFor(q)}<p class="qtext">${esc(q.q)}</p>${q.type === "mc" ? "" : ""}</div>${body}</div>`;
    if (q.type === "viva") {
      clearInterval(session.timer);
      session.timer = setInterval(() => {
        const el = document.getElementById("timer"); if (!el || session.revealed) return;
        const sec = Math.floor((Date.now() - s.viewStart) / 1000);
        el.textContent = "Think it through… " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
      }, 500);
    }
  }
  function answer(i) {
    const s = session, q = s.cur; if (s.answered) return;
    s.answered = true; s.n++;
    const chosen = q._opts[i], ok = chosen === q.a;
    if (ok) s.right++; record(q.id, ok);
    document.querySelectorAll(".opt").forEach((b, k) => {
      b.disabled = true;
      if (q._opts[k] === q.a) b.classList.add("good"); else if (k === i) b.classList.add("bad");
    });
    document.getElementById("fb").innerHTML = `<div class="expl"><div class="verdict ${ok ? "good" : "bad"}">${ok ? "Correct" : "Not quite"}${ok ? "" : " – answer: " + esc(q.a)}</div>${esc(q.e || "")}</div>`;
    dock([`<button class="btn primary" data-act="next" autofocus>Next</button>`]);
    s.cur._done = true;
  }
  function dock(btns) {
    let d = document.getElementById("dock");
    if (!d) { d = document.createElement("div"); d.className = "dock"; d.id = "dock"; document.querySelector(".quiz").appendChild(d); }
    d.innerHTML = btns.join("");
    const nb = d.querySelector("[data-act=next]"); if (nb) nb.focus({ preventScroll: true });
    d.scrollIntoView({ block: "end" });
  }
  function reveal() {
    const s = session, q = s.cur; s.revealed = true; clearInterval(s.timer);
    if (q.type === "fc") {
      document.getElementById("fb").innerHTML = `<div class="expl"><div class="verdict">Answer</div><div class="answer">${esc(q.a)}</div></div>`;
    } else {
      const rel = related(q);
      document.getElementById("fb").innerHTML = `<div class="expl"><div class="verdict">Where this lives: ${esc(MODS[q.mod] || q.mod)}</div>` +
        (rel.length ? `<div class="muted small">Closest notes in the question bank:</div><div class="related">${rel.map((c) => `<div><b>${esc(c.q.replace(/^True or false\? /, ""))}</b>${esc(c.type === "fc" ? c.a : c.a + " – " + (c.e || "")).slice(0, 420)}${(c.type === "fc" ? c.a : c.e || "").length > 420 ? "…" : ""}</div>`).join("")}</div>` : `<div class="muted small">No close match – open the module notes PDF.</div>`) + `</div>`;
    }
    dock([`<button class="btn ghost" data-act="grade" data-v="0">Missed it</button>`, `<button class="btn primary" data-act="grade" data-v="1">Got it</button>`]);
  }
  function grade(ok) {
    const s = session, q = s.cur; s.n++; if (ok) s.right++; record(q.id, ok); next();
  }
  function end() {
    if (!session) return home();
    clearInterval(session.timer);
    const s = session;
    if (!s.n) return home();
    const pct = Math.round((s.right / s.n) * 100);
    $app.innerHTML = `<div class="top"><h1>Session done</h1></div><div class="screen"><div class="card summary"><div class="big">${pct}%</div>
      <p>${s.right} of ${s.n} right in ${Math.max(1, Math.round((Date.now() - s.t0) / 60000))} min</p>
      <p class="muted">${pct >= 80 ? "Solid. Keep the streak going." : pct >= 60 ? "Getting there – the weak spots mode will fix the gaps." : "Rough one – run weak spots mode and read the explanations."}</p></div>
      <button class="btn primary" data-act="start">Go again</button><button class="btn ghost" data-act="home">Home</button></div>`;
    session = null;
  }

  function coverage() {
    const count = {}, mast = {};
    BANK.forEach((q) => q.los.forEach((l) => { count[l] = (count[l] || 0) + 1; if (mastered(q.id)) mast[l] = (mast[l] || 0) + 1; }));
    const groups = LO_GROUPS.map(([g, ids]) => `<div class="card"><h2>${esc(g)}</h2>` + ids.map((l) => {
      const n = count[l] || 0, m = mast[l] || 0;
      return `<button class="lo" data-act="lo" data-v="${l}"><b>${l}</b><span>${esc(LO_NAMES[l])}</span><span class="pill">${m}/${n}</span><span class="bar"><i style="width:${n ? Math.round((m / n) * 100) : 0}%"></i></span></button>`;
    }).join("") + `</div>`).join("");
    const missing = LO_ORDER.filter((l) => !count[l]);
    $app.innerHTML = `<div class="top"><button class="icon-btn" data-act="home" aria-label="Back">←</button><h1>Syllabus coverage</h1></div>
      <div class="screen"><p class="muted" style="margin:0">Every P2C learning objective with how many questions cover it and how many you've mastered. Tap one to drill it.${missing.length ? " <b>No questions yet: " + missing.join(", ") + "</b>" : ""}</p>${groups}</div>`;
  }

  /* ---------- events ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const a = b.dataset.act, v = b.dataset.v;
    switch (a) {
      case "mode": settings.mode = v; saveS(); home(); break;
      case "mod": settings.mods = settings.mods.includes(v) ? settings.mods.filter((x) => x !== v) : settings.mods.concat(v); saveS(); home(); break;
      case "weak": settings.weak = !settings.weak; saveS(); home(); break;
      case "flashmix": settings.flash = !settings.flash; saveS(); home(); break;
      case "theme": settings.theme = settings.theme === "dark" ? "light" : "dark"; saveS(); applyTheme(); home(); break;
      case "start": start(); break;
      case "opt": answer(+b.dataset.i); break;
      case "reveal": reveal(); break;
      case "grade": grade(v === "1"); break;
      case "next": next(); break;
      case "end": end(); break;
      case "home": home(); break;
      case "coverage": coverage(); break;
      case "lo": start(v); break;
      case "reset": if (confirm("Reset all progress on this device?")) { progress = {}; daily = {}; saveP(); store.set("cmli.daily.v1", {}); home(); } break;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!session || !session.cur) return;
    const q = session.cur;
    if (q.type === "mc" && !session.answered && /^[1-9]$/.test(e.key) && +e.key <= q._opts.length) answer(+e.key - 1);
    else if (e.key === "Enter" || e.key === " ") {
      const t = document.querySelector("#dock [data-act=next], #dock [data-act=reveal]"); if (t && document.activeElement && document.activeElement.tagName !== "BUTTON") { e.preventDefault(); t.click(); }
    }
  });

  applyTheme();
  home();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  window.__CMLI = { BANK, VIVA, LO_ORDER };
})();
