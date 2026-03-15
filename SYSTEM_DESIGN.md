# System Design Document
## AI-Powered Multi-Agent Test Automation System

**Version:** 1.0  
**Date:** March 2026  
**Based on:** AI_Test_Automation_Final_Plan.pdf (Solo Build Project Plan v3.0)

---

## 1. Introduction

### 1.1 Purpose
This document describes the system design for an **AI-powered multi-agent test automation system** that generates test cases and automation scripts from web applications. The system is built for a solo developer, with a phased approach from local MVP to cloud production over 9 months.

### 1.2 Scope
- **In scope:** Design of agents, data flows, storage, APIs, infrastructure, and cost controls.
- **Out of scope:** Detailed UI/UX of the dashboard, marketing, or commercial licensing.

### 1.3 Goals
- **Functional:** Crawl target applications, extract page structure and modules, generate business-focused test cases, produce executable Playwright scripts, run tests, and produce reports.
- **Non-functional:** Keep API cost at ~₹240/application (60% below unoptimized), support 5–50 applications/month by phase, and run locally (Phase 1) then in cloud (Phase 3).

---

## 2. System Overview

### 2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           ORCHESTRATION LAYER                                 │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    Supervisor Agent (Claude Sonnet)                   │   │
│  │  • Workflow orchestration  • Status  • Error handling  • Budget check │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                        │
        ┌───────────────────────────────┼───────────────────────────────┐
        ▼                               ▼                               ▼
┌───────────────┐             ┌───────────────┐             ┌───────────────┐
│  Agent 1      │             │  Agent 2      │             │  Agent 3       │
│  URL Crawler  │────────────▶│  Page Objects │────────────▶│  Module Mapper │
│  (Haiku)      │             │  (Sonnet)     │             │  (Sonnet)      │
└───────────────┘             └───────────────┘             └───────────────┘
        │                               │                               │
        │                       ┌───────┴───────┐                       │
        ▼                       ▼               ▼                       ▼
┌───────────────┐             ┌───────────────┐             ┌───────────────┐
│  Agent 4      │             │  Agent 5      │             │  Agent 6      │
│  Test         │────────────▶│  Script       │────────────▶│  Execution    │
│  Generator    │             │  Generator    │             │  (Haiku)      │
│  (Sonnet)     │             │  (Sonnet)     │             │               │
└───────────────┘             └───────────────┘             └───────────────┘
        │                               │                               │
        └───────────────────────────────┼───────────────────────────────┘
                                        ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  PERSISTENCE & INFRASTRUCTURE                                                │
│  PostgreSQL │ Cache (HTML/PO/Module) │ S3 (Phase 2+) │ File System / Cloud │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Design Principles
- **Agent-per-responsibility:** Each agent has a single, well-defined responsibility and clear inputs/outputs.
- **Cost-aware:** Use Claude Haiku for simple tasks (crawl, execution/reporting), Sonnet for analysis and generation; apply caching, batching, and smart sampling.
- **Phase-based scaling:** Start 100% local (laptop + Docker), add S3 in Phase 2, full cloud in Phase 3.
- **Solo-build friendly:** No distributed consensus or heavy DevOps; single pipeline, simple deployment.

---

## 3. Component Design

### 3.1 Agent 1: URL Crawler
| Attribute | Detail |
|-----------|--------|
| **Model** | Claude Haiku 4.5 |
| **Role** | Discover and enumerate crawlable URLs for the target application. |
| **Inputs** | Seed URL(s), optional scope (same-origin, path prefix), crawl depth limit. |
| **Outputs** | List of URLs with optional metadata (status, content-type). |
| **Persistence** | URLs and crawl metadata stored in PostgreSQL. |
| **Cost (target)** | ~₹2/application (1.5K input, 3K output tokens). |
| **Optimization** | Haiku only; avoid re-crawling same host in same run via DB state. |

