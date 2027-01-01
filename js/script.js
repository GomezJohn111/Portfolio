// ---- The knob: turns with the page, and turns the page ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const sections = [...document.querySelectorAll('main > section')];
const stops = [...document.querySelectorAll('.stops a')];
const knob = document.querySelector('.knob');
const turn = document.querySelector('.turn');
const STEP = 26; // degrees between stops
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const last = sections.length - 1;
let held = null;
let goal = 0;
let shown = still.matches ? 0 : -0.9; // starts turned away, then swings to the first stop

// Scroll position at which each stop begins. Between two stops only the last screenful turns
// the knob, so it waits at Work while a long list goes by.
const begin = (i) => Math.min(sections[i].offsetTop, document.documentElement.scrollHeight - innerHeight);
const span = (i) => Math.max(1, Math.min(innerHeight, begin(i + 1) - begin(i)));
function position() {
  let i = 0;
  while (i < last && scrollY >= begin(i + 1) - 1) i += 1;
  if (i === last) return last;
  return i + clamp((scrollY - begin(i + 1)) / span(i) + 1, 0, 1);
}
const scrollFor = (p) => { const i = Math.min(Math.floor(p), last - 1); return p === i ? begin(i) : begin(i + 1) - (1 - (p - i)) * span(i); };
// A real selector rests at each stop and snaps between them.
const snap = (p) => { const i = Math.floor(p); const f = clamp((p - i - 0.25) * 2, 0, 1); return i + f * f * (3 - 2 * f); };

let running = false;
function draw() {
  shown = still.matches ? goal : shown + (goal - shown) * 0.16;
  if (Math.abs(goal - shown) < 0.001) shown = goal;
  turn.setAttribute('transform', `rotate(${((shown - last / 2) * STEP).toFixed(2)})`);
  running = shown !== goal;
  if (running) requestAnimationFrame(draw);
}
function point(p) { goal = p; if (!running) { running = true; requestAnimationFrame(draw); } }

function update() {
  bar.classList.toggle('is-capsule', scrollY > 16);
  const p = position();
  if (!held) point(snap(p));
  const id = `#${sections[Math.round(p)].id}`;
  stops.forEach((a) => (a.hash === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  led.style.opacity = 0;
  links.forEach((link) => {
    if (link.hash !== id) return link.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    led.style.opacity = 1;
    led.style.transform = `translateX(${link.parentElement.offsetLeft + link.offsetWidth / 2}px)`;
  });
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
document.fonts?.ready.then(update);
update();

const angle = (e) => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
knob.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  knob.setPointerCapture(e.pointerId);
  knob.classList.add('held');
  held = { from: angle(e), turned: 0, start: position() };
});
knob.addEventListener('pointermove', (e) => {
  if (!held) return;
  const now = angle(e);
  held.turned += ((now - held.from + 540) % 360) - 180;
  held.from = now;
  const p = clamp(held.start + held.turned / STEP, 0, last);
  point(p);
  scrollTo({ top: scrollFor(p), behavior: 'instant' });
});
function release() {
  if (!held) return;
  const moved = Math.abs(held.turned) > 2;
  held = null;
  knob.classList.remove('held');
  if (moved) scrollTo({ top: begin(Math.round(goal)), behavior: still.matches ? 'instant' : 'smooth' });
  update();
}
knob.addEventListener('pointerup', release);
knob.addEventListener('pointercancel', release);

// ---- See-through mode ----
const see = document.querySelector('.see');
const FRAMED = 'h1, .lead, .project, .big, .sub, .when, .calendar-foot, .year-box, .actions > *, .details > div';
const layer = document.createElement('div');
layer.className = 'xlayer';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);
see.hidden = false;
let clearing;

// One frame per block. Those on screen are drawn in turn; the rest appear with no delay.
function frame(animate) {
  let turn = 0;
  layer.replaceChildren(...[...document.querySelectorAll(FRAMED)].map((el) => {
    const r = el.getBoundingClientRect();
    const box = document.createElement('div');
    box.className = animate ? 'xbox' : 'xbox on';
    const seen = r.bottom > 0 && r.top < window.innerHeight;
    box.style.cssText = `left:${r.left}px;top:${r.top + window.scrollY}px;width:${r.width}px;height:${r.height}px;--d:${animate && seen ? turn++ * 70 : 0}ms`;
    if (el.matches('h1, .project, .big, .year-box')) {
      const chip = document.createElement('span');
      chip.className = 'inspect-tag';
      chip.textContent = `<${el.tagName.toLowerCase()}.${el.classList[0]}> ${el.offsetWidth} × ${el.offsetHeight}`;
      box.append(chip);
    }
    return box;
  }));
  if (!animate) return;
  layer.getBoundingClientRect(); // let the start state take hold
  [...layer.children].forEach((box) => box.classList.add('on'));
}

// Dot drawings redraw at once, so the old picture is laid on top and faded away.
function dissolve(redraw) {
  const old = [...document.querySelectorAll('.panel canvas')].map((canvas) => {
    const ghost = document.createElement('canvas');
    ghost.width = canvas.width; ghost.height = canvas.height;
    if (canvas.width && canvas.height) ghost.getContext('2d').drawImage(canvas, 0, 0);
    const r = canvas.getBoundingClientRect();
    ghost.className = 'ghost';
    ghost.style.cssText = `left:${r.left}px;top:${r.top + window.scrollY}px;width:${r.width}px;height:${r.height}px`;
    document.body.append(ghost);
    return ghost;
  });
  redraw();
  requestAnimationFrame(() => requestAnimationFrame(() => old.forEach((g) => { g.style.opacity = 0; })));
  setTimeout(() => old.forEach((g) => g.remove()), 700);
}

see.addEventListener('click', () => {
  const on = !document.body.classList.contains('xray');
  clearTimeout(clearing);
  dissolve(() => { document.body.classList.toggle('xray', on); Board.seeThrough(on); });
  see.setAttribute('aria-pressed', String(on));
  if (on) return frame(true);
  [...layer.children].forEach((box) => box.classList.remove('on'));
  clearing = setTimeout(() => layer.replaceChildren(), 1400);
});
new ResizeObserver(() => { if (document.body.classList.contains('xray')) frame(false); }).observe(document.querySelector('main'));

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
