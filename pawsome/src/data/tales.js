// Five true stories, and the paper they are cut from. Facts: see the README. Layers go from the back to the front.
// box: where it stands (picture is 1000 x 1060), z: 1 far .. 0 near, loop: how fast it slides past, free: may leave the frame
import { box, cloud, curve, disc, fill, hole, land, leaf, line, on, peaks, pine, poly, poppy, rnd, roll, sack, sprig, tree, tuft, wall } from '../lib/paper.js';
const photo = (img, x, y, w, o = {}) => ({ img, at: [x, y, w], photo: 1, z: .15, gap: 1.3, free: 1, ...o });

/* ---------- Owney: the back of a mail train ---------- */
const owney = [
  { box: [0, 400, 2000, 1060], z: .92, loop: 14, gap: .5, draw(c) { peaks(c, 0, 2000, 690, 250, 7, rnd(5), '#80506f', '#6d4467', '#ffd9a8'); } },
  { box: [0, 520, 2000, 1060], z: .78, loop: 52, gap: .8, draw(c) { const R = rnd(8), w = [[34, 2, .4], [16, 5, 2]]; land(c, 0, 2000, 650, w, '#4a5673'); for (let i = 0; i < 26; i++) { const x = 30 + i * 76 + R() * 30; pine(c, x, roll(x, 0, 2000, 650, w) + 12, 60 + R() * 60, '#40506d'); } const v = [[26, 3, 1], [14, 6, 4]]; on(c, () => land(c, 0, 2000, 724, v, '#34576b'), .3, 26); for (let i = 0; i < 12; i++) { const x = 60 + i * 165 + R() * 60, y = roll(x, 0, 2000, 724, v); box(c, x - 4, y - 50, 8, 60, '#28475a'); disc(c, x, y - 70, 36 + R() * 14, '#28495c'); disc(c, x + 22, y - 50, 24, '#28495c'); } } },
  { box: [0, 330, 1200, 1060], z: .6, loop: 330, gap: 1, draw(c) { for (const x of [300, 900]) { box(c, x - 7, 380, 14, 500, '#1c4654'); box(c, x - 60, 410, 120, 11, '#1c4654'); box(c, x - 44, 446, 88, 9, '#1c4654'); for (const o of [-52, 44, -36, 30]) box(c, x + o, o % 8 ? 398 : 434, 8, 14, '#ffd98f'); } for (const [y, s] of [[400, 40], [400, 52], [436, 46]]) for (const x of [-300, 300, 900]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 300, y + s * 2, x + 600, y); c.strokeStyle = '#1c4654'; c.lineWidth = 2.4; c.stroke(); } } },
  { box: [0, 780, 2000, 1060], z: .5, loop: 420, gap: .8, draw(c) { const R = rnd(3); land(c, 0, 2000, 842, [[12, 3, 0], [7, 8, 1]], '#1d4b56'); for (let i = 0; i < 46; i++) tuft(c, 20 + i * 43, 846, 30 + R() * 26, 6, R, '#17404b'); } },
  { box: [-140, 150, 1140, 1000], z: .35, gap: 1.2, id: 'car', draw(c) {
    const W = '#1a6b72', D = '#104a53', L = '#f6e8c6', B = '#0a2d36';
    box(c, 72, 862, 370, 40, B, 14); box(c, 668, 862, 330, 40, B, 14); box(c, -140, 838, 1170, 34, B); on(c, () => box(c, -140, 812, 1186, 30, D, 4)); line(c, [[-140, 820], [1040, 820]], '#e9b866', 4);
    box(c, 966, 842, 60, 12, B); box(c, 986, 880, 56, 11, B); line(c, [[972, 842], [998, 940]], B, 9);
    box(c, -140, 290, 438, 524, W); for (let x = -130; x < 296; x += 35) line(c, [[x, 330], [x, 806]], '#12565e', 2.5); box(c, 280, 290, 20, 524, D);
    box(c, -140, 318, 420, 9, L); box(c, -140, 596, 420, 6, L); box(c, -140, 776, 420, 6, L); on(c, () => { c.beginPath(); c.roundRect(48, 356, 186, 206, [93, 93, 10, 10]); fill(c, L); }, .3, 10);
    c.beginPath(); c.roundRect(62, 370, 158, 178, [79, 79, 4, 4]); fill(c, '#ffc766'); c.save(); c.clip(); disc(c, 100, 420, 90, '#ffdf9a'); sprig(c, 210, 560, -1.9, 150, 5, 46, '#c98a3a55'); c.restore(); box(c, 137, 370, 8, 178, L); box(c, 62, 456, 158, 8, L);
    c.font = '96px Story'; c.fillStyle = L; c.fillText('MAIL', 22, 716);
    line(c, [[954, 300], [954, 812]], D, 17); line(c, [[954, 420], [930, 350], [860, 306]], D, 9); line(c, [[300, 420], [322, 350], [396, 306]], D, 9);
    line(c, [[700, 664], [954, 664]], D, 11); line(c, [[700, 790], [954, 790]], D, 7); for (let x = 712; x < 950; x += 27) line(c, [[x, 664], [x, 812]], D, 5.5);
    box(c, -140, 196, 968, 62, D, 8); for (let x = -110; x < 800; x += 96) box(c, x, 210, 66, 30, '#ffcf7d', 6); box(c, -140, 180, 1000, 20, B, 8);
    on(c, () => { c.beginPath(); c.moveTo(-140, 246); c.lineTo(860, 246); c.quadraticCurveTo(980, 252, 1024, 306); c.lineTo(-140, 306); c.closePath(); fill(c, '#0d3f49'); }, .4, 14); box(c, -140, 298, 1168, 11, '#e9b866', 5);
    for (let x = 306; x < 1000; x += 36) { c.beginPath(); c.arc(x + 18, 308, 17, 0, Math.PI); fill(c, D); }
    const R = rnd(2); sack(c, 400, 822, 200, 190, R, '#cdb588'); sack(c, 830, 822, 210, 176, R, '#d2bb8f'); sack(c, 610, 818, 230, 168, R, '#c8ae7e');
  } },
  photo('owney', 296, 396, 648, { id: 'dog' }),
  { box: [280, 640, 980, 860], z: .10, gap: .9, id: 'bags', draw(c) { const R = rnd(21); sack(c, 372, 826, 170, 116, R, '#e2cda3', '#b99f6e'); sack(c, 566, 828, 236, 104, R, '#dcc59a', '#b99f6e', 'ALBANY'); sack(c, 742, 826, 150, 92, R, '#e6d3ac'); } },
  { box: [520, 306, 620, 470], z: .05, gap: 1.6, id: 'lamp', turn: [570, 312], glow: [570, 424, .34, [1, .62, .22]], draw(c) { line(c, [[570, 308], [570, 366]], '#0a2d36', 5); c.beginPath(); c.arc(570, 392, 26, Math.PI, 0); c.strokeStyle = '#0a2d36'; c.lineWidth = 6; c.stroke(); box(c, 544, 386, 52, 12, '#e2a94f', 4); c.beginPath(); c.roundRect(546, 398, 48, 48, [10, 10, 20, 20]); fill(c, '#fff0b8'); disc(c, 570, 424, 12, '#ff9d3a', 16); box(c, 542, 444, 56, 14, '#e2a94f', 5); } },
  ...[178, 346, 748, 916].map(x => ({ box: [x - 62, 866, x + 62, 990], res: .7, z: .22, gap: .5, spin: 1, turn: [x, 928], draw(c) { disc(c, x, 928, 59, '#0a2830'); disc(c, x, 928, 47, '#e9b866'); disc(c, x, 928, 43, '#123f49'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(c, [[x, 928], [x + Math.cos(a) * 42, 928 + Math.sin(a) * 42]], '#e9b866', 6); } disc(c, x, 928, 13, '#e9b866'); disc(c, x, 928, 5, '#0a2830'); } })),
  { box: [0, 900, 1600, 1100], z: 0, loop: 760, gap: .8, blur: 1.6, draw(c) { const R = rnd(6); box(c, 0, 982, 1600, 12, '#d6b27a'); for (let x = 0; x < 1600; x += 80) box(c, x + 12, 994, 46, 14, '#0b2a33'); land(c, 0, 1600, 1012, [[6, 3, 0], [5, 7, 2]], '#0d323c'); for (let i = 0; i < 40; i++) tuft(c, i * 40 + R() * 20, 1020, 34 + R() * 52, 7, R, i % 3 ? '#0d323c' : '#164a52'); for (let i = 0; i < 9; i++) { const x = 90 + i * 176 + R() * 50, y = 958 + R() * 24; line(c, [[x, 1030], [x + 4, y]], '#164a52', 3); disc(c, x + 4, y, 8, '#ffd98f'); disc(c, x + 4, y, 3.4, '#d97e3a'); } } },
];