### 3.2 Agent 2: Page Objects
| Attribute | Detail |
|-----------|--------|
| **Model** | Claude Sonnet 4.5 |
| **Role** | Analyze page HTML/content and produce structured page object definitions (selectors, actions, assertions). |
| **Inputs** | URL list, fetched HTML (or references to stored HTML), optional existing page object schema. |
| **Outputs** | Page object definitions (e.g., JSON/structured text): elements, selectors, suggested actions. |
| **Persistence** | Page objects in DB; **cache keyed by HTML structure hash** for ~40% API savings. |
| **Cost (target)** | ~₹56/application unoptimized; reduced via caching and batching. |
| **Optimization** | Hash HTML structure; cache and reuse for similar pages. Batch multiple pages per API call where possible. |

### 3.3 Agent 3: Module Mapper
| Attribute | Detail |
|-----------|--------|
| **Model** | Claude Sonnet 4.5 |
| **Role** | Detect UI/product modules (e.g., login, search, cart, checkout) and map them to pages/flows. |
| **Inputs** | Page objects, URL structure, optional sitemap or navigation hints. |
| **Outputs** | Module map: modules, associated pages, relationships, critical paths. |
| **Persistence** | Module map in DB; **cache module detection results** for similar app structures. |
| **Cost (target)** | ~₹28/application. |
| **Optimization** | Cache by application/profile; reuse for similar page sets. |
| **Phase** | Introduced in Phase 2 (Hybrid). |

### 3.4 Agent 4: Test Generator
| Attribute | Detail |
|-----------|--------|
| **Model** | Claude Sonnet 4.5 |
| **Role** | Generate business-focused test cases from module map and page objects (critical paths, key user flows). |
| **Inputs** | Module map, page objects, scope (e.g., critical paths only), test types (smoke, regression, E2E). |
| **Outputs** | Test case definitions: steps, expected outcomes, priority, coverage tags. |
| **Persistence** | Test cases in DB. |
| **Cost (target)** | Largest share (~₹448 unoptimized); target ~₹240/app with **smart sampling**. |
| **Optimization** | **Smart sampling:** start with critical paths and unique page types; use templates and progressive refinement; avoid generating full suite in one shot. |

### 3.5 Agent 5: Script Generator
| Attribute | Detail |
|-----------|--------|
| **Model** | Claude Sonnet 4.5 |
| **Role** | Turn test case definitions into executable Playwright scripts (e.g., TypeScript/JavaScript). |
| **Inputs** | Test cases, page objects, project conventions (e.g., folder structure, naming). |
| **Outputs** | Playwright test files (e.g., `.spec.ts`), shared fixtures or helpers as needed. |
| **Persistence** | Scripts on file system or object store (S3 in Phase 2+). |
| **Cost (target)** | ~₹59/application. |

### 3.6 Agent 6: Execution
| Attribute | Detail |
|-----------|--------|
| **Model** | Claude Haiku 4.5 |
| **Role** | Run generated Playwright tests, collect results, and produce human-readable reports (e.g., HTML). |
| **Inputs** | Path to test project, config (browser, workers, env), optional filters. |
| **Outputs** | Test run result (pass/fail/skip), logs, HTML report artifact. |
| **Persistence** | Results and report paths in DB; report files on disk or S3. |
| **Cost (target)** | ~₹1/application (3.5K input, 2K output). |

### 3.7 Supervisor Agent
| Attribute | Detail |
|-----------|--------|
| **Model** | Claude Sonnet 4.5 |
| **Role** | Orchestrate pipeline (invoke agents in order), pass context, handle failures, enforce budget. |
| **Inputs** | Job config (target URL, options), current run state, budget/limits. |
| **Outputs** | Pipeline status, next action, error context for retries or user. |
| **Cost (target)** | ~₹5/application. |

---

## 4. Data Model and Storage

### 4.1 Core Entities (PostgreSQL)
- **Application:** id, name, seed_url(s), created_at, status, config_snapshot.
- **CrawlRun:** id, application_id, started_at, finished_at, urls_discovered (or FK to URL table).
- **Url:** id, application_id, url, status_code, content_hash, crawled_at.
- **PageObject:** id, application_id, url_id, definition (JSONB), content_hash (for cache key), created_at.
- **ModuleMap:** id, application_id, definition (JSONB), created_at.
- **TestCase:** id, application_id, module_map_id, definition (JSONB), priority, created_at.
- **TestScript:** id, application_id, test_case_ids, file_path, created_at.
- **TestRun:** id, application_id, script_path, status, report_path, started_at, finished_at.
- **CacheEntry:** cache_key (e.g., content_hash), kind (page_object | module_map), payload (JSONB), created_at.

