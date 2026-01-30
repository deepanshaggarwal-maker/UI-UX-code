# Quickstart Guide

Get the AI-powered UI Generation Framework running in under 5 minutes.

## Prerequisites

- Node.js 18+ and npm
- Git

## Installation

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd CoRI-288-pocs

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

Create `.env` file in the `backend/` directory:

```bash
cd backend
cp .env.example .env  # If example exists, otherwise create new file
```

**Required variables:**

```env
# Server Configuration
PORT=2024
STATIC_PORT=3002
NODE_ENV=development

# LLM Provider Configuration - Choose ONE:
# All three providers are fully implemented

# Option 1: OpenAI
# OPENAI_API_KEY=your-openai-api-key

# Option 2: Google Gemini  
# GOOGLE_API_KEY=your-google-api-key

# Option 3: Azure OpenAI (Foundry) - DEFAULT
FOUNDRY_API_KEY=your-foundry-api-key-here
FOUNDRY_BASE_URL=https://your-azure-resource.openai.azure.com

# LLM Model Selection
LLM_PROVIDER=foundry          # Options: openai, gemini, foundry
LLM_MODEL=gpt-4o

# Component Generation
# Smart caching: same prompt + same design system = instant reuse (no LLM call, no rebuild)
# Set to false for development/testing to force new generation each time
ENABLE_COMPONENT_CACHE=true

# Database
DATABASE_PATH=./database/genui.db

# CORS Configuration (optional, defaults to localhost:5173)
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

**Frontend `.env`** (recommended):

```bash
cd ../frontend
cp .env.example .env
```

```env
# Backend API URL
VITE_API_URL=http://localhost:2024

# Module Federation Remote Base URL
VITE_REMOTE_BASE_URL=http://localhost:3002

# Syncfusion License Key (recommended to avoid watermarks)
# Get your free trial or commercial key from:
# https://www.syncfusion.com/account/claim-license-key
VITE_SYNCFUSION_LICENSE_KEY=your-syncfusion-license-key-here
```

**Configuration note:** The system supports three LLM providers: OpenAI, Google Gemini, and Foundry (Azure OpenAI). All three are fully implemented. Configure your chosen provider in backend `.env`.

### 3. Database Setup

The application uses SQLite with automatic schema initialization. The database is created automatically on first run.

**No manual setup required!** The backend automatically:
- Creates `backend/database/genui.db` on startup
- Initializes all required tables
- Seeds with example data

**Database migrations:** If you update from an older version, run migrations with `npm run migrate`. Migrations are located in `backend/src/data/migrations/`.

**Optional: Manually seed component registry**

To populate additional Syncfusion components:

```bash
cd backend
npx tsx scripts/seed-components.ts
```

**Note:** The component registry enables the AI to generate UIs using validated Syncfusion components.

### 4. Start Development Servers

**Terminal 1 - Backend API:**

```bash
cd backend
npm run dev
```

API server runs on `http://localhost:2024`

**Terminal 2 - Static Server (Module Federation remotes):**

```bash
cd backend
npm run static
```

Static server runs on `http://localhost:3002`

**Terminal 3 - Frontend:**

```bash
cd frontend
npm run dev
```

Frontend runs on `http://localhost:5173`

## Verify Installation

1. Open browser to `http://localhost:5173`
2. Navigate to **Generate Screen** and enter a prompt:
   ```
   Create a workorder dashboard
   ```
3. Click **Generate** - component should compile and render in seconds

## Troubleshooting

**Port already in use:**
```bash
# Check what's using the port
lsof -i :2024  # API server
lsof -i :3002  # Static server
lsof -i :5173  # Frontend
```

**Database issues:**
The database is created automatically. If you encounter issues, delete `backend/database/genui.db*` files and restart the backend.

**Running migrations:**
Migrations are located in `backend/src/data/migrations/` and update the database schema.

Run all migrations at once:
```bash
cd backend
npm run migrate
```

Or run individually:
```bash
cd backend
npx tsx src/data/migrations/001-add-template-example-code.ts
npx tsx src/data/migrations/002-add-responsive-guidelines.ts
# ... etc
```

Migrations are idempotent - safe to run multiple times.

**Missing components:**
```bash
cd backend
npx tsx scripts/seed-components.ts
```

**LLM connection errors:**
- Verify `.env` file exists in `backend/` directory
- Check API keys are valid and not expired
- Ensure endpoint URLs are correct (no trailing slashes)
- Verify `LLM_PROVIDER` matches your configuration (foundry, openai, or gemini)

**React hooks errors or "Rendered more hooks than previous render":**

This indicates multiple React instances are running (Module Federation issue). Clear generated remotes and cache:

```bash
cd backend
rm -rf remotes/Generated_* remotes/.template-cache
```

Then restart all servers (backend dev, static server, frontend). The next component generation will rebuild with correct shared React configuration.

**Symptoms:**
- "Rendered more hooks than during the previous render"
- "Invalid hook call" errors
- Components fail to render with React-related errors

**Root cause:** Generated remotes were built before Module Federation shared configuration was updated. Clearing forces rebuild with correct settings.

## Development Notes

**Component Caching:** By default, generated components are cached based on prompt hash + design system version. Same prompt = instant reuse without LLM calls or rebuilds.
- Enable/disable: `ENABLE_COMPONENT_CACHE=true/false` in backend `.env`
- Cache location: `backend/remotes/Generated_{hash}_v{version}/`
- Clear cache: `rm -rf backend/remotes/Generated_*` (excludes `.template-cache`)
- When disabled: Components get unique names with random suffix `_v{version}_{random}`

**Database location:** `backend/database/genui.db`

**Generated components:** Module Federation remotes stored in `backend/remotes/` (auto-generated, gitignored)
- `.template-cache/` - Pre-installed dependencies for fast builds
- `Generated_*/` - Individual component remotes

**Browser requirements:** Chrome 89+, Firefox 89+, Safari 15+, Edge 89+ (ES2022 support required)

**Adding components:** Update `backend/scripts/seed-components.ts` and re-run seed script

**Production deployment:** See [docs/production.md](docs/production.md) for environment configuration, CORS setup, and deployment strategies

