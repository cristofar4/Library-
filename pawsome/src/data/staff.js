// The staff. One list for the group chat, the wall and the badges. f = how deep he barks.
export const staff = {
  doug: { n: 'Doug', job: 'Manager', c: '#ffc93c', f: 200, seen: 'On your side of the bed' },
  miso: { n: 'Miso', job: 'Screaming', c: '#7fd1c7', f: 430, seen: 'Under the car' },
  olive: { n: 'Olive', job: 'Food safety', c: '#9ec5ff', f: 300, seen: 'In the kitchen' },
  frank: { n: 'Frank', job: 'Navigation', c: '#e3f740', f: 350, seen: 'Up there, being the menu' },
  biscuit: { n: 'Biscuit', job: 'Windows', c: '#5aa9ff', f: 235, seen: 'At the window' },
  radar: { n: 'Radar', job: 'Listening', c: '#ffb3c7', f: 520, seen: 'He heard you looking' },
  pickles: { n: 'Pickles', job: 'Head of Puzzles', c: '#ffd84a', f: 380, seen: 'Under the table, thinking' },
  moose: { n: 'Moose', job: 'Heavy lifting', c: '#ff9a62', f: 120, seen: 'On your sofa. All of it.' },
  cloud: { n: 'Cloud', job: 'Hair', c: '#8f9bff', f: 280, seen: 'On your black trousers' },
  bingo: { n: 'Bingo', job: 'Outside', c: '#5cd18b', f: 260, seen: 'On every street' },
  noodle: { n: 'Noodle', job: 'Speed', c: '#d9c8ff', f: 330, seen: 'Too late, he&rsquo;s gone' },
  hank: { n: 'Hank', job: 'Hiring', c: '#ff8fa3', f: 180, seen: 'In front of a mirror' },
  walnut: { n: 'Walnut', job: 'Music', c: '#bfe8df', f: 210, seen: 'Behind the record player' },
};
export const face = (id, tag = 'span') => `<${tag} class="face"${tag === 'button' ? ` type="button" data-who="${id}" aria-label="Poke ${staff[id].n}"` : ''} style="--c:${staff[id].c}"><i><img src="./img/face/${id}.webp" alt="" width="160" height="160" loading="lazy" draggable="false"></i></${tag}>`;
