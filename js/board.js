// Small flip-dot displays. Every disc has a colour on show and a colour it is flipping to.
window.Board = (() => {
  const OFF = 0; const GREY = 1; const WHITE = 2; const ORANGE = 3; const RED = 4;
  const COLOURS = ['#191919', '#5c5f5f', '#f7f7f7', '#f0512a', '#d71921'];
  const FLIP = 260; // ms for one disc to turn over
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 5 x 7 letters. Each character is one row of five discs, written in base 32.
  const FONT = {
    A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e',
    J: '11111he', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih',
    S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllrh', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv',
    0: 'ehjlphe', 1: '4c4444e', 2: 'eh168gv', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
    '?': 'eh16404', '+': '044v440', ' ': '0000000',
  };

  let xray = false;

  class Panel {
    constructor(el) {
      this.el = el;
      this.kind = el.dataset.panel;
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('aria-hidden', 'true');
      el.append(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      this.seen = false;
      this.data = {};
      new ResizeObserver(() => { if (this.el.clientWidth !== this.width || this.tall !== innerHeight) this.layout(); }).observe(el);
      // Each display turns its discs once, when it first comes into view.
      new IntersectionObserver(([entry], watcher) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        this.seen = true;
        this.refresh(true);
      }, { threshold: 0.35 }).observe(el);
    }

    layout() {
      const style = getComputedStyle(this.el);
      this.width = this.el.clientWidth;
      this.tall = innerHeight;
      const room = this.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      this.dpr = Math.min(devicePixelRatio || 1, 2);
      this.wide = room > 560;
      const [needed, rows] = SIZES[this.kind](this, room);
      this.cell = Math.max(2, Math.floor((room / needed) * this.dpr)) / this.dpr;
      // Spare width gets spare discs, with the drawing kept in the middle.
      const cols = Math.floor(room / this.cell);
      this.cols = cols; this.rows = rows; this.inset = (cols - needed) >> 1;
      this.canvas.width = Math.round(cols * this.cell * this.dpr); this.canvas.height = Math.round(rows * this.cell * this.dpr);
      this.canvas.style.width = `${cols * this.cell}px`; this.canvas.style.height = `${rows * this.cell}px`;
      const n = cols * rows;
      this.shown = new Uint8Array(n); this.goal = new Uint8Array(n); this.start = new Float64Array(n);
      this.atlas = this.sprites();
      this.refresh(false);
    }

    // Work out what every disc should show, then turn the ones that differ.
    refresh(animate) {
      if (!this.goal) return;
      this.goal.fill(OFF);
      if (this.seen || still) DRAW[this.kind](this);
      const now = performance.now();
      for (let i = 0; i < this.goal.length; i += 1) {
        if (!animate || still) { this.shown[i] = this.goal[i]; this.start[i] = 0; this.paint(i, this.shown[i], 1); } else if (this.goal[i] !== this.shown[i]) this.start[i] = now + (i % this.cols) * (700 / this.cols) + Math.random() * 60;
      }
      if (animate && !still) this.run();
    }

    run() {
      if (this.running) return;
      this.running = true;
      const frame = (now) => {
        let moving = false;
        for (let i = 0; i < this.start.length; i += 1) {
          if (!this.start[i]) continue;
          const p = (now - this.start[i]) / FLIP;
          if (p >= 1) { this.shown[i] = this.goal[i]; this.start[i] = 0; this.paint(i, this.shown[i], 1); continue; }
          moving = true;
          if (p > 0) this.paint(i, p < 0.5 ? this.shown[i] : this.goal[i], Math.abs(Math.cos(Math.PI * p)));
        }
        if (moving) requestAnimationFrame(frame); else this.running = false;
      };
      requestAnimationFrame(frame);
    }

    sprites() {
      // One row per colour, one column per stage of the turn.
      const size = Math.round(this.cell * this.dpr);
      const atlas = document.createElement('canvas');
      atlas.width = size * 6; atlas.height = size * COLOURS.length;
      const a = atlas.getContext('2d');
      COLOURS.forEach((colour, c) => {
        for (let f = 0; f < 6; f += 1) {
          a.save();
          a.translate((f + 0.5) * size, (c + 0.5) * size);
          a.rotate(-Math.PI / 4);
          a.scale(Math.max(0.12, f / 5), 1);
          a.beginPath(); a.arc(0, 0, size * (xray ? 0.34 : c ? 0.45 : 0.38), 0, 7);
          if (xray) { a.strokeStyle = c ? colour : '#4a4c4c'; a.lineWidth = Math.max(1, size * (c ? 0.2 : 0.08)); a.stroke(); } else { a.fillStyle = colour; a.fill(); }
          a.restore();
        }
      });
      return atlas;
    }

    paint(i, colour, openness) {
      const size = this.atlas.width / 6;
      const x = (i % this.cols) * size; const y = Math.floor(i / this.cols) * size;
      this.ctx.clearRect(x, y, size, size);
      this.ctx.drawImage(this.atlas, Math.round(openness * 5) * size, colour * size, size, size, x, y, size, size);
    }

    put(across, y, colour) { const x = across + this.inset; if (x >= 0 && x < this.cols && y >= 0 && y < this.rows) this.goal[y * this.cols + x] = colour; }
    box(x, y, w, h, colour) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.put(x + i, y + j, colour); }
    write(text, x, y, sx, sy, colour = WHITE) {
      [...text].forEach((letter, n) => {
        const glyph = [...(FONT[letter] || FONT[' '])].map((c) => parseInt(c, 32));
        const on = (i, j) => i >= 0 && i < 5 && j >= 0 && j < 7 && (glyph[j] >> (4 - i)) & 1;
        for (let j = 0; j < 7; j += 1) for (let i = 0; i < 5; i += 1) {
          if (!on(i, j)) continue;
          for (let b = 0; b < sy; b += 1) for (let a = 0; a < sx; a += 1) {
            // Big letters lose the disc on each outer corner, so they read as rounded.
            if (sx > 2) {
              const h = a === 0 ? -1 : a === sx - 1 ? 1 : 0;
              const v = b === 0 ? -1 : b === sy - 1 ? 1 : 0;
              if (h && v && !on(i + h, j) && !on(i, j + v) && !on(i + h, j + v)) continue;
            }
            this.put(x + (n * 6 + i) * sx + a, y + j * sy + b, colour);
          }
        }
      });
    }
  }

  // How many discs each kind of display has: [across, down]
  const SIZES = {
    name(p, room) {
      if (!p.wide) { p.stretch = 2; return [60, 50]; }
      // "JOHN ANDRE" at double size is exactly as wide as "GOMEZ" at quadruple size.
      // Short windows get squatter letters, so the bio stays in view.
      const fits = Math.floor((innerHeight - 330) / (room / 122));
      p.stretch = [[2, 4], [2, 3], [2, 2]].find(([a, b]) => 7 * (a + b) + 8 <= fits) || [1, 2];
      return [122, 7 * (p.stretch[0] + p.stretch[1]) + 8];
    },
    icon: () => [44, 28],
    activity: (p) => (p.wide ? [123, 32] : [63, 30]),
  };

  const eventsPerBlock = (p) => Math.ceil(Math.max(1, ...(p.data.counts || [0])) / Math.floor((p.rows - 3) / (p.wide ? 3 : 2)));

  const DRAW = {
    name(p) {
      if (p.wide) {
        const [a, b] = p.stretch;
        p.write('JOHN ANDRE', 2, 2, 2, a); p.write('GOMEZ', 2, 6 + 7 * a, 4, b);
      } else ['JOHN', 'ANDRE', 'GOMEZ'].forEach((line, i) => p.write(line, 1, 1 + i * 17, 2, 2));
    },
    icon(p) {
      const { icon } = p.el.dataset;
      if (icon !== 'browser') return p.write(icon, Math.round((44 - (icon.length * 6 - 1) * 3) / 2), 3, 3, 3);
      p.box(6, 3, 32, 1, WHITE); p.box(6, 24, 32, 1, WHITE); p.box(5, 4, 1, 20, WHITE); p.box(38, 4, 1, 20, WHITE);
      p.box(6, 8, 32, 1, WHITE);
      [RED, GREY, GREY].forEach((c, i) => p.box(8 + i * 3, 5, 2, 2, c));
      p.box(9, 12, 15, 2, WHITE); p.box(9, 16, 11, 1, GREY); p.box(9, 18, 13, 1, GREY); p.box(9, 21, 6, 1, ORANGE);
      p.box(27, 12, 8, 9, GREY);
    },
    activity(p) {
      const { counts, failed } = p.data;
      const floor = p.rows - 2;
      if (failed) return p.write('NO DATA', p.wide ? 2 : 1, p.wide ? 9 : 12, p.wide ? 2 : 1, p.wide ? 2 : 1, GREY);
      const w = p.wide ? 3 : 1; const least = p.wide ? 3 : 2;
      const most = Math.max(1, ...(counts || [0])); const space = floor - 1;
      const per = eventsPerBlock(p);
      // Quiet months get taller blocks, so the chart fills its display.
      const step = Math.max(least, Math.min(p.wide ? 6 : 5, Math.floor(space / Math.ceil(most / per))));
      for (let day = 0; day < 30; day += 1) {
        const x = 2 + day * (w + 1);
        const n = counts ? Math.ceil(counts[day] / per) : 0;
        if (!n) p.box(x, floor - 1, w, 1, GREY);
        for (let k = 0; k < n; k += 1) p.box(x, floor - (k + 1) * step + 1, w, step - 1, day === 29 ? RED : WHITE);
      }
    },
  };

  const panels = [...document.querySelectorAll('.panel')].map((el) => new Panel(el));
  panels.forEach((p) => p.layout());

  return {
    show(kind, data) {
      const p = panels.find((panel) => panel.kind === kind);
      p.data = data;
      p.refresh(true);
      return eventsPerBlock(p);
    },
    seeThrough(on) {
      xray = on;
      panels.forEach((p) => { p.atlas = p.sprites(); for (let i = 0; i < p.shown.length; i += 1) p.paint(i, p.shown[i], 1); });
    },
  };
})();
