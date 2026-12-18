// Love Show starter. Connect Supabase before collecting real submissions.
const SUPABASE_URL = "https://otgtlssudfurlztxknos.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_j-chcbIYSmmNMPoFNgcNdA_RMW5k_xE";

const dialog = document.querySelector("#request-dialog");
const form = document.querySelector("#request-form");
const status = document.querySelector("#form-status");
document.querySelector("#year").textContent = new Date().getFullYear();

document.querySelectorAll("[data-kind]").forEach(button => {
  button.addEventListener("click", () => {
    const kind = button.dataset.kind;
    form.reset();
    status.textContent = "";
    document.querySelector("#request-type").value = kind;
    document.querySelector("#form-title").textContent = kind === "wife-show" ? "Apply to Wife of the Week" : "Request a private consultation";
    document.querySelector("#tiktok-label").hidden = kind !== "wife-show";
    document.querySelector("#date-label").hidden = kind !== "consultation";
    dialog.showModal();
  });
});
document.querySelector(".close").addEventListener("click", () => dialog.close());

form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  if (!data.consent) return;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    status.textContent = "Your form is ready, but the website database has not been connected yet. Please do not use this as a live booking form.";
    return;
  }
  status.textContent = "Submitting…";
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/appointments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_ANON_KEY,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({
        request_type: data.request_type,
        name: data.name,
        email: data.email,
        tiktok_username: data.tiktok_username || null,
        preferred_date: data.preferred_date || null,
        message: data.message || null,
        consent: true
      })
    });
    if (!response.ok) throw new Error("Submission failed");
    status.textContent = "Thank you. Your request has been received.";
    form.reset();
  } catch (error) {
    status.textContent = "We couldn't submit your request. Please try again later.";
  }
});
