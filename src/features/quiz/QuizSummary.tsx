import { barButton, primaryButton } from '../../components/ui/buttons'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { useLabStore } from '../../store/fieldStore'
import { useQuizStore, type QuizRun } from '../../store/quizStore'
import { HASH_OPTIONS } from '../shared/options'
import { answerName, isCorrect, questionText } from './answers'
import { quizItems, type QuizItem } from './pool'

/** Deja en Coberturas la misma situación, con el defensor movido si la pregunta era de alineación. */
function openInLab({ situation, defenderId, to }: QuizItem) {
  const lab = useLabStore.getState()
  if (lab.hidden) lab.toggleAnswer()
  lab.setSituation({ ...situation, flipped: situation.flipped, adjusted: undefined })
  lab.setPhase('pre')
  if (defenderId && to) useLabStore.getState().move(defenderId, to)
}

export function QuizSummary({ run, items }: { run: QuizRun; items: QuizItem[] }) {
  const { start, finish } = useQuizStore.getState()
  const answered = items.flatMap((item, i) => {
    const m = run.marks[i]
    return m && typeof m === 'object' ? [{ item, answer: m.answer }] : []
  })
  const missed = answered.filter(({ item, answer }) => !isCorrect(item, answer))
  const notCounted = items.length - answered.length
  const points = (team: 'A' | 'B') => run.points.filter((p) => p === team).length

  const repeat = () => {
    const seed = Date.now() >>> 0
    useQuizStore.getState().setSetup(run.setup)
    start(quizItems(run.setup, seed).length, seed)
  }

  return (
    <div className="mx-auto grid max-w-4xl content-start gap-5">
      <h2 className="font-display text-3xl font-bold">Resultado del Quiz</h2>
      <div className="flex flex-wrap items-end gap-x-12 gap-y-4">
        <p className="font-display leading-none font-bold tabular-nums">
          {answered.length > 0 ? (
            <>
              <span className="text-tv-score">{answered.length - missed.length}</span>
              <span className="text-tv-option text-muted"> de {answered.length} correctas</span>
            </>
          ) : (
            <span className="text-tv-option text-muted">No se marcó ninguna respuesta</span>
          )}
        </p>
        {run.setup.teams && (
          <p className="flex gap-8 font-display leading-none font-bold tabular-nums">
            {(['A', 'B'] as const).map((t) => (
              <span key={t} className="flex items-baseline gap-2">
                <span className="text-tv-option text-muted">Equipo {t}</span>
                <span className="text-tv-score">{points(t)}</span>
              </span>
            ))}
          </p>
        )}
      </div>
      {notCounted > 0 && (
        <p className="text-muted">
          {notCounted === 1 ? '1 pregunta saltada o mostrada no cuenta.' : `${notCounted} preguntas saltadas o mostradas no cuentan.`}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={repeat} className={primaryButton}>
          Repetir con otras preguntas
        </button>
        <button type="button" onClick={finish} className={barButton}>
          Cambiar configuración
        </button>
      </div>

      {missed.length > 0 && (
        <section aria-labelledby="missed">
          <h3 id="missed" className="mb-2 font-display text-2xl font-bold">
            Para repasar
          </h3>
          <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
            {missed.map(({ item, answer }, i) => {
              const { frontId, formationId, hash } = item.situation
              return (
                <li key={i} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-display text-xl leading-tight font-bold">{questionText(item)}</p>
                    <p className="text-muted">
                      {FRONTS.find((f) => f.id === frontId)!.name} vs {FORMATIONS.find((f) => f.id === formationId)!.name},{' '}
                      {HASH_OPTIONS.find((h) => h.value === hash)!.label.toLowerCase()}
                    </p>
                    <p>
                      Era <strong>{item.answers.map((a) => answerName(item, a)).join(' o ')}</strong>
                      <span className="text-muted">, marcaron {answerName(item, answer)}</span>
                    </p>
                  </div>
                  <a href="#coberturas" onClick={() => openInLab(item)} className={`${barButton} inline-flex items-center`}>
                    Ver en Coberturas
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
