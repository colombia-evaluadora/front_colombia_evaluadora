import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { SelectOpciones } from "@/components/select-opciones"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { useAplicarEncuesta, useOpcionesEncuestaQuery, type DestinatarioEncuesta } from "@/features/evaluacion-desempeno/api/instrumentos"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"

/**
 * Aplicar una encuesta (D.7.ENC.2): se crea una por cada docente elegido y los destinatarios la reciben en su portal.
 * Destinatarios es solo lectura: lo calcula el back con los grupos de cada docente.
 */
export function DialogAplicarEncuesta({ cicloId, onClose, onHecho }: { cicloId: number; onClose: () => void; onHecho: (n: number) => void }) {
  const opciones = useOpcionesEncuestaQuery(cicloId)
  const destinatarios = useLista("ED_DESTINATARIO_ENCUESTA")
  const aplicar = useAplicarEncuesta(cicloId)
  const [encuesta, setEncuesta] = useState("")
  const [dirigidaA, setDirigidaA] = useState<DestinatarioEncuesta | "">("")
  const [docentes, setDocentes] = useState<number[]>([])
  const [abre, setAbre] = useState("")
  const [cierra, setCierra] = useState("")
  const [intento, setIntento] = useState(false)

  const elegidos = (opciones.data?.docentes ?? []).filter((d) => docentes.includes(d.id))
  const cuantos = (d: (typeof elegidos)[number]) => (dirigidaA === "ACUDIENTES" ? d.acudientes : dirigidaA === "ESTUDIANTES" ? d.estudiantes : 0)
  const total = elegidos.reduce((n, d) => n + cuantos(d), 0)
  const sinDestinatarios = dirigidaA ? elegidos.filter((d) => cuantos(d) === 0) : []

  const errores = {
    encuesta: !encuesta ? "Elija la encuesta." : null,
    dirigidaA: !dirigidaA ? "Elija a quién va dirigida." : null,
    docentes: docentes.length === 0
      ? "Elija uno o más docentes evaluados."
      : sinDestinatarios.length > 0
        ? `Sin ${dirigidaA === "ACUDIENTES" ? "acudientes" : "estudiantes"} con cuenta que puedan responder: ${sinDestinatarios.map((d) => d.nombre).join(", ")}.`
        : null,
    abre: !abre ? "Elija la fecha de apertura." : null,
    cierra: !cierra ? "Elija la fecha de cierre." : cierra <= abre ? "El cierre es posterior a la apertura." : null,
  }
  const cambios = Boolean(encuesta || dirigidaA || docentes.length || abre || cierra)
  const cerrar = () => !aplicar.isPending && onClose()

  const enviar = () => {
    setIntento(true)
    if (Object.values(errores).some(Boolean)) return
    aplicar.mutate(
      { cicloId, valores: { encuesta: Number(encuesta), dirigidaA: dirigidaA as DestinatarioEncuesta, evaluaciones: docentes, abre, cierra } },
      { onSuccess: (filas) => onHecho(filas.length) },
    )
  }

  const error = (campo: keyof typeof errores) => (intento && errores[campo] ? <FieldError>{errores[campo]}</FieldError> : null)
  const etiqueta = (texto: string) => (
    <span>
      {texto}
      <span data-required-mark="">*</span>
    </span>
  )

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Aplicar una encuesta</DialogTitle>
        </DialogHeader>
        <ErrorNoticeBanner error={aplicar.error ?? opciones.error} />
        <form
          id="desempeno-aplicar-encuesta"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            enviar()
          }}
        >
          <Field variant="outlined" className="gap-2" data-invalid={(intento && errores.encuesta) || undefined}>
            <FieldLabel htmlFor="encuesta-modelo">{etiqueta("Encuesta")}</FieldLabel>
            <SelectOpciones
              id="encuesta-modelo"
              value={encuesta}
              onValueChange={setEncuesta}
              opciones={(opciones.data?.encuestas ?? []).map((e) => ({ value: String(e.id), label: e.nombre }))}
              placeholder={opciones.isPending ? "Cargando…" : "Seleccione"}
            />
            {error("encuesta")}
          </Field>
          <MarcoOpciones
            id="encuesta-dirigida"
            label="Dirigida a"
            required
            error={intento ? (errores.dirigidaA ?? undefined) : undefined}
          >
            <RadioGroup value={dirigidaA} onValueChange={(v) => setDirigidaA(v as DestinatarioEncuesta)} className="flex flex-wrap gap-4">
              {destinatarios.opciones.map((o) => (
                <label key={o.value} className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value={o.value} />
                  {o.label}
                </label>
              ))}
            </RadioGroup>
          </MarcoOpciones>
          <Field variant="outlined" className="gap-2" data-invalid={(intento && errores.docentes) || undefined}>
            <FieldLabel htmlFor="encuesta-docentes">{etiqueta("Docentes evaluados")}</FieldLabel>
            <SubjectsMultiSelect
              id="encuesta-docentes"
              options={(opciones.data?.docentes ?? []).map((d) => ({ id: d.id, label: d.nombre }))}
              value={docentes}
              onChange={setDocentes}
              placeholder="Seleccione"
              emptyMessage="No hay participantes Docente en el ciclo."
            />
            {error("docentes")}
          </Field>
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
            <Field variant="outlined" className="gap-2" data-invalid={(intento && errores.abre) || undefined}>
              <FieldLabel htmlFor="encuesta-abre">{etiqueta("Fecha de apertura")}</FieldLabel>
              <DatePicker id="encuesta-abre" value={parseDateValue(abre)} onChange={(d) => setAbre(formatDateValue(d))} minDate={new Date()} />
              {error("abre")}
            </Field>
            <Field variant="outlined" className="gap-2" data-invalid={(intento && errores.cierra) || undefined}>
              <FieldLabel htmlFor="encuesta-cierra">{etiqueta("Fecha de cierre")}</FieldLabel>
              <DatePicker
                id="encuesta-cierra"
                value={parseDateValue(cierra)}
                onChange={(d) => setCierra(formatDateValue(d))}
                minDate={parseDateValue(abre) ?? new Date()}
              />
              {error("cierra")}
            </Field>
            <CampoSoloLectura id="encuesta-destinatarios" label="Destinatarios" valor={dirigidaA && docentes.length ? String(total) : null} />
          </div>
        </form>
        <PieFormulario
          formId="desempeno-aplicar-encuesta"
          cambios={cambios}
          pendiente={aplicar.isPending}
          accion="Aplicar encuesta"
          icono={<ControlPointIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
