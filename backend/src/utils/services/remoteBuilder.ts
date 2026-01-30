import { writeFile, mkdir, readFile, cp, readdir, stat, symlink, rm } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { logger } from '@/utils/logger'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

const REMOTES_DIR = join(process.cwd(), 'remotes')
const REMOTE_TEMPLATES_DIR = join(process.cwd(), 'remote-templates')
const TEMPLATE_CACHE_DIR = join(REMOTES_DIR, '.template-cache')

/**
 * Extract npm package names from import statements in TSX code
 * Returns packages that need to be installed (not React, not relative imports)
 */
function extractPackageDependencies(tsxCode: string): string[] {
  const imports = new Set<string>()
  
  // Match: import ... from 'package-name' or import ... from "@scope/package-name"
  const importRegex = /import\s+(?:[\w{},\s*]+)\s+from\s+['"]([^'"]+)['"]/g
  
  let match
  while ((match = importRegex.exec(tsxCode)) !== null) {
    const importPath = match[1]
    
    // Skip relative imports (./file or ../file)
    if (importPath.startsWith('.')) continue
    
    // Skip React (already in template)
    if (importPath === 'react' || importPath === 'react-dom') continue
    
    // Skip Syncfusion packages (already in template)
    if (importPath.startsWith('@syncfusion/')) continue
    
    // Extract package name (handle scoped packages like @scope/package)
    // For scoped: @scope/package/subpath -> @scope/package
    // For normal: package/subpath -> package
    let packageName = importPath
    if (importPath.startsWith('@')) {
      const parts = importPath.split('/')
      packageName = `${parts[0]}/${parts[1]}`
    } else {
      packageName = importPath.split('/')[0]
    }
    
    imports.add(packageName)
  }
  
  return Array.from(imports)
}

/**
 * Check if additional dependencies need to be installed
 * Returns true if component imports packages not in the template cache
 */
async function needsAdditionalDependencies(
  tsxCode: string, 
  remoteDir: string
): Promise<{ needed: boolean; packages: string[] }> {
  const requiredPackages = extractPackageDependencies(tsxCode)
  
  if (requiredPackages.length === 0) {
    return { needed: false, packages: [] }
  }
  
  // Check if packages exist in node_modules
  const missingPackages: string[] = []
  for (const pkg of requiredPackages) {
    const pkgPath = join(remoteDir, 'node_modules', pkg)
    if (!existsSync(pkgPath)) {
      missingPackages.push(pkg)
    }
  }
  
  return {
    needed: missingPackages.length > 0,
    packages: missingPackages
  }
}

/**
 * Install additional dependencies if needed
 */
async function installAdditionalDependencies(
  remoteDir: string,
  packages: string[]
): Promise<void> {
  if (packages.length === 0) return
  
  logger.info('Installing additional dependencies', { packages })
  
  // Install packages one by one or all at once
  const packageList = packages.join(' ')
  await execAsync(`npm install ${packageList} --legacy-peer-deps`, { 
    cwd: remoteDir 
  })
  
  logger.info('Additional dependencies installed', { packages })
}

/**
 * Build a Module Federation remote for a generated component
 * @param componentId Unique identifier following naming convention (e.g., Generated_abc123def456_v2_0_0)
 * @param tsxCode The TSX code to build as remote
 * @param options Optional build options
 * @param options.forceRebuild Force rebuild even if cached (used for refinements)
 * @returns Remote entry URL and metadata
 */
