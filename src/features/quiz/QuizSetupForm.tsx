import { useMemo } from 'react'
import { CheckGroup } from '../../components/ui/CheckGroup'
import { OptionGroup } from '../../components/ui/OptionGroup'
import { barButton, primaryButton } from '../../components/ui/buttons'
import { COVERAGES } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { QUESTION_KINDS } from '../../data/quiz'
import { CLOCKS, COUNTS, useQuizStore, type QuizSetup } from '../../store/quizStore'
import { quizItems } from './pool'

/** Por qué no se puede empezar, o null si sí se puede. */
function blocker(setup: QuizSetup, total: number): string | null {
  if (setup.kinds.length === 0) return 'Elige al menos un tipo de pregunta.'
  if (setup.fronts.length === 0) return 'Elige al menos un frente.'
  if (setup.covers.length === 0) return 'Elige al menos un cover.'
  if (setup.formations.length === 0) return 'Elige al menos una formación.'
  if (total === 0) {
    return setup.variants
      ? '"¿Qué cover es?" necesita al menos 2 covers.'
      : '"¿Qué cover es?" necesita al menos 2 covers. Las variantes de Cover 3 cuentan como uno.'
  }
  return null
}

export function QuizSetupForm() {
  const { setup, run, setSetup, start, resume } = useQuizStore()
  // Se arma con otra semilla solo para saber cuántas preguntas distintas alcanzan.
  const total = useMemo(() => quizItems(setup, 1).length, [setup])
  const reason = blocker(setup, total)
  const paused = run && run.index < run.marks.length

  return (
    <div className="mx-auto grid max-w-5xl gap-4">
      <h2 className="font-display text-3xl leading-tight font-bold">Quiz para el grupo</h2>

      {paused && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line-strong bg-panel px-4 py-3">
          <p>
            Hay un Quiz a medias: pregunta {run.index + 1} de {run.marks.length}.
          </p>
          <button type="button" onClick={resume} className={barButton}>
            Continuar
          </button>
        </div>
      )}

      <div className="grid gap-x-8 gap-y-4 rounded-lg border border-line bg-panel p-4 md:grid-cols-2">
        <div className="grid content-start gap-4">
          <CheckGroup
            label="Preguntas"
            values={setup.kinds}
            onChange={(kinds) => setSetup({ kinds })}
            options={QUESTION_KINDS.map((k) => ({ value: k.id, label: k.name }))}
            grid="grid-cols-1"
          />
          <CheckGroup
            label="Formaciones"
            values={setup.formations}
            onChange={(formations) => setSetup({ formations })}
            options={FORMATIONS.map((f) => ({ value: f.id, label: f.name }))}
            grid="grid-cols-2 sm:grid-cols-3"
          />
          <OptionGroup
            label="Marcador"
            value={setup.teams ? 'on' : 'off'}
            onChange={(v) => setSetup({ teams: v === 'on' })}
            columns={2}
            options={[
              { value: 'off', label: 'Sin equipos' },
              { value: 'on', label: 'Equipo A contra B' },
            ]}
          />
        </div>
        <div className="grid content-start gap-4">
          <CheckGroup
            label="Frentes"
            values={setup.fronts}
            onChange={(fronts) => setSetup({ fronts })}
            options={FRONTS.map((f) => ({ value: f.id, label: f.name, hint: f.personnel }))}
            grid="grid-cols-3 sm:grid-cols-6 md:grid-cols-3 lg:grid-cols-6"
          />
          <CheckGroup
            label="Covers"
            values={setup.covers}
            onChange={(covers) => setSetup({ covers })}
            options={COVERAGES.map((c) => ({ value: c.id, label: c.name.replace('Cover ', 'C'), hint: c.summary }))}
            grid="grid-cols-4"
          />
          <p className="-mt-2 text-sm text-muted">Cover 1, Buzz y Cloud empiezan apagados. Revísalos en Verificar antes de preguntarlos.</p>
          <OptionGroup
            label="Número de preguntas"
            value={String(setup.count)}
            onChange={(n) => setSetup({ count: Number(n) })}
            columns={4}
            options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))}
          />
          <OptionGroup
            label="Reloj por pregunta"
            value={String(setup.clock)}
            onChange={(n) => setSetup({ clock: Number(n) })}
            columns={4}
            options={CLOCKS.map((n) => ({ value: String(n), label: n ? `${n} s` : 'Sin reloj' }))}
          />
          <OptionGroup
            label="Si es Cover 3"
            value={setup.variants ? 'on' : 'off'}
            onChange={(v) => setSetup({ variants: v === 'on' })}
            columns={2}
            options={[
              { value: 'off', label: 'Basta Cover 3' },
              { value: 'on', label: 'Pedir la variante' },
            ]}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          disabled={reason !== null}
          // Una serie nueva cada vez. No es un secreto: basta con que cambie.
          onClick={() => start(total, Date.now() >>> 0)}
          className={`${primaryButton} min-h-12 px-8 text-xl`}
        >
          Empezar
        </button>
        <p role="status" className="text-muted">
          {reason ??
            (total < setup.count
              ? `Con lo que elegiste solo salen ${total} preguntas distintas. Para tener ${setup.count}, agrega formaciones, covers o frentes.`
              : 'El hash y el lado de la formación cambian solos.')}
        </p>
      </div>
    </div>
  )
}
