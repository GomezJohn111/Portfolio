const root = document.documentElement;
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = [...document.querySelectorAll('section[data-label]')];
document.querySelectorAll('.corner').forEach((el) => { el.hidden = false; });

// ---- Navbar and knob both follow the scroll position ----
const bar = document.querySelector('.bar');
const links = [...document.querySelectorAll('.links a')];
const led = document.querySelector('.led');
const knob = document.querySelector('.knob');
const marks = document.querySelector('.marks');
const SWEEP = 270; // degrees from the first stop to the last

sections.forEach((_, i) => {
  const dot = document.createElement('i');
  const angle = (-SWEEP / 2 + (SWEEP * i) / (sections.length - 1)) * Math.PI / 180;
  dot.style.translate = `calc(var(--o) * ${(Math.sin(angle) * 0.415).toFixed(4)}) calc(var(--o) * ${(-Math.cos(angle) * 0.415).toFixed(4)})`;
  marks.append(dot);
});

const maxScroll = () => root.scrollHeight - window.innerHeight;
const stops = () => sections.map((s, i) => {
  const top = i === 0 ? 0 : s.getBoundingClientRect().top + window.scrollY - 104;
  return Math.min(top, maxScroll());
});

// Scroll position as a number between stops, e.g. 1.5 is halfway from Work to About.
function position() {
  const at = stops();
  const y = window.scrollY;
  for (let i = 1; i < at.length; i++) {
    if (y < at[i]) return i - 1 + (y - at[i - 1]) / Math.max(1, at[i] - at[i - 1]);
  }
  return at.length - 1;
}
function scrollToPosition(p) {
  const at = stops();
  const i = Math.min(Math.floor(p), at.length - 2);
  window.scrollTo({ top: at[i] + (at[i + 1] - at[i]) * (p - i), behavior: 'instant' });
}

function update() {
  bar.classList.toggle('is-capsule', window.scrollY > 16);
  const p = position();
  const now = Math.round(p);
  root.style.setProperty('--turn', `${-SWEEP / 2 + (SWEEP * p) / (sections.length - 1)}deg`);
  knob.setAttribute('aria-valuenow', now);
  knob.setAttribute('aria-valuetext', sections[now].dataset.label);
  [...marks.children].forEach((dot, i) => dot.classList.toggle('on', i === now));

  led.style.opacity = now ? 1 : 0;
  links.forEach((link, i) => {
    if (i + 1 === now) {
      link.setAttribute('aria-current', 'true');
      led.style.transform = `translateX(${link.parentElement.offsetLeft + link.offsetWidth / 2}px)`;
    } else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('resize', update);
document.fonts?.ready.then(update);
update();

// ---- Knob: drag to turn, click for the next stop, arrow keys to step ----
let drag = null;
const pointerAngle = (e) => {
  const r = knob.getBoundingClientRect();
  return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI;
};
const go = (i) => sections[Math.max(0, Math.min(sections.length - 1, i))].scrollIntoView();

knob.addEventListener('pointerdown', (e) => {
  knob.setPointerCapture(e.pointerId);
  drag = { last: pointerAngle(e), p: position(), moved: 0 };
});
knob.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const a = pointerAngle(e);
  const step = ((a - drag.last + 540) % 360) - 180;
  drag.last = a;
  drag.moved += Math.abs(step);
  if (drag.moved < 4) return;
  drag.p = Math.max(0, Math.min(sections.length - 1, drag.p + step * (sections.length - 1) / SWEEP));
  scrollToPosition(drag.p);
});
knob.addEventListener('pointerup', () => {
  if (drag && drag.moved < 4) {
    const now = Math.round(position());
    go(now === sections.length - 1 ? 0 : now + 1);
  }
  drag = null;
});
knob.addEventListener('pointercancel', () => { drag = null; });
knob.addEventListener('keydown', (e) => {
  const now = Math.round(position());
  const to = { ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, Home: 0, End: sections.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  go(to);
});

// ---- Dotted key: see-through mode ----
const grille = document.querySelector('.grille');
const eye = ['.......', '..###..', '.#...#.', '#..#..#', '.#...#.', '..###..', '.......'];
eye.forEach((row, y) => [...row].forEach((c, x) => {
  const dot = document.createElement('i');
  if (c === '#') dot.className = 'on';
  if ((x === 0 || x === 6) && (y === 0 || y === 6)) dot.className = 'gone';
  grille.firstElementChild.append(dot);
}));

const blocks = [...document.querySelectorAll('[data-inspect]')];
function label() {
  const on = document.body.classList.contains('xray');
  blocks.forEach((el) => {
    let chip = el.querySelector(':scope > .inspect-tag');
    if (!on) return chip?.remove();
    if (!chip) {
      chip = document.createElement(el.tagName === 'DL' ? 'div' : 'span');
      chip.className = 'inspect-tag';
      chip.setAttribute('aria-hidden', 'true');
      el.append(chip);
    }
    chip.textContent = `<${el.tagName.toLowerCase()}.${el.classList[0]}> ${el.offsetWidth} × ${el.offsetHeight}`;
  });
}
grille.addEventListener('click', () => {
  grille.setAttribute('aria-pressed', String(document.body.classList.toggle('xray')));
  label();
});
window.addEventListener('resize', label);

// ---- Keypad: keys report to the little screen ----
const screen = document.querySelector('.screen output');
const keys = [...document.querySelectorAll('.key')];
keys.forEach((key) => {
  const say = () => { screen.textContent = key.dataset.say; };
  key.addEventListener('pointerenter', say);
  key.addEventListener('focus', say);
  key.addEventListener('click', say);
});
// One ripple across the keys on load.
if (!still) keys.forEach((key, i) => {
  setTimeout(() => key.classList.add('down'), 350 + i * 70);
  setTimeout(() => key.classList.remove('down'), 480 + i * 70);
});

// ---- Clock ----
const clock = document.querySelector('.clock');
const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const tick = () => { clock.textContent = format.format(new Date()); };
tick();
setInterval(tick, 5000);

// ---- Copy email ----
const copy = document.querySelector('.copy');
const status = document.querySelector('.copy-status');
if (navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      status.textContent = 'Email copied.';
    } catch {
      status.textContent = 'Copying is blocked here. Select the address above instead.';
    }
  });
}
