(() => {
  const root = document.querySelector('[data-guides-library]');
  if (!root) return;
  const rows = [...root.querySelectorAll('[data-guide-entry]')];
  const toolbar = root.querySelector('[data-guides-toolbar]');
  const search = root.querySelector('[data-guides-search]');
  const buttons = [...root.querySelectorAll('[data-guide-filter]')];
  const more = root.querySelector('[data-guides-more]');
  const count = root.querySelector('[data-guides-count]');
  const empty = root.querySelector('[data-guides-empty]');
  const size = 12;
  let category = 'all', limit = size;
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss').trim();
  const index = new Map(rows.map(row => [row, normalize(row.textContent)]));
  function render() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const matches = rows.filter(row => (category === 'all' || row.dataset.guideTopics.split(' ').includes(category)) && terms.every(term => index.get(row).includes(term)));
    const visible = new Set(matches.slice(0, limit));
    rows.forEach(row => row.hidden = !visible.has(row));
    count.textContent = root.dataset.guidesCountFormat.replace('{visible}', visible.size).replace('{total}', matches.length);
    more.hidden = limit >= matches.length;
    empty.hidden = matches.length > 0;
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.guideFilter;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    limit = size;
    render();
  }));
  search.addEventListener('input', () => { limit = size; render(); });
  more.addEventListener('click', () => { limit += size; render(); });
  toolbar.hidden = false;
  count.hidden = false;
  render();
})();
