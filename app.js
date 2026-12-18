// Love Show booking form.
// Add your existing Supabase Project URL and publishable (anon) key below.
// Never put a Supabase service_role key in this public file.
const SUPABASE_URL = "PASTE_YOUR_EXISTING_SUPABASE_PROJECT_URL_HERE";
const SUPABASE_ANON_KEY = "PASTE_YOUR_EXISTING_SUPABASE_PUBLISHABLE_KEY_HERE";
const NOTIFICATION_EMAIL = "leedehandsome@gmail.com";

const dialog = document.querySelector("#request-dialog");
const form = document.querySelector("#request-form");
const statusLine = document.querySelector("#form-status");
const typeInput = document.querySelector("#request-type");
const durationSelect = document.querySelector("#duration-days");
const priceLabel = document.querySelector("#booking-price");
const submitButton = document.querySelector("#submit-button");
const countrySelect = document.querySelector("#country");
const prices = { 1: 100, 3: 250, 7: 500, 30: 5000 };
let currentPrice = 1000;

document.querySelector("#year").textContent = new Date().getFullYear();

// Full country list using ISO 3166-1 alpha-2 codes.
const countryCodes = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(" ");
const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
countryCodes
  .map(code => ({ code, name: displayNames.of(code) || code }))
  .sort((a, b) => a.name.localeCompare(b.name))
  .forEach(country => {
    const option = document.createElement("option");
    option.value = country.name;
    option.textContent = country.name;
    countrySelect.appendChild(option);
  });

function updatePrice() {
  currentPrice = typeInput.value === "consultation"
    ? 1000
    : prices[Number(durationSelect.value)];
  priceLabel.textContent = `$${currentPrice.toLocaleString("en-US")}`;
}

function openBooking(kind) {
  form.reset();
  statusLine.textContent = "";
  submitButton.disabled = false;
  typeInput.value = kind;
  const isShow = kind === "wife-show";
  document.querySelector("#form-title").textContent = isShow
    ? "Apply to Wife of the Week"
    : "Request a private consultation";
  document.querySelector("#tiktok-label").hidden = !isShow;
  document.querySelector("#duration-label").hidden = !isShow;
  form.elements.tiktok_username.required = isShow;
  updatePrice();
  dialog.showModal();
}

document.querySelectorAll("[data-kind]").forEach(button => {
  button.addEventListener("click", () => openBooking(button.dataset.kind));
});
durationSelect.addEventListener("change", updatePrice);
document.querySelector(".close").addEventListener("click", () => dialog.close());

function buildEmailBody(data, amount, durationDays) {
  const service = data.request_type === "consultation"
    ? "Private Consultation"
    : "Wife of the Week";
  const duration = durationDays
    ? `${durationDays === 30 ? "1 month" : `${durationDays} day${durationDays === 1 ? "" : "s"}`}`
    : "Not applicable";
  return [
    "Hello Love Show,",
    "",
    "I am submitting this booking request and would like to receive the account details to make payment.",
    "",
    "BOOKING DETAILS",
    `Name: ${data.name}`,
    `Country: ${data.country}`,
    `Service: ${service}`,
    `Duration: ${duration}`,
    `Preferred date: ${data.preferred_date}`,
    `TikTok username: ${data.tiktok_username || "Not provided"}`,
    `Payment method: ${data.payment_method}`,
    `Intended price: USD $${amount.toLocaleString("en-US")}`,
    "",
    `Message: ${data.message || "None"}`,
    "",
    "Please send me the relevant payment instructions and account details.",
    "",
    "Thank you."
  ].join("\n");
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  if (!data.consent) return;

  if (!SUPABASE_URL.startsWith("https://") ||
      SUPABASE_ANON_KEY.startsWith("PASTE_")) {
    statusLine.textContent = "The form is ready, but the Supabase Project URL and publishable key must be added to app.js first.";
    return;
  }

  const isShow = data.request_type === "wife-show";
  const durationDays = isShow ? Number(data.duration_days) : null;
  const amount = isShow ? prices[durationDays] : 1000;
  const bookingRecord = {
    request_type: data.request_type,
    name: data.name.trim(),
    email: null,
    country: data.country,
    tiktok_username: data.tiktok_username?.trim() || null,
    preferred_date: data.preferred_date || null,
    duration_days: durationDays,
    price_usd: amount,
    payment_method: data.payment_method,
    message: data.message?.trim() || null,
    consent: true
  };

  submitButton.disabled = true;
  statusLine.textContent = "Saving your booking request…";

  try {
    const response = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/appointments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(bookingRecord)
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(detail || `Database returned ${response.status}`);
    }

    const emailSubject = `Love Show booking request — ${data.name} — USD $${amount}`;
    const emailBody = buildEmailBody(data, amount, durationDays);
    const mailto = `mailto:${NOTIFICATION_EMAIL}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

    statusLine.textContent = "Your booking has been saved. Opening your email app now — please review the message and press Send.";
    window.location.href = mailto;
    form.reset();
    submitButton.disabled = false;
  } catch (error) {
    console.error("Love Show booking error:", error);
    statusLine.textContent = "We couldn't save your booking. Please check your connection and try again.";
    submitButton.disabled = false;
  }
});
