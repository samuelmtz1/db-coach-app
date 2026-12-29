import { useEffect, useState } from 'react'

/** El aviso sale una vez por cada vez que se abre la app. */
let dismissed = false

/**
 * Mantiene la pantalla encendida mientras el componente está montado. El sistema suelta el permiso
 * al salir de la app, así que se vuelve a pedir al regresar.
 */
export function useWakeLock() {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let gone = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (gone) void next.release()
        else lock = next
        setFailed(false)
      } catch {
        // No existe en este navegador, la página no es https, o el iPad está en ahorro de batería.
        if (!gone) setFailed(true)
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])

  return {
    showNotice: failed && !dismissed,
    dismiss: () => {
      dismissed = true
      setFailed(false)
    },
  }
}
