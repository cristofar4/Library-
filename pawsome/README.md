# PAWSOME

A website run entirely by dogs. Biscuit does the windows, Frank is the menu, and nobody here has read the rules.

Every section is something you can play with, on a phone or a computer.

| Section | What it does |
| --- | --- |
| Menu | Frank the dachshund is the navigation bar. He gets longer as you scroll. On a phone he fills the whole screen. |
| Hero | Biscuit licks cream off the glass and finds the sign under it. You can lick too, or throw him a treat. |
| Where's home? | A wooden wall map. Drag each dog to the country his breed comes from and the country grows his coat. |
| Race day | Six dogs, six sizes, one blue track. Pick one and tap to cheer. |
| Can I eat this? | Ask Olive about a food. She nods, thinks, or shakes her head, and tells you why. |
| Solve the puzzle | A wooden jigsaw of a real dog, in 12, 24 or 48 pieces. Finish it and he wakes up. |
| Your dog's day | Food, water and human years for your own dog, and four things to do today. |
| Staff group chat | Say anything. Don't say "walk". |
| Bedtime stories | Five true stories in a pop-up book. Pull the cord to read by torchlight. |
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
- `src/data`: everything the dogs say, the foods, the breeds, the stories and the jobs.
- `src/html`, `src/styles`, `src/scenes`: one file per section in each.

## How it is made

Plain JavaScript and WebGL2, built with Vite. The only libraries in the page are Lenis (smooth scrolling with a mouse) and earcut (it cuts the countries into triangles).

- The dogs are photographs. Each one is cut out, laid over a mesh and given joints, so the head turns, the jaw opens and the eyes look at you.
- A scene loads when you get close to it, stops when it is off the screen, and draws fewer pixels on a slow phone.
- With "reduce motion" turned on, nothing moves by itself.
- Without scripts, or without WebGL, the text and links still work and each scene is a still picture.
- Nothing is sent anywhere. Your dog's name, weight and progress stay in your own browser, and so does the photo you add to the badge.

`tools` holds the two scripts that prepared the fonts and the map.

## Photos and fonts

The full list is on the site: Photo credits, at the bottom of the page. It comes from `src/data/credits.js`.

- Nineteen photos are from Wikimedia Commons, by Igor Bredikhin, Imsupercilious, Daisuke Shirono, Tulumnes, tkcrash123, Pat028, Pleple2000, CotonLover1*, Mixtus, Patrizia Facco, Alan Levine, Pets Adviser, the Museum of Cosmonautics and others. All were cut out, and some were recoloured. Cut-outs of photos under a ShareAlike licence keep that licence.
- The other dogs and the food are from [Unsplash](https://unsplash.com/license).
- The map uses [Natural Earth](https://www.naturalearthdata.com/), which is public domain.
- Google Sans Flex and Yeseva One are under the [SIL Open Font License](https://openfontlicense.org/).
- Floof, the tennis ball, the treats and the wood were made for this site.

## Where the facts come from

- Owney: [US Postal Service](https://facts.usps.com/owney-the-postal-dog/), [National Postal Museum](https://postalmuseum.si.edu/owney)
- Stubby: [Smithsonian](https://www.si.edu/object/stubby%3Anmah_439710), [Connecticut History](https://connecticuthistory.org/a-true-dog-of-war-sergeant-stubby/)
- Balto and Togo: [History](https://www.history.com/articles/the-sled-dog-relay-that-inspired-the-iditarod), [American Kennel Club](https://www.akc.org/expert-advice/news/togo-siberian-husky-sled-dog-hero-of-1925/)
- Laika: [NBC News](https://www.nbcnews.com/id/wbna24069819), [Nature](https://www.nature.com/articles/449541a)
- Bobby: [Historic UK](https://www.historic-uk.com/HistoryUK/HistoryofScotland/Greyfriars-Bobby/), [Museums & Galleries Edinburgh](https://www.cultureedinburgh.com/museums/curatorsinsights/iconic-greyfriars-bobby-objects)
- Feeding: 70 × kg^0.75 × 1.6 kcal a day, the usual starting point for a neutered adult ([AAHA](https://www.aaha.org/globalassets/02-guidelines/2021-nutrition-and-weight-management/resourcepdfs/nutritiongl_box1.pdf)), and 55 ml of water per kg.
- Human years: [the 2020 study](https://www.genome.gov/news/news-release/nhgri-researchers-reframe-dog-to-human-aging-comparisons).
- Foods: [American Kennel Club](https://www.akc.org/expert-advice/nutrition/human-foods-dogs-can-and-cant-eat/), [Pet Poison Helpline](https://www.petpoisonhelpline.com/), [VCA](https://vcahospitals.com/know-your-pet/macadamia-nut-poisoning). Nutmeg, yam and kola nut could not be checked against those pages. The site is careful with all three, and it tells people to call their vet.
