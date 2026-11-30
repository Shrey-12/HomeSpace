import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'

const envDir = fileURLToPath(new URL('../../', import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '')
  const domain = env.AUTH0_DOMAIN
  const clientId = env.AUTH0_CLIENT_ID
  const audience = env.AUTH0_AUDIENCE
  const auth = domain && clientId && audience &&
    domain !== 'your-tenant.us.auth0.com' && clientId !== 'your-auth0-spa-client-id'
    ? { domain, clientId, audience }
    : null

  return {
    plugins: [react()],
    define: { __HOMESPACE_AUTH__: JSON.stringify(auth) },
    server: {
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${env.PORT || '3001'}`,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  }
})
