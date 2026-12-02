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
    "h-basic": { what: "chars", script: "h", sets: ROWS.slice() },
    "h-marks": { what: "chars", script: "h", sets: ["daku", "combo"] },
    "h-combo": { what: "chars", script: "h", sets: ["combo"] },
    "h-look": { what: "chars", script: "h", sets: ["look"], mode: "rev" },
    "k-basic": { what: "chars", script: "k", sets: ROWS.slice() },
    "k-ext": { what: "chars", script: "k", sets: ["ext", "daku", "combo"] },
    "k-look": { what: "chars", script: "k", sets: ["look"], mode: "rev" },
    "w-small": { what: "words", script: "h", wsets: ["sokuon", "combo"] },
    "w-long": { what: "words", script: "b", wsets: ["long"], mode: "tap" },
    "w-long-rev": { what: "words", script: "b", wsets: ["long"], mode: "rev" },
    "w-kata": { what: "words", script: "k", wsets: ["all"] },
    "w-kata-long": { what: "words", script: "k", wsets: ["long", "sokuon"] }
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

  // ---------- words ----------
  // Short words for the things single characters can't train: small っ, long vowels and small ゃゅょ.
  // Mostly Genki I vocabulary and words you will see on the trip. Format: kana|meaning
  const WORDS = [
    // hiragana: small っ
    "きっぷ|ticket", "きって|stamp", "がっこう|school", "ちょっと|a little", "まっすぐ|straight ahead",
    "いってきます|I'm off", "ざっし|magazine", "みっつ|three (things)", "いっしょ|together", "けっこうです|no, thank you",
    "ほっかいどう|Hokkaido",
    // hiragana: long vowels
    "とうきょう|Tokyo", "きょうと|Kyoto", "おおさか|Osaka", "せんせい|teacher", "えいご|English", "ありがとう|thank you",
    "おはよう|good morning", "おばあさん|grandmother", "おばさん|aunt", "おじいさん|grandfather", "おじさん|uncle",
    "おかあさん|mother", "おとうさん|father", "おねえさん|older sister", "おにいさん|older brother", "ゆうめい|famous",
    "くうこう|airport", "おいしい|delicious", "だいじょうぶ|it's fine",
    // hiragana: small ゃゅょ
    "びょういん|hospital", "びよういん|beauty salon", "ぎゅうにゅう|milk", "しゅくだい|homework", "しゃしん|photo",
    "でんしゃ|train", "じてんしゃ|bicycle", "りょかん|Japanese inn", "りょこう|trip", "おちゃ|tea", "ぎょうざ|gyoza",
    "ちゅうもん|order (food)",
    // hiragana: everyday
    "すみません|excuse me", "ほんや|bookshop", "いくら|how much", "ごはん|rice, meal", "やさい|vegetables",
    "たまご|egg", "さかな|fish", "おゆ|hot water", "みず|water", "えき|station", "でんわ|phone", "べつべつ|separately",
    // katakana
    "コーヒー|coffee", "ビール|beer", "ラーメン|ramen", "ホテル|hotel", "タクシー|taxi", "バス|bus", "メニュー|menu",
    "トイレ|toilet", "エレベーター|lift", "エスカレーター|escalator", "コンビニ|convenience store", "カード|card",
    "レシート|receipt", "チケット|ticket", "ベッド|bed", "コップ|glass, cup", "ジュース|juice", "ケーキ|cake",
    "パン|bread", "カレー|curry", "ハンバーガー|hamburger", "パーティー|party", "ファミリーマート|FamilyMart",
    "フォーク|fork", "ティッシュ|tissue", "スーツケース|suitcase", "ベビーカー|stroller", "シャワー|shower",
    "チェックイン|check-in", "チェックアウト|check-out", "レストラン|restaurant", "デパート|department store",
    "スーパー|supermarket", "ショッピング|shopping", "コインロッカー|coin locker", "パスポート|passport",
    "バッグ|bag", "キャンセル|cancel", "タオル|towel"
  ];
  const VOWELS = "aiueo";
  const MACRON = { a: "ā", i: "ī", u: "ū", e: "ē", o: "ō" };
  const SMALL = "ゃゅょぁぃぅぇぉャュョァィゥェォ";
  const charItem = k => BY_ID["h:" + k] || BY_ID["k:" + k];
  // A hiragana vowel after a unit ending in this vowel makes it long: とう, おお, せい, ねえ, しい.
  const LONG_AFTER = { "う": "ou", "お": "o", "あ": "a", "い": "ie", "え": "e" };

  // Splits a kana word into sound units, each with the rōmaji spellings it accepts. The first spelling is
  // the one shown: long vowels are spelled out (とう = tou, コー = koo), so the rōmaji mirrors the kana.
  function tokenize(word) {
    const raw = [];
    const ch = Array.from(word);
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i], n = ch[i + 1];
      if (n && SMALL.indexOf(n) >= 0) {
        const it = charItem(c + n); if (!it) return null;
        raw.push({ k: c + n, sp: it.ok.slice(), combo: true }); i++; continue;
      }
      if (c === "っ" || c === "ッ") { raw.push({ k: c, sokuon: true }); continue; }
      if (c === "ー") { raw.push({ k: c, bar: true }); continue; }
      const it = charItem(c); if (!it) return null;
      raw.push({ k: c, sp: it.ok.slice() });
    }
    // small っ doubles the next consonant (きっぷ = kippu, まっちゃ = matcha or maccha)
    const a = [];
    for (let i = 0; i < raw.length; i++) {
      const u = raw[i];
      if (u.sokuon) {
        const n = raw[i + 1];
        if (!n || !n.sp || VOWELS.indexOf(n.sp[0][0]) >= 0 || n.k === "ん" || n.k === "ン") return null;
        const sp = [];
        n.sp.forEach(s => { if (s.indexOf("ch") === 0) sp.push("t" + s); sp.push(s[0] + s); });
        a.push({ k: u.k + n.k, sp, combo: n.combo, sokuon: true }); i++; continue;
      }
      a.push(u);
    }
    // long vowels: ー, or a matching hiragana vowel
    const out = [];
    for (let i = 0; i < a.length; i++) {
      const u = a[i], n = a[i + 1];
      if (u.bar) return null;
      const v = u.sp[0].slice(-1);
      if (n && VOWELS.indexOf(v) >= 0 && (n.bar || (LONG_AFTER[n.k] && LONG_AFTER[n.k].indexOf(v) >= 0))) {
        const add = n.bar ? v : charItem(n.k).roma;
        const sp = [];
        u.sp.forEach(s => {
          sp.push(s + add);
          if (n.bar) sp.push(s + "-");
          if (VOWELS.indexOf(s.slice(-1)) >= 0) sp.push(s.slice(0, -1) + MACRON[v]);
        });
        out.push({ k: u.k + n.k, sp, combo: u.combo, sokuon: u.sokuon, long: true }); i++; continue;
      }
      out.push(u);
    }
    // ん before a vowel or y is shown as n' (ほんや = hon'ya); n, nn and n' are all accepted
    out.forEach((u, i) => {
      if (u.k !== "ん" && u.k !== "ン") return;
      const n = out[i + 1];
      u.sp = ["n", "nn", "n'"];
      if (n && /^[aiueoy]/.test(n.sp[0])) u.sp = ["n'", "n", "nn"];
    });
    return out;
  }
  const display = units => units.map(u => u.sp[0]).join("");

  // Checks typed rōmaji against the units, allowing any accepted spelling for each unit.
  function matchTyped(units, raw) {
    const s = raw.toLowerCase().normalize("NFC").replace(/[\s.]/g, "").replace(/[’`]/g, "'")
      .replace(/â/g, "ā").replace(/î/g, "ī").replace(/û/g, "ū").replace(/ê/g, "ē").replace(/ô/g, "ō");
    const memo = {};
    const go = (i, p) => {
      if (i === units.length) return p === s.length;
      const key = i + "," + p;
      if (key in memo) return memo[key];
      let r = false;
      for (const sp of units[i].sp) if (s.startsWith(sp, p) && go(i + 1, p + sp.length)) { r = true; break; }
      return (memo[key] = r);
    };
    return go(0, 0);
  }

  const WITEMS = [];
  WORDS.forEach(line => {
    const [kana, en] = line.split("|");
    const units = tokenize(kana);
    if (!units) { if (window.console) console.warn("Kana trainer: can't read word " + kana); return; }
    const feats = [];
    if (units.some(u => u.sokuon)) feats.push("sokuon");
    if (units.some(u => u.long)) feats.push("long");
    if (units.some(u => u.combo)) feats.push("combo");
    const it = { id: "w:" + kana, kana, en, units, roma: display(units), feats, word: true,
      script: /[ァ-ヶー]/.test(kana) ? "k" : "h" };
    WITEMS.push(it); BY_ID[it.id] = it;
  });

  // Wrong options for a word: the same word with one small change a learner would make.
  const DAKU_PAIRS = "かがきぎくぐけげこごさざしじすずせぜそぞただてでとどはばひびふぶへべほぼはぱひぴふぷへぺほぽばぱびぴぶぷべぺぼぽ";
  const SWAP = {};
  for (let i = 0; i < DAKU_PAIRS.length; i += 2) {
    [[DAKU_PAIRS[i], DAKU_PAIRS[i + 1]], [toKata(DAKU_PAIRS[i]), toKata(DAKU_PAIRS[i + 1])]].forEach(([x, y]) => {
      (SWAP[x] = SWAP[x] || []).push(y); (SWAP[y] = SWAP[y] || []).push(x);
    });
  }
  const BIG = { "ゃ": "や", "ゅ": "ゆ", "ょ": "よ", "ャ": "ヤ", "ュ": "ユ", "ョ": "ヨ" };
  const LONG_KANA = { a: "あ", i: "い", u: "う", e: "い", o: "う" };

  function mutations(word) {
    const ch = Array.from(word), kata = /[ァ-ヶー]/.test(word), out = [];
    const put = (arr, type) => {
      const w = arr.join("");
      if (w !== word && !/[ぢづヂヅ]/.test(w) && tokenize(w)) out.push({ w, type });
    };
    const roma = c => { const it = charItem(c); return it ? it.roma : ""; };
    const without = i => ch.slice(0, i).concat(ch.slice(i + 1));
    const withAt = (i, s) => ch.slice(0, i).concat([s], ch.slice(i));
    const swapAt = (i, s) => ch.slice(0, i).concat([s], ch.slice(i + 1));
    // rōmaji of the sound ending at position i (a small ゃ belongs with the kana before it)
    const romaAt = i => i < 0 ? "" : (SMALL.indexOf(ch[i]) >= 0 ? roma((ch[i - 1] || "") + ch[i]) : roma(ch[i]));
    ch.forEach((c, i) => {
      const prev = ch[i - 1], next = ch[i + 1], pv = romaAt(i - 1).slice(-1);
      const small = SMALL.indexOf(c) >= 0;
      if (c === "っ" || c === "ッ") put(without(i), "sokuon-");
      if (c === "ー") put(without(i), "long-");
      if (LONG_AFTER[c] && !kata && pv && LONG_AFTER[c].indexOf(pv) >= 0 && SMALL.indexOf(next || "") < 0) put(without(i), "long-");
      if (BIG[c]) put(swapAt(i, BIG[c]), "combo-");
      if (c === "ん" || c === "ン") put(without(i), "n");
      (SWAP[c] || []).forEach(s => put(swapAt(i, s), "dakuten"));
      const lk = (LOOK[(kata ? "k:" : "h:") + c] || []).map(id => BY_ID[id].kana);
      lk.forEach(s => put(swapAt(i, s), "look"));
      // add a small っ before a consonant
      const r = romaAt(i);
      if (i > 0 && !small && r && VOWELS.indexOf(r[0]) < 0 && r[0] !== "n" && !"っッーん".includes(prev) &&
          (kata ? "kstpcgdbf" : "kstpc").indexOf(r[0]) >= 0) put(withAt(i, kata ? "ッ" : "っ"), "sokuon+");
      // lengthen a vowel
      const v = r.slice(-1);
      const isExtension = LONG_AFTER[c] && !kata && pv && LONG_AFTER[c].indexOf(pv) >= 0;
      if (r && !isExtension && VOWELS.indexOf(v) >= 0 && SMALL.indexOf(next || "") < 0 && next !== "ー" && !(next && LONG_AFTER[next] && LONG_AFTER[next].indexOf(v) >= 0))
        put(withAt(i + 1, kata ? "ー" : LONG_KANA[v]), "long+");
      // a combo written big, or big written as a combo (きや ↔ きゃ)
      if (next && BIG[next] === undefined && Object.keys(BIG).some(k => BIG[k] === next) && r.slice(-1) === "i")
        put(swapAt(i + 1, Object.keys(BIG).find(k => BIG[k] === next)), "combo+");
    });
    return out;
  }

  function wordOptions(t, mode) {
    const picks = [{ kana: t.kana, roma: t.roma }];
    const add = w => {
      if (!w || picks.length >= 4) return;
      const u = tokenize(w); if (!u) return;
      const r = display(u);
      if (picks.some(p => p.kana === w || p.roma === r)) return;
      picks.push({ kana: w, roma: r });
    };
    const muts = mutations(t.kana);
    const byType = {};
    shuffle(muts).forEach(m => (byType[m.type] = byType[m.type] || []).push(m.w));
    // first the mistake this word is about (dropping its っ, shortening its long vowel, writing its ゃ big)
    t.feats.forEach(f => add((byType[f + "-"] || [])[0]));
    // then one "adding" mistake and anything else
    add((byType["sokuon+"] || [])[0]); add((byType["long+"] || [])[0]);
    muts.forEach(m => add(m.w));
    shuffle(WITEMS.filter(x => x !== t && x.script === t.script)).forEach(x => add(x.kana));
    return shuffle(picks);
  }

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
    if (c.what === "words") {
      const all = c.wsets.indexOf("all") >= 0;
      return WITEMS.filter(w => scripts.indexOf(w.script) >= 0 && (all || w.feats.some(f => c.wsets.indexOf(f) >= 0)));
    }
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
  const SLOW_MS_WORDS = { tap: 5000, rev: 5000, type: 9000 };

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
    st.trainer = Object.assign({ what: "chars", script: "h", mode: "tap", sets: ROWS.slice(), wsets: ["all"], len: 20, sound: true }, st.trainer || {});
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

  const WMODE_DESC = {
    tap: "See the word, tap its rōmaji.",
    type: "See the word, type its rōmaji. Long vowels can be ou, oo or ō, and ー can be a doubled vowel or a hyphen.",
    rev: "See the rōmaji and meaning, tap the right kana spelling."
  };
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
    const words = c.what === "words";
    const wpills = [["all", "All words"], ["sokuon", conv("っ") + " Small tsu"], ["long", (sc === "k" ? "ー" : "う") + " Long vowels"], ["combo", conv("きゃ") + " Combinations"]];
    const pool = buildPool(c);
    const noun = words ? "words" : "characters";

    let h = `<a class="back" href="${backTo}">← ${backTo === "#kana" ? "Kana line" : "All lines"}</a>
      <div class="bhead"><h1>Kana trainer <span class="jp">練習</span></h1>
      <p class="why">Drill kana until reading it is automatic. Weak and new ones come up more often.</p></div>
      <div class="card">
        <div class="lbl">Practise</div>${seg("what", [["chars", "Characters"], ["words", "Words"]])}
        ${words ? '<p class="desc">Short words for the small っ, long vowels and small ゃゅょ. Wrong options differ by just one of these.</p>' : ""}
        <div class="lbl">Script</div>${seg("script", [["h", "ひらがな"], ["k", "カタカナ"], ["b", "Both"]])}
        <div class="lbl">Mode</div>${seg("mode", [["tap", "Tap"], ["type", "Type"], ["rev", "Reverse"]])}
        <p class="desc">${(words ? WMODE_DESC : MODE_DESC)[c.mode] || ""}</p>
        ${words
          ? `<div class="lbl">Words</div>
             <div class="pills">${wpills.map(p => `<button class="pill ${c.wsets.indexOf(p[0]) >= 0 ? "on" : ""}" data-wset="${p[0]}">${esc(p[1])}</button>`).join("")}</div>`
          : `<div class="lbl">Characters <button class="linkbtn" id="allrows">all basic</button> <button class="linkbtn" id="clearsets">clear</button></div>
             <div class="pills">${pills.map(p => `<button class="pill ${c.sets.indexOf(p[0]) >= 0 ? "on" : ""}" data-set="${p[0]}">${esc(p[1])}</button>`).join("")}</div>`}
        <div class="lbl">Length</div>${seg("len", [[20, "20"], [50, "50"], [0, "No limit"]])}
        ${canSpeak ? `<label class="desc" style="display:block;margin-top:14px"><input type="checkbox" id="snd" ${c.sound ? "checked" : ""}> Say each ${words ? "word" : "character"} aloud after you answer</label>` : ""}
        <button class="act" id="start" ${pool.length ? "" : "disabled"}>${pool.length ? "Start · " + pool.length + " " + noun : "Pick at least one set"}</button>
      </div>
      <div class="card"><h2>${words ? "Your words" : "Your chart"}</h2>${words ? wordChartHtml() : chartHtml()}</div>`;
    app.innerHTML = h;
    app.querySelectorAll("[data-wset]").forEach(b => b.onclick = () => {
      const s = b.dataset.wset;
      if (s === "all") c.wsets = c.wsets.indexOf("all") >= 0 ? [] : ["all"];
      else {
        c.wsets = c.wsets.filter(x => x !== "all");
        const i = c.wsets.indexOf(s);
        if (i >= 0) c.wsets.splice(i, 1); else c.wsets.push(s);
      }
      ctx.save(); showSetup();
    });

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
    if ($("allrows")) $("allrows").onclick = () => { ROWS.forEach(r => { if (c.sets.indexOf(r) < 0) c.sets.push(r); }); ctx.save(); showSetup(); };
    if ($("clearsets")) $("clearsets").onclick = () => { c.sets = []; ctx.save(); showSetup(); };
    if ($("snd")) $("snd").onchange = e => { c.sound = e.target.checked; ctx.save(); };
    $("start").onclick = () => start();
    wireSay();
  }

  function wordChartHtml() {
    const scripts = cfg().script === "b" ? ["h", "k"] : [cfg().script];
    const stats = ctx.state.kana;
    let h = '<div class="legend"><span><i class="strong"></i>Strong</span><span><i class="shaky"></i>Shaky</span>' +
      '<span><i class="weak"></i>Weak</span><span><i></i>Not tried</span></div>' +
      '<p class="desc" style="margin:0 0 6px">Rōmaji spells long vowels out: とう is tou, コー is koo.' + (canSpeak ? " Tap a word to hear it." : "") + '</p>';
    scripts.forEach(s => {
      h += `<div class="sec-t">${s === "h" ? "Hiragana words" : "Katakana words"}</div><div class="wgrid">`;
      WITEMS.filter(w => w.script === s).forEach(w => {
        h += `<button class="cell wcell ${level(stats[w.id])}" data-say="${w.kana}"><b>${w.kana}</b><small>${w.roma} · ${esc(w.en)}</small></button>`;
      });
      h += "</div>";
    });
    return h;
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
      lookOnly: !custom && cfg().what !== "words" && cfg().sets.length === 1 && cfg().sets[0] === "look",
      words: !!pool[0].word,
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
        const right = t.word ? matchTyped(t.units, $("qin").value) : t.ok.indexOf(v) >= 0;
        finish(right || toHira(v) === toHira(t.kana), v);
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
    p.className = "qprompt" + (s.mode === "rev" ? " roma" : "") + (s.words ? " word" : "");
    $("qhint").textContent = s.words ? (s.mode === "rev" ? t.en : "")
      : (s.mode === "rev" && s.both ? (t.script === "h" ? "in hiragana" : "in katakana") : "");
    $("qfb").textContent = ""; $("qfb").className = "qfb";
    $("qnext").hidden = true;

    if (s.mode === "type") {
      const inp = $("qin"); inp.value = ""; inp.focus();
    } else {
      const opts = s.words ? wordOptions(t, s.mode) : options(t, s.pool);
      s.opts = opts;
      const box = $("qopts");
      box.innerHTML = opts.map((o, i) =>
        `<button class="opt ${s.mode === "rev" ? "kana" : ""} ${s.words ? "w" : ""}" data-i="${i}">${s.mode === "rev" ? o.kana : o.roma}</button>`).join("");
      Array.from(box.children).forEach((b, i) => b.onclick = () => {
        if (s.locked) return;
        const o = opts[i], right = o.kana === t.kana;
        b.classList.add(right ? "right" : "wrong");
        if (!right) {
          const k = opts.findIndex(x => x.kana === t.kana);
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
    rec.h = (rec.h + (correct ? "1" : "0")).slice(-6); rec.n++; rec.t = Date.now();
    ctx.save();
    if (cfg().sound) speak(t.kana);

    const fb = $("qfb");
    const meaning = t.en ? ` · ${t.en}` : "";
    if (correct) {
      fb.textContent = `✓ ${t.kana} = ${t.roma}${meaning}`; fb.className = "qfb good";
      setTimeout(() => { if (session === s && s.target === t && s.locked) next(); }, s.words ? 1100 : (s.mode === "type" ? 450 : 650));
    } else {
      fb.textContent = `✗ ${t.kana} is ${t.roma}${meaning}. You picked ${picked}.`; fb.className = "qfb bad";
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
    s.times.forEach(x => { if (x.ok && !s.missed[x.id] && x.ms > (s.words ? SLOW_MS_WORDS : SLOW_MS)[s.mode] && !(slowest[x.id] > x.ms)) slowest[x.id] = x.ms; });
    const slow = Object.keys(slowest).sort((a, b) => slowest[b] - slowest[a]).slice(0, 6).map(id => BY_ID[id]);
    // Drill the misses with their look-alikes, so you practise telling them apart, plus the slow ones.
    const drill = [];
    const addD = it => { if (it && drill.indexOf(it) < 0) drill.push(it); };
    missed.forEach(it => [it.id].concat(LOOK[it.id] || []).forEach(id => addD(BY_ID[id])));
    slow.forEach(addD);

    let note = "";
    if (perfect && s.words) note = s.mode === "type"
      ? "No mistakes in 20 or more words, reading each one yourself. Small っ and long vowels are sinking in."
      : "No mistakes in 20 or more words. Try Type mode next, where nothing hints at the small っ or the long vowel.";
    else if (perfect && s.lookOnly) note = "No mistakes in 20 or more look-alikes. That meets the Common mistakes proof, so you can mark it fixed.";
    else if (perfect && s.mode === "type") note = "No mistakes in 20 or more, recalling each sound yourself. That covers the reading part of the station's proof.";
    else if (perfect) note = "No mistakes in 20 or more. Try Type mode next: recalling the sound yourself is harder than picking it from four.";

    // Keep a record of the round (uploaded to the rounds table when sync is on).
    if (ctx.logRound && s.asked) ctx.logRound({
      what: s.words ? "words" : "chars", mode: s.mode, script: s.both ? "b" : s.pool[0].script,
      asked: s.asked, correct: s.right, seconds: secs, avg_ms: Math.round(avg * 1000),
      missed: missed.map(it => it.kana), slow: slow.map(it => it.kana)
    });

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
    _test: { ITEMS, BY_ID, LOOK, options, collide, buildPool, WITEMS, tokenize, display, matchTyped, mutations, wordOptions }
  };
})();