/* ---------- Stubby: a field in France ---------- */
const stubby = [
  { box: [-80, 380, 1080, 1060], z: .9, gap: .5, draw(c) {
    const C = '#2f7384', S = '#28687a'; poly(c, [[250, 760], [250, 610], [300, 574], [342, 622], [372, 560], [420, 606], [450, 590], [450, 760]], S);
    poly(c, [[90, 760], [90, 470], [112, 452], [120, 412], [138, 440], [156, 398], [176, 448], [196, 430], [214, 520], [214, 760]], C); poly(c, [[214, 760], [214, 588], [262, 560], [300, 604], [352, 640], [352, 760]], C);
    hole(c, () => { for (const [x, y, w, h] of [[132, 500, 34, 74], [130, 620, 38, 70], [246, 640, 26, 60], [296, 660, 24, 50], [398, 640, 24, 44]]) { c.beginPath(); c.roundRect(x, y, w, h, [w / 2, w / 2, 0, 0]); c.fill(); } });
    poly(c, [[560, 760], [560, 650], [598, 618], [640, 654], [640, 760]], S); poly(c, [[850, 760], [850, 560], [880, 548], [892, 580], [918, 566], [930, 640], [990, 610], [1080, 668], [1080, 760]], C); hole(c, () => { box(c, 868, 604, 24, 34, '#000'); box(c, 584, 668, 20, 26, '#000'); });
    land(c, -80, 1080, 712, [[16, 1, 1], [8, 3, 0]], '#256173');
  } },
  { box: [-80, 520, 1080, 1060], z: .74, gap: .8, draw(c) { const R = rnd(14); land(c, -80, 1080, 768, [[24, 1, 3.4], [9, 3, 1]], '#1a5263'); for (const [x, y, l] of [[64, 770, 62], [700, 790, 50], [1010, 760, 66]]) tree(c, x, y, -1.5, l, 12, 3, R, '#1a5263'); } },
  { box: [-80, 700, 1080, 1060], z: .55, gap: 1, draw(c) { const R = rnd(9); for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const x = -90 + i * 98 + (r % 2) * 49, y = 868 - r * 32 + Math.sin(i * .9) * 5 + (r === 3 && i % 4 === 1 ? 40 : 0); on(c, () => { c.beginPath(); c.roundRect(x, y, 104, 37, 17); fill(c, ['#5f8f84', '#6b9a8c', '#548378'][(i * 5 + r * 3) % 3]); }, .36, 9); line(c, [[x + 9, y + 12], [x + 9, y + 26]], '#3d6b63', 3); } box(c, -80, 890, 1160, 200, '#17494d'); for (const x of [118, 872]) { box(c, x, 716, 13, 190, '#123c45'); line(c, [[x - 24, 738], [x + 38, 760]], '#123c45', 7); line(c, [[x + 38, 738], [x - 24, 760]], '#123c45', 7); } } },
  { box: [-80, 820, 1080, 1160], z: .4, gap: 1, draw(c) { const R = rnd(4); land(c, -80, 1080, 884, [[14, 1, 0], [6, 4, 2]], '#114038'); for (let i = 0; i < 40; i++) tuft(c, -60 + i * 29, 890, 34 + R() * 30, 5, R, '#12463e'); for (let i = 0; i < 11; i++) poppy(c, -30 + i * 104 + R() * 40, 902, 44 + R() * 34, 15 + R() * 6, R, '#e04a28', '#b8341c'); } },
  photo('stubby', 214, 348, 606, { id: 'dog', z: .2 }),
  { box: [-80, 760, 1080, 1160], z: .10, gap: 1, sway: .05, draw(c) { const R = rnd(31); land(c, -80, 1080, 976, [[10, 1, 2], [6, 5, 0]], '#0b332f'); for (let i = 0; i < 50; i++) tuft(c, -70 + i * 23, 984, 54 + R() * 44, 5, R, i % 3 ? '#0e3d37' : '#17544a'); [[250, 62, 27], [338, 40, 21], [430, 70, 26], [520, 36, 20], [604, 60, 27], [690, 44, 22], [748, 80, 28]].forEach(([x, h, s]) => poppy(c, x, 990, h + 30, s, R)); } },
  { box: [-140, 560, 330, 1200], z: 0, gap: 1.5, free: 1, sway: .10, draw(c) { const R = rnd(12); sprig(c, 150, 1130, -2.15, 380, 6, 88, '#0f4840', .25, '#165a4e'); sprig(c, 214, 1130, -1.3, 230, 5, 66, '#0f4840', .3, '#165a4e'); poppy(c, 134, 1100, 380, 62, R); poppy(c, 214, 1100, 262, 48, R); poppy(c, 104, 1100, 236, 46, R); } },
  { box: [700, 600, 1140, 1200], z: 0, gap: 1.5, free: 1, sway: -.10, draw(c) { const R = rnd(77); sprig(c, 866, 1130, -1.0, 380, 6, 86, '#0f4840', -.25, '#165a4e'); poppy(c, 872, 1100, 356, 60, R); poppy(c, 800, 1100, 214, 44, R); poppy(c, 898, 1100, 232, 48, R); } },
];

