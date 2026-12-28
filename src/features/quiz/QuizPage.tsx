import { useMemo } from 'react'
import { useQuizStore, type QuizRun } from '../../store/quizStore'
import { quizItems } from './pool'
import { QuizQuestion } from './QuizQuestion'
import { QuizSetupForm } from './QuizSetupForm'
import { QuizSummary } from './QuizSummary'

export function QuizPage() {
  const run = useQuizStore((s) => s.run)
  return run?.open ? <Running run={run} /> : <QuizSetupForm />
}

function Running({ run }: { run: QuizRun }) {
  const { setup, seed } = run
  // Se arman una vez por Quiz: son cientos de situaciones.
  const items = useMemo(() => quizItems(setup, seed), [setup, seed])
  const item = items[run.index]
  return item ? <QuizQuestion key={run.index} run={run} item={item} /> : <QuizSummary run={run} items={items} />
}
