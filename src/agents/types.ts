export type JobStatus =
  | "pending"
  | "running"
  | "crawling"
  | "page_objects"
  | "completed"
  | "failed";

export interface Job {
  id: string;
  applicationId: string;
  status: JobStatus;
  currentStep: string | null;
  errorMessage: string | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
}

export interface JobContext {
  job: Job;
  applicationId: string;
  seedUrls: string[];
}

export interface UrlCrawlerAgent {
  run(ctx: JobContext): Promise<void>;
}

export interface PageObjectsAgent {
  run(ctx: JobContext): Promise<void>;
}

