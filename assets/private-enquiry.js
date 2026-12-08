const form = document.getElementById("enquiry");
const sendButton = document.getElementById("send-enquiry");
const statusLine = document.getElementById("form-status");
const sent = document.getElementById("sent");
const emailAlternative = document.getElementById("email-alternative");
const emailBase = emailAlternative.href.split("?")[0];

const enquiryOptions = new URLSearchParams(window.location.search);
const ownerOption = document.getElementById("homeowner-enquiry");
const buyerOption = document.getElementById("buyer-enquiry");
const enquiryType = document.getElementById("enquiry-type");

function updateEnquiryFields() {
  for (const group of form.querySelectorAll("[data-enquiry-fields]")) {
    const selected = group.dataset.enquiryFields === "owner" ? ownerOption : buyerOption;
    group.hidden = !selected.checked;
    group.disabled = !selected.checked;
  }
}

if (!ownerOption.checked && !buyerOption.checked) {
  if (enquiryOptions.get("interest") === "homeowners") ownerOption.checked = true;
  else if (enquiryOptions.has("residence") || enquiryOptions.has("interest")) buyerOption.checked = true;
}
if (!form.querySelector('input[name="Residence plans"]:checked')) {
  for (const option of form.querySelectorAll("[data-residence]")) {
    if (option.dataset.residence === enquiryOptions.get("residence")) option.checked = true;
  }
}
for (const option of form.querySelectorAll("[data-interest]")) {
  if (option.dataset.interest === enquiryOptions.get("interest")) option.checked = true;
}
enquiryType.addEventListener("change", updateEnquiryFields);
window.addEventListener("pageshow", updateEnquiryFields);
updateEnquiryFields();

function emailDraft() {
  const labels = {name: "Full name", email: "Email", message: "Message"};
  const answers = [];
  for (const [name, value] of new FormData(form)) {
    if (!name.startsWith("_") && String(value).trim()) {
      answers.push((labels[name] || name) + ": " + value);
    }
  }
  const subject = encodeURIComponent("Portugal Next | Private client enquiry");
  emailAlternative.href = emailBase + "?subject=" + subject + "&body=" + encodeURIComponent(answers.join("\r\n"));
}

emailAlternative.addEventListener("click", emailDraft);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sendButton.disabled || !form.reportValidity()) return;
  sendButton.disabled = true;
  form.setAttribute("aria-busy", "true");
  statusLine.textContent = "Sending your enquiry…";
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 20000);
  try {
    const endpoint = new URL(form.action);
    endpoint.pathname = "/ajax" + endpoint.pathname;
    const response = await fetch(endpoint.href, {
      method: "POST",
      headers: {Accept: "application/json"},
      body: new FormData(form),
      credentials: "omit",
      signal: request.signal
    });
    const result = await response.json();
    if (!response.ok || String(result.success) !== "true" || /needs activation/i.test(result.message || "")) {
      throw new Error("Submission was not confirmed");
    }
    form.reset();
    form.hidden = true;
    sent.hidden = false;
    sent.focus();
  } catch {
    statusLine.textContent = "We couldn’t confirm delivery. Your details are still here. Use “Email the advisory team” above to send this enquiry through your email app, or try again.";
  } finally {
    clearTimeout(timeout);
    sendButton.disabled = false;
    form.removeAttribute("aria-busy");
  }
});
