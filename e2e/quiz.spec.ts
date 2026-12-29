import { button, expect, open, test } from './fixtures'

test('Quiz: marcar, deshacer, saltar, salir y seguir después de recargar', async ({ page, site }) => {
  await open(page, site, 'quiz')
  await button(page, 'Quitar todos: Preguntas').click()
  await expect(button(page, 'Empezar')).toBeDisabled()
  await button(page, '¿Qué cover es?').click()
  await button(page, '5').click()
  await button(page, 'Empezar').click()
  // Sin tabs, sin aviso de versión: solo la pregunta.
  await expect(page.getByRole('navigation')).toHaveCount(0)

  await button(page, 'Cover 0').click()
  await expect(page.getByText(/^(Correcto|Incorrecto)/).first()).toBeVisible()
  await button(page, 'Deshacer marca').click()
  await expect(button(page, 'Cover 0')).toBeEnabled()
  await button(page, 'Mostrar respuesta').click()
  await expect(page.getByText('Sin contar')).toBeVisible()
  await button(page, 'Siguiente').click()
  await button(page, 'Saltar').click()
  await expect(page.getByText('3 de 5')).toBeVisible()

  await page.reload()
  await expect(page.getByText('3 de 5')).toBeVisible()
  await button(page, 'Salir').click()
  await expect(page.getByText('pregunta 3 de 5')).toBeVisible()
  await button(page, 'Continuar').click()
  for (let i = 0; i < 3; i++) {
    await button(page, 'Mostrar respuesta').click()
    await page.getByRole('button', { name: /^(Siguiente|Ver resultado)$/ }).click()
  }
  await expect(page.getByText('No se marcó ninguna respuesta')).toBeVisible()
  await expect(page.getByText('5 preguntas saltadas o mostradas no cuentan.')).toBeVisible()
})

test('Quiz: el reloj en cero solo avisa', async ({ page, site }) => {
  await page.clock.install()
  await open(page, site, 'quiz')
  await button(page, '10 s').click()
  await button(page, 'Empezar').click()
  await page.clock.runFor(11_000)
  await expect(page.getByRole('timer')).toHaveText('Tiempo')
  await expect(button(page, 'Mostrar respuesta')).toBeVisible()
})
