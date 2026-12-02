// Mark the destination of direct links and browser back/forward navigation.
const rail = document.querySelector(".site-rail");
if (rail) {
  const desktop = window.matchMedia("(min-width: 56rem)");
  const links = [...rail.querySelectorAll("a")];
  const pageSelection = links.filter(link => link.getAttribute("aria-current") === "page");

  function updateLocation() {
    for (const link of links) link.removeAttribute("aria-current");
    const match = location.hash && links.find(link =>
      link.pathname === location.pathname && link.hash === location.hash);
    if (match) {
      match.setAttribute("aria-current", "location");
      const disclosure = match.closest(".rail-section")?.querySelector("details");
      if (disclosure) disclosure.open = true;
    } else {
      for (const link of pageSelection) link.setAttribute("aria-current", "page");
    }
    if (!desktop.matches) return;
    const selected = match || pageSelection[0];
    if (!selected || !selected.getClientRects().length) return;
    const bounds = rail.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.bottom > bounds.bottom) rail.scrollTop += item.bottom - bounds.bottom + 16;
    else if (item.top < bounds.top) rail.scrollTop += item.top - bounds.top - 16;
  }
  window.addEventListener("hashchange", updateLocation);
  window.addEventListener("pageshow", updateLocation);
  desktop.addEventListener("change", updateLocation);
  updateLocation();
}
