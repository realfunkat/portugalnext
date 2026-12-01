const mobileMenu = document.querySelector(".mobile-nav");
if (mobileMenu) {
  const toggle = mobileMenu.querySelector("summary");
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenu.open) {
      mobileMenu.open = false;
      toggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (mobileMenu.open && (!mobileMenu.contains(event.target) || event.target.closest("a"))) {
      mobileMenu.open = false;
    }
  });
}
