import { Router } from "express";

export const applicationsRouter = Router();

// GET /applications/:id/runs — list crawl runs
applicationsRouter.get("/:id/runs", (_req, res) => {
  res.status(501).json({ error: "Not implemented yet" });
});

// GET /applications/:id/test-runs — list test runs
applicationsRouter.get("/:id/test-runs", (_req, res) => {
  res.status(501).json({ error: "Not implemented yet" });
});
