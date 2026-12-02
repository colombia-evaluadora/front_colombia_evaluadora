import { useEffect } from "react"
import type { AnyFieldApi } from "@tanstack/react-form"
import { useFormDisabled } from "@/lib/forms"

import type { SubjectOption } from "@/features/establishment/academic-period/api/query/use-subjects"
import type { AreaOption } from "@/features/establishment/academic-period/api/query/use-period-areas"
import { RequiredCurriculumSelect } from "@/features/establishment/academic-period/components/fields/required-curriculum-select"

export function RequiredSubjectsField({
  field,
  mode,
  areas,
  subjects,
  emptyMessage,
}: {
  field: AnyFieldApi
  mode: "AR" | "AS"
  areas: AreaOption[]
  subjects: SubjectOption[]
  emptyMessage: string
}) {
  const disabled = useFormDisabled()
  // Quita las que ya no están en el catálogo del período (Regla 41).
  useEffect(() => {
    const validIds = new Set((mode === "AR" ? areas : subjects).map((o) => o.id))
    const current = field.state.value as number[]
    const valid = current.filter((id) => validIds.has(id))
    if (valid.length !== current.length) field.handleChange(valid)
  }, [mode, areas, subjects, field])

  return (
    <RequiredCurriculumSelect
      mode={mode}
      areas={areas}
      subjects={subjects}
      value={field.state.value as number[]}
      onChange={(values) => field.handleChange(values)}
      emptyMessage={emptyMessage}
      disabled={disabled}
    />
  )
}
