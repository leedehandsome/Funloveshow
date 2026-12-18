# funloveshow

A React + TypeScript application hosted on Cloudflare Workers, using Supabase Auth and PostgreSQL.

## Before deployment

This is a production-oriented starter, but it is not ready to accept real bookings until you configure the secrets, verify email sending, and apply the database migration.

1. Create a Supabase project (or use the existing one after backing it up).
2. Run `supabase-schema.sql` in the Supabase SQL Editor.
3. In Supabase Auth settings, set the Site URL and allowed redirect URLs to your real website domain.
4. Set frontend build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project URL and publishable/anon key.
5. Set the same `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `wrangler.toml`.
6. Set Worker secrets:
   - `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY`
   - `npx wrangler secret put RESEND_API_KEY`
7. Configure a verified sender domain in Resend and change the `from` address in `functions/worker.ts`.
8. Set `ADMIN_EMAIL` to the administrator's email. The current default is `leedehandsome@gmail.com`.
9. Install and build: `npm install`, `npm run build`.
10. Deploy: `npx wrangler deploy`.

## Important security work before public launch

- The SQL migration removes direct user updates and supplies a narrowly scoped `report_payment` RPC. Review it before launch and test with separate ordinary-user and admin accounts.
- Replace the example admin email check with a dedicated server-side admin role table and verify admin membership by user ID; enable MFA.
- Add rate limiting, CAPTCHA/abuse protection, audit logs and email verification enforcement.
- Add payment instructions only after privately confirming the applicable bank or wallet details.
- The currency selector uses the browser's supported ISO currency list and a public indicative USD exchange-rate feed. It does not mean every currency can be received as a payment. USD remains the accounting base.
- The Resend sender domain must be verified. Email is not sent until configured.
- User verification codes are single-use and expire after seven days. The code hash is stored in the database; plaintext is sent only to the admin notification email.
- The current admin dashboard checks the configured admin email for UI visibility; server routes also check that email. For stronger security, use a dedicated admin role table and MFA.

## Services

Consultation and Wife of the Week are separate request types. Prices are USD base prices:
- Consultation: $1,000
- Wife of the Week: $100 / 1 day, $250 / 3 days, $500 / 7 days, $5,000 / 1 month.

Payment methods shown: bank transfer, Dogecoin and BNB Smart Chain (BEP-20). Payments are manually checked by the administrator. The website does not itself transfer or collect money.
