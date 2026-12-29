// Who took the photos. Everything from Wikimedia Commons is named here; the rest is on Unsplash.
const L = 'https://creativecommons.org/licenses/', LIC = { by2: ['CC BY 2.0', L + 'by/2.0/'], by3: ['CC BY 3.0', L + 'by/3.0/'], by4: ['CC BY 4.0', L + 'by/4.0/'], sa3: ['CC BY-SA 3.0', L + 'by-sa/3.0/'], sa4: ['CC BY-SA 4.0', L + 'by-sa/4.0/'], zero: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'], pd: ['Public domain', ''] };
// picture on this site, who it is, file on Commons, photographer, licence
export const photos = [
  ['face/frank', 'Frank', 'Short-haired-Dachshund.jpg', 'Igor Bredikhin', 'by3'],
  ['run/frankjr', 'Frank Jr.', 'Short_haired_dachshund_in_race.jpg', 'Imsupercilious', 'sa4'],
  ['run/miso', 'Miso, running', '2020-09-22_Shiba_Inu_running.jpg', 'Daisuke Shirono', 'by2'],
  ['run/dumpling', 'Dumpling', 'Galloping_pug.jpg', 'Tulumnes', 'sa4'],
  ['map/af', 'Afghan Hound', 'Afghan_dog.jpg', 'Wikimedia Commons', 'zero'],
  ['map/au', 'Australian Cattle Dog', 'Australian_Cattle_Dog_portrait.jpg', 'tkcrash123', 'by2'],
  ['map/ml', 'Azawakh', "Azawakh_Fahim_Kel_Az'Amour.jpg", 'Pat028', 'sa3'],
  ['map/cd', 'Basenji', 'Basenji_dorosły_pies.jpg', 'Pleple2000', 'sa3'],
  ['map/mg', 'Coton de Tuléar', 'Coton_de_tulear_Bentley.jpg', 'CotonLover1*', 'zero'],
  ['map/ar', 'Dogo Argentino', 'Dogo_Argentino_in_a_field.jpg', 'Mixtus', 'by4'],
  ['map/br', 'Fila Brasileiro', 'DYLAN-Fila-Brasileiro-dog-7974499964.jpg', 'Patrizia Facco', 'by2'],
  ['map/gl', 'Greenland Dog', 'Pies_grenlandzki_profil120.jpg', 'Pleple2000', 'sa3'],
  ['map/is', 'Icelandic Sheepdog', 'Icleand_Sheepdog_001.jpg', 'Alan Levine', 'by2'],
  ['map/ir', 'Saluki', 'Saluki_dog_(8109906497).jpg', 'Pets Adviser', 'by2'],
  ['tale/laika-s', 'Laika', 'Laika_in_1957.jpg', 'Museum of Cosmonautics, Glavarchive Moscow', 'by4'],
  ['tale/owney-s', 'Owney', 'Owney_with_tags.jpg', '1895, photographer unknown', 'pd'],
  ['tale/stubby-s', 'Stubby', 'Sergeant_Stubby.jpg', 'About 1920, photographer unknown', 'pd'],
  ['tale/balto-s', 'Balto', 'Balto_1925.jpg', '1925, photographer unknown', 'pd'],
  ['tale/bobby-s', 'Bobby', 'Greyfriars_Bobby.jpg', 'About 1865, photographer unknown', 'pd'],
];
const a = (u, t) => (u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t);
export const credits = () => photos.map(([img, who, f, by, l]) => `<li><span><img src="./img/${img}.webp" alt="" loading="lazy" decoding="async"></span><div><b>${who}</b><p>${a('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f).replace(/%2C/g, ','), by)}, ${a(LIC[l][1], LIC[l][0])}</p></div></li>`).join('');
