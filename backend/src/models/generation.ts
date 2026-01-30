import {
  GenerateScreenRequestSchema,
  GenerationRequest,
  GenerationResult,
  GenerateScreenRequest,
} from './schemas'

export type { GenerationRequest, GenerationResult, GenerateScreenRequest }

// Additional generation-specific validation
export function validateGenerationRequest(data: unknown): GenerateScreenRequest {
  return GenerateScreenRequestSchema.parse(data)
}
