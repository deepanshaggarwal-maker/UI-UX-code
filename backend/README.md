# Backend Development

Local development server for the Generative UI Framework backend.

## Quick Start

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env and add your API keys

# Run development server
npm run dev
```

## Project Structure

```
backend/
├── src/
│   ├── api/         # REST API implementation
│   ├── agents/      # LangGraph graphs + nodes
│   ├── tools/       # Zod-typed agent tools
│   ├── models/      # Domain models + schemas
│   ├── data/        # Data layer (db, repositories, migrations, schemas, design-system)
│   ├── services/    # Business logic (remote builder)
│   ├── utils/       # Shared utilities
│   └── staticServer.ts  # Static file server for Module Federation remotes
├── database/        # SQLite database files (genui.db)
├── scripts/         # Utility scripts (seed, migrations)
├── remotes/         # Generated Module Federation remotes (gitignored)
└── package.json
```

## Scripts

- `npm run dev` - Start API server (port 2024)
- `npm run static` - Start static server for remotes (port 3002)
- `npm run build` - Compile TypeScript
- `npm run lint` - Run ESLint
- `npm run typecheck` - Type check without emitting files

## Tech Stack

- TypeScript 5.x
- Node.js 20+
- Express (REST API)
- LangGraph (JS)
- SQLite (via better-sqlite3)
- Zod (runtime validation)