export async function buildRemote(
  componentId: string,
  tsxCode: string,
  options?: { forceRebuild?: boolean }
): Promise<{ remoteUrl: string; remoteName: string; success: boolean; error?: string; cached?: boolean }> {
  try {
    const { forceRebuild = false } = options || {}
    logger.info('Building Module Federation remote', { componentId, forceRebuild })
    
    const remoteDir = join(REMOTES_DIR, componentId)
    const distDir = join(remoteDir, 'dist')
    const remoteEntryPath = join(distDir, 'remoteEntry.js')
    
    // Check if this component was already built (cache hit)
    // Skip cache if forceRebuild is true (used for refinements)
    if (!forceRebuild && existsSync(remoteEntryPath)) {
      logger.info('Using cached remote build', { componentId })
      
      const remoteUrl = `/remotes/${componentId}/dist/remoteEntry.js`
      return {
        success: true,
        remoteUrl,
        remoteName: componentId,
        cached: true
      }
    }
    
    // If forceRebuild and dist exists, clean it first
    if (forceRebuild && existsSync(distDir)) {
      logger.info('Cleaning existing dist for rebuild', { componentId })
      await rm(distDir, { recursive: true, force: true })
    }
    
    // Cache miss - build the component
    logger.info('Cache miss - building new remote', { componentId })
    
    // Copy entire template cache (including node_modules) - fast!
    await copyFromTemplateCache(remoteDir)
    
    // Update config files with actual componentId
    await copyTemplate('remote-package.json', join(remoteDir, 'package.json'), componentId)
    await copyTemplate('remote-vite.config.ts', join(remoteDir, 'vite.config.ts'), componentId)
    await copyTemplate('remote-index.html', join(remoteDir, 'index.html'), componentId)
    // tsconfig.json doesn't need componentId, but copy for consistency
    await copyTemplate('remote-tsconfig.json', join(remoteDir, 'tsconfig.json'), componentId)
    
    // Write the actual component code
    const srcDir = join(remoteDir, 'src')
    await writeFile(join(srcDir, 'Component.tsx'), tsxCode, 'utf-8')
    
    // Check if component needs additional dependencies
    const depCheck = await needsAdditionalDependencies(tsxCode, remoteDir)
    if (depCheck.needed) {
      logger.warn('Component requires additional dependencies not in template cache', {
        componentId,
        packages: depCheck.packages
      })
      await installAdditionalDependencies(remoteDir, depCheck.packages)
    }
    
    // Build remote with Vite
    logger.info('Building remote with Vite', { componentId })
    const { stdout, stderr } = await execAsync('npm run build', { 
      cwd: remoteDir,
      env: { ...process.env, NODE_ENV: 'production' }
    })
    
    if (stderr && !stderr.includes('vite')) {
      logger.warn('Build warnings', { componentId, stderr })
    }
    
    logger.info('Remote build completed', { componentId, stdout })
    
    // Verify build output (distDir and remoteEntryPath already declared above)
    if (!existsSync(remoteEntryPath)) {
      throw new Error('Remote entry file not generated')
    }
    
    // Return remote URL (served by static server)
    const remoteUrl = `/remotes/${componentId}/dist/remoteEntry.js`
    
    return {
      success: true,
      remoteUrl,
      remoteName: componentId,
      cached: false
    }
  } catch (error) {
    logger.error('Remote build failed', { 
      componentId, 
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    })
    
    return {
      success: false,
      remoteUrl: '',
      remoteName: componentId,
      error: error instanceof Error ? error.message : 'Unknown error during remote build'
    }
  }
}

/**Initialize template cache with pre-installed dependencies
 * This is called once to create a reusable template with node_modules
 */
async function initializeTemplateCache(): Promise<void> {
  if (existsSync(join(TEMPLATE_CACHE_DIR, 'node_modules'))) {
    logger.debug('Template cache already initialized')
    return
  }

  logger.info('Initializing template cache (first-time setup)...')
  
  await mkdir(TEMPLATE_CACHE_DIR, { recursive: true })
  
  // Copy template files
  await copyTemplate('remote-package.json', join(TEMPLATE_CACHE_DIR, 'package.json'), 'template-cache')
  await copyTemplate('remote-vite.config.ts', join(TEMPLATE_CACHE_DIR, 'vite.config.ts'), 'template-cache')
  await copyTemplate('remote-tsconfig.json', join(TEMPLATE_CACHE_DIR, 'tsconfig.json'), 'template-cache')
  await copyTemplate('remote-index.html', join(TEMPLATE_CACHE_DIR, 'index.html'), 'template-cache')
  await copyTemplate('remote-.npmrc', join(TEMPLATE_CACHE_DIR, '.npmrc'), 'template-cache')
  
  // Create placeholder src directory
  await mkdir(join(TEMPLATE_CACHE_DIR, 'src'), { recursive: true })
  await writeFile(
    join(TEMPLATE_CACHE_DIR, 'src', 'Component.tsx'),
    'export default function Component() { return <div>Template</div> }',
    'utf-8'
  )
  
  // Install dependencies once
  logger.info('Installing dependencies in template cache (this may take 30-60s)...')
  await execAsync('npm install', { cwd: TEMPLATE_CACHE_DIR })
  
  logger.info('Template cache initialized successfully')
}

/**
 * Copy the entire template cache to a new remote directory
 * Uses symlink for node_modules (much faster than copying ~500MB)
 */
