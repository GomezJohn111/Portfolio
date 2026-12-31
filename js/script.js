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

// ---- Corner knob: see-through mode ----
const knob = document.querySelector('.knob3d');
const cylinder = knob.querySelector('.cyl');
for (let n = 0; n < 14; n += 1) {
  const slice = document.createElement('i');
  slice.style.setProperty('--n', n);
  cylinder.insertBefore(slice, cylinder.querySelector('.face'));
}
knob.hidden = false;

const blocks = [...document.querySelectorAll('[data-inspect]')];
function label() {
  const on = document.body.classList.contains('xray');
  blocks.forEach((el) => {
    let chip = el.querySelector(':scope > .inspect-tag');
    if (!on) return chip?.remove();
    if (!chip) {
      chip = document.createElement('span');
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
document.addEventListener('layoutchange', label);

// The highlight on the cap follows the pointer, like a light in the room.
if (!still) window.addEventListener('pointermove', (e) => {
  knob.style.setProperty('--lx', `${20 + (e.clientX / window.innerWidth) * 50}%`);
  knob.style.setProperty('--ly', `${15 + (e.clientY / window.innerHeight) * 40}%`);
}, { passive: true });

// ---- Work rack: one cartridge open at a time ----
const carts = [...document.querySelectorAll('.cart')];
const spines = carts.map((cart) => cart.querySelector('.spine'));
function open(i) {
  carts.forEach((cart, n) => {
    cart.classList.toggle('is-open', n === i);
    spines[n].setAttribute('aria-expanded', String(n === i));
  });
  document.dispatchEvent(new Event('layoutchange'));
}
spines.forEach((spine, i) => {
  spine.addEventListener('click', () => open(i));
  spine.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (i + step + spines.length) % spines.length;
    spines[next].focus();
    open(next);
  });
});

// ---- Clock ----
const clock = document.querySelector('.clock');
const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const tick = () => { clock.textContent = format.format(new Date()); };
tick();
setInterval(tick, 5000);
