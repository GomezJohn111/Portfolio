// A flip-dot display. Every disc has a colour on show and a colour it is flipping to.
window.Board = (() => {
  document.documentElement.classList.add('js'); // the display now shows the name, so the plain heading steps back
  const OFF = 0; const GREY = 1; const WHITE = 2; const ORANGE = 3; const RED = 4;
  const COLOURS = ['#1c1c1c', '#5c5f5f', '#f7f7f7', '#f0512a', '#d71921'];
  const FLIP = 190; // ms for one disc to turn over
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 5 x 7 letters. Each character is one row of five discs, written in base 32.
  const FONT = {
    A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e',
    J: '11111he', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih',
    S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllrh', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv',
    0: 'ehjlphe', 1: '4c4444e', 2: 'eh168gv', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
    '?': 'eh16404', '+': '044v440', ' ': '0000000',
  };

  const canvas = document.querySelector('.board');
  const ctx = canvas.getContext('2d');
  const sections = [...document.querySelectorAll('.scene')];
  const names = sections.map((s) => s.dataset.scene);
  const data = {};    // what each scene should show, set from the other scripts
  let cols; let rows; let cell; let dpr; let left; let wide; let unit; let edge; let xray = false;
  let shown; let goal; let start; let warmFrom; let warmTo; let buffers; let atlas;
  let busyUntil = 0; let running = false; let wave = null;

  // ---- Drawing into a scene ----
  const width = (text, sx) => (text.length * 6 - 1) * sx;
  function put(buffer, x, y, colour) {
    if (x >= 0 && x < cols && y >= 0 && y < rows) buffer[y * cols + x] = colour;
  }
  function box(buffer, x, y, w, h, colour) {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) put(buffer, x + i, y + j, colour);
  }
  function write(buffer, text, x, y, sx, sy, colour = WHITE) {
    [...text].forEach((letter, n) => {
      const glyph = [...(FONT[letter] || FONT[' '])].map((c) => parseInt(c, 32));
      const on = (i, j) => i >= 0 && i < 5 && j >= 0 && j < 7 && (glyph[j] >> (4 - i)) & 1;
      const ink = Array.isArray(colour) ? colour[n] : colour;
      for (let j = 0; j < 7; j += 1) for (let i = 0; i < 5; i += 1) {
        if (!on(i, j)) continue;
        for (let b = 0; b < sy; b += 1) for (let a = 0; a < sx; a += 1) {
          // Big letters lose the disc on each outer corner, so they read as rounded.
          if (sx > 2) {
            const h = a === 0 ? -1 : a === sx - 1 ? 1 : 0;
            const v = b === 0 ? -1 : b === sy - 1 ? 1 : 0;
            if (h && v && !on(i + h, j) && !on(i, j + v) && !on(i + h, j + v)) continue;
          }
          put(buffer, x + (n * 6 + i) * sx + a, y + j * sy + b, ink);
        }
      }
    });
  }
  function light(buffer, cx, cy, r) {
    for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) if (Math.hypot(x, y) <= r + 0.3) put(buffer, cx + x, cy + y, RED);
  }
  // A word as large as the window allows, sitting on the bottom edge.
  // "|" breaks the line on tall screens. A closing "*" adds a round red light.
  function poster(buffer, area, text, colour) {
    let across = unit;
    if (text.endsWith('*')) {
      if (wide) across -= 28;
      text = text.slice(0, -1);
      if (wide) light(buffer, edge + unit - 13, area.bottom - Math.min(24, area.h >> 1), Math.min(11, (area.h >> 1) - 1));
      else light(buffer, edge + 6, area.top + 8, 6);
    }
    const lines = wide ? [text.replaceAll('|', ' ')] : text.split('|');
    const sx = Math.max(1, Math.min(...lines.map((l) => Math.floor(across / width(l, 1))), Math.floor(area.h / (7 * lines.length + lines.length - 1))));
    const gap = sx + 1;
    const sy = Math.max(1, Math.min(Math.floor((area.h - gap * (lines.length - 1)) / (7 * lines.length)), Math.round(sx * 1.5)));
    let y = area.bottom - lines.length * 7 * sy - (lines.length - 1) * gap;
    lines.forEach((line) => { write(buffer, line, edge, y, sx, sy, colour); y += 7 * sy + gap; });
  }

  const SCENES = {
    name(buffer, area) {
      if (wide) {
        // "JOHN ANDRE" at double size is exactly as wide as "GOMEZ" at quadruple size.
        const [a, b] = [[3, 6], [3, 5], [2, 5], [2, 4], [2, 3]].find(([p, q]) => 7 * (p + q) + 4 <= area.h) || [1, 3];
        write(buffer, 'JOHN ANDRE', edge, area.bottom - 7 * (a + b) - 4, 2, a);
        write(buffer, 'GOMEZ', edge, area.bottom - 7 * b, 4, b);
      } else {
        const sy = Math.max(1, Math.min(4, Math.floor((area.h - 6) / 21)));
        ['JOHN', 'ANDRE', 'GOMEZ'].forEach((line, i) => write(buffer, line, edge, area.bottom - (3 - i) * 7 * sy - (2 - i) * 3, 2, sy));
      }
    },
    work(buffer, area) {
      if (data.work !== 'site') return poster(buffer, area, data.work || '');
      // This site, on this site.
      const h = Math.min(area.h, wide ? 48 : 52); const top = area.bottom - h;
      box(buffer, edge, top, unit, 1, GREY); box(buffer, edge, area.bottom - 1, unit, 1, GREY);
      box(buffer, edge, top, 1, h, GREY); box(buffer, edge + unit - 1, top, 1, h, GREY);
      [RED, GREY, GREY].forEach((c, i) => put(buffer, edge + 3 + i * 2, top + 3, c));
      box(buffer, edge + unit / 2 - 8, top + 3, 16, 1, GREY);
      box(buffer, edge + unit - 7, top + 3, 4, 1, ORANGE);
      if (wide) {
        const x = edge + Math.floor((unit - 59) / 2); const y = top + Math.max(6, Math.floor((h - 23) / 2));
        write(buffer, 'JOHN ANDRE', x, y, 1, 1); write(buffer, 'GOMEZ', x, y + 9, 2, 2);
      } else ['JOHN', 'ANDRE', 'GOMEZ'].forEach((line, i) => write(buffer, line, edge + 14, top + Math.max(6, Math.floor((h - 25) / 2)) + i * 9, 1, 1));
    },
    experience(buffer, area) { poster(buffer, area, data.experience || ''); },
    contact(buffer, area) {
      poster(buffer, area, 'SAY|HI');
      if (data.contact) for (let i = 0; i < buffer.length; i += 1) buffer[i] = buffer[i] ? OFF : ORANGE;
    },
    activity(buffer, area) {
      const { counts, total, failed } = data.activity || {};
      if (failed) return poster(buffer, area, 'NO|DATA', GREY);
      const size = wide && area.h > 40 ? 3 : 2;
      const most = Math.max(1, ...(counts || [0]));
      const space = area.h - 7 * size - 3;
      const w = wide ? 3 : 1; const least = wide ? 3 : 2;
      const per = Math.ceil(most / Math.max(2, Math.floor(space / least)));
      // Quiet months get taller blocks, so the chart always fills its window.
      const step = Math.max(least, Math.min(wide ? 8 : 5, Math.floor(space / Math.ceil(most / per))));
      data.activityPer = per;
      if (total !== undefined) write(buffer, String(total), edge, area.top + 1, size, size);
      for (let day = 0; day < 30; day += 1) {
        const x = edge + day * (w + 1);
        const n = counts ? Math.ceil(counts[day] / per) : 0;
        if (!n) box(buffer, x, area.bottom - 1, w, 1, GREY);
        for (let k = 0; k < n; k += 1) box(buffer, x, area.bottom - (k + 1) * step + 1, w, step - 1, day === 29 ? RED : WHITE);
      }
    },
    typing(buffer, area) {
      const t = data.typing;
      if (!t) return poster(buffer, area, 'TYPE');
      if (t.done) return poster(buffer, area, wide ? `${t.done} WPM` : t.done);
      const sx = Math.max(1, Math.min(wide ? 4 : 3, Math.floor(unit / width(t.word, 1)), Math.floor((area.h - 3) / 7)));
      const sy = Math.max(1, Math.min(Math.floor((area.h - 3) / 7), Math.round(sx * 1.5)));
      const ink = [...t.word].map((letter, i) => (i >= t.typed.length ? GREY : t.typed[i] === letter ? WHITE : RED));
      write(buffer, t.word.toUpperCase(), edge, area.bottom - 3 - 7 * sy, sx, sy, ink);
      box(buffer, edge + t.typed.length * 6 * sx, area.bottom - 1, 5 * sx, 1, ORANGE);
    },
  };

  function draw(i) {
    const buffer = buffers[i];
    buffer.fill(OFF);
    const top = Math.ceil(80 / cell);
    const bottom = Math.max(top + 9, Math.floor(sections[i].querySelector('.window').offsetHeight / cell) - 2);
    SCENES[names[i]](buffer, { top, bottom, h: bottom - top });
  }

  // ---- Turning discs over ----
  function makeAtlas() {
    // One row per colour, one column per stage of the turn.
    const size = Math.round(cell * dpr);
    atlas = document.createElement('canvas');
    atlas.width = size * 6; atlas.height = size * COLOURS.length;
    const a = atlas.getContext('2d');
    COLOURS.forEach((colour, c) => {
      for (let f = 0; f < 6; f += 1) {
        a.save();
        a.translate((f + 0.5) * size, (c + 0.5) * size);
        a.rotate(-Math.PI / 4);
        a.scale(Math.max(0.12, f / 5), 1);
        a.beginPath(); a.arc(0, 0, size * (xray ? 0.34 : 0.41), 0, 7);
        if (xray) { a.strokeStyle = c ? colour : '#4a4c4c'; a.lineWidth = Math.max(1, size * (c ? 0.2 : 0.08)); a.stroke(); } else { a.fillStyle = colour; a.fill(); }
        a.restore();
      }
    });
  }
  function paint(i, colour, openness) {
    const size = atlas.width / 6;
    const x = Math.round(((i % cols) * cell + left) * dpr);
    const y = Math.floor(i / cols) * size;
    ctx.clearRect(x, y, size, size);
    ctx.drawImage(atlas, Math.round(openness * 5) * size, colour * size, size, size, x, y, size, size);
  }
  function owners() {
    const list = new Int16Array(rows);
    const edges = sections.map((s) => s.getBoundingClientRect().bottom);
    for (let y = 0; y < rows; y += 1) {
      const middle = (y + 0.5) * cell;
      const found = edges.findIndex((b) => b > middle);
      list[y] = found < 0 ? sections.length - 1 : found;
    }
    return list;
  }
  let owner; let stale = true;
  function frame(now) {
    if (stale) { owner = owners(); stale = false; }
    let moving = false;
    for (let y = 0; y < rows; y += 1) {
      const scene = buffers[owner[y]];
      for (let x = 0; x < cols; x += 1) {
        const i = y * cols + x;
        const want = warmTo[i] > now && warmFrom[i] <= now ? (scene[i] === ORANGE ? OFF : ORANGE) : scene[i];
        if (want !== goal[i]) {
          goal[i] = want;
          const spread = wave ? Math.hypot(x - wave.x, y - wave.y) * wave.speed : Math.random() * 90;
          if (!start[i]) start[i] = still || warmTo[i] > now ? now : now + spread;
        }
        if (!start[i]) continue;
        const p = still ? 1 : (now - start[i]) / FLIP;
        if (p >= 1 || (p < 0 && goal[i] === shown[i])) { shown[i] = goal[i]; start[i] = 0; paint(i, shown[i], 1); continue; }
        moving = true;
        if (p >= 0) paint(i, p < 0.5 ? shown[i] : goal[i], Math.abs(Math.cos(Math.PI * p)));
      }
    }
    wave = null;
    if (moving || now < busyUntil) requestAnimationFrame(frame); else running = false;
  }
  function wake() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  // ---- Size ----
  const coarse = matchMedia('(pointer: coarse)').matches;
  let seen = {};
  function layout() {
    // Phones hide their address bar while scrolling: draw enough rows for both heights.
    const w = document.documentElement.clientWidth; const h = innerHeight + (coarse ? 120 : 0);
    dpr = Math.min(devicePixelRatio || 1, 2);
    wide = w > h * 1.05;
    unit = wide ? 118 : 58;
    const plate = document.querySelector('.hero-plate').offsetHeight;
    seen = { w, h: innerHeight, plate };
    const ideal = wide ? Math.min(w / 124, (innerHeight - plate - 80) / 50) : w / 62;
    cell = Math.max(4, Math.floor(ideal * dpr) / dpr);
    cols = Math.ceil(w / cell); if (cols % 2) cols += 1;
    rows = Math.ceil(h / cell);
    left = Math.round((w - cols * cell) / 2 * dpr) / dpr;
    edge = Math.floor((cols - unit) / 2);
    document.documentElement.style.setProperty('--edge', `${Math.max(16, left + edge * cell)}px`);
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    const n = cols * rows;
    shown = new Uint8Array(n); goal = new Uint8Array(n); start = new Float64Array(n);
    warmFrom = new Float64Array(n); warmTo = new Float64Array(n);
    buffers = sections.map(() => new Uint8Array(n));
    makeAtlas();
    for (let i = 0; i < n; i += 1) paint(i, OFF, 1);
    sections.forEach((_, i) => draw(i));
    stale = true;
    wave = { x: 0, y: rows, speed: 7 };
    wake();
  }

  // ---- Touch: discs near the pointer turn to their orange side, then fall back ----
  const spot = (e) => ({ x: (e.clientX - left) / cell, y: e.clientY / cell });
  let last = null;
  function warm(cx, cy, radius, from, hold) {
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(rows - 1, cy + radius); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - radius)); x <= Math.min(cols - 1, cx + radius); x += 1) {
        const far = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (far > radius) continue;
        const i = y * cols + x;
        warmFrom[i] = from(far); warmTo[i] = warmFrom[i] + hold(far);
        busyUntil = Math.max(busyUntil, warmTo[i] + FLIP + 60);
      }
    }
    wake();
  }
  if (!still) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const to = spot(e); const now = performance.now();
      const steps = last ? Math.min(12, Math.ceil(Math.hypot(to.x - last.x, to.y - last.y) / 2)) : 1;
      for (let s = 1; s <= steps; s += 1) {
        const k = s / steps;
        warm(last ? last.x + (to.x - last.x) * k : to.x, last ? last.y + (to.y - last.y) * k : to.y, wide ? 2.2 : 1.8, () => now, () => 260 + Math.random() * 420);
      }
      last = to;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { last = null; });
    addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.window')) return;
      const at = spot(e); const now = performance.now();
      warm(at.x, at.y, wide ? 34 : 26, (far) => now + far * 15, () => 170);
    });
  }

  let pending;
  addEventListener('resize', () => {
    if (coarse && document.documentElement.clientWidth === seen.w && Math.abs(innerHeight - seen.h) <= 120) return;
    clearTimeout(pending); pending = setTimeout(layout, 120);
  });
  addEventListener('scroll', () => { stale = true; wake(); }, { passive: true });
  layout();
  // When a plate grows (new text, a font arriving), its window shrinks: redraw to fit.
  const watcher = new ResizeObserver((changes) => {
    if (wide && Math.abs(document.querySelector('.hero-plate').offsetHeight - seen.plate) > 4) return layout();
    changes.forEach((change) => draw(sections.indexOf(change.target.parentElement)));
    stale = true;
    wake();
  });
  sections.forEach((section) => watcher.observe(section.querySelector('.window')));

  return {
    // Give a scene something new to show. Pass the pointer event to flip outwards from it.
    show(name, value, event) {
      data[name] = value;
      draw(names.indexOf(name));
      if (event?.clientX) wave = { ...spot(event), speed: 5 };
      stale = true;
      wake();
      return data[`${name}Per`];
    },
    seeThrough(on) {
      xray = on;
      makeAtlas();
      for (let i = 0; i < shown.length; i += 1) paint(i, shown[i], 1);
    },
  };
})();
