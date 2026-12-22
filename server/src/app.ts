import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import router from './routes/index.ts';
import { DoctorSearchValidationError } from './modules/doctors/doctors.service.ts';
import { getAllowedClientOrigins } from './config/client-origins.ts';


const app: Express = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || getAllowedClientOrigins().has(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
}));
app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
app.use(express.json({ limit: "10kb" }));
app.use('/api/v1', router);


app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.use((error: unknown, _req: Request, res: Response, _next: (error?: unknown) => void) => {
  if (typeof error === "object" && error !== null && "status" in error && error.status === 413) {
    res.status(413).json({ success: false, message: "Request payload is too large." });
    return;
  }

  if (error instanceof DoctorSearchValidationError) {
    res.status(400).json({ success: false, message: error.message });
    return;
  }

  console.error('API request failed:', error);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

export default app;