# Shhhout

A library that won’t keep quiet. 32 whole classic storybooks and novels, free to read, sorted by how much shouting is in them.

You arrive at night. A librarian called Tobi opens a book he was told not to, and you scroll him through five others until he shouts on the moon. Below that is the library itself: a shelf where the loud books are tall, a pop-up scene for every book, a reader, a phone you can text a book on, a calendar, a library card and a cinema.

## Run it

    npm start            # then open http://localhost:8080

It’s a static site with no build step, so any static host works (GitHub Pages, Netlify, Vercel, Cloudflare Pages). Opening `index.html` straight from disk won’t work, because browsers block modules there.

## Where things are

| Path | What it does |
| --- | --- |
| `index.html`, `css/site.css` | The page and all its styles |
| `js/app.js` | Starts everything, and plays the story to music |
| `js/story/` | The scroll story: seven scenes, the paper and ink shaders, and the cuts between them |
| `js/tobi.js`, `js/moves.js` | Tobi, and how he moves |
| `js/nav.js`, `js/menu.js` | The tightrope navbar, and the building you get instead on a phone |
| `js/shelf.js`, `js/book.js`, `js/popup.js` | The shelf, the page for one book, and its pop-up scene |
| `js/reader.js` | The reader: page turning, loud type, torch, read aloud |
| `js/inbox.js`, `js/ask.js` | Texting a book. Every answer is a real line from its text |
| `js/dates.js`, `js/card.js`, `js/bag.js` | Reading dates, the library card, the bag |
| `js/film.js`, `js/foot.js` | The cinema, and the credits |
| `js/sound.js`, `js/score.js` | Every sound is made in the browser. The score is the timing the story and the film share |
| `js/books.js`, `js/loud.js` | The 32 books, and how loud each one is |
| `books/` | The full texts, one file each |
| `tools/` | The scripts that measured the books, sculpted Tobi and recorded the film |

## Add a book

1. Put its text in `books/<id>.json`, in the same shape as the others.
2. Run `python3 tools/loudness.py` to count its exclamation marks, capitals and whispers.
3. Add its title, author and colour to `js/books.js`.
4. Run `node tools/check-lines.mjs`. It checks that every quote on the site is really in the book.

## Make the film again

The film isn’t a screen recording. The page is drawn one frame at a time and every frame is saved, so it never stutters. Run this after you change the site and want the film to match:

    npm start                                             # in one terminal
    SITE=http://localhost:8080 tools/film/make.sh wide    # in another. Use `tall` for the phone version

You need Node with Playwright and its Chromium, ffmpeg, and Python 3 with numpy and opencv-python. Allow an hour or two for each version if there’s no graphics card. If you stop it, run the same command again and it skips the story frames it already has. The cues live in `js/score.js`, and the hand that uses the page is in `tools/film/wide.js` and `tall.js`.

The picture you see before the 3D is ready is the story’s own first frame. If you change the opening scene, run `SITE=http://localhost:8080 node tools/film/still.cjs` as well.

## Before you launch it as a business

- **Pictures.** The engravings and paintings were found on Pinterest, which rarely says who made them. `assets/cut/sources.json` and `assets/plates/plates.json` list where each one was found, and the site credits them in its footer. Get permission or replace them before you make money from the site.
- **Books.** The texts come from Project Gutenberg and are out of copyright in the United States. Other countries have different rules.
- **Privacy.** Names, loans and reading places are kept in each visitor’s own browser. There are no accounts and no server.

Archivo, Literata and Covered By Your Grace are used under the SIL Open Font License. three.js is used under the MIT licence.
