// Typing test with synthesized mechanical key sounds. No audio files.
(() => {
  // Each switch: a burst of filtered noise (the plastic) plus a short tone (the case).
  const SWITCHES = {
    thocky: { noise: ['lowpass', 700, .7, .55, .07], tone: ['sine', 150, 70, .9, .09] },
    creamy: { noise: ['lowpass', 1100, .9, .5, .055], tone: ['triangle', 330, 210, .32, .06] },
    clacky: { noise: ['bandpass', 3100, 1.1, 1.3, .032], tone: ['sine', 1150, 620, .28, .024] },
    clicky: { noise: ['bandpass', 2600, 1, .8, .03], tone: ['sine', 900, 520, .18, .022], click: true },
  };
  const buffers = new WeakMap();

  function noise(ctx) {
    if (!buffers.has(ctx)) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      buffers.set(ctx, buffer);
    }
    return buffers.get(ctx);
  }
  function envelope(ctx, out, start, level, length) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(out);
    return gain;
  }
  function burst(ctx, out, start, type, frequency, q, level, length) {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    source.buffer = noise(ctx);
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    source.connect(filter).connect(envelope(ctx, out, start, level, length));
    source.start(start);
    source.stop(start + length + 0.01);
  }
  function play(ctx, out, name, { big = false, start = ctx.currentTime, vary = 0.94 + Math.random() * 0.12 } = {}) {
    const s = SWITCHES[name];
    if (!s) return;
    const pitch = vary * (big ? 0.72 : 1);
    if (s.click) {
      burst(ctx, out, start, 'highpass', 5200 * vary, 0.7, 0.9, 0.009);
      start += 0.014;
    }
    const [type, frequency, q, level, length] = s.noise;
    burst(ctx, out, start, type, frequency * pitch, q, level, length * (big ? 1.4 : 1));
    const [wave, from, to, volume, decay] = s.tone;
    const tone = ctx.createOscillator();
    tone.type = wave;
    tone.frequency.setValueAtTime(from * pitch, start);
    tone.frequency.exponentialRampToValueAtTime(to * pitch, start + decay);
    tone.connect(envelope(ctx, out, start, volume, decay));
    tone.start(start);
    tone.stop(start + decay + 0.01);
  }
  window.KeySounds = { names: Object.keys(SWITCHES), play };

  // ---- The test ----
  const WORDS = ('time year people way day man thing woman life child world school state family student group country problem hand part place case week company system program question work government number night point home water room mother area money story fact month lot right study book eye job word business issue side kind head house service friend father power hour game line end member law car city name team minute idea body back parent face others level office door health art war history party result change morning reason research girl guy moment air teacher force education build page code design screen button learn share open make think look want give use find tell ask seem feel try leave call good new first last long great little own other old big high small large next early young important few public same able').split(' ');
  const COUNT = 20;
  const fine = window.matchMedia('(pointer: fine)').matches;

  const section = document.querySelector('#typing');
  const queue = section.querySelector('.queue');
  const keys = section.querySelector('.keys');
  const trap = section.querySelector('.trap');
  const startButton = section.querySelector('.start');
  const result = section.querySelector('.result');
  const out = { wpm: section.querySelector('.wpm'), acc: section.querySelector('.acc'), secs: section.querySelector('.secs') };
  let words; let typed; let entries; let hits; let strokes; let began; let ended; let timer; let audio; let master;
  let ready = false;
  let sound = 'thocky';
  try { sound = localStorage.getItem('key-sound') || sound; } catch { /* storage blocked */ }

  function click(big) {
    if (sound === 'silent' || !window.AudioContext) return;
    if (!audio) {
      audio = new AudioContext();
      master = audio.createDynamicsCompressor();
      master.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume();
    play(audio, master, sound, { big });
  }

  const caps = {};
  ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', ' '].forEach((letters) => {
    const row = document.createElement('div');
    row.className = 'row-keys';
    const list = [...letters];
    if (letters === 'zxcvbnm') list.push('Backspace');
    list.forEach((key) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.tabIndex = -1;
      button.textContent = key === ' ' ? 'space' : key === 'Backspace' ? 'del' : key;
      if (key === ' ') button.className = 'space';
      if (key === 'Backspace') { button.className = 'back'; button.setAttribute('aria-label', 'delete'); }
      button.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!ready || ended) reset(); press(key); flash(key); });
      caps[key] = button;
      row.append(button);
    });
    keys.append(row);
  });
  function flash(key) {
    const cap = caps[key];
    if (!cap) return;
    cap.classList.add('down');
    clearTimeout(cap.timer);
    cap.timer = setTimeout(() => cap.classList.remove('down'), 110);
  }

  // Speed counts the correct characters that stand, so deleting and retyping can't inflate it.
  const right = (value, target) => [...value].filter((letter, i) => letter === target[i]).length;
  const correct = () => right(typed, words[entries.length] || '') + entries.reduce((sum, value, i) => sum + right(value, words[i]) + (value === words[i] ? 1 : 0), 0);
  const speed = (time) => (time > 1 ? Math.round(correct() / 5 / (time / 60)) : 0);
  function stats() {
    const time = began ? ((ended || performance.now()) - began) / 1000 : 0;
    out.wpm.textContent = speed(time);
    out.acc.textContent = `${strokes ? Math.round((hits / strokes) * 100) : 100}%`;
    out.secs.textContent = `${Math.floor(time)}s`;
  }

  function paint() {
    const at = entries.length;
    Object.values(caps).forEach((cap) => cap.classList.remove('next'));
    if (ended) {
      queue.textContent = fine ? 'Done. Press Tab to go again.' : 'Done. Tap a key to go again.';
      Board.show('typing', { done: out.wpm.textContent });
      return;
    }
    const now = document.createElement('b');
    now.textContent = words[at];
    queue.replaceChildren(now, ` ${words.slice(at + 1).join(' ')}`);
    Board.show('typing', { word: words[at], typed });
    caps[typed.length >= words[at].length ? ' ' : words[at][typed.length]].classList.add('next');
  }

  function reset() {
    ready = true;
    const pool = [...WORDS];
    words = Array.from({ length: COUNT }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    entries = []; typed = ''; hits = 0; strokes = 0; began = 0; ended = 0;
    clearInterval(timer);
    result.textContent = '';
    trap.value = ' ';
    startButton.textContent = 'Restart';
    stats();
    paint();
  }
  function finish() {
    entries.push(typed);
    typed = '';
    ended = performance.now();
    clearInterval(timer);
    stats();
    result.textContent = `${out.wpm.textContent} words per minute, ${out.acc.textContent} accurate.`;
  }

  function press(key) {
    click(key === ' ' || key === 'Backspace');
    if (ended) return;
    const target = words[entries.length];
    if (key === 'Backspace') typed = typed.slice(0, -1);
    else {
      if (key === ' ' && !typed) return;
      if (!began) { began = performance.now(); timer = setInterval(stats, 200); }
      strokes += 1;
      if (key === ' ') {
        if (typed === target) hits += 1;
        if (entries.length === words.length - 1) finish();
        else { entries.push(typed); typed = ''; }
      } else if (typed.length < target.length) {
        if (target[typed.length] === key) hits += 1;
        typed += key;
        if (entries.length === words.length - 1 && typed === target) finish();
      }
    }
    paint();
    stats();
  }

  trap.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { startButton.focus(); return; }
    if (e.key === 'Tab') {
      if (!e.shiftKey) { e.preventDefault(); reset(); }
      return;
    }
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === 'Backspace' || /^[a-z ]$/.test(key)) {
      e.preventDefault();
      if (e.repeat && key !== 'Backspace') return;
      press(key);
      flash(key);
    }
  });
  // Phone keyboards don't report key names, so read what lands in the hidden box.
  trap.addEventListener('input', (e) => {
    if (e.inputType === 'deleteContentBackward') press('Backspace');
    else [...(e.data || '').toLowerCase()].forEach((letter) => { if (/[a-z ]/.test(letter)) { press(letter); flash(letter); } });
    trap.value = ' ';
  });

  // On touch screens the on-screen keys are enough, so the phone's own keyboard stays away.
  const focusTyping = () => { if (fine) trap.focus({ preventScroll: true }); };
  startButton.addEventListener('click', () => { reset(); focusTyping(); section.scrollIntoView(); });
  keys.addEventListener('click', focusTyping);
  section.querySelectorAll('input[name="sound"]').forEach((radio) => {
    radio.checked = radio.value === sound;
    radio.addEventListener('change', () => {
      sound = radio.value;
      try { localStorage.setItem('key-sound', sound); } catch { /* storage blocked */ }
      click(false);
    });
    radio.addEventListener('click', (e) => { if (e.detail && ready) focusTyping(); });
  });
})();
