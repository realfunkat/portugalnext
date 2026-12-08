function revealGuideLocation() {
  const id = location.hash.slice(1);
  if (!id) return;
  // Older moving-guide bookmarks now point to individual articles.
  if (location.pathname === '/planning-your-move/') {
    const formerSections = {
      calendar: '/planning-your-move/residence-and-visas/#calendar',
      advisers: '/planning-your-move/personal-tax-residency/#tax-residence',
      care: '/life-in-the-algarve/healthcare/#providers',
      visit: '/planning-your-move/moving-checklist/#arrival-planning'
    };
    if (Object.hasOwn(formerSections, id)) {
      const destination = new URL(formerSections[id], location.origin);
      destination.search = location.search;
      location.replace(destination.href);
      return;
    }
  }
  const target = document.getElementById(id);
  if (target?.matches('.home-subjects a.subject-page')) {
    const destination = new URL(target.href);
    destination.search = location.search;
    location.replace(destination.href);
    return;
  }
  const disclosure = target?.closest('details');
  if (disclosure && !disclosure.open) {
    disclosure.open = true;
    target.scrollIntoView({block: 'start'});
  }
}

window.addEventListener('hashchange', revealGuideLocation);
revealGuideLocation();
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) revealGuideLocation();
});
