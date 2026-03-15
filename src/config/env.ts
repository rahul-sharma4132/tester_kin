import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

function optionalEnv(name: string, defaultValue: string): string {
  return process.env[name] ?? defaultValue;
}

export const env = {
  nodeEnv: optionalEnv("NODE_ENV", "development"),
  port: parseInt(optionalEnv("PORT", "3000"), 10),
  databaseUrl: optionalEnv(
    "DATABASE_URL",
    "postgresql://tester_kin:tester_kin_dev@localhost:5432/tester_kin"
  ),
  anthropicApiKey: optionalEnv("ANTHROPIC_API_KEY", ""),
  budgetLimitInr: parseInt(optionalEnv("BUDGET_LIMIT_INR", "10000"), 10),
} as const;

export function requireAnthropicKey(): string {
  return requireEnv("ANTHROPIC_API_KEY");
}
