// Give someone a file. Inside claude.ai that goes through its own save box; anywhere else it is an ordinary download.
import { el, $ } from './util.js';
let box;
const own = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
export async function keep(blob, filename) {
  if (own) {
    const d = await Promise.race([own, new Promise((r) => setTimeout(r, 4000, null))]);
    if (d)
      try {
        await d.save({ filename, data: blob });
        return 'Saved.';
      } catch (e) {
        if (e?.code === 'declined') return '';
        if (e?.code === 'rate_limited') return 'Give it a moment, then try again.';
        if (e?.code === 'host_unavailable') return 'This app can’t save files. Open the page in a browser and try again.';
      }
  } else if (window.top === window) {
    const a = el('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'Saved to your downloads.';
  }
  if (!/^image/.test(blob.type)) return 'This page isn’t allowed to save files here. The film still plays.';
  // last resort: show the picture so it can be saved by hand
  box ??= (() => {
    const d = el('dialog');
    d.id = 'pic';
    d.setAttribute('aria-label', 'Your picture');
    d.innerHTML =
      '<p>Press and hold the picture, or right-click it, to save it.</p><img alt="Your library card"><button class="btn p">Done</button>';
    $('button', d).onclick = () => d.close();
    document.body.append(d);
    return d;
  })();
  $('img', box).src = URL.createObjectURL(blob);
  box.showModal();
  return '';
}