### 4.2 Caching Strategy
- **Key:** Hash of normalized HTML structure (e.g., stable DOM hash) or (app_id + page_type).
- **Value:** Serialized page object or module map result.
- **Invalidation:** TTL or manual flush; optional version field for schema changes.
- **Storage:** PostgreSQL table `CacheEntry` for Phase 1–2; optional move to Redis in Phase 3 if needed.

### 4.3 File and Object Storage
- **Phase 1:** Local file system for Playwright project and HTML reports.
- **Phase 2:** S3 (or equivalent) for artifacts, reports, and optionally cached blobs; DB still primary.
- **Phase 3:** All artifacts and reports in cloud object store; DB can remain RDS or managed Postgres.

---

## 5. APIs and Integration

### 5.1 Internal Pipeline API (Node.js/TypeScript)
- **Start job:** `POST /jobs` — body: `{ applicationId, seedUrl, options }`; returns jobId.
- **Status:** `GET /jobs/:jobId` — returns state machine state (crawling → page_objects → … → execution).
- **Cancel:** `POST /jobs/:jobId/cancel`.
- **List runs:** `GET /applications/:id/runs`, `GET /applications/:id/test-runs`.

### 5.2 Claude API Integration
- **SDK:** `@anthropic-ai/sdk` (Node.js).
- **Usage:** One client shared across agents; model and max_tokens chosen per agent (Haiku vs Sonnet).
- **Retries:** Exponential backoff for rate limits (respect Tier limits: Free → Build → Scale).
- **Budget guard:** Before each call, check `monthlySpend < BUDGET_LIMIT`; after each call, add `estimateCost(response)` to `monthlySpend`; optional warning at 80%.

### 5.3 Dashboard (Phase 1+)
- **Read-only views:** List applications, crawl results, page objects, test cases, script paths, test run results and report links.
- **Actions:** Trigger new job, cancel job, view logs.
- **Implementation:** Simple web UI (e.g., React/Next.js or server-rendered) calling the same backend APIs.

---

## 6. Infrastructure and Deployment

### 6.1 Phase 1: Local MVP (Months 1–3)
| Component | Technology |
|-----------|------------|
| Runtime | Node.js 18+ on developer laptop |
| Database | PostgreSQL in Docker |
| Queue / Jobs | In-process or simple file-based queue (e.g., Bull with Redis in Docker, or sync runner) |
| Agents | Same process; sequential pipeline per job |
| Artifacts | Local disk |
| **Budget** | ₹0 infrastructure; ₹12,150 total (API + Pro over 3 months) |

### 6.2 Phase 2: Hybrid (Months 4–6)
| Component | Technology |
|-----------|------------|
| Runtime | Laptop + optional small cloud worker |
| Database | PostgreSQL (local or small RDS) |
| Object storage | S3 (or GCS) for reports and large artifacts |
| Cache | PostgreSQL cache table; optional Redis |
| **Budget** | ~₹1,000/month infra; ₹25,950 total for 3 months |

### 6.3 Phase 3: Cloud Production (Months 7–9)
| Component | Technology |
|-----------|------------|
| Compute | AWS Lambda / ECS or GCP Cloud Run / GKE (single worker to start) |
| Database | Managed PostgreSQL (RDS / Cloud SQL) |
| Object storage | S3 / GCS for all artifacts and reports |
| CI/CD | GitHub Actions (or equivalent) for build, test, deploy |
| Monitoring | CloudWatch / Cloud Monitoring + alerts; optional Sentry for errors |
| **Budget** | ~₹15,000/month infra; ₹83,550 total for 3 months |

### 6.4 Rate Limits and Tiers (Claude API)
- **Free:** 5 req/min, 20K tokens/min, 300K tokens/day — sufficient for MVP (5–15 apps).
- **Build (1):** After $5 spend — 50 req/min, 40K tokens/min, 1M tokens/day — for 20–30 apps/month.
- **Scale (2+):** For 40–50+ apps/month if needed.
- Design: one job at a time in Phase 1–2; batch and queue jobs in Phase 3 to stay within limits.

