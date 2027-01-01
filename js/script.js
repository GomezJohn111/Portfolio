// ---- Stops: the section on screen decides what the display shows ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const sections = [...document.querySelectorAll('main > section')];
document.documentElement.classList.add('js');
let current;

function update() {
  bar.classList.toggle('is-capsule', scrollY > 16);
  const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const next = end ? sections.at(-1) : sections.filter((s) => s.getBoundingClientRect().top <= innerHeight / 2).pop() || sections[0];
  if (next !== current) {
    current = next;
    sections.forEach((s) => s.classList.toggle('on', s === current));
    Board.show(current.dataset.show);
  }
  // Extra projects have no id of their own, so they count as the last one that does.
  const { id } = sections.slice(0, sections.indexOf(current) + 1).filter((s) => s.id).pop();
  led.style.opacity = 0;
  links.forEach((link) => {
    if (link.hash !== `#${id}`) return link.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'true');
    led.style.opacity = 1;
    led.style.transform = `translateX(${link.parentElement.offsetLeft + link.offsetWidth / 2}px)`;
  });
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
document.fonts?.ready.then(update);
update();
// Tabbing into a section brings it on screen.
sections.forEach((s) => s.addEventListener('focusin', () => { if (s !== current) s.scrollIntoView(); }));

// ---- See-through mode ----
const knob = document.querySelector('.knob');
knob.hidden = false;
const FRAMED = 'h1, h2, .say, .aside, .knob, .actions > *, .details > div';
const layer = document.createElement('div');
layer.className = 'xlayer';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);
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
    return box;
  }));
  if (!animate) return;
  layer.getBoundingClientRect(); // let the start state take hold
  [...layer.children].forEach((box) => box.classList.add('on'));
}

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
