import { httpClient } from './httpClient'

export interface GenerateScreenRequest {
  prompt: string
  templateId?: string
  figma?: {
    fileUrl: string
    frameIdOrName: string
  }
}

export interface GenerationRequest {
  id: string
  prompt: string
  status: 'queued' | 'running' | 'succeeded' | 'failed'
  createdAt: string
  completedAt?: string
}

export interface GenerationResult {
  componentName: string
  tsxCode: string
  imports: string[]
  metadata: {
    model: string
    template?: string
    timestamps: Record<string, string>
  }
  validation: {
    passed: boolean
    errors: string[]
  }
}

export interface GenerationStatusResponse {
  request: GenerationRequest
  result?: GenerationResult
}

class GenerationService {
  async generateScreen(data: GenerateScreenRequest): Promise<GenerationRequest> {
    return httpClient.post<GenerationRequest>('/api/generate/screen', data)
  }

  async getStatus(requestId: string): Promise<GenerationStatusResponse> {
    return httpClient.get<GenerationStatusResponse>(`/api/generate/requests/${requestId}`)
  }
}

export const generationService = new GenerationService()
