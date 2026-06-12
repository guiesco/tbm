import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

const root = path.resolve(__dirname, '../..');

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    fs: { allow: [root] },
  },
  envPrefix: ['VITE_', 'TAURI_'],
  resolve: {
    alias: {
      '@tbm/game-runtime': path.resolve(root, 'packages/game-runtime/src'),
      '@tbm/combat-engine': path.resolve(root, 'packages/combat-engine/src'),
      '@tbm/game-data': path.resolve(root, 'packages/game-data'),
    },
  },
  build: { target: 'es2021', minify: !process.env.TAURI_DEBUG ? 'esbuild' : false },
});
