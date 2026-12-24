// Mobile menu
const menu = document.querySelector('.menu');
const nav = document.getElementById('nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
});

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// Videos: load the Vimeo player only when someone presses play
document.querySelectorAll('a[data-vimeo]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const frame = document.createElement('div');
    frame.className = 'frame';
    const player = document.createElement('iframe');
    player.src = `https://player.vimeo.com/video/${link.dataset.vimeo}?autoplay=1`;
    player.title = link.dataset.title;
    player.allow = 'autoplay; fullscreen; picture-in-picture';
    player.allowFullscreen = true;
    frame.append(player);
    link.replaceWith(frame);
    player.focus();
  });
});

// Donation list: the page ships with a copy of the Google Sheet, then swaps in
// the live version if the sheet has changed. If the sheet can't be read, the copy stays.
const needs = document.querySelector('[data-sheet]');
if (needs) {
  fetch(needs.dataset.sheet)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`Sheet returned ${r.status}`))))
    .then((csv) => {
      const groups = parseNeeds(csv);
      if (groups.length < 2) return;
      const fresh = groups.map(renderNeed);
      const text = (nodes) => [...nodes].map((n) => n.textContent.replace(/\s+/g, '')).join('');
      if (text(fresh) !== text(needs.children)) needs.replaceChildren(...fresh);
    })
    .catch((err) => console.warn('Showing the saved donation list.', err));
}

// A category is a row that starts with "-", or a row with a blank row on both sides.
function parseNeeds(csv) {
  const rows = csv.split(/\r?\n/).map((line) => {
    const m = line.match(/^"((?:[^"]|"")*)"/);
    return (m ? m[1].replace(/""/g, '"') : line.split(',')[0]).trim();
  });
  const groups = [];
  rows.forEach((row, i) => {
    if (!row) return;
    if (row.startsWith('-') || (i > 0 && !rows[i - 1] && !rows[i + 1])) {
      groups.push({ title: row.replace(/^-\s*/, ''), items: [] });
    } else if (groups.length) {
      const [name, ...note] = row.split(' – ');
      groups[groups.length - 1].items.push({ name: name.replace(/,$/, ''), note: note.join(' – ') });
    }
  });
  return groups.filter((g) => g.items.length);
}

function renderNeed({ title, items }) {
  const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const section = document.createElement('section');
  section.className = 'need';
  const list = document.createElement('ul');
  items.forEach(({ name, note }) => {
    const li = el('li', name);
    if (note) li.append(el('small', note));
    list.append(li);
  });
  section.append(el('h3', title), list);
  return section;
}
