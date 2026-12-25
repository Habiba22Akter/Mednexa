# Mednexa Server

Express and TypeScript API for the Mednexa healthcare platform. MongoDB access uses the official `mongodb` Node.js driver.

## Project links

- **Live website:** [client-five-black-11.vercel.app](https://client-five-black-11.vercel.app/)
- **Live API:** [server-mocha-seven-g96ecy9hf6.vercel.app](https://server-mocha-seven-g96ecy9hf6.vercel.app/)
- **API health endpoint:** [api/v1/health](https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/health)
- **Main GitHub repository:** [Habiba22Akter/Mednexa](https://github.com/Habiba22Akter/Mednexa)
- **Client source:** [GitHub client folder](https://github.com/Habiba22Akter/Mednexa/tree/main/client)
- **Server source:** [GitHub server folder](https://github.com/Habiba22Akter/Mednexa/tree/main/server)
- **Project overview:** [root README](../README.md)
- **Client setup:** [client README](../client/README.md)

## Local setup

```powershell
cd server
npm install
```

From the `server` directory, create `server/.env` from the template:

```powershell
Copy-Item .env.example .env
```

Set your Atlas and Google OAuth values in `server/.env`:

```text
DB_USERNAME=your-atlas-username
DB_PASSWORD=your-atlas-password
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/Mednexa?retryWrites=true&w=majority
PORT=5001
CLIENT_URL=http://localhost:3000
# Deployment client origin:
# CLIENT_URL=https://client-five-black-11.vercel.app
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5001/api/v1/auth/google/callback
# Deployment OAuth callback:
# GOOGLE_CALLBACK_URL=https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/auth/google/callback
JWT_SECRET=at-least-32-random-bytes
```

Generate a session secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Manual Google setup:

1. In Google Cloud Console, configure the OAuth consent screen and add your account as a test user if the app remains in Testing.
2. Create an OAuth 2.0 client with application type **Web application**.
3. Add `http://localhost:5001/api/v1/auth/google/callback` as an authorized redirect URI for local development. Keep the deployed callback `https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/auth/google/callback` too when you need OAuth on the deployed API.
4. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `server/.env`.
5. Generate `JWT_SECRET` using the command above, then restart the API.

Keep the client secret and JWT secret only in `server/.env`; never commit them or expose the Google client secret through `NEXT_PUBLIC_*`.

In MongoDB Atlas, create a database user and allow the development machine in Network Access. Set `MONGODB_URI` to the complete Atlas connection string with `/Mednexa` after the host and before the query string. The local client `.env.local` points to `http://localhost:5001/api`; run both the server and client for local development. To use the deployed API instead, set the client URL to `https://server-mocha-seven-g96ecy9hf6.vercel.app/api`. The first successful account operation creates the `users` collection and its unique email/Google ID indexes.

Optional integrations:

- Set `IMGBB_API_KEY` in the server environment for authenticated profile-image uploads. Image files are sent from the API to ImgBB; the key is never exposed to the browser.
- Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and `SUPPORT_EMAIL` to deliver contact-ticket notifications. For Gmail, use `smtp.gmail.com`, port `465`, secure `true`, and a Google App Password (not the normal account password). Tickets are saved in MongoDB even when email is unconfigured; the client reports that notification was not sent.
- Stripe Checkout is deliberately disabled by default. Stripe's current supported-country list does not include Bangladesh; enable checkout only for an account legitimately registered in a supported country, its supported settlement currency, and a configured webhook. For sandbox testing, add Stripe test-mode `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` to the server `.env`, set `STRIPE_CURRENCY` to the test account's supported currency, then set `STRIPE_CHECKOUT_ENABLED=true`. Use the Stripe CLI to forward `checkout.session.completed`, `checkout.session.expired`, and `checkout.session.async_payment_failed` to `http://localhost:5001/api/v1/payments/webhook`; set the CLI-provided signing secret as `STRIPE_WEBHOOK_SECRET`. Never put these values in the client environment. Production needs live keys and a production webhook signing secret.

To add 18 fictional showcase specialists across six departments and several Bangladesh areas, plus 30-minute availability slots for the next 14 days, set `ALLOW_DEMO_SEED=true` in `server/.env` and run `npm run seed:demo`. The script updates its existing keyed showcase records, refuses to run in production, and marks listings/slots as sample content so they are not mistaken for real providers or appointments.

## Vercel environment setup

Deploy this monorepo as **two Vercel projects** connected to the same Git repository:

1. Create the client project with Root Directory `client`. Use the Next.js preset and default build settings.
2. Create the API project with Root Directory `server`. Use the Node.js/Express preset and default build settings. The server project URL below is already used by the client configuration; replace it if Vercel gives you a different domain.
3. In the server project's Vercel Settings → Environment Variables, add the shared server values listed below. Select Production and Preview as needed. Values are entered once per variable; Vercel applies them to the environments selected for that variable.
4. In the client project's Vercel Settings → Environment Variables, set `NEXT_PUBLIC_API_URL` to the deployed API base URL, then redeploy the client.
5. Update Google OAuth authorized origins/redirect URIs with the deployed client URL and API callback. Redeploy the API after changing its environment variables.

| Variable | Local value | Vercel value |
| --- | --- | --- |
| Client `NEXT_PUBLIC_API_URL` | `http://localhost:5001/api` | `https://server-mocha-seven-g96ecy9hf6.vercel.app/api` |
| Server `CLIENT_URL` | `http://localhost:3000` | `https://client-five-black-11.vercel.app` |
| Server `GOOGLE_CALLBACK_URL` | `http://localhost:5001/api/v1/auth/google/callback` | `https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/auth/google/callback` |

Use your actual Vercel domains if these project aliases have changed. `CLIENT_URL` may contain a comma-separated list when the API must accept more than one browser origin; include `http://localhost:3000` only if local development needs to call the deployed API. The client API base must end in `/api`, since Express routes are mounted below `/api/v1`.

Set these **shared server variables once** in the Vercel server project (do not duplicate them in client settings):

- `MONGODB_URI` (or `DB_USERNAME` and `DB_PASSWORD`), `JWT_SECRET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `IMGBB_API_KEY` if profile uploads are enabled
- SMTP variables if support-ticket email is enabled
- Stripe variables only for an eligible account and configured production webhook
- `GEMINI_API_KEY` if the assistant integration is enabled

`PORT` is local-only and is assigned by Vercel. `ALLOW_DEMO_SEED` must remain `false`; do not run the local seed script against production. `NEXT_PUBLIC_API_URL` is the only client environment variable required by this project. Do not put server secrets in the client project.

## Available endpoints

- `GET /api/v1/health` returns API health and a timestamp.
- `GET /api/v1/doctors` searches the `doctors` collection by text, specialty, location, and fee, with pagination and sorting.
- `GET /api/v1/doctors/filters` returns active department and location options for the specialist directory.
- `GET /api/v1/doctors/featured?limit=3` returns top-rated records with `isVerified: true`.
- `GET /api/v1/doctors/:id` returns a specialist profile.
- `GET /api/v1/availability?doctorId=...` returns open slots in the next 30 days.
- `POST /api/v1/auth/register` creates an email/password account and sets a JWT session cookie.
- `POST /api/v1/auth/login` verifies an email/password account and sets a JWT session cookie.
- `POST /api/v1/auth/google` starts Google OAuth (`mode=login` or `mode=register`; registration accepts `role=patient` or `role=operator`) and returns the provider authorization URL.
- `GET /api/v1/auth/google/callback` verifies Google's response, creates or updates the Google account in `users`, and sets a signed HttpOnly session cookie.
- `GET /api/v1/auth/me` returns the current session user, if any.
- `PATCH /api/v1/auth/profile` updates the signed-in user's name, phone number, and bio.
- `POST /api/v1/auth/profile/avatar` uploads a JPEG, PNG, or WebP (up to 5 MB) to ImgBB and updates the avatar URL.
- `DELETE /api/v1/auth/profile/avatar` removes the avatar URL from the signed-in user's Mednexa profile; the external ImgBB image is not deleted.
- `POST /api/v1/auth/logout` clears the session cookie.
- `POST /api/v1/support/tickets` validates and stores a support ticket, then attempts SMTP notification.
- `GET /api/v1/payments/status` reports whether Stripe checkout is enabled.
- `POST /api/v1/appointments` creates a patient-only reservation, using Stripe Checkout for online slots and pay-at-clinic status for in-person slots; it rejects confirmed time collisions and uses an atomic slot hold to prevent concurrent double bookings. It may include appointment-specific patient medical history and symptoms (up to 5,000 characters each), visible only to the linked operator queue.
- `GET /api/v1/appointments/mine` lists the signed-in patient's appointments.
- `PATCH /api/v1/appointments/mine/:appointmentId/feedback` records a one-time 1-5 rating after a consultation is completed.
- `POST /api/v1/appointments/mine/:appointmentId/cancel` cancels a patient's pending appointment after verifying/expiring its Stripe session and releasing the held slot.
- `GET /api/v1/appointments/mine/:appointmentId/receipt` downloads a PDF invoice for the owning patient after payment is confirmed. It includes appointment, doctor registration number (or notes when the profile has none), consultation fee, service fee, total, and payment confirmation.
- `GET /api/v1/saved-specialists/mine` lists the signed-in patient's saved active specialists; `POST /api/v1/saved-specialists/mine` saves `{ "doctorId": "..." }`; `DELETE /api/v1/saved-specialists/mine/:doctorId` removes one. All three routes require a patient session.
- `GET /api/v1/appointments/payment/:sessionId` returns the signed-in patient's payment state.
- `POST /api/v1/payments/webhook` verifies Stripe signatures, saves Stripe PaymentIntent IDs and paid timestamps, and confirms or releases appointment slots. Checkout returns to `/appointments/payment/success`; cancellation returns to `/appointments/payment/cancel`. `/appointments/payment/fail` displays a failed-payment result for failed or delayed payment flows.
- `GET /api/v1/operators/me` returns the verified operator's securely linked specialist profile.
- `GET /api/v1/operators/me/slots` lists the linked specialist's schedule.
- `POST /api/v1/operators/me/slots`, `PATCH /api/v1/operators/me/slots/:slotId`, and `DELETE /api/v1/operators/me/slots/:slotId` manage future availability; overlapping time ranges are rejected.
- `GET /api/v1/operators/me/appointments` returns the linked specialist's patient queue, appointment contact details, and any patient-provided context for those appointments.
- `PATCH /api/v1/operators/me/appointments/:appointmentId/attendance` marks attendance or no-show.
- `PATCH /api/v1/operators/me/appointments/:appointmentId/progress` advances a consultation from pending to in-progress to completed.
- `PATCH /api/v1/operators/me/appointments/:appointmentId/clinical-record` saves prescription text and consultation notes for an appointment owned by the operator's linked specialist profile, after the consultation starts.
- `PATCH /api/v1/operators/me/appointments/:appointmentId/payment` records an in-person payment received at the clinic.
- `GET /api/v1/operators/me/analytics` returns appointment, paid revenue by currency, and submitted patient-rating aggregates.
- `GET /api/v1/analytics/operator` returns operator-scoped MongoDB aggregation results: total revenue by currency, monthly appointment volume, and per-doctor appointment counts and average patient ratings.
- `GET /api/v1/admin/overview` returns global account/doctor/appointment counts, appointment/payment status totals, paid revenue by currency, and top specialties.
- `GET /api/v1/admin/doctors?status=pending|approved|all` lists doctor directory records for review.
- `PATCH /api/v1/admin/doctors/:doctorId` approves/unverifies a listing or suspends/reactivates its public listing.
- `GET /api/v1/admin/operators?status=pending|verified|rejected` lists operator applications.
- `PATCH /api/v1/admin/operators/:operatorId` verifies/rejects an operator and may link or reassign an approved doctor profile. Links are one-to-one: one operator per doctor listing and one listing per operator. Reassigning an operator unlinks and un-verifies the prior listing.
- `GET /api/v1/admin/users?role=patient|operator|admin|all` lists accounts without credential secrets.
- `PATCH /api/v1/admin/users/:userId/role` changes a non-admin account between patient and operator.
- `GET /api/v1/admin/transactions?page=1&limit=20` pages persisted appointment payment records (Stripe sessions and clinic-recorded payments).

Registration requires a name, valid email, password with at least 6 characters including uppercase and lowercase letters, and optional patient/operator role and profile image URL. The public role choices are User (stored as `patient`) and Doctor / Operator; Admin is never selectable during public registration. Passwords are validated and hashed with bcrypt before storage. Newly registered operator accounts have `operatorStatus: "pending"` until verified. Authentication uses a 7-day JWT in an HttpOnly, SameSite cookie. Credential endpoints require the configured frontend Origin and are rate-limited. OAuth start requires the configured frontend Origin and uses a short-lived HttpOnly state cookie to validate the callback; Google accounts must have a verified email. A verified Google email can link to an existing account; repeated Google sign-ins keep the account's existing role.

The reusable `requireAuth` and `requireRoles(...)` middleware verifies the session against the current account and supports `admin`, `operator`, and `patient` roles. Apply both guards to private API routes (`requireAuth` before `requireRoles`). The admin API requires the `admin` role; the dashboard cannot create or change admin roles. Operator dashboard access additionally requires `operatorStatus: "verified"`, a verified and active doctor profile, and a trusted `doctors.operatorId` link to that user's ObjectId. To link an existing verified operator to a doctor profile in Atlas, use the actual IDs after independently verifying both records:

```js
db.doctors.updateOne(
  { _id: ObjectId("<doctor-id>"), operatorId: { $exists: false } },
  { $set: { operatorId: ObjectId("<verified-operator-user-id>"), clinicAffiliation: "<clinic-name>" } }
)
```

Never accept the doctor or operator ID from operator-controlled request data; the API resolves the linked profile from the authenticated account. The unique sparse `operatorId` index enforces one linked operator per doctor profile and one profile per operator. Admin accounts must be assigned through trusted database access, not public registration; to promote an existing trusted account in MongoDB, run `db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })` with its real email. Keep Atlas access restricted and do not expose admin role selection to clients.

For production, use HTTPS and a strong random `JWT_SECRET` (at least 32 bytes). If the frontend and API are on separate hosts, configure `CLIENT_URL` as the exact frontend origin and the OAuth callback as the exact backend URL in Google Cloud Console. The API enables credentialed CORS only for that origin.

Doctor search supports `search`, `department`, and `location` (case-insensitive partial matching), `minFee`, `maxFee`, `page`, `limit` (1-100), `sortBy` (`name`, `consultationFee`, or `rating`), and `sortOrder` (`asc` or `desc`). Invalid query values return a JSON 400 response. Results include `data` and pagination metadata.

Example:

```text
http://localhost:5001/api/v1/doctors?department=Cardiology&location=Dhaka&minFee=500&maxFee=1500&page=1&limit=10&sortBy=rating&sortOrder=desc
```

The doctor, appointment, support-ticket, authentication, operator, and admin data layers are organized as model → service → controller → route. Availability is stored in `availability_slots`; a conditional MongoDB update reserves a slot for a single patient while online payment is pending. New managed slots store fee and mode, reject overlapping times, and use unique minute-occupancy keys to protect against concurrent overlapping creation. Legacy slots without a mode continue to use online checkout and the doctor's listed fee. In-person bookings are marked unpaid until the linked operator records payment received at the clinic; there is no integrated in-person payment processor. Patient ratings are limited to one 1-5 score after a consultation is completed; free-text health history, symptom logs, prescriptions, and consultation-note attachments are not implemented. Doctor listing suspension blocks new public discovery, availability, and booking but does not disable that user's authentication account. Doctor/operator application records do not currently collect medical-license documents; the admin UI explicitly marks documents as unavailable and does not claim credential verification. Admin transaction audit reads persisted appointment records: Stripe Checkout statuses and manually recorded clinic payments. SSLCommerz is not integrated and no SSLCommerz transactions are included. Online Stripe checkout remains disabled until a legitimately eligible account, supported currency, keys, and webhook are configured. Stripe webhook events are signature-verified before appointment state changes. `CLIENT_URL` accepts a comma-separated allowlist of exact frontend origins; its first origin is where Google sign-in redirects after callback. Cross-origin API requests allow credentials only for configured origins.

## Commands

```powershell
npm run dev
npm run seed:demo
npm run typecheck
npm run build
```

## Next phases

1. Configure private medical-document storage and add license upload/review workflows before claiming credential verification.
2. Design a consent-based patient medical-history/symptom model, prescriptions, and consultation-note attachments before enabling clinical-record access.
3. Configure an eligible Stripe account and webhook before enabling online paid checkout.
4. Configure SMTP and ImgBB production credentials and verify email/image delivery.
5. Add the admin dashboard's existing Atlas-only admin provisioning workflow to a trusted operations runbook.
6. Replace all fictional demo metrics, testimonials, providers, and availability with verified data.
7. Add automated API tests and replace remaining fictional showcase content with verified provider data.
