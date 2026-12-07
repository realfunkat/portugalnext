(() => {
  const links = [...document.querySelectorAll('.home-guide-body .area-section-links a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const masthead = document.querySelector('.site-masthead');

  function updateCurrentSection() {
    const top = masthead.getBoundingClientRect().height + 45;
    let active = links[0];
    for (const [index, section] of sections.entries()) {
      if (section.getBoundingClientRect().top <= top) active = links[index];
    }
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  let pending = false;
  function scheduleUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; updateCurrentSection(); });
  }
  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  updateCurrentSection();
})();
