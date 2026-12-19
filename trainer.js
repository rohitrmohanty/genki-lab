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
  // Strong means right and quick four times running (rec.f keeps the last four: 1 = right and quick).
  function level(rec) {
    if (!rec || !rec.h) return "new";
    const h = rec.h;
    if ((rec.f || "").slice(-4) === "1111") return "strong";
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
    (PERSONAL[target.id] || []).slice(0, 2).map(id => BY_ID[id]).forEach(tryAdd);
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
  const isSlow = (t, mode, ms) => ms > (t.word ? SLOW_MS_WORDS : SLOW_MS)[mode];

  // ---------- spaced review ----------
  // Each kana has a review date. Right and quick moves it further out (1, 3, 7, 16, 35, 75, 150 days); right but
  // slow keeps the same gap, because reading should be quick; wrong brings it back today. Answers before the
  // review date don't move it, so answering the same kana ten times in one sitting counts as one review.
  const STEPS = [1, 3, 7, 16, 35, 75, 150];
  const DAY = 86400000;
  function dayStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function schedule(rec, correct, slow, now) {
    if (!correct) { rec.iv = 0; rec.due = now; return; }
    if (rec.iv && (rec.due || 0) > now) return;
    const cur = rec.iv || 0;
    const next = slow ? Math.max(1, cur) : (STEPS.find(x => x > cur) || cur * 2);
    rec.iv = next;
    rec.due = dayStart(now) + next * DAY + 3 * 3600000;   // 3am on the day it's due, so it's ready that morning
  }

  // The order Today introduces new kana: hiragana row by row (あ, か, さ…), then dakuten and combinations,
  // then katakana the same way. Long rows are split into groups of five.
  const PATH = [];
  ["h", "k"].forEach(sc => LAYOUT[sc].forEach(block => block.rows.forEach(row => {
    const ids = row.filter(Boolean).map(it => it.id);
    for (let i = 0; i < ids.length; i += 5) PATH.push({ script: sc, ids: ids.slice(i, i + 5) });
  })));
  const PATH_IDS = PATH.reduce((a, g) => a.concat(g.ids), []);
  const NEW_PER_DAY = 10;      // at most this many new kana a day
  const MAX_LEARNING = 8;      // no new kana while this many are still being learned (not yet past their first review)
  const MAX_REVIEWS = 25;      // reviews in one Today session; the rest wait for the next one
  const GATE_ACC = 0.85;       // new kana only when at least this share of recent answers on known kana are right
  const GATE_SLIPPING = 3;     // ...and no more than this many known kana keep slipping (2+ misses in their last 4)

  // How well the kana you've met are holding up, from each one's last four answers.
  function readiness(stats) {
    let right = 0, total = 0;
    const slipping = [];
    PATH_IDS.forEach(id => {
      const r = stats[id];
      if (!r || !r.n) return;
      const h = (r.h || "").slice(-4);
      const ones = h.split("").filter(c => c === "1").length;
      right += ones; total += h.length;
      if (h.length - ones >= 2) slipping.push(id);
    });
    return { acc: total ? right / total : 1, slipping };
  }

  function todayPlan(state) {
    const stats = (state && state.kana) || {}, now = Date.now(), today = dayStart(now);
    const met = id => !!(stats[id] && stats[id].n > 0);
    const due = PATH_IDS.filter(id => met(id) && (stats[id].due || 0) <= now)
      .sort((a, b) => (stats[a].iv || 0) - (stats[b].iv || 0) || (stats[a].due || 0) - (stats[b].due || 0));
    const learning = PATH_IDS.filter(id => met(id) && !(stats[id].iv >= 1)).length;
    const newToday = PATH_IDS.filter(id => met(id) && (stats[id].first || 0) >= today).length;
    const unmet = PATH_IDS.some(id => !met(id));
    const ready = readiness(stats);
    let fresh = [], blocked = "";
    if (unmet) {
      if (learning >= MAX_LEARNING) blocked = "learning";
      else if (ready.acc < GATE_ACC || ready.slipping.length > GATE_SLIPPING) blocked = "accuracy";
      else if (newToday >= NEW_PER_DAY) blocked = "daily";
      else fresh = PATH.find(g => g.ids.some(id => !met(id))).ids.filter(id => !met(id)).slice(0, NEW_PER_DAY - newToday);
    }
    const later = PATH_IDS.filter(id => met(id) && (stats[id].due || 0) > now).map(id => stats[id].due).sort((a, b) => a - b);
    const nextDue = later[0] || 0;
    const count = (sc, f) => PATH_IDS.filter(id => id[0] === sc && f(id)).length;
    return {
      due: due.slice(0, MAX_REVIEWS), dueTotal: due.length, fresh, blocked, learning, ready,
      nextDue, nextDueCount: later.filter(t => dayStart(t) === dayStart(nextDue)).length,
      met: { h: count("h", met), k: count("k", met) }, total: { h: count("h", () => true), k: count("k", () => true) }
    };
  }

  // Questions for Today: new kana early, mixed with reviews, then each new one once more near the end.
  function todayQueue(plan) {
    const reviews = shuffle(plan.due.slice()), firsts = shuffle(plan.fresh.slice()), q = [];
    while (firsts.length || reviews.length) {
      if (firsts.length) q.push(firsts.shift());
      if (reviews.length) q.push(reviews.shift());
    }
    const seconds = shuffle(plan.fresh.slice());
    if (seconds.length > 1 && seconds[0] === q[q.length - 1]) seconds.push(seconds.shift());
    return q.concat(seconds);
  }

  function whenText(t) {
    const d = dayStart(t), today = dayStart(Date.now());
    if (d <= today) return "today";
    if (d === dayStart(today + DAY + 3600000)) return "tomorrow";
    return "on " + new Date(t).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  }

  // ---------- question direction in Mixed ----------
  // About a third of questions are inverted (rōmaji → kana); kana that keep slipping or that you mix up are
  // inverted more often, because picking between look-alikes is where they go wrong. A kana's very first
  // question, and ぢ/づ (whose rōmaji matches じ/ず), are always kana → rōmaji.
  function pickDir(s, t) {
    const rec = ctx.state.kana[t.id];
    if (!rec || !rec.n || isRare(t)) return "tap";
    return Math.random() < (s.hard.has(t.id) ? 0.6 : 0.33) ? "rev" : "tap";
  }

  // ---------- memory pictures (memory.js) ----------
  // A picture for each basic kana; dakuten, combinations and extended katakana are explained from their base.
  function memoFor(it) {
    if (!it || it.word) return "";
    const M = window.KANA_MEMORY || {};
    if (M[it.kana]) return M[it.kana];
    const ch = Array.from(it.kana);
    if (ch.length === 2) {
      const base = BY_ID[it.script + ":" + ch[0]];
      return `${ch[0]} (${base ? base.roma : ""}) plus a small ${ch[1]}, said as one beat: ${it.roma}.`;
    }
    const d = it.kana.normalize("NFD");
    if (d.length === 2) {
      const base = d[0], b = BY_ID[it.script + ":" + base];
      const mark = d.charCodeAt(1) === 0x309A ? "the small circle" : "the two dots";
      return `${base} (${b ? b.roma : ""}) with ${mark} becomes ${it.roma}.` + (M[base] ? " " + M[base] : "");
    }
    return "";
  }
  const memoLine = it => { const m = memoFor(it); return m ? `<div><span class="kana">${it.kana}</span> ${esc(m)}</div>` : ""; };

  // ---------- your own mix-ups ----------
  // Pairs you have confused (asked ね, answered れ), from your answer history. They become wrong options
  // first, and the "Your mix-ups" drill.
  let MIXUPS = [], PERSONAL = {};
  function setMixups(rows) {
    MIXUPS = (rows || []).filter(r => BY_ID[r.item] && BY_ID[r.picked_item] && !BY_ID[r.item].word);
    PERSONAL = {};
    MIXUPS.forEach(r => {
      [[r.item, r.picked_item], [r.picked_item, r.item]].forEach(([a, b]) => {
        if (BY_ID[a].script !== BY_ID[b].script) return;
        (PERSONAL[a] = PERSONAL[a] || []).indexOf(b) < 0 && PERSONAL[a].push(b);
      });
    });
  }
  function loadMixups() {
    if (!ctx || !ctx.confusions) return;
    ctx.confusions().then(rows => { setMixups(rows); const el = $("mixups"); if (el) { el.outerHTML = mixupsHtml(); wireMixups(); } }, () => {});
  }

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
    st.trainer = Object.assign({ what: "chars", script: "h", mode: "tap", sets: ROWS.slice(), wsets: ["all"], len: 20, sound: true, todayDir: "mix" }, st.trainer || {});
    backTo = "#";
    if (!keyBound) { document.addEventListener("keydown", onKey); keyBound = true; }
    if (presetName === "progress") { ctx.save(); showProgress(); return; }
    if (presetName && PRESETS[presetName]) {
      Object.assign(st.trainer, JSON.parse(JSON.stringify(PRESETS[presetName])));
      backTo = "#kana";
    }
    ctx.save();
    if (!keyBound) { document.addEventListener("keydown", onKey); keyBound = true; }
    showSetup();
    loadMixups();
  }

  function seg(key, opts) {
    return '<div class="seg sm">' + opts.map(o =>
      `<button data-k="${key}" data-v="${o[0]}" class="${String(cfg()[key]) === String(o[0]) ? "on" : ""}">${o[1]}</button>`
    ).join("") + "</div>";
  }

  const WMODE_DESC = {
    tap: "See the word, tap its rōmaji.",
    type: "See the word, type its rōmaji. Long vowels can be ou, oo or ō, and ー can be a doubled vowel or a hyphen.",
    rev: "See the rōmaji and meaning, tap the right kana spelling.",
    mix: "A mix of both: read the word, or pick its spelling from the rōmaji."
  };
  const MODE_DESC = {
    tap: "See the kana, tap the rōmaji.",
    type: "See the kana, type the rōmaji. Accepts shi or si, tsu or tu, and so on.",
    rev: "See the rōmaji, tap the kana. Best for telling look-alikes apart.",
    mix: "A mix of both directions: read the kana, or pick the kana from the rōmaji. Kana you mix up are inverted more often."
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
      <p class="why">Drill kana until reading it is automatic. Today plans your session; free practice is below.</p></div>
      ${todayCardHtml()}
      ${mixupsHtml()}
      <div class="card">
        <h2>Free practice</h2>
        <div class="lbl">Practise</div>${seg("what", [["chars", "Characters"], ["words", "Words"]])}
        ${words ? '<p class="desc">Short words for the small っ, long vowels and small ゃゅょ. Wrong options differ by just one of these.</p>' : ""}
        <div class="lbl">Script</div>${seg("script", [["h", "ひらがな"], ["k", "カタカナ"], ["b", "Both"]])}
        <div class="lbl">Mode</div>${seg("mode", [["tap", "Tap"], ["type", "Type"], ["rev", "Reverse"], ["mix", "Mixed"]])}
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
    if ($("today")) $("today").onclick = startToday;
    if ($("slipdrill")) $("slipdrill").onclick = () => {
      // The slipping kana plus their look-alikes you've met, so you practise telling them apart.
      const stats = ctx.state.kana, ids = [];
      readiness(stats).slipping.forEach(id => [id].concat(LOOK[id] || [], PERSONAL[id] || []).forEach(x => {
        if (ids.indexOf(x) < 0 && stats[x] && stats[x].n) ids.push(x);
      }));
      start(ids.map(id => BY_ID[id]), { mode: cfg().todayDir || "mix" });
    };
    wireMixups();
    wireSay();
  }

  function todayCardHtml() {
    const p = todayPlan(ctx.state), n = p.due.length + p.fresh.length;
    const kana = ids => `<span class="kana">${ids.map(id => BY_ID[id].kana).join(" ")}</span>`;
    let h = '<div class="card today"><h2>Today <span class="jp">今日</span></h2>';
    if (n) {
      h += `<div class="today-n">${p.due.length ? `<b>${p.due.length}</b> to review` : ""}${p.due.length && p.fresh.length ? " · " : ""}` +
        `${p.fresh.length ? `<b>${p.fresh.length}</b> new: ${kana(p.fresh)}` : ""}</div>`;
      if (p.dueTotal > p.due.length) h += `<p class="desc">${p.dueTotal - p.due.length} more reviews wait for your next session.</p>`;
      if (p.blocked === "learning") h += `<p class="desc">New kana wait until the ones you're learning stick (${p.learning} still learning).</p>`;
      if (p.blocked === "daily") h += `<p class="desc">That's ${NEW_PER_DAY} new kana for today. More tomorrow.</p>`;
      h += gateHtml(p);
      h += '<button class="act" id="today">Start today\'s practice</button>';
    } else {
      h += '<div class="today-n">All caught up</div>' +
        `<p class="desc">${p.nextDue ? `Next review ${whenText(p.nextDue)}: ${p.nextDueCount} kana. ` : ""}${p.blocked === "daily" ? "More new kana tomorrow." : ""}</p>` +
        gateHtml(p);
    }
    if (p.ready.slipping.length) h += `<button class="act undo" id="slipdrill">Drill the ${p.ready.slipping.length} that keep slipping</button>`;
    h += `<div class="lbl" style="margin-top:14px">Direction</div>${seg("todayDir", [["mix", "Mixed"], ["tap", "Kana → rōmaji"], ["rev", "Rōmaji → kana"]])}` +
      `<p class="desc">${{ mix: "Some questions show the kana, some the rōmaji; kana you keep mixing up are flipped more often.", tap: "Every question shows the kana: read it.", rev: "Every question shows the rōmaji: pick the kana." }[cfg().todayDir || "mix"]}</p>`;
    h += `<p class="desc">Met so far: hiragana ${p.met.h} of ${p.total.h}, katakana ${p.met.k} of ${p.total.k}. ` +
      '<a class="linkbtn" style="font-size:13px" href="#train/progress">See your progress →</a></p></div>';
    return h;
  }

  // Why new kana are waiting, and which ones to fix first.
  function gateHtml(p) {
    if (p.blocked !== "accuracy") return "";
    const pct = Math.round(p.ready.acc * 100), n = p.ready.slipping.length;
    return `<p class="desc">New kana wait until you're getting ${Math.round(GATE_ACC * 100)}% of recent answers right on the kana you know ` +
      `(you're at ${pct}%) and no more than ${GATE_SLIPPING} keep slipping (${n} now).</p>` +
      (n ? `<p class="desc">Keep slipping: <span class="kana slip">${p.ready.slipping.map(id => BY_ID[id].kana).join(" ")}</span></p>` : "");
  }

  function mixupsHtml() {
    const top = MIXUPS.slice(0, 6);
    if (!top.length) return '<div id="mixups"></div>';
    return `<div class="card" id="mixups"><h2>Your mix-ups</h2><div class="mix">` +
      top.map(r => `<span class="pill"><span class="kana">${BY_ID[r.item].kana}</span> read as <span class="kana">${BY_ID[r.picked_item].kana}</span> ×${r.times}</span>`).join("") +
      '</div><button class="act undo" id="mixdrill">Drill your mix-ups</button></div>';
  }
  function wireMixups() {
    if (!$("mixdrill")) return;
    $("mixdrill").onclick = () => {
      const ids = [];
      MIXUPS.slice(0, 8).forEach(r => [r.item, r.picked_item].forEach(id => { if (ids.indexOf(id) < 0) ids.push(id); }));
      start(ids.map(id => BY_ID[id]), { mode: "rev" });
    };
  }

  function startToday() {
    const plan = todayPlan(ctx.state);
    const queue = todayQueue(plan);
    if (!queue.length) return;
    const scripts = new Set(queue.map(id => id[0]));
    // Wrong options come from kana you've met (plus today's new ones), so they're ones you can tell apart.
    const optPool = PATH_IDS.filter(id => scripts.has(id[0]) && ((ctx.state.kana[id] || {}).n > 0 || plan.fresh.indexOf(id) >= 0)).map(id => BY_ID[id]);
    const go = () => start(queue.filter((id, i) => queue.indexOf(id) === i).map(id => BY_ID[id]), { queue, today: true, optPool, mode: cfg().todayDir || "mix" });
    if (!plan.fresh.length) { go(); return; }
    app.innerHTML = `
      <div class="bhead"><h1>New today <span class="jp">新しい</span></h1>
      <p class="why">Read each picture and say the kana out loud${canSpeak ? " (tap to hear it)" : ""}, then start. They'll come up twice in today's practice.</p></div>
      <div class="card meet">` +
      plan.fresh.map(id => { const it = BY_ID[id]; return `<button class="meet-row" data-say="${it.kana}"><b>${it.kana}</b>` +
        `<span><span class="mr">${it.roma}</span><span class="mm">${esc(memoFor(it))}</span></span></button>`; }).join("") +
      `</div><button class="act" id="meetgo">Start · ${queue.length} questions</button>
      <button class="act undo" id="meetback">Back</button>`;
    wireSay();
    $("meetgo").onclick = go;
    $("meetback").onclick = showSetup;
  }

  function wordChartHtml() {
    const scripts = cfg().script === "b" ? ["h", "k"] : [cfg().script];
    const stats = ctx.state.kana;
    let h = '<div class="legend"><span><i class="strong"></i>Strong</span><span><i class="shaky"></i>Shaky</span>' +
      '<span><i class="weak"></i>Weak</span><span><i></i>Not tried</span></div>' +
      '<p class="desc" style="margin:0 0 6px">Strong means right and quick four times running (under 5 seconds, or 9 when typing). ' +
      'Rōmaji spells long vowels out: とう is tou, コー is koo.' + (canSpeak ? " Tap a word to hear it." : "") + '</p>';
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
      '<span><i class="weak"></i>Weak</span><span><i></i>Not tried</span></div>' +
      '<p class="desc" style="margin:0 0 6px">Strong means right and quick four times running (under 3 seconds, or 5 when typing).' +
      " Tap a character for its memory picture" + (canSpeak ? " and to hear it." : ".") + '</p>' +
      '<div class="qmemo chart-memo" id="memo" aria-live="polite"></div>';
    scripts.forEach(s => {
      if (scripts.length > 1) h += `<div class="lbl">${s === "h" ? "Hiragana" : "Katakana"}</div>`;
      LAYOUT[s].forEach(block => {
        h += `<div class="sec-t">${block.sec.title}</div><div class="kgrid" style="grid-template-columns:repeat(${block.sec.cols},1fr)">`;
        block.rows.forEach(row => row.forEach(it => {
          h += it
            ? `<button class="cell ${level(stats[it.id])}" data-say="${it.kana}" data-id="${it.id}"><b>${it.kana}</b><small>${it.roma}</small></button>`
            : '<span class="cell blank"></span>';
        }));
        h += "</div>";
      });
    });
    return h;
  }

  function wireSay() {
    app.querySelectorAll("[data-say]").forEach(b => b.onclick = () => {
      speak(b.dataset.say);
      const m = $("memo");
      if (m && b.dataset.id) m.innerHTML = memoLine(BY_ID[b.dataset.id]);
    });
  }

  // ---------- quiz ----------
  function start(custom, opts) {
    opts = opts || {};
    const pool = custom || buildPool(cfg());
    if (!pool.length) return;
    session = {
      pool, custom, len: opts.queue ? 0 : cfg().len, asked: 0, right: 0, start: Date.now(), missed: {}, recent: [],
      target: null, locked: false,
      // Mixed: each question is either kana → rōmaji (tap) or rōmaji → kana (rev); see pickDir.
      mixed: (opts.mode || cfg().mode) === "mix", mode: (opts.mode || cfg().mode) === "mix" ? "tap" : (opts.mode || cfg().mode), q: "tap", revCount: 0,
      hard: new Set(readiness(ctx.state.kana).slipping.concat(Object.keys(PERSONAL))),
      queue: opts.queue ? opts.queue.slice() : null, today: !!opts.today, optPool: opts.optPool || pool, log: [],
      rid: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10),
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
        <div id="qmemo" class="qmemo"></div>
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
        // For a mix-up record, work out which character the typed answer belongs to.
        const meant = t.word ? null : (BY_ID[t.script + ":" + toHira(v)] || BY_ID[t.script + ":" + toKata(v)] ||
          ITEMS.find(i => i.script === t.script && i.set !== "ext" && i.ok.indexOf(v) >= 0) || null);
        finish(right || toHira(v) === toHira(t.kana), v, $("qin").value.trim(), meant ? meant.id : null);
      };
    }
    next();
  }

  function next() {
    const s = session;
    if (!s || !$("qprompt")) { session = null; return; }
    if (s.len && s.asked >= s.len) { showResults(); return; }
    if (s.queue && !s.queue.length && !s.due.length) { showResults(); return; }
    // A missed character comes back three questions later, before it fades.
    let t = null;
    let di = s.due.findIndex(d => d.at <= s.asked);
    if (di < 0 && s.queue && !s.queue.length) di = 0;   // Today: only missed ones left, so take the next one
    if (di >= 0) { t = BY_ID[s.due[di].id]; s.due.splice(di, 1); }
    if (!t && s.queue) {
      // Today: the planned order, but never the same kana twice in a row
      let k = 0;
      if (s.queue.length > 1 && s.queue[0] === s.recent[s.recent.length - 1]) k = 1;
      t = BY_ID[s.queue.splice(k, 1)[0]];
    }
    if (!t) {
      let pool = s.pool;
      if (s.mode === "rev" && !s.mixed) { const p = pool.filter(i => !isRare(i)); if (p.length) pool = p; }
      t = pick(pool, s.recent, ctx.state.kana);
    }
    s.recent.push(t.id);
    const win = Math.min(4, s.pool.length - 1);
    while (s.recent.length > win) s.recent.shift();
    s.target = t; s.locked = false;

    const p = $("qprompt");
    s.q = s.mixed ? pickDir(s, t) : s.mode;
    p.textContent = s.q === "rev" ? t.roma : t.kana;
    p.className = "qprompt" + (s.q === "rev" ? " roma" : "") + (s.words ? " word" : "");
    const scriptHint = s.both ? (t.script === "h" ? " (hiragana)" : " (katakana)") : "";
    $("qhint").textContent = s.words ? (s.q === "rev" ? t.en : "")
      : s.mixed ? (s.q === "rev" ? "Which kana is this?" + scriptHint : "How do you read this?")
      : (s.q === "rev" && s.both ? (t.script === "h" ? "in hiragana" : "in katakana") : "");
    $("qfb").textContent = ""; $("qfb").className = "qfb"; $("qmemo").innerHTML = "";
    $("qnext").hidden = true;

    if (s.q === "type") {
      const inp = $("qin"); inp.value = ""; inp.focus();
    } else {
      const opts = s.words ? wordOptions(t, s.q) : options(t, s.optPool);
      s.opts = opts;
      const box = $("qopts");
      box.innerHTML = opts.map((o, i) =>
        `<button class="opt ${s.q === "rev" ? "kana" : ""} ${s.words ? "w" : ""}" data-i="${i}">${s.q === "rev" ? o.kana : o.roma}</button>`).join("");
      Array.from(box.children).forEach((b, i) => b.onclick = () => {
        if (s.locked) return;
        const o = opts[i], right = o.kana === t.kana;
        b.classList.add(right ? "right" : "wrong");
        if (!right) {
          const k = opts.findIndex(x => x.kana === t.kana);
          if (k >= 0) box.children[k].classList.add("right");
        }
        finish(right, s.q === "rev" ? `${o.kana} (${o.roma})` : `${o.roma} (${o.kana})`, o.kana, o.id || (BY_ID["w:" + o.kana] ? "w:" + o.kana : null));
      });
    }
    s.shownAt = Date.now();
    updateProg();
  }

  function finish(correct, picked, raw, pickedItem) {
    const s = session, t = s.target, now = Date.now(), ms = now - s.shownAt;
    s.locked = true; s.asked++;
    s.times.push({ id: t.id, ms, ok: correct });
    if (s.q === "rev") s.revCount++;
    s.log.push({ item: t.id, mode: s.q, correct, picked: raw == null ? null : String(raw).slice(0, 40),
      picked_item: correct ? t.id : (pickedItem || null), ms, answered_at: new Date(now).toISOString() });
    if (correct) s.right++;
    else {
      s.missed[t.id] = (s.missed[t.id] || 0) + 1;
      if (!s.due.some(d => d.id === t.id)) s.due.push({ id: t.id, at: s.asked + 3 });
    }
    const stats = ctx.state.kana;
    const rec = stats[t.id] || (stats[t.id] = { h: "", n: 0 });
    const quick = correct && !isSlow(t, s.q, ms);
    rec.h = (rec.h + (correct ? "1" : "0")).slice(-6); rec.n++; rec.t = now;
    rec.f = ((rec.f || "") + (quick ? "1" : "0")).slice(-4);
    if (!rec.first) rec.first = now;
    schedule(rec, correct, !quick, now);
    ctx.save();
    if (cfg().sound) speak(t.kana);

    const fb = $("qfb");
    const meaning = t.en ? ` · ${t.en}` : "";
    if (correct) {
      fb.textContent = `✓ ${t.kana} = ${t.roma}${meaning}`; fb.className = "qfb good";
      setTimeout(() => { if (session === s && s.target === t && s.locked) next(); }, s.words ? 1100 : (s.mode === "type" ? 450 : 650));
    } else {
      fb.textContent = `✗ ${t.kana} is ${t.roma}${meaning}. You picked ${picked}.`; fb.className = "qfb bad";
      // Show the memory picture for the right kana, and for the one picked by mistake, to tell them apart.
      const other = pickedItem && pickedItem !== t.id ? BY_ID[pickedItem] : null;
      $("qmemo").innerHTML = memoLine(t) + (other ? memoLine(other) : "");
      $("qnext").hidden = false;
      if (s.mode !== "type") $("qnext").focus({ preventScroll: true });
    }
    updateProg();
  }

  function updateProg() {
    const s = session;
    // Today: answered so far, plus the one on screen, plus what's left (including missed ones coming back)
    const total = s.queue ? s.asked + s.queue.length + s.due.length + (s.locked ? 0 : 1) : s.len;
    $("qprog").textContent = (total ? `${s.asked} / ${total}` : `${s.asked} answered`) + ` · ${s.right} right`;
    $("qbar").style.width = (total ? Math.round((s.asked / total) * 100) : (s.asked ? Math.round((s.right / s.asked) * 100) : 0)) + "%";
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
      client_id: s.rid,
      what: s.words ? "words" : "chars", mode: s.mixed ? (s.revCount * 2 > s.asked ? "rev" : "tap") : s.mode, script: s.both ? "b" : s.pool[0].script,
      asked: s.asked, correct: s.right, seconds: secs, avg_ms: Math.round(avg * 1000),
      missed: missed.map(it => it.kana), slow: slow.map(it => it.kana)
    }, s.log);
    setTimeout(loadMixups, 1500);

    if (s.today) {
      const p = todayPlan(ctx.state);
      const next = p.nextDue ? ` Next review ${whenText(p.nextDue)}: ${p.nextDueCount} kana.` : "";
      note = p.due.length ? `${p.due.length} review${p.due.length > 1 ? "s are" : " is"} still waiting; start Today again to finish them.`
        : `Today's practice is done.${next}` +
          (p.fresh.length ? ` If you have time, the next ${p.fresh.length} new kana (${p.fresh.map(id => BY_ID[id].kana).join(" ")}) are ready too.` : "");
    }

    const pill = (it, extra) => `<button class="pill" data-say="${it.kana}"><span class="kana">${it.kana}</span> ${it.roma}${extra || ""}</button>`;

    app.innerHTML = `
      <div class="bhead"><h1>${s.today ? "Today done" : perfect ? "Clean run" : "Done"}</h1></div>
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
      ${s.today ? "" : `<button class="act ${missed.length || slow.length ? "undo" : ""}" id="ragain">Go again</button>`}
      <button class="act undo" id="rsetup">${s.today ? "Back to the trainer" : "Change settings"}</button>`;
    if ($("rdrill")) $("rdrill").onclick = () => start(drill);
    if ($("ragain")) $("ragain").onclick = () => start(s.custom);
    $("rsetup").onclick = () => showSetup();
    wireSay();
    window.scrollTo(0, 0);
  }

  // ---------- progress page ----------
  let progressData = null;
  const PDAYS = 30;
  function dkey(t) { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dlabel(key) { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" }); }
  function secs(ms) { return (ms / 1000).toFixed(1) + " s"; }

  function showProgress() {
    session = null;
    app.innerHTML = `<a class="back" href="#train">← Kana trainer</a>
      <div class="bhead"><h1>Progress <span class="jp">進歩</span></h1><p class="why" id="psrc">Loading your answers…</p></div>
      <div id="pbody"></div>`;
    const done = d => { progressData = d || { days: [], kana: [], source: "device" }; drawProgress(); };
    (ctx.progressData ? ctx.progressData() : Promise.resolve(null)).then(done, () => done(null));
    loadMixups();
  }

  function drawProgress() {
    const body = $("pbody"); if (!body || !progressData) return;
    const d = progressData, stats = ctx.state.kana, today = dayStart(Date.now());
    $("psrc").textContent = d.source === "all"
      ? "From all your devices. Charts cover the last 30 days."
      : "From this device only (sign in on the home page to include your other devices). Charts cover the last 30 days.";

    // the last 30 calendar days, oldest first, with empty days filled in
    const byDay = {}; d.days.forEach(x => { byDay[x.day] = x; });
    const days = [];
    for (let i = PDAYS - 1; i >= 0; i--) {
      const key = dkey(today - i * DAY + 12 * 3600000);
      const x = byDay[key] || { day: key, answers: 0, correct: 0, avg_ms: 0 };
      days.push({ day: key, answers: +x.answers || 0, correct: +x.correct || 0, avg_ms: +x.avg_ms || 0 });
    }
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].answers) streak++;
      else if (i === days.length - 1) continue;   // today not practised yet: count from yesterday
      else break;
    }
    const practised = days.filter(x => x.answers).length;
    const met = id => stats[id] && stats[id].n > 0;
    const cover = sc => {
      const ids = PATH_IDS.filter(id => id[0] === sc);
      return { total: ids.length, met: ids.filter(met).length, strong: ids.filter(id => level(stats[id]) === "strong").length };
    };
    const H = cover("h"), K = cover("k");
    const trip = ctx.state.trip ? Math.round((new Date(ctx.state.trip + "T00:00:00") - today) / DAY) : null;

    const tile = (label, value, note) => `<div class="tile"><div class="tl">${label}</div><div class="tv">${value}</div>${note ? `<div class="tn">${note}</div>` : ""}</div>`;
    const covBar = (name, c) => `<div class="cov"><div class="cov-h"><span>${name}</span><span>${c.strong} strong · ${c.met} met · ${c.total}</span></div>
      <div class="cov-bar" role="img" aria-label="${name}: ${c.strong} strong, ${c.met} met, of ${c.total}">
      <i class="cs" style="width:${100 * c.strong / c.total}%"></i><i class="cm" style="width:${100 * (c.met - c.strong) / c.total}%"></i></div></div>`;

    const known = (d.kana || []).filter(x => BY_ID[x.item] && +x.answers >= 3);
    const slowest = known.filter(x => +x.median_ms > 0).sort((a, b) => b.median_ms - a.median_ms).slice(0, 8);
    const shaky = known.filter(x => +x.accuracy < 100).sort((a, b) => a.accuracy - b.accuracy || b.answers - a.answers).slice(0, 8);
    const pills = (rows, f) => rows.length ? `<div class="mix">${rows.map(x => `<button class="pill" data-say="${BY_ID[x.item].kana}"><span class="kana">${BY_ID[x.item].kana}</span> ${f(x)}</button>`).join("")}</div>`
      : '<p class="desc">Not enough answers yet: each kana needs 3 or more in the last 30 days.</p>';
    const hasData = days.some(x => x.answers);

    body.innerHTML = `
      <div class="tiles">
        ${tile("Streak", streak + (streak === 1 ? " day" : " days"), days[days.length - 1].answers ? "Practised today" : (streak ? "Practise today to keep it" : ""))}
        ${tile("Days practised", practised, "in the last 30")}
        ${tile("Strong kana", H.strong + K.strong, `of ${H.met + K.met} met`)}
        ${tile("Until Japan", trip == null ? "–" : Math.max(trip, 0) + " days", trip == null ? "Set the trip date on the home page" : "")}
      </div>
      <div class="card"><h2>Kana covered</h2>${covBar("Hiragana", H)}${covBar("Katakana", K)}
        <div class="legend" style="margin-top:8px"><span><i class="ls"></i>Strong</span><span><i class="lm"></i>Met</span><span><i></i>Not met yet</span></div></div>
      ${hasData ? `
      <div class="card"><h2>Answers per day</h2><div class="chart" id="c-days"></div></div>
      <div class="card"><h2>Accuracy</h2><p class="desc" style="margin:0 0 4px">Share of answers right, on days you practised.</p><div class="chart" id="c-acc"></div></div>
      <div class="card"><h2>Average answer time</h2><p class="desc" style="margin:0 0 4px">Lower is better. Under 3 seconds counts as quick.</p><div class="chart" id="c-speed"></div></div>
      <details class="card ptable"><summary>Show the numbers as a table</summary><table>
        <thead><tr><th>Day</th><th>Answers</th><th>Right</th><th>Accuracy</th><th>Avg time</th></tr></thead>
        <tbody>${days.filter(x => x.answers).reverse().map(x => `<tr><td>${dlabel(x.day)}</td><td>${x.answers}</td><td>${x.correct}</td><td>${Math.round(100 * x.correct / x.answers)}%</td><td>${x.avg_ms ? secs(x.avg_ms) : "–"}</td></tr>`).join("")}</tbody>
      </table></details>` : '<div class="card"><p class="desc">No practice in the last 30 days yet. Do a Today session and your charts appear here.</p></div>'}
      <div class="card"><h2>Slowest kana</h2><p class="desc" style="margin:0 0 8px">Median time for right answers, last 30 days.</p>${pills(slowest, x => secs(+x.median_ms))}</div>
      <div class="card"><h2>Least accurate</h2>${pills(shaky, x => Math.round(+x.accuracy) + "%")}</div>
      ${mixupsHtml()}`;
    wireSay(); wireMixups();
    if (hasData) {
      const pts = days.map((x, i) => ({ i, day: x.day, x }));
      columnChart($("c-days"), pts, p => p.x.answers, p => [p.x.answers + " answers", dlabel(p.day) + (p.x.answers ? " · " + Math.round(100 * p.x.correct / p.x.answers) + "% right" : "")]);
      const on = pts.filter(p => p.x.answers);
      lineChart($("c-acc"), on, p => 100 * p.x.correct / p.x.answers, { max: 100, ticks: [0, 50, 100], fmt: v => Math.round(v) + "%",
        tip: p => [Math.round(100 * p.x.correct / p.x.answers) + "% right", dlabel(p.day) + " · " + p.x.answers + " answers"] });
      const sp = on.filter(p => p.x.avg_ms);
      const smax = Math.max(4, Math.ceil(Math.max(...sp.map(p => p.x.avg_ms / 1000), 0)));
      lineChart($("c-speed"), sp, p => p.x.avg_ms / 1000, { max: smax, ticks: [0, Math.round(smax / 2), smax], fmt: v => v.toFixed(1) + " s",
        ref: { value: 3, label: "Quick: 3 s" }, tip: p => [secs(p.x.avg_ms), dlabel(p.day)] });
    }
  }
  window.addEventListener("resize", () => { clearTimeout(drawProgress.t); drawProgress.t = setTimeout(() => { if ($("pbody")) drawProgress(); }, 150); });

  // ---------- small SVG charts (single series, hover and keyboard tooltip) ----------
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function chartFrame(box, height) {
    box.innerHTML = "";
    const W = Math.max(240, box.clientWidth), Hh = height;
    const svg = el("svg", { width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}`, tabindex: 0, role: "img" }, box);
    const tip = document.createElement("div"); tip.className = "ctip"; tip.hidden = true; box.appendChild(tip);
    return { svg, tip, W, H: Hh, l: 34, r: 12, t: 12, b: 24 };
  }
  function grid(f, ticks, y, fmt) {
    ticks.forEach(v => {
      el("line", { x1: f.l, x2: f.W - f.r, y1: y(v), y2: y(v), class: "c-grid" }, f.svg);
      el("text", { x: f.l - 6, y: y(v) + 4, class: "c-axis", "text-anchor": "end" }, f.svg).textContent = fmt(v);
    });
  }
  function xLabels(f, x, n, first, last) {
    el("text", { x: x(0), y: f.H - 6, class: "c-axis", "text-anchor": "start" }, f.svg).textContent = dlabel(first);
    el("text", { x: x(n - 1), y: f.H - 6, class: "c-axis", "text-anchor": "end" }, f.svg).textContent = "Today";
  }
  function showTip(f, cx, cy, lines) {
    f.tip.hidden = false; f.tip.textContent = "";
    lines.forEach((t, i) => { const d = document.createElement("div"); d.className = i ? "ct2" : "ct1"; d.textContent = t; f.tip.appendChild(d); });
    const w = f.tip.offsetWidth;
    f.tip.style.left = Math.min(Math.max(0, cx - w / 2), f.W - w) + "px";
    f.tip.style.top = Math.max(0, cy - f.tip.offsetHeight - 10) + "px";
  }
  function interact(f, count, show) {
    let cur = -1;
    const set = i => { cur = Math.max(0, Math.min(count - 1, i)); show(cur); };
    const hide = () => { f.tip.hidden = true; f.svg.querySelectorAll(".hot").forEach(e => e.classList.remove("hot")); const c = f.svg.querySelector(".c-cross"); if (c) c.remove(); };
    f.svg.addEventListener("pointerleave", hide);
    f.svg.addEventListener("blur", hide);
    f.svg.addEventListener("focus", () => set(count - 1));
    f.svg.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { e.preventDefault(); set(cur - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); set(cur + 1); }
    });
    return set;
  }

  function columnChart(box, pts, val, tipText) {
    const f = chartFrame(box, 170), n = pts.length;
    const max = Math.max(...pts.map(val), 1), top = max <= 10 ? 10 : Math.ceil(max / 20) * 20;
    const ih = f.H - f.t - f.b, step = (f.W - f.l - f.r) / n, bw = Math.min(24, step - 2);
    const x = i => f.l + i * step + (step - bw) / 2, y = v => f.t + ih - (v / top) * ih;
    grid(f, [0, top / 2, top], y, v => String(Math.round(v)));
    f.svg.setAttribute("aria-label", "Answers per day for the last 30 days. Use the arrow keys for each day.");
    const bars = pts.map((p, i) => {
      const v = val(p); if (!v) return null;
      const bx = x(i), by = y(v), h = f.t + ih - by, r = Math.min(4, h, bw / 2);
      return el("path", { class: "c-bar", d: `M${bx},${by + h}V${by + r}Q${bx},${by} ${bx + r},${by}H${bx + bw - r}Q${bx + bw},${by} ${bx + bw},${by + r}V${by + h}Z` }, f.svg);
    });
    xLabels(f, i => x(i) + bw / 2, n, pts[0].day);
    const set = interact(f, n, i => {
      f.svg.querySelectorAll(".hot").forEach(e => e.classList.remove("hot"));
      if (bars[i]) bars[i].classList.add("hot");
      const v = val(pts[i]);
      showTip(f, x(i) + bw / 2, v ? y(v) : f.t + ih, tipText(pts[i]));
    });
    pts.forEach((p, i) => {
      const hit = el("rect", { x: f.l + i * step, y: f.t, width: step, height: ih, fill: "transparent" }, f.svg);
      hit.addEventListener("pointerenter", () => set(i));
    });
  }

  function lineChart(box, pts, val, o) {
    const f = chartFrame(box, 160);
    const ih = f.H - f.t - f.b, xw = f.W - f.l - f.r - 30;   // room on the right for the end label
    const x = i => f.l + (i / (PDAYS - 1)) * xw, y = v => f.t + ih - (Math.min(v, o.max) / o.max) * ih;
    grid(f, o.ticks, y, o.fmt);
    f.svg.setAttribute("aria-label", (box.id === "c-acc" ? "Accuracy" : "Average answer time") + " on practice days. Use the arrow keys for each day.");
    if (o.ref) {
      el("line", { x1: f.l, x2: f.l + xw, y1: y(o.ref.value), y2: y(o.ref.value), class: "c-ref" }, f.svg);
      el("text", { x: f.l + xw, y: y(o.ref.value) - 5, class: "c-axis", "text-anchor": "end" }, f.svg).textContent = o.ref.label;
    }
    if (!pts.length) return;
    if (pts.length > 1) el("path", { class: "c-line", d: pts.map((p, k) => (k ? "L" : "M") + x(p.i) + "," + y(val(p))).join("") }, f.svg);
    const dots = pts.map(p => el("circle", { class: "c-dot", cx: x(p.i), cy: y(val(p)), r: 4 }, f.svg));
    const last = pts[pts.length - 1];
    el("text", { x: x(last.i) + 8, y: y(val(last)) + 4, class: "c-end" }, f.svg).textContent = o.fmt(val(last));
    el("text", { x: f.l, y: f.H - 6, class: "c-axis" }, f.svg).textContent = dlabel(dkey(dayStart(Date.now()) - (PDAYS - 1) * DAY + 12 * 3600000));
    el("text", { x: f.l + xw, y: f.H - 6, class: "c-axis", "text-anchor": "end" }, f.svg).textContent = "Today";
    const set = interact(f, pts.length, k => {
      let c = f.svg.querySelector(".c-cross");
      if (!c) c = el("line", { class: "c-cross", y1: f.t, y2: f.t + ih }, f.svg);
      c.setAttribute("x1", x(pts[k].i)); c.setAttribute("x2", x(pts[k].i));
      dots.forEach((d, j) => d.classList.toggle("hot", j === k));
      showTip(f, x(pts[k].i), y(val(pts[k])), o.tip(pts[k]));
    });
    f.svg.addEventListener("pointermove", e => {
      const r = f.svg.getBoundingClientRect(), px = (e.clientX - r.left) * (f.W / r.width);
      let best = 0; pts.forEach((p, k) => { if (Math.abs(x(p.i) - px) < Math.abs(x(pts[best].i) - px)) best = k; });
      set(best);
    });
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
    const p = todayPlan(state);
    return { h: count("h"), k: count("k"), today: { review: p.due.length, fresh: p.fresh.length, nextDue: p.nextDue ? whenText(p.nextDue) : "" } };
  }

  window.KanaTrainer = {
    render, summary, presets: Object.keys(PRESETS),
    _test: { ITEMS, BY_ID, LOOK, options, collide, buildPool, WITEMS, tokenize, display, matchTyped, mutations, wordOptions,
      todayPlan, todayQueue, schedule, PATH, setMixups, level, memoFor, readiness, get PERSONAL() { return PERSONAL; } }
  };
})();
