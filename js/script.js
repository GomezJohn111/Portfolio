const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Navbar: capsule once scrolled, red light under the current section ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const sections = links.map((link) => document.querySelector(link.hash));

// A clicked link stays lit even if the page is too short to scroll its section to the top.
let picked = -1;
links.forEach((link, i) => link.addEventListener('click', () => { picked = i; update(); }));
['wheel', 'touchmove', 'keydown'].forEach((type) => window.addEventListener(type, () => { picked = -1; }, { passive: true }));

function update() {
  bar.classList.toggle('is-capsule', window.scrollY > 16);
  const line = window.innerHeight * 0.4;
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const now = atEnd ? (picked < 0 ? links.length - 1 : picked) : sections.filter((s) => s.getBoundingClientRect().top <= line).length - 1;
  led.style.opacity = now < 0 ? 0 : 1;
  links.forEach((link, i) => {
    if (i === now) {
      link.setAttribute('aria-current', 'true');
      led.style.transform = `translateX(${link.parentElement.offsetLeft + link.offsetWidth / 2}px)`;
    } else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('resize', update);
document.fonts?.ready.then(update);
update();

// ---- Keypad knob: see-through mode ----
const knob = document.querySelector('.well');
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
knob.addEventListener('click', () => {
  knob.setAttribute('aria-pressed', String(document.body.classList.toggle('xray')));
  label();
});
window.addEventListener('resize', label);

// ---- Keypad: keys report to the little screen ----
const screen = document.querySelector('.screen output');
const keys = [...document.querySelectorAll('.pad button')];
keys.forEach((key) => {
  const say = () => { screen.textContent = key.dataset.say; };
  key.addEventListener('pointerenter', say);
  key.addEventListener('focus', say);
  key.addEventListener('click', say);
});
// One ripple across the keys on load.
if (!still) document.querySelectorAll('.key').forEach((key, i) => {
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
