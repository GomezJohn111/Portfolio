const { CONTENT, Board } = window;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter(Boolean));
  return el;
};
const sample = () => make('span', { className: 'tag', textContent: 'Sample' });

// This file runs both the home page and the projects page, so a part that a page lacks is skipped.
const HOME_PROJECTS = 3; // the home page shows the first few; "See all" opens the rest

// ---- Lists: pick an entry and the display shows it ----
const picture = (entry) => (entry.image
  ? make('img', { src: entry.image, alt: `Cover picture of ${entry.name}`, width: 720, height: 378 })
  : make('span', { className: 'blank', textContent: 'Picture goes here' }));
const linksOf = (entry) => entry.links?.length && make('p', { className: 'go' }, ...entry.links.map(([text, href]) => make('a', { href, textContent: text })));
const picked = { projects: 0, experience: -1, education: -1, certifications: -1 };
Object.keys(picked).forEach((name) => {
  const list = document.querySelector(`[data-list="${name}"]`);
  const panel = document.querySelector(`[data-panel="${name}"]`);
  if (!list) return;
  const featured = name === 'projects' && document.querySelector('.all');
  const entries = featured ? CONTENT[name].slice(0, HOME_PROJECTS) : CONTENT[name];
  const fill = (entry) => {
    if (!panel) return;
    panel.replaceChildren(...[
      (entry.image || name === 'projects') && picture(entry),
      make('p', { textContent: entry.about || '' }),
      linksOf(entry),
    ].filter(Boolean));
  };
  const choose = (i) => {
    if (picked[name] === i) return;
    // The other list in the same section lets go, so only one entry is lit.
    list.closest('section').querySelectorAll('[data-key]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.key === `${name}-${i}`)));
    Object.keys(picked).forEach((other) => { if (other !== name && other !== 'projects' && name !== 'projects') picked[other] = -1; });
    picked[name] = i;
    fill(entries[i]);
    draw();
  };
  // A button that stands for one entry: a line in the list, or the face of a card.
  const button = (entry, i, className, ...first) => {
    const el = make('button', { type: 'button', className }, ...first,
      make('span', { className: 'name' }, entry.name, entry.sample && sample()),
      make('span', { className: 'line', textContent: entry.line }));
    el.dataset.key = `${name}-${i}`;
    el.setAttribute('aria-pressed', String(picked[name] === i));
    ['focus', 'click'].forEach((type) => el.addEventListener(type, () => choose(i)));
    // Only a mouse that really moves picks an entry. Rows sliding under a resting one while scrolling don't.
    el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') choose(i); });
    return el;
  };
  list.append(...entries.map((entry, i) => make('li', {}, button(entry, i, 'row'))));
  document.querySelector(`[data-cards="${name}"]`)?.append(...entries.map((entry, i) =>
    make('li', { className: 'card' }, button(entry, i, 'face', picture(entry)), linksOf(entry))));
  // Work and Experience open with their first entry showing in the panel.
  if (panel && entries.length) { fill(entries[0]); if (name === 'experience') list.querySelector('[data-key]').setAttribute('aria-pressed', 'true'); }
});

// ---- Work: the visitor chooses a list or a grid, and it is remembered ----
const work = document.querySelector('#work');
const views = document.querySelector('.views');
const showAs = (view) => {
  work.dataset.view = view;
  views.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
};
let savedView;
try { savedView = localStorage.getItem('work-view'); } catch { /* private mode */ }
showAs(['list', 'grid'].includes(savedView) ? savedView : work.dataset.start || 'list');
views.hidden = false;

// ---- Carousel: one line about me at a time ----
const slides = document.querySelector('.slides');
const steps = document.querySelector('.steps');
const carousel = document.querySelector('.carousel');
let slide = 0;
const turnTo = (i) => {
  const before = slide;
  slide = (i + CONTENT.taglines.length) % CONTENT.taglines.length;
  [...slides.children].forEach((p, k) => {
    p.classList.toggle('now', k === slide);
    p.classList.toggle('gone', k === before && k !== slide);
  });
  [...steps.children].forEach((b, k) => b.setAttribute('aria-current', String(k === slide)));
};
if (slides) CONTENT.taglines.forEach((text, i) => {
  slides.append(make('p', { className: 'say', textContent: text }));
  const step = make('button', { type: 'button' });
  step.setAttribute('aria-label', `Show line ${i + 1} of ${CONTENT.taglines.length}`);
  step.addEventListener('click', () => turnTo(i));
  steps.append(step);
});
if (slides) turnTo(0);

// ---- Stops: the page scrolls normally, and the display follows the section being read ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const sections = [...document.querySelectorAll('main > section')];
const screen = document.querySelector('.screen');
document.documentElement.classList.add('js');
let current = -1;
let expression = 0;

// What the display shows at each stop.
const entry = (name, fallback) => CONTENT[name][picked[name]]?.screen || fallback;
const SCENES = {
  top: () => ({ wide: ['JOHN ANDRE', 'GOMEZ'], narrow: ['JOHN', 'ANDRE', 'GOMEZ'] }),
  work: () => entry('projects', { wide: ['SOON'], narrow: ['SOON'] }),
  experience: () => entry('experience', { wide: ['OPEN TO', 'WORK'], narrow: ['OPEN', 'TO', 'WORK'] }),
  background: () => CONTENT.education[picked.education]?.screen || entry('certifications', { wide: ['ALWAYS', 'LEARNING'], narrow: ['ALWAYS', 'LEARNING'] }),
  github: () => ({ year: true }),
  contact: () => CONTENT.expressions[expression],
};
const draw = () => {
  const picture = SCENES[sections[current].id]();
  Board.set(picture, picture, 0, true);
};

// A section takes over once its top is halfway up the space under the display.
const reading = () => {
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return sections.length - 1;
  const top = sections[0].offsetTop;
  const line = top + (innerHeight - top) / 2;
  return Math.max(0, sections.filter((s) => s.offsetTop - scrollY <= line).length - 1);
};

function update() {
  bar.classList.toggle('is-capsule', scrollY > 16);
  const now = reading();
  if (now === current) return;
  current = now;
  draw();
  const name = sections[current].id;
  const id = { background: 'experience' }[name] || name;
  led.style.opacity = 0;
  links.forEach((link) => {
    if (link.hash !== `#${id}`) return link.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    led.style.opacity = 1;
    led.style.transform = `translateX(${link.parentElement.offsetLeft + link.offsetWidth / 2}px)`;
  });
}

// ---- See-through frames: drawn around each block of the page ----
const FRAMED = 'h1, h2, h3, .slides, .steps, .knob, .lead, .rows > li, .panel, .card, .views button, section:not(#top) .say, .all, p.aside, .actions > *, .socials a, .details > div, .time';
const layer = document.createElement('div');
layer.className = 'xlayer';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);
const framing = {
  on: false,
  // One frame per block. Those on screen are drawn in turn; the rest appear with no delay.
  draw(animate) {
    let turn = 0;
    layer.replaceChildren(...[...document.querySelectorAll(FRAMED)].filter((el) => el.getClientRects().length).map((el) => {
      const r = el.getBoundingClientRect();
      const box = make('div', { className: animate ? 'xbox' : 'xbox on' });
      const seen = r.bottom > 0 && r.top < innerHeight;
      box.style.cssText = `left:${r.left}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px;--d:${animate && seen ? turn++ * 70 : 0}ms`;
      return box;
    }));
    if (!animate) return;
    layer.getBoundingClientRect(); // let the start state take hold
    [...layer.children].forEach((box) => box.classList.add('on'));
  },
  redraw() { if (this.on) this.draw(false); },
};
new ResizeObserver(() => framing.redraw()).observe(document.querySelector('main'));

