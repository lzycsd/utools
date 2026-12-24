import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'fs'

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8'))

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  plugins: [
    vue(),
    {
      name: 'copy-utools-files',
      closeBundle() {
        const distDir = resolve(__dirname, 'dist')

        const pluginJsonSrc = resolve(__dirname, 'plugin.json')
        const pluginJsonDest = resolve(distDir, 'plugin.json')
        if (existsSync(pluginJsonSrc)) {
          const pluginData = JSON.parse(readFileSync(pluginJsonSrc, 'utf8'))
          pluginData.version = pkg.version
          writeFileSync(pluginJsonDest, JSON.stringify(pluginData, null, 2), 'utf8')
        }

        const otherFiles = ['preload.js', 'capture_preload.js', 'pin_preload.js', 'screenshot_bridge.js', 'capture_screen.cs', 'capture_screen.ps1', 'logo.png']
        otherFiles.forEach(file => {
          const src = resolve(__dirname, file)
          const dest = resolve(distDir, file)
          if (existsSync(src)) {
            copyFileSync(src, dest)
          }
        })

        const distPkgPath = resolve(distDir, 'package.json')
        writeFileSync(distPkgPath, JSON.stringify({ type: 'commonjs' }, null, 2), 'utf8')
      }
    }
  ],
  root: 'src',
  base: './',
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/index.html'),
        capture: resolve(__dirname, 'src/capture/index.html'),
        pin: resolve(__dirname, 'src/pin/index.html')
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]'
      }
    }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  }
})
