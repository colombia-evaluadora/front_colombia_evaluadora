import { useState } from "react"
import type { AnyFieldApi } from "@tanstack/react-form"
import { useFormDisabled } from "@/lib/forms"

import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { CharacterCounter } from "@/components/ui/character-counter"
import { CaretDownIcon, CheckIcon, PencilIcon, XIcon, ControlPointIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { getErrorMessage } from "@/lib/api-client"

import { useRenameGradeRequirement } from "@/features/establishment/academic-period/api/mutations/update-promotion-criteria"
import {
  NORM_REQUIREMENTS,
  PROMOTION_REQUIREMENTS_MAX,
} from "@/features/establishment/academic-period/api/schema"
import { toPeriodoLongTextInput } from "@/features/establishment/academic-period/utils/text-input"

// Requisitos de grado (Regla 105): los de la norma siempre aplican y se ven fijos;
// los propios (3 a 80 caracteres, únicos, hasta 10) se escriben abajo y quedan
// marcados; desmarcar uno propio lo quita. Uno ya guardado se renombra al momento
// para conservar lo marcado por estudiante. Lo marcado se ve como chips.
const COMPLEMENTARY_KEY = "__complementaria__"
const AYUDA_COMPLEMENTARIA =
  "Con Sí, es requisito de grado para quien tiene matrícula complementaria en el año del grado. No se marca por estudiante: el sistema lo verifica con el resultado del cierre de esa matrícula; solo se cumple con Aprobado."

interface RequirementRow {
  key: string
  label: string
  checked: boolean
  kind: "norm" | "complementary" | "own"
}

export function GradeRequirementsField({
  complementary,
  norm,
  own,
  ownIds,
}: {
  complementary: AnyFieldApi
  norm: AnyFieldApi
  own: AnyFieldApi
  ownIds?: Map<string, number>
}) {
  // Solo lectura: la lista se puede abrir para consultar, pero no se marca ni se agrega.
  const disabled = useFormDisabled()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [error, setError] = useState<string | null>(null)
  const normValue = norm.state.value as string[]
  const ownItems = own.state.value as string[]
  const isFull = ownItems.length >= PROMOTION_REQUIREMENTS_MAX
  const { notify } = useNotify()
  const [renaming, setRenaming] = useState<{ id: number; from: string; value: string } | null>(null)
  const renameMutation = useRenameGradeRequirement({
    mutationConfig: {
      onSuccess: (_data, { name }) => {
        if (renaming) own.handleChange(ownItems.map((i) => (i === renaming.from ? name.trim() : i)))
        setRenaming(null)
        notify("Requisito renombrado.")
      },
      onError: (e) => setError(getErrorMessage(e)),
    },
  })

  function saveRename() {
    if (!renaming) return
    const name = renaming.value.trim()
    if (name.length < 3 || name.length > 80) {
      setError("El requisito debe tener entre 3 y 80 caracteres.")
      return
    }
    renameMutation.mutate({ id: renaming.id, name })
  }

  // Orden de la lista: la norma, la complementaria y luego los propios.
  const rows: RequirementRow[] = [
    ...NORM_REQUIREMENTS.map((r) => ({
      key: r.code,
      label: r.label,
      checked: normValue.includes(r.code),
      kind: "norm" as const,
    })),
    {
      key: COMPLEMENTARY_KEY,
      label: "Aprobar la formación de la matrícula complementaria",
      checked: Boolean(complementary.state.value),
      kind: "complementary",
    },
    ...ownItems.map((item) => ({
      key: `own:${item}`,
      label: item,
      checked: true,
      kind: "own" as const,
    })),
  ]
  const selected = rows.filter((r) => r.checked)

  function toggle(row: RequirementRow, checked: boolean) {
    if (row.kind === "norm") {
      return
    } else if (row.kind === "complementary") {
      complementary.handleChange(checked)
    } else if (!checked) {
      own.handleChange(ownItems.filter((i) => i !== row.label))
    }
  }

  function add() {
    const name = draft.trim()
    if (name.length < 3 || name.length > 80) {
      setError("El requisito debe tener entre 3 y 80 caracteres.")
      return
    }
    if (rows.some((r) => r.label.trim().toLowerCase() === name.toLowerCase())) {
      setError("Ya existe un requisito con ese nombre.")
      return
    }
    own.handleChange([...ownItems, name])
    setDraft("")
    setError(null)
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm">Requisitos de grado</span>
      <div className="rounded-md border border-input">
        <div className="flex items-start gap-2 px-3 py-2">
          <div className="flex min-h-7 flex-1 flex-wrap items-center gap-2">
            {selected.length === 0 ? (
              <span className="text-sm text-muted-foreground">Ninguno</span>
            ) : (
              selected.map((row) => (
                <Badge key={row.key} variant="soft" color="info" className="gap-1 pr-1">
                  {row.label}
                  {row.kind !== "norm" && (
                    <button
                      type="button"
                      aria-label={`Quitar ${row.label}`}
                      onClick={() => toggle(row, false)}
                      disabled={disabled}
                      className="grid size-5 place-items-center rounded-full opacity-70 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  )}
                </Badge>
              ))
            )}
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? "Ocultar requisitos" : "Ver requisitos"}
            onClick={() => setOpen((v) => !v)}
            className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <CaretDownIcon className={cn("size-5 transition-transform", open && "rotate-180")} />
          </button>
        </div>

        {open && (
          <div className="border-t border-input">
            <ul className="flex flex-col py-1">
              {rows.map((row) => {
                const savedId =
                  row.kind === "own" ? ownIds?.get(row.label.trim().toLowerCase()) : undefined
                if (renaming && savedId === renaming.id) {
                  return (
                    <li key={row.key} className="flex items-center gap-2 px-3 py-1">
                      <Input variant="outlined" placeholder="Agregar"
                        aria-label={`Nuevo nombre de ${row.label}`}
                        maxLength={80}
                        value={renaming.value}
                        onChange={(e) => {
                          setRenaming({
                            ...renaming,
                            value: toPeriodoLongTextInput(e.target.value),
                          })
                          setError(null)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault()
                            saveRename()
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        color="neutral"
                        onClick={() => setRenaming(null)}
                      >
                        <XIcon data-icon="inline-start" />
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        color="primary"
                        disabled={renameMutation.isPending}
                        onClick={saveRename}
                      >
                        <CheckIcon data-icon="inline-start" />
                        Guardar
                      </Button>
                    </li>
                  )
                }
                return (
                  <li key={row.key} className="flex items-center">
                    <label
                      className={cn(
                        "flex flex-1 items-center gap-3 px-3 py-2 text-sm",
                        row.kind === "norm" ? "cursor-default" : "cursor-pointer hover:bg-muted/50",
                      )}
                    >
                      <Checkbox
                        // Los de la norma siempre aplican y no se configuran (5.5).
                        disabled={disabled || row.kind === "norm"}
                        checked={row.checked}
                        onCheckedChange={(checked) => toggle(row, Boolean(checked))}
                      />
                      {row.kind === "complementary" ? (
                        <TituloConAyuda titulo={row.label} ayuda={AYUDA_COMPLEMENTARIA} />
                      ) : (
                        row.label
                      )}
                    </label>
                    {savedId != null && !disabled && (
                      <Button
                        type="button"
                        variant="ghost"
                        color="neutral"
                        size="icon-sm"
                        className="mr-2"
                        aria-label={`Cambiar el nombre de ${row.label}`}
                        title="Cambiar el nombre"
                        onClick={() =>
                          setRenaming({ id: savedId, from: row.label, value: row.label })
                        }
                      >
                        <PencilIcon />
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
            <div className="flex flex-col gap-1 border-t border-input p-3">
              <div className="flex items-start gap-2">
                <Field
                  variant="outlined"
                  className="flex-1"
                  data-invalid={error ? true : undefined}
                >
                  <FieldLabel htmlFor="own-requirement">Requisito propio</FieldLabel>
                  <div className="relative">
                    <Input
                      id="own-requirement"
                      placeholder="Escriba un requisito..."
                      maxLength={80}
                      disabled={isFull || disabled}
                      value={draft}
                      aria-invalid={error ? true : undefined}
                      className="pr-16"
                      onChange={(e) => {
                        setDraft(toPeriodoLongTextInput(e.target.value))
                        setError(null)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          add()
                        }
                      }}
                    />
                    <CharacterCounter
                      value={draft}
                      max={80}
                      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
                    />
                  </div>
                </Field>
                <Button
                  type="button"
                  color="primary"
                  disabled={isFull || disabled}
                  onClick={add}
                  className="h-10"
                >
                  <ControlPointIcon data-icon="inline-start" />
                  Agregar requisito
                </Button>
              </div>
              {error ? (
                <p className="text-sm text-red">{error}</p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {isFull
                    ? `Ya tiene los ${PROMOTION_REQUIREMENTS_MAX} requisitos propios permitidos.`
                    : "No puede ser un requisito de pago."}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
