/* TamAir Research Lab: shared lesson engine.
   Load order at the end of <body>:
     lark-data.js, course.js, acronyms.js, KaTeX (katex.min.js + auto-render.min.js), lab.js, then the lesson's own script.
   Page contract (see LESSON_SPEC.md):
     <body data-day="N">, <header class="lesson-head"> with <div id="coursepath"></div>,
     sections as <section class="step" id="..." data-title="Short title">, exercise in <section class="step" id="exercise">,
     predictions in <div class="predict"> with a [data-reveal="id"] button, <footer id="lessonfoot"></footer>.
   Public API: window.Lab = { fmt, css, onTheme, math, sliders, plot, svg, copyText, day }. */
(function () {
  "use strict";
  const root = document.documentElement;
  const day = Number(document.body.dataset.day || 0);
  const KEY = "tamair-day" + day, PKEY = "tamair-progress";
  /* A failed save must never be silent: show a red banner until saving works again. */
  function saveFailed(bad) {
    let b = document.getElementById("savefail");
    if (!bad) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement("div"); b.id = "savefail"; b.setAttribute("role", "alert");
    b.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#b3261e;color:#fff;padding:12px 16px;text-align:center;font-weight:600";
    b.textContent = "Your answers are NOT being saved right now. Press “Copy all my answers” before closing this page, then tell Claude.";
    document.body.appendChild(b);
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); saveFailed(false); return true; } catch (e) { saveFailed(true); return false; } }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();

  /* ---------- formatting & colors ---------- */
  const fmt = (v, d = 2) => { if (!isFinite(v)) return "—"; const s = Number(v).toFixed(d); return s.startsWith("-") && Number(s) !== 0 ? "−" + s.slice(1) : s.replace(/^-/, ""); };
  const css = name => getComputedStyle(root).getPropertyValue(name).trim();

  /* ---------- theme ---------- */
  const themeCbs = [];
  function setTheme(t) {
    root.dataset.theme = t;
    const b = document.getElementById("themebtn"); if (b) b.textContent = t === "dark" ? "Light mode" : "Dark mode";
    try { localStorage.setItem("tamair-theme", t); } catch (e) {}
    themeCbs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  }
  const head = document.querySelector("header.lesson-head");
  if (head && !document.getElementById("themebtn")) {
    const b = document.createElement("button"); b.type = "button"; b.id = "themebtn"; b.className = "themebtn";
    b.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
    head.appendChild(b);
  }
  let saved = "light"; try { saved = localStorage.getItem("tamair-theme") || "light"; } catch (e) {}
  root.dataset.theme = saved; const tb = document.getElementById("themebtn"); if (tb) tb.textContent = saved === "dark" ? "Light mode" : "Dark mode";

  /* ---------- state ---------- */
  const state = store.get(KEY, {});
  state.f = state.f || {}; state.done = state.done || {}; state.rev = state.rev || {};
  /* Several windows can have the same lesson open. Never write this window's whole copy over the saved one:
     re-read what is saved, then apply only what changed in THIS window since its last save. */
  const MAPS = ["f", "done", "rev"];
  const copyOf = o => JSON.parse(JSON.stringify(o));
  let base = copyOf(state);
  function persist() {
    const disk = store.get(KEY, {});
    MAPS.forEach(m => {
      const mine = state[m], was = base[m] || {}, out = Object.assign({}, disk[m]);
      new Set([...Object.keys(mine), ...Object.keys(was)]).forEach(k => {
        if (mine[k] === was[k]) return;
        if (mine[k] === undefined) delete out[k]; else out[k] = mine[k];
      });
      Object.keys(mine).forEach(k => { if (!(k in out)) delete mine[k]; });
      Object.assign(mine, out);
    });
    if (store.set(KEY, state)) base = copyOf(state);
  }
  const save = () => { persist(); updateProgress(); };
  /* If another window saved something for this lesson, reload this one when Justin comes back to it. */
  let stale = false;
  const answersOf = v => { try { const s = JSON.parse(v || "{}"); return JSON.stringify(MAPS.map(m => Object.entries(s[m] || {}).sort())); } catch (e) { return ""; } };
  window.addEventListener("storage", e => { if (e.key === KEY && answersOf(e.newValue) !== answersOf(JSON.stringify(state))) stale = true; });
  const refresh = () => { if (stale && document.visibilityState === "visible") { stale = false; location.reload(); } };
  window.addEventListener("focus", refresh); document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });

  /* ---------- course path + footer ---------- */
  const course = window.COURSE || [];
  const NAME = window.COURSE_NAME || (c => c.ref ? "Reference" : "Day " + c.day), LABEL = window.COURSE_LABEL || (c => c.ref ? "Ref" : String(c.day));
  const prog = store.get(PKEY, {});
  function pathClass(c) { const p = prog[c.day]; if (!p || !p.total) return ""; return p.done >= p.total ? "done" : p.done > 0 ? "part" : ""; }
  const cp = document.getElementById("coursepath");
  if (cp) cp.innerHTML = course.map(c => `<a href="${esc(c.file)}" class="${pathClass(c)}${c.day === day ? " cur" : ""}" title="${NAME(c)}: ${esc(c.title)}" aria-label="${NAME(c)}: ${esc(c.title)}">${LABEL(c)}</a>`).join("") + `<a href="Glossary.html" title="Glossary of key terms, with photos" aria-label="Glossary">Terms</a><a href="../Curriculum.html" title="Curriculum &amp; progress" aria-label="Curriculum and progress">Map</a><a href="../Dashboard.html" title="Dashboard" aria-label="Dashboard">⌂</a>`;
  const foot = document.getElementById("lessonfoot");
  if (foot) {
    const i = course.findIndex(c => c.day === day), prev = course[i - 1], next = course[i + 1];
    foot.insertAdjacentHTML("afterbegin", `<div class="footnav">${prev ? `<a class="btn ghost" href="${esc(prev.file)}">← ${NAME(prev)}: ${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="btn ghost" href="${esc(next.file)}">${NAME(next)}: ${esc(next.title)} →</a>` : `<a class="btn ghost" href="../Dashboard.html">Back to the dashboard</a>`}</div>`);
  }

  /* ---------- screens: one section at a time, sticky nav + progress meter ---------- */
  const steps = [...document.querySelectorAll("section.step[id]")];
  const N = steps.length;
  const nav = document.createElement("nav"); nav.className = "lessonnav"; nav.setAttribute("aria-label", "Lesson screens");
  nav.innerHTML = `<div class="scroll">${steps.map((s, i) => `<a href="#${esc(s.id)}" data-sec="${esc(s.id)}" title="${esc(s.dataset.title || s.id)}">${i + 1} · ${esc(s.dataset.title || s.querySelector("h2")?.textContent || s.id)}</a>`).join("")}</div><div class="meter"><span id="screenTxt"></span><div class="bar"><i id="meterBar"></i></div><span id="meterTxt"></span><button type="button" class="linkbtn" id="viewToggle"></button></div>`;
  if (head) head.after(nav); else document.body.prepend(nav);
  let cur = Math.max(0, Math.min(N - 1, state.cur || 0));
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!h) return -1; const el = document.getElementById(h); if (!el) return -1; const sec = el.closest("section.step[id]"); return sec ? steps.indexOf(sec) : -1; };
  const hi = fromHash(); if (hi >= 0) cur = hi;
  function show(i, scroll = true) {
    cur = Math.max(0, Math.min(N - 1, i)); state.cur = cur;
    const all = !!state.allpage;
    document.body.classList.toggle("screens", !all);
    document.body.classList.toggle("compact", !all && cur > 0);
    steps.forEach((s, k) => s.classList.toggle("here", k === cur));
    nav.querySelectorAll("[data-sec]").forEach((a, k) => { a.classList.toggle("cur", k === cur); if (k === cur && !all) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); });
    const st = document.getElementById("screenTxt"); if (st) st.textContent = all ? "Whole lesson on one page" : `Screen ${cur + 1} of ${N}`;
    const vt = document.getElementById("viewToggle"); if (vt) vt.textContent = all ? "Back to one screen at a time" : "Show whole lesson";
    const ca = nav.querySelector(".cur"); if (ca && ca.scrollIntoView) { const sc = nav.querySelector(".scroll"); sc.scrollLeft = ca.offsetLeft - sc.clientWidth / 2 + ca.clientWidth / 2; }
    if (scroll && !all) window.scrollTo({ top: 0 });
    persist();
    requestAnimationFrame(() => { window.dispatchEvent(new Event("resize")); document.dispatchEvent(new CustomEvent("lab:screen", { detail: { index: cur, id: steps[cur]?.id } })); });
  }
  nav.addEventListener("click", e => { const a = e.target.closest("[data-sec]"); if (!a || state.allpage) return; e.preventDefault(); show(steps.findIndex(s => s.id === a.dataset.sec)); history.replaceState(null, "", "#" + a.dataset.sec); });
  document.getElementById("viewToggle")?.addEventListener("click", () => { state.allpage = !state.allpage; show(cur, false); if (!state.allpage) window.scrollTo({ top: 0 }); else steps[cur]?.scrollIntoView(); });
  window.addEventListener("hashchange", () => { const k = fromHash(); if (k >= 0 && !state.allpage && k !== cur) show(k); });
  document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a || a.closest("nav.lessonnav") || state.allpage) return; const id = a.getAttribute("href").slice(1); const el = id && document.getElementById(id); const sec = el && el.closest("section.step[id]"); if (sec && steps.indexOf(sec) !== cur) { e.preventDefault(); show(steps.indexOf(sec)); if (el !== sec) setTimeout(() => el.scrollIntoView({ block: "start" }), 30); } });

  /* ---------- bottom of each screen: Back / Done, next ---------- */
  steps.forEach((s, i) => {
    const bar = document.createElement("div"); bar.className = "donebar";
    const back = document.createElement("button"); back.type = "button"; back.className = "ghost backbtn"; back.textContent = "← Back";
    if (i === 0) back.style.visibility = "hidden";
    back.addEventListener("click", () => show(i - 1));
    const b = document.createElement("button"); b.type = "button"; b.className = "donebtn";
    const last = i === N - 1;
    const sync = () => {
      const on = !!state.done[s.id]; b.setAttribute("aria-pressed", on);
      b.textContent = last ? (on ? "✓ Lesson finished" : "Finish the lesson ✓") : (on ? "✓ Done · next screen →" : "Done, next screen →");
      nav.querySelector(`[data-sec="${CSS.escape(s.id)}"]`)?.classList.toggle("ok", on);
    };
    b.addEventListener("click", () => {
      state.done[s.id] = true; sync(); save();
      if (state.allpage) return;
      if (!last) show(i + 1); else { foot?.scrollIntoView({ behavior: "smooth" }); }
    });
    const undo = document.createElement("button"); undo.type = "button"; undo.className = "linkbtn"; undo.textContent = "not done yet";
    undo.title = "Remove the ✓ for this screen"; undo.addEventListener("click", () => { state.done[s.id] = false; sync(); save(); });
    const right = document.createElement("div"); right.className = "donegroup"; right.append(undo, b);
    bar.append(back, right); s.appendChild(bar); sync();
  });

  /* ---------- save & restore answers (textareas, text inputs, radios, .save selects) ---------- */
  const SAVE_SEL = "main textarea[id], main input[type=text][id], main input[type=number][id].save, main input[type=radio][name]:not(.noquizsave), main select.save[id]";
  function restore(scope) {
    scope.querySelectorAll(SAVE_SEL).forEach(el => {
      if (el.type === "radio") { if (state.f["r:" + el.name] === el.value) el.checked = true; }
      else if (state.f[el.id] != null) el.value = state.f[el.id];
    });
  }
  restore(document);
  document.addEventListener("input", e => { const el = e.target; if (!el.matches || !el.matches(SAVE_SEL) || el.closest(".checkq")) return; if (el.type === "radio") state.f["r:" + el.name] = el.value; else state.f[el.id] = el.value; save(); });
  document.addEventListener("change", e => { const el = e.target; if (el.type === "radio" && el.matches(SAVE_SEL) && !el.closest(".checkq")) { state.f["r:" + el.name] = el.value; save(); } });

  /* ---------- predictions: must predict before reveal ---------- */
  function predictionMade(box) {
    const r = box.querySelector("input[type=radio]:checked"); if (r) return true;
    const t = box.querySelector("textarea, input[type=text]"); return !!(t && t.value.trim());
  }
  document.querySelectorAll("[data-reveal]").forEach(btn => {
    const target = document.getElementById(btn.dataset.reveal); const box = btn.closest(".predict");
    if (target && state.rev[btn.dataset.reveal]) target.classList.add("on");
    btn.addEventListener("click", () => {
      if (box && !predictionMade(box)) {
        let n = box.querySelector(".needpred"); if (!n) { n = document.createElement("span"); n.className = "needpred"; btn.after(n); }
        n.textContent = "Make your prediction first, then check."; return;
      }
      box?.querySelector(".needpred")?.remove();
      if (target) { target.classList.add("on"); state.rev[btn.dataset.reveal] = true; save(); math(target); }
    });
  });

  /* ---------- quizzes: auto-graded multiple choice ----------
     <div class="checkq" data-answer="b"><p class="qq">Question…</p>
       <div class="opts"><label><input type="radio" name="d4q1" value="a"> …</label> … </div>
       <div class="why">Explanation shown after answering (why the right answer is right, and the common mistake).</div></div>
     Answers are locked after the first try; the score is saved and shown on the Curriculum page. */
  const quizzes = [...document.querySelectorAll(".checkq[data-answer]")];
  quizzes.forEach((qz, i) => {
    const key = "quiz:" + (qz.querySelector("input[type=radio]")?.name || i);
    qz.querySelectorAll("input[type=radio]").forEach(r => r.classList.add("noquizsave"));
    const fb = document.createElement("div"); fb.className = "qfb"; fb.setAttribute("aria-live", "polite");
    qz.querySelector(".why")?.before(fb);
    const lock = (picked, fresh) => {
      const ok = picked === qz.dataset.answer;
      qz.classList.add("answered", ok ? "right" : "wrong");
      qz.querySelectorAll("input[type=radio]").forEach(r => { r.disabled = true; r.checked = r.value === picked; const l = r.closest("label"); if (r.value === qz.dataset.answer) l?.classList.add("is-answer"); else if (r.value === picked) l?.classList.add("is-wrong"); });
      fb.textContent = ok ? "✓ Correct." : "✗ Not quite. The right answer is highlighted.";
      qz.querySelector(".why")?.classList.add("on");
      if (fresh) { state.f[key] = picked; save(); }
      math(qz); quizScore();
    };
    if (state.f[key]) lock(state.f[key], false);
    qz.addEventListener("change", e => { const r = e.target; if (r.type === "radio" && !qz.classList.contains("answered")) lock(r.value, true); });
  });
  function quizScore() {
    const done = quizzes.filter(q => q.classList.contains("answered")), right = quizzes.filter(q => q.classList.contains("right"));
    document.querySelectorAll(".quizscore").forEach(el => { const sec = el.closest("section.step"); const qs = quizzes.filter(q => q.closest("section.step") === sec); const d = qs.filter(q => q.classList.contains("answered")).length, r = qs.filter(q => q.classList.contains("right")).length; el.textContent = qs.length ? `Quiz score: ${r} / ${d} answered (${qs.length} questions)` : ""; });
  }
  document.querySelectorAll("[data-quiz-reset]").forEach(b => b.addEventListener("click", () => {
    if (!confirm("Clear your quiz answers on this page and try again?")) return;
    Object.keys(state.f).filter(k => k.startsWith("quiz:")).forEach(k => delete state.f[k]); save(); location.reload();
  }));

  /* ---------- copy helpers ---------- */
  async function copyText(text, out) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch (_) {} t.remove();
    }
    if (out) out.textContent = ok ? "Copied. Paste it to Claude." : "Couldn't copy. Select the text and copy it yourself.";
    return ok;
  }
  const labelText = el => (el.labels && el.labels[0] ? el.labels[0].textContent : el.getAttribute("aria-label") || el.id).replace(/\s+/g, " ").trim();
  document.querySelectorAll("[data-copy]").forEach(btn => {
    let out = btn.nextElementSibling; if (!out || !out.classList.contains("copied")) { out = document.createElement("span"); out.className = "copied"; btn.after(out); }
    btn.addEventListener("click", () => {
      const meta = course.find(c => c.day === day);
      if (btn.dataset.copy === "answers") {
        const preds = [...document.querySelectorAll(".predict")].map(b => {
          const title = (b.querySelector("h4")?.textContent || "Prediction").trim();
          const r = b.querySelector("input[type=radio]:checked");
          const t = b.querySelector("textarea, input[type=text]");
          const ans = r ? (r.closest("label")?.textContent.trim() || r.value) : (t && t.value.trim()) || "(no prediction)";
          return `- ${title}: ${ans}`;
        }).join("\n");
        const qs = [...document.querySelectorAll("#exercise .q")].map(q => {
          const l = q.querySelector("label"); const a = q.querySelector("textarea, input");
          return `${(l?.textContent || "").replace(/\s+/g, " ").trim()}\n${(a && a.value.trim()) || "(blank)"}`;
        }).join("\n\n");
        const secs = steps.filter(s => state.done[s.id]).length;
        const qzs = [...document.querySelectorAll(".checkq[data-answer]")]; const qzr = qzs.filter(q => q.classList.contains("right")).length, qzd = qzs.filter(q => q.classList.contains("answered")).length;
        const qzLine = qzs.length ? `\nQuiz: ${qzr}/${qzd} correct (${qzs.length} questions)` + (qzd > qzr ? "\nMissed: " + qzs.filter(q => q.classList.contains("wrong")).map(q => (q.querySelector(".qq")?.textContent || "").trim().slice(0, 90)).join(" | ") : "") : "";
        const pys = Object.keys(state.f).filter(k => k.startsWith("py:")).map(k => `PYTHON ${k.slice(3)} (my edited version)\n${state.f[k]}`).join("\n\n");
        copyText(`${meta ? NAME(meta).toUpperCase() : "DAY " + day} ANSWERS (${((window.LabCloud && window.LabCloud.owner() || {}).name || "learner")}): ${meta ? meta.title : ""}\nScreens marked done: ${secs}/${steps.length}${qzLine}\n\nPREDICTIONS\n${preds || "(none)"}\n\nEXERCISE\n${qs}${pys ? "\n\n" + pys : ""}`, out);
      } else {
        const box = document.querySelector(btn.dataset.copy); if (!box) return;
        const rows = [...box.querySelectorAll("input[id], textarea[id], select[id]")].map(el => `${labelText(el)}: ${el.value || "?"}`).join("\n");
        copyText(`${btn.dataset.copyTitle || "DATA"} (${((window.LabCloud && window.LabCloud.owner() || {}).name || "learner")}, ${meta ? NAME(meta) : "Day " + day})\n${rows}`, out);
      }
    });
  });

  /* ---------- progress (read by the Dashboard) ---------- */
  function updateProgress() {
    const qs = [...document.querySelectorAll("#exercise .q textarea, #exercise .q input")];
    const preds = [...document.querySelectorAll(".predict")];
    const p = store.get(PKEY, {});
    p[day] = {
      done: steps.filter(s => state.done[s.id]).length, total: steps.length,
      qa: qs.filter(q => q.value.trim()).length, qt: qs.length,
      pr: preds.filter(predictionMade).length, pt: preds.length,
      qz: document.querySelectorAll(".checkq.right").length, qzd: document.querySelectorAll(".checkq.answered").length, qzt: document.querySelectorAll(".checkq[data-answer]").length,
      py: Object.keys(state.f).filter(k => k.startsWith("pyran:")).length, pyt: document.querySelectorAll(".pylab[data-file]").length,
      first: (p[day] && p[day].first) || today, last: today
    };
    const act = store.get("tamair-activity", {}); act[today] = act[today] || []; if (!act[today].includes(day)) { act[today].push(day); store.set("tamair-activity", act); }
    store.set(PKEY, p);
    const pct = steps.length ? Math.round(100 * p[day].done / steps.length) : 0;
    const mt = document.getElementById("meterTxt"), mb = document.getElementById("meterBar");
    if (mt) mt.textContent = `${p[day].done}/${steps.length} screens done` + (p[day].qt ? ` · ${p[day].qa}/${p[day].qt} answers` : "");
    if (mb) mb.style.width = pct + "%";
  }
  updateProgress();

  /* ---------- acronyms: tooltips + visible list ---------- */
  function acronyms() {
    const A = window.ACRONYMS || {}; const keys = Object.keys(A).sort((a, b) => b.length - a.length);
    if (!keys.length) return;
    const re = new RegExp("(^|[^A-Za-z0-9²])(" + keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?=$|[^A-Za-z0-9²])", "g");
    const used = new Set();
    const skip = el => el.closest("script,style,code,pre,svg,abbr,.katex,textarea,button,nav,#coursepath,input,select,option,h1,.acrolist");
    const walker = document.createTreeWalker(document.querySelector("main") || document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => { re.lastIndex = 0; return (n.parentElement && !skip(n.parentElement) && re.test(n.data)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      re.lastIndex = 0; const frag = document.createDocumentFragment(); let last = 0, m; const s = n.data;
      while ((m = re.exec(s))) {
        const start = m.index + m[1].length; frag.append(s.slice(last, start));
        const ab = document.createElement("abbr"); ab.title = A[m[2]]; ab.textContent = m[2]; ab.tabIndex = 0; frag.append(ab); used.add(m[2]);
        last = start + m[2].length;
      }
      frag.append(s.slice(last)); n.replaceWith(frag);
    });
    const ex = document.getElementById("exercise");
    if (used.size && foot) {
      const box = document.createElement("div"); box.className = "card acrolist"; box.style.margin = "0 0 18px";
      box.innerHTML = `<h3 style="margin-top:0">Acronyms on this page</h3><dl style="display:grid;grid-template-columns:minmax(0,6em) minmax(0,1fr);gap:6px 12px;margin:0;font-size:14.5px">${[...used].sort((a, b) => a.localeCompare(b)).map(k => `<dt style="font-weight:700">${esc(k)}</dt><dd style="margin:0">${esc(A[k])}</dd>`).join("")}</dl>`;
      foot.prepend(box);
    }
  }

  /* ---------- math (KaTeX) ---------- */
  function math(el) {
    if (window.renderMathInElement) {
      try { window.renderMathInElement(el || document.body, { delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false, ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option"] }); } catch (e) { console.error(e); }
    }
  }

  /* ---------- sliders ---------- */
  const TAGS = { assume: ["assume", "assumption"], doc: ["ver", "official default"], mfr: ["mfr", "manufacturer"], measured: ["meas", "measured"], constant: ["ver", "constant"], unknown: ["unk", "unknown"], hypothetical: ["assume", "hypothetical"] };
  function sliders(container, defs, onChange, presets) {
    const vals = {};
    if (presets && presets.length) {
      const pr = document.createElement("div"); pr.className = "presets";
      presets.forEach(p => { const b = document.createElement("button"); b.type = "button"; b.textContent = p.label; b.addEventListener("click", () => { for (const k in p.values) { const r = container.querySelector("#sl_" + k); if (r) r.value = p.values[k]; } read(); }); pr.appendChild(b); });
      container.appendChild(pr);
    }
    defs.forEach(d => {
      const row = document.createElement("div"); row.className = "row";
      const tag = d.tag && TAGS[d.tag] ? `<span class="${TAGS[d.tag][0]}">${TAGS[d.tag][1]}</span>` : "";
      row.innerHTML = `<label for="sl_${d.id}">${d.label}${tag}</label><output id="o_${d.id}"></output><input type="range" id="sl_${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.value}">${d.note ? `<div class="note">${d.note}</div>` : ""}`;
      container.appendChild(row);
      row.querySelector("input").addEventListener("input", read);
    });
    function read() {
      defs.forEach(d => { const v = Number(container.querySelector("#sl_" + d.id).value); vals[d.id] = v; container.querySelector("#o_" + d.id).textContent = fmt(v, d.digits ?? (d.step < 0.01 ? 3 : d.step < 1 ? 2 : 0)) + (d.unit ? " " + d.unit : ""); });
      onChange && onChange(vals);
    }
    math(container);
    read();
    return { vals, set(obj) { for (const k in obj) { const r = container.querySelector("#sl_" + k); if (r) r.value = obj[k]; } read(); }, read };
  }

  /* ---------- plotting ---------- */
  const NS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function niceTicks(lo, hi, n = 5) {
    if (lo === hi) { lo -= 1; hi += 1; }
    const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), r = step0 / mag;
    const step = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
    const t = []; for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) t.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return { t, step };
  }
  const plots = new Set();
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(entries => entries.forEach(en => { if (en.target._plot) draw(en.target); })) : null;
  /* opts: { xLabel, yLabel, xMin, xMax, yMin, yMax, series:[{pts:[[x,y],...], color:"acc"|"ink"|"mut", dash:true, width, label}],
            points:[{x,y,label}], vlines:[{x,label}], hlines:[{y,label}], legend:true } */
  function plot(el, opts) { el._plot = opts; if (!plots.has(el)) { plots.add(el); ro && ro.observe(el); } draw(el); }
  function draw(el) {
    const o = el._plot; if (!o) return;
    const W = el.clientWidth || 520, H = el.clientHeight || 240; el.setAttribute("viewBox", `0 0 ${W} ${H}`); el.innerHTML = "";
    const m = { l: 54, r: 14, t: 26, b: 38 };
    const all = (o.series || []).flatMap(s => s.pts).concat((o.points || []).map(p => [p.x, p.y]));
    const xs = all.map(p => p[0]).filter(isFinite), ys = all.map(p => p[1]).filter(isFinite);
    let xMin = o.xMin ?? Math.min(...xs), xMax = o.xMax ?? Math.max(...xs), yMin = o.yMin ?? Math.min(0, ...ys), yMax = o.yMax ?? Math.max(...ys);
    if (!(yMax > yMin)) yMax = yMin + 1; if (!(xMax > xMin)) xMax = xMin + 1;
    const pad = (yMax - yMin) * 0.06; if (o.yMax == null) yMax += pad; if (o.yMin == null && yMin < 0) yMin -= pad;
    const X = x => m.l + (W - m.l - m.r) * (x - xMin) / (xMax - xMin), Y = y => m.t + (H - m.t - m.b) * (1 - (y - yMin) / (yMax - yMin));
    const line = css("--line"), mut = css("--mut"), ink = css("--ink"), acc = css("--acc");
    const col = c => c === "ink" ? ink : c === "mut" ? mut : acc;
    const xt = niceTicks(xMin, xMax, Math.max(3, Math.floor((W - 80) / 80))), yt = niceTicks(yMin, yMax, 5);
    const dec = st => st >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(st)));
    yt.t.forEach(v => { svg("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: line }, el); svg("text", { x: m.l - 6, y: Y(v) + 4, "text-anchor": "end" }, el).textContent = fmt(v, dec(yt.step)); });
    xt.t.forEach(v => { svg("line", { x1: X(v), x2: X(v), y1: H - m.b, y2: H - m.b + 4, stroke: mut }, el); svg("text", { x: X(v), y: H - m.b + 16, "text-anchor": "middle" }, el).textContent = fmt(v, dec(xt.step)); });
    if (yMin < 0 && yMax > 0) svg("line", { x1: m.l, x2: W - m.r, y1: Y(0), y2: Y(0), stroke: mut }, el);
    svg("line", { x1: m.l, x2: m.l, y1: m.t, y2: H - m.b, stroke: mut }, el);
    svg("text", { x: W - m.r, y: H - 6, "text-anchor": "end" }, el).textContent = o.xLabel || "";
    svg("text", { x: m.l, y: 14 }, el).textContent = o.yLabel || "";
    (o.hlines || []).forEach(h => { svg("line", { x1: m.l, x2: W - m.r, y1: Y(h.y), y2: Y(h.y), stroke: ink, "stroke-dasharray": "4 4" }, el); if (h.label) svg("text", { x: W - m.r - 4, y: Y(h.y) - 5, "text-anchor": "end", style: `fill:${ink}` }, el).textContent = h.label; });
    (o.vlines || []).forEach(v => { svg("line", { x1: X(v.x), x2: X(v.x), y1: m.t, y2: H - m.b, stroke: ink, "stroke-dasharray": "4 4" }, el); if (v.label) svg("text", { x: X(v.x) + 4, y: m.t + 12, style: `fill:${ink}` }, el).textContent = v.label; });
    const clip = "clip" + Math.random().toString(36).slice(2); const cp = svg("clipPath", { id: clip }, svg("defs", {}, el)); svg("rect", { x: m.l, y: m.t - 2, width: W - m.l - m.r, height: H - m.t - m.b + 4 }, cp);
    (o.series || []).forEach(s => {
      const d = s.pts.filter(p => isFinite(p[0]) && isFinite(p[1])).map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("");
      svg("path", { d, fill: "none", stroke: col(s.color), "stroke-width": s.width || 2.4, "stroke-dasharray": s.dash ? "6 5" : "none", "clip-path": `url(#${clip})` }, el);
    });
    (o.points || []).forEach(p => { svg("circle", { cx: X(p.x), cy: Y(p.y), r: 5.5, fill: acc }, el); if (p.label) svg("text", { x: X(p.x) + 8, y: Y(p.y) - 8, style: `fill:${ink}` }, el).textContent = p.label; });
    if (o.legend && o.series) {
      let lx = m.l + 8; o.series.filter(s => s.label).forEach(s => {
        svg("line", { x1: lx, x2: lx + 22, y1: m.t + 6, y2: m.t + 6, stroke: col(s.color), "stroke-width": 2.4, "stroke-dasharray": s.dash ? "6 5" : "none" }, el);
        const t = svg("text", { x: lx + 26, y: m.t + 10, style: `fill:${ink}` }, el); t.textContent = s.label; lx += 34 + s.label.length * 6.4;
      });
    }
  }
  themeCbs.push(() => plots.forEach(draw));

  /* ---------- key terms (official vocabulary from glossary.js) ----------
     <div class="keyterms" data-terms="flight-controller,esc,servo"></div> */
  function keyterms() {
    const boxes = [...document.querySelectorAll(".keyterms[data-terms]")];
    if (!boxes.length) return;
    const draw = () => boxes.forEach(box => {
      const G = window.GLOSSARY || {};
      box.innerHTML = box.dataset.terms.split(",").map(x => x.trim()).filter(Boolean).map(id => {
        const g = G[id]; if (!g) { console.warn("glossary: unknown term " + id); return ""; }
        const cr = g.credit ? `<span class="credit">${esc(g.credit)}</span>` : "";
        return `<div class="term">${g.photo ? `<img src="img/photos/${esc(g.photo)}" alt="${esc(g.alt || g.term)}" loading="lazy">` : ""}<div class="tbody"><div class="tname">${esc(g.term)}${g.abbr ? ` <span class="tabbr">${esc(g.abbr)}</span>` : ""}</div>${g.aka ? `<div class="taka">Also called: ${esc(g.aka)}</div>` : ""}<p>${esc(g.def)}</p>${g.justin ? `<div class="tyours"><b>On your aircraft:</b> ${esc(g.justin)}</div>` : ""}${cr}</div></div>`;
      }).join("");
    });
    if (window.GLOSSARY) draw(); else loadScript("glossary.js").then(draw, () => {});
  }

  /* ---------- Python in the browser (Pyodide) ----------
     <div class="pylab" data-file="day03_first_simulator.py"></div>
     Files come from py-bundle.js (window.PYFILES, built by tools/bundle_py.py from ../exercises/). */
  const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  let pyReady = null;
  function loadScript(src) { return new Promise((res, rej) => { const t = document.createElement("script"); t.src = src; t.onload = res; t.onerror = () => rej(new Error("could not load " + src)); document.head.appendChild(t); }); }
  function getPy() {
    if (!pyReady) pyReady = (async () => { if (!window.loadPyodide) await loadScript(PYODIDE + "pyodide.js"); return await window.loadPyodide({ indexURL: PYODIDE }); })();
    pyReady.catch(() => { pyReady = null; });
    return pyReady;
  }
  const solName = f => { const parts = f.split("/"); if (parts.length > 1) return "solutions/" + parts[0] + "_solution/" + parts.slice(1).join("/"); return "solutions/" + f.replace(/\.py$/, "_solution.py"); };
  const MPL_PRE = `
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as _plt, io as _io, base64 as _b64
_lab_figs = []
def _lab_show(*a, **k):
    for n in _plt.get_fignums():
        f = _plt.figure(n); b = _io.BytesIO(); f.savefig(b, format="png", dpi=110, bbox_inches="tight")
        _lab_figs.append(_b64.b64encode(b.getvalue()).decode())
    _plt.close("all")
_plt.show = _lab_show
`;
  async function runPy(box, code, which) {
    const out = box.querySelector(".pyout"), figs = box.querySelector(".pyfigs"), status = box.querySelector(".pystatus");
    out.textContent = ""; figs.innerHTML = "";
    const write = t => { out.textContent += t + "\n"; };
    status.textContent = pyReady ? "Running…" : "Starting Python in your browser (first time takes 10–30 s)…";
    let py;
    try { py = await getPy(); } catch (e) { status.textContent = ""; write("Python could not start. Check your internet connection (Python is downloaded the first time), then press Run again.\nYou can also run the file in a terminal: python3 exercises/" + box.dataset.file); return; }
    py.setStdout({ batched: write }); py.setStderr({ batched: write });
    const file = which === "solution" ? solName(box.dataset.file) : box.dataset.file;
    const dir = file.includes("/") ? file.slice(0, file.lastIndexOf("/")) : "";
    const home = "/home/pyodide/lab/" + (dir || "root");
    try {
      const B = window.PYFILES || {};
      py.FS.mkdirTree(home);
      Object.keys(B).filter(k => dir ? k.startsWith(dir + "/") && !k.slice(dir.length + 1).includes("/") : false).forEach(k => py.FS.writeFile(home + "/" + k.slice(dir.length + 1), B[k]));
      const base = file.slice(dir ? dir.length + 1 : 0);
      py.FS.writeFile(home + "/" + base, code);
      status.textContent = "Loading the Python packages this file uses…";
      await py.loadPackagesFromImports(code);
      const uses = /matplotlib/.test(code);
      if (uses) await py.runPythonAsync(MPL_PRE);
      await py.runPythonAsync(`import os, sys, importlib\nos.chdir(${JSON.stringify(home)})\nif ${JSON.stringify(home)} not in sys.path: sys.path.insert(0, ${JSON.stringify(home)})\nfor _m in [m for m, v in list(sys.modules.items()) if getattr(v, "__file__", None) and str(v.__file__).startswith("/home/pyodide/lab/")]: del sys.modules[_m]\nimportlib.invalidate_caches()`);
      status.textContent = "Running…";
      const g = py.globals.get("dict")(); g.set("__name__", "__main__"); g.set("__file__", home + "/" + base);
      try { await py.runPythonAsync(code, { globals: g }); }
      catch (e) { write(String(e.message || e).split("\n").filter(l => !/^\s*File "\/lib\/python|_pyodide|pyodide\.ffi/.test(l)).join("\n")); }
      if (uses) {
        await py.runPythonAsync("_lab_show()");
        const imgs = py.globals.get("_lab_figs").toJs(); py.runPython("_lab_figs.clear()");
        imgs.forEach(b => { const im = document.createElement("img"); im.src = "data:image/png;base64," + b; im.alt = "Plot made by the Python code"; figs.appendChild(im); });
      }
      g.destroy && g.destroy();
      status.textContent = which === "solution" ? "Ran the reference solution." : "Finished. Read the output below.";
      if (!out.textContent.trim() && !figs.children.length) out.textContent = "(the program printed nothing)";
    } catch (e) { status.textContent = ""; write("Error: " + (e.message || e)); }
  }
  function pylabs() {
    const boxes = [...document.querySelectorAll(".pylab[data-file]")];
    if (!boxes.length) return;
    const init = () => boxes.forEach(box => {
      const f = box.dataset.file, B = window.PYFILES || {}, orig = B[f];
      const key = "py:" + f, ranKey = "pyran:" + f;
      box.innerHTML = `<div class="pyhead"><b>Python lab</b> · <code>exercises/${esc(f)}</code><span class="pystatus" aria-live="polite"></span></div>
        <textarea class="pycode" spellcheck="false" aria-label="Python code for ${esc(f)}"></textarea>
        <div class="pybtns"><button type="button" class="pyrun">▶ Run my code</button><button type="button" class="ghost pyreset">Reset to the original</button><button type="button" class="ghost pysol">Show the solution</button></div>
        <div class="pyoutwrap"><div class="pylabel">Output</div><pre class="pyout" aria-live="polite">Press “Run my code”. Python runs right here in the page.</pre><div class="pyfigs"></div></div>
        <details class="pysolbox"><summary>Reference solution (read only)</summary><pre class="pysoltext"></pre><button type="button" class="ghost pyrunsol">▶ Run the solution</button></details>`;
      const ta = box.querySelector(".pycode");
      if (orig == null) { ta.value = "# This exercise file was not found in py-bundle.js. Ask Claude to run tools/bundle_py.py."; ta.disabled = true; }
      else ta.value = state.f[key] ?? orig;
      const fit = () => { ta.style.height = "auto"; ta.style.height = Math.min(640, Math.max(220, ta.scrollHeight + 4)) + "px"; };
      fit();
      ta.addEventListener("input", () => { state.f[key] = ta.value; save(); fit(); });
      ta.addEventListener("keydown", e => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); const a = ta.selectionStart, z = ta.selectionEnd; ta.setRangeText("    ", a, z, "end"); ta.dispatchEvent(new Event("input")); } });
      const sol = box.querySelector(".pysol"), solbox = box.querySelector(".pysolbox");
      const solSrc = B[solName(f)];
      const syncSol = () => { const ok = !!state.f[ranKey] && solSrc != null; sol.disabled = !ok; sol.title = solSrc == null ? "No solution file" : ok ? "" : "Run your own code at least once first"; };
      syncSol(); solbox.hidden = true;
      box.querySelector(".pyrun").addEventListener("click", async () => { state.f[ranKey] = "1"; save(); syncSol(); await runPy(box, ta.value, "mine"); });
      box.querySelector(".pyreset").addEventListener("click", () => { if (orig == null) return; if (!confirm("Replace your code with the original file? Your changes will be lost.")) return; ta.value = orig; delete state.f[key]; save(); fit(); });
      sol.addEventListener("click", () => { if (sol.disabled) return; solbox.hidden = false; solbox.open = true; box.querySelector(".pysoltext").textContent = solSrc; });
      box.querySelector(".pyrunsol").addEventListener("click", () => runPy(box, solSrc, "solution"));
    });
    if (window.PYFILES) init(); else loadScript("py-bundle.js").then(init, () => { window.PYFILES = {}; init(); });
  }

  /* ---------- combining arrows (U+20D7) render as boxes in Inter: draw them with CSS instead ---------- */
  function vecArrows(scope) {
    const w = document.createTreeWalker(scope || document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.data.includes("\u20d7") && !n.parentElement.closest("svg,script,style,textarea,.katex") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const ns = []; while (w.nextNode()) ns.push(w.currentNode);
    ns.forEach(n => { const f = document.createDocumentFragment(); const parts = n.data.split(/(.\u20d7[\u2080-\u209c\w]?)/u);
      parts.forEach(t => { const m = t.match(/^(.)\u20d7(.*)$/u); if (m) { const sp = document.createElement("span"); sp.className = "va"; sp.textContent = m[1]; f.append(sp, m[2]); } else if (t) f.append(t); });
      n.replaceWith(f); });
    /* SVG text: replace the combining arrow with a small arrow tspan above the letter */
    (scope || document).querySelectorAll("svg text, svg tspan").forEach(t => { if (t.children.length || !t.textContent.includes("\u20d7")) return;
      const NS = "http://www.w3.org/2000/svg", parts = t.textContent.split(/(.\u20d7)/u); t.textContent = "";
      parts.forEach(p => { if (!p) return; const m = p.match(/^(.)\u20d7$/u);
        if (!m) { t.appendChild(document.createTextNode(p)); return; }
        const a = document.createElementNS(NS, "tspan"); a.textContent = m[1]; t.appendChild(a);
        const ar = document.createElementNS(NS, "tspan"); ar.textContent = "\u2192"; ar.setAttribute("dx", "-1.05em"); ar.setAttribute("dy", "-1.05em"); ar.setAttribute("font-size", "62%"); t.appendChild(ar);
        const back = document.createElementNS(NS, "tspan"); back.textContent = "\u200a"; back.setAttribute("dy", "1.05em"); back.setAttribute("font-size", "62%"); t.appendChild(back); });
      t.setAttribute("data-vec", "1"); });
  }

  /* ---------- plain-text subscripts: "V_md" in labels, charts and readouts becomes V with a real subscript ----------
     Only a single-letter base (so setting names like failsafe_delay stay as they are); never inside code, math or inputs. */
  const SUB_RE = /(^|[^A-Za-z0-9_\u0370-\u03ff])([A-Za-z\u0370-\u03ff])_([A-Za-z0-9]{1,8})(?![A-Za-z0-9_])/g;
  function subscripts(scope) {
    const root = scope || document.body; if (!root || root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (SUB_RE.lastIndex = 0, SUB_RE.test(n.data)) && !n.parentElement.closest("code,pre,textarea,script,style,kbd,.katex,.pycode,.pyout,input,select,option,title") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const ns = []; while (w.nextNode()) ns.push(w.currentNode);
    ns.forEach(n => {
      const inSvg = !!n.parentElement.closest("svg"), NS = "http://www.w3.org/2000/svg", f = document.createDocumentFragment();
      let last = 0, m; SUB_RE.lastIndex = 0;
      while ((m = SUB_RE.exec(n.data))) {
        f.append(n.data.slice(last, m.index) + m[1] + m[2]);
        let el;
        if (inSvg) { el = document.createElementNS(NS, "tspan"); el.setAttribute("baseline-shift", "sub"); el.setAttribute("font-size", "72%"); }
        else el = document.createElement("sub");
        el.textContent = m[3]; f.append(el); last = SUB_RE.lastIndex;
      }
      f.append(n.data.slice(last)); n.replaceWith(f);
    });
  }
  let subTimer = null; const subTargets = new Set();
  const subObs = typeof MutationObserver !== "undefined" ? new MutationObserver(recs => {
    recs.forEach(r => { const t = r.target.nodeType === 1 ? r.target : r.target.parentElement; if (t) subTargets.add(t); });
    clearTimeout(subTimer); subTimer = setTimeout(() => { subObs.disconnect(); subTargets.forEach(t => t.isConnected && subscripts(t)); subTargets.clear(); subObs.observe(document.body, { childList: true, subtree: true, characterData: true }); }, 30); }) : null;

  /* ---------- init order ---------- */
  math(document.body);
  vecArrows(document.body);
  subscripts(document.querySelector("main") || document.body);
  subObs && subObs.observe(document.body, { childList: true, subtree: true, characterData: true });
  acronyms();
  pylabs();
  keyterms();
  show(cur, false);
  window.Lab = { day, fmt, css, esc, onTheme: f => themeCbs.push(f), math, sliders, plot, svg, copyText, save: () => save(), state };
})();
