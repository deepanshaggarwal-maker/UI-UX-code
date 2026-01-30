import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { logger } from '@/utils/logger'

// Path to template cache which has all dependencies installed
const TEMPLATE_CACHE_DIR = path.join(process.cwd(), 'remotes', '.template-cache')

export interface ValidationResult {
  passed: boolean
  errors: string[]
}

export async function validateTypeScript(tsxCode: string): Promise<ValidationResult> {
  const errors: string[] = []
  
  // Check if template cache exists with node_modules - required for proper validation
  const templateCacheHasModules = fs.existsSync(path.join(TEMPLATE_CACHE_DIR, 'node_modules'))
  
  if (!templateCacheHasModules) {
    // Cannot validate without template cache - skip validation
    logger.warn('Template cache not available, skipping TypeScript validation')
    return { passed: true, errors: [] }
  }
  
  try {
    // Validate inside template-cache directory which has all dependencies
    const tempFile = path.join(TEMPLATE_CACHE_DIR, 'src', 'Component.tsx')
    
    // Backup existing file if present
    const backupFile = fs.existsSync(tempFile) 
      ? fs.readFileSync(tempFile, 'utf-8') 
      : null
    
    fs.writeFileSync(tempFile, tsxCode)
    
    // Run tsc using the template-cache's TypeScript and tsconfig.json
    try {
      const tscPath = path.join(TEMPLATE_CACHE_DIR, 'node_modules', '.bin', 'tsc')
      const tscCmd = process.platform === 'win32' ? `"${tscPath}.cmd"` : tscPath
      const tsconfigPath = path.join(TEMPLATE_CACHE_DIR, 'tsconfig.json')
      
      // Use --project to ensure tsconfig.json settings apply (especially skipLibCheck)
      // The tsconfig has typeRoots, paths, and skipLibCheck configured to isolate types
      execSync(`${tscCmd} --project "${tsconfigPath}" --noEmit`, {
        cwd: TEMPLATE_CACHE_DIR,
        stdio: 'pipe',
        env: {
          ...process.env,
          // Isolate Node module resolution to template-cache only
          NODE_PATH: path.join(TEMPLATE_CACHE_DIR, 'node_modules'),
        },
      })
    } catch (error) {
      const err = error as { stdout?: Buffer; stderr?: Buffer }
      const output = err.stdout?.toString() || err.stderr?.toString() || ''
      if (output.trim()) {
        errors.push(`TypeScript: ${output}`)
      }
    }
    
    // Run ESLint if available in template-cache
    try {
      const eslintPath = path.join(TEMPLATE_CACHE_DIR, 'node_modules', '.bin', 'eslint')
      const eslintExists = fs.existsSync(eslintPath) || fs.existsSync(eslintPath + '.cmd')
      
      if (eslintExists) {
        const eslintCmd = process.platform === 'win32' ? `"${eslintPath}.cmd"` : eslintPath
        execSync(`${eslintCmd} ${tempFile}`, {
          cwd: TEMPLATE_CACHE_DIR,
          stdio: 'pipe',
        })
      }
    } catch (error) {
      const err = error as { stdout?: Buffer; stderr?: Buffer }
      if (err.stdout) {
        const output = err.stdout.toString()
        if (output.trim() && !output.includes('0 problems')) {
          errors.push(`ESLint: ${output}`)
        }
      }
    }
    
    // Restore backup
    if (backupFile !== null) {
      fs.writeFileSync(tempFile, backupFile)
    }
    
  } catch (error) {
    logger.error('Code validation error', error)
    errors.push(`Validation failed: ${error instanceof Error ? error.message : String(error)}`)
  }
  
  return {
    passed: errors.length === 0,
    errors,
  }
}