async function copyFromTemplateCache(targetDir: string): Promise<void> {
  // Ensure template cache exists
  await initializeTemplateCache()
  
  logger.info('Copying from template cache', { targetDir })
  
  // Create target directory
  await mkdir(targetDir, { recursive: true })
  await mkdir(join(targetDir, 'src'), { recursive: true })
  
  // Copy only the small files (not node_modules)
  const filesToCopy = ['package.json', 'vite.config.ts', 'tsconfig.json', 'index.html', '.npmrc']
  for (const file of filesToCopy) {
    const srcPath = join(TEMPLATE_CACHE_DIR, file)
    const destPath = join(targetDir, file)
    if (existsSync(srcPath)) {
      await cp(srcPath, destPath, { force: true })
    }
  }
  
  // Copy src directory placeholder
  const srcComponentPath = join(TEMPLATE_CACHE_DIR, 'src', 'Component.tsx')
  if (existsSync(srcComponentPath)) {
    await cp(srcComponentPath, join(targetDir, 'src', 'Component.tsx'), { force: true })
  }
  
  // Create symlink for node_modules (the big performance win!)
  const nodeModulesSource = join(TEMPLATE_CACHE_DIR, 'node_modules')
  const nodeModulesTarget = join(targetDir, 'node_modules')
  
  if (!existsSync(nodeModulesTarget)) {
    // Use 'junction' on Windows (doesn't require admin), 'dir' on Unix
    const symlinkType = process.platform === 'win32' ? 'junction' : 'dir'
    await symlink(nodeModulesSource, nodeModulesTarget, symlinkType)
    logger.debug('Created node_modules symlink', { 
      from: nodeModulesSource, 
      to: nodeModulesTarget,
      type: symlinkType,
      platform: process.platform
    })
  }
}

/**
 * 
 * Copy template file and replace placeholders
 */
async function copyTemplate(
  templateName: string, 
  targetPath: string, 
  componentId: string
): Promise<void> {
  const templatePath = join(REMOTE_TEMPLATES_DIR, templateName)
  let content = await readFile(templatePath, 'utf-8')
  
  // Replace placeholders
  content = content.replace(/\{\{componentId\}\}/g, componentId)
  
  // Replace REMOTE_BASE_URL from environment
  const remoteBaseUrl = process.env.REMOTE_BASE_URL || 'http://localhost:3002'
  content = content.replace(/\{\{remoteBaseUrl\}\}/g, remoteBaseUrl)
  
  await writeFile(targetPath, content, 'utf-8')
}

/**
 * Clean old remotes (optional - for cleanup)
 * Preserves the .template-cache directory
 */
export async function cleanOldRemotes(maxAge: number = 24 * 60 * 60 * 1000): Promise<void> {
  try {
    if (!existsSync(REMOTES_DIR)) {
      return
    }

    const now = Date.now()
    const entries = await readdir(REMOTES_DIR)

    for (const entry of entries) {
      // Skip template cache
      if (entry === '.template-cache') {
        continue
      }

      const entryPath = join(REMOTES_DIR, entry)
      const stats = await stat(entryPath)

      if (stats.isDirectory() && (now - stats.mtimeMs) > maxAge) {
        logger.info('Cleaning old remote', { remote: entry, age: now - stats.mtimeMs })
        // Note: Consider using a safer approach like moving to trash
        // await rm(entryPath, { recursive: true, force: true })
      }
    }
  } catch (error) {
    logger.error('Failed to clean old remotes', { error })
  }
}

/**
 * Wait for remote to be fully built and ready to load
 * Polls for the remote file existence with timeout
 */
export async function waitForRemoteReady(
  componentId: string,
  timeoutMs: number = 30000
): Promise<{ ready: boolean; error?: string }> {
  const remoteDir = join(REMOTES_DIR, componentId)
  const remoteEntryPath = join(remoteDir, 'dist', 'remoteEntry.js')
  
  const startTime = Date.now()
  
  while (Date.now() - startTime < timeoutMs) {
    if (existsSync(remoteEntryPath)) {
      logger.info('Remote is ready', { componentId })
      return { ready: true }
    }
    
    // Wait 100ms before checking again
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  return {
    ready: false,
    error: `Remote not ready after ${timeoutMs}ms`
  }
}

/**
 * Check if a remote is ready (non-blocking)
 */
export function isRemoteReady(componentId: string): boolean {
  const remoteDir = join(REMOTES_DIR, componentId)
  const remoteEntryPath = join(remoteDir, 'dist', 'remoteEntry.js')
  return existsSync(remoteEntryPath)
}

/**
 * Clear template cache (useful for updates or troubleshooting)
 */
export async function clearTemplateCache(): Promise<void> {
  if (existsSync(TEMPLATE_CACHE_DIR)) {
    logger.info('Clearing template cache')
    const { rm } = await import('fs/promises')
    await rm(TEMPLATE_CACHE_DIR, { recursive: true, force: true })
    logger.info('Template cache cleared')
  }
}
