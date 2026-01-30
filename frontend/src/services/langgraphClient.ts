import { LANGGRAPH_URL } from '@/constants'

// Placeholder for LangGraph client
// Will be implemented with useStream and streaming logic in Phase 5 (US3)

export class LangGraphClient {
  // Future: baseURL will be used for LangGraph streaming
  private baseURL: string

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  getBaseURL(): string {
    return this.baseURL
  }

  // Stream connection methods will be added
}

export const langgraphClient = new LangGraphClient(LANGGRAPH_URL)
