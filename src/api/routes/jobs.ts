import { Router } from "express";

export const jobsRouter = Router();

// POST /jobs — start job (body: applicationId, seedUrl, options)
jobsRouter.post("/", (_req, res) => {
  res.status(501).json({ error: "Not implemented yet" });
});

// GET /jobs/:jobId — job status
jobsRouter.get("/:jobId", (_req, res) => {
  res.status(501).json({ error: "Not implemented yet" });
});

// POST /jobs/:jobId/cancel
jobsRouter.post("/:jobId/cancel", (_req, res) => {
  res.status(501).json({ error: "Not implemented yet" });
});
