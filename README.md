# tester_kin

AI-powered multi-agent test automation: crawl web apps, extract page structure, generate test cases, and produce executable Playwright scripts.

See [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md) for architecture and phases.

## Prerequisites

- **Node.js 18+**
- **Docker** (for PostgreSQL)
- **Claude API key** from [Anthropic Console](https://console.anthropic.com/)

## Project setup

1. **Clone and install**

   ```bash
   cd tester_kin
   npm install
   ```

2. **Start PostgreSQL**

   ```bash
   docker compose up -d
   ```

3. **Environment**

   Copy the example env and set your Claude API key:

   ```bash
   cp .env.example .env
   # Edit .env and set ANTHROPIC_API_KEY=sk-ant-api03-...
   ```

4. **Run migrations**

   ```bash
   npm run db:migrate
   ```

5. **Install Playwright browsers** (for test execution later)

   ```bash
   npx playwright install
   ```

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Start API server with hot reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled server |
| `npm run db:migrate` | Apply DB schema |
| `npm run typecheck` | Type-check without emit |
| `npm test` | Run tests |

## Phase 1 (current)

- Node.js + TypeScript
- PostgreSQL in Docker
- Express API stubs: `POST /jobs`, `GET /jobs/:id`, `GET /applications/:id/runs`, etc.
- Agent placeholders; pipeline and dashboard to be implemented next.

## License

See [LICENSE](./LICENSE).