addEventListener('scroll', update, { passive: true });
addEventListener('resize', () => { current = -1; update(); });
document.fonts?.ready.then(() => { current = -1; update(); });
update();

views.addEventListener('click', (e) => {
  const view = e.target.closest('button')?.dataset.view;
  if (!view || view === work.dataset.view) return;
  showAs(view);
  try { localStorage.setItem('work-view', view); } catch { /* private mode */ }
  framing.redraw();
});

// Things that take turns. Both wait while someone is reading, touching or not looking.
const busy = (el) => still.matches || document.hidden || el.matches(':hover') || el.matches(':focus-within');
// The lines about me keep moving under a resting mouse. Keyboard focus or picking a dot gives time to read.
let turned = Date.now();
steps?.addEventListener('click', () => { turned = Date.now(); });
setInterval(() => {
  if (!slides || current !== 0 || still.matches || document.hidden || carousel.querySelector(':focus-visible') || Date.now() - turned < 4500) return;
  turned = Date.now();
  turnTo(slide + 1);
}, 500);
setInterval(() => {
  if (sections[current].id !== 'contact' || busy(screen)) return;
  expression = (expression + 1) % CONTENT.expressions.length;
  draw();
}, 3600);

// ---- Dark mode ----
const theme = document.querySelector('.theme');
const root = document.documentElement;
theme.hidden = false;
theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
theme.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => { root.dataset.theme = next; theme.setAttribute('aria-pressed', String(next === 'dark')); Board.repaint(); };
  try { localStorage.setItem('theme', next); } catch { /* private mode */ }
  if (still.matches) return apply();
  // The new theme opens out in a circle from the button. Older browsers fade instead.
  if (!document.startViewTransition) {
    root.classList.add('fading');
    apply();
    return setTimeout(() => root.classList.remove('fading'), 700);
  }
  const { left, top, width, height } = theme.getBoundingClientRect();
  const x = left + width / 2; const y = top + height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 750, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
});

