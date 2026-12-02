function selectSectionTopic() {
  for (const link of document.querySelectorAll('[data-section-links] a[href^="#"]')) {
    if (location.hash && link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', selectSectionTopic);
selectSectionTopic();
