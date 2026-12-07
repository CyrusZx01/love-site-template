# A website for two people

A small, cinematic couple website — built as a single page that unfolds as you scroll. No framework, no build step: plain HTML, CSS and vanilla JS, with GSAP and Lenis vendored locally so it runs offline.

It is a template. The photographs are generated gradients, the names are placeholders, and every piece of copy is meant to be replaced with your own.

## What's inside

| Section | What happens |
| --- | --- |
| **Hero** | Two names in a variable-weight face; a photograph that opens into the full screen with a liquid WebGL surface under the pointer |
| **Statement** | A paragraph that lights up word by word as you read |
| **Reel** | A pinned horizontal strip of photographs that tilts with your scroll speed |
| **Ten seconds** | A video scrubbed by scroll position, with captions that change beat by beat |
| **Seasons** | Three stacked full-screen cards (Summer / Autumn / Winter) |
| **Before** | Childhood photographs that "develop" as they come into view |
| **Late nights** | A completely dark stage where the pointer is a flashlight |
| **Everything else** | A draggable, endless wall of photographs; click one to open it |
| **One more thing** | A holographic scratch card; scratch 42% and it reveals itself |
| **Close** | Press and hold the `&` — the ring fills, then photos and sparks burst out. Below it, a day counter |
| **Between us** | A private diary: pick a name, a mood, write a few lines. Entries are AES-GCM encrypted in this browser and can be exchanged as one-time codes |

Throughout: a password gate, magnetic buttons, scrambled chapter labels in the nav, click sparks, and a grain overlay.

## Run it

```bash
cd love-site-template
python3 -m http.server 5391
# open http://localhost:5391
```

The password gate opens with `demo` — change it before you share the site anywhere.

## Make it yours

Everything you need to touch is in four files: `index.html` (copy and structure), `styles.css` (all colour and type), `main.js` (config + motion), `diary.js` (the diary).

### 1. Photographs

Replace the files in `assets/img/` — keep the filenames, or change the `src` attributes in `index.html`. Export at roughly 1600px on the long edge; JPG at 80 is plenty.

| File | Used in | Suggested shape |
| --- | --- | --- |
| `us.jpg` | Hero, lightbox | landscape or square |
| `mirror.jpg`, `elevator.jpg`, `pout.jpg`, `mcd.jpg`, `closet.jpg`, `bench.jpg`, `dog.jpg`, `little.jpg`, `sparkler.jpg` | Reel, wall, bursts | 3:4 portrait |
| `swap.jpg`, `asleep.jpg` | Reel, wall, flashlight | 9:16 |
| `kitchen.jpg` | Reel, wall | 4:3 |
| `puppy.jpg` | Wall | 2:3 |
| `summer.jpg`, `autumn.jpg`, `winter.jpg` | Season cards | 4:3 |
| `kiss.jpg` | Scratch card (use it only here) | 4:5 |

The wall order and captions live in the `WALL` list at the top of `main.js` — one line per photo. The loader, the hero trail and the closing burst all read from that same list.

### Any number of photos

Eighteen is just how many placeholders there are; the site does not care how many photographs you have.

- **The wall** (`WALL` in `main.js`): add a line per photo — `['filename-without-extension', width / height, 'Alt text']`. The grid re-flows to fit: 12 photos sit in a 4×3 arrangement, 20 in 6×4, five in 3×2. Delete a line to drop a photo. The grid is derived from the list length, so nothing else needs touching.
- **The reel** (the horizontal strip) is plain HTML in `index.html`: copy one `<figure class="reel__item">` block and point it at your image. Two inline values place it — `--ar` (the image's aspect ratio, e.g. `3/4`) and `--h` (its height as a percentage of the band, 48–74). Alternating `reel__item--low` / `reel__item--high` gives the staggered look.
- **The season cards** are `<article class="season">` blocks — copy one if you want a fourth season.
- **The loader** preloads the first ten wall photos; the hero trail cycles through the first ten too.
- **Photos outside the wall** that should still appear in the closing burst go in `BURST_EXTRA` next to `WALL`.

The video: `assets/video/laugh-scrub.mp4` is the scroll-scrubbed version — every frame a keyframe, no audio. `laugh.mp4` is the same clip with sound for the "watch it with sound" dialog. `poster.jpg` is the still shown first. Replace all three, or delete the section if you don't have a clip.

### 2. Names, dates, copy

- Names appear in the hero, the closing section, the footer and the diary (`WHO_LABEL` in `diary.js`).
- `TOGETHER_SINCE` at the top of `main.js` — set it to your date, or `null` to hide the day counter.
- The three season cards are plain headings — rename them to whatever your year actually had.

### 3. The password gate

The gate stores SHA-256 hashes only. The salt is `love-template:`; generate a hash for your own word:

```bash
node -e "const c=require('crypto');console.log(c.createHash('sha256').update('love-template:'+process.argv[1].toLowerCase().replace(/[\s.\-\/]/g,'')).digest('hex'))" 'your word'
```

Paste it into `GATE.hashes` in `main.js`. Any hash in the list opens the gate; an empty list removes it entirely. Change the hint text to match.

### 4. The diary

Open `diary.js` and change one line:

```js
const SEED = 'LOVE-TEMPLATE-CHANGE-ME';
```

Both of you need the same seed. A date works well. Then change the salt next to it if you like — but do it before you write anything, or old entries stop decrypting. Names are in `WHO_LABEL`; moods are `MOOD_EMOJI`.

**How private is it?** Honest answer: entries never leave the browser, and they are properly encrypted at rest — but the key is derived from a word written in the source code. That keeps them away from anyone who picks up your phone, and away from search engines and hosting logs. It does not protect them from someone who has the repository. Use it for keepsakes, not secrets.

Each person's entries stay in their own browser. Sharing an entry copies a small code; the other pastes it into "Got a code from the other one?" and it decrypts with the same seed.

## Deploy

Any static host works. Vercel is one command:

```bash
npx vercel deploy --prod
```

`vercel.json` already sets long cache headers for `assets/` and keeps the site out of search engines. For Netlify, drop the folder in; for GitHub Pages, push and enable Pages — no build step.

## Structure

```
index.html        all copy and structure
styles.css        design tokens, layout, every section
main.js           config (date, gate) + all motion
diary.js          encrypted local diary
assets/img/       photographs (placeholders here)
assets/video/     scrub video, sound video, poster
assets/vendor/    gsap, ScrollTrigger, lenis
```

Accessibility: the page works without JavaScript, keyboards can drive everything interactive, and `prefers-reduced-motion` switches the animation layer off.

## Credits

- [GSAP](https://gsap.com/) 3.12.5 and ScrollTrigger — vendored
- [Lenis](https://github.com/darkroomengineering/lenis) — smooth scroll, vendored
- [Geist](https://vercel.com/font) — typeface, loaded from Google Fonts with a system fallback

## License

MIT — see [LICENSE](LICENSE). Take it, change it, give it to someone.
