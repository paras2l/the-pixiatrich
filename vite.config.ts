import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/],
    },
    rollupOptions: {
      external: [
        'electron',
        'fs',
        'fs/promises',
        'path',
        'child_process',
        'util',
        'os',
        'url',
        'serialport',
        'crypto',
        '@pixi/utils',
        '@pixi/math',
        '@pixi/core',
        '@pixi/display',
        '@pixi/mesh',
        '@pixi/ticker'
      ],
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'vendor';
          }
          if (id.includes('src/brain')) {
            return 'brain-core';
          }
          if (id.includes('src/memory')) {
            return 'memory-nexus';
          }
           if (id.includes('src/core')) {
            return 'system-core';
          }
          if (id.includes('src/implants')) {
            return 'implants-layer';
          }
        },
      },
    },
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 2000,
    // Ensure sourcemaps for better debugging if it fails again
    sourcemap: true,
  },
});
