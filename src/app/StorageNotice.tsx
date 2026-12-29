import { useState } from 'react'
import { useStorageStatus } from '../storage'

const PROBLEM_TEXT = {
  full: 'No hay espacio para guardar en este dispositivo. Lo que hagas ahora se pierde al cerrar la app.',
  blocked: 'Este navegador no deja guardar. Lo que hagas ahora se pierde al cerrar la app.',
}

/** Avisos de guardado. Van fijos abajo para que el campo no se mueva cuando aparecen. */
export function StorageNotice() {
  const { problem, recovered, dismissRecovered } = useStorageStatus()
  const [hidden, setHidden] = useState<typeof problem>(null)

  const messages = [
    problem && problem !== hidden ? PROBLEM_TEXT[problem] : null,
    recovered.length
      ? `Parte de lo guardado en ${recovered.join(' y ')} no se pudo leer. Abrimos lo que sí se pudo y dejamos una copia del original en este dispositivo.`
      : null,
  ].filter((m) => m !== null)
  if (messages.length === 0) return null

  const close = () => {
    setHidden(problem)
    dismissRecovered()
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center p-4">
      <div
        role="status"
        className="pointer-events-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-accent bg-panel px-4 py-2"
      >
        <div className="min-w-0 flex-1 basis-72 text-sm">
          {messages.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
        <button
          type="button"
          onClick={close}
          className="min-h-11 rounded-md border border-line bg-panel-2 px-4 font-display text-base font-semibold transition-colors hover:border-muted active:bg-line"
        >
          Entendido
        </button>
      </div>
    </div>
  )
}
