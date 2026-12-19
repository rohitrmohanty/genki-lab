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

Marks are saved in your browser, and synced across devices once you set up Supabase (see below). Backup and reset on the home page also lets you copy progress by hand. Set your trip date on the departure board for a countdown and a lesson pace.

Stations you have not reached can still be marked. Reaching them only means their prerequisites are done.

The page follows your phone's light or dark setting.

## Kana trainer

Open it from the home page, the Kana line, or the "Practise this in the trainer" button on a kana node (`#train`).

- **Script:** hiragana, katakana or both.
- **Mode:** Tap (see kana, tap rōmaji), Type (see kana, type rōmaji; accepts spellings like si, tu, hu, zya), Reverse (see rōmaji, tap kana) or Mixed (Tap and Reverse questions mixed, as in Today).
- **Characters:** pick basic rows one at a time, or add dakuten, combinations, extended katakana (ティ, ファ) or Look-alikes (さ/ち, シ/ツ, ソ/ン and others).

Each character remembers its last six answers. The chart colours it strong (last four right), shaky or weak, and new and weak characters come up more often. A character you miss comes back three questions later in the same round. Wrong options come from the characters you chose to practise, look-alikes first, so you learn to tell them apart without being shown kana you have not met yet.

After a round you see your average answer time (from the character appearing to your answer), what you missed, and what you got right but slowly (over 3 seconds, or 5 in Type mode). "Drill these" practises the misses with their look-alikes, plus the slow ones.

### Today

The **Today** card at the top of the trainer plans each session:

