import { useRef, useState, type ChangeEvent } from 'react'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Dialog } from '../../components/ui/Dialog'
import { barButton, primaryButton } from '../../components/ui/buttons'
import { eraseAll } from '../../storage'
import { MAX_BYTES, applyBackup, currentSummary, exportBackup, readBackup, summary, type Backup } from './backup'
import { saveFile } from './saveFile'

const dateText = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })

function fileName(now: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `db-coach-respaldo-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

type Message = { kind: 'done' | 'error'; text: string }

export function BackupDialog({ onClose }: { onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [incoming, setIncoming] = useState<Backup | null>(null)
  const [asking, setAsking] = useState<'replace' | 'erase' | null>(null)

  const save = async () => {
    const now = new Date()
    if (await saveFile(fileName(now), exportBackup(now))) setMessage({ kind: 'done', text: 'Respaldo exportado.' })
  }

  const open = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Permite elegir otra vez el mismo archivo.
    e.target.value = ''
    if (!file) return
    setIncoming(null)
    if (file.size > MAX_BYTES) {
      setMessage({ kind: 'error', text: 'El archivo pesa más de 5 MB: no es un respaldo de DB Coach. No se cambió nada.' })
      return
    }
    const result = readBackup(await file.text())
    if (result.ok) {
      setMessage(null)
      setIncoming(result.backup)
    } else setMessage({ kind: 'error', text: result.message })
  }

  const apply = (backup: Backup, mode: 'add' | 'replace') => {
    const ok = applyBackup(backup, mode)
    setAsking(null)
    setIncoming(null)
    setMessage(
      ok
        ? { kind: 'done', text: mode === 'add' ? 'Marcas agregadas. La Pizarra quedó igual.' : 'Listo: Pizarra y marcas son las del respaldo.' }
        : { kind: 'error', text: 'No hay espacio en este dispositivo. No se cambió nada.' },
    )
  }

  const exportButton = (
    <button type="button" onClick={save} className={barButton}>
      Exportar primero
    </button>
  )

  return (
    <Dialog
      title="Respaldo"
      onClose={onClose}
      actions={
        <button type="button" onClick={onClose} className={barButton}>
          Cerrar
        </button>
      }
    >
      <p className="text-muted">
        Lo que guardas vive solo en este dispositivo. Un respaldo es un archivo que puedes llevar a otro. Incluye
        tus notas: no escribas en ellas nombres de jugadores.
      </p>

      <section className="mt-4">
        <h3 className="font-display text-lg font-bold">En este dispositivo</h3>
        <Lines lines={currentSummary()} />
        <button type="button" onClick={save} className={`${primaryButton} mt-3`}>
          Exportar respaldo
        </button>
      </section>

      <section className="mt-5 border-t border-line pt-4">
        <h3 className="font-display text-lg font-bold">Importar</h3>
        {incoming ? (
          <>
            <p className="text-muted">
              Respaldo del {dateText.format(incoming.exportedAt)}, hecho con la v{incoming.appVersion}:
            </p>
            <Lines lines={summary(incoming)} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => apply(incoming, 'add')} className={barButton}>
                Agregar marcas
              </button>
              <button type="button" onClick={() => setAsking('replace')} className={barButton}>
                Reemplazar todo
              </button>
            </div>
            <p className="mt-2 text-sm text-muted">Agregar conserva tus marcas cuando chocan y no toca la Pizarra.</p>
          </>
        ) : (
          <>
            <p className="text-muted">Primero verás qué trae el archivo. Nada cambia hasta que elijas.</p>
            <button type="button" onClick={() => input.current?.click()} className={`${barButton} mt-3`}>
              Elegir archivo
            </button>
          </>
        )}
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          onChange={open}
          aria-label="Archivo de respaldo"
          className="hidden"
        />
      </section>

      <p role="status" className={`mt-4 empty:mt-0 ${message?.kind === 'error' ? 'text-danger' : 'text-success'}`}>
        {message?.text}
      </p>

      <section className="mt-4 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => setAsking('erase')}
          className="min-h-11 text-muted underline underline-offset-2 transition-colors hover:text-text active:text-accent"
        >
          Borrar todo lo guardado
        </button>
      </section>

      {asking === 'replace' && incoming && (
        <ConfirmDialog
          title="¿Reemplazar todo?"
          confirmLabel="Reemplazar todo"
          onClose={() => setAsking(null)}
          onConfirm={() => apply(incoming, 'replace')}
          extra={exportButton}
        >
          La Pizarra y las marcas de este dispositivo se cambian por las del archivo. No se puede deshacer.
        </ConfirmDialog>
      )}
      {asking === 'erase' && (
        <ConfirmDialog
          title="¿Borrar todo lo guardado?"
          confirmLabel="Borrar todo"
          onClose={() => setAsking(null)}
          onConfirm={() => {
            eraseAll()
            location.reload()
          }}
          extra={exportButton}
        >
          Se borran la Pizarra, las marcas y notas de Verificar y tus últimas selecciones en este dispositivo. No se puede deshacer.
        </ConfirmDialog>
      )}
    </Dialog>
  )
}

function Lines({ lines }: { lines: string[] }) {
  return (
    <ul className="mt-1">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  )
}
