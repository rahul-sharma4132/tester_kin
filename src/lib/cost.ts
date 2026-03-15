/**
 * Rough cost estimation for Claude API (INR).
 * Used for budget guard before/after each call.
 */
const INPUT_PER_1M = 3;   // ₹3 per 1M input tokens (approx Sonnet)
const OUTPUT_PER_1M = 15; // ₹15 per 1M output tokens (approx Sonnet)

export function estimateCostInr(inputTokens: number, outputTokens: number): number {
  const inputCost = (inputTokens / 1_000_000) * INPUT_PER_1M;
  const outputCost = (outputTokens / 1_000_000) * OUTPUT_PER_1M;
  return inputCost + outputCost;
}
