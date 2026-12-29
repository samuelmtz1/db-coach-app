import { readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// Llegan al iPad por CSS o dentro de sw.js, así que no aparecen entre los módulos de JavaScript.
const ALSO_SHIPPED = [
  '@fontsource/barlow',
  '@fontsource/barlow-condensed',
  'tailwindcss',
  'workbox-core',
  'workbox-precaching',
  'workbox-routing',
]

function licenseOf(name: string): string {
  const dir = `node_modules/${name}`
  const file = readdirSync(dir).find((f) => /^(licen[sc]e|copying)/i.test(f))
  if (!file) throw new Error(`${name} no trae archivo de licencia: hay que revisarlo a mano.`)
  return readFileSync(`${dir}/${file}`, 'utf8').trim()
}

/** Escribe licencias.txt con todo lo que de verdad se distribuye en la página. */
function licenses(): Plugin {
  return {
    name: 'db-coach-licenses',
    apply: 'build',
    generateBundle(_options, bundle) {
      const modules = Object.values(bundle).flatMap((f) => (f.type === 'chunk' ? Object.keys(f.modules) : []))
      const fromJs = modules.flatMap((m) => /.*\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(m)?.[1] ?? [])
      const names = [...new Set([...fromJs, ...ALSO_SHIPPED])].sort()
      const source = names.map((n) => `${n}\n\n${licenseOf(n)}`).join('\n\n----------\n\n')
      this.emitFile({ type: 'asset', fileName: 'licencias.txt', source: `${source}\n` })
    },
  }
}

// La página no carga ni manda nada fuera de su propio dominio.
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

/** Solo en el build: el servidor de desarrollo necesita estilos en línea. */
function contentPolicy(): Plugin {
  return {
    name: 'db-coach-csp',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace(
        '<meta charset="UTF-8" />',
        `$&\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`,
      ),
  }
}

// base = nombre del repo, porque GitHub Pages sirve la app en /db-coach-app/
export default defineConfig({
  base: '/db-coach-app/',
  plugins: [
    react(),
    tailwindcss(),
    licenses(),
    contentPolicy(),
    VitePWA({
      // La versión nueva espera a que se cierre la app: nunca cambia nada a media Sesión.
      registerType: 'prompt',
      injectRegister: false,
      // Ya van en globPatterns.
      includeManifestIcons: false,
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,png,svg,txt}'],
        // Alfabetos que la app no usa. El español está completo en "latin".
        globIgnores: ['**/*vietnamese*', '**/*latin-ext*'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // Desde la primera visita, todo sale de la copia guardada.
        clientsClaim: true,
      },
      manifest: {
        name: 'DB Coach',
        short_name: 'DB Coach',
        description: 'Herramienta para enseñar coberturas a Defensive Backs.',
        lang: 'es',
        start_url: '/db-coach-app/',
        scope: '/db-coach-app/',
        display: 'standalone',
        background_color: '#0d1117',
        theme_color: '#0d1117',
        // Fondo completo y letras al centro: el mismo archivo sirve si el sistema lo recorta en círculo.
        icons: ['any', 'maskable'].flatMap((purpose) =>
          [192, 512].map((size) => ({ src: `icono-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose })),
        ),
      },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
