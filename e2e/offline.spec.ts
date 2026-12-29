import type { Page } from '@playwright/test'
import { button, expect, open, test } from './fixtures'

test.use({ serviceWorkers: 'allow' })

const ready = (page: Page) => expect(page.getByText('Lista sin internet', { exact: true })).toBeVisible()
const waiting = (page: Page) => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting))

test('con el servidor apagado abren todas las vistas y Licencias', async ({ page, site }) => {
  await open(page, site)
  await ready(page)
  await site.stop()
  await page.reload()
  await ready(page)
  for (const route of ['coberturas', 'comparar', 'whiteboard', 'quiz', 'verificar', 'presentar']) {
    await page.goto('about:blank')
    await open(page, site, route)
    await expect(page.locator('main button').first()).toBeVisible()
  }
  const fonts = await page.evaluate(() => Promise.all(['700 20px "Barlow Condensed"', '400 16px Barlow'].map((f) => document.fonts.load(f))))
  expect(fonts.map((f) => f.length)).toEqual([1, 1])
  await page.goto(`${site.url}licencias.txt`)
  await expect(page.locator('body')).toContainText('SIL Open Font License', { ignoreCase: true })
  await expect(page.locator('body')).toContainText('workbox-precaching')
})

test('T5: una versión nueva espera hasta cerrar y abrir, y no se anuncia en Presentar ni en Quiz', async ({ page, context, site }) => {
  await open(page, site)
  await ready(page)
  site.publishNewVersion()
  await page.reload()
  const notice = page.getByText('Versión nueva lista: cierra y abre la app antes de tu Sesión')
  await expect(notice).toBeVisible()

  await page.goto(`${site.url}#presentar`)
  await expect(button(page, 'Siguiente')).toBeVisible()
  await expect(notice).toHaveCount(0)
  await page.goto(`${site.url}#quiz`)
  await button(page, 'Empezar').click()
  await expect(notice).toHaveCount(0)
  await page.reload()
  await expect(page).toHaveTitle('DB Coach')
  expect(await waiting(page)).toBe(true)

  await page.close()
  await expect
    .poll(async () => {
      const again = await context.newPage()
      await open(again, site)
      const title = await again.title()
      await again.close()
      return title
    })
    .toBe('DB Coach nueva')
})

test('si no se puede guardar la app, lo dice y sigue funcionando', async ({ page, site }) => {
  await page.context().route('**/sw.js', (r) => r.abort())
  await open(page, site)
  await expect(page.getByText('No se pudo guardar para usar sin internet')).toBeVisible()
  await button(page, 'Post-snap').click()
})

test('el icono del iPad y los del manifiesto existen, también sin servidor', async ({ page, site }) => {
  await open(page, site)
  await ready(page)
  await site.stop()
  await page.reload()
  const sizes = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')!
    const width = async (src: string) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image.naturalWidth
    }
    return Promise.all([link.href, 'icono-192.png', 'icono-512.png'].map(width))
  })
  expect(sizes).toEqual([180, 192, 512])
})
