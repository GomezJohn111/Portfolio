// One flip-dot display. Every disc knows what it shows and what it is turning to.
window.Board = (() => {
  // 0 is a disc turned away. 1 to 4 get bigger and brighter. 5 is orange.
  const COLOURS = ['#262626', '#5e6162', '#8f9393', '#c8cbcb', '#ffffff', '#f0512a'];
  const SIZES = [0.3, 0.3, 0.36, 0.41, 0.45, 0.45];
  const ON = 4; const ORANGE = 5;
  const SWEEP = 750; // ms for the change to cross the display
  const FLIP = 240; // ms for one disc to turn over
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // 5 x 7 letters. Each character is one row of five discs, written in base 32.
  const FONT = {
    A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e',
    J: '11111he', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih',
    S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllrh', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv',
    0: 'ehjlphe', 1: '4c4444e', 2: 'eh168gv', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
    '?': 'eh16404', '+': '044v440', ' ': '0000000',
  };

  const screen = document.querySelector('.screen');
  const canvas = screen.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  let cols; let rows; let cell; let wide; let xray = false; let running = false;
  let shown; let goal; let start; // one entry per disc
  let showing = 'blank';
  let days = [];

  const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < cols && y < rows) goal[y * cols + x] = v; };
  const box = (x, y, w, h, v = ON) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) put(x + i, y + j, v); };
  function write(lines, size, gap = size * 2) {
    const edge = wide ? 5 : Math.floor((cols - (Math.max(...lines.map((l) => l.length)) * 6 - 1) * size) / 2);
    const top = Math.floor((rows - lines.length * 7 * size - (lines.length - 1) * gap) / 2);
    lines.forEach((line, n) => [...line].forEach((letter, k) => {
      const glyph = [...(FONT[letter] || FONT[' '])].map((c) => parseInt(c, 32));
      glyph.forEach((bits, j) => { for (let i = 0; i < 5; i += 1) if ((bits >> (4 - i)) & 1) box(edge + (k * 6 + i) * size, top + n * (7 * size + gap) + j * size, size, size); });
    }));
  }

  const DRAW = {
    blank() {},
    name() { write(wide ? ['JOHN ANDRE', 'GOMEZ'] : ['JOHN', 'ANDRE', 'GOMEZ'], 2); },
    open() { write(wide ? ['OPEN TO', 'WORK'] : ['OPEN', 'TO', 'WORK'], 2); },
    hi() { write(wide ? ['SAY HI'] : ['SAY', 'HI'], 3); },
    site() {
      const x = wide ? 5 : Math.floor((cols - 50) / 2); const y = Math.floor((rows - 32) / 2);
      box(x + 1, y, 48, 1); box(x + 1, y + 31, 48, 1); box(x, y + 1, 1, 30); box(x + 49, y + 1, 1, 30); box(x + 1, y + 6, 48, 1);
      [ORANGE, 2, 2].forEach((v, k) => box(x + 3 + k * 3, y + 3, 1, 1, v));
      box(x + 5, y + 11, 20, 2); box(x + 5, y + 16, 14, 1, 2); box(x + 5, y + 18, 17, 1, 2); box(x + 5, y + 20, 12, 1, 2);
      box(x + 5, y + 24, 8, 2, ORANGE); box(x + 31, y + 11, 13, 15, 1);
    },
    year() {
      // Columns are weeks, rows are Sunday to Saturday, as on GitHub.
      if (!days.length) return;
      const step = wide ? 2 : 1; const tall = wide ? 4 : 3;
      const lead = new Date(days[0].date).getUTCDay();
      const weeks = Math.ceil((days.length + lead) / 7);
      const left = Math.floor((cols - (weeks - 1) * step - 1) / 2); const top = Math.floor((rows - 6 * tall - 1) / 2);
      days.forEach(({ level }, i) => {
        const x = left + Math.floor((i + lead) / 7) * step; const y = top + ((i + lead) % 7) * tall;
        const today = i === days.length - 1;
        const v = today ? ORANGE : Math.min(level + 1, ON);
        // The busiest days, and today, are a cross of five discs where there is room.
        if (wide && (level === 4 || today)) { box(x - 1, y, 3, 1, v); box(x, y - 1, 1, 3, v); } else put(x, y, v);
      });
    },
  };

  function paint(i, v, turn) {
    const x = (i % cols) * cell; const y = Math.floor(i / cols) * cell;
    ctx.clearRect(x, y, cell, cell);
    const r = (xray ? 0.32 : SIZES[v]) * cell;
    ctx.beginPath();
    ctx.ellipse(x + cell / 2, y + cell / 2, Math.max(0.3, r * turn), r, 0, 0, Math.PI * 2);
    if (xray) { ctx.strokeStyle = ['#c3c6c6', '#8f9393', '#5e6162', '#2c2e2e', '#000000', '#f0512a'][v]; ctx.lineWidth = cell * (v ? 0.18 : 0.08); ctx.stroke(); } else { ctx.fillStyle = COLOURS[v]; ctx.fill(); }
  }
  const all = () => { for (let i = 0; i < goal.length; i += 1) { shown[i] = goal[i]; start[i] = 0; paint(i, shown[i], 1); } };

  function run() {
    const now = performance.now();
    running = false;
    for (let i = 0; i < goal.length; i += 1) {
      if (!start[i]) continue;
      running = true;
      const t = (now - start[i]) / FLIP;
      if (t <= 0) continue;
      if (t >= 1) { shown[i] = goal[i]; start[i] = 0; paint(i, goal[i], 1); } else paint(i, t < 0.5 ? shown[i] : goal[i], Math.abs(1 - 2 * t));
    }
    if (running) requestAnimationFrame(run);
  }

  function show(what) {
    if (what) showing = what;
    if (!goal) return;
    // A disc still turning settles on where it was going before it turns again.
    for (let i = 0; i < goal.length; i += 1) if (start[i]) { if (performance.now() > start[i]) shown[i] = goal[i]; start[i] = 0; }
    goal.fill(0);
    DRAW[showing]();
    if (still.matches) return all();
    const now = performance.now();
    for (let i = 0; i < goal.length; i += 1) if (goal[i] !== shown[i]) start[i] = now + (i % cols) * (SWEEP / cols) + Math.random() * 70; else paint(i, shown[i], 1);
    if (!running) { running = true; requestAnimationFrame(run); }
  }

  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = screen.clientWidth; const h = screen.clientHeight;
    wide = w > 620;
    const need = wide ? 128 : 61; const deep = wide ? 38 : 50;
    cell = Math.max(2, Math.floor(Math.min(w / need, h / deep) * dpr));
    cols = Math.floor((w * dpr) / cell); rows = Math.floor((h * dpr) / cell);
    canvas.width = cols * cell; canvas.height = rows * cell;
    canvas.style.width = `${canvas.width / dpr}px`; canvas.style.height = `${canvas.height / dpr}px`;
    shown = new Uint8Array(cols * rows); goal = new Uint8Array(cols * rows); start = new Float64Array(cols * rows);
    DRAW[showing]();
    all();
  }
  layout();
  let size = '';
  new ResizeObserver(() => { const s = `${screen.clientWidth} ${screen.clientHeight}`; if (size && s !== size) layout(); size = s; }).observe(screen);

  return {
    show,
    year(list) { days = list; if (showing === 'year') show(); },
    seeThrough(on) { xray = on; all(); },
  };
})();
