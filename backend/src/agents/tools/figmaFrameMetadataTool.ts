import { DynamicStructuredTool } from '@langchain/core/tools'
import { z } from 'zod'
import { logger } from '../../utils/logger'
import { figmaMcpClient } from './figmaMcpClient'
import type { FigmaFrameMetadata } from '../../models/figma'

/**
 * Figma Frame Metadata Tool for Agent
 * 
 * Allows the agent to fetch Figma frame metadata via MCP.
 * Returns structured layout information and suggested components.
 * 
 * Usage in agent:
 * - User provides Figma file URL + frame name
 * - Agent calls this tool to get frame structure
 * - Frame metadata is included in prompt context for generation
 */

// Input schema
const FigmaFrameMetadataInputSchema = z.object({
  fileUrl: z.string().url().describe('Figma file URL (e.g., https://www.figma.com/file/ABC123/MyFile)'),
  frameName: z.string().min(1).describe('Name of the frame to fetch from Figma file'),
})

/**
 * Fetch Figma frame metadata
 * Returns layout structure, nodes, and suggested components
 */
export const figmaFrameMetadataTool = new DynamicStructuredTool({
  name: 'fetchFigmaFrameMetadata',
  description: 'Fetch Figma frame metadata via MCP. Returns layout structure, nodes, and suggested Syncfusion components based on frame content. Use this when user provides a Figma file URL and frame name.',
  schema: FigmaFrameMetadataInputSchema,
  
  func: async ({ fileUrl, frameName }): Promise<string> => {
    logger.info('[figmaFrameMetadataTool] Fetching Figma frame metadata', { fileUrl, frameName })

    try {
      // Fetch metadata via MCP client
      const metadata: FigmaFrameMetadata = await figmaMcpClient.fetchFrameMetadata(fileUrl, frameName)

      // Return structured JSON for agent consumption
      const response = {
        success: true,
        data: {
          fileKey: metadata.fileKey,
          frameName: metadata.frameName,
          frameId: metadata.frameId,
          layout: metadata.layout,
          nodesCount: metadata.nodes.length,
          nodes: metadata.nodes.map(node => ({
            id: node.id,
            name: node.name,
            type: node.type,
            width: node.width,
            height: node.height,
            layoutMode: node.layoutMode,
          })),
          suggestedComponents: metadata.suggestedComponents || [],
          suggestedLayout: metadata.suggestedLayout || 'custom',
        },
        message: `Retrieved Figma frame "${frameName}" from file ${metadata.fileKey}. Found ${metadata.nodes.length} nodes. Suggested layout: ${metadata.suggestedLayout}. Suggested components: ${metadata.suggestedComponents?.join(', ') || 'none'}.`
      }

      logger.info('[figmaFrameMetadataTool] Metadata retrieved successfully', { 
        fileKey: metadata.fileKey,
        frameName: metadata.frameName,
        nodesCount: metadata.nodes.length 
      })

      return JSON.stringify(response, null, 2)
    } catch (error) {
      logger.error('[figmaFrameMetadataTool] Failed to fetch Figma metadata', { 
        fileUrl, 
        frameName, 
        error 
      })

      const errorResponse = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error fetching Figma metadata',
        message: 'Failed to retrieve Figma frame metadata. Please verify the file URL and frame name, or check if the MCP server is available.'
      }

      return JSON.stringify(errorResponse, null, 2)
    }
  }
})

/**
 * Health check tool for Figma MCP connection
 * Useful for debugging MCP availability
 */
export const figmaMcpHealthCheckTool = new DynamicStructuredTool({
  name: 'checkFigmaMcpHealth',
  description: 'Check health status of Figma MCP server connection. Use this to verify MCP availability before attempting to fetch frame metadata.',
  schema: z.object({}),
  
  func: async (): Promise<string> => {
    logger.info('[figmaMcpHealthCheckTool] Checking MCP health')

    try {
      const health = await figmaMcpClient.healthCheck()
      
      const response = {
        status: health.status,
        message: health.message,
        timestamp: new Date().toISOString()
      }

      return JSON.stringify(response, null, 2)
    } catch (error) {
      logger.error('[figmaMcpHealthCheckTool] Health check failed', { error })
      
      return JSON.stringify({
        status: 'error',
        message: 'MCP health check failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      }, null, 2)
    }
  }
})

// Export tools array for easy integration with agent
export const figmaTools = [
  figmaFrameMetadataTool,
  figmaMcpHealthCheckTool,
]
