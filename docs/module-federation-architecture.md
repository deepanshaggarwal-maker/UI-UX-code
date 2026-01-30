# Module Federation Architecture for Dynamic UI Generation

## Problem Statement

**Current Approach Issues:**
- Every generated component is bundled with esbuild, including ALL Syncfusion dependencies
- Bundle size per component: ~2-5MB (includes React + all Syncfusion libraries)
- Build time: 3-5 seconds per component generation
- Memory inefficient: Each component loads duplicate copies of dependencies
- No shared module caching between generated components

## Proposed Solution: Micro-Frontend Architecture

Use Module Federation to treat each generated component as a **remote module** that shares dependencies with the host application.

---

## Architecture Overview

::: mermaid
graph TB
    subgraph Frontend["HOST APPLICATION - Frontend Vite"]
        SharedDeps["Shared Dependencies<br/>React 19.2.4 + ReactDOM<br/>@syncfusion/ej2-react-*"]
        MFRuntime["Module Federation Runtime<br/>loadRemote() + init()"]
        SharedDeps -.->|shared| MFRuntime
    end

    subgraph Backend["BACKEND SERVER - Node.js + Express"]
        BuildService["Component Build Service<br/>1. AI generates TSX<br/>2. Create Vite project<br/>3. Configure as MF remote<br/>4. Build with Vite<br/>5. Serve remoteEntry.js"]
        Storage["Remote Module Storage<br/>/remotes/componentId/<br/>remoteEntry.js + assets"]
        BuildService -->|generates| Storage
    end

    MFRuntime -->|HTTP GET| Storage
    Storage -->|remoteEntry.js| MFRuntime
:::

---

## Key Components

### 1. Host Application (Frontend)

**vite.config.ts configuration:**
```typescript
import { federation } from '@module-federation/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: 'genui-host',
      shared: {
        react: { 
          singleton: true,
          requiredVersion: '^19.2.4'
        },
        'react-dom': { 
          singleton: true,
          requiredVersion: '^19.2.4'
        },
        // Share ALL Syncfusion packages
        '@syncfusion/ej2-react-grids': { singleton: true },
        '@syncfusion/ej2-react-charts': { singleton: true },
        '@syncfusion/ej2-react-inputs': { singleton: true },
        '@syncfusion/ej2-react-buttons': { singleton: true },
        // ... all other Syncfusion packages
      },
    }),
  ],
  build: {
    modulePreload: false,
    target: 'esnext',
  },
})
```

**Dynamic Component Loader:**
```typescript
import { loadRemote } from '@module-federation/runtime'
import { useState, useEffect } from 'react'

export function useDynamicRemote(componentId: string, remoteUrl: string) {
  const [Component, setComponent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadComponent = async () => {
      try {
        setLoading(true)
        
        // Load remote module dynamically
        const module = await loadRemote(`${componentId}/Component`)
        setComponent(() => module.default)
      } catch (err) {
        setError(err)
      } finally {
        setLoading(false)
      }
    }

    loadComponent()
  }, [componentId, remoteUrl])

  return { Component, loading, error }
}
```

### 2. Backend Build Service

**Component Generation Flow:**

::: mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API as Backend API
    participant AI as LLM Azure OpenAI
    participant Builder as Remote Builder
    participant Static as Static Server

    User->>Frontend: Request UI component
    Frontend->>API: POST /api/generate
    API->>AI: Generate TSX code
    AI-->>API: TSX code + imports
    API->>Builder: Build remote module
    Note over Builder: 1. Create Vite project<br/>2. Configure Module Federation<br/>3. npm install cached<br/>4. vite build
    Builder-->>API: Remote URL
    API-->>Frontend: remoteUrl, remoteName
    Frontend->>Static: GET /remotes/id/remoteEntry.js
    Static-->>Frontend: remoteEntry.js
    Note over Frontend: Load and render component
    Frontend-->>User: Display generated UI
:::

**Directory Structure:**
```
/backend/remotes/{componentId}/
  ├── package.json
  ├── vite.config.ts
  ├── index.html
  └── src/
      └── Component.tsx
```

3. **vite.config.ts for remote:**
   ```typescript
   import { federation } from '@module-federation/vite'
   import react from '@vitejs/plugin-react'
   
   export default {
     plugins: [
       react(),
       federation({
         name: componentId,
         filename: 'remoteEntry.js',
         exposes: {
           './Component': './src/Component.tsx'
         },
         shared: {
           react: { singleton: true, import: false },
           'react-dom': { singleton: true, import: false },
           // All Syncfusion packages with import: false
           '@syncfusion/ej2-react-grids': { singleton: true, import: false },
           // ... etc
         },
       }),
     ],
     build: {
       modulePreload: false,
       target: 'esnext',
       minify: false,
     },
   }
   ```

4. **Build remote:**
   ```bash
   cd /backend/remotes/{componentId}
   vite build
   ```

5. **Serve built files:**
   - Serve from `/backend/remotes/{componentId}/dist/`
   - Return remote URL to frontend: `http://localhost:3002/remotes/{componentId}/remoteEntry.js`

---

## Benefits

### Performance Improvements
1. **Smaller bundle sizes:** Each remote is ~50-100KB (vs 2-5MB currently)
2. **Shared dependencies:** React + Syncfusion loaded once, shared across all components
3. **Faster builds:** Vite is faster than esbuild for production builds
4. **Browser caching:** Remotes can be cached independently


## API Changes

### Backend Response
```json
{
  "success": true,
  "remoteUrl": "http://localhost:3002/remotes/Generated_123/remoteEntry.js",
  "remoteName": "Generated_123",
  "componentName": "Component",
  "manifest": "http://localhost:3002/remotes/Generated_123/mf-manifest.json"
}
```

### Frontend Usage
### Frontend Usage
```typescript
const { remoteUrl, remoteName } = await compile(code)
// Load as Module Federation remote
const module = await loadRemote(`${remoteName}/Component`)
```

---

## Considerations & Risks

### Version Alignment
- **Risk:** Host and remote Syncfusion versions must match
- **Mitigation:** Lock versions in both host and remote configs

### Build Time
- **Risk:** Vite build may be slower than esbuild for first build
- **Mitigation:** Cache built remotes, only rebuild on code changes

### Error Handling
- **Risk:** Remote loading failures harder to debug
- **Mitigation:** Comprehensive error boundaries and logging

### Development Complexity
- **Risk:** More moving parts (host + remotes)
- **Mitigation:** Good documentation and clear separation of concerns

## References

- [Module Federation Vite Plugin](https://github.com/module-federation/vite)
- [Module Federation Runtime API](https://module-federation.io/)
- [Vite Build API](https://vitejs.dev/guide/api-javascript.html)
