/* Progress sync with Supabase for The Road to Japan. Exposes window.Sync.
   The page always works from this browser's storage. When you are signed in, it pulls from Supabase when
   the page opens and when you come back to it, merges with what is here, and saves changes a moment
   after you make them. Finished trainer rounds are queued here and uploaded to the rounds table. */
(function () {
  "use strict";

  const QUEUE_KEY = "roadToJapan.roundsQueue";
  const ANSWERS_KEY = "roadToJapan.answers";   // every answer, kept here (last 3000) and uploaded to the answers table
  const EMAIL_KEY = "roadToJapan.syncEmail";
  let client = null, user = null, hooks = null;
  let status = "off", message = "", lastSynced = 0, timer = null, pulling = null, again = false;

  function set(s, msg) {
    status = s; message = msg || "";
    if (hooks && hooks.onStatus) { try { hooks.onStatus(); } catch (e) {} }
  }

  // ---------- merging two copies of the state ----------
  // Station marks and the trip date carry the time of their last change in state.stamp, so the newer
  // change wins: an untick on one device beats an older tick on another. Marks made before sync existed
  // have no stamp; for those, a tick on either side is kept.
  // Kana scores: each character keeps the copy with more answers. A reset (stamp.kanaReset) drops
  // anything last played before it.
  function merge(a, b) {
    a = a || {}; b = b || {};
    const sa = a.stamp || {}, sb = b.stamp || {};
    const out = { done: {}, fixed: {}, stamp: {}, kana: {}, trip: "", trainer: a.trainer || b.trainer || null,
      updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0) };

    ["done", "fixed"].forEach(bag => {
      const A = a[bag] || {}, B = b[bag] || {};
      const ids = new Set(Object.keys(A).concat(Object.keys(B)));
      Object.keys(sa).concat(Object.keys(sb)).forEach(k => { if (k.indexOf(bag + ":") === 0) ids.add(k.slice(bag.length + 1)); });
      ids.forEach(id => {
        const k = bag + ":" + id, ta = sa[k] || 0, tb = sb[k] || 0;
        const on = ta === tb ? (!!A[id] || !!B[id]) : (tb > ta ? !!B[id] : !!A[id]);
        if (on) out[bag][id] = true;
        if (ta || tb) out.stamp[k] = Math.max(ta, tb);
      });
    });

    const ta = sa.trip || 0, tb = sb.trip || 0;
    out.trip = tb > ta ? (b.trip || "") : ta > tb ? (a.trip || "") : (a.trip || b.trip || "");
    if (ta || tb) out.stamp.trip = Math.max(ta, tb);

    const reset = Math.max(sa.kanaReset || 0, sb.kanaReset || 0);
    if (reset) out.stamp.kanaReset = reset;
    const KA = a.kana || {}, KB = b.kana || {};
    new Set(Object.keys(KA).concat(Object.keys(KB))).forEach(id => {
      const keep = r => r && (r.t || 0) >= reset ? r : null;
      const x = keep(KA[id]), y = keep(KB[id]);
      const r = !x ? y : !y ? x : y.n > x.n ? y : x.n > y.n ? x : ((y.t || 0) > (x.t || 0) ? y : x);
      if (r) out.kana[id] = r;
    });
    return out;
  }

  // Stable JSON for comparing two states, ignoring when they were saved.
  function canon(o) {
    const walk = v => {
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === "object") {
        const r = {};
        Object.keys(v).sort().forEach(k => { if (k !== "updatedAt") r[k] = walk(v[k]); });
        return r;
      }
      return v;
    };
    return JSON.stringify(walk(o || {}));
  }

  // ---------- setup ----------
  function loadLib() {
    return new Promise((resolve, reject) => {
      if (window.supabase && window.supabase.createClient) return resolve();
      const s = document.createElement("script");
      s.src = "vendor/supabase.js";
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Couldn't load the sync library."));
      document.head.appendChild(s);
    });
  }

  async function init(conf, h) {
    hooks = h;
    if (!conf || !conf.url || !conf.key) { set("unconfigured"); return; }
    // Read the address before the library tidies it away, so a failed sign-in link can be explained.
    const linkError = linkProblem(location.hash);
    set("loading");
    try {
      await loadLib();
      client = window.supabase.createClient(conf.url, conf.key, {
        // Supabase's default email has a sign-in link. It comes back to this page with the session in the
        // address (after #); the library saves it and clears the address.
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit", storageKey: "roadToJapan.auth" }
      });
      const { data } = await client.auth.getSession();
      user = data && data.session ? data.session.user : null;
      client.auth.onAuthStateChange((event, session) => {
        const had = !!user;
        user = session ? session.user : null;
        // Supabase asks that other calls are not awaited inside this callback, so pull on the next tick.
        // Only a real sign-out changes the card; the "no session yet" notice at start-up would wipe its message.
        if (!user) { if (event === "SIGNED_OUT") set("signedout"); }
        else if (!had) setTimeout(pull, 0);
      });
    } catch (e) { set("error", e.message || "Couldn't start sync."); return; }

    // A sign-in link that failed (expired or already used) comes back as #error=...; explain it and tidy up.
    if (user) pull(); else set("signedout", linkError);
    document.addEventListener("visibilitychange", () => { if (user) pull(); });
    window.addEventListener("online", () => { if (user) pull(); });
  }

  function linkProblem(h) {
    h = h || "";
    if (!/error_code=|error_description=/.test(h)) return "";
    const p = new URLSearchParams(h.slice(1));
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
    return /expired|invalid/i.test((p.get("error_code") || "") + " " + (p.get("error_description") || ""))
      ? "That sign-in link has expired or was already used. Ask for a new one."
      : "Sign-in didn't work: " + (p.get("error_description") || p.get("error_code") || "unknown error") + ".";
  }

  // ---------- syncing ----------
  // Pull, merge, and save the merged copy to both places. Changes made here go through the same path,
  // so a save never overwrites something another device added since the last pull.
  function pull() {
    if (!user || !client) return Promise.resolve();
    if (pulling) { again = true; return pulling; }
    set("syncing");
    pulling = (async () => {
      try {
        const { data, error } = await client.from("progress").select("data").eq("user_id", user.id).maybeSingle();
        if (error) throw error;
        // Read the local state only now, after the network wait, so a tick made meanwhile is included.
        const local = hooks.getState();
        const remote = data ? data.data : null;
        const merged = merge(local, remote);
        if (canon(merged) !== canon(local)) hooks.setState(merged);
        if (!remote || canon(merged) !== canon(remote)) {
          const { error: e2 } = await client.from("progress")
            .upsert({ user_id: user.id, data: merged, updated_at: new Date().toISOString() });
          if (e2) throw e2;
        }
        await flushRounds();
        lastSynced = Date.now();
        set("synced");
      } catch (e) { fail(e); }
      finally {
        pulling = null;
        if (again) { again = false; setTimeout(pull, 0); }
      }
    })();
    return pulling;
  }

  // Called by the page after every local save.
  function changed() {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(pull, 1200);
  }

  // ---------- trainer rounds ----------
  function readQ() { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]"); } catch (e) { return []; } }
  function writeQ(q) { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) {} }

  function readA() { try { return JSON.parse(localStorage.getItem(ANSWERS_KEY) || "[]"); } catch (e) { return []; } }
  function writeA(a) {
    // Keep the newest 3000; drop uploaded ones first.
    if (a.length > 3000) {
      let extra = a.length - 3000;
      a = a.filter(x => !(x.up && extra > 0 && extra--));
      if (a.length > 3000) a = a.slice(-3000);
    }
    try { localStorage.setItem(ANSWERS_KEY, JSON.stringify(a)); } catch (e) {}
  }

  function logRound(r, answers) {
    const row = Object.assign({
      client_id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10),
      played_at: new Date().toISOString()
    }, r);
    writeQ(readQ().concat([row]).slice(-500));
    if (answers && answers.length) {
      writeA(readA().concat(answers.map((a, i) => Object.assign({}, a,
        { client_id: row.client_id + "-" + i, round_client_id: row.client_id, up: false }))));
    }
    if (user) flushRounds().catch(fail);
  }

  async function flushRounds() {
    const q = readQ();
    if (!q.length || !user || !client) return;
    const rows = q.map(r => Object.assign({}, r, { user_id: user.id }));
    const { error } = await client.from("rounds").upsert(rows, { onConflict: "client_id", ignoreDuplicates: true });
    if (error) throw error;
    const sent = new Set(q.map(r => r.client_id));
    writeQ(readQ().filter(r => !sent.has(r.client_id)));
    await flushAnswers();
  }

  async function flushAnswers() {
    const todo = readA().filter(a => !a.up);
    for (let i = 0; i < todo.length; i += 500) {
      const batch = todo.slice(i, i + 500);
      const rows = batch.map(a => {
        const r = Object.assign({}, a, { user_id: user.id }); delete r.up; return r;
      });
      const { error } = await client.from("answers").upsert(rows, { onConflict: "client_id", ignoreDuplicates: true });
      if (error) throw error;
      const done = new Set(batch.map(a => a.client_id));
      writeA(readA().map(a => done.has(a.client_id) ? Object.assign(a, { up: true }) : a));
    }
  }

  // Pairs you've mixed up in the last 60 days, most frequent first: [{ item, picked_item, times }].
  // Signed in: from the confusion_pairs view (all your devices) plus answers not uploaded yet. Otherwise: this device.
  async function confusions() {
    const since = Date.now() - 60 * 86400000;
    const local = readA().filter(a => !a.correct && a.picked_item && a.picked_item !== a.item && Date.parse(a.answered_at) > since);
    const counts = {};
    const add = (item, picked, n) => { const k = item + "|" + picked; counts[k] = (counts[k] || 0) + n; };
    let fromServer = false;
    if (user && client) {
      try {
        const { data, error } = await client.from("confusion_pairs").select("item,picked_item,times").order("times", { ascending: false }).limit(300);
        if (error) throw error;
        (data || []).forEach(r => add(r.item, r.picked_item, Number(r.times) || 0));
        fromServer = true;
      } catch (e) {}
    }
    local.filter(a => !fromServer || !a.up).forEach(a => add(a.item, a.picked_item, 1));
    return Object.keys(counts).map(k => { const i = k.indexOf("|"); return { item: k.slice(0, i), picked_item: k.slice(i + 1), times: counts[k] }; })
      .sort((a, b) => b.times - a.times);
  }

  // ---------- signing in with email and password ----------
  function savedEmail() { try { return localStorage.getItem(EMAIL_KEY) || ""; } catch (e) { return ""; } }

  function check(email, password) {
    email = (email || "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter your email address.");
    if (!password) throw new Error("Enter your password.");
    try { localStorage.setItem(EMAIL_KEY, email); } catch (e) {}
    return email;
  }

  async function signIn(email, password) {
    email = check(email, password);
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw friendly(error);
    user = (data && data.user) || user;
    await pull();
  }

  async function signOut() {
    try { await client.auth.signOut(); } catch (e) {}
    user = null;
    set("signedout");
  }

  function friendly(e) {
    const code = (e && e.code) || "", m = String(code + " " + ((e && e.message) || ""));
    if (/invalid_credentials|invalid login/i.test(m)) return new Error("That email and password don't match the login in Supabase.");
    if (/user_already_exists|already registered/i.test(m)) return new Error("That email already has an account. Press Sign in instead.");
    if (/email_not_confirmed|not confirmed/i.test(m)) return new Error("This login isn't confirmed. In Supabase, recreate it under Authentication, Users, with Auto Confirm User ticked.");
    if (/weak_password|password should/i.test(m)) return new Error("Supabase wants a stronger password: " + ((e && e.message) || "try a longer one") + ".");
    if (/signup_disabled|sign.?ups? not allowed/i.test(m)) return new Error("New accounts are turned off for this project. Sign in with the account you made.");
    if ((e && e.status === 429) || /rate.?limit/i.test(m)) return new Error("Too many tries for now. Wait a few minutes and try again.");
    return new Error((e && e.message) || "Something went wrong.");
  }

  function fail(e) {
    const m = String((e && e.message) || e || "");
    if (!navigator.onLine || /fetch|network|load failed|timed? ?out/i.test(m))
      set("offline", "Can't reach Supabase right now. Your progress is saved here and will sync when it can. If this lasts more than a day, the project may be paused: resume it in the Supabase dashboard.");
    else if (/jwt|401|not authenticated|refresh token/i.test(m)) { user = null; set("signedout", "Your sign-in expired. Sign in again to keep syncing."); }
    else set("error", "Sync failed: " + m);
  }

  window.Sync = {
    init, changed, pull, logRound, confusions, signIn, signOut,
    info: () => ({ status, message, lastSynced, email: user ? user.email : "", savedEmail: savedEmail(), queued: readQ().length,
      answersWaiting: readA().filter(a => !a.up).length }),
    _merge: merge
  };
})();
