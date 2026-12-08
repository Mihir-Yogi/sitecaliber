import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const page = (f) => fileURLToPath(new URL(f, import.meta.url));

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:5000' },
  },
  build: {
    rollupOptions: {
      // The site, the custom 404 page, the privacy policy and the private admin desk.
      input: { main: page('index.html'), notfound: page('404.html'), desk: page('desk.html'), privacy: page('privacy.html') },
    },
  },
});
