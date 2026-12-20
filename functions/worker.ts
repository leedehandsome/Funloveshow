
export interface Env {
  ASSETS: Fetcher;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ADMIN_EMAIL: string;
  RESEND_API_KEY: string;
  RESEND_FROM_EMAIL: string;
}

const EMAILJS_SERVICE_ID = "service_uipkkoi";
const EMAILJS_TEMPLATE_ID = "template_ucdzebp";
const EMAILJS_PUBLIC_KEY = "gmR2WCIcV7ImtwHKB";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS"
    }
  });

async function userFor(req: Request, env: Env) {
  const token = req.headers.get("Authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) throw new Error("Sign in required.");

  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`
    }
  });

  if (!r.ok) {
    throw new Error("Your session is invalid. Please sign in again.");
  }

  return await r.json() as { id: string; email: string };
}

async function db(
  env: Env,
  path: string,
  method = "GET",
  body?: unknown,
  prefer = ""
) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const responseText = await r.text();

  if (!r.ok) {
    let detail = responseText;

    try {
      const parsed = JSON.parse(responseText);
      detail = parsed.message || parsed.details ||
        parsed.hint || parsed.error || responseText;
    } catch {}

    console.error("Supabase database error:", r.status, detail);
    throw new Error(`Database operation failed (${r.status}): ${detail}`);
  }

  if (!responseText) return null;

  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}

const prices: Record<string, number> = {
  one_day: 100,
  three_days: 250,
  one_week: 500,
  two_weeks: 2000,
  one_month: 5000
};

function makeCode() {
  return `FLS-${crypto.randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase()}`;
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]!);
}






async function emailAdminBooking(
  env: Env,
  details: Record<string, string>
) {
  if (!env.RESEND_API_KEY) {
    console.error("Resend error: RESEND_API_KEY is missing.");
    return false;
  }

  if (!env.RESEND_FROM_EMAIL) {
    console.error("Resend error: RESEND_FROM_EMAIL is missing.");
    return false;
  }

  if (!env.ADMIN_EMAIL) {
    console.error("Resend error: ADMIN_EMAIL is missing.");
    return false;
  }

  const rows = Object.entries(details).map(([key, value]) =>
    `<tr>
      <th style="text-align:left;padding:9px;border-bottom:1px solid #ddd;">
        ${escapeHtml(key.replace(/_/g, " "))}
      </th>
      <td style="padding:9px;border-bottom:1px solid #ddd;">
        ${escapeHtml(value)}
      </td>
    </tr>`
  ).join("");

  try {
    const response = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: env.RESEND_FROM_EMAIL,
          to: [env.ADMIN_EMAIL],
          subject: `New FunLoveShow booking application: ${details.full_name || "Applicant"}`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;">
              <h2>New FunLoveShow booking application</h2>

              <p>A new booking application has been submitted.</p>

              <p>
                Please check payment manually outside the website.
                Payment has not been automatically verified.
              </p>

              <table style="border-collapse:collapse;width:100%;">
                ${rows}
              </table>

              <div style="margin-top:20px;padding:16px;background:#f4f4f4;">
                <h3>Booking code</h3>
                <p style="font-size:22px;font-weight:bold;letter-spacing:1px;">
                  ${escapeHtml(details.booking_code)}
                </p>
              </div>

              <p>
                Keep this code private. Personally send it to the
                customer only after you have checked and confirmed payment.
              </p>
            </div>
          `
        })
      }
    );

    const responseText = await response.text();

    if (!response.ok) {
      console.error(
        "Resend admin booking email failed:",
        response.status,
        responseText
      );
      return false;
    }

    console.log("Resend admin booking email accepted:", responseText);
    return true;

  } catch (error) {
    console.error("Resend request failed:", error);
    return false;
  }
}

