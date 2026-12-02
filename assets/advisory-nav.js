const siteHeader = document.querySelector(".site-masthead");

if (siteHeader) {
  const disclosures = siteHeader.querySelectorAll("[data-nav-disclosure]");
  const search = siteHeader.querySelector(".mast-search");

  search?.addEventListener("toggle", () => {
    if (search.open) search.querySelector('input[type="search"]').focus({ preventScroll: true });
  });

  function closeMenusOutside(target) {
    for (const disclosure of disclosures) {
      if (disclosure.open && !disclosure.contains(target)) disclosure.open = false;
    }
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    closeMenusOutside(link ? null : event.target);
  });

  document.addEventListener("focusin", (event) => closeMenusOutside(event.target));

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const focusedMenu = event.target instanceof Element && event.target.closest("[data-nav-disclosure][open]");
    const openMenu = focusedMenu || siteHeader.querySelector("[data-nav-disclosure][open]");
    if (openMenu) {
      event.preventDefault();
      openMenu.open = false;
      openMenu.querySelector("summary").focus({ preventScroll: true });
    }
  });

  window.matchMedia("(max-width: 70rem)").addEventListener?.("change", () => closeMenusOutside(null));
}
