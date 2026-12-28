import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// مسارات نسبية ليعمل الموقع من أي مجلد على GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
})
