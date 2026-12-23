# Mednexa Client

The client is a Next.js App Router application for the Mednexa healthcare-discovery portfolio project. A shared sticky navbar and footer appear on every route. The home page includes an animated specialist/city search, MongoDB-backed top-rated verified specialists, six interactive department cards, a four-step workflow, and clearly labeled fictional metrics and feedback. The doctors catalogue supports live text, department, and area filters, fee sorting, and booking links for available listings. About and Contact pages avoid claiming real provider partnerships or emergency services; contact submissions are saved as support tickets. Authenticated users can manage profile details and upload an avatar through the server-side ImgBB integration. The patient dashboard shows appointments and payment records, supports pending-booking cancellation, downloads receipts, and collects post-consultation ratings. The verified operator dashboard manages linked-specialist schedules, appointment progress, in-person payment records, and aggregated earnings/ratings. The admin dashboard reviews doctor/operator listings, manages patient/operator roles, and audits persisted Stripe/clinic payment records. License documents are not collected, SSLCommerz is not integrated, and admin role provisioning remains trusted-database-only. Patient medical history, symptom logs, prescriptions, and consultation-note attachments are not yet implemented. Online booking requires an eligible Stripe account and webhook; in-person slots are paid at the clinic. Sample specialist listings and appointment availability can be seeded locally.

The navbar shows Login/Register when signed out and the user's avatar, name, role, and verification badge when signed in. Its theme toggle persists the light/dark preference in browser storage. Patients can save verified specialists from the directory and manage them at `/dashboard/patient/saved-specialists`. Paid appointment receipts download as PDF invoices. Registration offers User (Patient) or Doctor / Operator; Admin is not a public role choice. Login and registration support email/password and Google OAuth through the server; session JWTs are stored in HttpOnly cookies. Passwords must be at least 6 characters and include an uppercase and lowercase letter. Toast notifications include a close button.

## Local setup

```powershell
cd client
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The local `.env.local` should point to `http://localhost:5001/api`; it must end in `/api`. To intentionally use the deployed API, comment the local value and uncomment `https://server-mocha-seven-g96ecy9hf6.vercel.app/api` in `.env.local`.
After changing `.env.local` or `server/.env`, restart the corresponding dev server so it reloads the environment.
For MongoDB, Google OAuth, ImgBB, SMTP, sample listing data, and Stripe setup, follow [the server README](../server/README.md). Never place server secrets in a `NEXT_PUBLIC_*` variable.

## Backend API currently available

The backend uses the official MongoDB Node.js driver and a model/service/controller/route structure. The client API base URL is `http://localhost:5001/api`; the main endpoints include `GET /v1/health`, `GET /v1/doctors`, `GET /v1/doctors/featured`, `GET /v1/availability?doctorId=...`, patient appointment/feedback routes, operator schedule/queue/analytics routes, and `POST /v1/support/tickets`.

Example request:

```text
http://localhost:5001/api/v1/doctors?department=Cardiology&location=Dhaka&minFee=500&maxFee=1500&page=1&limit=10&sortBy=rating&sortOrder=desc
```

Supported search fields are `department`, `location`, `minFee`, `maxFee`, `page`, `limit` (1-100), `sortBy` (`name`, `consultationFee`, or `rating`), and `sortOrder` (`asc` or `desc`). The response includes matching doctors and pagination metadata. Doctor records must be present in the MongoDB `doctors` collection.

Read [the server README](../server/README.md) for backend setup, MongoDB configuration, and the complete query contract.

## Pages and next phases

- `/` — Animated search, featured verified specialists, departments, workflow, and labeled demo trust content.
- `/doctors` — Search the doctors API by department, location, and fee range; verified profiles link to booking.
- `/clinics-departments` — Browse supported department categories; clinic listings await provider data.
- `/how-it-works` — Four-step discovery, slot selection, payment, and consultation workflow.
- `/about` — Platform mission/vision and explicit demo disclosures; no real team or partner claims.
- `/contact` — Ticket form, MongoDB storage, configured SMTP notification, demo map, and emergency-care notice.
- `/profile` — Authenticated name, phone, bio, and ImgBB avatar management.
- `/dashboard/patient` — Authenticated patient appointments, cancellation of pending bookings, payment history, and Stripe receipts.
- `/dashboard/operator` — Verified and securely linked operator schedule management and analytics.
- `/dashboard/operator/queue` — Patient queue, attendance/progress, in-person payment recording, appointment-specific patient context, saved prescriptions, and downloadable consultation notes.
- `/dashboard/admin` — Admin-only provider/listing review, patient/operator role management, global analytics, and persisted transaction audit.
- `/appointments`, `/appointments/book`, `/appointments/payment` — Patient appointment list, slot booking, and payment status.
- `/ai-health-assistant` — Assistant information and safety notice; AI responses are not implemented yet.
- `/login` and `/register` — Email/password sign-in and account creation, plus Google sign-in/account creation.

Remaining phases: secure private license-document uploads/review; consent-based medical history, symptoms, prescriptions, and consultation notes; configure eligible Stripe/SMTP/ImgBB accounts; replace fictional demo data with verified content; AI integration; API tests and deployment verification.

## Validation

```powershell
npm run lint
```

## Rendering

Cache Components are enabled. The homepage caches its copyright year so prerendering does not depend on the current time.

## Next.js scaffold reference

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.




<!-- …or create a new repository on the command line
echo "# Mednexa" >> README.md
git init
git add README.md
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/Habiba22Akter/Mednexa.git
git push -u origin main
…or push an existing repository from the command line
git remote add origin https://github.com/Habiba22Akter/Mednexa.git
git branch -M main
git push -u origin main -->
