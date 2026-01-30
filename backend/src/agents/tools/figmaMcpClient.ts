import { logger } from '../../utils/logger'
import type { FigmaFrameMetadata, FigmaNode } from '../../models/figma'

/**
 * MCP Client for Figma Integration
 * 
 * This client wraps the Model Context Protocol (MCP) for Figma.
 * In a production environment, this would connect to a Figma MCP server
 * that provides structured access to Figma files and frames.
 * 
 * For POC/MVP:
 * - Simulates MCP responses with mock data
 * - Returns structured frame metadata
 * - Handles errors gracefully
 * 
 * Future: Replace with actual MCP server connection
 */

export interface FigmaMcpConfig {
  mcpServerUrl?: string // Future: MCP server endpoint
  apiToken?: string // Figma personal access token (if direct API)
  timeout?: number
}

export class FigmaMcpClient {
  private config: FigmaMcpConfig

  constructor(config: FigmaMcpConfig = {}) {
    this.config = {
      timeout: 10000,
      ...config,
    }
    logger.info('[FigmaMcpClient] Initialized', { config: this.config })
  }

  /**
   * Fetch frame metadata from Figma via MCP
   * 
   * @param fileUrl - Figma file URL (e.g., https://www.figma.com/file/ABC123/MyFile)
   * @param frameName - Name of the frame to fetch
   * @returns Frame metadata with layout and node structure
   */
  async fetchFrameMetadata(fileUrl: string, frameName: string): Promise<FigmaFrameMetadata> {
    logger.info('[FigmaMcpClient] Fetching frame metadata', { fileUrl, frameName })

    // Extract file key from URL
    const fileKey = this.extractFileKey(fileUrl)
    if (!fileKey) {
      throw new Error('Invalid Figma file URL. Expected format: https://www.figma.com/file/{fileKey}/{fileName}')
    }

    // TODO: Replace with actual MCP call
    // For now, return mock metadata for POC
    const mockMetadata = this.getMockFrameMetadata(fileKey, frameName)
    
    logger.info('[FigmaMcpClient] Frame metadata retrieved', { 
      fileKey, 
      frameName, 
      nodesCount: mockMetadata.nodes.length 
    })

    return mockMetadata
  }

  /**
   * Extract file key from Figma URL
   * Supports formats:
   * - https://www.figma.com/file/ABC123/MyFile
   * - https://www.figma.com/design/ABC123/MyFile
   */
  private extractFileKey(url: string): string | null {
    try {
      const urlObj = new URL(url)
      const pathParts = urlObj.pathname.split('/')
      
      // Expected: ['', 'file' or 'design', 'fileKey', ...]
      if ((pathParts[1] === 'file' || pathParts[1] === 'design') && pathParts[2]) {
        return pathParts[2]
      }
      
      return null
    } catch (err) {
      logger.error('[FigmaMcpClient] Invalid URL', { url, error: err })
      return null
    }
  }

