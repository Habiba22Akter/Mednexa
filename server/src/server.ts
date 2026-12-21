import app from './app.ts';
import { connectToMongoDB } from './config/db.ts';

const PORT = process.env.PORT || 5001;

async function startServer() {
  await connectToMongoDB();
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start server:', error);
  process.exitCode = 1;
});