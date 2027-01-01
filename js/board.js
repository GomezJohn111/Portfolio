// One flip-dot display. Every disc knows what it shows and what it is turning to.
window.Board = (() => {
  // 0 is a disc turned away. 1 to 4 get bigger and brighter. 5 is orange.
  const COLOURS = ['#262626', '#5e6162', '#8f9393', '#c8cbcb', '#ffffff', '#f0512a'];
  // See-through mode draws rings instead, dark on the light theme and light on the dark one.
  const RINGS = { light: ['#c3c6c6', '#8f9393', '#5e6162', '#2c2e2e', '#000000', '#f0512a'], dark: ['#33363a', '#5e6162', '#8f9393', '#c8cbcb', '#ffffff', '#f0512a'] };
  const SIZES = [0.3, 0.3, 0.36, 0.41, 0.45, 0.45];
  const ON = 4; const ORANGE = 5;
  const SWEEP = 700; // ms for new content to cross the display
  const FLIP = 240; // ms for one disc to turn over
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // Little pictures, one character per disc: # white, + grey, o orange.
  const ART = {
    fish: [
      '##......########....',
      '###...############..',
      '.###.##########o###.',
      '..#################.',
      '..################..',
      '.###.#############..',
      '###...###########...',
      '##......#######.....',
    ],
    calendar: [
      '...#......#...',
      '##############',
      '##############',
      '#............#',
      '#.++.++.++.++#',
      '#............#',
      '#.++.oo.++.++#',
      '#............#',
      '#.++.++.++...#',
      '##############',
    ],
    chart: [
      '...............oo.',
      '...............oo.',
      '..........##...oo.',
      '..........##...oo.',
      '.....++...##...oo.',
      '++...++...##...oo.',
      '++...++...##...oo.',
      '##################',
    ],
  };

  // 5 x 7 letters. Each character is one row of five discs, written in base 32.
  const FONT = {
    A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e',
    J: '11111he', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih',
    S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllrh', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv',
    0: 'ehjlphe', 1: '4c4444e', 2: 'eh168gv', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
    '?': 'eh16404', '!': '4444404', '.': '000000c', '+': '044v440', ' ': '0000000',
  };

  const screen = document.querySelector('.screen');
  const canvas = screen.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  let cols; let rows; let cell; let wide; let dpr; let xray = false; let running = false;
  let shown; let goal; let start; let base; let hot; // one entry per disc
  let days = [];
  let last = null; // what set() was last asked for
  const cache = new Map();
  // Discs kept clear above and below the lettering. A page can ask for more with data-air.
  const air = Number(screen.dataset.air) || 6;

  // ---- Drawing a scene into a picture of disc values ----
  function render(spec) {
    const key = JSON.stringify(spec);
    if (cache.has(key)) return cache.get(key);
    const pic = new Uint8Array(cols * rows);
    const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < cols && y < rows) pic[y * cols + x] = v; };
    const box = (x, y, w, h, v) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) put(x + i, y + j, v); };
    if (spec.year) year(put, box); else words(spec, box);
    cache.set(key, pic);
    return pic;
  }

  function words(spec, box) {
    const lines = wide ? spec.wide : spec.narrow;
    const art = ART[spec.art];
    const margin = wide ? 5 : 2;
    const longest = Math.max(...lines.map((l) => l.length));
    const width = (n, sx, space) => n * 5 * sx + (n - 1) * space;
    const stack = (sy) => lines.length * 7 * sy + (lines.length - 1) * sy;
    const pic = art ? art.length + 3 : 0;
    // The biggest lettering that fits, as [disc width, disc height, space between letters].
    const [sx, sy, space] = [[3, 3, 3], [2, 2, 2], [2, 2, 1], [1, 2, 1], [1, 1, 1]].find(([a, b, c]) => width(longest, a, c) <= cols - margin * 2 && stack(b) + pic <= rows - air) || [1, 1, 1];
    const zoom = art && stack(sy) + art.length * 2 + 3 <= rows - air ? 2 : 1;
    const height = stack(sy) + (art ? art.length * zoom + 3 : 0);
    const top = Math.floor((rows - height) / 2);
    // Computers read from the left, phones from the middle.
    const left = (w) => (wide ? margin : Math.floor((cols - w) / 2));
    lines.forEach((line, n) => {
      const edge = left(width(line.length, sx, space));
      [...line].forEach((letter, k) => {
        const glyph = [...(FONT[letter] || FONT[' '])].map((c) => parseInt(c, 32));
        glyph.forEach((bits, j) => { for (let i = 0; i < 5; i += 1) if ((bits >> (4 - i)) & 1) box(edge + k * (5 * sx + space) + i * sx, top + n * 8 * sy + j * sy, sx, sy, ON); });
      });
    });
    art?.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') box(left(row.length * zoom) + i * zoom, top + height - (art.length - j) * zoom, zoom, zoom, { '#': ON, '+': 2, o: ORANGE }[c]); }));
  }

  function year(put, box) {
    // Columns are weeks, rows are Sunday to Saturday, as on GitHub. Phones show two half years, one above the other.
    if (!days.length) return;
    const lead = new Date(days[0].date).getUTCDay();
    const weeks = Math.ceil((days.length + lead) / 7);
    const first = wide ? 0 : Math.floor(weeks / 2); // weeks in the upper half
    const across = weeks - first;
    const step = wide ? 2 : Math.max(1, Math.floor((cols - 4) / across)); const tall = wide ? 4 : step;
    const block = 6 * tall + 1;
    const left = Math.floor((cols - (across - 1) * step - 1) / 2);
    const top = Math.floor((rows - (first ? block * 2 + 6 : block)) / 2);
    days.forEach(({ level }, i) => {
      const week = Math.floor((i + lead) / 7);
      const lower = first && week >= first;
      const x = left + (lower ? week - first : week) * step; const y = top + (lower ? block + 6 : 0) + ((i + lead) % 7) * tall;
      const today = i === days.length - 1;
      const v = today ? ORANGE : Math.min(level + 1, ON);
      // The busiest days, and today, take more than one disc where there is room.
      if (level !== 4 && !today) put(x, y, v);
      else if (wide) { box(x - 1, y, 3, 1, v); box(x, y - 1, 1, 3, v); } else box(x, y, Math.min(2, step), Math.min(2, step), v);
    });
  }

  // ---- Discs ----
  const dark = () => document.documentElement.dataset.theme === 'dark';
  function paint(i, v, turn) {
    const x = (i % cols) * cell; const y = Math.floor(i / cols) * cell;
    ctx.clearRect(x, y, cell, cell);
    const r = (xray ? 0.32 : SIZES[v]) * cell;
    ctx.beginPath();
    ctx.ellipse(x + cell / 2, y + cell / 2, Math.max(0.3, r * turn), r, 0, 0, Math.PI * 2);
    if (xray) { ctx.strokeStyle = RINGS[dark() ? 'dark' : 'light'][v]; ctx.lineWidth = cell * (v ? 0.18 : 0.08); ctx.stroke(); } else { ctx.fillStyle = COLOURS[v]; ctx.fill(); }
  }
  const repaint = () => { for (let i = 0; i < goal.length; i += 1) { shown[i] = goal[i]; start[i] = 0; paint(i, shown[i], 1); } };

  function run() {
    const now = performance.now();
    running = false;
    for (let i = 0; i < goal.length; i += 1) {
      if (hot[i]) { running = true; if (now > hot[i]) { hot[i] = 0; aim(i, base[i], 0, now); } }
      if (!start[i]) continue;
      running = true;
      const t = (now - start[i]) / FLIP;
      if (t <= 0) continue;
      if (t >= 1) { shown[i] = goal[i]; start[i] = 0; paint(i, goal[i], 1); } else paint(i, t < 0.5 ? shown[i] : goal[i], Math.abs(1 - 2 * t));
    }
    if (running) requestAnimationFrame(run);
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(run); } };

  // Turn one disc towards v, starting after `delay`.
  function aim(i, v, delay, now) {
    if (goal[i] === v) return;
    // Past halfway it already shows the old target, so it turns again from there.
    if (start[i] && now - start[i] > FLIP / 2) { shown[i] = goal[i]; start[i] = 0; }
    goal[i] = v;
    if (!start[i] && shown[i] !== v) start[i] = now + delay;
    else if (!start[i]) paint(i, v, 1);
  }

  // Show `from`, turning into `to` as `mix` goes from 0 to 1, left to right.
  // `sweep` is for new content that arrives on its own, not by scrolling.
  function set(from, to, mix, sweep = false) {
    last = [from, to, mix];
    if (!goal) return;
    const a = render(from); const b = mix > 0 ? render(to) : a;
    const now = performance.now();
    for (let i = 0; i < goal.length; i += 1) {
      const x = i % cols; const y = Math.floor(i / cols);
      const noise = ((i * 7919) % 101) / 101;
      const at = (x / cols) * 0.75 + (y / rows) * 0.15 + noise * 0.08;
      base[i] = mix > at ? b[i] : a[i];
      if (!hot[i]) aim(i, base[i], sweep ? (x / cols) * SWEEP + noise * 70 : noise * 90, now);
    }
    if (still.matches) repaint(); else wake();
  }

  // Discs under the mouse turn to their orange side, then fall back.
  function touch(e) {
    if (still.matches || e.pointerType === 'touch') return;
    const frame = canvas.getBoundingClientRect();
    const cx = ((e.clientX - frame.left) * dpr) / cell; const cy = ((e.clientY - frame.top) * dpr) / cell;
    const radius = 3;
    const now = performance.now();
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(rows - 1, cy + radius); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - radius)); x <= Math.min(cols - 1, cx + radius); x += 1) {
        const far = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (far > radius) continue;
        const i = y * cols + x;
        hot[i] = now + 350 + Math.random() * 450;
        aim(i, base[i] === ORANGE ? ON : ORANGE, far * 25, now);
      }
    }
    wake();
  }
  screen.addEventListener('pointermove', touch, { passive: true });

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const w = screen.clientWidth; const h = screen.clientHeight;
    wide = w > 620;
    const need = wide ? 128 : 88; const deep = wide ? 38 : 72;
    cell = Math.max(2, Math.floor(Math.min(w / need, h / deep) * dpr));
    cols = Math.floor((w * dpr) / cell); rows = Math.floor((h * dpr) / cell);
    canvas.width = cols * cell; canvas.height = rows * cell;
    canvas.style.width = `${canvas.width / dpr}px`; canvas.style.height = `${canvas.height / dpr}px`;
    const n = cols * rows;
    shown = new Uint8Array(n); goal = new Uint8Array(n); base = new Uint8Array(n);
    start = new Float64Array(n); hot = new Float64Array(n);
    cache.clear();
    if (last) { const a = render(last[0]); const b = render(last[1]); const pic = last[2] > 0.5 ? b : a; base.set(pic); goal.set(pic); }
    repaint();
  }
  layout();
  let size = `${screen.clientWidth} ${screen.clientHeight}`;
  new ResizeObserver(() => { const s = `${screen.clientWidth} ${screen.clientHeight}`; if (s !== size) { size = s; layout(); } }).observe(screen);

  return {
    set,
    repaint: () => repaint(),
    year(list) { days = list; cache.clear(); if (last) set(...last, true); },
    seeThrough(on) { xray = on; repaint(); },
  };
})();
