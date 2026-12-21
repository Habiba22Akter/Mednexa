import express, { type Express, type Request, type Response } from 'express';

const app: Express = express();
const PORT = process.env.PORT || 5001;

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
