# Mednexa Server

Express and TypeScript API for the Mednexa healthcare platform. MongoDB access uses the official `mongodb` Node.js driver.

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
MONGODB_URI=mongodb+srv://...
PORT=5001
CLIENT_URL=https://client-five-black-11.vercel.app,http://localhost:3000
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_CALLBACK_URL=https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/auth/google/callback
JWT_SECRET=at-least-32-random-bytes
```

Generate a session secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Manual Google setup:

1. In Google Cloud Console, configure the OAuth consent screen and add your account as a test user if the app remains in Testing.
2. Create an OAuth 2.0 client with application type **Web application**.
3. Add `https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/auth/google/callback` as an authorized redirect URI. Add `http://localhost:5001/api/v1/auth/google/callback` too only if testing Google OAuth against a local API.
4. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `server/.env`.
5. Generate `JWT_SECRET` using the command above, then restart the API.

Keep the client secret and JWT secret only in `server/.env`; never commit them or expose the Google client secret through `NEXT_PUBLIC_*`.

In MongoDB Atlas, create a database user and allow the development machine in Network Access. Set `MONGODB_URI` to a valid complete Atlas connection string, or leave it empty to use the existing Atlas host with `DB_USERNAME` and `DB_PASSWORD` (do not enter a partial/placeholder URI). The client `.env.local` uses the deployed API by default. Start only the client with `npm run dev` from `client` when using the deployed API. Start the server locally only when switching `NEXT_PUBLIC_API_URL` to `http://localhost:5001/api`. The first successful account operation creates the `users` collection and its unique email/Google ID indexes.

## Vercel environment setup

Set these variables in the **server Vercel project** for Production (and Preview if used), then redeploy the server. Keep both origins in `CLIENT_URL` to allow the local client to call the deployed API:

- `CLIENT_URL=https://client-five-black-11.vercel.app,http://localhost:3000`.
- `MONGODB_URI` to the complete Atlas connection string, or use `DB_USERNAME` and `DB_PASSWORD`.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`.
- `GOOGLE_CALLBACK_URL=https://server-mocha-seven-g96ecy9hf6.vercel.app/api/v1/auth/google/callback`.

In the **client Vercel project**, set `NEXT_PUBLIC_API_URL=https://server-mocha-seven-g96ecy9hf6.vercel.app/api` for Production and redeploy the client. The `/api` suffix is required because the Express app mounts its routes under `/api/v1`. The local `.env.local` now uses this same deployed API URL so you do not need to switch it when moving between localhost and the live client.

## Available endpoints

- `GET /api/v1/health` returns API health and a timestamp.
- `GET /api/v1/doctors` searches the `doctors` collection.
- `POST /api/v1/auth/register` creates an email/password account and sets a JWT session cookie.
- `POST /api/v1/auth/login` verifies an email/password account and sets a JWT session cookie.
- `POST /api/v1/auth/google` starts Google OAuth (`mode=login` or `mode=register`; registration accepts `role=patient` or `role=operator`) and returns the provider authorization URL.
- `GET /api/v1/auth/google/callback` verifies Google's response, creates or updates the Google account in `users`, and sets a signed HttpOnly session cookie.
- `GET /api/v1/auth/me` returns the current session user, if any.
- `POST /api/v1/auth/logout` clears the session cookie.

Registration requires a name, valid email, password with at least 6 characters including uppercase and lowercase letters, and optional patient/operator role and profile image URL. Passwords are validated and hashed with bcrypt before storage. Newly registered operator accounts have `operatorStatus: "pending"` until an admin verification feature is added. Authentication uses a 7-day JWT in an HttpOnly, SameSite cookie. Credential endpoints require the configured frontend Origin and are rate-limited. OAuth start requires the configured frontend Origin and uses a short-lived HttpOnly state cookie to validate the callback; Google accounts must have a verified email. A verified Google email can link to an existing account; repeated Google sign-ins keep the account's existing role.

For production, use HTTPS and a strong random `JWT_SECRET` (at least 32 bytes). If the frontend and API are on separate hosts, configure `CLIENT_URL` as the exact frontend origin and the OAuth callback as the exact backend URL in Google Cloud Console. The API enables credentialed CORS only for that origin.

Doctor search supports `department` and `location` (case-insensitive partial matching), `minFee`, `maxFee`, `page`, `limit` (1-100), `sortBy` (`name`, `consultationFee`, or `rating`), and `sortOrder` (`asc` or `desc`). Invalid query values return a JSON 400 response. Results include `data` and pagination metadata.

Example:

```text
http://localhost:5001/api/v1/doctors?department=Cardiology&location=Dhaka&minFee=500&maxFee=1500&page=1&limit=10&sortBy=rating&sortOrder=desc
```

The doctor and authentication data layers are organized as model → service → controller → route. `CLIENT_URL` accepts a comma-separated allowlist of exact frontend origins; its first origin is where Google sign-in redirects after callback. Cross-origin API requests allow credentials only for configured origins.

## Commands

```powershell
npm run dev
npm run typecheck
npm run build
```

## Next phases

1. Connect the client specialist search page and add representative doctor records.
2. Add doctor profile management and admin verification.
3. Add email/password authentication and role-based API authorization for protected routes.
4. Add slot availability, collision-safe bookings, and appointment lifecycle management.
5. Integrate sandbox payments and transaction records.
6. Build role dashboards, prescriptions, and aggregation analytics.
7. Add AI assistant and remaining patient-facing pages.
8. Add API tests and deploy the client/server with production environment settings.
