import { useEffect, useRef, type ReactNode } from 'react'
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

/** Pregunta antes de reemplazar o borrar algo. Escape cancela, y el foco empieza en Cancelar. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose, extra }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-lg border border-line-strong bg-panel p-5 text-text backdrop:bg-ink/75"
    >
      <h2 id="confirm-title" className="font-display text-2xl leading-tight font-bold">
        {title}
      </h2>
      <div className="mt-2 text-muted">{children}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={barButton} autoFocus>
          Cancelar
        </button>
        {extra}
        <button type="button" onClick={onConfirm} className={primaryButton}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
