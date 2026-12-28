import { Component, type ReactNode } from 'react'
import { useLabStore, usePresentStore } from '../store/fieldStore'
import { useQuizStore } from '../store/quizStore'

interface Props {
  /** Tab actual: al cambiar de tab se vuelve a intentar. */
  route: string
  children: ReactNode
}

/** Si una pantalla falla al dibujarse, deja un mensaje con salida en lugar de una pantalla en blanco. */
export class ErrorBoundary extends Component<Props, { failedRoute: string | null }> {
  state = { failedRoute: null }

  static getDerivedStateFromError() {
    return { failedRoute: '' }
  }

  componentDidCatch() {
    this.setState({ failedRoute: this.props.route })
  }

  componentDidUpdate() {
    const { failedRoute } = this.state
    if (failedRoute && failedRoute !== this.props.route) this.setState({ failedRoute: null })
  }

  // Si lo que falló es el campo, abrirlo otra vez con la misma situación volvería a fallar.
  private backToLab = () => {
    if (this.props.route === 'coberturas') useLabStore.getState().resetSituation()
    if (this.props.route === 'presentar') usePresentStore.getState().resetSituation()
    if (this.props.route === 'quiz') useQuizStore.getState().finish()
    this.setState({ failedRoute: null })
  }

  render() {
    if (this.state.failedRoute === null) return this.props.children
    return (
      <div role="alert" className="grid min-h-96 place-items-center rounded-lg border border-line bg-panel p-6 text-center">
        <div className="max-w-md">
          <h2 className="font-display text-2xl font-bold">Esta pantalla no se pudo dibujar</h2>
          <p className="mt-2 text-muted">Lo que tienes guardado sigue en este dispositivo.</p>
          <a
            href="#coberturas"
            onClick={this.backToLab}
            className="mt-5 inline-flex min-h-11 items-center rounded-md border border-accent bg-accent px-5 font-display text-lg font-bold text-ink transition-opacity hover:opacity-90 active:opacity-80"
          >
            Volver a Coberturas
          </a>
        </div>
      </div>
    )
  }
}
