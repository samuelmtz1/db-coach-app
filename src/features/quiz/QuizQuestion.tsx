import { useEffect, useState } from 'react'
import { tvButton, tvPrimaryButton } from '../../components/ui/buttons'
import { concealSnapshot } from '../../engine/conceal'
import type { Phase } from '../../engine/types'
import { COVERAGES } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { defenderName } from '../../data/positions'
import { useQuizStore, type QuizRun } from '../../store/quizStore'
import { Diagram } from '../coverage-lab/Diagram'
import { WakeLockNotice } from '../present/WakeLockNotice'
import { answerName, isCorrect, questionText } from './answers'
import type { QuizItem } from './pool'

const coverName = (id: string) => COVERAGES.find((c) => c.id === id)!.name

export function QuizQuestion({ run, item }: { run: QuizRun; item: QuizItem }) {
  const { mark, undo, point, next, pause } = useQuizStore.getState()
  const saved = run.marks[run.index]
  const revealed = saved !== null
  const answer = saved && typeof saved === 'object' ? saved.answer : null
  // Mal alineado se explica en pre-snap, con la silueta en su lugar. Lo demás, con el snap.
  const [phase, setPhase] = useState<Phase>('post')
  const shownPhase = !revealed || item.kind === 'align' ? 'pre' : phase

  // Oculta, nadie aparece como movido: la silueta diría quién es.
  const hidden = concealSnapshot(item.snap)
  const snap = revealed ? item.snap : { ...hidden, defense: hidden.defense.map((d) => ({ ...d, moved: false })) }

  const { frontId, formationId } = item.situation
  const front = FRONTS.find((f) => f.id === frontId)!.name
  const formation = FORMATIONS.find((f) => f.id === formationId)!.name
  const score = (team: 'A' | 'B') => run.points.filter((p) => p === team).length
  const pick = (id: string) => mark({ answer: id })
  const last = run.index === run.marks.length - 1

  return (
    <main className="flex h-dvh min-h-[34rem] flex-col bg-ink">
      <div className="flex shrink-0 items-start justify-between gap-6 px-4 pt-2">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-[1.1] font-bold lg:text-tv-question">{questionText(item)}</h1>
          <p className="font-display text-tv-control font-semibold text-muted">
            {run.index + 1} de {run.marks.length} · {front} vs {formation}
          </p>
        </div>
        <div className="flex shrink-0 items-start gap-6">
          {run.setup.clock > 0 && !revealed && <Clock seconds={run.setup.clock} />}
          {run.setup.teams && (
            <p className="flex gap-5 font-display leading-none font-bold tabular-nums" aria-label={`Marcador: A ${score('A')}, B ${score('B')}`}>
              {(['A', 'B'] as const).map((t) => (
                <span key={t} className="flex items-baseline gap-2">
                  <span className="text-tv-option text-muted">{t}</span>
                  <span className="text-tv-score">{score(t)}</span>
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 place-items-center px-2 py-2 [container-type:size]">
        <div className="quiz-fit overflow-hidden rounded-lg border border-line">
          <Diagram
            snap={snap}
            phase={shownPhase}
            // La respuesta se señala con el mismo anillo amarillo que ya usa la app para "este jugador".
            selectedId={item.kind === 'role' || revealed ? (item.defenderId ?? null) : null}
            onSelect={(id) => {
              if (item.kind === 'align' && !revealed && item.snap.defense.some((d) => d.id === id)) pick(id)
            }}
            tv
            label={`${front} vs ${formation}, ${shownPhase === 'pre' ? 'pre-snap' : 'post-snap'}${revealed ? '' : ', respuesta oculta'}`}
          />
        </div>
      </div>

      <div className="shrink-0 px-4 pb-2">
        {item.options.length > 0 ? (
          <div
            role="group"
            aria-label="Respuesta del grupo"
            className={`grid gap-2 ${item.kind === 'cover' ? 'auto-cols-fr grid-flow-col' : 'grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none'}`}
          >
            {item.options.map((o) => {
              const right = revealed && item.answers.includes(o)
              const wrong = revealed && !right && o === answer
              return (
                <button
                  key={o}
                  type="button"
                  disabled={revealed}
                  onClick={() => pick(o)}
                  className={[
                    'flex min-h-[4.75rem] flex-col items-center justify-center rounded-lg px-2 font-display leading-tight font-bold transition-colors',
                    item.kind === 'cover' ? 'text-tv-control sm:text-tv-option' : 'text-tv-control lg:text-2xl',
                    right
                      ? 'border-4 border-success bg-panel'
                      : wrong
                        ? 'border-4 border-dashed border-danger bg-panel'
                        : 'border border-line-strong bg-panel-2 enabled:hover:border-text enabled:active:bg-line disabled:border-line disabled:text-muted',
                  ].join(' ')}
                >
                  {answerName(item, o)}
                  {(right || wrong) && (
                    <span className={`text-base ${right ? 'text-success' : 'text-danger'}`}>
                      {right ? (o === answer ? 'Correcto' : 'Respuesta') : 'Marcada: incorrecta'}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ) : (
          <p className="flex min-h-[4.75rem] items-center justify-center text-center font-display text-tv-control font-semibold lg:text-tv-option">
            {revealed ? <AlignResult item={item} answer={answer} /> : 'Toca en el campo al defensor que señale el grupo.'}
          </p>
        )}
      </div>

      <div role="group" aria-label="Controles" className="flex min-h-16 shrink-0 flex-wrap items-center gap-1.5 bg-panel px-2 py-2">
        <button type="button" onClick={pause} className={tvButton} title="El Quiz se queda en esta pregunta">
          Salir
        </button>
        <p role="status" className="min-w-0 flex-1 px-3 text-center font-display text-tv-control leading-tight font-semibold">
          {revealed && <Verdict item={item} answer={answer} />}
        </p>
        {revealed ? (
          <>
            {run.setup.teams &&
              (['A', 'B'] as const).map((t) => (
                <button key={t} type="button" aria-pressed={run.points[run.index] === t} onClick={() => point(t)} className={tvButton}>
                  Punto {t}
                </button>
              ))}
            {item.kind !== 'align' && (
              <button type="button" onClick={() => setPhase(phase === 'pre' ? 'post' : 'pre')} className={`${tvButton} w-28`}>
                {phase === 'pre' ? 'Post-snap' : 'Pre-snap'}
              </button>
            )}
            <button type="button" onClick={undo} className={tvButton}>
              {answer === null ? 'Ocultar respuesta' : 'Deshacer marca'}
            </button>
            <button type="button" onClick={next} className={tvPrimaryButton} autoFocus>
              {last ? 'Ver resultado' : 'Siguiente'}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => mark('shown')} className={tvButton} title="Enseña la respuesta sin contarla">
              Mostrar respuesta
            </button>
            <button
              type="button"
              onClick={() => {
                mark('skipped')
                next()
              }}
              className={tvButton}
            >
              Saltar
            </button>
          </>
        )}
      </div>
      <WakeLockNotice />
    </main>
  )
}

/** Si acertaron, y por qué puede haber más de una respuesta. */
function Verdict({ item, answer }: { item: QuizItem; answer: string | null }) {
  const alike = item.kind === 'cover' && item.answers.length > 1
  return (
    <>
      {answer === null ? (
        <span className="text-muted">Sin contar</span>
      ) : isCorrect(item, answer) ? (
        <span className="text-success">Correcto</span>
      ) : (
        <span className="text-danger">Incorrecto</span>
      )}
      {alike && (
        <span className="text-muted">
          . Era {coverName(item.situation.coverageId)}, pero en pre-snap se ven igual {item.answers.map(coverName).join(' y ')}
        </span>
      )}
    </>
  )
}

function AlignResult({ item, answer }: { item: QuizItem; answer: string | null }) {
  const nameOf = (id: string) => defenderName(id, item.snap.defense.find((d) => d.id === id)!.pos)
  const wrong = answer !== null && !isCorrect(item, answer)
  return (
    <span>
      {wrong && `Marcaron a ${nameOf(answer)}. `}
      Era {nameOf(item.defenderId!)}: la silueta marca su lugar.
    </span>
  )
}

/** Cuenta regresiva. Al llegar a cero solo avisa: no marca ni enseña nada. */
function Clock({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    const end = Date.now() + seconds * 1000
    const id = setInterval(() => {
      const now = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(now)
      if (now === 0) clearInterval(id)
    }, 200)
    return () => clearInterval(id)
  }, [seconds])
  return (
    <p role="timer" className="min-w-24 text-right font-display text-tv-score leading-none font-bold tabular-nums">
      {left > 0 ? left : <span className="text-tv-question text-warning">Tiempo</span>}
    </p>
  )
}
