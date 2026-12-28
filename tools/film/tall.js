// tall: the same night on a phone, with a thumb
(() => {
  const { $, $$, on, mv, sc, click, type, key } = dir,
    top = (s) => $(s).offsetTop,
    H = innerHeight,
    W = innerWidth,
    out = (k) => 1 - (1 - k) ** 3;
  const soft = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2),
    spine = (id) => $$('#spines button').find((e) => e.getAttribute('aria-label').startsWith(id)),
    pin = (n) => $$('#dates .pin').find((p) => p.getAttribute('aria-label').startsWith(n));
  dir.init(true);
  const D = $$('#dates .days .d');
  dir.cell = D[1].getBoundingClientRect().left - D[0].getBoundingClientRect().left;
  // a thumb you can see without pressing anything
  const show = (a, b) => {
      on(a, () => {
        dir.touch = true;
      });
      on(b, () => {
        dir.touch = false;
      });
    },
    flick = (b, d, x = W * 0.74) => {
      mv(b - 0.12, b - 0.02, [x, H * 0.74]);
      show(b - 0.02, b + 0.34);
      mv(b, b + 0.4, [x - 14, H * 0.3], { e: out, bow: 0 });
      sc(b + 0.02, b + 0.92, () => scrollY + (typeof d === 'function' ? d() : d), out);
    };
  // pluck the navbar twice, then go
  mv(0, 0.8, [W * 0.33, 20]);
  show(0.95, 1.55);
  mv(1, 1.5, [W * 0.6, 92], { bow: 0 });
  mv(1.6, 1.9, [W * 0.6, 20]);
  show(1.95, 2.55);
  mv(2, 2.5, [W * 0.33, 92], { bow: 0 });
  mv(2.6, 3.6, [W * 0.74, H * 0.74]);
  show(4.1, 4.7);
  mv(4.12, 4.7, [W * 0.7, H * 0.3], { e: out, bow: 0 });
  on(4.05, () => document.documentElement.classList.add('play'));
  on(114, () => document.documentElement.classList.add('play'), true);
  on(115.7, () => document.documentElement.classList.remove('play'), true);
  on(115, () => {
    const r = $('#rope');
    r.style.transition = 'none';
    r.style.transform = 'translateY(-170px)';
    $('#skipstory').style.visibility = 'hidden';
  });
  on(115.72, () => {
    const r = $('#rope');
    r.style.transition = r.style.transform = '';
  });
  mv(114, 114.8, [W * 0.74, H * 0.74]);
  show(114.95, 115.4);
  mv(114.98, 115.4, [W * 0.7, H * 0.28], { e: out, bow: 0 });
  sc(115, 116.15, () => top('#shelf') + 1);
  // flick down the pile, quietest to loudest
  const far = () => {
    const r = spine('Alice').getBoundingClientRect();
    return r.top + r.height / 2 - H * 0.52;
  };
  flick(116.8, () => far() / 3);
  flick(117.75, () => far() / 2);
  flick(118.7, far);
  mv(119.4, 119.85, () => {
    const e = spine('Alice').getBoundingClientRect();
    return [e.left + e.width * 0.5, e.top + e.height / 2];
  });
  click(119.95);
  // the pop-up book
  mv(121, 122.9, [W * 0.55, H * 0.3]);
  click(123.25);
  mv(123.4, 123.9, '#bread');
  click(124);
  // the reader
  mv(124.12, 124.5, [W * 0.8, H * 0.62]);
  mv(124.6, 125.2, '#rnext');
  click(125.35);
  mv(125.6, 126, '#raa');
  click(126.05);
  mv(126.2, 126.55, '[data-look=torch]');
  click(126.6);
  on(126.95, () => $('#raa').click());
  mv(126.8, 127.1, [W * 0.74, H * 0.26]);
  show(127.05, 128);
  mv(127.1, 127.95, [W * 0.32, H * 0.52], { bow: 0.3 });
  on(125.6, () => scrollTo(0, top('#inbox') + 1));
  on(128, () => {
    for (const d of $$('dialog[open]').reverse()) d.close();
    dir.touch = false;
    scrollTo(0, top('#inbox') + 1);
  });
  // text a book
  sc(128.05, 129, () => top('#inbox') + dir.ib, soft);
  mv(128.1, 128.7, '#inbox form input');
  click(128.75);
  on(128.8, () => {
    $('#inbox form input').focus({ preventScroll: true });
    window.__quick = 0.5;
  });
  type(128.85, 'Are we all mad?', 0.05);
  key(129.7, 'Enter');
  on(131.5, () => {
    window.__quick = 1;
  });
  // the menu, then one floor down
  sc(131.2, 131.6, () => scrollY - 46, out);
  mv(130.5, 131.1, [W * 0.72, H * 0.34]);
  show(131.17, 131.55);
  mv(131.2, 131.6, [W * 0.73, H * 0.5], { e: out, bow: 0 });
  mv(131.72, 131.95, '#menubtn');
  click(132);
  mv(132.15, 132.75, () => {
    const r = $('#menu .fl[href="#dates"]').getBoundingClientRect();
    return [W * 0.4, r.top + r.height / 2];
  });
  on(132.78, () => {
    window.__quick = 0.62;
  });
  click(132.85, 0.1);
  on(134.2, () => {
    window.__quick = 1;
  });
  mv(133.8, 134.25, () => $('.ph', pin('Peter Pan')));
  click(134.35, 1.45);
  mv(134.45, 135.7, () => {
    const r = $('.ph', pin('Peter Pan')).getBoundingClientRect();
    dir.p0 ??= { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    return [dir.p0.x + dir.cell * 2, dir.p0.y];
  });
  // the card
  on(136.78, () => {
    window.__quick = 0.45;
    dir.S.done.push('alice');
    document.dispatchEvent(new CustomEvent('stamped', { detail: 'alice' }));
  });
  on(138.4, () => {
    window.__quick = 1;
  });
  // the pictures
  on(140.6, () => {
    const st = document.createElement('style');
    st.textContent = '#film .cur{transition-duration:.85s!important}#film .ctl{display:none}';
    document.head.append(st);
    const v = $('#film video');
    v.currentTime = 0;
    v.play();
  });
  mv(140, 140.6, [W * 0.74, H * 0.74]);
  show(140.75, 141.1);
  mv(140.77, 141.1, [W * 0.7, H * 0.28], { e: out, bow: 0 });
  on(141.35, () => $('#film .house').classList.add('open'));
  sc(
    140.8,
    141.9,
    () => {
      const r = $('#film .house').getBoundingClientRect();
      return r.top + scrollY + r.height - H + 6;
    },
    soft,
  );
  mv(141.3, 142.3, [W * 0.42, H * 0.84]);
  click(142.5);
  mv(142.65, 142.94, [W * 0.74, H * 0.8]);
  click(143);
  mv(143.15, 143.44, [W * 0.2, H * 0.82]);
  click(143.5);
  // all the way down
  mv(143.7, 143.95, [W * 0.74, H * 0.74]);
  show(144, 144.35);
  mv(144.02, 144.35, [W * 0.7, H * 0.28], { e: out, bow: 0 });
  sc(
    144,
    146.6,
    () => document.documentElement.scrollHeight - H,
    (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  );
  mv(145.2, 146.5, [W * 0.06, H * 0.92]);
  show(146.6, 148.5);
  mv(146.6, 148, [W * 0.93, H * 0.92], { bow: 0 });
  on(146, () => document.documentElement.classList.add('play'));
  dir.end(W, H);
  dir.ready();
  return import('/js/state.js').then((m) => {
    dir.S = m.S;
  });
})();
