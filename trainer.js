/* Kana trainer for The Road to Japan. Exposes window.KanaTrainer. */
(function () {
  "use strict";

  // ---------- tables (hiragana; katakana is generated) ----------
  // "_" is an empty cell in the chart layout.
  const BASIC = {
    a: "あ a,い i,う u,え e,お o",
    k: "か ka,き ki,く ku,け ke,こ ko",
    s: "さ sa,し shi,す su,せ se,そ so",
    t: "た ta,ち chi,つ tsu,て te,と to",
    n: "な na,に ni,ぬ nu,ね ne,の no",
    h: "は ha,ひ hi,ふ fu,へ he,ほ ho",
    m: "ま ma,み mi,む mu,め me,も mo",
    y: "や ya,_,ゆ yu,_,よ yo",
    r: "ら ra,り ri,る ru,れ re,ろ ro",
    w: "わ wa,_,_,_,を wo,ん n"
  };
  const DAKU = {
    g: "が ga,ぎ gi,ぐ gu,げ ge,ご go",
    z: "ざ za,じ ji,ず zu,ぜ ze,ぞ zo",
    d: "だ da,ぢ ji,づ zu,で de,ど do",
    b: "ば ba,び bi,ぶ bu,べ be,ぼ bo",
    p: "ぱ pa,ぴ pi,ぷ pu,ぺ pe,ぽ po"
  };
  const COMBO_BASES = "き ky,し sh,ち ch,に ny,ひ hy,み my,り ry,ぎ gy,じ j,び by,ぴ py";
  const EXT = "ティ ti,ディ di,デュ dyu,ファ fa,フィ fi,フェ fe,フォ fo,ウィ wi,ウェ we,シェ she,ジェ je,チェ che,ヴ vu";

  // Other spellings accepted when typing.
  const ALT = {
    shi: ["si"], chi: ["ti"], tsu: ["tu"], fu: ["hu"], ji: ["zi"], wo: ["o"], n: ["nn"],
    sha: ["sya"], shu: ["syu"], sho: ["syo"],
    cha: ["tya", "cya"], chu: ["tyu", "cyu"], cho: ["tyo", "cyo"],
    ja: ["zya", "jya"], ju: ["zyu", "jyu"], jo: ["zyo", "jyo"]
  };
  const EXTRA = { "ぢ": ["di"], "づ": ["du"] };

  // Characters learners mix up. Used for the Look-alikes set and as wrong options.
  const LOOK_H = ["さち", "ぬめ", "われね", "るろ", "はほけ", "いり", "あおめ", "まも", "きさ", "こに", "ばぱ", "ぼぽ"];
  const LOOK_K = ["シツ", "ソン", "シソ", "ツン", "クケタ", "ウワフ", "チテ", "スヌ", "コユロ", "アマ", "ナメ", "ルレ", "セヤ"];

  const ROWS = Object.keys(BASIC);
  const PRESETS = {
    "h-basic": { script: "h", sets: ROWS.slice() },
    "h-marks": { script: "h", sets: ["daku", "combo"] },
    "h-combo": { script: "h", sets: ["combo"] },
    "h-look": { script: "h", sets: ["look"], mode: "rev" },
    "k-basic": { script: "k", sets: ROWS.slice() },
    "k-ext": { script: "k", sets: ["ext", "daku", "combo"] },
    "k-look": { script: "k", sets: ["look"], mode: "rev" }
  };

  const toKata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

  function parse(str) {
    return str.split(",").map(p => {
      if (p === "_") return null;
      const i = p.indexOf(" ");
      return { kana: p.slice(0, i), roma: p.slice(i + 1) };
    });
  }

  const SECTIONS = [
    { title: "Basic", cols: 5, rows: ROWS.map(r => ({ set: r, str: BASIC[r] })) },
    { title: "Dakuten and handakuten", cols: 5, rows: Object.keys(DAKU).map(r => ({ set: "daku", str: DAKU[r] })) },
    {
      title: "Combinations", cols: 3,
      rows: parse(COMBO_BASES).map(b => ({
        set: "combo",
        str: [["ゃ", "a"], ["ゅ", "u"], ["ょ", "o"]].map(v => b.kana + v[0] + " " + b.roma + v[1]).join(",")
      }))
    },
    { title: "Extended katakana", cols: 4, kataOnly: true, rows: [{ set: "ext", str: EXT }] }
  ];

  const ITEMS = [], BY_ID = {}, LAYOUT = { h: [], k: [] }, LOOK = {};
  ["h", "k"].forEach(script => {
    SECTIONS.forEach(sec => {
      if (sec.kataOnly && script === "h") return;
      LAYOUT[script].push({
        sec,
        rows: sec.rows.map(row => parse(row.str).map(c => {
          if (!c) return null;
          const kana = script === "k" ? toKata(c.kana) : c.kana;
          const id = script + ":" + kana;
          if (!BY_ID[id]) {
            const it = {
              id, kana, script, roma: c.roma, set: row.set,
              ok: [c.roma].concat(ALT[c.roma] || [], EXTRA[toHira(kana)] || [])
            };
            ITEMS.push(it); BY_ID[id] = it;
          }
          return BY_ID[id];
        }))
      });
    });
  });
  [["h", LOOK_H], ["k", LOOK_K]].forEach(([script, groups]) => groups.forEach(g => {
    const ids = Array.from(g).map(ch => script + ":" + ch).filter(id => BY_ID[id]);
    ids.forEach(id => {
      LOOK[id] = LOOK[id] || [];
      ids.forEach(o => { if (o !== id && LOOK[id].indexOf(o) < 0) LOOK[id].push(o); });
    });
  }));

  // ---------- scoring ----------
  // Each character keeps its last six answers as a string of 1s and 0s.
  function level(rec) {
    if (!rec || !rec.h) return "new";
    const h = rec.h;
    if (h.length >= 4 && h.slice(-4) === "1111") return "strong";
    const ones = h.split("").filter(c => c === "1").length;
    return ones / h.length < 0.6 ? "weak" : "shaky";
  }
  function weight(rec) {
    const lv = level(rec);
    if (lv === "new") return 3;
    if (lv === "strong") return 0.6;
    return 1.2 + rec.h.split("").filter(c => c === "0").length * 1.5;
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Two characters collide if either answer would be right for the other (し and シ, じ and ぢ).
  function collide(a, b) { return a.ok.indexOf(b.roma) >= 0 || b.ok.indexOf(a.roma) >= 0; }

  function buildPool(c) {
    const scripts = c.script === "b" ? ["h", "k"] : [c.script];
    const look = c.sets.indexOf("look") >= 0;
    return ITEMS.filter(it => scripts.indexOf(it.script) >= 0 && (c.sets.indexOf(it.set) >= 0 || (look && LOOK[it.id])));
  }

  function pick(pool, recent, stats) {
    let cands = pool.filter(it => recent.indexOf(it.id) < 0);
    if (!cands.length) cands = pool;
    const ws = cands.map(it => weight(stats[it.id]));
    let r = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < cands.length; i++) { r -= ws[i]; if (r <= 0) return cands[i]; }
    return cands[cands.length - 1];
  }

  // Four options: the answer, then look-alikes, same row, the pool, then anything in the same script.
  function options(target, pool) {
    const picks = [target];
    const tryAdd = c => {
      if (!c || picks.length >= 4) return;
      if (picks.some(p => p === c || collide(p, c))) return;
      picks.push(c);
    };
    // Prefer characters you chose to practise, so early rows are not padded with kana you have not met yet.
    const look = shuffle((LOOK[target.id] || []).map(id => BY_ID[id]));
    const inPool = c => pool.indexOf(c) >= 0;
    look.filter(inPool).slice(0, 2).forEach(tryAdd);
    shuffle(pool.filter(i => i.set === target.set)).slice(0, 2).forEach(tryAdd);
    shuffle(pool.slice()).forEach(tryAdd);
    look.forEach(tryAdd);
    shuffle(ITEMS.filter(i => i.script === target.script && i.set === target.set)).forEach(tryAdd);
    shuffle(ITEMS.filter(i => i.script === target.script)).forEach(tryAdd);
    return shuffle(picks);
  }

  // ぢ and づ are read "ji" and "zu", the same as じ and ず, so they make misleading Reverse prompts.
  const isRare = it => ["ぢ", "づ"].indexOf(toHira(it.kana)) >= 0;
  // Correct answers slower than this are listed as "slow" after a round.
  const SLOW_MS = { tap: 3000, rev: 3000, type: 5000 };

  // ---------- speech ----------
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
  let jaVoice = null;
  function findVoice() {
    try { jaVoice = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang))[0] || null; } catch (e) { jaVoice = null; }
  }
  if (canSpeak) { findVoice(); try { speechSynthesis.addEventListener("voiceschanged", findVoice); } catch (e) {} }
  function speak(text) {
    if (!canSpeak) return;
    try {
      if (!jaVoice) findVoice();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP"; if (jaVoice) u.voice = jaVoice; u.rate = 0.8;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ---------- view ----------
  let app, ctx, session = null, keyBound = false, backTo = "#";
  const $ = id => document.getElementById(id);
  const cfg = () => ctx.state.trainer;
  const esc = s => ctx.esc(s);

  function render(el, c, presetName) {
    app = el; ctx = c; session = null;
    const st = ctx.state;
    st.kana = st.kana || {};
    st.trainer = Object.assign({ script: "h", mode: "tap", sets: ROWS.slice(), len: 20, sound: true }, st.trainer || {});
    backTo = "#";
    if (presetName && PRESETS[presetName]) {
      Object.assign(st.trainer, JSON.parse(JSON.stringify(PRESETS[presetName])));
      backTo = "#kana";
    }
    ctx.save();
    if (!keyBound) { document.addEventListener("keydown", onKey); keyBound = true; }
    showSetup();
  }

  function seg(key, opts) {
    return '<div class="seg sm">' + opts.map(o =>
      `<button data-k="${key}" data-v="${o[0]}" class="${String(cfg()[key]) === String(o[0]) ? "on" : ""}">${o[1]}</button>`
    ).join("") + "</div>";
  }

  const MODE_DESC = {
    tap: "See the kana, tap the rōmaji.",
    type: "See the kana, type the rōmaji. Accepts shi or si, tsu or tu, and so on.",
    rev: "See the rōmaji, tap the kana. Best for telling look-alikes apart."
  };

  function showSetup() {
    session = null;
    const c = cfg();
    const sc = c.script === "k" ? "k" : "h";
    const conv = s => sc === "k" ? toKata(s) : s;
    const pills = ROWS.map(r => [r, conv(BASIC[r].split(" ")[0])])
      .concat([["daku", conv("が") + " Dakuten"], ["combo", conv("きゃ") + " Combos"]]);
    if (c.script !== "h") pills.push(["ext", "ティ Extended"]);
    pills.push(["look", (sc === "k" ? "シ≠ツ" : "さ≠ち") + " Look-alikes"]);
    const pool = buildPool(c);

    let h = `<a class="back" href="${backTo}">← ${backTo === "#kana" ? "Kana line" : "All lines"}</a>
      <div class="bhead"><h1>Kana trainer <span class="jp">練習</span></h1>
      <p class="why">Drill the characters until reading them is automatic. Weak and new characters come up more often.</p></div>
      <div class="card">
        <div class="lbl">Script</div>${seg("script", [["h", "ひらがな"], ["k", "カタカナ"], ["b", "Both"]])}
        <div class="lbl">Mode</div>${seg("mode", [["tap", "Tap"], ["type", "Type"], ["rev", "Reverse"]])}
        <p class="desc">${MODE_DESC[c.mode] || ""}</p>
        <div class="lbl">Characters <button class="linkbtn" id="allrows">all basic</button> <button class="linkbtn" id="clearsets">clear</button></div>
        <div class="pills">${pills.map(p => `<button class="pill ${c.sets.indexOf(p[0]) >= 0 ? "on" : ""}" data-set="${p[0]}">${esc(p[1])}</button>`).join("")}</div>
        <div class="lbl">Length</div>${seg("len", [[20, "20"], [50, "50"], [0, "No limit"]])}
        ${canSpeak ? `<label class="desc" style="display:block;margin-top:14px"><input type="checkbox" id="snd" ${c.sound ? "checked" : ""}> Say each character aloud after you answer</label>` : ""}
        <button class="act" id="start" ${pool.length ? "" : "disabled"}>${pool.length ? "Start · " + pool.length + " characters" : "Pick at least one set"}</button>
      </div>
      <div class="card"><h2>Your chart</h2>${chartHtml()}</div>`;
    app.innerHTML = h;

    app.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      c[k] = k === "len" ? Number(b.dataset.v) : b.dataset.v;
      ctx.save(); showSetup();
    });
    app.querySelectorAll("[data-set]").forEach(b => b.onclick = () => {
      const s = b.dataset.set, i = c.sets.indexOf(s);
      if (i >= 0) c.sets.splice(i, 1); else c.sets.push(s);
      ctx.save(); showSetup();
    });
    $("allrows").onclick = () => { ROWS.forEach(r => { if (c.sets.indexOf(r) < 0) c.sets.push(r); }); ctx.save(); showSetup(); };
    $("clearsets").onclick = () => { c.sets = []; ctx.save(); showSetup(); };
    if ($("snd")) $("snd").onchange = e => { c.sound = e.target.checked; ctx.save(); };
    $("start").onclick = () => start();
    wireSay();
  }

  function chartHtml() {
    const scripts = cfg().script === "b" ? ["h", "k"] : [cfg().script];
    const stats = ctx.state.kana;
    let h = '<div class="legend"><span><i class="strong"></i>Strong</span><span><i class="shaky"></i>Shaky</span>' +
      '<span><i class="weak"></i>Weak</span><span><i></i>Not tried</span></div>';
    if (canSpeak) h += '<p class="desc" style="margin:0 0 6px">Tap a character to hear it.</p>';
    scripts.forEach(s => {
      if (scripts.length > 1) h += `<div class="lbl">${s === "h" ? "Hiragana" : "Katakana"}</div>`;
      LAYOUT[s].forEach(block => {
        h += `<div class="sec-t">${block.sec.title}</div><div class="kgrid" style="grid-template-columns:repeat(${block.sec.cols},1fr)">`;
        block.rows.forEach(row => row.forEach(it => {
          h += it
            ? `<button class="cell ${level(stats[it.id])}" data-say="${it.kana}"><b>${it.kana}</b><small>${it.roma}</small></button>`
            : '<span class="cell blank"></span>';
        }));
        h += "</div>";
      });
    });
    return h;
  }

  function wireSay() {
    app.querySelectorAll("[data-say]").forEach(b => b.onclick = () => speak(b.dataset.say));
  }

  // ---------- quiz ----------
  function start(custom) {
    const pool = custom || buildPool(cfg());
    if (!pool.length) return;
    session = {
      pool, custom, len: cfg().len, asked: 0, right: 0, start: Date.now(), missed: {}, recent: [],
      target: null, locked: false, mode: cfg().mode,
      both: new Set(pool.map(p => p.script)).size > 1,
      lookOnly: !custom && cfg().sets.length === 1 && cfg().sets[0] === "look",
      due: [], times: [], shownAt: 0
    };
    const typing = session.mode === "type";
    app.innerHTML = `
      <div class="qtop"><span id="qprog"></span><button class="linkbtn" id="qend">End</button></div>
      <div class="bar"><i id="qbar" style="width:0"></i></div>
      <div class="card qcard">
        <div id="qprompt" class="qprompt"></div>
        <div id="qhint" class="small"></div>
        ${typing
          ? '<form id="qform" autocomplete="off"><input id="qin" type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Rōmaji"><button type="submit">Check</button></form>'
          : '<div id="qopts" class="qopts"></div>'}
        <div id="qfb" class="qfb"></div>
        <button id="qnext" class="act" hidden>Next</button>
      </div>`;
    $("qend").onclick = () => { if (session && session.asked) showResults(); else showSetup(); };
    $("qnext").onclick = () => next();
    if (typing) {
      $("qform").onsubmit = e => {
        e.preventDefault();
        if (!session) return;
        if (session.locked) { next(); return; }
        const v = $("qin").value.trim().toLowerCase().replace(/\s+/g, "");
        if (!v) return;
        const t = session.target;
        // A Japanese keyboard turns "ka" into か as you type, so accept the kana itself too.
        finish(t.ok.indexOf(v) >= 0 || toHira(v) === toHira(t.kana), v);
      };
    }
    next();
  }

  function next() {
    const s = session;
    if (!s || !$("qprompt")) { session = null; return; }
    if (s.len && s.asked >= s.len) { showResults(); return; }
    // A missed character comes back three questions later, before it fades.
    let t = null;
    const di = s.due.findIndex(d => d.at <= s.asked);
    if (di >= 0) { t = BY_ID[s.due[di].id]; s.due.splice(di, 1); }
    if (!t) {
      let pool = s.pool;
      if (s.mode === "rev") { const p = pool.filter(i => !isRare(i)); if (p.length) pool = p; }
      t = pick(pool, s.recent, ctx.state.kana);
    }
    s.recent.push(t.id);
    const win = Math.min(4, s.pool.length - 1);
    while (s.recent.length > win) s.recent.shift();
    s.target = t; s.locked = false;

    const p = $("qprompt");
    p.textContent = s.mode === "rev" ? t.roma : t.kana;
    p.className = "qprompt" + (s.mode === "rev" ? " roma" : "");
    $("qhint").textContent = s.mode === "rev" && s.both ? (t.script === "h" ? "in hiragana" : "in katakana") : "";
    $("qfb").textContent = ""; $("qfb").className = "qfb";
    $("qnext").hidden = true;

    if (s.mode === "type") {
      const inp = $("qin"); inp.value = ""; inp.focus();
    } else {
      const opts = options(t, s.pool);
      s.opts = opts;
      const box = $("qopts");
      box.innerHTML = opts.map((o, i) =>
        `<button class="opt ${s.mode === "rev" ? "kana" : ""}" data-i="${i}">${s.mode === "rev" ? o.kana : o.roma}</button>`).join("");
      Array.from(box.children).forEach((b, i) => b.onclick = () => {
        if (s.locked) return;
        const o = opts[i], right = o.id === t.id;
        b.classList.add(right ? "right" : "wrong");
        if (!right) {
          const k = opts.indexOf(t);
          if (k >= 0) box.children[k].classList.add("right");
        }
        finish(right, s.mode === "rev" ? `${o.kana} (${o.roma})` : `${o.roma} (${o.kana})`);
      });
    }
    s.shownAt = Date.now();
    updateProg();
  }

  function finish(correct, picked) {
    const s = session, t = s.target;
    s.locked = true; s.asked++;
    s.times.push({ id: t.id, ms: Date.now() - s.shownAt, ok: correct });
    if (correct) s.right++;
    else {
      s.missed[t.id] = (s.missed[t.id] || 0) + 1;
      if (!s.due.some(d => d.id === t.id)) s.due.push({ id: t.id, at: s.asked + 3 });
    }
    const stats = ctx.state.kana;
    const rec = stats[t.id] || (stats[t.id] = { h: "", n: 0 });
    rec.h = (rec.h + (correct ? "1" : "0")).slice(-6); rec.n++;
    ctx.save();
    if (cfg().sound) speak(t.kana);

    const fb = $("qfb");
    if (correct) {
      fb.textContent = `✓ ${t.kana} = ${t.roma}`; fb.className = "qfb good";
      setTimeout(() => { if (session === s && s.target === t && s.locked) next(); }, s.mode === "type" ? 450 : 650);
    } else {
      fb.textContent = `✗ ${t.kana} is ${t.roma}. You picked ${picked}.`; fb.className = "qfb bad";
      $("qnext").hidden = false;
      if (s.mode !== "type") $("qnext").focus({ preventScroll: true });
    }
    updateProg();
  }

  function updateProg() {
    const s = session;
    $("qprog").textContent = (s.len ? `${s.asked} / ${s.len}` : `${s.asked} answered`) + ` · ${s.right} right`;
    $("qbar").style.width = (s.len ? Math.round((s.asked / s.len) * 100) : (s.asked ? Math.round((s.right / s.asked) * 100) : 0)) + "%";
  }

  function onKey(e) {
    const s = session;
    if (!s || !$("qprompt")) return;
    if (e.target && e.target.id === "qin") return;
    if (s.locked && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); return; }
    const n = parseInt(e.key, 10);
    if (!s.locked && n >= 1 && n <= 4 && s.mode !== "type") {
      const b = document.querySelector(`#qopts [data-i="${n - 1}"]`);
      if (b) b.click();
    }
  }

  function fmt(secs) { return Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"); }

  function showResults() {
    const s = session;
    session = null;
    const secs = Math.max(1, Math.round((Date.now() - s.start) / 1000));
    const missed = Object.keys(s.missed).map(id => BY_ID[id]).sort((a, b) => s.missed[b.id] - s.missed[a.id]);
    const perfect = s.asked >= 20 && s.right === s.asked;
    // Answer time only counts from showing the character to answering, not the feedback pauses.
    const avg = s.times.reduce((a, x) => a + x.ms, 0) / Math.max(1, s.times.length) / 1000;
    // Slow: right, but slower than reading should be. Each character's slowest correct answer, slowest first.
    const slowest = {};
    s.times.forEach(x => { if (x.ok && !s.missed[x.id] && x.ms > SLOW_MS[s.mode] && !(slowest[x.id] > x.ms)) slowest[x.id] = x.ms; });
    const slow = Object.keys(slowest).sort((a, b) => slowest[b] - slowest[a]).slice(0, 6).map(id => BY_ID[id]);
    // Drill the misses with their look-alikes, so you practise telling them apart, plus the slow ones.
    const drill = [];
    const addD = it => { if (it && drill.indexOf(it) < 0) drill.push(it); };
    missed.forEach(it => [it.id].concat(LOOK[it.id] || []).forEach(id => addD(BY_ID[id])));
    slow.forEach(addD);

    let note = "";
    if (perfect && s.lookOnly) note = "No mistakes in 20 or more look-alikes. That meets the Common mistakes proof, so you can mark it fixed.";
    else if (perfect && s.mode === "type") note = "No mistakes in 20 or more, recalling each sound yourself. That covers the reading part of the station's proof.";
    else if (perfect) note = "No mistakes in 20 or more. Try Type mode next: recalling the sound yourself is harder than picking it from four.";

    const pill = (it, extra) => `<button class="pill" data-say="${it.kana}"><span class="kana">${it.kana}</span> ${it.roma}${extra || ""}</button>`;

    app.innerHTML = `
      <div class="bhead"><h1>${perfect ? "Clean run" : "Done"}</h1></div>
      <div class="card" style="text-align:center">
        <div class="big">${s.right} / ${s.asked}</div>
        <div class="small" style="margin-top:8px">${fmt(secs)} · ${avg.toFixed(1)} s average answer</div>
        ${note ? `<p class="desc">${note}</p>` : ""}
      </div>
      ${missed.length || slow.length ? `<div class="card"><h2>To work on</h2>
        ${missed.length ? `<div class="lbl">Missed</div><div class="pills">${missed.map(it => pill(it, s.missed[it.id] > 1 ? " ×" + s.missed[it.id] : "")).join("")}</div>` : ""}
        ${slow.length ? `<div class="lbl">Right but slow</div><div class="pills">${slow.map(it => pill(it, ` · ${(slowest[it.id] / 1000).toFixed(1)}s`)).join("")}</div>` : ""}
        </div>
        <button class="act" id="rdrill">${missed.length ? "Drill these with their look-alikes" : "Drill the slow ones"}</button>` : ""}
      <button class="act ${missed.length || slow.length ? "undo" : ""}" id="ragain">Go again</button>
      <button class="act undo" id="rsetup">Change settings</button>`;
    if ($("rdrill")) $("rdrill").onclick = () => start(drill);
    $("ragain").onclick = () => start(s.custom);
    $("rsetup").onclick = () => showSetup();
    wireSay();
    window.scrollTo(0, 0);
  }

  // ---------- summary for the home page ----------
  function summary(state) {
    const stats = (state && state.kana) || {};
    const count = script => {
      let strong = 0, total = 0;
      ITEMS.forEach(it => {
        if (it.script !== script || ROWS.indexOf(it.set) < 0) return;
        total++; if (level(stats[it.id]) === "strong") strong++;
      });
      return { strong, total };
    };
    return { h: count("h"), k: count("k") };
  }

  window.KanaTrainer = {
    render, summary, presets: Object.keys(PRESETS),
    _test: { ITEMS, BY_ID, LOOK, options, collide, buildPool }
  };
})();
