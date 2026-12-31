// ---- Navbar: capsule once scrolled, red light under the current section ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const scenes = [...document.querySelectorAll('.scene')];

function update() {
  bar.classList.toggle('is-capsule', window.scrollY > 16);
  const line = window.innerHeight * 0.4;
  const current = scenes.filter((s) => s.getBoundingClientRect().top <= line).pop();
  document.body.classList.toggle('at-typing', current?.id === 'typing');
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

// ---- Pickers: the chosen project or year goes up on the display ----
document.querySelectorAll('.picker').forEach((picker) => {
  const items = [...picker.querySelectorAll('.item')];
  const pick = (item, event) => {
    if (event && item.classList.contains('is-on')) return;
    items.forEach((other) => {
      other.classList.toggle('is-on', other === item);
      other.querySelector('button').setAttribute('aria-expanded', String(other === item));
    });
    Board.show(picker.dataset.for, item.dataset.board, event);
  };
  items.forEach((item) => {
    const button = item.querySelector('button');
    button.addEventListener('click', (e) => pick(item, e));
    button.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(item, e); });
  });
  pick(items[0]);
});

// ---- Contact: reaching for the button turns the whole display orange ----
const mail = document.querySelector('.mail');
['pointerenter', 'focus'].forEach((type) => mail.addEventListener(type, (e) => Board.show('contact', true, e)));
['pointerleave', 'blur'].forEach((type) => mail.addEventListener(type, (e) => Board.show('contact', false, e)));

// ---- Corner knob: see-through mode ----
const knob = document.querySelector('.knob3d');
const cylinder = knob.querySelector('.cyl');
for (let n = 0; n < 14; n += 1) {
  const slice = document.createElement('i');
  slice.style.setProperty('--n', n);
  cylinder.insertBefore(slice, cylinder.querySelector('.face'));
}
knob.hidden = false;

function label() {
  const on = document.body.classList.contains('xray');
  document.querySelectorAll('.plate').forEach((plate) => {
    let chip = plate.querySelector(':scope > .inspect-tag');
    if (!on) return chip?.remove();
    if (!chip) {
      chip = document.createElement('span');
      chip.className = 'inspect-tag';
      chip.setAttribute('aria-hidden', 'true');
      plate.append(chip);
    }
    chip.textContent = `<section#${plate.parentElement.id}> ${plate.offsetWidth} × ${plate.offsetHeight}`;
  });
}
knob.addEventListener('click', () => {
  const on = document.body.classList.toggle('xray');
  knob.setAttribute('aria-pressed', String(on));
  Board.seeThrough(on);
  label();
});
window.addEventListener('resize', label);

// The highlight on the cap follows the pointer, like a light in the room.
window.addEventListener('pointermove', (e) => {
  knob.style.setProperty('--lx', `${20 + (e.clientX / window.innerWidth) * 50}%`);
  knob.style.setProperty('--ly', `${15 + (e.clientY / window.innerHeight) * 40}%`);
}, { passive: true });
