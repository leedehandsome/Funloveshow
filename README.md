# Love Show — complete booking website files

This folder contains the website files to upload to the root of the `funloveshow` GitHub repository.

## Included features
- Existing Love Show design and colours retained.
- Private consultation: USD $1,000.
- Wife of the Week: 1 day $100; 3 days $250; 7 days $500; 1 month $5,000.
- Country selector covering the ISO country list.
- Payment choices: bank transfer, Dogecoin (DOGE), and BNB Smart Chain (BEP-20).
- No customer email-address field.
- Booking details and intended USD price saved to Supabase.
- After a successful save, the visitor's device opens an email draft addressed to `leedehandsome@gmail.com`.
- The visitor must review and press Send. The website does not send the email automatically and does not collect payment.

## Before uploading
1. Open `app.js`.
2. Replace `PASTE_YOUR_EXISTING_SUPABASE_PROJECT_URL_HERE` with the Project URL from your existing Supabase project.
3. Replace `PASTE_YOUR_EXISTING_SUPABASE_PUBLISHABLE_KEY_HERE` with the existing publishable/anon key.
4. Use only the publishable/anon key. Never put a `service_role` key in `app.js` or GitHub.

## Supabase setup
1. Open your existing Supabase project → SQL Editor.
2. Paste all of `supabase-schema.sql` and run it once.
3. This updates the existing `appointments` table so customer email is optional and adds country and payment method columns.
4. The existing public insert policy is retained/created. Do not add a public read policy.

## GitHub upload
Upload these four files to the root of your existing repository, replacing the old versions:
- `index.html`
- `styles.css`
- `app.js`
- `supabase-schema.sql`

Keep your existing `wrangler.jsonc` file in the repository. Do not delete it.

## Test
After Cloudflare finishes deploying:
1. Open the live website.
2. Submit a test request using your own details.
3. Confirm a row appears in Supabase → Table Editor → appointments.
4. Confirm the device opens an email draft to `leedehandsome@gmail.com` with the selected service, country, payment method and exact USD price.
5. Press Send in the email app to deliver the request.

## Important notes
- The email draft opens only after Supabase confirms the booking was saved. If the visitor has no email app configured, they may need to choose/install an email app or copy the booking details another way.
- `mailto:` does not guarantee that an email is sent. The visitor must press Send.
- Bank transfer availability and crypto transfer networks vary by provider and country. You will send the relevant account/wallet details privately after reviewing each request.
- Do not ask customers to transfer crypto until you have supplied and verified the correct wallet address and network.
- This is a booking request system, not a payment processor. It does not verify or collect payments.
