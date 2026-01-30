import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { federation } from '@module-federation/vite'

export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '')
  const remoteBaseUrl = env.VITE_REMOTE_BASE_URL || 'http://localhost:3002'

  return {
    plugins: [
      react(),
      federation({
        name: 'genui-host',
        remotes: {},
        shared: {
          // Share React and Syncfusion base (for license) as singletons
          react: {
            singleton: true,
            requiredVersion: '^18.3.1',
          },
          'react-dom': {
            singleton: true,
            requiredVersion: '^18.3.1',
          },
          'react/jsx-runtime': {
            singleton: true,
            requiredVersion: '^18.3.1',
          },
          // Share Syncfusion base as singleton so license registration is shared across all remotes
          '@syncfusion/ej2-base': {
            singleton: true,
            requiredVersion: '^32.0.0',
          },
          // Share Syncfusion React base as singleton (all ej2-react-* packages depend on this)
          '@syncfusion/ej2-react-base': {
            singleton: true,
            requiredVersion: '^32.0.0',
          },
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: remoteBaseUrl,
          changeOrigin: true,
        },
        // Proxy Module Federation remotes
        '/remotes': {
          target: remoteBaseUrl,
          changeOrigin: true,
        },
      },
      fs: {
        // Allow serving files from Backend directory
        allow: ['..'],
      },
    },
    build: {
      modulePreload: false,
      target: 'es2022', // Required for top-level await (Module Federation)
      minify: false,
      cssCodeSplit: false,
    },
  }
})
