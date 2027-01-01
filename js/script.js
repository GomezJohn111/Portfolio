// ---- Navbar: capsule once scrolled, red light under the current section ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const sections = [...document.querySelectorAll('main section')];

function update() {
  bar.classList.toggle('is-capsule', window.scrollY > 16);
  // Capped, so a short section is not skipped over on tall screens.
  const line = Math.min(window.innerHeight * 0.4, 160);
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const current = atEnd ? sections.at(-1) : sections.filter((s) => s.getBoundingClientRect().top <= line).pop();
  led.style.opacity = 0;
  links.forEach((link) => {
    if (link.hash !== `#${current?.id}`) return link.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    led.style.opacity = 1;
    led.style.transform = `translateX(${link.parentElement.offsetLeft + link.offsetWidth / 2}px)`;
  });
}
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('resize', update);
document.fonts?.ready.then(update);
update();

// ---- Knob: see-through mode ----
const knob = document.querySelector('.knob');
const FRAMED = '.hero h1, .hero .lead, .knob, main h2, .soon, .project, .year, .calendar-foot, .year-box, .ask, .actions, .details > div';
const layer = document.createElement('div');
layer.className = 'xlayer';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);
knob.hidden = false;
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
    if (el.matches('h1, .soon, .project, .year-box, .actions')) {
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

knob.addEventListener('click', () => {
  const on = !document.body.classList.contains('xray');
  clearTimeout(clearing);
  dissolve(() => { document.body.classList.toggle('xray', on); Board.seeThrough(on); });
  knob.setAttribute('aria-pressed', String(on));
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
