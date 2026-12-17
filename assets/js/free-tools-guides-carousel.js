(() => {
  const section = document.querySelector('[aria-labelledby="ft-marketing-guides"]');
  if (!section) return;
  const track = section.querySelector('.ft-guide-track');
  const controls = section.querySelector('.ft-guide-controls');
  const previous = section.querySelector('[data-guide-prev]');
  const next = section.querySelector('[data-guide-next]');
  if (!track || !controls || !previous || !next) return;
  function update() {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
  }
  function move(direction) {
    const cards = track.children;
    if (cards.length < 2) return;
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    track.scrollBy({left: direction * step, behavior});
  }
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);
  controls.hidden = false;
  update();
})();
