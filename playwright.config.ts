import { defineConfig, devices } from '@playwright/test'

// iPad (A16) horizontal: donde de verdad se usa.
// Solo las pruebas sin internet instalan la copia guardada: en las demás solo quitaría tiempo.
// Sin animaciones, ninguna prueba depende de qué tan rápida esté la computadora.
const ipad = { viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block', contextOptions: { reducedMotion: 'reduce' } } as const

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  // En GitHub, cada falla queda anotada con su mensaje.
  reporter: process.env.CI ? [['line'], ['github']] : 'line',
  projects: [
    // La Mac de Samuel (macOS 13) usa el Chrome que ya tiene; el motor de Safari corre en GitHub.
    { name: 'chrome', use: { channel: 'chrome', ...ipad } },
    ...(process.env.CI
      ? [{ name: 'webkit', use: { ...devices['Desktop Safari'], ...ipad }, testIgnore: /offline/ }]
      : []),
  ],
})
