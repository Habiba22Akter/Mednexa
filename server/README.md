# Mednexa Server

Express and TypeScript API for the Mednexa healthcare platform. MongoDB access uses the official `mongodb` Node.js driver.

## Local setup

```powershell
cd server
npm install
```

Create a `server/.env` file from `.env.example` and set your Atlas and Google OAuth values:

```text
DB_USERNAME=your-atlas-username
DB_PASSWORD=your-atlas-password
PORT=5001
CLIENT_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5001/api/v1/auth/google/callback
JWT_SECRET=at-least-32-random-bytes
```

In Google Cloud Console, create an OAuth 2.0 Web application client and add the `GOOGLE_CALLBACK_URL` value to its authorized redirect URIs. Keep the client secret and JWT secret only in `server/.env`; never commit them. In MongoDB Atlas, create a database user and allow the development machine in Network Access. Start the server with `npm run dev`; it connects to MongoDB before accepting requests.

## Available endpoints

- `GET /api/v1/health` returns API health and a timestamp.
- `GET /api/v1/doctors` searches the `doctors` collection.
- `GET /api/v1/auth/google` starts Google OAuth (`mode=login` or `mode=register`; registration accepts `role=patient` or `role=operator`).
- `GET /api/v1/auth/google/callback` verifies Google's response, creates or updates the Google account in `users`, and sets a signed HttpOnly session cookie.
- `GET /api/v1/auth/me` returns the current session user, if any.
- `POST /api/v1/auth/logout` clears the session cookie.

OAuth uses a short-lived HttpOnly state cookie to validate the callback and a 7-day HttpOnly JWT session cookie. Google accounts must have a verified email. New accounts are saved in MongoDB; repeated Google sign-ins keep the account's existing role. Email/password form submission is not implemented.

Doctor search supports `department` and `location` (case-insensitive partial matching), `minFee`, `maxFee`, `page`, `limit` (1-100), `sortBy` (`name`, `consultationFee`, or `rating`), and `sortOrder` (`asc` or `desc`). Invalid query values return a JSON 400 response. Results include `data` and pagination metadata.

Example:

```text
http://localhost:5001/api/v1/doctors?department=Cardiology&location=Dhaka&minFee=500&maxFee=1500&page=1&limit=10&sortBy=rating&sortOrder=desc
```

The doctor and authentication data layers are organized as model → service → controller → route. The client origin defaults to `http://localhost:3000`; set `CLIENT_URL` for another frontend origin. Cross-origin API requests allow credentials for the configured client origin.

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
