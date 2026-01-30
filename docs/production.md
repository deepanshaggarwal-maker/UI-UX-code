# Production Deployment Guide

## Environment Configuration

### Backend (.env)

```bash
# Server Configuration
PORT=8000  # Default dev: 2024, configure as needed for production
NODE_ENV=production

# Module Federation Remote Base URL
# This should be the public URL where remotes are served
# Examples:
# - Same server: https://api.example.com
# - CDN: https://cdn.example.com
# - Cloud storage: https://your-bucket.s3.amazonaws.com
REMOTE_BASE_URL=https://api.example.com

# CORS Allowed Origins (comma-separated)
# List all frontend domains that need access
CORS_ALLOWED_ORIGINS=https://app.example.com,https://app-staging.example.com

# LLM Provider Configuration
LLM_PROVIDER=foundry
LLM_MODEL=gpt-4o
FOUNDRY_API_KEY=your-production-key
FOUNDRY_BASE_URL=https://your-azure-resource.openai.azure.com/

# Database
DATABASE_PATH=./database/genui.db
```

### Frontend (.env.production)

```bash
# Backend API URL
VITE_API_URL=https://api.example.com

# Module Federation Remote Base URL
# Must match backend's REMOTE_BASE_URL
VITE_REMOTE_BASE_URL=https://api.example.com

# LangGraph Server URL (if using separate LangGraph server)
VITE_LANGGRAPH_URL=https://langgraph.example.com
```

## Browser Compatibility

The implementation now supports:

| Browser | Minimum Version | Status |
|---------|----------------|--------|
| Chrome | 89+ | ✅ Fully Supported |
| Firefox | 89+ | ✅ Fully Supported |
| Safari | 15+ | ✅ Fully Supported |
| Edge | 89+ | ✅ Fully Supported |
| Chrome Mobile | 89+ | ✅ Fully Supported |
| Safari iOS | 15+ | ✅ Fully Supported |
| IE 11 | N/A | ❌ Not Supported |

**Build Target**: ES2022
- **Requires top-level await** (Module Federation dependency)
- Supports modern ES features
- Works on browsers from ~2021 onwards (89%+ global coverage)
- **Cannot use ES2020 or earlier** - Module Federation generates code with top-level await

## Deployment Options

### Option 1: Single Server Deployment

Both frontend and backend on same domain:

```
https://app.example.com/              → Frontend (static files)
https://app.example.com/api/          → Backend API
https://app.example.com/remotes/      → Module Federation remotes
```

**Configuration:**
```bash
# Backend
REMOTE_BASE_URL=https://app.example.com
CORS_ALLOWED_ORIGINS=https://app.example.com

# Frontend
VITE_API_URL=https://app.example.com/api
VITE_REMOTE_BASE_URL=https://app.example.com
```

### Option 2: Separate Frontend/Backend

Frontend on CDN, backend on API server:

```
https://app.example.com/              → Frontend (Vercel/Netlify/CloudFront)
https://api.example.com/              → Backend API
https://api.example.com/remotes/      → Module Federation remotes
```

**Configuration:**
```bash
# Backend
REMOTE_BASE_URL=https://api.example.com
CORS_ALLOWED_ORIGINS=https://app.example.com

# Frontend
VITE_API_URL=https://api.example.com
VITE_REMOTE_BASE_URL=https://api.example.com
```

### Option 3: CDN for Remotes

Frontend and backend separate, remotes on CDN:

```
https://app.example.com/              → Frontend
https://api.example.com/              → Backend API
https://cdn.example.com/remotes/      → Module Federation remotes (S3/CloudFront)
```

**Configuration:**
```bash
# Backend - upload remotes to S3/CDN after building
REMOTE_BASE_URL=https://cdn.example.com
CORS_ALLOWED_ORIGINS=https://app.example.com

# Frontend
VITE_API_URL=https://api.example.com
VITE_REMOTE_BASE_URL=https://cdn.example.com
```

**Note:** For Option 3, you'll need to modify `remoteBuilder.ts` to upload built remotes to S3/CDN instead of local filesystem.

## Build Process

### Frontend

```bash
cd frontend
npm install
npm run build

# Output: frontend/dist/
# Deploy this directory to your hosting provider
```

### Backend

```bash
cd backend
npm install
npm run build

# Start production server
NODE_ENV=production npm start
```

The backend doesn't need a separate build step for remotes - they're built on-demand when components are generated.

## SSL/HTTPS Requirements

Module Federation **requires HTTPS in production** for security:

1. **Certificate Setup**: Use Let's Encrypt, AWS ACM, or your provider's SSL certificate
2. **Force HTTPS**: Configure your web server/load balancer to redirect HTTP → HTTPS
3. **CORS**: Ensure CORS allows your HTTPS origins

## Performance Optimization

### 1. Enable Minification for Production

In `backend/remote-templates/remote-vite.config.ts`:

```typescript
build: {
  target: 'es2020',
  minify: true,  // Change from false
  cssCodeSplit: false,
}
```