/* ---------- Balto: the last stretch to Nome ---------- */
const balto = [
  { box: [-80, 420, 1080, 1060], z: .9, gap: .6, draw(c) { peaks(c, -80, 1080, 720, 250, 4, rnd(18), '#3f7390', '#2f5d7a', '#eef8f9'); } },
  { box: [-80, 600, 1080, 1060], z: .74, gap: .8, id: 'ridge', draw(c) { const R = rnd(7), w = [[20, 1, 2.2], [7, 3, 0]]; land(c, -80, 1080, 706, w, '#a8cfdc'); for (let i = 0; i < 17; i++) { const x = -60 + i * 70 + R() * 30; if (x > 250 && x < 730 && i % 3) continue; pine(c, x, roll(x, -80, 1080, 706, w) + 8, 56 + R() * 44, '#1f5866', '#e9f6f8'); } } },
  { box: [-80, 660, 1080, 1060], z: .55, gap: 1, draw(c) { const R = rnd(3), w = [[30, 1, .2], [8, 2, 1]]; land(c, -80, 1080, 800, w, '#cde5ec'); for (const [x, h] of [[-10, 190], [84, 130], [224, 96], [800, 110], [905, 170], [1010, 210]]) pine(c, x, roll(x, -80, 1080, 800, w) + 14, h, '#174e5b', '#f4fbfc'); } },
  photo('balto', 352, 196, 336, { id: 'dog' }),
  { box: [-160, 260, 420, 1200], z: .06, gap: 1.5, free: 1, sway: .025, draw(c) { pine(c, 268, 1050, 400, '#12444f', '#dff0f4'); on(c, () => pine(c, 112, 1100, 760, '#0c343f', '#f3fbfc', .28), .4, 24); } },
  { box: [690, 400, 1140, 1200], z: .06, gap: 1.5, free: 1, sway: -.02, draw(c) { pine(c, 746, 1050, 330, '#12444f', '#dff0f4'); on(c, () => pine(c, 886, 1100, 640, '#0c343f', '#f3fbfc', .28), .4, 24); } },
  { box: [-80, 840, 1080, 1160], z: 0, gap: .9, draw(c) { land(c, -80, 1080, 934, [[26, 1, 1.2], [10, 3, 2]], '#e6f3f7'); on(c, () => land(c, -80, 1080, 992, [[20, 1, 4], [8, 2, 0]], '#f8fdfe'), .16, 26); for (const [x, y] of [[250, 950], [735, 946], [560, 1010]]) sprig(c, x, y + 20, -1.4, 60, 3, 26, '#8c5b3a'); } },
];

