import { OptionGroup } from '../../components/ui/OptionGroup'
import { COVERAGES, COVER_FAMILIES, familyOf, usualCover3 } from '../../data/coverages'

const VARIANTS = COVERAGES.filter((c) => c.variant)

interface Props {
  frontId: string
  coverageId: string
  onChange: (coverageId: string) => void
  /** Respuesta oculta: no se marca nada ni se dice por qué. */
  concealed?: boolean
}

/** Cover por familia y, debajo, su variante. La variante siempre ocupa su lugar para que el panel no brinque. */
export function CoverOptions({ frontId, coverageId, onChange, concealed }: Props) {
  const family = familyOf(coverageId)
  const coverage = COVERAGES.find((c) => c.id === coverageId)!
  const varies = Boolean(coverage.variant)
  return (
    <>
      <OptionGroup
        label="Cover"
        value={family.id}
        // Cover 3 abre en la variante que se acostumbra en ese frente.
        onChange={(id) => id !== family.id && onChange(id === 'cover-3' ? usualCover3(frontId) : id)}
        muted={concealed}
        options={COVER_FAMILIES.map((f) => ({
          value: f.id,
          label: f.name.replace('Cover ', 'C'),
          hint: f.covers.length > 1 ? `${f.name}: ${f.covers.map((c) => c.variant).join(', ')}` : f.covers[0].summary,
        }))}
        note={concealed ? 'Respuesta oculta: aquí no se marca cuál es.' : coverage.summary}
        noteLines={3}
      />
      <OptionGroup
        label="Variante"
        value={coverageId}
        onChange={onChange}
        muted={concealed || !varies}
        options={VARIANTS.map((c) => ({ value: c.id, label: c.variant!, hint: c.summary, disabled: concealed || !varies }))}
        note={concealed ? 'Se puede cambiar con la respuesta a la vista.' : varies ? 'Quién baja y quién cubre el tercio strong.' : 'Solo Cover 3 tiene variantes.'}
      />
    </>
  )
}
