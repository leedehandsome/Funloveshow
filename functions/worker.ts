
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
  const token = req.headers
    .get("Authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) {
    throw new Error("Sign in required.");
  }

  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`
    }
  });

  if (!r.ok) {
    throw new Error("Your session is invalid. Please sign in again.");
  }

  return await r.json() as {
    id: string;
    email: string;
  };
}

async function db(
  env: Env,
  path: string,
  method = "GET",
  body?: unknown,
  prefer = ""
) {
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/${path}`,
    {
      method,
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        ...(prefer ? { Prefer: prefer } : {})
      },
      body: body === undefined
        ? undefined
        : JSON.stringify(body)
    }
  );

  const responseText = await r.text();

  if (!r.ok) {
    let detail = responseText;

    try {
      const parsed = JSON.parse(responseText);
      detail =
        parsed.message ||
        parsed.details ||
        parsed.hint ||
        parsed.error ||
        responseText;
    } catch {
      // Keep the original response text.
    }

    console.error("Supabase database error:", {
      status: r.status,
      detail
    });

    throw new Error(
      `Database operation failed (${r.status}): ${detail}`
    );
  }

  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}

async function hash(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return [...new Uint8Array(digest)]
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

const dailyPrices: Record<string, number> = {
  one_day: 100,
  three_days: 250
};

const otherPrices: Record<string, number> = {
  one_week: 500,
  one_month: 5000
};

const consultationPrices: Record<string, number> = {
  consultation: 1000
};

function makeCode() {
  return `FLS-${crypto.randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase()}`;
}

async function findCustomerBooking(
  env: Env,
  userId: string,
  identifier: string
) {
  const value = String(identifier || "").trim();

  if (!value) {
    throw new Error("Please enter your booking reference.");
  }

  // First try the public booking code.
  const byCode = await db(
    env,
    `bookings?user_id=eq.${encodeURIComponent(userId)}` +
    `&booking_code=eq.${encodeURIComponent(value)}&select=*`
  );

  if (byCode?.length) {
    return byCode[0];
  }

  // Also accept the database booking ID.
  const byId = await db(
    env,
    `bookings?id=eq.${encodeURIComponent(value)}` +
    `&user_id=eq.${encodeURIComponent(userId)}&select=*`
  );

  return byId?.[0] || null;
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
      return json(
        { error: "Method not allowed." },
        405
      );
    }

    try {
      const user = await userFor(req, env);

      let body: any;

      try {
        body = await req.json();
      } catch {
        return json(
          { error: "Invalid request data." },
          400
        );
      }

      const admin =
        user.email?.toLowerCase() ===
        env.ADMIN_EMAIL?.toLowerCase();

      // ==========================================
      // CREATE BOOKING
      // ==========================================

      if (url.pathname === "/api/create-booking") {
        const requestType = String(
          body.request_type || ""
        );

        const duration = String(
          body.duration || ""
        );

        const paymentMethod = String(
          body.payment_method || ""
        );

        if (
          !["consultation", "wife_week"].includes(requestType)
        ) {
          throw new Error("Please select a valid service.");
        }

        if (
          ![
            "bank_transfer",
            "dogecoin",
            "bnb_bep20"
          ].includes(paymentMethod)
        ) {
          throw new Error("Please select a valid payment method.");
        }

        if (body.consent !== true) {
          throw new Error(
            "Please confirm the application declaration."
          );
        }

        const fullName = String(
          body.full_name || ""
        ).trim();

        const country = String(
          body.country || ""
        ).trim();

        const tiktok = String(
          body.tiktok_username || ""
        ).trim();

        const preferredDate = String(
          body.preferred_date || ""
        ).trim();

        const message = String(
          body.message || ""
        ).trim();

        if (!fullName || !country) {
          throw new Error(
            "Please enter your full name and country."
          );
        }

        if (
          requestType === "wife_week" &&
          !tiktok
        ) {
          throw new Error(
            "Please enter your TikTok username."
          );
        }

        let price = 0;

        if (requestType === "consultation") {
          if (duration !== "consultation") {
            throw new Error(
              "Invalid consultation selection."
            );
          }

          price = consultationPrices.consultation;

        } else if (dailyPrices[duration] !== undefined) {
          price = dailyPrices[duration];

        } else if (otherPrices[duration] !== undefined) {
          price = otherPrices[duration];

        } else {
          throw new Error(
            "Please select a valid booking duration."
          );
        }

        const currency = String(
          body.currency || "USD"
        ).toUpperCase();

        const exchangeRate = Number(
          body.exchange_rate ?? 1
        );

        const displayAmount = Number(
          body.display_amount ?? price
        );

        if (
          !/^[A-Z]{3}$/.test(currency) ||
          !Number.isFinite(exchangeRate) ||
          exchangeRate <= 0 ||
          !Number.isFinite(displayAmount) ||
          displayAmount <= 0
        ) {
          throw new Error(
            "Invalid currency or payment amount."
          );
        }

        const bookingCode = makeCode();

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
            preferred_date: preferredDate || null,
            message,
            payment_method: paymentMethod,
            price_usd: price,
            currency,
            display_amount: displayAmount,
            exchange_rate: exchangeRate,
            consent: true,

            // Booking is not payment confirmation.
            status: "pending",
            payment_status: "not_paid",

            booking_code: bookingCode
          },
          "return=representation"
        );

        if (!rows || !rows.length) {
          throw new Error(
            "Booking could not be saved."
          );
        }

        return json({
          success: true,
          booking: rows[0],
          booking_code: rows[0].booking_code || bookingCode,
          message: "Your booking has been saved successfully."
        });
      }

      // ==========================================
      // BOOKING NOTIFICATION LOOKUP
      // ==========================================

      if (url.pathname === "/api/notify-booking") {
        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(body.booking_id)}` +
          `&user_id=eq.${encodeURIComponent(user.id)}&select=*`
        );

        const booking = rows?.[0];

        if (!booking) {
          throw new Error("Booking not found.");
        }

        return json({
          success: true,
          message: "Booking found.",
          booking
        });
      }

      // ==========================================
      // ADMIN BOOKING LIST
      // ==========================================

      if (url.pathname === "/api/admin-list") {
        if (!admin) {
          return json(
            { error: "Administrator access required." },
            403
          );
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

      // ==========================================
      // ADMIN ISSUES PRIVATE PAYMENT TICKET
      // ==========================================

      if (url.pathname === "/api/issue-ticket") {
        if (!admin) {
          return json(
            { error: "Administrator access required." },
            403
          );
        }

        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(body.booking_id)}&select=*`
        );

        const booking = rows?.[0];

        if (!booking) {
          throw new Error("Booking not found.");
        }

        if (booking.payment_status !== "reported") {
          throw new Error(
            "Only reported payments can be manually verified."
          );
        }

        // This action is performed by the admin
        // after manually checking the payment.
        const code = makeCode();
        const digest = await hash(code);

        await db(
          env,
          `bookings?id=eq.${encodeURIComponent(booking.id)}`,
          "PATCH",
          {
            payment_status: "ticket_issued",
            ticket_code_hash: digest,
            ticket_expires_at:
              new Date(
                Date.now() + 7 * 86400000
              ).toISOString(),
            status: "awaiting_ticket_verification"
          },
          "return=minimal"
        );

        return json({
          success: true,
          booking_id: booking.id,
          booking_code: booking.booking_code,
          ticket_code: code,
          message:
            "Payment ticket generated. Send this private code to the customer."
        });
      }

      // ==========================================
      // CUSTOMER VERIFIES PRIVATE PAYMENT TICKET
      // ==========================================

      if (url.pathname === "/api/verify-ticket") {
        const booking = await findCustomerBooking(
          env,
          user.id,
          String(body.booking_id || "")
        );

        if (!booking) {
          throw new Error("Booking not found.");
        }

        if (booking.payment_status !== "ticket_issued") {
          throw new Error(
            "This booking is not awaiting ticket verification."
          );
        }

        if (
          !booking.ticket_expires_at ||
          new Date(booking.ticket_expires_at).getTime() < Date.now()
        ) {
          throw new Error(
            "This ticket has expired. Contact the administrator."
          );
        }

        const suppliedCode = String(
          body.code || ""
        ).trim();

        if (!suppliedCode) {
          throw new Error("Please enter your ticket code.");
        }

        const suppliedHash = await hash(suppliedCode);

        if (suppliedHash !== booking.ticket_code_hash) {
          throw new Error("Ticket code is incorrect.");
        }

        await db(
          env,
          `bookings?id=eq.${encodeURIComponent(booking.id)}` +
          `&user_id=eq.${encodeURIComponent(user.id)}`,
          "PATCH",
          {
            payment_status: "completed",
            status: "paid",
            ticket_code_hash: null,
            ticket_expires_at: null,
            payment_verified_at: new Date().toISOString()
          },
          "return=minimal"
        );

        return json({
          success: true,
          message:
            "Ticket verified. Your payment is marked completed."
        });
      }

      // ==========================================
      // ADMIN SELECTS A PAID PARTICIPANT
      // ==========================================

      if (url.pathname === "/api/select-participant") {
        if (!admin) {
          return json(
            { error: "Administrator access required." },
            403
          );
        }

        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(body.booking_id)}&select=*`
        );

        const booking = rows?.[0];

        if (
          !booking ||
          booking.request_type !== "wife_week" ||
          booking.payment_status !== "completed"
        ) {
          throw new Error(
            "Only a paid Wife of the Week application can be selected."
          );
        }

        await db(
          env,
          `bookings?id=eq.${encodeURIComponent(booking.id)}`,
          "PATCH",
          {
            status: "selected",
            selected_at: new Date().toISOString()
          },
          "return=minimal"
        );

        return json({
          success: true,
          message: "Participant marked as selected."
        });
      }

      return json(
        { error: "Unknown API route." },
        404
      );

    } catch (e) {
      const message =
        e instanceof Error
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

      return json(
        { success: false, error: message },
        status
      );
    }
  }
};
