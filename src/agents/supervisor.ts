/**
 * Supervisor Agent (Claude Sonnet) — orchestrates pipeline, status, error handling, budget check.
 * See SYSTEM_DESIGN.md §3.7
 */
export const supervisorAgent = {
  model: "claude-sonnet-4-20250514",
  role: "supervisor",
} as const;
