// Service sections moved from Private advisory. Keep bookmarked links usable.
function openMovedService() {
  const serviceAnchors = ["#property-brief", "#visit", "#people", "#ownership"];
  if (serviceAnchors.includes(window.location.hash)) {
    window.location.replace("/our-services/" + window.location.search + window.location.hash);
  }
}
window.addEventListener("hashchange", openMovedService);
openMovedService();
