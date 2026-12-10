import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    setupFiles: './src/testSetup.js'
  },
  server: {
    port: 5173
  }
});
