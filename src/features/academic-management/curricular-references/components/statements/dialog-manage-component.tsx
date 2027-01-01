import { useEffect, useState, type ReactNode, type SubmitEvent } from "react"

import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Switch } from "@/components/ui/switch"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { cn } from "@/lib/utils"
import { CountedTextarea } from "@/features/academic-management/curricular-references/components/forms/counted-textarea"
import { useNotify } from "@/components/notice/notice-context"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { getErrorMessage } from "@/lib/api-client"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

import {
  useCreateEvidences,
  useCreateStatement,
  useUpdateEvidence,
  useUpdateStatement,
} from "@/features/academic-management/curricular-references/api/mutations/use-statement-mutations"
import { enFrase } from "@/features/academic-management/curricular-references/utils/plural-label"
import { deArticuloRotulo, terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"

export interface ManageTarget {
  /** "statement" = [Nivel 1]; "evidence" = [Nivel 2]. */
  kind: "statement" | "evidence"
  /** Componente que se edita; `null` = agregar. */
  item: { id: number; text: string; active: boolean; /** Ya citado: no se puede eliminar, sí inactivar. */ used?: boolean } | null
}

interface ManageComponentDialogProps {
  target: ManageTarget | null
  onClose: () => void
  curricularReferenceId: number
  /** Rótulo de Nivel 1 / Nivel 2 del referente. */
  level1Label: string
  level2Label: string
  /** Plurales de Secuencia de Actividades y de Ejecución: dónde se usa cada nivel. */
  sequences: string
  executions: string
  /** Filtros del panel izquierdo: el nuevo [Nivel 1] los toma como Grado y Área. */
  areaId: number | null
  gradeId: number | null
  /** Nivel 1 seleccionado (para agregar [Nivel 2]). */
  statementId: number | null
  /** «[Nivel 2] N del [Nivel 1] M · Grado · Área» (o «[Nivel 1] M · Grado · Área»). */
  context: ReactNode
  onCreatedStatement?: (id: number) => void
}

const MIN_LENGTH = 10
const MAX_LENGTH = 500

/** GES.3 / GES.4: mismo formulario para agregar y editar un componente de cualquier nivel (solo Descripción y Estado). */
export function ManageComponentDialog({
  target,
  onClose,
  curricularReferenceId,
  level1Label,
  level2Label,
  sequences,
  executions,
  areaId,
  gradeId,
  statementId,
  context,
  onCreatedStatement,
}: ManageComponentDialogProps) {
  const { notify } = useNotify()
  const soloEnLinea = useOfflineWritable()
  const open = target != null
  const isEvidence = target?.kind === "evidence"
  const isEditMode = target?.item != null
  const levelLabel = isEvidence ? level2Label : level1Label

  const [text, setText] = useState("")
  const [active, setActive] = useState(true)
  const [error, setError] = useState("")
  const [backendError, setBackendError] = useState<{ id: number; message: string } | null>(null)

  useEffect(() => {
    if (!target) return
    setText(target.item?.text ?? "")
    setActive(target.item?.active ?? true)
    setError("")
    setBackendError(null)
  }, [target])

  function onSaved(message: string, queued?: boolean) {
    notify(queued ? QUEUED_MESSAGE : message)
    onClose()
  }
  function onFailed(err: unknown) {
    const message = getErrorMessage(err)
    // Descripción repetida (23505): el error va en su campo.
    if (/^Ya existe un registro/.test(message)) {
      setError(message)
      document.getElementById("component-text")?.focus()
      return
    }
    setBackendError((prev) => ({ id: (prev?.id ?? 0) + 1, message }))
  }

  const createStatement = useCreateStatement({
    mutationConfig: {
      onSuccess: (result) => {
        if (result.id != null) onCreatedStatement?.(result.id)
        onSaved(`${level1Label} cread${terminacionRotulo(level1Label)} correctamente.`, result.queued)
      },
      onError: onFailed,
    },
  })
  const updateStatement = useUpdateStatement({
    mutationConfig: { onSuccess: (result) => onSaved(`${level1Label} actualizad${terminacionRotulo(level1Label)} correctamente.`, result?.queued), onError: onFailed },
  })
  const createEvidence = useCreateEvidences({
    mutationConfig: { onSuccess: (result) => onSaved(`${level2Label} agregad${terminacionRotulo(level2Label)} correctamente.`, result?.queued), onError: onFailed },
  })
  const updateEvidence = useUpdateEvidence({
    mutationConfig: { onSuccess: (result) => onSaved(`${level2Label} actualizad${terminacionRotulo(level2Label)} correctamente.`, result?.queued), onError: onFailed },
  })

  const isPending =
    createStatement.isPending || updateStatement.isPending || createEvidence.isPending || updateEvidence.isPending
  const isDirty = target?.item
    ? text.trim() !== target.item.text || active !== target.item.active
    : text !== "" || !active

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!target) return
    const value = text.trim()
    const problema = !value ? "Escriba la descripción." : value.length < MIN_LENGTH ? `Mínimo ${MIN_LENGTH} caracteres.` : ""
    if (problema) {
      setError(problema)
      document.getElementById("component-text")?.focus()
      return
    }
    if (target.item && !isDirty) {
      onClose()
      return
    }
    setBackendError(null)

    // Los errores del backend los muestra `onError` de cada mutación.
    try {
      if (target.item) {
        const values = { text: value, active }
        if (isEvidence) await updateEvidence.mutateAsync({ id: target.item.id, values })
        else await updateStatement.mutateAsync({ id: target.item.id, values })
      } else if (isEvidence) {
        if (statementId == null) return
        await createEvidence.mutateAsync({ curricularReferenceId, statementId, texts: [value], active })
      } else {
        await createStatement.mutateAsync({ curricularReferenceId, areaId, gradeId, text: value, active })
      }
    } catch {
      // ya notificado en onError
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="shrink-0 px-6 pt-6">
          <DialogTitle className="break-words hyphens-auto" lang="es">
            {isEditMode ? "Editar" : "Agregar"} {enFrase(levelLabel)}
          </DialogTitle>
          {context ? <DialogDescription>{context}</DialogDescription> : null}
          <NoticeBanner
            notice={backendError}
            onClose={() => setBackendError(null)}
            variant="error"
            autoCloseMs={12000}
            className="mt-2"
          />
        </DialogHeader>

        <form
          id="manage-component-form"
          onSubmit={handleSubmit}
          className="scrollbar-slim min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-6"
        >
          <Field orientation="vertical" variant="outlined" data-invalid={error ? "true" : undefined}>
            <FieldLabel htmlFor="component-text" className="right-2.5 w-auto break-words hyphens-auto" lang="es">
              <span>
                Descripción<span data-required-mark="">*</span>
              </span>
            </FieldLabel>
            <CountedTextarea
              id="component-text"
              value={text}
              maxLength={MAX_LENGTH}
              aria-invalid={Boolean(error)}
              onChange={(event) => {
                setText(event.target.value)
                setError("")
              }}
              placeholder={`Escriba la descripción ${deArticuloRotulo(levelLabel)} ${enFrase(levelLabel)}`}
              className={cn(TEXTAREA_OUTLINED, "max-w-full min-h-32 break-all")}
            />
            <FieldError>{error}</FieldError>
          </Field>

          {target?.item?.used && text.trim() !== target.item.text ? (
            <Alert variant="info" className="mt-4">
              <InfoIcon />
              <AlertDescription>
                {`Ya se usó en ${isEvidence ? executions : sequences}: la nueva descripción se verá también en lo ya planeado.`}
              </AlertDescription>
            </Alert>
          ) : null}

          <MarcoOpciones
            id="component-status-marco"
            label="Estado"
            required
            className="mt-6"
            descripcion={
              target?.item?.used
                ? `Ya se usó en ${isEvidence ? executions : sequences}: no se puede eliminar, pero sí inactivar.`
                : undefined
            }
          >
            <label className="flex w-fit cursor-pointer items-center gap-2">
              <Switch
                id="component-status"
                round
                size="sm"
                aria-labelledby="component-status-marco-label"
                checked={active}
                onCheckedChange={setActive}
              />
              <span className={active ? undefined : "text-muted-foreground"}>{active ? "Activo" : "Inactivo"}</span>
            </label>
          </MarcoOpciones>
        </form>

        <DialogFooter className="m-0 shrink-0 items-center justify-end gap-2 px-6 pb-6">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button size="sm" type="button" variant="outline" color="neutral" disabled={isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            {isDirty ? "Cancelar" : "Cerrar"}
          </Button>
          <Button
            size="sm"
            type="submit"
            form="manage-component-form"
            variant="fill"
            color="primary"
            disabled={isPending || !isDirty || soloEnLinea.disabled}
            title={soloEnLinea.tooltip ?? undefined}
          >
            <CheckIcon data-icon="inline-start" />
            {isPending ? "Guardando..." : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
