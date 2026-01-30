import { federation } from '@module-federation/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '{{remoteBaseUrl}}/remotes/{{componentId}}/dist/',
  plugins: [
    react(),
    federation({
      name: '{{componentId}}',
      filename: 'remoteEntry.js',
      exposes: {
        './Component': './src/Component.tsx'
      },
      // Disable TypeScript declaration generation (not needed at runtime)
      dts: false,
      shared: {
        // Share React from host
        react: { 
          singleton: true, 
          import: false,
          requiredVersion: '^19.0.0'
        },
        'react-dom': { 
          singleton: true, 
          import: false,
          requiredVersion: '^19.0.0'
        },
        'react/jsx-runtime': {
          singleton: true,
          import: false,
          requiredVersion: '^19.0.0',
        },
        // Share Syncfusion base from host so license registration is shared
        '@syncfusion/ej2-base': {
          singleton: true,
          import: false,
          requiredVersion: '^32.0.0',
        },
        // Share Syncfusion React base from host (all ej2-react-* packages depend on this)
        '@syncfusion/ej2-react-base': {
          singleton: true,
          import: false,
          requiredVersion: '^32.0.0',
        },
      },
    }),
  ],
  build: {
    target: 'es2022',
    minify: 'esbuild', // Use esbuild for fast minification
    cssCodeSplit: false,
    sourcemap: false, // Skip sourcemaps for faster builds
    reportCompressedSize: false, // Skip gzip calculation (~1-2s savings)
    chunkSizeWarningLimit: 3000, // Suppress warning for large Syncfusion chunks
  },
})
