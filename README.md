# The Road to Japan

A skill tree for learning practical Japanese from Genki I and its workbook, built as a tracker for a two-week trip to Japan.

Five branches: Kana, Genki I grammar (L1 to L12), Say it on the trip, What they say to you, and Signs and kanji. Every node says why it matters, how to prove you have it, and what it does for you on the trip. Switch to Common mistakes to see the usual error for each node and how to fix it.

## Using it

Tap a node, read it, do the proof, then press Mark as done. Ticks are saved in your browser on that device. Use Backup and reset on the home page to copy your progress to another device. Set your trip date on the home page for a countdown and a lesson pace.

Locked nodes can still be ticked. The lock only shows that a prerequisite is not done yet.

## Kana trainer

Open it from the home page, the Kana branch, or the "Practise this in the trainer" button on a kana node (`#train`).

- **Script:** hiragana, katakana or both.
- **Mode:** Tap (see kana, tap rōmaji), Type (see kana, type rōmaji; accepts spellings like si, tu, hu, zya) or Reverse (see rōmaji, tap kana).
- **Characters:** pick basic rows one at a time, or add dakuten, combinations, extended katakana (ティ, ファ) or Look-alikes (さ/ち, シ/ツ, ソ/ン and others).

Each character remembers its last six answers. The chart colours it strong (last four right), shaky or weak, and new and weak characters come up more often. Wrong options are chosen from look-alikes where possible, so you learn to tell them apart. After a session, "Drill these with their look-alikes" practises the misses together with the characters they get confused with.

Ticking the "Say each character aloud" box uses your device's Japanese voice, if it has one.

Presets you can link to: `#train/h-basic`, `#train/h-marks`, `#train/h-combo`, `#train/h-look`, `#train/k-basic`, `#train/k-ext`, `#train/k-look`. The tables and look-alike groups are at the top of `trainer.js`.

## Edit the content

Each branch is a file in `data/`. Open it on GitHub, press the pencil icon and change a node. Fields:

- `id`: unique across all branches
- `title`, `jp`: name and a short Japanese label
- `requires`: ids that unlock this node (can point to other branches)
- `genki`: where it is in the book and workbook
- `why`, `proof`, `trip`: the three main sections
- `mistake`: `title`, `why`, `fix`, `proof` for the Common mistakes view
- `glyphs` (optional): kanji shown big on the card

Branches are listed in `skills.json`.

## Edition note

Lesson names and grammar follow the Genki I third edition. The second edition has the same 12 lessons and the same kanji, but some grammar sits in different lessons, so check the references against your copy.

## Run locally

The page loads its data with `fetch`, so serve the folder:

    python3 -m http.server

Then open http://localhost:8000.

## Links

Add a branch name to the address to open it, for example `#kanji`. Add `-mistakes` for the mistakes view, for example `#kanji-mistakes`, or `#mistakes` for the home page.
