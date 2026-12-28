# Flyleaf

An animated library of 32 complete public-domain books. Spin the ring, pull a book out, read it, borrow it, and see the day you'll finish.

## Run it
    node tools/serve.cjs 8080     # then open http://localhost:8080

It is a static site with no build step, so any static host works (GitHub Pages, Vercel, Netlify). Opening `index.html` directly from disk won't work, because browsers block modules there.

## Where things are
| Path | What it does |
| --- | --- |
| `js/books.js` | The collection: titles, colours, artwork, opening lines |
| `js/ring.js` | The 3D entrance |
| `js/stage.js` | The red room, the bending-page book and the bursting titles (shared by the site and the film) |
| `js/motion.js` | Navbar spines, ribbon, page edges, lettering, list movement |
| `js/reader.js` | The full-text reader |
| `js/app.js` | Shelves, calendar, loans, library card, film |
| `books/` | Full texts, made from Project Gutenberg files by `tools/build-texts.py` |
| `film/` | The film and the scene that draws it |

## Rebuild the film
With the server running on 8080 and Playwright and ffmpeg installed:

    node tools/render-film.cjs frames 0 4
    python3 tools/make-score.py score.wav
    ffmpeg -framerate 30 -i frames/%04d.jpg -i score.wav -c:v libx264 -crf 25 -pix_fmt yuv420p -c:a aac film/flyleaf.mp4

## Before you launch commercially
- **Images:** the artwork in `assets/art` came from Pinterest, which does not name the original artists. `assets/art/sources.json` lists every source URL. Get permission or replace the images before commercial use.
- **Books:** the texts are in the public domain in the United States. Other countries can differ.
- **Loans, names and reading places** are saved in each visitor's own browser. There are no accounts or server.
