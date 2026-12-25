# Mednexa

Mednexa is a healthcare discovery and appointment platform. Patients can find specialists, review doctor profiles and appointment details, book available slots, manage appointments, and track payments. Verified operators can manage their linked doctor's availability and appointment queue. Administrators can review doctor and operator listings and audit appointment payments.

## Project links

- **Live website:** [client-five-black-11.vercel.app](https://client-five-black-11.vercel.app/)
- **Live API:** [server-mocha-seven-g96ecy9hf6.vercel.app](https://server-mocha-seven-g96ecy9hf6.vercel.app/)
- **API health endpoint:** [api/v1/health](https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/health)
- **Main GitHub repository:** [Habiba22Akter/Mednexa](https://github.com/Habiba22Akter/Mednexa)
- **Client source:** [client folder](https://github.com/Habiba22Akter/Mednexa/tree/main/client)
- **Server source:** [server folder](https://github.com/Habiba22Akter/Mednexa/tree/main/server)

## Main features

- Search and filter specialists by department, location, and consultation fee.
- View doctor profiles and available appointment slots before booking.
- Manage patient appointments, payments, cancellations, receipts, and feedback.
- Manage verified doctor availability, appointment progress, and clinic payments through the operator workspace.
- Review provider listings, account roles, and transaction records through the admin workspace.
- Submit support requests and manage an account profile.

## Technology

- **Client:** Next.js, React, TypeScript, Tailwind CSS
- **API:** Node.js, Express, TypeScript
- **Database:** MongoDB Atlas
- **Integrations:** Google OAuth, Stripe Checkout (when configured), ImgBB, and SMTP
- **Deployment:** Vercel, with separate client and server projects

## Run locally

Use two terminals from the repository root.

```powershell
cd server
npm install
Copy-Item .env.example .env
npm run dev
```

Configure the server values in `server/.env`, including a MongoDB URI that contains `/Mednexa` before its query string. Then start the client in a second terminal:

```powershell
cd client
npm install
Copy-Item .env.example .env.local
npm run dev
```

The local client uses `http://localhost:5001/api`. See [client setup](client/README.md) and [server setup and deployment](server/README.md) for environment details. Never commit `.env`, `.env.local`, database credentials, OAuth secrets, or session secrets.

## Demo access

The login page provides quick demo sign-in for the patient, operator, and admin roles. Demo accounts are restricted: the demo operator cannot create appointment slots, and the demo admin cannot change roles or link specialists. Real administrator access is provisioned privately and is not listed in this public repository.
