import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'

const BASE = '/db-coach-app/'
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

/** Sirve una copia de dist/ como GitHub Pages, para poder publicar otra versión o apagarlo a media prueba. */
async function serve() {
  if (!existsSync('dist/sw.js')) throw new Error('Falta dist/: corre primero npm run build')
  const dir = mkdtempSync(join(tmpdir(), 'db-coach-e2e-'))
  cpSync('dist', dir, { recursive: true })
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname)
    const file = path.startsWith(BASE) && join(dir, normalize(path.slice(BASE.length) || 'index.html'))
    if (!file || !file.startsWith(dir) || !existsSync(file)) return void res.writeHead(404).end()
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' })
    res.end(readFileSync(file))
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const edit = (name: string, change: (s: string) => string) => {
    const before = readFileSync(join(dir, name), 'utf8')
    const after = change(before)
    if (after === before) throw new Error(`${name} no cambió`)
    writeFileSync(join(dir, name), after)
  }
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}`,
    /** Publica una versión igual, con otro título. */
    publishNewVersion() {
      edit('index.html', (s) => s.replace('<title>DB Coach</title>', '<title>DB Coach nueva</title>'))
      edit('sw.js', (s) => s.replace(/(url:"index\.html",revision:")[^"]+/, '$1nueva'))
    },
    stop: () =>
      new Promise<void>((done) => {
        server.close(() => done())
        server.closeAllConnections()
      }),
    clean: () => rmSync(dir, { recursive: true, force: true }),
  }
}
type Site = Awaited<ReturnType<typeof serve>>

/** Cada prueba usa su propio servidor y termina sin errores, avisos de la CSP ni peticiones a otros sitios. */
export const test = base.extend<{ site: Site; quiet: void }>({
  // eslint-disable-next-line no-empty-pattern
  site: async ({}, provide) => {
    const site = await serve()
    await provide(site)
    await site.stop()
    site.clean()
  },
  quiet: [
    async ({ page, site }, provide) => {
      const problems: string[] = []
      page.on('pageerror', (e) => problems.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error' && !/ERR_CONNECTION_REFUSED|ERR_FAILED|fetching the script/.test(m.text())) problems.push(m.text())
      })
      page.on('request', (r) => {
        if (!r.url().startsWith(site.url) && !/^(data|blob):/.test(r.url())) problems.push(`Petición fuera del sitio: ${r.url()}`)
      })
      await provide()
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

export async function open(page: Page, site: Site, route = 'coberturas') {
  await page.goto(`${site.url}#${route}`)
  await expect(page.locator('main')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

export const player = (page: Page, id: string) => page.locator(`[data-player="${id}"]`)

export async function center(page: Page, id: string) {
  const r = (await player(page, id).boundingBox())!
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

export async function drag(page: Page, id: string, dx: number, dy: number) {
  const { x, y } = await center(page, id)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 })
  await page.mouse.move(x + dx, y + dy, { steps: 4 })
  await page.mouse.up()
}

/** Sin violaciones de accesibilidad (WCAG 2.1 AA) y sin desborde horizontal. */
export async function checkView(page: Page) {
  // A media transición, un botón que cambia de color todavía no tiene su contraste final.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
}

export { expect }
