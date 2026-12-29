# PAWSOME

A website run entirely by dogs. Biscuit does the windows, Frank is the menu, and nobody here has read the rules.

Every section is something you can play with, on a phone or a computer.

| Section | What it does |
| --- | --- |
| Menu | Frank the dachshund is the navigation bar. He gets longer as you scroll. On a phone he fills the whole screen. |
| Hero | Someone wrote NO DOGS on the window in cream. Biscuit licks off the first word. You can wipe too, or throw him a treat. |
| Pup cups | A coffee shop where the drink looks back at you. Six flavours, floating toppings you can flick, and a barista who never gets your name right. You can save the cup as a picture. |
| The film | Fetch: 24 seconds, one ball. The page takes the colours of the film, the ball flies out of the frame, and Noodle runs along the bottom instead of a bar. |
| Can I eat this? | Ask Olive about a food. She nods, thinks, or shakes her head, and tells you why. |
| Solve the puzzle | A wooden jigsaw of a real dog, in 12, 24 or 48 pieces. Finish it and he wakes up. |
| Eau de Toilette | A perfume ad with real smoke. Tap the bottle to spray, stir the air with a finger, try six scents. One of them is shampoo. |
| Staff group chat | Say anything. Don't say "walk". |
| Now barking | Eight dogs ride a record and bark real songs. Big dogs sing low. Scratch it by hand, tap a dog, or play it at 78 until they fall off. |
| Jobs | Fill in the form for your dog, fold it into a paper plane and throw it. He gets a staff badge you can save. |
| Footer | Floof. You can pet him. |

## Run it

```
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`. It is plain files, so any host can serve it.

On Vercel, set the root directory to this folder. It finds the rest by itself.

## Change it

- `site.config.js`: name, description, web address, email and social links. The footer shows your email in big letters once you add it.
- `src/data`: everything the dogs say, the cups, the foods, the perfumes, the songs and the jobs. A song is one line of notes in `tunes.js`.
- `public/film`: the film, upright for phones and wide for computers.
- `src/html`, `src/styles`, `src/scenes`: one file per section in each.

## How it is made

Plain JavaScript and WebGL2, built with Vite. The only library in the page is Lenis (smooth scrolling with a mouse).

- The dogs are photographs. Each one is cut out, laid over a mesh and given joints, so the head turns, the jaw opens and the eyes look at you.
- The smoke is a small wind simulation. Your finger pushes the air, and the letters of the old name turn into smoke when you change the scent.
- The record writes the song: its angle is the time, so if you slow it down or turn it back, the dogs follow. The barks are one small sound file, made by code and tuned note by note. Drums, bass and chords are made in the browser.
- A scene loads when you get close to it, stops when it is off the screen, and draws fewer pixels on a slow phone.
- With "reduce motion" turned on, nothing moves by itself.
- Without scripts, or without WebGL, the text and links still work and each scene is a still picture.
- Nothing is sent anywhere. Your dog's name and your progress stay in your own browser, and so does the photo you add to the badge.

`tools` holds the script that prepared the fonts.

## Photos and fonts

The full list is on the site: Photo credits, at the bottom of the page. It comes from `src/data/credits.js`.

- Frank is from Wikimedia Commons, by Igor Bredikhin (CC BY 3.0), cut out and stretched.
- The other dogs and the food are from [Unsplash](https://unsplash.com/license).
- Google Sans Flex and Bodoni Moda are under the [SIL Open Font License](https://openfontlicense.org/).
- The songs are old enough to belong to everyone. The arrangements, the barks, the film and its music were made for this site.
- Floof, the cups, the perfume bottle, the tennis ball, the treats and the wood were made for this site.

## Where the facts come from

- Foods: [American Kennel Club](https://www.akc.org/expert-advice/nutrition/human-foods-dogs-can-and-cant-eat/), [Pet Poison Helpline](https://www.petpoisonhelpline.com/), [VCA](https://vcahospitals.com/know-your-pet/macadamia-nut-poisoning). Nutmeg, yam and kola nut could not be checked against those pages. The site is careful with all three, and it tells people to call their vet.
