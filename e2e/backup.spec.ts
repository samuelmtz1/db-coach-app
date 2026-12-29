import { readFileSync } from 'node:fs'
import { button, center, drag, expect, open, test } from './fixtures'

test('respaldo: exportar, borrar todo e importar deja la Pizarra igual', async ({ page, site }) => {
  await open(page, site, 'whiteboard')
  await drag(page, 'X', 60, 30)
  const moved = await center(page, 'X')

  await button(page, 'Respaldo').click()
  const download = page.waitForEvent('download')
  await button(page, 'Exportar respaldo').click()
  const file = await (await download).path()
  expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({ app: 'db-coach', schemaVersion: 2 })

  await button(page, 'Borrar todo lo guardado').click()
  await button(page, 'Borrar todo').click()
  await page.waitForLoadState()
  await expect.poll(async () => (await center(page, 'X')).x).not.toBeCloseTo(moved.x, 0)

  await button(page, 'Respaldo').click()
  await page.getByLabel('Archivo de respaldo').setInputFiles(file)
  await button(page, 'Reemplazar todo').click()
  await button(page, 'Reemplazar todo').last().click()
  await expect(page.getByText('Listo: Pizarra y marcas son las del respaldo.')).toBeVisible()
  await button(page, 'Cerrar').click()
  await expect.poll(async () => (await center(page, 'X')).x).toBeCloseTo(moved.x, 0)
})

test('un archivo malo se rechaza y se ve como texto', async ({ page, site }) => {
  await open(page, site)
  await button(page, 'Respaldo').click()
  const evil = Buffer.from('<img src=x onerror="document.title=1"><svg onload="document.title=1">')
  await page.getByLabel('Archivo de respaldo').setInputFiles({ name: '<b>x</b>.json', mimeType: 'application/json', buffer: evil })
  await expect(page.getByText('El archivo está dañado o incompleto. No se cambió nada.')).toBeVisible()
  await page.getByLabel('Archivo de respaldo').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) })
  await expect(page.getByText('más de 5 MB')).toBeVisible()
  await expect(page).toHaveTitle('DB Coach')
})

test('FAIL-05: dos ventanas, la de atrás carga lo que dibujó la otra', async ({ page, context, site }) => {
  await open(page, site, 'whiteboard')
  const other = await context.newPage()
  await open(other, site, 'whiteboard')
  await drag(other, 'X', 60, 30)
  const x = (await center(other, 'X')).x
  await expect.poll(async () => (await center(page, 'X')).x).toBeCloseTo(x, 0)
})
