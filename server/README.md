# Mednexa Server

Express and TypeScript API for the Mednexa healthcare platform. MongoDB access uses the official `mongodb` Node.js driver.

## Local setup

```powershell
cd server
npm install
```

Create a `server/.env` file with the Atlas database username and password:

```text
DB_USERNAME=your-atlas-username
DB_PASSWORD=your-atlas-password
PORT=5001
CLIENT_URL=http://localhost:3000
```

In MongoDB Atlas, create a database user and allow the development machine in Network Access. Start the server with `npm run dev`; it connects to MongoDB before accepting requests.

## Available endpoints

- `GET /api/v1/health` returns API health and a timestamp.
- `GET /api/v1/doctors` searches the `doctors` collection.

Doctor search supports `department` and `location` (case-insensitive partial matching), `minFee`, `maxFee`, `page`, `limit` (1-100), `sortBy` (`name`, `consultationFee`, or `rating`), and `sortOrder` (`asc` or `desc`). Invalid query values return a JSON 400 response. Results include `data` and pagination metadata.

Example:

```text
http://localhost:5001/api/v1/doctors?department=Cardiology&location=Dhaka&minFee=500&maxFee=1500&page=1&limit=10&sortBy=rating&sortOrder=desc
```

The doctor data layer is organized as model → service → controller → route. The client origin defaults to `http://localhost:3000`; set `CLIENT_URL` for another frontend origin.

## Commands

```powershell
npm run dev
npm run typecheck
npm run build
```

## Next phases

1. Connect the client specialist search page and add representative doctor records.
2. Add doctor profile management and admin verification.
3. Implement authentication and role-based API authorization.
4. Add slot availability, collision-safe bookings, and appointment lifecycle management.
5. Integrate sandbox payments and transaction records.
6. Build role dashboards, prescriptions, and aggregation analytics.
7. Add AI assistant and remaining patient-facing pages.
8. Add API tests and deploy the client/server with production environment settings.