export default {
  async fetch(req: Request, env: Env) {
    if (req.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
          "Access-Control-Allow-Methods": "POST, OPTIONS"
        }
      });
    }

    const url = new URL(req.url);

    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(req);
    }

    if (req.method !== "POST") {
      return json({ error: "Method not allowed." }, 405);
    }

    try {
      const user = await userFor(req, env);
      let body: any;

      try {
        body = await req.json();
      } catch {
        return json({ error: "Invalid request data." }, 400);
      }

      const admin =
        user.email?.toLowerCase() === env.ADMIN_EMAIL?.toLowerCase();

      // CREATE APPLICATION AND STORE BOOKING CODE.
      if (url.pathname === "/api/create-booking") {
        const requestType = String(body.request_type || "");
        const duration = String(body.duration || "");
        const paymentMethod = String(body.payment_method || "");

        if (!["consultation", "wife_week", "husband_week"].includes(requestType)) {
          throw new Error("Please select a valid service.");
        }

        if (!["bank_transfer", "dogecoin", "bnb_bep20"].includes(paymentMethod)) {
          throw new Error("Please select a valid payment method.");
        }

        if (body.consent !== true) {
          throw new Error("Please confirm the application declaration.");
        }

        const fullName = String(body.full_name || "").trim();
        const country = String(body.country || "").trim();
        const tiktok = String(body.tiktok_username || "").trim();
        const customerEmail = String(body.customer_email || "").trim();

        if (!fullName || !country) {
          throw new Error("Please enter your full name and country.");
        }

        if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
          throw new Error("Please enter a valid email address.");
        }

        if (requestType === "consultation") {
          if (duration !== "consultation") {
            throw new Error("Invalid consultation selection.");
          }
        } else if (prices[duration] === undefined) {
          throw new Error("Please select a valid booking duration.");
        }

        const price = requestType === "consultation"
          ? 1000
          : prices[duration];

        const currency = String(body.currency || "USD").toUpperCase();
        const exchangeRate = Number(body.exchange_rate ?? 1);
        const displayAmount = Number(body.display_amount ?? price);

        if (
          !/^[A-Z]{3}$/.test(currency) ||
          !Number.isFinite(exchangeRate) ||
          exchangeRate <= 0 ||
          !Number.isFinite(displayAmount) ||
          displayAmount <= 0
        ) {
          throw new Error("Invalid currency or payment amount.");
        }

        const bookingCode = makeCode();
        const issuedAt = new Date().toISOString();





        
        const rows = await db(
          env,
          "bookings",
          "POST",
          {
            user_id: user.id,
            request_type: requestType,
            duration,
            full_name: fullName,
            country,
            tiktok_username: tiktok,
            preferred_date: body.preferred_date || null,
            message: String(body.message || "").trim(),
            payment_method: paymentMethod,
            price_usd: price,
            currency,
            display_amount: displayAmount,
            exchange_rate: exchangeRate,
            consent: true,
            status: "submitted",
            payment_status: "not_paid",
            booking_code: bookingCode,
            booking_code_issued_at: issuedAt,
            payment_reported_at: null
          },
          "return=representation"
        );

        if (!rows?.length) {
          throw new Error("Application could not be saved.");
        }

        const booking = rows[0];

        const emailSent = await emailAdminBooking(env, {
          full_name: fullName,
          customer_email: customerEmail,
          country,
          tiktok_username: tiktok,
          request_type: requestType,
          duration,
          preferred_date: String(body.preferred_date || ""),
          payment_method: paymentMethod,
          message: String(body.message || "").trim(),
          consent: "Confirmed",
          booking_code: bookingCode,
          selected_amount: `${displayAmount} ${currency}`
        });

        return json({
          success: true,
          booking: {
            ...booking,
            booking_code: null
          },
          email_sent: emailSent,
          message: emailSent
            ? "Your application has been submitted successfully."
            : "Your application has been saved, but the administrator email notification could not be sent."
        });
      }

      // CUSTOMER PAYMENT REPORT ROUTE.
      // Payment reporting is not part of the current manual process.
      if (url.pathname === "/api/report-payment") {
        return json({
          error: "Please wait for the administrator to verify your payment."
        }, 400);
      }

      // ADMIN: LIST ALL APPLICATIONS.
      if (url.pathname === "/api/admin-list") {
        if (!admin) {
          return json({ error: "Administrator access required." }, 403);
        }

        const bookings = await db(
          env,
          "bookings?select=*&order=created_at.desc&limit=200"
        );

        return json({
          success: true,
          bookings: bookings || []
        });
      }

      // ADMIN: MANUALLY CONFIRM PAYMENT.
      if (url.pathname === "/api/admin-confirm-payment") {
        if (!admin) {
          return json({ error: "Administrator access required." }, 403);
        }

        const bookingId = String(body.booking_id || "");

        if (!bookingId) {
          throw new Error("Application reference is required.");
        }

        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(bookingId)}&select=*`
        );

        const booking = rows?.[0];

        if (!booking) {
          throw new Error("Application not found.");
        }

        if (!booking.booking_code) {
          throw new Error("This application has no booking code. Check the application record.");
        }

        if (booking.payment_status === "completed") {
          return json({
            success: true,
            message: "Payment has already been confirmed."
          });
        }




        
        const updated = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(bookingId)}`,
          "PATCH",
          {
            payment_status: "completed",
            status: "paid",
            payment_verified_at: new Date().toISOString()
          },
          "return=representation"
        );

        if (!updated?.length) {
          throw new Error("Payment confirmation could not be completed.");
        }

        return json({
          success: true,
          message: "Payment manually confirmed. You can now send the stored booking code to the customer by email."
        });
      }

      // CUSTOMER: VERIFY AN ADMINISTRATOR-APPROVED CODE.
      if (url.pathname === "/api/verify-ticket") {
        const bookingCode = String(body.booking_code || "")
          .trim()
          .toUpperCase();

        if (!bookingCode) {
          throw new Error("Please enter your FLS booking code.");
        }

        if (!/^FLS-[A-F0-9]{12}$/.test(bookingCode)) {
          throw new Error("Invalid FLS booking code format.");
        }

        const rows = await db(
          env,
          "bookings?user_id=eq." +
          encodeURIComponent(user.id) +
          "&booking_code=eq." +
          encodeURIComponent(bookingCode) +
          "&select=id,payment_status"
        );

        const booking = rows?.[0];

        if (!booking) {
          throw new Error("Booking code not found. Check the code sent to you by the host.");
        }

        if (booking.payment_status !== "completed") {
          throw new Error("This booking code has not yet been approved by the administrator.");
        }

        return json({
          success: true,
          message: "Your booking code is valid. Your payment has been confirmed by the administrator."
        });
      }

      // ADMIN: SELECT A VERIFIED WIFE OR HUSBAND PARTICIPANT.
      if (url.pathname === "/api/select-participant") {
        if (!admin) {
          return json({ error: "Administrator access required." }, 403);
        }

        const bookingId = String(body.booking_id || "");

        if (!bookingId) {
          throw new Error("Application reference is required.");
        }

        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(bookingId)}&select=*`
        );

        const booking = rows?.[0];

        if (!booking) {
          throw new Error("Application not found.");
        }

        if (
          !["wife_week", "husband_week"].includes(booking.request_type) ||
          booking.payment_status !== "completed"
        ) {
          throw new Error(
            "Only a payment-confirmed Wife or Husband of the Week application can be selected."
          );
        }

        if (booking.status === "selected") {
          return json({
            success: true,
            message: "This participant has already been selected."
          });
        }

        await db(
          env,
          `bookings?id=eq.${encodeURIComponent(bookingId)}`,
          "PATCH",
          {
            status: "selected",
            selected_at: new Date().toISOString()
          },
          "return=minimal"
        );

        return json({
          success: true,
          message: booking.request_type === "husband_week"
            ? "Husband of the Week participant marked as selected."
            : "Wife of the Week participant marked as selected."
        });
      }

      // UNKNOWN API ROUTE.
      return json({
        error: "Unknown API route."
      }, 404);

    } catch (e) {
      const message = e instanceof Error
        ? e.message
        : "Unexpected server error.";

      console.error("Worker request error:", message);

      const status =
        message.includes("Sign in") ||
        message.toLowerCase().includes("session")
          ? 401
          : message.startsWith("Database operation failed")
            ? 500
            : 400;

      return json({
        success: false,
        error: message
      }, status);
    }
  }
};
