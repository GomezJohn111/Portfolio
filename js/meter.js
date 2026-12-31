// Live public GitHub activity, read straight from GitHub's API. No key needed.
(() => {
  const USER = 'GomezJohn111';
  const DAYS = 30; // GitHub's public feed goes back 30 days
  const STORE = 'gh-activity-1';
  const FRESH = 10 * 60 * 1000; // GitHub allows 60 keyless requests an hour, so reuse answers

  const section = document.querySelector('#activity');
  const source = section.querySelector('.source');
  const legend = section.querySelector('.legend');
  const feed = section.querySelector('.feed');

  const say = (state, text) => {
    source.dataset.state = state;
    source.querySelector('.source-text').textContent = text;
  };
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const ago = (time) => {
    const minutes = Math.round((time - Date.now()) / 60000);
    if (minutes > -60) return relative.format(minutes, 'minute');
    if (minutes > -1440) return relative.format(Math.round(minutes / 60), 'hour');
    return relative.format(Math.round(minutes / 1440), 'day');
  };

  function describe(event) {
    const repo = event.repo.toLowerCase().startsWith(`${USER.toLowerCase()}/`) ? event.repo.slice(USER.length + 1) : event.repo;
    const what = {
      PushEvent: 'Pushed to',
      CreateEvent: `Created a ${event.kind || 'branch'} in`,
      DeleteEvent: `Deleted a ${event.kind || 'branch'} in`,
      PullRequestEvent: event.action === 'opened' ? 'Opened a pull request in' : 'Updated a pull request in',
      PullRequestReviewEvent: 'Reviewed a pull request in',
      IssuesEvent: event.action === 'opened' ? 'Opened an issue in' : 'Updated an issue in',
      IssueCommentEvent: 'Commented in',
      WatchEvent: 'Starred',
      ForkEvent: 'Forked',
      ReleaseEvent: 'Published a release in',
      PublicEvent: 'Made public',
    }[event.type] || 'Was active in';
    return `${what} ${repo}`;
  }

  function render(events) {
    const today = new Date();
    const keys = Array.from({ length: DAYS }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - (DAYS - 1 - i)).toDateString());
    const counts = new Array(DAYS).fill(0);
    const recent = events.filter((event) => {
      const i = keys.indexOf(new Date(event.at).toDateString());
      if (i >= 0) counts[i] += 1;
      return i >= 0;
    });
    const per = Board.show('activity', { counts });
    const active = counts.filter(Boolean).length;
    const total = document.createElement('b');
    total.textContent = `${recent.length >= 300 ? '300+' : recent.length} public ${recent.length === 1 ? 'event' : 'events'}`;
    legend.replaceChildren(total, ` on ${active} ${active === 1 ? 'day' : 'days'}. Each block is ${per === 1 ? 'one event' : `up to ${per} events`}, and today is orange.`);

    feed.replaceChildren(...recent.slice(0, 3).map((event) => {
      const row = document.createElement('li');
      const what = document.createElement('span');
      const when = document.createElement('span');
      what.textContent = describe(event);
      when.textContent = ago(new Date(event.at));
      row.append(what, when);
      return row;
    }));
    if (!recent.length) {
      const row = document.createElement('li');
      row.textContent = 'No public activity in the last 30 days.';
      feed.append(row);
    }
  }

  const read = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } };
  const keep = (data) => { try { localStorage.setItem(STORE, JSON.stringify(data)); } catch { /* private mode */ } };

  async function download() {
    const events = [];
    for (let page = 1; page <= 3; page += 1) {
      const answer = await fetch(`https://api.github.com/users/${USER}/events/public?per_page=100&page=${page}`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!answer.ok) throw new Error(answer.status === 403 || answer.status === 429 ? 'limit' : 'down');
      const list = await answer.json();
      events.push(...list.map((e) => ({ type: e.type, repo: e.repo.name, at: e.created_at, action: e.payload?.action, kind: e.payload?.ref_type })));
      if (list.length < 100) break;
    }
    return events;
  }

  async function load() {
    const saved = read();
    if (saved && Date.now() - saved.at < FRESH) {
      render(saved.events);
      say('live', `Live from GitHub, checked ${ago(saved.at)}`);
      return;
    }
    try {
      const events = await download();
      keep({ at: Date.now(), events });
      render(events);
      say('live', 'Live from GitHub, checked just now');
    } catch (error) {
      if (saved) {
        render(saved.events);
        say('stale', `GitHub didn’t answer. Showing figures from ${ago(saved.at)}.`);
      } else {
        Board.show('activity', { failed: true });
        say('error', error.message === 'limit' ? 'GitHub’s hourly limit is used up. Try again later.' : 'GitHub didn’t answer. My profile link still works.');
      }
    }
  }

  load();
  setInterval(() => { if (!document.hidden) load(); }, FRESH);
})();
