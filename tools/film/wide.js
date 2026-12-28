// wide: the opening, then from the end of the story down through the building
(() => {
  const { $, $$, on, mv, sc, click, type, key } = dir,
    top = (s) => $(s).offsetTop,
    H = innerHeight,
    W = innerWidth;
  const nav = (h) => '#rope nav a[href="' + h + '"]',
    soft = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
  const rackY = () => {
    const r = $('.rack').getBoundingClientRect();
    return Math.max(top('#shelf') + 1, r.bottom + scrollY - H + 22);
  };
  const spine = (id) => $$('#spines button').find((e) => e.getAttribute('aria-label').startsWith(id)),
    pin = (n) => $$('#dates .pin').find((p) => p.getAttribute('aria-label').startsWith(n));
  dir.init(false);
  const D = $$('#dates .days .d');
  dir.cell = D[1].getBoundingClientRect().left - D[0].getBoundingClientRect().left;
  // play the navbar like a string, then go
  mv(0, 1, [W * 0.13, 30]);
  mv(1.15, 3.6, [W * 0.86, 76], { bow: 0, e: soft, wob: [27, 40] });
  mv(3.65, 4.7, [W * 0.93, H * 1.1]);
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
  sc(115, 116.15, () => top('#shelf') + 1);
  mv(115.6, 117.2, [W * 0.1, H * 0.86]);
  sc(116.9, 117.6, rackY);
  mv(
    117.4,
    119.35,
    () => {
      const e = $$('#spines button').at(-1).getBoundingClientRect();
      return [e.left + e.width / 2, e.bottom - 70];
    },
    { bow: 0, e: soft },
  );
  mv(119.4, 119.85, () => {
    const e = spine('Alice').getBoundingClientRect();
    return [e.left + e.width / 2, e.bottom - 90];
  });
  click(119.95);
  // the pop-up book
  mv(120.6, 122.4, [W * 0.3, H * 0.4]);
  mv(122.5, 123.2, [W * 0.555, H * 0.56]);
  click(123.25);
  mv(123.4, 123.9, '#bread');
  click(124);
  // the reader. the page underneath gets ready meanwhile
  mv(124.6, 125.2, '#rnext');
  click(125.35);
  mv(125.9, 126.5, '[data-look=torch]');
  click(126.6);
  mv(126.72, 127.95, [W * 0.34, H * 0.44], { bow: -0.24 });
  on(125.6, () => scrollTo(0, top('#inbox') + 1));
  on(128, () => {
    for (const d of $$('dialog[open]').reverse()) d.close();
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
  mv(129.9, 131, [W * 0.4, H * 0.74]);
  on(131.5, () => {
    window.__quick = 1;
  });
  dir.zoom(129, 130.4, 132.5, 133.1, '#inbox', '#inbox .phone', 1.5, [0.5, 0.74]);
  // up to the rope, and along it. my camera takes over from the page's own scroll
  mv(132.4, 132.95, nav('#dates'));
  click(133.05, 0.1);
  on(133.2, () => dispatchEvent(new Event('wheel')));
  sc(133.2, 134.15, () => top('#dates') + 18, soft);
  mv(133.45, 134.25, () => $('.ph', pin('Peter Pan')));
  click(134.35, 1.45);
  mv(134.45, 135.7, () => {
    const r = $('.ph', pin('Peter Pan')).getBoundingClientRect();
    dir.p0 ??= { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    return [dir.p0.x + dir.cell * 2, dir.p0.y];
  });
  // the card. the stamp lands on 140
  on(136.78, () => {
    window.__quick = 0.45;
    dir.S.done.push('alice');
    document.dispatchEvent(new CustomEvent('stamped', { detail: 'alice' }));
  });
  mv(136.5, 138, [W * 0.5, H * 0.84]);
  on(138.4, () => {
    window.__quick = 1;
  });
  // the pictures
  mv(140.45, 140.85, nav('#film'));
  click(140.95, 0.1);
  on(140.7, () => {
    const st = document.createElement('style');
    st.textContent = '#film .cur{transition-duration:.85s!important}#film .ctl{display:none}';
    document.head.append(st);
    const v = $('#film video');
    v.currentTime = 0;
    v.play();
  });
  on(141.45, () => $('#film .house').classList.add('open'));
  on(141.12, () => dispatchEvent(new Event('wheel')));
  sc(
    141.12,
    141.95,
    () => {
      const r = $('#film .house').getBoundingClientRect();
      return r.top + scrollY + r.height - H + 6;
    },
    soft,
  );
  mv(141.3, 142.3, [W * 0.42, H * 0.9]);
  click(142.5);
  mv(142.58, 142.94, [W * 0.64, H * 0.88]);
  click(143);
  mv(143.08, 143.44, [W * 0.24, H * 0.89]);
  click(143.5);
  // all the way down
  sc(
    144,
    146.6,
    () => document.documentElement.scrollHeight - H,
    (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  );
  mv(144.4, 146.5, [W * 0.05, H * 0.8]);
  mv(146.6, 148, [W * 0.93, H * 0.8], { bow: 0 });
  on(146, () => document.documentElement.classList.add('play'));
  dir.end(W, H);
  dir.ready();
  return import('/js/state.js').then((m) => {
    dir.S = m.S;
  });
})();
