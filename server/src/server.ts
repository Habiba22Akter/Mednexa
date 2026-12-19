import app from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, () => {
  console.log("-------------------------------------");
  console.log("       MEDNEXA SERVER STARTED        ");
  console.log("-------------------------------------");
  console.log(`Environment: ${env.nodeEnv}`);
  console.log(`Server URL: http://localhost:${env.port}`);
  console.log(`Health URL: http://localhost:${env.port}/api/health`);
  console.log("-------------------------------------");
});

process.on("unhandledRejection", (error) => {
  console.error("Unhandled Rejection:", error);

  server.close(() => {
    process.exit(1);
  });
});