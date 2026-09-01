import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { minify } from 'html-minifier-terser'

/**
 * Otimizações do index.html no build de produção:
 * - preload da fonte Inter (quebra a cadeia HTML → CSS → fonte);
 * - minificação do HTML (o Vite já minifica JS e CSS, mas não o HTML).
 */
function htmlPerformance(): Plugin {
  return {
    name: 'stride:html-performance',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const font = Object.keys(ctx.bundle ?? {}).find(
          (f) => f.includes('inter-latin-wght-normal') && f.endsWith('.woff2'),
        )
        const preload = font
          ? `<link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin>`
          : ''
        return minify(html.replace('</title>', `</title>${preload}`), {
          collapseWhitespace: true,
          removeComments: true,
          removeRedundantAttributes: true,
          removeScriptTypeAttributes: true,
          removeStyleLinkTypeAttributes: true,
          useShortDoctype: true,
          minifyCSS: true,
          minifyJS: true,
        })
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), htmlPerformance()],
  build: {
    // Separa bibliotecas que mudam pouco: melhor cache entre deploys
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  // `vite preview` serve o build de produção; mesmo proxy do dev para a API
  preview: {
    port: 4173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
})
