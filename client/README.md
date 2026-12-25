# Mednexa Client

The Mednexa client is a Next.js application for discovering specialists and managing healthcare appointments.

## Links

- **Live website:** [client-five-black-11.vercel.app](https://client-five-black-11.vercel.app/)
- **Live API:** [server-mocha-seven-g96ecy9hf6.vercel.app](https://server-mocha-seven-g96ecy9hf6.vercel.app/)
- **Main repository:** [Habiba22Akter/Mednexa](https://github.com/Habiba22Akter/Mednexa)
- **Client source:** [GitHub client folder](https://github.com/Habiba22Akter/Mednexa/tree/main/client)
- **Server source:** [GitHub server folder](https://github.com/Habiba22Akter/Mednexa/tree/main/server)
- **Project overview:** [root README](../README.md)
- **API documentation and setup:** [server README](../server/README.md)

## Features

- Search specialists by name, department, location, and consultation fee.
- Review doctor details and availability, then book a suitable appointment slot.
- View appointment and payment details, pay online when Stripe is configured, cancel eligible bookings, and download receipts.
- Save specialists, update profile information, and submit support requests.
- Use patient, verified operator, and administrator workspaces according to account permissions.
- Switch between light and dark themes.

## Local setup

From the repository root:

```powershell
cd client
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The local API base URL is `http://localhost:5001/api`. Start the server separately and configure its MongoDB and optional integration settings using the [server README](../server/README.md).

For Vercel, set `NEXT_PUBLIC_API_URL` to `https://server-mocha-seven-g96ecy9hf6.vercel.app/api` in the client project's environment variables. The base URL must end in `/api`.

## Authentication

Login supports email/password, Google sign-in when configured, and quick demo sign-in for patient, operator, and admin roles. Public registration offers patient and doctor/operator roles; administrator access is provisioned privately. Demo roles have restricted permissions. Session cookies are HttpOnly, and server credentials must never be placed in `NEXT_PUBLIC_*` variables.

## Useful commands

```powershell
npm run dev
npm run build
npm run lint
```