/* ---------- Laika: round the Earth ---------- */
const laika = [
  { box: [-160, 60, 1160, 1060], z: .8, gap: .3, id: 'orbit', draw(c) { c.setLineDash([3, 15]); c.lineCap = 'round'; c.lineWidth = 4.5; c.strokeStyle = '#fff3cf'; c.beginPath(); c.ellipse(500, 640, 640, 236, -.30, 0, 7); c.stroke(); c.setLineDash([]); } },
  { box: [90, 70, 910, 960], z: .3, gap: 1.6, id: 'ship', turn: [500, 560], draw(c) {
    const A = '#f3ecd9', B = '#dcd2ba', E = '#b7ab92', O = '#f4693a'; for (const [x, y, q, w] of [[300, 830, 120, 960], [700, 830, 880, 960], [372, 850, 250, 990], [628, 850, 750, 990]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + q) / 2, y + 20, q, w); c.strokeStyle = '#cfe0f2'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke(); disc(c, q, w, 8, O); }
    const cone = (l, r, col) => { c.beginPath(); c.moveTo(500 + l * 26, 118); c.quadraticCurveTo(500 + l * 120, 230, 500 + l * 262, 830); c.lineTo(500 + r * 262, 830); c.quadraticCurveTo(500 + r * 120, 230, 500 + r * 26, 118); c.quadraticCurveTo(500 + (l + r) * 10, 92, 500 + l * 26, 118); c.closePath(); fill(c, col); };
    on(c, () => { c.beginPath(); c.roundRect(238, 812, 524, 62, 20); fill(c, E); }); cone(-1, 1, A); cone(.34, 1, B); line(c, [[500, 100], [500, 72]], '#cfe0f2', 7); disc(c, 500, 76, 11, O);
    c.save(); cone(-1, 1, '#0000'); c.beginPath(); c.moveTo(474, 118); c.quadraticCurveTo(380, 230, 238, 830); c.lineTo(762, 830); c.quadraticCurveTo(620, 230, 526, 118); c.clip(); for (const y of [214, 716, 782]) box(c, 200, y, 600, 6, '#c4b99f'); box(c, 200, 226, 600, 34, O); for (let x = 214; x < 800; x += 34) { disc(c, x, 732, 4, '#b3a88d'); disc(c, x + 12, 798, 4, '#b3a88d'); } c.restore();
    on(c, () => disc(c, 500, 492, 196, O), .4, 14); disc(c, 500, 492, 178, '#ffb27a'); disc(c, 500, 492, 170, '#0d1738'); for (let i = 0; i < 12; i++) disc(c, 500 + Math.cos(i * Math.PI / 6 + .26) * 187, 492 + Math.sin(i * Math.PI / 6 + .26) * 187, 5.5, '#8f3215');
    for (const [x, y, r] of [[420, 400, 3], [590, 380, 4], [386, 520, 3], [610, 590, 3]]) disc(c, x, y, r, '#fff6d8');
  } },
  { img: 'laika', at: [318, 270, 372], photo: 1, z: .24, gap: .8, id: 'dog', turn: [500, 560], clip(c) { c.beginPath(); c.arc(500, 492, 170, 0, Math.PI); c.lineTo(230, 492); c.lineTo(230, 120); c.lineTo(770, 120); c.lineTo(770, 492); c.closePath(); } },
  { box: [90, 70, 910, 960], res: .6, z: .2, gap: 0, id: 'glass', turn: [500, 560], draw(c) { c.save(); c.beginPath(); c.arc(500, 492, 168, 0, 7); c.clip(); c.globalAlpha = .20; c.beginPath(); c.moveTo(352, 420); c.quadraticCurveTo(390, 340, 470, 322); c.lineTo(440, 350); c.quadraticCurveTo(392, 372, 366, 440); c.closePath(); fill(c, '#fff'); c.restore(); } },
  { box: [-100, 860, 1100, 1160], z: 0, gap: 1.2, id: 'fog', draw(c) { const R = rnd(5); for (const [x, y, s, k] of [[60, 1010, 150, '#eaf6ff'], [960, 990, 170, '#eaf6ff'], [260, 1060, 190, '#fff'], [780, 1070, 210, '#fff'], [520, 1090, 200, '#fff']]) on(c, () => cloud(c, x, y, s, k, rnd(x)), .2, 20); void R; } },
];

