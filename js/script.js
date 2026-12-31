// Navbar turns into a capsule once the page leaves the very top.
const bar = document.querySelector('.bar');
const links = [...document.querySelectorAll('.links a')];
const sections = links.map((link) => document.querySelector(link.hash));

function onScroll() {
  bar.classList.toggle('is-capsule', window.scrollY > 16);

  const line = window.innerHeight * 0.4;
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  let current = sections.filter((s) => s.getBoundingClientRect().top <= line).pop();
  if (atEnd) current = sections[sections.length - 1];
  links.forEach((link, i) => {
    if (sections[i] === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
onScroll();

// "Building ..." steps through once, then rests on the first word.
const word = document.querySelector('.building-word');
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const words = word.dataset.words.split(',');
  let step = 0;
  const timer = setInterval(() => {
    step += 1;
    word.textContent = words[step % words.length];
    if (step === words.length) clearInterval(timer);
  }, 1100);
}

// See-through mode: label each block with its tag and rendered size.
const toggle = document.querySelector('.xray-toggle');
const blocks = [...document.querySelectorAll('[data-inspect]')];

function describe(el) {
  const tag = el.tagName.toLowerCase();
  const own = el.classList[el.classList.length - 1];
  const name = own ? '.' + own : '';
  const size = `${Math.round(el.offsetWidth)} × ${Math.round(el.offsetHeight)}`;
  return `<${tag}${name}> ${size}`;
}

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
    chip.textContent = describe(el);
  });
}

toggle.hidden = false;
toggle.addEventListener('click', () => {
  const on = document.body.classList.toggle('xray');
  toggle.setAttribute('aria-pressed', String(on));
  label();
});
window.addEventListener('resize', label);

// Clock: the time in Cagayan de Oro, with a red dot stepping round the seconds.
const time = document.querySelector('.time time');
const second = document.querySelector('.second');
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function tick() {
  const now = new Date();
  time.textContent = format.format(now);
  time.dateTime = now.toISOString();
  second.style.transform = `rotate(${now.getSeconds() * 6}deg)`;
}
if (!still) second.removeAttribute('hidden');
tick();
setInterval(tick, 1000);

// Copy the email address.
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
