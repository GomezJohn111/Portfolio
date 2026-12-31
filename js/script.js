// ---- Navbar: capsule once scrolled, red light under the current section ----
const bar = document.querySelector('.bar');
const led = document.querySelector('.led');
const links = [...document.querySelectorAll('.links a')];
const sections = [...document.querySelectorAll('main > section')];

function update() {
  bar.classList.toggle('is-capsule', window.scrollY > 16);
  const line = window.innerHeight * 0.4;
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
const blocks = [...document.querySelectorAll('.panel, .cells, .projects, .timeline, .contact')];
knob.hidden = false;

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
  const on = document.body.classList.toggle('xray');
  knob.setAttribute('aria-pressed', String(on));
  Board.seeThrough(on);
  label();
});
window.addEventListener('resize', label);

// ---- Clock ----
const clock = document.querySelector('.clock');
const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const tick = () => { clock.textContent = format.format(new Date()); };
tick();
setInterval(tick, 5000);
