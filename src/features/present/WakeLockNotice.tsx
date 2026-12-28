import { barButton } from '../../components/ui/buttons'
import { useWakeLock } from './useWakeLock'

/** Pide que la pantalla no se apague. Si el iPad no deja, dice cómo evitarlo, una sola vez. */
export function WakeLockNotice() {
  const { showNotice, dismiss } = useWakeLock()
  if (!showNotice) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex justify-center p-2">
      <div role="status" className="pointer-events-auto flex max-w-3xl items-center gap-4 rounded-lg border border-line-strong bg-panel py-1.5 pr-1.5 pl-4 text-sm">
        <p>La pantalla se puede apagar sola. Para evitarlo, en el iPad: Ajustes, Pantalla y brillo, Bloqueo automático, Nunca.</p>
        <button type="button" onClick={dismiss} className={barButton}>
          Entendido
        </button>
      </div>
    </div>
  )
}
