// Keep links to the former sections on the advisory overview working.
const residenceGuides = new Map([
  ["#primary-residence", "/private-advisory/primary-residence/"],
  ["#seasonal-residence", "/private-advisory/seasonal-retreat/"],
  ["#international-residence", "/private-advisory/international-base/"]
]);
const serviceAnchors = new Set(["#property-brief", "#visit", "#people", "#ownership"]);

function openMovedSection() {
  const { hash, search } = window.location;
  if (residenceGuides.has(hash)) {
    window.location.replace(residenceGuides.get(hash) + search);
  } else if (serviceAnchors.has(hash)) {
    window.location.replace("/our-services/" + search + hash);
  }
}

window.addEventListener("hashchange", openMovedSection);
openMovedSection();
