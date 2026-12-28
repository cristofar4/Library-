"""Project Gutenberg plain text -> books/<id>.json, a flat list of paragraphs.
'# ' marks a chapter, '## ' a small heading inside one, '* * *' a break. Verse keeps its line ends.
usage: python3 tools/build-texts.py <folder of id.txt files>   (also writes the real word counts into js/books.js)"""
import re, sys, json, os
src = sys.argv[1]; js = open('js/books.js').read(); os.makedirs('books', exist_ok=True)
norm = lambda s: re.sub(r'[^a-z0-9]+', '', s.lower().replace('é', 'e'))
R = r'[IVXLC]+'

# where the book itself starts, when the front matter would fool us, and where it stops
FROM = {'souls': 'Herein lie buried many things', 'dorian-gray': 'The artist is the creator of beautiful', 'moby-dick': 'The pale Usher', 'treasure-island': 'SQUIRE TRELAWNEY', 'jungle-book': 'Now Rann the Kite', 'call-of-the-wild': 'Old longings nomadic', 'velveteen-rabbit': 'HERE was once a velveteen', 'andersen': 'Many years ago, there was an Emperor'}
TAIL = {'dracula': 'THE END', 'grimm': 'THE BROTHERS GRIMM', 'pride-prejudice': 'CHISWICK PRESS', 'arabian-nights': 'End of'}
FIRST = {'pride-prejudice': 'CHAPTER I', 'moby-dick': 'ETYMOLOGY', 'souls': 'The Forethought'}   # headings lost with the front matter
TITLE = {'FROM THE EARTH TO THE MOON', 'THE BROTHERS GRIMM FAIRY TALES', 'KWAIDAN', 'TREASURE ISLAND'}   # the cover already says so

# what counts as a chapter: these words anywhere, plus each book's own habit
COMMON = re.compile(rf'^(chapter|letter|book|part|act|scene) ({R}|\d+|one|two|three|four|five|six)\b(?!,)|^(the )?(preface|epilogue|postscript|notes?|extracts|afterthought)\b[ .(]*(\(.*)?$', re.I)
OWN = {**{k: rf'^{R}\. \S' for k in ('book-of-tea', 'sherlock', 'souls', 'time-machine', 'war-of-the-worlds', 'wind-willows', 'andersen')},
       'gatsby': rf'^{R}$', 'metamorphosis': rf'^{R}$', 'treasure-island': rf'^{R} .*[^.,;:!?—]$', 'andersen': rf'^{R}\. \S|^[A-Z][A-Z\' -]+$|^(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH) STORY\.',
       'grimm': r'^[^a-z]+$', 'kwaidan': r'^[^a-z]+$|^Notes$', 'sleepy-hollow': r'^FOUND IN',
       'arabian-nights': r'^(The (Story|Adventures) of |The (Seven Voyages|Little Hunchback|Enchanted Horse)|(First|Second|Third|Fourth|Fifth|Sixth|Seventh and Last) Voyage$|Noureddin and the|Aladdin and the)[^.;:!?]*$',
       'jungle-book': r'^(Mowgli’s (Brothers|Song)|Hunting-Song of the.*|Kaa’s Hunting|Road-Song of the.*|“Tiger! Tiger!”|The White Seal|Lukannon|“Rikki-Tikki-Tavi”|Darzee’s Chant|Toomai of the Elephants|Shiv and the Grasshopper|Her Majesty’s Servants|Parade Song of the Camp Animals)$'}
NOT = re.compile(r'^(OH, WERE I RICH!|I\. The _)')
# a small heading: a diary or letter in Dracula, a sign on a door, the name of a song
SMALL = re.compile(r'^_?(\()?_?(Letter|Telegram|Dr\. Seward’s|Mina|Lucy|Jonathan|Interview with|“?The (Pall|West)|Cutting|Memorandum)[^_]*(Diary|Journal|Letter|Telegram|to |Gazette|Zo)[^_]*_\)?$|^(Seal Lullaby|The End)$')
# capitals at the foot of a letter are somebody's name, not a heading
SIGNED = {'pride-prejudice': '', 'sherlock': '', 'earth-to-moon': '', 'frankenstein': '', 'dracula': r'(?!.*JOURNAL)[“‘]*(DRACULA\.”|MINA|LUCY|L\.|QUINCEY|ART|SISTER|JOHN|VAN|PATRICK|WILHELMINA|ABRAHAM|SAMUEL|JONATHAN|FINIS|MITCHELL)'}

def heading(i, s, after):
    """'#', '##' or '' for one short line, given the line before it"""
    if s[0] == '*' or s == '“I.”': return ''
    if NOT.match(s): return '##' if s.isupper() else ''
    if re.match(rf'^{R}\.?$', s): return '#' if i in ('gatsby', 'metamorphosis') else '##' if i in ('kwaidan', 'sherlock') else ''
    if s in ('THE END', 'THE END.'): return '##'
    if (COMMON.match(s) and not (i == 'moby-dick' and re.match(r'^book [ivx]+\.? .*(,|;)', s, re.I))) or (i in OWN and re.match(OWN[i], s)): return '#'
    if i == 'midsummer': return ''
    if SMALL.match(s): return '##'
    if s.upper() == s and len(s) > 3 and re.search('[A-Z]{2}', s):
        if i == 'dracula' and re.match(r'# CHAPTER', after) and re.search('JOURNAL|DIARY|CUTTING', s): return '#'
        if i not in SIGNED or not re.match(SIGNED[i], s): return '##'
    return ''

