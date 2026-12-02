# The Road to Japan

A skill tree for learning practical Japanese from Genki I and its workbook, built as a tracker for a two-week trip to Japan.

It is laid out like a Japanese train map. Each branch is a line with its own colour and letter, and each node is a numbered station:

| Line | Code | Colour |
| --- | --- | --- |
| Kana | K | green |
| Genki I grammar (L1 to L12) | G | orange |
| Say it on the trip | S | red |
| What they say to you | L | blue |
| Signs and kanji | R | purple |

Every station says why it matters, how to prove you have it, and what it does for you on the trip. Switch to Common mistakes (the amber "service alerts" view) to see the usual error at each station and how to fix it.

## Using it

Open a line, tap a station, read it, do the proof, then press Mark as passed. The "次は Next" tag shows the next station to work on. A station that needs one on another line shows "Change from" with that station's number. Opening a station shows it as a station sign, with the previous and next stations underneath, so you can step along the line.

Marks are saved in your browser on that device. Use Backup and reset on the home page to copy your progress to another device. Set your trip date on the departure board for a countdown and a lesson pace.

Stations you have not reached can still be marked. Reaching them only means their prerequisites are done.

The page follows your phone's light or dark setting.

## Kana trainer

Open it from the home page, the Kana line, or the "Practise this in the trainer" button on a kana node (`#train`).

- **Script:** hiragana, katakana or both.
- **Mode:** Tap (see kana, tap rōmaji), Type (see kana, type rōmaji; accepts spellings like si, tu, hu, zya) or Reverse (see rōmaji, tap kana).
- **Characters:** pick basic rows one at a time, or add dakuten, combinations, extended katakana (ティ, ファ) or Look-alikes (さ/ち, シ/ツ, ソ/ン and others).

Each character remembers its last six answers. The chart colours it strong (last four right), shaky or weak, and new and weak characters come up more often. A character you miss comes back three questions later in the same round. Wrong options come from the characters you chose to practise, look-alikes first, so you learn to tell them apart without being shown kana you have not met yet.

After a round you see your average answer time (from the character appearing to your answer), what you missed, and what you got right but slowly (over 3 seconds, or 5 in Type mode). "Drill these" practises the misses with their look-alikes, plus the slow ones.

### Words

Switch Practise to Words for 93 short words (Genki I vocabulary and words you will see on the trip) that train what single characters can't: the small っ (きっぷ), long vowels (とうきょう, コーヒー) and small ゃゅょ (びょういん). Filter by All words, Small tsu, Long vowels or Combinations, in hiragana, katakana or both.

Wrong options are the same word with one change a learner would make: the っ dropped, a long vowel shortened, a small ゃ written big (びょういん and びよういん), or one kana swapped. Reverse mode shows the rōmaji and meaning and asks for the kana spelling. Rōmaji spells long vowels out (とう is tou, コー is koo). In Type mode you can also write ō or ô, and ー as a hyphen (ko-hi-). Shortening a long vowel (tokyo for とうきょう) is marked wrong, because that is the mistake being trained.

The Kana stations link to matching word drills: K02's mistake, K03, K05's mistake and K06. The word list is at the top of the words section in `trainer.js`, one `kana|meaning` per entry.

Type mode also accepts the kana itself, so a Japanese phone keyboard that turns "ka" into か is fine. Reverse mode never asks for ぢ or づ, because their rōmaji ("ji", "zu") is the same as じ and ず.

Ticking the "Say each character aloud" box uses your device's Japanese voice, if it has one.

Presets you can link to: `#train/h-basic`, `#train/h-marks`, `#train/h-combo`, `#train/h-look`, `#train/k-basic`, `#train/k-ext`, `#train/k-look`. The tables and look-alike groups are at the top of `trainer.js`.

## Edit the content

Each line is a file in `data/`. Open it on GitHub, press the pencil icon and change a station. Stations are numbered in the order they appear in the file, so G01 is the first entry in `data/grammar.json`. Fields:

- `id`: unique across all lines
- `title`, `jp`: English name, and the Japanese shown big on the station sign
- `requires`: ids that must be done first (can point to other lines)
- `genki`: where it is in the book and workbook
- `why`, `proof`, `trip`: the three main sections
- `mistake`: `title`, `why`, `fix`, `proof` for the Common mistakes view
- `glyphs` (optional): kanji shown on the station
- `train` (optional): trainer presets for the Learn and Common mistakes views

Lines are listed in `skills.json`, each with its `code` (the letter), `color`, and `ink` (the text colour on top of that colour).

## Edition note

Lesson names, grammar and kanji follow the Genki I third edition and its workbook. Proofs that need someone to listen or check assume an italki tutor.

## Run locally

The page loads its data with `fetch`, so serve the folder:

    python3 -m http.server

Then open http://localhost:8000.

## Links

Add a line's id to the address to open it, for example `#kanji`. Add `-mistakes` for the mistakes view, for example `#kanji-mistakes`, or `#mistakes` for the home page.