/* ---------- Bobby: fourteen years in one place ---------- */
const stone = (c, x, y, w, h, col, side) => { box(c, x, y - h + w / 2, w, h - w / 2 + 30, col); disc(c, x + w / 2, y - h + w / 2, w / 2, col); c.save(); c.beginPath(); c.rect(x + w * .80, 0, w, 2000); c.clip(); box(c, x, y - h + w / 2, w, h - w / 2 + 30, side); disc(c, x + w / 2, y - h + w / 2, w / 2, side); c.restore(); };
const caps = [[70, 838, 96, 158], [214, 846, 76, 112], [860, 836, 104, 178], [592, 884, 236, 420]];
const bobby = [
  { box: [-80, 300, 1080, 1060], z: .92, gap: .5, draw(c) {
    const K = '#6a7396', B = '#5c6588'; curve(c, [[-90, 900], [-60, 640], [40, 590], [90, 540], [180, 520], [330, 512], [470, 530], [560, 590], [620, 650], [760, 700], [980, 730], [1090, 900]]); fill(c, K); poly(c, [[120, 640], [170, 560], [210, 640], [250, 580], [300, 690], [360, 600], [430, 700], [560, 660], [620, 760], [80, 760]], B);
    wall(c, 96, 470, 150, 74, 6, B); wall(c, 150, 416, 70, 70, 3, B); poly(c, [[262, 520], [262, 430], [300, 396], [340, 430], [340, 520]], B); wall(c, 336, 452, 130, 74, 5, B); wall(c, 404, 404, 44, 60, 2, B); line(c, [[426, 392], [426, 338]], B, 5); poly(c, [[428, 340], [474, 350], [428, 364]], '#ffd7a0'); wall(c, 458, 492, 96, 54, 4, B); hole(c, () => { for (const [x, y] of [[176, 452], [296, 452], [360, 482], [420, 482], [130, 500], [206, 500]]) box(c, x, y, 9, 18, '#000'); });
  } },
  { box: [-80, 480, 1080, 1060], z: .74, gap: .9, id: 'town', draw(c) {
    const R = rnd(26), C = ['#46577c', '#3f5074', '#4c5e84']; let x = -90, i = 0; while (x < 1080) { const w = 84 + R() * 50, h = 170 + R() * 90 + (x > 560 ? 70 : 0), y = 880 - h, col = C[i % 3]; poly(c, [[x, 900], [x, y], [x + w / 2, y - 46 - R() * 26], [x + w, y], [x + w, 900]], col); box(c, x + w * .68, y - 62, 20, 60, col); box(c, x + w * .68 - 3, y - 68, 26, 8, '#364566'); box(c, x + w * .72, y - 82, 7, 16, '#e28a5c'); box(c, x + w * .72 + 10, y - 82, 7, 16, '#e28a5c'); for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { const l = R() < .55; box(c, x + w * (.20 + q * .38), y + 18 + r * 46, 17, 27, l ? '#ffd27d' : '#344363', 2); } x += w - 2; i++; }
  } },
  { box: [-80, 640, 1080, 1100], z: .55, gap: 1, id: 'yard', draw(c) { box(c, -80, 770, 1160, 200, '#3a6a6b'); for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) box(c, -90 + i * 78 + (r % 2) * 38, 776 + r * 26, 72, 21, ['#427476', '#3e7072', '#48797a'][(i + r * 2) % 3], 4); on(c, () => box(c, -80, 752, 1160, 24, '#52868a', 6), .3, 10); for (const x of [16, 742]) on(c, () => { box(c, x, 690, 58, 290, '#487b7e'); poly(c, [[x - 10, 694], [x + 29, 650], [x + 68, 694]], '#5a9093'); disc(c, x + 29, 646, 13, '#5a9093'); }); caps.slice(0, 3).forEach(([X, y, w, h], i) => on(c, () => stone(c, X, y + 20, w, h, ['#8fa9ad', '#7f9ba0', '#98b0b3'][i], '#6d888e'))); } },
  { box: [-80, 800, 1080, 1160], z: .4, gap: 1, id: 'grass', tint: 'lawn', draw(c) { const R = rnd(4); land(c, -80, 1080, 868, [[10, 1, 0], [5, 4, 2]], '#ffffff'); for (let i = 0; i < 44; i++) tuft(c, -60 + i * 27, 872, 26 + R() * 22, 5, R, '#f2f2f2'); } },
  { box: [520, 420, 860, 960], z: .32, gap: 1.1, draw(c) { const [x, y, w, h] = caps[3]; stone(c, x, y + 20, w, h, '#d9dfda', '#a9b8b8'); c.strokeStyle = '#a4b3b1'; c.lineWidth = 4; c.beginPath(); c.roundRect(x + 20, y - h + 22, w - 70, h - 20, [90, 90, 6, 6]); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#4d6266'; c.font = '46px Story'; c.fillText('John', 698, 588); c.fillText('Gray', 698, 636); c.font = '34px Story'; c.fillText('1858', 698, 690); } },
  { box: [-80, 420, 1080, 1160], z: .31, gap: .3, id: 'snow', a: 'snow', draw(c) { const W = '#f6fbff'; land(c, -80, 1080, 862, [[10, 1, 0], [5, 4, 2]], W, 1200); caps.forEach(([x, y, w, h]) => { const Y = y + 20 - h; c.beginPath(); c.arc(x + w / 2, Y + w / 2, w / 2 + 3, Math.PI * 1.10, Math.PI * 1.90); c.quadraticCurveTo(x + w * .70, Y + w * .16, x + w * .5, Y + w * .20); c.quadraticCurveTo(x + w * .24, Y + w * .14, x + w * .04, Y + w * .36); c.closePath(); fill(c, W); }); box(c, -80, 744, 680, 13, W, 6); box(c, 850, 744, 230, 13, W, 6); } },
  photo('bobby', 34, 470, 552, { id: 'dog', z: .2 }),
  { box: [460, -140, 1200, 1200], z: .08, gap: 1.6, free: 1, id: 'tree', draw(c) { const C = '#2c2f45'; curve(c, [[826, 1130], [850, 900], [850, 640], [884, 430], [866, 262], [914, 256], [930, 420], [908, 640], [914, 900], [940, 1130]]); fill(c, C); twigs = tree(c, 888, 280, -1.95, 132, 34, 3, rnd(33), C); tree(c, 896, 310, -.95, 130, 26, 2, rnd(6), C, twigs); tree(c, 884, 440, -2.75, 84, 15, 1, rnd(9), C, twigs); } },
  { box: [420, -200, 1240, 760], z: .04, gap: 1.2, free: 1, id: 'leaves', tint: 'leaf', gone: 'bare', sway: .012, draw(c) { const R = rnd(41); for (const pass of [0, 1, 2]) for (const [x, y] of twigs) for (let i = 0; i < 6; i++) { const a = R() * 6.3, d = R() * 46, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; const f = () => leaf(c, X, Y, R() * 6.3, 34 + R() * 20, 11, ['#d2d2d2', '#ebebeb', '#ffffff'][pass]); f(); } } },
  { box: [-80, 880, 1080, 1160], z: 0, gap: 1, id: 'front', tint: 'lawn2', sway: .05, draw(c) { const R = rnd(8); land(c, -80, 1080, 990, [[12, 1, 3], [6, 4, 1]], '#fff'); for (let i = 0; i < 54; i++) tuft(c, -70 + i * 22, 996, 38 + R() * 40, 5, R, i % 3 ? '#fff' : '#dcdcdc'); } },
];
let twigs = [];

export const tales = [
  { id: 'owney', n: 'Owney', y: '1888', t: 'The dog who was posted', how: 'Drag to drive the train', c: '#ffb27a', sky: 0, sun: [.72, .50], pal: ['#fff6d8', '#ffe3a3', '#ffc677', '#fc9d62', '#e07766', '#9b5b74', '#54466e'], layers: owney,
    say: ['One autumn, a scruffy little dog crept into the post office in Albany, New York.', 'Nobody sent him away.', 'When the mail went to the trains, Owney went too.', 'Every place he visited gave him a metal tag to wear, until he jingled.', 'When they no longer fitted on his collar, the head of the whole post office gave him a harness.', 'In 1895 he sailed right round the world.', 'A museum in Washington still looks after 372 of his tags.'] },
  { id: 'stubby', n: 'Stubby', y: '1917', t: 'The sergeant with four feet', how: 'Drag to aim the searchlights', c: '#8fd0c0', sky: 1, sun: [.72, .22], pal: ['#fbf2cf', '#a6d2c0', '#66ada9', '#3a8390', '#22627a', '#174863', '#10344e'], layers: stubby,
    say: ['A small dog made friends with some soldiers in training.', 'When their ship left for France, a soldier called Conroy hid him on board.', 'He was found, of course.', 'So Stubby gave the officer a salute, and he was allowed to stay.', 'He went through seventeen battles.', 'He could smell gas before any person could, and he barked until they knew.', 'Afterwards a general gave him a medal. That is his real coat.'] },
  { id: 'balto', n: 'Balto', y: '1925', t: 'Medicine for Nome', how: 'Drag to turn the wind', c: '#a9dcf0', sky: 2, sun: [.5, .3], pal: ['#0b2740', '#0f3c56', '#155f70', '#239080', '#62cb98', '#bdf3bb', '#1c5a72'], layers: balto,
    say: ['The town of Nome was ill, and the medicine was 674 miles away, in winter.', 'Twenty drivers and about 150 dogs passed it along the snow, team to team.', 'The last stretch belonged to a man called Kaasen.', 'The blizzard was so thick that he could not see his own dogs.', 'Balto was in front. He kept going.', 'He has a statue in Central Park.', 'But a dog called Togo led the most dangerous part. So say his name too.'] },
  { id: 'laika', n: 'Laika', y: '1957', t: 'The first one up there', how: 'Drag to turn the Earth', c: '#8fb4ff', sky: 3, sun: [.5, 1.36], pal: ['#a9dcff', '#5fa8f2', '#3475d8', '#214fac', '#173680', '#0f235c', '#0a163e'], layers: laika,
    say: ['Laika lived on the streets of Moscow.', 'Scientists chose street dogs, because street dogs are tough.', 'On the third of November 1957 she flew in Sputnik 2, and became the first animal to go round the Earth.', 'Nobody had worked out how to bring her home.', 'Years later, one of the scientists said that the more time passed, the more sorry he was.', 'We look up for her every night. All of us. Even Miso, quietly.'] },
  { id: 'bobby', n: 'Bobby', y: '1858', t: 'The one who stayed', how: 'Drag through the years', c: '#c9b8f0', sky: 4, sun: [.30, .46], pal: ['#fff3d6', '#ffdfc0', '#f8c3b2', '#dfa1b2', '#a88fb4', '#717ba2', '#4b6187'], layers: bobby,
    say: ['John Gray was a night watchman in Edinburgh, and he had a small dog called Bobby.', 'In 1858 John died, and was buried in Greyfriars Kirkyard.', 'People say Bobby stayed beside him for fourteen years.', 'He did pop out every day for his dinner.', 'The Lord Provost paid for his dog licence, and gave him a collar.', 'Grown-ups still argue about how much of it happened.', 'Nobody argues about the collar. It is in a museum. So is his bowl.'] },
];
/** what the kirkyard looks like in spring, summer, autumn and winter */
export const seasons = [
  { n: 'spring', pal: ['#fff3d6', '#ffdfc0', '#f8c3b2', '#dfa1b2', '#a88fb4', '#717ba2', '#4b6187'], leaf: '#ffc4d2', lawn: '#4f9a72', lawn2: '#2f6f58', bare: .16, snow: 0 },
  { n: 'summer', pal: ['#fffbe0', '#fdeeb4', '#cfe8c0', '#93cfc4', '#5fb0c0', '#3f8cad', '#2b6a92'], leaf: '#5fb56a', lawn: '#57ab63', lawn2: '#2c7a52', bare: 0, snow: 0 },
  { n: 'autumn', pal: ['#fff0c8', '#ffd58c', '#ffae62', '#ea7f55', '#b75d60', '#7a4f6c', '#4c4266'], leaf: '#f08a3c', lawn: '#a3914c', lawn2: '#6b6a3c', bare: .34, snow: 0 },
  { n: 'winter', pal: ['#ffffff', '#e9f2f8', '#cbdfec', '#a5c4da', '#7fa3c4', '#5c81a8', '#436389'], leaf: '#d9a07a', lawn: '#c9dfe8', lawn2: '#dcebf2', bare: 1, snow: 1 },
];
