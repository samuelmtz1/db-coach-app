import { useState } from 'react'
import { BackupDialog } from '../features/backup/BackupDialog'
import { InstallDialog } from './InstallDialog'
import { useOffline } from './offline'

const STATUS_TEXT = {
  saving: 'Preparando para usar sin internet',
  ready: 'Lista sin internet',
  error: 'No se pudo guardar para usar sin internet. Recarga la página con internet.',
  unavailable: 'Sin internet: solo en la página publicada',
}

const link = 'inline-flex min-h-11 items-center underline underline-offset-2 transition-colors hover:text-text active:text-accent'

export function Footer() {
  const { status, newVersion } = useOffline()
  const [open, setOpen] = useState<'backup' | 'install' | null>(null)
  const installed = matchMedia('(display-mode: standalone)').matches

  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-5 px-4 py-1 text-sm text-muted sm:px-6">
      <span>DB Coach v{__APP_VERSION__}</span>
      <span role="status" className={newVersion ? 'text-text' : status === 'ready' ? 'text-success' : undefined}>
        {newVersion ? 'Versión nueva lista: cierra y abre la app antes de tu Sesión' : STATUS_TEXT[status]}
      </span>
      {!installed && (
        <button type="button" onClick={() => setOpen('install')} className={link}>
          Instalar en el iPad
        </button>
      )}
      <button type="button" onClick={() => setOpen('backup')} className={link}>
        Respaldo
      </button>
      <a href={`${import.meta.env.BASE_URL}licencias.txt`} className={link}>
        Licencias
      </a>
      {open === 'backup' && <BackupDialog onClose={() => setOpen(null)} />}
      {open === 'install' && <InstallDialog onClose={() => setOpen(null)} />}
    </footer>
  )
}
