# LLM Provider Integration

This framework supports three LLM providers:
1. **OpenAI** - Standard OpenAI API (api.openai.com)
2. **Google Gemini** - Google's Gemini models
3. **Foundry (Azure OpenAI)** - Azure-hosted OpenAI models (default)

All three providers are fully implemented and can be switched at runtime via the Settings UI or API.

## Configuration

### Backend Environment Variables

Add the following to your `backend/.env` file (choose ONE provider):

#### Option 1: OpenAI

```env
OPENAI_API_KEY=your-openai-api-key-here
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o  # or gpt-4o-mini, gpt-3.5-turbo, etc.
```

**OpenAI Variables:**
- **OPENAI_API_KEY**: Your OpenAI API key from platform.openai.com
- **LLM_MODEL**: Model name (e.g., `gpt-4o`, `gpt-4o-mini`, `gpt-3.5-turbo`)

#### Option 2: Google Gemini

```env
GOOGLE_API_KEY=your-google-api-key-here
LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.0-flash-exp  # or gemini-1.5-pro, etc.
```

**Gemini Variables:**
- **GOOGLE_API_KEY**: Your Google AI API key from ai.google.dev
- **LLM_MODEL**: Model name (e.g., `gemini-2.0-flash-exp`, `gemini-1.5-pro`)

#### Option 3: Azure OpenAI (Foundry)

```env
# Azure OpenAI Configuration (via Foundry provider)
FOUNDRY_API_KEY=your-azure-openai-api-key-here
FOUNDRY_BASE_URL=https://your-resource.openai.azure.com
LLM_PROVIDER=foundry
LLM_MODEL=your-deployment-name  # Azure deployment name, NOT model name (e.g., gpt-4o)
```

### Required Variables

- **FOUNDRY_API_KEY**: Your Azure OpenAI API key (found in Azure Portal under Keys and Endpoint)
- **FOUNDRY_BASE_URL**: The base URL for your Azure OpenAI resource
  - Example: `https://your-resource.openai.azure.com` (no trailing slash)
  - This is the Azure OpenAI endpoint URL from Azure Portal
  - Format: `https://{your-resource-name}.openai.azure.com`
- **LLM_PROVIDER**: Set to `foundry` to use Azure OpenAI
- **LLM_MODEL**: Your Azure OpenAI **deployment name** (not the model name)
  - Example: `gpt-4o-deployment`, `my-gpt-35-turbo`
  - Found in Azure Portal under Deployments section
  - This is the name you gave when deploying the model, not `gpt-4o` or `gpt-35-turbo`

## How It Works

Foundry LLM integration uses Azure OpenAI service:

1. **Provider Factory**: The `createLLM()` function in `llmProvider.ts` creates a `ChatOpenAI` instance configured with:
   - Azure OpenAI URL format: `{baseURL}/openai/deployments/{model}`
   - API version: `2024-08-01-preview`
   - Custom headers with `api-key` for authentication
   - Temperature: `1` (GPT-5 only supports temperature=1)
   - Selected deployment name as the model

2. **Runtime Switching**: Users can switch between providers (OpenAI, Gemini, Foundry) via:
   - Settings UI at `/settings` in the frontend
   - REST API: `PUT /api/llm-config` with `{ provider: 'foundry', model: 'deployment-name' }`

3. **Type Safety**: The `LLMProvider` enum includes `'foundry'` as a valid option throughout the codebase

## Usage

### Via UI
1. Navigate to Settings page
2. Click "Foundry LLM" button
3. System switches to Foundry provider with configured endpoint

### Via API
```bash
curl -X PUT http://localhost:2024/api/llm-config \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "foundry",
    "model": "gpt-4o"
  }'
```

