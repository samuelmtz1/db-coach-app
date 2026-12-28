import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
  onClose: () => void
  /** Botones, alineados a la derecha. */
  actions: ReactNode
}

/** Ventana sobre la página. Escape la cierra y el foco regresa a donde estaba. */
export function Dialog({ title, children, onClose, actions }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // El selector de archivos también manda "cancel": ese no cierra la ventana.
        if (e.target !== ref.current) return
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-lg border border-line-strong bg-panel p-5 text-text backdrop:bg-ink/75"
    >
      <h2 id={titleId} className="font-display text-2xl leading-tight font-bold">
        {title}
      </h2>
      <div className="mt-2">{children}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">{actions}</div>
    </dialog>
  )
}
