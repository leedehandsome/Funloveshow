
export interface Env {
  ASSETS: Fetcher;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  RESEND_API_KEY: string;
  RESEND_FROM_EMAIL: string;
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
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) throw new Error("Sign in required.");

  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`
    }
  });

  if (!r.ok) throw new Error("Your session is invalid. Please sign in again.");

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
      Prefer: prefer
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const t = await r.text();

  if (!r.ok) throw new Error(t || "Database operation failed.");

  return t ? JSON.parse(t) : null;
}

async function hash(s: string) {
  const b = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(s)
  );

  return [...new Uint8Array(b)]
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]!);
}

async function mail(env: Env, subject: string, html: string) {
  if (!env.RESEND_API_KEY) {
    throw new Error("Email service is not configured. Set RESEND_API_KEY.");
  }

  if (!env.RESEND_FROM_EMAIL) {
    throw new Error("Set RESEND_FROM_EMAIL to your verified Resend sender address.");
  }

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [env.ADMIN_EMAIL],
      subject,
      html
    })
  });

  if (!r.ok) {
    const detail = await r.text();
    console.error("Resend error:", detail);
    throw new Error("Email could not be sent. Check your Resend sender configuration.");
  }
}

const usdPrices: Record<string, number> = {
  consultation: 1000,
  one_day: 100,
  three_days: 250,
  one_week: 500,
  one_month: 5000
};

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
      return json({ error: "Method not allowed" }, 405);
    }

    try {
      const user = await userFor(req, env);
      const body = await req.json() as any;
      const admin = user.email?.toLowerCase() === env.ADMIN_EMAIL.toLowerCase();

      // NEW: Send bookings directly to the administrator's email.
      // No booking-table insert or booking-table lookup happens here.
      if (url.pathname === "/api/create-booking") {
        const requestType = String(body.request_type || "");
        const duration = String(body.duration || "");
        const paymentMethod = String(body.payment_method || "");

        if (!["consultation", "wife_week"].includes(requestType)) {
          throw new Error("Please select a valid service.");
        }

        if (!["bank_transfer", "dogecoin", "bnb_bep20"].includes(paymentMethod)) {
          throw new Error("Please select a valid payment method.");
        }

        if (requestType === "consultation" && duration !== "consultation") {
          throw new Error("Invalid consultation selection.");
        }

        if (requestType === "wife_week" &&
            !["one_day", "three_days", "one_week", "one_month"].includes(duration)) {
          throw new Error("Please select a valid Wife of the Week package.");
        }

        if (body.consent !== true) {
          throw new Error("Please confirm the application declaration.");
        }

        const fullName = String(body.full_name || "").trim();
        const country = String(body.country || "").trim();
        const tiktok = String(body.tiktok_username || "").trim();
        const preferredDate = String(body.preferred_date || "").trim();
        const message = String(body.message || "").trim();

        if (!fullName || !country) {
          throw new Error("Please enter your full name and country.");
        }

        if (requestType === "wife_week" && !tiktok) {
          throw new Error("Please enter your TikTok username.");
        }

        const price = requestType === "consultation"
          ? usdPrices.consultation
          : usdPrices[duration];

        const reference = `FLS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

        const html = `
          <h2>New funloveshow booking request</h2>
          <p><strong>Reference:</strong> ${escapeHtml(reference)}</p>
          <p><strong>Customer account:</strong> ${escapeHtml(user.email)}</p>
          <p><strong>Full name:</strong> ${escapeHtml(fullName)}</p>
          <p><strong>Country:</strong> ${escapeHtml(country)}</p>
          <p><strong>Service:</strong> ${escapeHtml(requestType)}</p>
          <p><strong>Package:</strong> ${escapeHtml(duration)}</p>
          <p><strong>Price:</strong> $${price} USD</p>
          <p><strong>Payment method:</strong> ${escapeHtml(paymentMethod)}</p>
          <p><strong>TikTok username:</strong> ${escapeHtml(tiktok || "Not provided")}</p>
          <p><strong>Preferred date:</strong> ${escapeHtml(preferredDate || "Not provided")}</p>
          <p><strong>Additional details:</strong> ${escapeHtml(message || "None")}</p>
          <hr>
          <p>Manual payment verification is required. This request does not confirm payment or selection.</p>
        `;

        await mail(
          env,
          `New funloveshow booking — ${reference}`,
          html
        );

        return json({
          success: true,
          reference,
          message: "Your booking request has been emailed successfully. The host will review it manually."
        });
      }

      // Existing notification endpoint retained for compatibility.
      if (url.pathname === "/api/notify-booking") {
        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(body.booking_id)}&user_id=eq.${user.id}&select=*`
        );

        const b = rows?.[0];

        if (!b) throw new Error("Booking not found.");

        await mail(
          env,
          `New funloveshow request — ${b.id}`,
          `<h2>New request received</h2>
          <p>Reference: ${escapeHtml(b.id)}</p>
          <p>Name: ${escapeHtml(b.full_name)}</p>
          <p>Country: ${escapeHtml(b.country)}</p>
          <p>Service: ${escapeHtml(b.request_type)}</p>
          <p>Price: ${escapeHtml(b.price_usd)} USD</p>
          <p>Payment method: ${escapeHtml(b.payment_method)}</p>`
        );

        return json({ message: "Administrator notified." });
      }

      if (url.pathname === "/api/admin-list") {
        if (!admin) return json({ error: "Administrator access required." }, 403);

        const bookings = await db(
          env,
          "bookings?select=*&order=created_at.desc&limit=200"
        );

        return json({ bookings });
      }

      if (url.pathname === "/api/issue-ticket") {
        if (!admin) return json({ error: "Administrator access required." }, 403);

        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(body.booking_id)}&select=*`
        );

        const b = rows?.[0];

        if (!b) throw new Error("Booking not found.");
        if (b.payment_status !== "reported") {
          throw new Error("Only reported payments can be manually verified.");
        }

        const code = `FLS-${crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;
        const digest = await hash(code);

        await db(
          env,
          "bookings?id=eq." + encodeURIComponent(b.id),
          "PATCH",
          {
            payment_status: "ticket_issued",
            ticket_code_hash: digest,
            ticket_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
            status: "awaiting_ticket_verification"
          },
          "return=minimal"
        );

        await mail(
          env,
          `Private payment ticket — ${b.id}`,
          `<h2>funloveshow payment ticket</h2>
          <p>Booking: ${escapeHtml(b.id)}</p>
          <p>Applicant: ${escapeHtml(b.full_name)}</p>
          <p>Amount: ${escapeHtml(b.price_usd)} USD</p>
          <p><strong>Private ticket code: ${code}</strong></p>`
        );

        return json({
          message: "Ticket generated and sent to the administrator email."
        });
      }

      if (url.pathname === "/api/verify-ticket") {
        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(body.booking_id)}&user_id=eq.${user.id}&select=*`
        );

        const b = rows?.[0];

        if (!b) throw new Error("Booking not found.");
        if (b.payment_status !== "ticket_issued") {
          throw new Error("This booking is not awaiting ticket verification.");
        }

        if (!b.ticket_expires_at ||
            new Date(b.ticket_expires_at).getTime() < Date.now()) {
          throw new Error("This ticket has expired. Contact the administrator.");
        }

        if (await hash(String(body.code || "")) !== b.ticket_code_hash) {
          throw new Error("Ticket code is incorrect.");
        }

        await db(
          env,
          `bookings?id=eq.${encodeURIComponent(b.id)}&user_id=eq.${user.id}`,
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

        return json({ message: "Ticket verified. Your payment is marked completed." });
      }

      if (url.pathname === "/api/select-participant") {
        if (!admin) return json({ error: "Administrator access required." }, 403);

        const rows = await db(
          env,
          `bookings?id=eq.${encodeURIComponent(body.booking_id)}&select=*`
        );

        const b = rows?.[0];

        if (!b || b.request_type !== "wife_week" || b.payment_status !== "completed") {
          throw new Error("Only a paid Wife of the Week application can be selected.");
        }

        await db(
          env,
          "bookings?id=eq." + encodeURIComponent(b.id),
          "PATCH",
          {
            status: "selected",
            selected_at: new Date().toISOString()
          },
          "return=minimal"
        );

        return json({ message: "Participant marked as selected." });
      }

      return json({ error: "Unknown API route." }, 404);

    } catch (e) {
      const message = e instanceof Error ? e.message : "Unexpected server error.";
      const status = message.includes("Sign in") || message.includes("session") ? 401 : 400;
      return json({ error: message }, status);
    }
  }
};
