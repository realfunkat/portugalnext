// A subject breadcrumb opens that subject at home. Old chapter links can land
// inside country-specific details, including after Back or Forward navigation.
function revealGuideLocation() {
  const id = location.hash.slice(1);
  if (!id) return;
  const target = document.getElementById(id);
  if (target?.matches('a#where-to-live')) {
    location.replace(target.href);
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
