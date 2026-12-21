import express, { type Request, type Response } from 'express';


export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req: Request, res: Response) => {
  res.send('availability');
});

availabilityRouter.get('/events', (req: Request, res: Response) => {
  res.send('events');
});

