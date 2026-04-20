import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

import electron from 'vite-plugin-electron';

export default defineConfig({
  base: './', 
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@core': path.resolve(__dirname, './src/core'),
      '@perception': path.resolve(__dirname, './src/perception'),
      '@nlp': path.resolve(__dirname, './src/nlp'),
      '@workspace': path.resolve(__dirname, './src/workspace'),
      '@cognition': path.resolve(__dirname, './src/cognition'),
      '@planning': path.resolve(__dirname, './src/planning'),
      '@action': path.resolve(__dirname, './src/action'),
      '@memory': path.resolve(__dirname, './src/memory'),
      '@pixi/core': path.resolve(__dirname, './src/core/system/pixi-compat.ts'),
      '@pixi/display': path.resolve(__dirname, './src/core/system/pixi-compat.ts'),
      '@pixi/utils': path.resolve(__dirname, './src/core/system/pixi-compat.ts'),
      '@pixi/math': path.resolve(__dirname, './src/core/system/pixi-compat.ts'),
      '@pixi/constants': path.resolve(__dirname, './src/core/system/pixi-compat.ts'),
      'fs': path.resolve(__dirname, './src/core/system/node-compat.ts'),
      'fs/promises': path.resolve(__dirname, './src/core/system/node-compat.ts'),
      'path': path.resolve(__dirname, './src/core/system/node-compat.ts'),
      'os': path.resolve(__dirname, './src/core/system/node-compat.ts'),
      'child_process': path.resolve(__dirname, './src/core/system/node-compat.ts'),
      'crypto': path.resolve(__dirname, './src/core/system/node-compat.ts'),
      'buffer': path.resolve(__dirname, './src/core/system/node-compat.ts'),
      'util': path.resolve(__dirname, './src/core/system/node-compat.ts'),
    },
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/],
    },
    rollupOptions: {
      external: [
        'electron',
        'serialport',
        '@nut-tree/nut-js'
      ],
      output: {
        // Rollup's default chunking is loop-safe and prevents the 'system-core -> vendor -> system-core' TDZ.
      },
    },
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 2000,
    // Ensure sourcemaps for better debugging if it fails again
    sourcemap: true,
  },
});
