import { pool } from "../db/client.js";
import type { JobContext, UrlCrawlerAgent } from "./types.js";

interface CrawlOptions {
  maxDepth: number;
  maxUrls: number;
  sameOriginOnly: boolean;
}

const DEFAULT_OPTIONS: CrawlOptions = {
  maxDepth: 2,
  maxUrls: 100,
  sameOriginOnly: true,
};

export class UrlCrawler implements UrlCrawlerAgent {
  constructor(private readonly options: Partial<CrawlOptions> = {}) {}

  async run(ctx: JobContext): Promise<void> {
    const opts: CrawlOptions = { ...DEFAULT_OPTIONS, ...this.options };
    const seedUrls = ctx.seedUrls;

    if (!seedUrls.length) {
      return;
    }

    const visited = new Set<string>();
    const queue: Array<{ url: string; depth: number }> = [];

    for (const url of seedUrls) {
      queue.push({ url, depth: 0 });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const crawlRunResult = await client.query(
        `
          INSERT INTO crawl_run (application_id)
          VALUES ($1)
          RETURNING id
        `,
        [ctx.applicationId],
      );
      const crawlRunId: string = crawlRunResult.rows[0].id;

      let urlsDiscovered = 0;

      while (queue.length && urlsDiscovered < opts.maxUrls) {
        const { url, depth } = queue.shift()!;
        if (visited.has(url)) continue;
        visited.add(url);

        const statusCode = null;
        const contentHash = null;

        await client.query(
          `
            INSERT INTO url (application_id, url, status_code, content_hash)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT DO NOTHING
          `,
          [ctx.applicationId, url, statusCode, contentHash],
        );

        urlsDiscovered += 1;

        if (depth >= opts.maxDepth) continue;

        // HTML fetching and link extraction will be implemented later.
      }

      await client.query(
        `
          UPDATE crawl_run
          SET finished_at = now(), urls_count = $2
          WHERE id = $1
        `,
        [crawlRunId, urlsDiscovered],
      );

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

