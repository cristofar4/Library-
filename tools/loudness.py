"""Reads all 32 books and measures how loud each one is. Writes js/loud.js.
Loudness = exclamation marks per 1,000 words + 1.6 x shouting words + a little for CAPITALS - 0.5 x whispering words,
scaled so the loudest book is 100. The quoted lines are checked against the text word for word."""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, '..', 'books')
QUIET = set('whisper whispered whispering quiet quietly silence silent silently soft softly hush hushed murmur murmured still asleep gentle gently sigh sighed sleep'.split())
SHOUT = set('cried cry cries shouted shout shouting scream screamed screaming roar roared roaring yell yelled yelling exclaimed bellowed howl howled howling thunder thundered crash crashed bang burst shriek shrieked shrieking loud loudly noise bawled'.split())
PICK = {  # id: (cloth, loudest line, quietest line)
 'moby-dick': ('#2450d6', '“There she blows!', 'Softly, softly, and steadily, my men.'),
 'leagues': ('#39b7a8', '“A man! A shipwrecked sailor!”', 'Your dead sleep quietly, at least, Captain, out of the reach of sharks.'),
 'treasure-island': ('#ffc21c', '“Pieces of eight! Pieces of eight! Pieces of eight!”', 'He was a very silent man by custom.'),
 'frankenstein': ('#17161b', 'monster! Ugly wretch!', 'We rest; a dream has power to poison sleep.'),
 'dracula': ('#e2261f', '“Look! Look! Look!', 'Lucy is asleep and breathing softly.'),
 'jane-eyre': ('#f4a3b8', '“Jane! Jane! Jane!”', 'all was moorland loneliness and midnight hush.'),
 'secret-garden': ('#0f9467', '“Pig! Pig! Daughter of Pigs!”', 'there was still a long clear twilight to work in and that was her quiet time.'),
 'alice': ('#ff6b4a', 'Off with his head!', 'There was a dead silence'),
 'war-of-the-worlds': ('#e2261f', '“Way! Way! The Martians are coming!”', 'Nothing but this gaunt quiet.'),
 'time-machine': ('#7d3fc9', '“Story be damned!”', 'And a great quiet had followed.'),
 'earth-to-moon': ('#17161b', 'FIRE!!!”', 'Then a profound silence reigned throughout the crowd.'),
 'kwaidan': ('#39b7a8', '“It was I—I—I! Yuki it was!', 'Say nothing and sit still—as if meditating.'),
 'book-of-tea': ('#f7efdc', 'What a tempest in a tea-cup!', 'Let us dream of evanescence, and linger in the beautiful foolishness of things.'),
 'dorian-gray': ('#0f9467', '“Stop, Basil! I won’t hear it!”', 'It was a sigh of relief.'),
 'gatsby': ('#ffc21c', '“Daisy! Daisy! Daisy!”', 'An awed hush fell upon the bystanders.'),
 'metamorphosis': ('#7d3fc9', '“Help, for pity’s sake, Help!”', 'For a moment everything remained quiet.'),
 'sleepy-hollow': ('#ff6b4a', '“Ay, there goes Brom Bones and his gang!”', 'Still there was no answer.'),
 'midsummer': ('#2450d6', 'You juggler! You cankerblossom!', 'That yet we sleep, we dream.'),
 'souls': ('#f7efdc', 'Shout, you’re free!', 'The trees whispered to the grass, but the children sat with hushed faces.'),
 'call-of-the-wild': ('#39b7a8', '“Now, MUSH!”', 'Over the whiteness and silence brooded a ghostly calm.'),
 'arabian-nights': ('#7d3fc9', '"Oh, happy day! Oh, lucky meeting!"', 'Then, bidding me good-night, I was left to sleep.'),
 'pride-prejudice': ('#f4a3b8', '“Good gracious! Lord bless me!', 'He replied, and was again silent.'),
 'sherlock': ('#17161b', '‘Fritz! Fritz!’', 'It was a wonderfully silent house.'),
 'wind-willows': ('#0f9467', '“O my! O my! O my!”', 'Everything was very still now.'),
 'peter-rabbit': ('#2450d6', "'Stop thief!'", 'His mother put him to bed, and made some camomile tea'),
 'oz': ('#0f9467', '“Don’t chase me! Don’t chase me!”', 'The Lion also curled himself up to sleep and Toto lay beside him.'),
 'pinocchio': ('#ffc21c', 'Brrrr!!!!!', 'For a while Pinocchio was very calm and quiet.'),
 'peter-pan': ('#39b7a8', '“Out with the light! Hide! Quick!”', 'All was as still as salt.'),
 'jungle-book': ('#ff6b4a', '“Kaa! It is Kaa! Run! Run!”', 'Sleep and dream of the kill.'),
 'grimm': ('#e2261f', '‘Tu whu! Tu whu! Tu whu!’', 'He lay down and quietly fell asleep.'),
 'andersen': ('#2450d6', '“Magnificent! Charming! Excellent!”', 'But Night stood still and mute.'),
 'velveteen-rabbit': ('#f7efdc', '"I am Real! The Boy said so!"', 'But the little Rabbit sat quite still for a moment and never moved.'),
}
def raw(t, play):
    w = [x.lower() for x in re.findall(r"[A-Za-zÀ-ÿ]+(?:[’'][A-Za-z]+)?", t)]; n = max(1, len(w))
    caps = 0 if play else len(re.findall(r'\b[A-Z]{4,}\b', t))
    return n, t.count('!'), sum(x in SHOUT for x in w), sum(x in QUIET for x in w), caps
