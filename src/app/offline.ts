import { create } from 'zustand'
import { registerSW } from 'virtual:pwa-register'

// Se registra una vez, al cargar el módulo, para que el estado siga igual al entrar y salir de Presentar.

type Status = 'saving' | 'ready' | 'error' | 'unavailable'

interface Offline {
  /** ready = todos los archivos quedaron guardados; unavailable = el navegador no lo permite en esta dirección. */
  status: Status
  /** Hay otra versión guardada, en espera de que se cierre la app. */
  newVersion: boolean
}

export const useOffline = create<Offline>(() => ({ status: 'saving', newVersion: false }))

const setStatus = (status: Status) => useOffline.setState({ status })

export function startOffline() {
  // El servidor de desarrollo no guarda nada.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return setStatus('unavailable')
  registerSW({
    immediate: true,
    onNeedRefresh: () => useOffline.setState({ newVersion: true }),
    onRegisterError: () => setStatus(navigator.serviceWorker.controller ? 'ready' : 'error'),
    onRegisteredSW: (_url, registration) => {
      if (!registration) return
      if (registration.active) return setStatus('ready')
      const worker = registration.installing ?? registration.waiting
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'activated') setStatus('ready')
        if (worker.state === 'redundant') setStatus('error')
      })
    },
  })
}
