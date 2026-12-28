# mix.py hero.json floors.json out.json : one list of the page's own sounds, plus the torch
import json, sys
h, f, o = sys.argv[1:4]; H = json.load(open(h)); F = json.load(open(f)); L = [x for x in H if x[0] < 5.7]
L += [[-4, 'room', 2.0], [-3.95, 'whisper', 4, -.75], [-2.93, 'blink'], [-1.66, 'whisper', 1, .8], [-.40, 'blink', .7], [0, 'torch', 1], [.54, 'torch', .5], [.64, 'torch', .5], [.74, 'torch', .5], [.84, 'torch', .4], [1.0, 'torch', 1], [1.0, 'thud', .7]]
for x in F:
    if 126 < x[0] < 127.2 and x[1] == 'tick': x = [x[0], 'torch', .9]
    L.append(x)
L.sort(key=lambda x: x[0]); json.dump(L, open(o, 'w')); print(len(L), 'sounds')
