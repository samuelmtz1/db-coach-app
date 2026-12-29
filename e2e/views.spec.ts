import type { Page } from '@playwright/test'
import { button, center, checkView, drag, expect, open, player, test } from './fixtures'

const SIZES = {
  'iPad horizontal': { width: 1180, height: 820 },
  'iPad vertical': { width: 820, height: 1180 },
  TV: { width: 1920, height: 1080 },
  teléfono: { width: 390, height: 844 },
}

/** Trips contra Cover 4 con ajuste, después del snap y con la ficha del FS. */
async function adjusted(p: Page) {
  await button(p, 'Ofensiva').click()
  await button(p, 'Trips').click()
  await button(p, 'Defensa').click()
  await button(p, 'C4').click()
  await button(p, 'Con ajuste').click()
  await button(p, 'Post-snap').click()
  await player(p, 'FS').click()
  await expect(p.getByText('Error común')).toBeVisible()
}

const VIEWS: Record<string, { route: string; prepare?: (page: Page) => Promise<void> }> = {
  'Coberturas, post-snap': { route: 'coberturas', prepare: (p) => button(p, 'Post-snap').click() },
  'Coberturas, oculta': { route: 'coberturas', prepare: (p) => button(p, 'Ocultar respuesta').click() },
  'Coberturas, ventana abierta': {
    route: 'coberturas',
    prepare: async (p) => {
      await button(p, 'Post-snap').click()
      await drag(p, 'FS', 0, p.viewportSize()!.width / 10)
    },
  },
  'Coberturas, con ajuste y ficha': { route: 'coberturas', prepare: adjusted },
  'Presentar, con ficha': {
    route: 'presentar',
    prepare: async (p) => {
      await button(p, 'Snap').click()
      await player(p, 'SS').click()
      await expect(p.getByRole('complementary', { name: 'Ficha del defensor' })).toBeVisible()
    },
  },
  Comparar: { route: 'comparar' },
  'Comparar, ajuste': { route: 'comparar', prepare: (p) => button(p, 'Ajuste').click() },
  Whiteboard: { route: 'whiteboard' },
  Presentar: { route: 'presentar', prepare: (p) => button(p, 'Snap').click() },
  Quiz: { route: 'quiz' },
  Verificar: { route: 'verificar' },
  'Verificar, todos los frentes': { route: 'verificar', prepare: (p) => button(p, 'Solo 4-3-4').click() },
  'Verificar, ajustes': { route: 'verificar', prepare: (p) => button(p, 'Ajustes').click() },
}

for (const [size, viewport] of Object.entries(SIZES)) {
  for (const [name, { route, prepare }] of Object.entries(VIEWS)) {
    test(`accesibilidad y desborde: ${name}, ${size}`, async ({ page, site }) => {
      await page.setViewportSize(viewport)
      await open(page, site, route)
      await prepare?.(page)
      await checkView(page)
    })
  }
}

for (const kind of ['¿Qué cover es?', '¿Cuál es tu zona o tu hombre?', '¿Quién está mal alineado?']) {
  test(`accesibilidad: ${kind}, antes y después de contestar`, async ({ page, site }) => {
    await open(page, site, 'quiz')
    await button(page, 'Quitar todos: Preguntas').click()
    await button(page, kind).click()
    await button(page, 'Equipo A contra B').click()
    await button(page, 'Empezar').click()
    await checkView(page)
    const options = page.getByRole('group', { name: 'Respuesta del grupo' }).getByRole('button')
    if (await options.count()) await options.first().click()
    else {
      const { x, y } = await center(page, 'CB_S')
      await page.mouse.click(x, y)
    }
    await checkView(page)
  })
}

test('accesibilidad: resultado del Quiz con errores para repasar', async ({ page, site }) => {
  await open(page, site, 'quiz')
  await button(page, 'Quitar todos: Preguntas').click()
  await button(page, '¿Qué cover es?').click()
  await button(page, '5').click()
  await button(page, 'Empezar').click()
  for (let i = 0; i < 5; i++) {
    await button(page, 'Cover 0').click()
    await page.getByRole('button', { name: /^(Siguiente|Ver resultado)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Para repasar' })).toBeVisible()
  await checkView(page)
  await page.getByRole('link', { name: 'Ver en Coberturas' }).first().click()
  await expect(page).toHaveURL(/#coberturas$/)
})

test('accesibilidad: ventanas del pie, y Escape las cierra', async ({ page, site }) => {
  await open(page, site)
  await button(page, 'Respaldo').click()
  await checkView(page)
  await button(page, 'Borrar todo lo guardado').click()
  await checkView(page)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await button(page, 'Instalar en el iPad').click()
  await checkView(page)
})