### 2. Add Cache Headers

Update `backend/src/staticServer.ts`:

```typescript
app.use('/remotes', express.static(remotesPath, {
  maxAge: '1y', // Cache for 1 year
  immutable: true,
  setHeaders: (res, filePath) => {
    // ... existing headers
  },
}))
```

### 3. Enable Compression

Add to `backend/src/staticServer.ts`:

```typescript
import compression from 'compression'
app.use(compression())
```

### 4. CDN Distribution

Consider serving remotes from a CDN:
- CloudFront (AWS)
- Azure CDN
- Cloudflare
- Fastly

Benefits: Lower latency, better global performance, reduced server load.

## Monitoring & Health Checks

### Health Check Endpoints

**Backend API:**
```
GET https://api.example.com/health
→ { "status": "ok" }
```

**Static Server:**
```
GET https://api.example.com/health
→ { "status": "ok", "serving": "/path/to/remotes" }
```

### Metrics to Monitor

1. **Remote Build Time**: How long component generation takes
2. **Remote Load Failures**: Track failed `loadRemote()` calls in browser
3. **Component Size**: Monitor bundle sizes don't grow unexpectedly
4. **Cache Hit Rate**: Template cache usage effectiveness

### Error Tracking

Add error logging to `DynamicComponentLoader.tsx`:

```typescript
catch (error) {
  // Log to your error tracking service (Sentry, Datadog, etc.)
  console.error('Failed to load remote', { remoteName, error })
  onErrorRef.current?.(error as Error)
}
```

## Security Considerations

### 1. CORS Configuration

**Never use `Access-Control-Allow-Origin: *` in production**

Current implementation only allows configured origins in production:

```typescript
// backend/src/staticServer.ts
if (process.env.NODE_ENV !== 'production') {
  res.set('Access-Control-Allow-Origin', '*') // Dev only
}
```

### 2. Content Security Policy (CSP)

If using CSP headers, allow:
- `script-src`: Your remote base URL
- `connect-src`: API and remote URLs
- `style-src`: Syncfusion styles

Example:
```
Content-Security-Policy: 
  script-src 'self' https://api.example.com;
  connect-src 'self' https://api.example.com;
  style-src 'self' 'unsafe-inline' https://cdn.syncfusion.com;
```

### 3. Rate Limiting

Add rate limiting to component generation endpoint to prevent abuse.

## Rollback Strategy

If a deployment fails:

1. **Frontend**: Revert to previous version (instant on most CDNs)
2. **Backend API**: Restart with previous code
3. **Generated Remotes**: Keep old remotes - they're cached in `backend/remotes/`

**Important**: Don't delete `backend/remotes/` directory - it contains previously generated components that users might still be viewing.

## Troubleshooting Production Issues

### Remote fails to load

**Symptom**: `Failed to load script resources. #RUNTIME-008`

**Check:**
1. Verify `REMOTE_BASE_URL` matches between backend and frontend
2. Check CORS headers in browser Network tab
3. Ensure remote file exists at expected URL
4. Verify SSL certificate is valid

### CORS errors

**Symptom**: `Access-Control-Allow-Origin` error in console

**Fix:**
1. Add frontend domain to `CORS_ALLOWED_ORIGINS`
2. Restart backend server
3. Clear browser cache

### Components not rendering

**Symptom**: Blank screen, no errors

**Check:**
1. Verify React version matches (19.2.4) between host and remote
2. Check browser console for errors
3. Verify `type: 'esm'` is set in `registerRemotes()`
4. Check Network tab - is remoteEntry.js loading?

### Slow component loading

**Symptom**: Long wait time for first component

**Solutions:**
1. Enable minification in production
2. Use CDN for remotes
3. Add cache headers with long expiry
4. Preload common components

## Scaling Considerations

### Horizontal Scaling

If running multiple backend instances:

1. **Shared File Storage**: Use S3/Azure Blob for `remotes/` directory
2. **Template Cache**: Each instance maintains its own cache (acceptable)
3. **Load Balancer**: Distribute traffic across instances

### Component Cleanup

Add automated cleanup for old remotes:

**Note**: The `cleanOldRemotes` function currently only identifies old remotes but doesn't delete them (deletion logic is commented out for safety). You'll need to implement actual deletion logic based on your requirements.

```typescript
// Run daily via cron job
import { cleanOldRemotes } from '@/utils/services/remoteBuilder'

// Identify remotes older than 7 days (doesn't delete by default)
await cleanOldRemotes(7 * 24 * 60 * 60 * 1000)

// Or manually delete old remotes:
import { rm } from 'fs/promises'
import { join } from 'path'

const remotesDir = join(process.cwd(), 'remotes')
// ... implement your cleanup logic
```

## Cost Optimization

1. **CDN Costs**: Remotes are ~500KB-1MB each, cache them long-term
2. **Storage**: Clean old remotes regularly
3. **Compute**: Template cache eliminates npm install overhead
4. **Bandwidth**: Enable compression on static server

