
export interface Env {
  ASSETS: Fetcher;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ADMIN_EMAIL: string;
}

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

      // CREATE APPLICATION: NO CODE IS ISSUED HERE.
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

        if (!fullName || !country) {
          throw new Error("Please enter your full name and country.");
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
            booking_code: null,
            booking_code_issued_at: null,
            payment_reported_at: null
          },
          "return=representation"
        );

        if (!rows?.length) {
          throw new Error("Application could not be saved.");
        }

        return json({
          success: true,
          booking: rows[0],
          message: "Your application has been submitted. No booking code has been issued."
        });
      }









      
      // CUSTOMER REPORTS THAT PAYMENT HAS BEEN SENT.
      // This records a report only. It does NOT confirm receipt.
      if (url.pathname === "/api/report-payment") {
        const bookingId = String(body.booking_id || "");

        if (!bookingId) {
          throw new Error("Booking reference is required.");
        }

        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(bookingId)}` +
          `&user_id=eq.${encodeURIComponent(user.id)}&select=*`
        );

        const booking = rows?.[0];

        if (!booking) {
          throw new Error("Application not found.");
        }

        if (
          booking.payment_status !== "not_paid" ||
          booking.status !== "submitted"
        ) {
          throw new Error("Payment cannot be reported in the current application status.");
        }

        await db(
          env,
          `bookings?id=eq.${encodeURIComponent(bookingId)}` +
          `&user_id=eq.${encodeURIComponent(user.id)}`,
          "PATCH",
          {
            payment_status: "reported",
            status: "payment_reported",
            payment_reported_at: new Date().toISOString()
          },
          "return=minimal"
        );

        return json({
          success: true,
          message: "Payment report received. Your payment is not yet verified. The administrator will check receipt."
        });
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

        return json({ success: true, bookings: bookings || [] });
      }

      // ADMIN: MANUALLY CONFIRM RECEIPT AND ISSUE THE CODE.
      // This endpoint must only be used after checking the actual payment.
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

        if (booking.payment_status === "completed" && booking.booking_code) {
          return json({
            success: true,
            booking_code: booking.booking_code,
            message: "Payment was already confirmed and the booking code was already issued."
          });
        }

        if (booking.payment_status !== "reported") {
          throw new Error("The customer must report payment before you confirm it.");
        }

        const bookingCode = makeCode();

        const updated = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(bookingId)}` +
          "&payment_status=eq.reported&booking_code=is.null",
          "PATCH",
          {
            payment_status: "completed",
            status: "paid",
            payment_verified_at: new Date().toISOString(),
            booking_code: bookingCode,
            booking_code_issued_at: new Date().toISOString()
          },
          "return=representation"
        );

        if (!updated?.length) {
          throw new Error("Payment confirmation or code issuance did not complete. Refresh the admin list and check the application.");
        }

        return json({
          success: true,
          booking_code: bookingCode,
          message: "Payment manually confirmed. Booking code issued. Send this code to the customer using your approved email process."
        });
      }

      // CUSTOMER VERIFIES AN ALREADY-ISSUED CODE.
      // Code entry never changes payment status.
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
          "&select=id,payment_status,booking_code"
        );

        const booking = rows?.[0];

        if (!booking) {
          throw new Error("Booking code not found. Check the code sent to you by the host.");
        }

        if (booking.payment_status !== "completed") {
          throw new Error("This booking code has not been approved by the administrator.");
        }

        return json({
          success: true,
          message: "Your administrator-issued booking code is valid. Payment was previously confirmed by the administrator."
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
          throw new Error("Only a payment-confirmed Wife or Husband of the Week application can be selected.");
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

      return json({ error: "Unknown API route." }, 404);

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

      return json({ success: false, error: message }, status);
    }
  }
};
