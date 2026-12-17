/* The original article already contains stable section IDs. */
(() => {
  const page = document.querySelector('.guide-prototype');
  if (!page) return;
  const contents = page.querySelector('.guide-prototype-contents');
  const links = Array.from(contents.querySelectorAll('nav a'));
  const targets = links.map(link => document.getElementById(link.hash.slice(1)));
  const mobile = window.matchMedia('(max-width:760px)');
  const syncDetails = () => { contents.open = !mobile.matches; };
  syncDetails();
  if (mobile.addEventListener) mobile.addEventListener('change', syncDetails);
  const update = () => {
    let current = -1;
    targets.forEach((heading, i) => { if (heading && heading.getBoundingClientRect().top <= 150) current = i; });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { update(); queued = false; });
  }, {passive:true});
  links.forEach(link => link.addEventListener('click', () => {
    if (mobile.matches) contents.open = false;
  }));
  update();
})();
