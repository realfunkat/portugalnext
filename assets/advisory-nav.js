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

const gallery = document.getElementById("cover-gallery");
if (gallery) {
  const choices = gallery.querySelector(".cover-choices");
  const buttons = choices.querySelectorAll("button");
  const source = gallery.querySelector("source");
  const image = gallery.querySelector("img");
  const caption = gallery.querySelector("figcaption");
  choices.hidden = false;
  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      source.srcset = button.dataset.mobile;
      image.src = button.dataset.file;
      image.alt = button.dataset.alt;
      caption.textContent = button.dataset.caption;
      for (const choice of buttons) {
        choice.setAttribute("aria-pressed", String(choice === button));
      }
    });
  }
}
