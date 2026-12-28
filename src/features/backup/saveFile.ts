/**
 * Entrega un archivo: en el iPad con el menú Compartir (Guardar en Archivos, AirDrop), en la computadora como descarga.
 * Regresa false si se canceló.
 */
export async function saveFile(name: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type: 'application/json' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
      // Si no se pudo compartir, queda la descarga.
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Safari sigue leyendo el archivo un momento después del toque.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}
