import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const rawClientId = mode === 'web' ? loadEnv(mode, process.cwd()).VITE_GOOGLE_CLIENT_ID?.trim() : ''
  const clientId = /^[\w-]+\.apps\.googleusercontent\.com$/.test(rawClientId ?? '') ? rawClientId : ''
  return {
    base: './',
    build: { outDir: 'dist/shell' },
    define: { __GOOGLE_CLIENT_ID__: JSON.stringify(clientId) },
    plugins: clientId ? [{
      name: 'gmail-web-content-policy',
      transformIndexHtml(html) {
        return html.replace(
          "script-src 'self'; style-src 'self'; font-src 'self' data:",
          "script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' https://accounts.google.com/gsi/style; font-src 'self' data:; connect-src https://accounts.google.com/gsi/ https://gmail.googleapis.com; frame-src https://accounts.google.com/gsi/",
        )
      },
    }] : [],
  }
})
