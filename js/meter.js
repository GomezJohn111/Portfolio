// A year of GitHub contributions for the display: the busier the day, the bigger and brighter the dot.
// GitHub only gives this calendar to signed-in apps, so it is read from a free public mirror
// that copies it from the profile page (github.com/grubersjoe/github-contributions-api).
(() => {
  const USER = 'GomezJohn111';
  const SOURCE = `https://github-contributions-api.jogruber.de/v4/${USER}?y=last`;
  const STORE = 'gh-year-1';
  const FRESH = 60 * 60 * 1000; // the mirror itself refreshes once an hour
  const total = document.querySelector('.total');
  const plural = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'contribution' : 'contributions'}`;

  function show(days) {
    Board.year(days);
    total.textContent = `${plural(days.reduce((sum, d) => sum + d.count, 0))} in the last year.`;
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

  load();
  setInterval(() => { if (!document.hidden) load(); }, FRESH);
})();