### Programmatically
```typescript
import { createLLM } from '@/utils/llmProvider'

// Use configured Foundry provider
const llm = createLLM()

// Override with specific config
const customLLM = createLLM({
  provider: 'foundry',
  model: 'your-deployment-name',  // Azure deployment name, not model name
  apiKey: 'override-key',
  baseURL: 'https://your-resource.openai.azure.com'  // No trailing slash
})

// The provider automatically constructs:
// https://your-resource.openai.azure.com/openai/deployments/your-deployment-name
```

## Architecture

::: mermaid
graph TD
    Frontend["Frontend UI<br/>Settings Page"]
    API["REST API<br/>Express Server"]
    ConfigStore["llmConfigStore<br/>Runtime State"]
    Provider["llmProvider<br/>createLLM()"]
    OpenAI["OpenAI<br/>api.openai.com"]
    Gemini["Google Gemini<br/>generativelanguage.googleapis.com"]
    Foundry["Azure AI Foundry<br/>your-resource.openai.azure.com"]

    Frontend -->|PUT /api/llm-config| API
    API -->|updateConfig| ConfigStore
    ConfigStore -->|getCurrentConfig| Provider
    Provider -->|provider openai| OpenAI
    Provider -->|provider gemini| Gemini
    Provider -->|provider foundry| Foundry
:::

## Supported Providers

| Provider | API Key Env Var | Base URL Env Var | Default Model |
|----------|----------------|------------------|---------------|
| OpenAI   | `OPENAI_API_KEY` | N/A (built-in) | `gpt-4o` |
| Gemini   | `GOOGLE_API_KEY` | N/A (built-in) | `gemini-2.0-flash-exp` |
| Foundry  | `FOUNDRY_API_KEY` | `FOUNDRY_BASE_URL` | `gpt-4o` |

## Troubleshooting

### Error: "FOUNDRY_API_KEY is required"
- Ensure `FOUNDRY_API_KEY` is set in `backend/.env`
- Restart the backend server after updating `.env`

### Error: "FOUNDRY_BASE_URL is required"
- Ensure `FOUNDRY_BASE_URL` is set in `backend/.env`
- Verify the URL format matches your Foundry instance

### Connection Issues
- Verify network access to Azure OpenAI resource
- Check API key in Azure Portal (Keys and Endpoint section)
- Ensure the endpoint URL has no trailing slash
- Verify the URL format: `https://{resource}.openai.azure.com`

### Deployment Not Found
- **Error**: "The API deployment for this resource does not exist"
- Verify `LLM_MODEL` is your **deployment name**, not the model name
- Check Azure Portal → Your OpenAI resource → Deployments
- Use the exact deployment name shown in Azure Portal
- Example: If you deployed GPT-4o with name "my-gpt4", use `LLM_MODEL=my-gpt4`

### Temperature Error
- **Note**: GPT-5 models only support `temperature=1`
- The provider automatically sets this for Foundry/Azure OpenAI
- Do not override temperature in LLM options for Foundry provider

## Implementation Details

### Azure OpenAI URL Construction

The provider automatically constructs the Azure OpenAI URL:

```typescript
// Input:
FOUNDRY_BASE_URL=https://my-resource.openai.azure.com
LLM_MODEL=my-gpt4-deployment

// Constructed URL:
https://my-resource.openai.azure.com/openai/deployments/my-gpt4-deployment

// With query parameters:
?api-version=2024-08-01-preview

// Headers:
api-key: {your-api-key}
```

### Temperature Settings

- **GPT-5 models**: Only support `temperature=1` (hardcoded)
- **Other providers**: Default `temperature=0.1` for consistency
- **Override**: Pass `options.temperature` to `createLLM()`

### API Endpoint

The `/api/llm-config` endpoint:
- **GET**: Returns current provider and model (never exposes API keys)
- **PUT**: Updates provider and model at runtime (for testing)
- **Note**: API keys are read from `.env` only, not stored in runtime config

## Future Enhancements

- [ ] Auto-discovery of available Foundry models
- [ ] Model configuration UI (not just provider selection)
- [ ] Custom headers support for advanced Foundry configurations
- [ ] Foundry-specific features (workspace context, object integration)
