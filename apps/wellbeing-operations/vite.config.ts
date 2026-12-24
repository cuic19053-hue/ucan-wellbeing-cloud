import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/api.mjs'

export default defineConfig(({ mode }) => {
  const settings = loadEnv(mode, process.cwd(), 'DEEPSEEK_')
  const mount = server => server.middlewares.use('/api', createApi(settings))
  return { plugins: [react(), { name: 'wellbeing', configureServer(server){ mount(server) }, configurePreviewServer(server){ mount(server) } }] }
})