// ---- See-through mode ----
const knob = document.querySelector('.knob');
if (knob) knob.hidden = false;
let clearing;

// The display redraws at once, so the old picture is laid on top and faded away.
function dissolve(redraw) {
  const canvas = document.querySelector('.screen canvas');
  const ghost = canvas.cloneNode();
  ghost.getContext('2d').drawImage(canvas, 0, 0);
  ghost.className = 'ghost';
  canvas.after(ghost);
  redraw();
  ghost.getBoundingClientRect();
  ghost.style.opacity = 0;
  setTimeout(() => ghost.remove(), 700);
}

knob?.addEventListener('click', () => {
  const on = !document.body.classList.contains('xray');
  clearTimeout(clearing);
  dissolve(() => { document.body.classList.toggle('xray', on); Board.seeThrough(on); });
  knob.setAttribute('aria-pressed', String(on));
  framing.on = on;
  if (on) return framing.draw(true);
  [...layer.children].forEach((box) => box.classList.remove('on'));
  clearing = setTimeout(() => layer.replaceChildren(), 1400);
});

// ---- Contact: copy the address, and show my local time ----
const copy = document.querySelector('.copy');
if (copy) copy.hidden = false;
copy?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.copy);
    copy.textContent = 'Address copied';
  } catch {
    copy.textContent = 'Couldn’t copy';
  }
  setTimeout(() => { copy.textContent = 'Copy address'; }, 2500);
});
const clock = document.querySelector('.clock');
const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const tick = () => { if (clock) clock.textContent = format.format(new Date()); };
tick();
setInterval(tick, 5000);

// ---- Moving between the home page and the projects page ----
// The words fade out, the next page fades its own in, and its display grows or shrinks from the size left behind.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (!link || still.matches || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.pathname === location.pathname || !/(index|projects)\.html$/.test(url.pathname)) return;
  e.preventDefault();
  try { sessionStorage.setItem('from', JSON.stringify({ height: screen.offsetHeight, at: Date.now() })); } catch { /* private mode */ }
  root.classList.add('leaving');
  setTimeout(() => location.assign(url), 220);
});
let from;
try { from = JSON.parse(sessionStorage.getItem('from')); sessionStorage.removeItem('from'); } catch { /* private mode */ }
if (from && Date.now() - from.at < 5000 && !still.matches && from.height !== screen.offsetHeight) {
  screen.animate([{ height: `${from.height}px` }, { height: `${screen.offsetHeight}px` }], { duration: 550, easing: 'cubic-bezier(.4, 0, .2, 1)' });
}
// Coming back with the browser's Back button restores the page as it was left, faded.
addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('leaving', 'arriving'); });
// Glide only once the page has loaded, so a link to a section opens right on it.
addEventListener('load', () => root.classList.add('ready'));
