import app from './app.ts';
import { connectToMongoDB } from './config/db.ts';

// app.listen(5000);
const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  connectToMongoDB();
});