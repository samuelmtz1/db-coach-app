import { Dialog } from '../components/ui/Dialog'
import { primaryButton } from '../components/ui/buttons'

export function InstallDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog
      title="Instalar en el iPad"
      onClose={onClose}
      actions={
        <button type="button" onClick={onClose} className={primaryButton}>
          Entendido
        </button>
      }
    >
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>
          Si ya tienes marcas o una pizarra, exporta un <strong>Respaldo</strong>: la app instalada puede empezar vacía.
        </li>
        <li>
          Abre esta página en <strong>Safari</strong> y toca <strong>Compartir</strong>.
        </li>
        <li>
          Elige <strong>Agregar a inicio</strong> y confirma.
        </li>
        <li>
          Abre DB Coach desde su icono, con internet, y espera a que abajo diga <strong>Lista sin internet</strong>.
        </li>
        <li>Si exportaste un respaldo, impórtalo ahí.</li>
      </ol>
    </Dialog>
  )
}
