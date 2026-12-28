import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'

const envDir = fileURLToPath(new URL('../../', import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '')
  const domain = env.VITE_AUTH0_DOMAIN || env.AUTH0_DOMAIN
  const clientId = env.VITE_AUTH0_CLIENT_ID || env.AUTH0_CLIENT_ID
  const audience = env.VITE_AUTH0_AUDIENCE || env.AUTH0_AUDIENCE
  const auth = domain && clientId && audience &&
    domain !== 'your-tenant.us.auth0.com' && clientId !== 'your-auth0-spa-client-id'
    ? { domain, clientId, audience }
    : null

  return {
    plugins: [
      react(),
      {
        name: 'homespace-local-auth-origin',
        configureServer(server) {
          // Start OAuth on the registered origin so the callback retains the PKCE session.
          if (!auth || env.WEB_ORIGIN !== 'http://localhost:5173') return
          server.middlewares.use((req, res, next) => {
            if (req.headers.host !== '127.0.0.1:5173' || req.method !== 'GET' ||
                !req.url?.startsWith('/') || req.url.startsWith('/api/')) return next()
            res.writeHead(302, { Location: env.WEB_ORIGIN + req.url })
            res.end()
          })
        },
      },
    ],
    define: { __HOMESPACE_AUTH__: JSON.stringify(auth) },
    server: {
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${env.API_PORT || '3001'}`,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  }
})
