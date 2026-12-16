import { useState } from "react"
import { useStore } from "@tanstack/react-form"
import { z } from "zod"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { InfoIcon, PaperclipIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { useAdjuntarEvidenciaSistema, useDescartarEvidenciaSistema } from "@/features/evaluacion-desempeno/api/mutations/evidencia-sistema"
import { useEvidenciaSistemaQuery } from "@/features/evaluacion-desempeno/api/query/use-evidencia-sistema-query"
import { useCompetenciasEvaluacionQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import type { EvidenciaSistema, FichaEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

const DESCRIPCION_MIN = 10
const DESCRIPCION_MAX = 300

const adjuntarSchema = z.object({
  competencias: z.array(z.number()).min(1, "Elija una o más competencias que sustenta."),
  descripcion: z
    .string()
    .trim()
    .min(DESCRIPCION_MIN, `La descripción va de ${DESCRIPCION_MIN} a ${DESCRIPCION_MAX} caracteres.`)
    .max(DESCRIPCION_MAX, `La descripción va de ${DESCRIPCION_MIN} a ${DESCRIPCION_MAX} caracteres.`),
})

/**
 * Evidencia del sistema (D.7.SIS.1; informe §2.1): en Mi evaluación › Evidencias, el resumen de Seguimiento de la
 * enseñanza del período vigente, sin datos de estudiantes. Se ofrece una vez por período: adjuntarlo o no.
 */
export function EvidenciaSistemaBloque({ ficha }: { ficha: FichaEvaluacion }) {
  const { notify } = useNotify()
  const q = useEvidenciaSistemaQuery(ficha.funcion === "EVALUADO")
  const descartar = useDescartarEvidenciaSistema()
  const [adjuntando, setAdjuntando] = useState(false)
  const s = q.data
  if (!s?.disponible || !s.puedeDecidir) return null

  return (
    <section aria-labelledby="evidencia-sistema-titulo" className="flex flex-col gap-3">
      <Alert>
        <InfoIcon aria-hidden="true" />
        <AlertDescription>El sistema tiene un resumen de su enseñanza para usar como evidencia. Revíselo antes de decidir si lo adjunta.</AlertDescription>
      </Alert>
      <ErrorNoticeBanner error={descartar.error} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 id="evidencia-sistema-titulo" className="text-base font-bold">
          Resumen de Seguimiento de la enseñanza · {s.periodo}
        </h3>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            color="neutral"
            disabled={descartar.isPending}
            onClick={() => descartar.mutate(undefined, { onSuccess: () => notify("El resumen no se adjuntó a la carpeta.") })}
          >
            {descartar.isPending ? <Spinner data-icon="inline-start" /> : <XIcon data-icon="inline-start" />}
            No adjuntar
          </Button>
          <Button type="button" disabled={descartar.isPending} onClick={() => setAdjuntando(true)}>
            <PaperclipIcon data-icon="inline-start" />
            Adjuntar como evidencia
          </Button>
        </div>
      </div>
      <TablaIndicadores resumen={s} />
      {adjuntando ? (
        <DialogAdjuntarResumen
          ficha={ficha}
          resumen={s}
          onClose={() => setAdjuntando(false)}
          onHecho={() => {
            setAdjuntando(false)
            notify("Resumen adjuntado a la carpeta de evidencias.", { variant: "success" })
          }}
        />
      ) : null}
    </section>
  )
}

function TablaIndicadores({ resumen }: { resumen: EvidenciaSistema }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Indicador</TableHead>
          <TableHead className="text-center">Valor</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {resumen.indicadores.map((i) => (
          <TableRow key={i.id}>
            <TableCell>{i.indicador}</TableCell>
            <TableCell className="text-center tabular-nums">{i.valor == null ? "—" : i.unidad === "PORCENTAJE" ? `${i.valor} %` : i.valor}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** D.7.SIS.2: tipo y fecha fijos; competencias y descripción (ya escrita, ajustable). */
function DialogAdjuntarResumen({
  ficha,
  resumen,
  onClose,
  onHecho,
}: {
  ficha: FichaEvaluacion
  resumen: EvidenciaSistema
  onClose: () => void
  onHecho: () => void
}) {
  const tipos = useLista("ED_TIPO_EVIDENCIA")
  const competencias = useCompetenciasEvaluacionQuery(ficha.id)
  const adjuntar = useAdjuntarEvidenciaSistema()
  const form = useAppForm({
    defaultValues: { competencias: [] as number[], descripcion: resumen.descripcionSugerida ?? "" },
    validators: { onSubmit: adjuntarSchema },
    onSubmit: ({ value }) => adjuntar.mutate(value, { onSuccess: onHecho }),
  })
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = useStore(form.store, (s) => s.values.competencias.length > 0 || s.values.descripcion !== (resumen.descripcionSugerida ?? ""))
  const cerrar = () => !adjuntar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Adjuntar el resumen como evidencia</DialogTitle>
        </DialogHeader>
        <ErrorNoticeBanner error={adjuntar.error} />
        <form
          id="desempeno-evidencia-sistema"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <CampoSoloLectura id="evidencia-sistema-tipo" label="Tipo de evidencia" valor={tipos.etiqueta("REGISTRO_ACADEMICO")} />
            <CampoSoloLectura id="evidencia-sistema-fecha" label="Fecha" valor={fecha(ficha.hoy)} />
          </div>
          <form.Field name="competencias">
            {(f) => {
              const invalido = isFieldInvalid(f, intentos)
              return (
                <Field variant="outlined" data-invalid={invalido || undefined} className="gap-2">
                  <FieldLabel htmlFor="evidencia-sistema-competencias">Competencias que sustenta*</FieldLabel>
                  <SubjectsMultiSelect
                    id="evidencia-sistema-competencias"
                    options={(competencias.data ?? []).map((c) => ({ id: c.id, label: c.nombre }))}
                    value={f.state.value}
                    onChange={(v) => f.handleChange(v)}
                    placeholder={competencias.isPending ? "Cargando…" : "Seleccione"}
                    emptyMessage="No hay competencias para este tipo de evaluado."
                  />
                  {invalido ? <FieldError errors={toFieldErrors(f.state.meta.errors)} /> : null}
                </Field>
              )
            }}
          </form.Field>
          <form.AppField name="descripcion">
            {(f) => <f.TextField label="Descripción" required maxLength={DESCRIPCION_MAX} />}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-evidencia-sistema"
          cambios={cambios}
          pendiente={adjuntar.isPending}
          accion="Adjuntar"
          icono={<PaperclipIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
