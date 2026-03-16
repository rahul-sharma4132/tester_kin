import { pool } from "../db/client.js";
import type {
  Job,
  JobContext,
  JobStatus,
  UrlCrawlerAgent,
  PageObjectsAgent,
} from "./types.js";

export interface SupervisorDeps {
  urlCrawler: UrlCrawlerAgent;
  pageObjects: PageObjectsAgent;
}

export class Supervisor {
  constructor(private readonly deps: SupervisorDeps) {}

  async startJob(applicationId: string, seedUrls: string[]): Promise<Job> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        `
          INSERT INTO job (application_id, status, current_step, started_at)
          VALUES ($1, 'pending', NULL, now())
          RETURNING id, application_id, status, current_step, error_message, started_at, finished_at, created_at
        `,
        [applicationId],
      );

      const row = result.rows[0];
      const job: Job = {
        id: row.id,
        applicationId: row.application_id,
        status: row.status as JobStatus,
        currentStep: row.current_step,
        errorMessage: row.error_message,
        startedAt: row.started_at,
        finishedAt: row.finished_at,
        createdAt: row.created_at,
      };

      await client.query("COMMIT");

      const ctx: JobContext = { job, applicationId, seedUrls };
      await this.runPipeline(ctx);

      return ctx.job;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async runPipeline(ctx: JobContext): Promise<void> {
    try {
      await this.transition(ctx, "crawling", "url_crawler");
      await this.deps.urlCrawler.run(ctx);

      await this.transition(ctx, "page_objects", "page_objects");
      await this.deps.pageObjects.run(ctx);

      await this.transition(ctx, "completed", null);
    } catch (err) {
      await this.fail(ctx, err);
    }
  }

  private async transition(
    ctx: JobContext,
    nextStatus: JobStatus,
    step: string | null,
  ): Promise<void> {
    const result = await pool.query(
      `
        UPDATE job
        SET status = $2,
            current_step = $3,
            started_at = COALESCE(started_at, now()),
            finished_at = CASE WHEN $2 = 'completed' OR $2 = 'failed' THEN now() ELSE finished_at END
        WHERE id = $1
        RETURNING id, application_id, status, current_step, error_message, started_at, finished_at, created_at
      `,
      [ctx.job.id, nextStatus, step],
    );

    const row = result.rows[0];
    ctx.job = {
      id: row.id,
      applicationId: row.application_id,
      status: row.status as JobStatus,
      currentStep: row.current_step,
      errorMessage: row.error_message,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      createdAt: row.created_at,
    };
  }

  private async fail(ctx: JobContext, error: unknown): Promise<void> {
    const message =
      error instanceof Error ? error.message : "Unknown error in job pipeline";

    const result = await pool.query(
      `
        UPDATE job
        SET status = 'failed',
            current_step = 'failed',
            error_message = $2,
            finished_at = now()
        WHERE id = $1
        RETURNING id, application_id, status, current_step, error_message, started_at, finished_at, created_at
      `,
      [ctx.job.id, message],
    );

    const row = result.rows[0];
    ctx.job = {
      id: row.id,
      applicationId: row.application_id,
      status: row.status as JobStatus,
      currentStep: row.current_step,
      errorMessage: row.error_message,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      createdAt: row.created_at,
    };
  }
}
