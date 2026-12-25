import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// `npm run phone` uses mode "phone". Safari only gives a page the microphone
// over https, so that mode serves the app with a self-signed certificate
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'phone' && basicSsl()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
}))
