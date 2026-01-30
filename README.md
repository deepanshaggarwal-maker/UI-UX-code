# CORI-288 LangGraph Generative UI

A framework for generating React UI screens using LangGraph agents, Syncfusion components, and Module Federation micro-frontends.

## Project Structure

**IMPORTANT**: This repository follows strict layout rules:
- **Root directory**: Documentation only (README.md, quickstart.md)
- **frontend/**: All frontend code (React + Vite + TypeScript + Module Federation host)
- **backend/**: All backend code (TypeScript + Node.js + LangGraph + Module Federation remote builder)

```
.
├── README.md                           # This file
├── QUICKSTART.md                       # Local development guide
├── frontend/                           # React application (MF Host)
│   ├── src/
│   │   ├── components/                # Shared UI components
│   │   │   ├── DynamicComponentLoader.tsx  # MF runtime loader
│   │   │   ├── FigmaRefForm.tsx      # Figma reference input
│   │   │   ├── GeneratedCtas.tsx     # CTA action handlers
│   │   │   └── ui/                   # Reusable UI components
│   │   ├── contexts/                  # React contexts
│   │   ├── hooks/                     # Custom React hooks
│   │   │   ├── navigationStore.ts    # Navigation state (Zustand)
│   │   │   ├── useUiStream.ts        # SSE streaming hook
│   │   │   └── useToast.ts           # Toast notifications hook
│   │   ├── pages/                     # Application pages
│   │   ├── services/                  # API clients
│   │   └── App.tsx                    # Main application
│   ├── vite.config.ts                 # MF host configuration
│   └── package.json
└── backend/                            # Node.js + LangGraph backend
    ├── src/
    │   ├── api/                       # REST API (Express)
    │   │   ├── server.ts              # Main API server (port 2024)
    │   │   ├── middleware/            # Express middleware
    │   │   └── routes/                # API route handlers
    │   ├── agents/                    # LangGraph graphs + nodes
    │   │   ├── uiGenerationGraph.ts   # Main agent graph
    │   │   ├── state.ts               # Agent state management
    │   │   ├── prompting/             # LLM prompts
    │   │   └── validation/            # Output validation
    │   ├── tools/                     # Agent tools (Zod schemas)
    │   │   ├── dataQueryTool.ts       # Database query tool
    │   │   ├── figmaMcpClient.ts      # Figma MCP integration
    │   │   ├── registryTool.ts        # Component registry tool
    │   │   └── templateTool.ts        # Template management tool
    │   ├── models/                    # Domain models + Zod schemas
    │   ├── services/                  # Business logic
    │   │   ├── componentCompiler.ts   # Component compilation service
    │   │   └── remoteBuilder.ts       # MF remote builder
    │   ├── lib/                       # Shared libraries
    │   │   ├── env.ts                 # Environment configuration
    │   │   ├── llmProvider.ts         # LLM provider abstraction
    │   │   ├── dataProvider.ts        # Data provider abstraction
    │   │   └── providers/             # Provider implementations
    │   ├── data/                      # Data layer
    │   │   ├── db/                    # Database setup (sqlite.ts, seed.ts)
    │   │   ├── design-system/         # Design system configuration
    │   │   │   └── hitachi-design-system.json
    │   │   ├── migrations/            # Database migrations
    │   │   ├── repositories/          # Data repositories
    │   │   └── schemas/
    │   │       └── hitachi-design-system-schema.json
    │   └── staticServer.ts            # Static server for MF remotes (port 3002)
    ├── database/                      # Database files
    │   └── genui.db                   # SQLite database (gitignored)
    ├── scripts/                       # Utility scripts
    │   ├── seed-components.ts         # Seed component registry
    │   └── test-*.ts                  # Testing scripts
    ├── remote-templates/              # MF remote templates
    │   ├── remote-package.json        # npm package template
    │   ├── remote-vite.config.ts      # Vite + MF config template
    │   ├── remote-tsconfig.json       # TypeScript config template
    │   └── remote-index.html          # HTML entry point template
    ├── remotes/                       # Generated MF remotes (gitignored)
    │   ├── .template-cache/           # Pre-installed node_modules cache
    │   └── Generated_*_*/             # Individual component remotes
    └── package.json
```

## Quick Start

See [QUICKSTART.md](QUICKSTART.md) for detailed setup instructions.

```bash
# Backend API + Static Server (serves Module Federation remotes)
cd backend
npm install
cp .env.example .env
# Edit .env with your API keys
npm run dev        # Port 2024 (Stream Server)
npm run static     # Port 3002 (Static server for remotes)

# Frontend (separate terminal)
cd frontend
npm install
npm run dev        # Port 5173
```

## Features

### Core Capabilities
- **Module Federation Architecture**: Micro-frontend approach with ~3x bundle size reduction
  - Lightweight host only shares React/ReactDOM and Syncfusion base packages
  - Self-contained remotes bundle their own Syncfusion components
  - Template cache optimization: First build ~30-60s, subsequent builds ~3-5s
  - Dynamic dependency detection and auto-installation
  - **Smart caching**: Same prompt + same design system version = instant reuse
    - Deterministic naming: `Generated_{hash}_v{version}`
    - No LLM call, no rebuild on cache hit
    - Disable with `ENABLE_COMPONENT_CACHE=false` for testing
  
- **Component Registry**: Syncfusion component metadata and examples
- **[WIP] LLM-Powered Generation**: Azure OpenAI Foundry LLM support
- **[WIP] Template Management**: Consistent layouts and design system compliance
- **[WIP] Figma Integration**: Via MCP for design-to-code workflows
- **[WIP] Backend Data Agent**: Database query generation and execution
- **[WIP] Interactive Refinement**: CTAs and chat-based iteration

### Architecture Highlights
- **Agent-first**: LangGraph orchestration for multi-step generation
- **Design System**: Hitachi Next compliance with Material 3 components
- **Template-driven**: Structured generation with validation
- **Type-safe**: End-to-end TypeScript with Zod schemas
- **Micro-frontends**: Module Federation for scalable, lazy-loaded components
- **Modern Browsers**: ES2022 target (Chrome 89+, Firefox 89+, Safari 15+, Edge 89+)

### Database Migrations

Migrations are located in `backend/src/data/migrations/` and update the database schema as the project evolves. Each migration is idempotent and can be run multiple times safely.

**Running all migrations:**
```bash
cd backend
npm run migrate
```

**Running individual migrations:**
```bash
cd backend
npx tsx src/data/migrations/001-add-template-example-code.ts
```

**When to run:** After pulling updates, if you see database-related errors, or when setting up from an existing database file.

### Module Federation Benefits
1. **Performance**: Components load faster
2. **Scalability**: Host stays lightweight, remotes load on-demand
3. **Isolation**: No shared Syncfusion dependencies = no version conflicts
4. **Build Speed**: Template cache provides speedup after first build
5. **Flexibility**: Remotes can use any Syncfusion components without host updates

## Production Deployment

See [docs/production.md](docs/production.md) for comprehensive production deployment guide including:
