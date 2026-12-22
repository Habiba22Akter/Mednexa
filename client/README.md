# Mednexa Client

The client is a Next.js App Router application for the Mednexa specialist-care platform. A shared sticky navbar and shared footer appear on every route, including not-found pages. The footer includes the brand, healthcare disclaimer, quick links, social network links with the modern X mark, and copyright. The navbar pairs the Mednexa name with a teal HeartPulse icon, links to Home, Find Specialists, Clinics & Departments, How It Works, and AI Health Assistant, and shows Login and Register buttons when signed out. When signed in, it shows the user's avatar, name, role and verification badge, with a dropdown for role-specific dashboard and appointments/schedule options, profile settings, specialist/department links, and sign out. Dashboard, appointments/schedule, and profile pages are marked as coming soon until implemented. Login and registration support email/password and Google OAuth through the server; session JWTs are stored in HttpOnly cookies. Toast notifications include a close button.

## Local setup

```powershell
cd client
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). By default, `.env.local` points the local frontend at the deployed API (`https://server-mocha-seven-g96ecy9hf6.vercel.app/api`). It must end in `/api`. To use a local backend instead, change it to `http://localhost:5001/api`.
After changing `.env.local` or `server/.env`, restart the corresponding dev server so it reloads the environment.
For JWT/email authentication and Google OAuth setup, follow the manual steps in [the server README](../server/README.md).

## Backend API currently available

The backend uses the official MongoDB Node.js driver and follows a model, service, controller, and route structure for the doctors search API. The client API base URL is `http://localhost:5001/api`; the health check is `GET /v1/health`, and doctor search is `GET /v1/doctors`.

Example request:

```text
http://localhost:5001/api/v1/doctors?department=Cardiology&location=Dhaka&minFee=500&maxFee=1500&page=1&limit=10&sortBy=rating&sortOrder=desc
```

Supported search fields are `department`, `location`, `minFee`, `maxFee`, `page`, `limit` (1-100), `sortBy` (`name`, `consultationFee`, or `rating`), and `sortOrder` (`asc` or `desc`). The response includes matching doctors and pagination metadata. Doctor records must be present in the MongoDB `doctors` collection.

Read [the server README](../server/README.md) for backend setup, MongoDB configuration, and the complete query contract.

## Pages and next phases

- `/` — Home and platform overview.
- `/doctors` — Search the doctors API by department, location, and fee range.
- `/clinics-departments` — Browse supported department categories; clinic listings await provider data.
- `/how-it-works` — Overview of the planned discovery and appointment journey.
- `/ai-health-assistant` — Assistant information and safety notice; AI responses are not implemented yet.
- `/login` and `/register` — Email/password sign-in and account creation, plus Google sign-in/account creation.

Next phases: doctor profiles and operator onboarding; role-based route protection and operator verification; availability slots and collision-safe bookings; payments; patient/operator/admin dashboards, prescriptions, and analytics; clinic listings; AI integration; tests and deployment verification.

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