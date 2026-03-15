import express from "express";
import { env } from "../config/env.js";
import { jobsRouter } from "./routes/jobs.js";
import { applicationsRouter } from "./routes/applications.js";

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/jobs", jobsRouter);
  app.use("/applications", applicationsRouter);

  return app;
}

export async function startServer() {
  const app = createApp();
  return new Promise<void>((resolve) => {
    app.listen(env.port, () => resolve());
  });
}
