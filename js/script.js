const { CONTENT, Board } = window;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter(Boolean));
  return el;
};
const sample = () => make('span', { className: 'tag', textContent: 'Sample' });

// ---- Lists: pick an entry and the display shows it ----
const picture = (entry) => (entry.image
  ? make('img', { src: entry.image, alt: `Cover picture of ${entry.name}`, width: 720, height: 378 })
  : make('span', { className: 'blank', textContent: 'Picture goes here' }));
const linksOf = (entry) => entry.links?.length && make('p', { className: 'go' }, ...entry.links.map(([text, href]) => make('a', { href, textContent: text })));
const picked = { projects: 0, experience: -1, education: -1, certifications: -1 };
Object.keys(picked).forEach((name) => {
  const list = document.querySelector(`[data-list="${name}"]`);
  const panel = document.querySelector(`[data-panel="${name}"]`);
  const entries = CONTENT[name];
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
    draw(true);
  };
  // A button that stands for one entry: a line in the list, or the face of a card.
  const button = (entry, i, className, ...first) => {
    const el = make('button', { type: 'button', className }, ...first,
      make('span', { className: 'name' }, entry.name, entry.sample && sample()),
      make('span', { className: 'line', textContent: entry.line }));
    el.dataset.key = `${name}-${i}`;
    el.setAttribute('aria-pressed', String(picked[name] === i));
    ['pointerenter', 'focus', 'click'].forEach((type) => el.addEventListener(type, () => choose(i)));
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
showAs(savedView === 'grid' ? 'grid' : 'list');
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
CONTENT.taglines.forEach((text, i) => {
  slides.append(make('p', { className: 'say', textContent: text }));
  const step = make('button', { type: 'button' });
  step.setAttribute('aria-label', `Show line ${i + 1} of ${CONTENT.taglines.length}`);
  step.addEventListener('click', () => turnTo(i));
  steps.append(step);
});
turnTo(0);

// ---- Stops: scrolling turns the display from one section's picture to the next ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const sections = [...document.querySelectorAll('main > section')];
const screen = document.querySelector('.screen');
const inners = sections.map((s) => s.querySelector('.inner'));
document.documentElement.classList.add('js');
let current = -1;
let expression = 0;
let at = 0; // position between stops: 1.5 is halfway from the second to the third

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
const scene = (i) => SCENES[sections[i].id]();

function draw(sweep = false) {
  const i = Math.min(sections.length - 1, Math.floor(at));
  Board.set(scene(i), scene(Math.min(sections.length - 1, i + 1)), at - i, sweep);
}

// The display changes while the next section rises towards the top of the window.
const position = () => {
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return sections.length - 1;
  return sections.slice(1).reduce((sum, s) => sum + Math.min(1, Math.max(0, (scrollY - (s.offsetTop - innerHeight * 0.85)) / (innerHeight * 0.7))), 0);
};
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

// The page scrolls freely. Only the display settles on the nearer picture once it rests.
function update(settle = false) {
  bar.classList.toggle('is-capsule', scrollY > 16);
  const exact = position();
  at = settle ? Math.round(exact) : exact;
  sections.forEach((s, i) => {
    const shown = i === Math.round(exact);
    // A section taller than the window moves up as you read down it.
    const extra = Math.max(0, inners[i].offsetHeight - innerHeight);
    const past = scrollY - s.offsetTop;
    // The words always move a little with the scroll, so the page never feels stuck.
    const rise = -0.2 * (past < 0 ? past : Math.max(0, past - extra));
    inners[i].style.setProperty('--seen', shown ? 1 : 0);
    inners[i].style.setProperty('--rise', `${clamp(rise, -innerHeight, innerHeight).toFixed(1)}px`);
    inners[i].style.setProperty('--over', `${-clamp(past, 0, extra)}px`);
    s.classList.toggle('away', !shown);
  });
  draw();
  const now = Math.round(at);
  if (now === current) return framing.move();
  current = now;
  const name = sections[current].id;
  const id = { background: 'experience' }[name] || name;
  led.style.opacity = 0;
  links.forEach((link) => {
    if (link.hash !== `#${id}`) return link.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    led.style.opacity = 1;
    led.style.transform = `translateX(${link.parentElement.offsetLeft + link.offsetWidth / 2}px)`;
  });
  framing.arrive();
}

// ---- See-through frames: drawn around each block of the section on show ----
const FRAMED = 'h1, h2, h3, .slides, .steps, .knob, .lead, .rows > li, .panel, .card, .views button, section:not(#top) .say, p.aside, .actions > *, .socials a, .details > div, .time';
const layer = document.createElement('div');
layer.className = 'xlayer';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);
const framing = {
  on: false,
  boxes: [],
  // One frame per block, drawn in turn from the top.
  draw(animate) {
    this.boxes = [...sections[current].querySelectorAll(FRAMED)].filter((el) => el.getClientRects().length).map((el, i) => {
      const box = make('div', { className: animate ? 'xbox' : 'xbox on' });
      box.style.setProperty('--d', `${animate ? i * 70 : 0}ms`);
      return [box, el];
    });
    layer.replaceChildren(...this.boxes.map(([box]) => box));
    this.move();
    if (!animate) return;
    layer.getBoundingClientRect(); // let the start state take hold
    this.boxes.forEach(([box]) => box.classList.add('on'));
  },
  place() {
    this.boxes.forEach(([box, el]) => {
      const r = el.getBoundingClientRect();
      Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    });
  },
  // Follow the words, and once more when they have finished moving.
  move() {
    if (!this.on) return;
    this.place();
    clearTimeout(this.later);
    this.later = setTimeout(() => this.place(), 380);
  },
  arrive() { if (this.on) { this.draw(true); this.move(); } },
};

// Each section is as tall as its words, and at least as tall as the window.
const measure = () => sections.forEach((s, i) => s.style.setProperty('--h', `${inners[i].offsetHeight}px`));
const sizes = new ResizeObserver(() => { measure(); update(); framing.move(); });
inners.forEach((inner) => sizes.observe(inner));

let rest;
addEventListener('scroll', () => { update(); clearTimeout(rest); rest = setTimeout(() => update(true), 220); }, { passive: true });
addEventListener('resize', () => { current = -1; update(); });
document.fonts?.ready.then(() => { current = -1; update(); });
measure();
update();
// Tabbing into a section brings it on screen.
sections.forEach((s, i) => s.addEventListener('focusin', (e) => {
  if (i !== current) return s.scrollIntoView();
  const { top, bottom } = e.target.getBoundingClientRect();
  const floor = screen.getBoundingClientRect().bottom + 16;
  if (bottom > innerHeight) scrollBy(0, bottom - innerHeight + 24);
  else if (top < floor) scrollBy(0, top - floor);
}));

views.addEventListener('click', (e) => {
  const view = e.target.closest('button')?.dataset.view;
  if (!view || view === work.dataset.view) return;
  showAs(view);
  try { localStorage.setItem('work-view', view); } catch { /* private mode */ }
  framing.arrive();
});

// Things that take turns. Both wait while someone is reading, touching or not looking.
const busy = (el) => still.matches || document.hidden || el.matches(':hover') || el.matches(':focus-within');
// The lines about me keep moving under a resting mouse. Keyboard focus or picking a dot gives time to read.
let turned = Date.now();
steps.addEventListener('click', () => { turned = Date.now(); });
setInterval(() => {
  if (current !== 0 || still.matches || document.hidden || carousel.querySelector(':focus-visible') || Date.now() - turned < 4500) return;
  turned = Date.now();
  turnTo(slide + 1);
}, 500);
setInterval(() => {
  if (sections[current].id !== 'contact' || busy(screen)) return;
  expression = (expression + 1) % CONTENT.expressions.length;
  draw(true);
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
knob.hidden = false;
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

knob.addEventListener('click', () => {
  const on = !document.body.classList.contains('xray');
  clearTimeout(clearing);
  dissolve(() => { document.body.classList.toggle('xray', on); Board.seeThrough(on); });
  knob.setAttribute('aria-pressed', String(on));
  framing.on = on;
  if (on) return framing.draw(true);
  framing.boxes.forEach(([box]) => box.classList.remove('on'));
  clearing = setTimeout(() => { framing.boxes = []; layer.replaceChildren(); }, 1400);
});

// ---- Contact: copy the address, and show my local time ----
const copy = document.querySelector('.copy');
copy.hidden = false;
copy.addEventListener('click', async () => {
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
const tick = () => { clock.textContent = format.format(new Date()); };
tick();
setInterval(tick, 5000);
