import { useStore } from "@tanstack/react-form"

import { FichaDatos } from "@/components/ficha-datos"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { TrashIcon, UploadSimpleIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { PautaRegistrada } from "@/features/evaluacion-desempeno/components/ficha/pauta-registrada"
import { ResumenSistemaAdjuntado } from "@/features/evaluacion-desempeno/components/ficha/resumen-sistema"
import { EnlacesArchivos } from "@/features/evaluacion-desempeno/components/enlaces-archivos"
import { useAportarEvidencia, useRetirarEvidencia } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { useCompetenciasEvaluacionQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { makeEvidenciaFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { Evidencia, FichaEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura, CampoSoportes } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import {
  autoria,
  DESCRIPCION_EVIDENCIA_MAX,
  FUNCION_TITULO,
  MAX_ARCHIVOS_EVIDENCIA,
  MAX_MB_ARCHIVO_EVIDENCIA,
  nombresCompetencias,
} from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

const aFecha = (iso: string) => new Date(`${iso}T00:00:00`)

interface ValoresEvidencia {
  tipo: string
  fecha: string
  competencias: number[]
  descripcion: string
  archivos: File[]
}

/**
 * Aportar evidencia (D.2.FIC.12 y, en Mi evaluación, 12a): el mismo modal para el evaluador, el apoyo y el evaluado,
 * solo En seguimiento. «Aportada por» es quien consulta con su función. Hasta 5 archivos de 10 MB, sin ejecutables;
 * se avisa a la contraparte si la aporta otra persona.
 */
export function DialogAportarEvidencia({ ficha, onClose, onHecho }: { ficha: FichaEvaluacion; onClose: () => void; onHecho: () => void }) {
  const tipos = useLista("ED_TIPO_EVIDENCIA")
  const competencias = useCompetenciasEvaluacionQuery(ficha.id)
  const aportar = useAportarEvidencia()
  const inicial: ValoresEvidencia = { tipo: "", fecha: "", competencias: [], descripcion: "", archivos: [] }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeEvidenciaFormSchema(ficha.rangoCiclo, ficha.hoy) },
    onSubmit: ({ value }) => aportar.mutate({ evaluacionId: ficha.id, valores: value }, { onSuccess: onHecho }),
  })
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = useStore(
    form.store,
    (s) => s.values.tipo !== "" || s.values.fecha !== "" || s.values.competencias.length > 0 || s.values.descripcion !== "" || s.values.archivos.length > 0,
  )
  const tope = ficha.hoy < ficha.rangoCiclo.hasta ? ficha.hoy : ficha.rangoCiclo.hasta
  const cerrar = () => !aportar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Aportar evidencia</DialogTitle>
        </DialogHeader>
        {aportar.error ? <ErrorNoticeBanner error={aportar.error} /> : null}
        <form
          id="desempeno-evidencia"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.AppField name="tipo">{(f) => <f.SelectField label="Tipo de evidencia" required options={tipos.opciones} />}</form.AppField>
            <form.AppField name="fecha">
              {(f) => <f.DateField label="Fecha de la evidencia" required minDate={aFecha(ficha.rangoCiclo.desde)} maxDate={aFecha(tope)} />}
            </form.AppField>
          </div>
          <form.Field name="competencias">
            {(f) => {
              const invalido = isFieldInvalid(f, intentos)
              return (
                <Field variant="outlined" data-invalid={invalido || undefined} className="gap-2">
                  <FieldLabel htmlFor="evidencia-competencias">Competencias asociadas*</FieldLabel>
                  <SubjectsMultiSelect
                    id="evidencia-competencias"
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
            {(f) => <f.TextareaField label="Descripción" required maxLength={DESCRIPCION_EVIDENCIA_MAX} rows={3} />}
          </form.AppField>
          <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.Field name="archivos">
              {(f) => (
                <CampoSoportes
                  id="evidencia-archivos"
                  label="Archivos"
                  archivos={f.state.value}
                  onChange={(a) => f.handleChange(a)}
                  maximo={MAX_ARCHIVOS_EVIDENCIA}
                  descripcion={`Hasta ${MAX_ARCHIVOS_EVIDENCIA} archivos de ${MAX_MB_ARCHIVO_EVIDENCIA} MB.`}
                  error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                  disabled={aportar.isPending}
                />
              )}
            </form.Field>
            <CampoSoloLectura id="evidencia-aportada-por" label="Aportada por" valor={`${ficha.persona} · ${FUNCION_TITULO[ficha.funcion]}`} />
          </div>
        </form>
        <PieFormulario
          formId="desempeno-evidencia"
          cambios={cambios}
          pendiente={aportar.isPending}
          accion="Aportar"
          icono={<UploadSimpleIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/** «Ver detalle» de una evidencia (D.2.FIC.3a); la de Observación de clase trae la pauta que la originó y la del sistema, su resumen. */
export function DialogVerEvidencia({ evaluacionId, evidencia, onClose }: { evaluacionId: number; evidencia: Evidencia; onClose: () => void }) {
  const tipos = useLista("ED_TIPO_EVIDENCIA")
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detalle de la evidencia</DialogTitle>
        </DialogHeader>
        <FichaDatos
          datos={[
            { etiqueta: "Fecha", valor: fecha(evidencia.fecha) },
            { etiqueta: "Tipo", valor: tipos.etiqueta(evidencia.tipo) },
            { etiqueta: "Competencias", valor: nombresCompetencias(evidencia), ancho: true },
            { etiqueta: "Descripción", valor: evidencia.descripcion, ancho: true },
            { etiqueta: "Aportada por", valor: autoria(evidencia.aportadaPor) },
            { etiqueta: "Archivos", valor: <EnlacesArchivos archivos={evidencia.archivos} vacio="Sin archivos" /> },
          ]}
        />
        {evidencia.tipo === "OBSERVACION_CLASE" ? <PautaRegistrada evaluacionId={evaluacionId} evidenciaId={evidencia.id} /> : null}
        {evidencia.tipo === "REGISTRO_ACADEMICO" ? <ResumenSistemaAdjuntado evaluacionId={evaluacionId} evidenciaId={evidencia.id} /> : null}
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * «Ver archivos» de una evidencia (D.2.FIC.3a). Los datos de prueba solo traen el nombre, sin enlace.
 */
export function DialogArchivosEvidencia({ evidencia, onClose }: { evidencia: Evidencia; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Archivos de la evidencia</DialogTitle>
          <DialogDescription>{evidencia.descripcion}</DialogDescription>
        </DialogHeader>
        <EnlacesArchivos archivos={evidencia.archivos} vacio="La evidencia no tiene archivos." />
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Retirar evidencia (D.2.FIC.13): solo lo propio y antes de la valoración. No se elimina: queda en la Bitácora. */
export function DialogRetirarEvidencia({ evidencia, onClose, onHecho }: { evidencia: Evidencia; onClose: () => void; onHecho: () => void }) {
  const retirar = useRetirarEvidencia()
  return (
    <DialogoConfirmar
      titulo="Retirar la evidencia"
      iconoTitulo={<WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />}
      accion="Retirar evidencia"
      icono={<TrashIcon data-icon="inline-start" />}
      destructiva
      pendiente={retirar.isPending}
      error={retirar.error}
      onConfirmar={() => retirar.mutate(evidencia.id, { onSuccess: onHecho })}
      onClose={onClose}
    >
      <p>
        Se retirará la evidencia <strong>{evidencia.descripcion}</strong> ({fecha(evidencia.fecha)}).
      </p>
      <p>Dejará de mostrarse en la carpeta y quedará registrada en la Bitácora.</p>
    </DialogoConfirmar>
  )
}
