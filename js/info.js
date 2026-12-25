/* Words We Keep — the Info page (info.html: FAQ and Privacy; it was the privacy page until
   2026-12-20). The All symbol draws in (as the 404 and the form's thank-you), the links answer as
   everywhere on the site, the tabs swap what is shown, and the wheel scrolls the page on the same
   eased glide as the notes (js/app.js → "Notes: smooth (eased) wheel scrolling"). */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Links: buttons and spans with a data-href, not <a href> (js/app.js → follow) ---------- */
function follow(el, e) {
  const href = el.dataset.href;
  if (href.startsWith('mailto:')) { location.href = href; return; }
  if ('out' in el.dataset || (e && (e.metaKey || e.ctrlKey || e.button === 1))) window.open(href, '_blank', 'noopener'); // data-out: another site's page (the FAQ's how-tos), in a new tab
  else location.href = href;
}
document.addEventListener('click', (e) => { const el = e.target.closest('[data-href]'); if (el) follow(el, e); });
document.addEventListener('auxclick', (e) => { const el = e.target.closest('[data-href]'); if (el && e.button === 1) follow(el, e); });
document.addEventListener('keydown', (e) => { // a span with role="link" answers Enter like a link
  if (e.key === 'Enter' && e.target.matches && e.target.matches('span[data-href]')) follow(e.target, e);
});

/* ---------- The tabs: FAQ (/info) and Privacy (/info#privacy) ----------
   A tab shows its words from the top of the page, fading in as the page's do; the address follows
   (replaced, not added: Back leaves the page), so a reload or a shared link opens the same tab.
   ← / → move between the tabs when one has the focus. */
const tabs = [...document.querySelectorAll('.pv-tab')];
const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
function showTab(tab, { animate = true, focus = false } = {}) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    panelOf(t).hidden = !on;
  });
  document.documentElement.classList.remove('is-tab-privacy'); // (the first paint's guess, from the head: the panels' hidden takes over)
  if (focus) tab.focus();
  if (!animate) return;
  history.replaceState(null, '', tab.id === 'tabPrivacy' ? '#privacy' : location.pathname + location.search);
  cancelAnimationFrame(glide.raf); glide.raf = 0;
  window.scrollTo(0, 0);
  if (!reduceMotion.matches) panelOf(tab).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease' });
}
tabs.forEach((t) => t.addEventListener('click', () => { if (t.getAttribute('aria-selected') !== 'true') showTab(t); }));
document.querySelector('.pv-tabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const i = tabs.indexOf(document.activeElement); if (i < 0) return;
  e.preventDefault();
  showTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length], { focus: true });
});
showTab(location.hash === '#privacy' ? tabs[1] : tabs[0], { animate: false });
window.addEventListener('hashchange', () => showTab(location.hash === '#privacy' ? tabs[1] : tabs[0], { animate: false }));

/* The band behind the tabs, once the page has scrolled (css/info.css → .pv-fade). */
const syncScrolled = () => document.documentElement.classList.toggle('is-scrolled', (document.scrollingElement || document.documentElement).scrollTop > 0);
window.addEventListener('scroll', syncScrolled, { passive: true });
syncScrolled();

/* ---------- No word alone on the last line (Bill, 2026-10-18; as js/app.js → noOrphans) ----------
   In every paragraph, list item and heading (the FAQ's questions, the policy's titles: Bill,
   2026-12-25, "…what I / sent?") the last two words are tied (a no-break space in the last text
   that has one), so "when you sent / it." never happens. Done once, before the words fade in. */
document.querySelectorAll('.pv-col p, .pv-col li, .pv-col h1, .pv-col h2, .pv-col h3').forEach((el) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), texts = [];
  for (let n; (n = walker.nextNode());) texts.push(n);
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i].nodeValue, at = t.trimEnd().lastIndexOf(' ');
    if (at > 0 && t.slice(0, at).trim()) { texts[i].nodeValue = `${t.slice(0, at)}\u00a0${t.slice(at + 1)}`; return; }
    if (at > 0 || t.trim()) return; // a word with nothing before it in this text: the tie would go across a link; left alone
  }
});

/* ---------- Smooth (eased) wheel scrolling ----------
   Wheel and trackpad input moves a target; the page glides after it, covering SCROLL_EASE of the
   remaining distance every frame. Touch keeps the device's own momentum; keys, the scrollbar and
   anything else stay native. Same numbers as the notes: change both. */
const SCROLL_EASE = 0.11;
const page = document.scrollingElement || document.documentElement;
const glide = { pos: 0, target: 0, raf: 0 };
function glideStep() {
  const gap = glide.target - glide.pos;
  if (Math.abs(gap) < 0.4) {
    glide.pos = glide.target;
    page.scrollTop = glide.pos;
    glide.raf = 0;
    return;
  }
  glide.pos += gap * SCROLL_EASE; // kept as a fraction: scrollTop itself rounds to whole pixels
  page.scrollTop = glide.pos;
  glide.raf = requestAnimationFrame(glideStep);
}
window.addEventListener('wheel', (e) => {
  if (reduceMotion.matches || e.ctrlKey) return; // ctrl+wheel = pinch zoom
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1; // lines / pages → px
  if (!glide.raf) glide.pos = glide.target = page.scrollTop;
  const max = page.scrollHeight - innerHeight;
  glide.target = Math.max(0, Math.min(max, glide.target + e.deltaY * unit));
  if (!glide.raf) glide.raf = requestAnimationFrame(glideStep);
}, { passive: false });
// Any other kind of scrolling takes over cleanly.
const dropGlide = () => { cancelAnimationFrame(glide.raf); glide.raf = 0; glide.pos = glide.target = page.scrollTop; };
['touchstart', 'mousedown', 'keydown'].forEach((type) => window.addEventListener(type, dropGlide, { passive: true }));

/* ---------- The symbol draws in; without the symbols' files the still image stands ----------
   (last: it waits for its files, and nothing above should wait with it) */
const home = document.querySelector('.pv-home');
try {
  const [lib, data] = await Promise.all([
    import('../assets/symbols/ribbon-draw.js'),
    fetch('https://fonts.wordswekeep.org/s/symbol-draw-in.json').then((r) => { if (!r.ok) throw new Error(`symbols: ${r.status}`); return r.json(); }),
  ]);
  const model = lib.createModel(data);
  const r = lib.createRenderer(document.getElementById('pvSym'), model);
  if (reduceMotion.matches) r.drawIn('All', 1); else lib.play(model, (t) => r.drawIn('All', t));
} catch (err) {
  console.error(err);
  home.classList.add('is-static');
}
