import { button, center, drag, expect, open, player, test } from './fixtures'

const near = (a: { x: number; y: number }, b: { x: number; y: number }, px = 3) => Math.hypot(a.x - b.x, a.y - b.y) <= px

test('Coberturas: defensa y ofensa se mueven en las dos fases, y Reset regresa todo', async ({ page, site }) => {
  await open(page, site)
  for (const phase of ['Pre-snap', 'Post-snap']) {
    await button(page, phase).click()
    // Cada equipo se queda de su lado de la línea: por eso la ofensa baja y la defensa sube.
    for (const [id, dy] of [['FS', -15], ['Z', 15], ['QB', 15], ['DE_S', -15]] as const) {
      const before = await center(page, id)
      await drag(page, id, -40, dy)
      const after = await center(page, id)
      expect(near(after, { x: before.x - 40, y: before.y + dy }, 12), `${phase} ${id} ${JSON.stringify({ before, after })}`).toBe(true)
    }
    await button(page, 'Reset').click()
    await expect(button(page, 'Reset')).toBeDisabled()
  }
})

test('Coberturas: un defensor fuera de su zona abre la ventana, y al regresar se cierra', async ({ page, site }) => {
  await open(page, site)
  await button(page, '5-3-3').click()
  await button(page, 'C2').click()
  await button(page, 'Post-snap').click()
  await expect(page.getByText('Ventana abierta')).toHaveCount(0)
  await drag(page, 'FS', 150, 120)
  await expect(page.getByText('Ventana abierta: Deep 1/2 Weak (FS)')).toBeVisible()
  await drag(page, 'FS', -150, -120)
  await expect(page.getByText('Ventana abierta')).toHaveCount(0)
})

test('con teclado: las flechas mueven al jugador y la barra hace el snap', async ({ page, site }) => {
  await open(page, site)
  const before = await center(page, 'FS')
  await player(page, 'FS').focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(async () => (await center(page, 'FS')).x).toBeGreaterThan(before.x)
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('Space')
  await expect(button(page, 'Post-snap')).toHaveAttribute('aria-pressed', 'true')
})

test('Whiteboard: los dos equipos se mueven en las dos fases y se puede deshacer', async ({ page, site }) => {
  await open(page, site, 'whiteboard')
  for (const phase of ['Pre-snap', 'Post-snap']) {
    await button(page, phase).click()
    for (const id of ['MIKE', 'LT', 'X']) {
      const before = await center(page, id)
      await drag(page, id, 30, 40)
      expect(near(await center(page, id), before), `${phase} ${id} no se movió`).toBe(false)
      await button(page, 'Deshacer').click()
      expect(near(await center(page, id), before), `${phase} ${id} no regresó`).toBe(true)
    }
  }
})

test('respuesta oculta: nada en la página dice el cover', async ({ page, site }) => {
  await open(page, site)
  await button(page, 'C6').click()
  await button(page, 'Ocultar respuesta').click()
  // Las ayudas de los botones describen todos los covers por igual: no dicen cuál está puesto.
  const html = (await page.locator('main').innerHTML()).replace(/ title="[^"]*"/g, '')
  expect(html).not.toMatch(/Cover \d/)
  expect(html).not.toMatch(/Deep 1\/|Hook\/Curl|Man #/)
  expect(html).not.toMatch(/aria-(pressed|checked)="true"[^>]*>\s*C\d\b/)
  await button(page, 'Post-snap').click()
  await expect(page.getByRole('heading', { name: /Cover 6/ })).toBeVisible()
})

test('Abrir en Whiteboard lleva lo movido', async ({ page, site }) => {
  await open(page, site)
  await button(page, 'Ofensiva').click()
  await button(page, 'Trips').click()
  await button(page, 'Post-snap').click()
  await drag(page, 'FS', 90, 90)
  await button(page, 'Abrir en Whiteboard').click()
  await expect(page).toHaveURL(/#whiteboard$/)
  await expect(page.getByText(/Ventana: Deep 1\/3|Ventana abierta: Deep 1\/3/).first()).toBeVisible()
})

test('Presentar: siguiente, enfocar, lápiz y salir', async ({ page, site }) => {
  await open(page, site, 'presentar')
  const title = page.getByRole('heading', { level: 1 })
  // Cada cover nuevo llega con la respuesta oculta.
  for (const [step, cover] of [['Siguiente', 'Cover 3 Buzz'], ['Anterior', 'Cover 3 Sky']]) {
    await button(page, step).click()
    await expect(title).not.toContainText('Cover')
    await button(page, 'Mostrar respuesta').click()
    await expect(title).toContainText(cover)
  }
  await button(page, 'Enfocar').click()
  await button(page, 'Strong').click()
  await expect(button(page, 'Strong')).toHaveCount(0)
  await button(page, 'Lápiz').click()
  await page.mouse.move(300, 300)
  await page.mouse.down()
  await page.mouse.move(400, 350, { steps: 5 })
  await page.mouse.up()
  await expect(page.locator('main polyline, main path[stroke-linecap]').first()).toBeVisible()
  await page.getByText('Salir', { exact: true }).click()
  await expect(page).toHaveURL(/#coberturas$/)
})
