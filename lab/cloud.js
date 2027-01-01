/* TamAir Lab accounts: sign-in check + saving progress to the learner's account.
   Loaded first in <head> on every public lab page. The lessons keep using localStorage exactly as they do
   locally; this file copies those "tamair-*" entries to and from Firestore at users/<uid>/data/<key>.
   Merging is three-way (last synced copy, this browser, account), so two devices don't erase each other.
   People sign in with Google, or with an email or username and a password. Firebase Authentication handles both. */
(function () {
  "use strict";
  const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
  const BASE = new URL(".", document.currentScript.src).href;
  const IS_LOGIN = document.documentElement.hasAttribute("data-lab-login");
  const KEY_RE = /^tamair-(day\d{1,2}|progress|activity|timelog|timer|questions)$/;
  const OWNER = "tamair-owner", BASEKEY = "tamair-base:", MAIL = "@lab.tamairclub.com";
  const LS = window.localStorage, rawSet = Storage.prototype.setItem;
  const put = (k, v) => rawSet.call(LS, k, v);
  const keysNow = () => Object.keys(LS).filter(k => KEY_RE.test(k));
  const owner = () => { try { return JSON.parse(LS.getItem(OWNER)); } catch (e) { return null; } };
  const me = owner();

  /* ---------- three-way merge ---------- */
  const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const same = (a, b) => {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
    if (!isObj(a) || !isObj(b)) return false;
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && same(a[k], b[k]));
  };
  function merge(base, mine, theirs) {
    if (same(mine, theirs) || same(base, theirs)) return mine;
    if (same(base, mine)) return theirs;
    if (isObj(mine) && isObj(theirs)) {
      const b = isObj(base) ? base : {}, out = {};
      new Set([...Object.keys(theirs), ...Object.keys(mine)]).forEach(k => {
        const v = merge(b[k], mine[k], theirs[k]); if (v !== undefined) out[k] = v;
      });
      return out;
    }
    if (Array.isArray(mine) && Array.isArray(theirs)) return theirs.concat(mine.filter(x => !theirs.some(y => same(x, y))));
    if (typeof mine === "number" && typeof theirs === "number") return Math.max(mine, theirs);   // counts and study time never go backwards
    return mine === undefined ? theirs : mine;
  }
  const parse = s => { if (s == null) return undefined; try { return JSON.parse(s); } catch (e) { return undefined; } };
  const dirty = k => !same(parse(LS.getItem(k)), parse(LS.getItem(BASEKEY + k)));

  function clearLocal() { Object.keys(LS).filter(k => KEY_RE.test(k) || k.startsWith(BASEKEY) || k === OWNER).forEach(k => LS.removeItem(k)); }

  /* ---------- Firebase (loaded only when needed) ---------- */
  let fbp = null;
  function firebase() {
    if (!fbp) fbp = (async () => {
      const cfg = window.LAB_FIREBASE;
      if (!cfg || !cfg.apiKey || cfg.apiKey === "PASTE_ME") throw Object.assign(new Error("Firebase is not set up yet"), { code: "lab/not-configured" });
      const [A, U, F] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore-lite.js")]);
      const app = A.initializeApp(cfg), auth = U.getAuth(app), db = F.getFirestore(app);
      if (cfg.emulator) { U.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); F.connectFirestoreEmulator(db, "127.0.0.1", 8080); }
      await auth.authStateReady();
      return { U, F, auth, db };
    })().catch(e => { fbp = null; throw e; });
    return fbp;
  }
  const col = (fb, uid) => fb.F.collection(fb.db, "users", uid, "data");

  /* Sync one entry. Returns true if the account had something newer that changed this browser's copy. */
  async function syncKey(fb, uid, k) {
    /* Someone else may have signed in from another tab: never send their work to this account. */
    const stillMine = () => (owner() || {}).uid === uid;
    if (!stillMine()) return false;
    const mine = parse(LS.getItem(k)), base = parse(LS.getItem(BASEKEY + k)), ref = fb.F.doc(col(fb, uid), k);
    const merged = await fb.F.runTransaction(fb.db, async tx => {
      const s = await tx.get(ref), theirs = s.exists() ? parse(s.data().v) : undefined;
      const m = merge(base, mine, theirs);
      if (m !== undefined && !same(m, theirs) && stillMine()) tx.set(ref, { v: JSON.stringify(m), t: fb.F.serverTimestamp() });
      return m;
    });
    if (merged === undefined || !stillMine()) return false;
    const now = parse(LS.getItem(k));             // the learner may have typed while we were waiting
    const next = merge(mine, now, merged);
    if (!same(next, now)) put(k, JSON.stringify(next));
    put(BASEKEY + k, JSON.stringify(merged));
    return !same(merged, mine);
  }
  /* One sync at a time, across all open tabs where the browser supports it. */
  let chain = Promise.resolve();
  const exclusive = fn => { const run = () => navigator.locks ? navigator.locks.request("tamair-sync", fn) : fn(); const p = chain.then(run, run); chain = p.catch(() => {}); return p; };

  const pull = uid => exclusive(async () => {
    const fb = await firebase(), snap = await fb.F.getDocs(col(fb, uid)), changed = [], remote = {};
    snap.forEach(d => { if (KEY_RE.test(d.id)) remote[d.id] = parse(d.data().v); });
    for (const k of new Set([...Object.keys(remote), ...keysNow()])) {
      if (same(remote[k], parse(LS.getItem(k))) ) { if (remote[k] !== undefined) put(BASEKEY + k, JSON.stringify(remote[k])); continue; }
      if (await syncKey(fb, uid, k)) changed.push(k);
    }
    return changed;
  });
  const push = uid => exclusive(async () => { const fb = await firebase(), changed = []; for (const k of keysNow()) if (dirty(k) && await syncKey(fb, uid, k)) changed.push(k); return changed; });

  /* ---------- API used by the sign-in page ---------- */
  const mail = name => name.includes("@") ? name.toLowerCase() : name.toLowerCase() + MAIL;   // plain usernames get an internal address
  const hasPassword = u => u.providerData.some(p => p.providerId === "password");
  const nameOf = u => hasPassword(u) ? u.email.split("@")[0] : (u.displayName || u.email || "learner").split(/[ @]/)[0];
  async function enter(user) {
    const old = owner();
    if (!old || old.uid !== user.uid) {
      if (old && keysNow().some(dirty) && !confirm(`This browser still has work from "${old.name}" that was not saved to their account. Continue and remove it?`)) {
        const fb = await firebase(); await fb.U.signOut(fb.auth); throw Object.assign(new Error("cancelled"), { code: "lab/cancelled" });
      }
      clearLocal();
    }
    put(OWNER, JSON.stringify({ uid: user.uid, name: nameOf(user) }));
    await pull(user.uid);
  }
  async function reauth(pw) {
    const fb = await firebase(), u = fb.auth.currentUser;
    if (!hasPassword(u)) { await fb.U.reauthenticateWithPopup(u, new fb.U.GoogleAuthProvider()); return { fb, u }; }
    await fb.U.reauthenticateWithCredential(u, fb.U.EmailAuthProvider.credential(u.email, pw)); return { fb, u };
  }
  window.LabCloud = {
    owner, KEY_RE, merge, put,
    async current() { const fb = await firebase(); return fb.auth.currentUser; },
    async signUp(name, pw) {
      const fb = await firebase(), user = (await fb.U.createUserWithEmailAndPassword(fb.auth, mail(name), pw)).user;
      if (name.includes("@")) fb.U.sendEmailVerification(user).catch(e => console.warn("confirmation email not sent", e));
      await enter(user);
    },
    async sendReset(email) {
      const fb = await firebase();
      try { await fb.U.sendPasswordResetEmail(fb.auth, mail(email)); } catch (e) { if (e.code !== "auth/user-not-found") throw e; }   // never reveal who has an account
    },
    async signIn(name, pw) { const fb = await firebase(); await enter((await fb.U.signInWithEmailAndPassword(fb.auth, mail(name), pw)).user); },
    async google() {
      const fb = await firebase(), provider = new fb.U.GoogleAuthProvider(); provider.setCustomParameters({ prompt: "select_account" });
      const r = await fb.U.signInWithPopup(fb.auth, provider);
      if (fb.U.getAdditionalUserInfo(r).isNewUser && !confirm("Are you 13 or older?\n\nPress OK if you are. You need to be 13 to have an account.")) {
        await fb.U.deleteUser(r.user); throw Object.assign(new Error("under 13"), { code: "lab/age" });
      }
      await enter(r.user);
    },
    async usesPassword() { const fb = await firebase(); return !!fb.auth.currentUser && hasPassword(fb.auth.currentUser); },
    async resume() { const fb = await firebase(); if (fb.auth.currentUser) await enter(fb.auth.currentUser); },
    async signOut() {
      const fb = await firebase(), o = owner();
      if (o && fb.auth.currentUser) {
        try { await push(o.uid); } catch (e) { if (!confirm("Your latest work could not be saved to your account (no connection?). Sign out anyway and lose it?")) return false; }
      }
      clearLocal(); await fb.U.signOut(fb.auth); return true;
    },
    async changePassword(oldPw, newPw) { const { fb, u } = await reauth(oldPw); await fb.U.updatePassword(u, newPw); },
    async deleteAccount(pw) {
      const { fb, u } = await reauth(pw);
      await exclusive(async () => {
        const s = await fb.F.getDocs(col(fb, u.uid)); await Promise.all(s.docs.map(d => fb.F.deleteDoc(d.ref)));
        await fb.U.deleteUser(u); clearLocal();
      });
    },
    push: () => push(owner().uid)
  };
  if (IS_LOGIN) return;

  /* ---------- lab pages: must be signed in ---------- */
  const toLogin = () => { document.documentElement.style.display = "none"; location.replace(BASE + "index.html?next=" + encodeURIComponent(location.href.slice(BASE.length))); };
  if (!me) { toLogin(); return; }

  let timer = 0, firstDirty = 0;
  const schedule = () => { firstDirty = firstDirty || Date.now(); clearTimeout(timer); timer = setTimeout(flush, Math.max(0, Math.min(3000, firstDirty + 20000 - Date.now()))); status("saving"); };
  async function flush() {
    clearTimeout(timer); firstDirty = 0;
    try { arrived(await push(me.uid)); status(keysNow().some(dirty) ? "saving" : "saved"); }
    catch (e) { console.warn("TamAir Lab: saving to the account failed", e); status("local"); clearTimeout(timer); timer = setTimeout(flush, 30000); }
  }
  /* A page left open after someone else signs in must never write into the new person's data. */
  Storage.prototype.setItem = function (k, v) {
    if (this === LS && KEY_RE.test(k)) {
      if ((owner() || {}).uid !== me.uid) { toLogin(); return; }
      const before = LS.getItem(k); rawSet.call(this, k, v); if (before !== String(v)) schedule(); return;
    }
    return rawSet.call(this, k, v);
  };
  window.addEventListener("storage", e => { if ((e.key === OWNER || e.key === null) && (owner() || {}).uid !== me.uid) toLogin(); });
  window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
  /* Coming back to a page that stayed open: fetch what other devices saved meanwhile. */
  let lastPull = Date.now();
  async function back() {
    if (document.visibilityState === "hidden") { if (keysNow().some(dirty)) flush(); return; }
    if (Date.now() - lastPull < 5000) return;
    lastPull = Date.now();
    try { arrived(await pull(me.uid)); status("saved"); } catch (e) { status("local"); }
  }
  document.addEventListener("visibilitychange", back); window.addEventListener("focus", back);

  /* Work from another device changed what this page shows: reload, but never while the learner is typing,
     and at most once per 10 s so it can never loop. */
  let stale = false;
  function arrived(changed) {
    const day = document.body.dataset.day;
    const shown = day !== undefined ? k => k === "tamair-day" + Number(day) : () => !document.body.dataset.glossary;
    if (changed.some(shown)) stale = true;
    reloadIfStale();
  }
  function reloadIfStale() {
    if (!stale) return;
    const a = document.activeElement, q = document.getElementById("newq");
    if ((a && a.matches("textarea, input[type=text], input[type=number]")) || (q && q.value.trim())) return;
    if (Date.now() - Number(sessionStorage.getItem("tamair-reloaded") || 0) < 10000) return;
    sessionStorage.setItem("tamair-reloaded", Date.now()); location.reload();
  }
  document.addEventListener("focusout", () => setTimeout(reloadIfStale, 50));
  window.addEventListener("online", flush);

  let state = "loading", pill = null;
  const TEXT = { loading: "Opening your account…", saving: "Saving…", saved: "Saved to your account", local: "Not saved to your account yet. Kept in this browser, will retry." };
  function status(s) { state = s; if (!pill) return; pill.querySelector("span").textContent = TEXT[s]; pill.style.background = s === "local" ? "#8a5a00" : "#0b2a47"; }
  document.addEventListener("DOMContentLoaded", () => {
    pill = document.createElement("a"); pill.id = "labaccount"; pill.href = BASE + "index.html"; pill.title = "Your account";
    pill.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:900;color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:10px;padding:6px 12px;font:13px/1.35 Inter,system-ui,sans-serif;text-decoration:none;max-width:min(300px,70vw)";
    const b = document.createElement("b"); b.textContent = me.name; pill.append(b, " · ", document.createElement("span")); document.body.appendChild(pill); status(state);
    start();
  });
  async function start() {
    try {
      const fb = await firebase();
      if (!fb.auth.currentUser || fb.auth.currentUser.uid !== me.uid) { toLogin(); return; }
      const changed = await pull(me.uid);
      status("saved"); arrived(changed);
    } catch (e) { console.warn("TamAir Lab: account not reachable", e); status("local"); timer = setTimeout(flush, 30000); }
  }
})();
