import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
    strictPort: false,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      '::1',
      'cee7cdb900f4.ngrok-free.app'
    ]
  }

})
