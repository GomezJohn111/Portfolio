// A year of GitHub contributions as a field of dots: the busier the day, the bigger the dot.
// GitHub only gives this calendar to signed-in apps, so it is read from a free public mirror
// that copies it from the profile page (github.com/grubersjoe/github-contributions-api).
(() => {
  const USER = 'GomezJohn111';
  const SOURCE = `https://github-contributions-api.jogruber.de/v4/${USER}?y=last`;
  const STORE = 'gh-year-1';
  const FRESH = 60 * 60 * 1000; // the mirror itself refreshes once an hour
  const RADIUS = [0.09, 0.17, 0.25, 0.33, 0.42];

  const svg = document.querySelector('.year-dots');
  const total = document.querySelector('.total');
  const day = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const make = (name, attributes) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
  };
  const plural = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'contribution' : 'contributions'}`;

  function draw(days) {
    // Columns are weeks, rows are Sunday to Saturday, as on GitHub.
    const lead = new Date(days[0].date).getUTCDay();
    const weeks = Math.ceil((days.length + lead) / 7);
    svg.setAttribute('viewBox', `0 0 ${weeks} 7`);
    svg.replaceChildren(...days.map(({ date, count, level }, i) => {
      const cell = i + lead;
      const dot = make('circle', { cx: Math.floor(cell / 7) + 0.5, cy: (cell % 7) + 0.5, r: RADIUS[level] ?? RADIUS[0], class: `l${level}${i === days.length - 1 ? ' today' : ''}` });
      if (count !== undefined) {
        const title = make('title', {});
        title.textContent = `${plural(count)} on ${day.format(new Date(date))}`;
        dot.append(title);
      }
      return dot;
    }));
  }
  function show(days) {
    draw(days);
    const text = `${plural(days.reduce((sum, d) => sum + d.count, 0))} in the last year`;
    total.textContent = text;
    svg.setAttribute('aria-label', `Contribution calendar: ${text}`);
  }
  function blank() {
    draw(Array.from({ length: 365 }, (_, i) => ({ date: new Date(Date.now() - (364 - i) * 864e5).toISOString().slice(0, 10), level: 0 })));
  }

  const read = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } };
  const keep = (days) => { try { localStorage.setItem(STORE, JSON.stringify({ at: Date.now(), days })); } catch { /* private mode */ } };

  async function load() {
    const saved = read();
    if (saved) show(saved.days);
    if (saved && Date.now() - saved.at < FRESH) return;
    try {
      const answer = await fetch(SOURCE);
      if (!answer.ok) throw new Error(answer.status);
      const { contributions } = await answer.json();
      const today = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      const days = contributions.filter((d) => d.date <= today).sort((a, b) => a.date.localeCompare(b.date));
      if (!days.length) throw new Error('empty');
      keep(days);
      show(days);
    } catch {
      if (!saved) total.textContent = 'The calendar isn’t loading right now. See my profile instead.';
    }
  }

  blank();
  load();
  setInterval(() => { if (!document.hidden) load(); }, FRESH);
})();