score = lambda n, e, s, q, c: (e + 1.6 * s + .3 * min(c, 2 * n / 1000) - .5 * q) / n * 1000
out, bad = {}, []
for k, (cloth, L, Q) in PICK.items():
    P = [p.replace('_', '') for p in json.load(open(f'{B}/{k}.json')) if not p.startswith('# ')]; txt = ' '.join(' '.join(P).split()); play = k == 'midsummer'
    for q in (L, Q):
        if q not in txt: bad.append((k, q))
    n, e, s, q, c = raw(txt, play); out[k] = dict(k=cloth, s=score(n, e, s, q, c), ex=e, sh=s, hu=q, L=L, Q=Q)
    # the wave: 120 equal slices of the book
    W, tot, cur, bins = 120, sum(len(p) for p in P), 0, [''] * 120
    for p in P: bins[min(W - 1, int(cur / tot * W))] += ' ' + p; cur += len(p)
    v = []
    for t in bins: m = raw(t, play); v.append(max(0, score(*m)) if m[0] > 5 else None)
    for i, x in enumerate(v): v[i] = x if x is not None else (v[i - 1] if i else 0)
    out[k]['v'] = v
top = max(o['s'] for o in out.values())
for o in out.values():
    m = sorted(o['v'])[int(len(o['v']) * .97)] or 1; o['w'] = ''.join(str(min(9, int(round((x / m) ** .7 * 9)))) for x in o.pop('v')); o['s'] = max(1, round(o['s'] / top * 100))
if bad: raise SystemExit('NOT IN THE TEXT: ' + repr(bad))
# two lines picked by hand, still word for word from the text
for k, line in {'secret-garden': '“I shall get well! I shall get well!”', 'frankenstein': '“Cursed, cursed creator! Why did I live?”'}.items():
    if line.strip('“”') not in ' '.join(json.load(open(f'{B}/{k}.json'))): raise SystemExit('NOT IN THE TEXT: ' + line)
    out[k]['L'] = line
js = '// Made by tools/loudness.py from the full texts. s: loudness out of 100, ex: exclamation marks, sh/hu: shouting and hushed words,\n// L/Q: the loudest and quietest line we found, w: how loud it gets from first page to last, k: cloth.\nexport const LOUD = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + ';\n'
open(os.path.join(HERE, '..', 'js', 'loud.js'), 'w').write(js)
for k, o in sorted(out.items(), key=lambda x: -x[1]['s']): print(f"{o['s']:3} {k:18} {o['ex']:5} marks  {o['L']}")
