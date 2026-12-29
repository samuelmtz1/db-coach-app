import type { ReactNode } from 'react'
import { Dialog } from './Dialog'
import { barButton, primaryButton } from './buttons'

interface Props {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
  /** Botón adicional entre Cancelar y la acción (por ejemplo, exportar antes de reemplazar). */
  extra?: ReactNode
}

/** Pregunta antes de reemplazar o borrar algo. El foco empieza en Cancelar. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose, extra }: Props) {
  return (
    <Dialog
      title={title}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={barButton} autoFocus>
            Cancelar
          </button>
          {extra}
          <button type="button" onClick={onConfirm} className={primaryButton}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-muted">{children}</div>
    </Dialog>
  )
}