---

## 7. Security and Cost Controls

### 7.1 API Key and Secrets
- Claude API key in environment or secret store (e.g., `.env` not committed; Phase 3: AWS Secrets Manager / GCP Secret Manager).
- No keys in frontend or logs.

### 7.2 Budget Controls
- **Anthropic Console:** Monthly spending limit (e.g., $100/₹8,250); email at 50%, 75%, 90%.
- **In code:** `BUDGET_LIMIT` (e.g., ₹10,000/month); before each Claude call check `monthlySpend`; after call add estimated cost; throw or pause at limit; log warning at 80%.
- **Per-job:** Optional per-job cap to avoid runaway single runs.

### 7.3 Data and Privacy
- Crawl and generated data stored in tenant-scoped DB (application_id); no cross-tenant access.
- No PII in prompts unless required; avoid logging full HTML or credentials.

---

## 8. Non-Functional Requirements

### 8.1 Performance
- **Crawl:** Depends on site size; target &lt; 10 min for ~50–100 URLs per app.
- **End-to-end pipeline:** Target &lt; 30–60 min per application for Phase 1 (single-threaded, API-bound).
- **Execution:** Playwright native performance; parallel workers configurable.

### 8.2 Reliability
- **Idempotency:** Re-running same app should reuse cache where possible; same job idempotent where applicable.
- **Failures:** Supervisor records failure step; optional retry for transient API errors; no silent drops.
- **Data:** DB backups in Phase 2–3; artifact retention policy (e.g., last N runs per app).

### 8.3 Observability
- **Logging:** Structured logs (JSON) with job_id, application_id, agent, step, token_usage, cost_estimate.
- **Metrics:** Count of jobs, success/failure, cost per job, cache hit rate (Phase 2+).
- **Dashboard:** Progress (per job and per app), recent runs, link to HTML reports.

---

## 9. Pipeline Data Flow (End-to-End)

1. **User** submits job (seed URL + options) via API or dashboard.
2. **Supervisor** creates job record, checks budget, starts **Agent 1 (URL Crawler)**.
3. **Agent 1** crawls seed URL(s), discovers URLs, stores in DB.
4. **Agent 2 (Page Objects)** receives URL list; for each URL (or batch), fetches HTML, checks cache by content hash; on miss, calls Claude Sonnet, stores page objects and cache.
5. **Agent 3 (Module Mapper)** runs in Phase 2+: reads page objects and URLs, optionally cache; produces module map and stores.
6. **Agent 4 (Test Generator)** reads module map and page objects; uses smart sampling; generates test cases and stores.
7. **Agent 5 (Script Generator)** reads test cases and page objects; generates Playwright project and spec files; saves to disk or S3.
8. **Agent 6 (Execution)** runs Playwright, collects results, generates HTML report; stores result and report path.
9. **Supervisor** marks job complete; updates status; optional notification.
10. **User** sees status and report link in dashboard.

---

## 10. Technology Stack Summary

| Layer | Phase 1 | Phase 2 | Phase 3 |
|-------|---------|---------|---------|
| Language | TypeScript (Node.js 18+) | Same | Same |
| AI | Claude API (Haiku + Sonnet) | Same | Same |
| Test runtime | Playwright | Same | Same |
| Database | PostgreSQL (Docker) | PostgreSQL | Managed PostgreSQL |
| Cache | PostgreSQL table | PostgreSQL / optional Redis | Redis or managed cache |
| Storage | Local FS | Local + S3 | S3 / GCS |
| Compute | Laptop | Laptop + optional worker | Lambda/ECS or Cloud Run |
| Frontend | Simple dashboard | Same + agent chat | Same + monitoring |

---

## 11. References

- **Source:** `AI_Test_Automation_Final_Plan.pdf` — AI-Powered Multi-Agent Test Automation System, Solo Build Project Plan v3.0 (March 2026).
- **API:** [Anthropic Claude API](https://docs.anthropic.com).
- **Playwright:** [Playwright Documentation](https://playwright.dev).

---

*This system design is intended to be updated as the implementation evolves through Phases 1–3.*