  /**
   * Generate mock frame metadata for POC
   * Future: Remove when MCP integration is complete
   */
  private getMockFrameMetadata(fileKey: string, frameName: string): FigmaFrameMetadata {
    // Simulate different frame types based on name
    const isListDetail = frameName.toLowerCase().includes('list') || frameName.toLowerCase().includes('detail')
    const isDashboard = frameName.toLowerCase().includes('dashboard') || frameName.toLowerCase().includes('metrics')
    const isForm = frameName.toLowerCase().includes('form') || frameName.toLowerCase().includes('create')

    const mockNodes: FigmaNode[] = []

    if (isListDetail) {
      mockNodes.push(
        {
          id: 'header-1',
          name: 'Header',
          type: 'FRAME',
          width: 1200,
          height: 60,
          layoutMode: 'HORIZONTAL',
          children: []
        },
        {
          id: 'grid-1',
          name: 'Data Grid',
          type: 'FRAME',
          width: 800,
          height: 600,
          layoutMode: 'VERTICAL',
          children: []
        },
        {
          id: 'detail-1',
          name: 'Detail Panel',
          type: 'FRAME',
          width: 400,
          height: 600,
          layoutMode: 'VERTICAL',
          children: []
        }
      )
    } else if (isDashboard) {
      mockNodes.push(
        {
          id: 'chart-1',
          name: 'Sales Chart',
          type: 'FRAME',
          width: 600,
          height: 300,
          children: []
        },
        {
          id: 'chart-2',
          name: 'Metrics Chart',
          type: 'FRAME',
          width: 600,
          height: 300,
          children: []
        },
        {
          id: 'grid-1',
          name: 'Recent Orders',
          type: 'FRAME',
          width: 1200,
          height: 400,
          children: []
        }
      )
    } else if (isForm) {
      mockNodes.push(
        {
          id: 'input-1',
          name: 'Name Input',
          type: 'FRAME',
          width: 400,
          height: 40,
          children: []
        },
        {
          id: 'input-2',
          name: 'Email Input',
          type: 'FRAME',
          width: 400,
          height: 40,
          children: []
        },
        {
          id: 'button-1',
          name: 'Submit Button',
          type: 'FRAME',
          width: 120,
          height: 40,
          children: []
        }
      )
    } else {
      // Generic frame
      mockNodes.push({
        id: 'container-1',
        name: 'Container',
        type: 'FRAME',
        width: 1200,
        height: 800,
        layoutMode: 'VERTICAL',
        children: []
      })
    }

    return {
      fileKey,
      frameName,
      frameId: `frame-${fileKey}-${frameName.replace(/\s+/g, '-').toLowerCase()}`,
      layout: {
        width: 1200,
        height: 800,
        layoutMode: 'HORIZONTAL'
      },
      nodes: mockNodes,
      suggestedComponents: this.getSuggestedComponents(frameName),
      suggestedLayout: this.getSuggestedLayout(frameName)
    }
  }

  /**
   * Suggest Syncfusion components based on frame name/content
   */
  private getSuggestedComponents(frameName: string): string[] {
    const lower = frameName.toLowerCase()
    const suggestions: string[] = []

    if (lower.includes('grid') || lower.includes('table') || lower.includes('list')) {
      suggestions.push('GridComponent')
    }
    if (lower.includes('chart') || lower.includes('graph') || lower.includes('metrics')) {
      suggestions.push('ChartComponent')
    }
    if (lower.includes('form') || lower.includes('input')) {
      suggestions.push('TextBoxComponent')
    }
    if (lower.includes('calendar') || lower.includes('schedule')) {
      suggestions.push('ScheduleComponent')
    }
    if (lower.includes('kanban')) {
      suggestions.push('KanbanComponent')
    }
    if (lower.includes('tree')) {
      suggestions.push('TreeViewComponent')
    }

    return suggestions.length > 0 ? suggestions : ['GridComponent'] // Default
  }

  /**
   * Suggest layout template based on frame name/structure
   */
  private getSuggestedLayout(frameName: string): 'list-detail' | 'dashboard' | 'form' | 'wizard' | 'master-detail' | 'kanban' | 'calendar' | 'custom' {
    const lower = frameName.toLowerCase()

    if (lower.includes('list') && lower.includes('detail')) return 'list-detail'
    if (lower.includes('dashboard') || lower.includes('metrics')) return 'dashboard'
    if (lower.includes('form') || lower.includes('create') || lower.includes('edit')) return 'form'
    if (lower.includes('wizard') || lower.includes('step')) return 'wizard'
    if (lower.includes('master') && lower.includes('detail')) return 'master-detail'
    if (lower.includes('kanban')) return 'kanban'
    if (lower.includes('calendar') || lower.includes('schedule')) return 'calendar'

    return 'custom'
  }

  /**
   * Health check for MCP connection
   * Future: Ping MCP server
   */
  async healthCheck(): Promise<{ status: 'ok' | 'error', message: string }> {
    try {
      // TODO: Replace with actual MCP health check
      logger.info('[FigmaMcpClient] Health check - using mock mode')
      return { status: 'ok', message: 'MCP client initialized (mock mode)' }
    } catch (err) {
      logger.error('[FigmaMcpClient] Health check failed', { error: err })
      return { status: 'error', message: 'MCP server unavailable' }
    }
  }
}

// Export singleton instance
export const figmaMcpClient = new FigmaMcpClient({
  mcpServerUrl: process.env.FIGMA_MCP_SERVER_URL,
  apiToken: process.env.FIGMA_API_TOKEN,
})
