// Former overview sections now live in individual guides.
function openBookmarkedGuide() {
  const marker = document.getElementById(location.hash.slice(1));
  if (!marker?.dataset.guideBookmark) return;
  const destination = new URL(marker.dataset.guideBookmark, location.origin);
  destination.search = location.search;
  location.replace(destination);
}
window.addEventListener("hashchange", openBookmarkedGuide);
openBookmarkedGuide();