for m in re.finditer(r"\{id:'([^']+)'.*?words:(\d+).*?open:'((?:[^'])*)'", js):
    i, _, op = m.groups(); t = open(f'{src}/{i}.txt', encoding='utf-8-sig').read().replace('\r', '')
    t = re.split(r'\*\*\* ?START OF.*?\*\*\*\n', t)[1]; t = re.split(r'\*\*\* ?END OF', t)[0]
    if i == 'earth-to-moon':
        k = [x.start() for x in re.finditer(r'(?i)\n\s*(a trip )?(a)?round (the moon|it)\s*\n', t)]; k = [x for x in k if x > len(t) * .3]; t = t[:k[0]] if k else t
    # pictures and their captions, page numbers, and the marks the transcribers left for themselves
    front, cap = t[:9000], set()
    if i == 'velveteen-rabbit': cap = {x.strip() for x in front.split('List of Illustrations')[1].split('\n')[:14] if x.strip()}
    t = re.sub(r'(?m)^\[Illustration\][ \t]+\S.*$', '', t)
    t = re.sub(r'\[Illustration(?:[^\[\]]|\[[^\[\]]*\])*\]|\{[0-9ivx]+\}|\[(Transcriber|Pg)[^\]]*\]', '', t)
    t = re.sub(r'/\* ?(NIND|RIGHT)? ?|(?<=\S) ?\*/', '', t)
    ps = []
    for b in re.split(r'\n\s*\n+', t):
        raw = [x for x in b.split('\n') if x.strip()]; L = [x.strip() for x in raw]
        if not L or re.fullmatch(r'[\s*·•\-—_]+', ' '.join(L)):
            if L and ps and ps[-1] != '* * *': ps.append('* * *')
            continue
        if len(L) > 3 and sum(bool(re.match(rf'^(chapter|letter|book|part|act|scene)\b|^{R}\.? |^\d+\.? ', x, re.I)) for x in L) >= len(L) * .5: continue   # a table of contents
        j = ' '.join(L)
        if len(L) == 1 and j in cap: continue
        h = heading(i, j, ps[-1] if ps else '') if len(L) <= 3 and len(j) < 130 else ''
        if h: ps.append(f"{h} {j.strip('_()') if h == '##' else j}"); continue
        # verse: short lines, or indented ones that each start a new thought
        wide = max(map(len, L)); caps = sum(bool(re.match(r'[^a-z]*[A-Z]', x)) for x in L) / len(L)
        verse = len(L) > 1 and (wide < 60 or (wide < 74 and caps > .85 and min(len(x) - len(x.lstrip()) for x in raw) >= 4))
        ps.append('\n'.join(L) if verse else j)
    key = norm(FROM.get(i) or op)[:34]; at = next((k for k, p in enumerate(ps) if key in norm(p)), None)
    found = any(norm(op)[:60] in norm(p) for p in ps)
    if at is None: print('!! start not found', i); at = 0
    while at > 0 and ps[at - 1].startswith('# ') and not re.search(r'contents|the end|book two|illustrations', ps[at - 1], re.I): at -= 1
    if not ps[at].startswith('# ') and i not in FIRST:   # a line of verse or an address can sit between a heading and the first words
        k = next((k for k in range(at - 1, max(-1, at - 5), -1) if ps[k].startswith('# ')), None)
        if k is not None:
            at = k
            while at > 0 and ps[at - 1].startswith('# '): at -= 1
    ps = ps[at:]
    if i in TAIL:
        c = [k for k, p in enumerate(ps) if TAIL[i].lower() in p[:40].lower() and k > len(ps) * .9]
        if c: ps = ps[:c[0]]
    if i in FIRST: ps.insert(0, '# ' + FIRST[i])
    ps = [p for p in ps if p[2:] not in TITLE]
    if i == 'treasure-island': ps = [p.replace('# XXVII Narrative', '# XVII Narrative') for p in ps]   # a slip in the transcription
    if i == 'velveteen-rabbit': ps[0] = 'T' + ps[0].replace('HERE', 'here', 1)   # its drop cap sits on a separate line
    # captions left behind without their pictures: the only lines in this book that end on nothing at all
    lost = {k for k, p in enumerate(ps) if i == 'jane-eyre' and not p.startswith('#') and p != '* * *' and not re.search(r'[.,;:?!—”"’)\]_*-]$', p)}
    if lost: print('captions removed:', ' | '.join(ps[k] for k in sorted(lost)))
    ps = [p for k, p in enumerate(ps) if k not in lost]
    ps = [re.sub(r'\s*--\s*', '—', p) for p in ps]
    ps = [re.sub(r'(?<!\.)\.$', '', p) if p.startswith('#') else p for p in ps]
    while ps[-1] == '* * *': ps.pop()
    w = sum(len(p.split()) for p in ps); h = sum(p.startswith('# ') for p in ps)
    json.dump(ps, open(f'books/{i}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    js = re.sub(r"(\{id:'%s'.*?words:)\d+" % i, lambda x: x.group(1) + str(w), js, count=1)
    print(f'{i:18}{w:7} words {h:4} chapters {sum(p.startswith("## ") for p in ps):4} small  {len(lost)} captions  opening line {"ok" if found else "NOT FOUND"} | {ps[0][:40]!r} … {ps[-1][-40:]!r}')
open('js/books.js', 'w').write(js)
