const comparison = document.getElementById("price-comparison");

if (comparison) {
  const locationSelect = document.getElementById("comparison-area");
  const sizeInput = document.getElementById("comparison-size");
  const result = document.getElementById("comparison-result");
  const euros = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  });

  function updatePrice() {
    const total = Number(locationSelect.value) * sizeInput.valueAsNumber;
    result.textContent = sizeInput.validity.valid && Number.isFinite(total) && total > 0
      ? euros.format(total)
      : "Enter a positive floor area.";
  }

  locationSelect.addEventListener("change", updatePrice);
  sizeInput.addEventListener("input", updatePrice);
  updatePrice();
  comparison.hidden = false;
}