- **Reviews.** Every kana you have met has a review date. Right and quick moves it further out (1, 3, 7, 16, 35, 75, then 150 days); right but slow (over 3 seconds) keeps the same gap, because reading should be quick; wrong brings it back today. Answering a kana before its review date doesn't move it, so repeating one ten times in a sitting counts as one review. Up to 25 reviews a session.
- **New kana.** Introduced a row at a time in Genki order: hiragana あ, か, さ… then dakuten and combinations, then katakana. You see the new row first (tap to hear each one), and each comes up twice. New kana only come when the ones you know are holding up: at least 85% of your recent answers right (each kana's last four), no more than 3 kana slipping (two or more misses in their last four), and fewer than 8 still on their first review. No more than 10 new a day. While new kana wait, the Today card shows where you are and which kana keep slipping, with a button to drill them and their look-alikes.
- **Missed** kana come back three questions later in the same session.
- **Direction.** Today is **Mixed** by default: some questions show the kana (read it), some show the rōmaji (pick the kana from four look-alikes). About a third are flipped, and kana that keep slipping or that you mix up are flipped about 60% of the time, because choosing between look-alikes is where they go wrong. A kana's first question is never flipped. Switch to **Kana → rōmaji** or **Rōmaji → kana** on the Today card; the slipping drill follows the same switch.

Free practice, below the Today card, works as before, and its answers also count as reviews when a kana is due.

### Memory pictures

Every basic hiragana and katakana has a short memory picture in [`memory.js`](memory.js), written so look-alikes and same-row neighbours point at the stroke that tells them apart (く is a beak with nothing else, き a key with two bars, け a keg on a post). Dakuten, combinations and extended katakana are explained from their base kana. You see them on the New today screen, after a wrong answer (for the right kana and the one you picked), and when you tap a kana in the chart. Rewrite any that don't click: your own picture works better than anyone else's.

### Strong kana

A kana is **strong** once you've answered it right and quickly four times running: under 3 seconds (5 when typing), or for words 5 seconds (9 typing). Right but slow answers keep it shaky, because reading a sign needs to be quick. The chart colours and the home page count use this.

### Progress

**See your progress** on the Today card opens a page with your streak, days practised, strong kana and days until the trip; how much of each script you've met and made strong; answers per day, accuracy and average answer time over the last 30 days (hover or use the arrow keys for each day, or open the table); your slowest and least accurate kana; and your mix-ups. Signed in, it covers all your devices; otherwise this one.

### Your mix-ups

Every answer is saved: what you were asked, what you picked or typed, and how long it took. Pairs you confuse (asked ね, answered れ) appear under **Your mix-ups**, are used first as wrong options, and **Drill your mix-ups** practises them in Reverse mode. With sync on, this covers all your devices.

### Words

Switch Practise to Words for 93 short words (Genki I vocabulary and words you will see on the trip) that train what single characters can't: the small っ (きっぷ), long vowels (とうきょう, コーヒー) and small ゃゅょ (びょういん). Filter by All words, Small tsu, Long vowels or Combinations, in hiragana, katakana or both.

Wrong options are the same word with one change a learner would make: the っ dropped, a long vowel shortened, a small ゃ written big (びょういん and びよういん), or one kana swapped. Reverse mode shows the rōmaji and meaning and asks for the kana spelling. Rōmaji spells long vowels out (とう is tou, コー is koo). In Type mode you can also write ō or ô, and ー as a hyphen (ko-hi-). Shortening a long vowel (tokyo for とうきょう) is marked wrong, because that is the mistake being trained.

The Kana stations link to matching word drills: K02's mistake, K03, K05's mistake and K06. The word list is at the top of the words section in `trainer.js`, one `kana|meaning` per entry.

Type mode also accepts the kana itself, so a Japanese phone keyboard that turns "ka" into か is fine. Reverse mode never asks for ぢ or づ, because their rōmaji ("ji", "zu") is the same as じ and ず.

Ticking the "Say each character aloud" box uses your device's Japanese voice, if it has one.

Presets you can link to: `#train/h-basic`, `#train/h-marks`, `#train/h-combo`, `#train/h-look`, `#train/k-basic`, `#train/k-ext`, `#train/k-look`. The tables and look-alike groups are at the top of `trainer.js`.

## Sync with Supabase

Progress is always saved in the browser you are using. With sync on, it is also saved to your own Supabase database, so your phone and laptop share the same marks, trip date and trainer scores, and every finished trainer round is kept as history.

### One-time setup (about 10 minutes)

1. **Create a project.** Sign up at [supabase.com](https://supabase.com) with the email you want to sign in with, and create a free project. Any region near you is fine.
2. **Create the tables.** The genki-lab project is connected to this repo through Supabase's GitHub integration, so every push to `main` applies new files in [`supabase/migrations`](supabase/migrations) to the database. The files there create `progress` (one row with your whole tracker), `rounds` (one row per trainer round) and a `practice_days` view, all locked so only you can read your rows. For a project without the integration, paste [`supabase/schema.sql`](supabase/schema.sql), the same thing in one file, into **SQL Editor** and press **Run**.
3. **Make your login.** Open **Authentication → Users**, press **Add user → Create new user**, enter your email and a password, tick **Auto Confirm User**, and create it. This is the only account; the site has no sign-up button.
4. **Copy two values.** In **Project Settings → API Keys**, copy the **Project URL** and the **publishable** key (older projects call it the **anon** key). Never use the **secret** or **service_role** key here.
5. **Add them to the site.** Edit `skills.json` on GitHub and fill in `meta.sync`:

   ```json
   "sync": { "url": "https://YOUR-PROJECT.supabase.co", "key": "sb_publishable_..." }
   ```

   The publishable key is meant to be public. The row-level security in `schema.sql` is what keeps your data private.
6. **Sign in on each device.** On the home page, enter that email and password and press **Sign in**. It stays signed in, and your browser or password manager can save the password.
7. **Lock it down.** Open **Authentication → Sign In / Providers** and turn off **Allow new users to sign up**, so nobody else can create an account on your project. Your own login keeps working.

### Database changes

The genki-lab project's tables were created by the files in `supabase/migrations/`. Supabase's GitHub integration watches this repo: when `main` is pushed, it applies any migration file it hasn't run yet. To change the database, add a new file there with a later timestamp in its name (for example `20270105120000_add_notes.sql`). Don't edit or rename the existing ones; Supabase has already applied them. `supabase/schema.sql` is the same setup as one file, for starting a fresh project by hand.

### Good to know

- **Forgotten password.** In Supabase, open **Authentication → Users**, find your account, and use its menu to send a password recovery email; or ask Claude to help reset it.
- **Pausing.** Free projects pause after about a week with little activity. Studying keeps it awake, and the **Keep Supabase awake** GitHub Action also runs a tiny query every three days. If it does pause, open the dashboard and press **Resume project**; your data is kept. GitHub turns off scheduled Actions in a repo with no commits for 60 days and emails you first; re-enable it under the **Actions** tab.
- **Offline.** Marks and trainer rounds are saved on the device and sync the next time it can reach Supabase. The sync card on the home page says if anything is waiting.
- **Two devices.** Each station mark remembers when it last changed, so the newer change wins (an untick on your phone beats an older tick on your laptop). Each kana keeps whichever device has more answers for it. **Reset all** clears every signed-in device.
- **Your data.** See it in **Table Editor**, or ask questions in **SQL Editor**, for example:

  ```sql
  select * from practice_days order by day desc;                 -- rounds, answers and accuracy per day
  select * from confusion_pairs order by times desc;             -- what you mix up with what
  select * from kana_stats order by accuracy, median_ms desc;    -- each kana's accuracy and speed, last 30 days
  ```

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
