import { env } from "./config/env.js";
import { startServer } from "./api/server.js";

startServer()
  .then(() => {
    console.log(`Server listening on http://localhost:${env.port}`);
  })
  .catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
