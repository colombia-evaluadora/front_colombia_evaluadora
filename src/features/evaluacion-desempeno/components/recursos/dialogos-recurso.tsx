import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { FichaDatos } from "@/components/ficha-datos"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { GavelIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"
import { cn } from "@/lib/utils"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import { EnlacesArchivos } from "@/features/evaluacion-desempeno/components/enlaces-archivos"
import { useResolverRecurso } from "@/features/evaluacion-desempeno/api/mutations/recursos"
import { useRecursoQuery } from "@/features/evaluacion-desempeno/api/query/use-recursos-query"
import { makeAjusteFormSchema, resolverRecursoFormSchema, type AjusteFormValues } from "@/features/evaluacion-desempeno/api/schema"
import type { DecisionRecurso, RecursoDetalle, ResultadoResolucion, ValoracionRecurso } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { AvisoPestana } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { SubtituloCompetencia } from "@/features/evaluacion-desempeno/components/ficha/tabla-competencias"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { decimales, fechaHora } from "@/features/evaluacion-desempeno/lib/formato"
import { accionResolver, MOTIVACION_RECURSO_MAX, SUSTENTO_AJUSTE_MAX, TEXTO_MODIFICA, vistaPreviaAjuste } from "@/features/evaluacion-desempeno/lib/recursos"

/**
 * Resolver un recurso (D.3.REC.2 a 4): carga el detalle y abre el modal de la decisión; con «Modifica la evaluación»
 * sigue a la valoración ajustada con la motivación ya escrita. Al terminar, la evaluación vuelve a Notificada (o queda
 * con la valoración ajustada vigente) y se avisa al evaluado, sin calificaciones.
 */
export function FlujoResolverRecurso({ id, onClose, onHecho }: { id: number; onClose: () => void; onHecho: (r: ResultadoResolucion, decision: DecisionRecurso) => void }) {
  const q = useRecursoQuery(id)
  const [ajuste, setAjuste] = useState<{ motivacion: string } | null>(null)
  if (!q.data) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent showCloseButton={false} className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Cargando el recurso…</DialogTitle>
          </DialogHeader>
          {q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-48 w-full" />}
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
  if (ajuste) {
    return <DialogValoracionAjustada recurso={q.data} motivacion={ajuste.motivacion} onClose={onClose} onHecho={(r) => onHecho(r, "MODIFICA")} />
  }
  return (
    <DialogResolverRecurso
      recurso={q.data}
      onClose={onClose}
      onModificar={(motivacion) => setAjuste({ motivacion })}
      onHecho={(r) => onHecho(r, "CONFIRMA")}
    />
  )
}

/**
 * Resolver recurso o apelación (D.3.REC.2, 2a a 2c): tipo, fecha y hora de presentación y motivos en solo lectura;
 * la decisión (ninguna marcada al abrir) y la motivación (hasta 3000). El botón queda inactivo hasta elegir y escribir.
 * «Confirma la evaluación» resuelve aquí mismo; «Modifica la evaluación» abre la valoración ajustada.
 */
function DialogResolverRecurso({
  recurso,
  onClose,
  onModificar,
  onHecho,
}: {
  recurso: RecursoDetalle
  onClose: () => void
  onModificar: (motivacion: string) => void
  onHecho: (r: ResultadoResolucion) => void
}) {
  const tipos = useLista("ED_TIPO_RECURSO")
  const decisiones = useLista("ED_DECISION_RECURSO")
  const resolver = useResolverRecurso()
  const apelacion = recurso.tipo === "APELACION"
  const form = useAppForm({
    defaultValues: { decision: "" as DecisionRecurso | "", motivacion: "" },
    validators: { onSubmit: resolverRecursoFormSchema },
    onSubmit: ({ value }) => {
      if (value.decision === "MODIFICA") return onModificar(value.motivacion)
      resolver.mutate({ id: recurso.id, decision: "CONFIRMA", motivacion: value.motivacion }, { onSuccess: onHecho })
    },
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = valores.decision !== "" || valores.motivacion !== ""
  const listo = valores.decision !== "" && valores.motivacion.trim() !== ""
  const cerrar = () => !resolver.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{apelacion ? `Resolver la apelación de ${recurso.evaluado}` : `Resolver el recurso de ${recurso.evaluado}`}</DialogTitle>
          <DialogDescription className="sr-only">Decisión y motivación del recurso.</DialogDescription>
        </DialogHeader>
        {resolver.error ? <ErrorNoticeBanner error={resolver.error} /> : null}
        <FichaDatos
          datos={[
            { etiqueta: "Tipo de recurso", valor: tipos.etiqueta(recurso.tipo) },
            { etiqueta: "Presentado", valor: fechaHora(recurso.presentado, ", ") },
            { etiqueta: "Motivos", valor: recurso.motivos, ancho: true },
            ...(recurso.soportes.length ? [{ etiqueta: "Soportes", valor: <EnlacesArchivos archivos={recurso.soportes} vacio="Sin soportes" />, ancho: true }] : []),
          ]}
        />
        <form
          id="desempeno-resolver-recurso"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="decision">
            {(f) => (
              <MarcoOpciones
                id="recurso-decision"
                label="Decisión del recurso"
                required
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
              >
                <RadioGroup
                  aria-labelledby="recurso-decision-label"
                  className="flex flex-wrap gap-x-6 gap-y-2"
                  value={f.state.value}
                  onValueChange={(v) => f.handleChange(v as DecisionRecurso)}
                >
                  {(["CONFIRMA", "MODIFICA"] as const).map((d) => (
                    <label key={d} className="flex items-center gap-2 text-sm">
                      <RadioGroupItem value={d} disabled={resolver.isPending} />
                      {decisiones.etiqueta(d)}
                    </label>
                  ))}
                </RadioGroup>
              </MarcoOpciones>
            )}
          </form.Field>
          <form.AppField name="motivacion">
            {(f) => <f.TextareaField label="Motivación de la decisión" required maxLength={MOTIVACION_RECURSO_MAX} rows={4} disabled={resolver.isPending} />}
          </form.AppField>
          {valores.decision === "MODIFICA" ? <AvisoPestana>{TEXTO_MODIFICA}</AvisoPestana> : null}
        </form>
        <PieFormulario
          formId="desempeno-resolver-recurso"
          cambios={cambios}
          deshabilitado={!listo}
          pendiente={resolver.isPending}
          accion={accionResolver(recurso.tipo)}
          icono={<GavelIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/** Cifra «antes → después» del resumen de la valoración ajustada (D.3.REC.4). */
function Cambio({ etiqueta, antes, despues }: { etiqueta: string; antes: string; despues: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className={cn("text-lg font-semibold tabular-nums", antes !== despues && "text-primary")}>
        {antes} → {despues}
      </span>
    </div>
  )
}

const etiquetaValoracion = (v: { nombre: string; peso: number }) => `${v.nombre} · ${v.peso} %`
/** «Valoración final» → «la valoración final» en «Calificación de la valoración final». */
const enMinuscula = (nombre: string) => nombre.charAt(0).toLowerCase() + nombre.slice(1)

/**
 * Valoración ajustada (D.3.REC.4): de una a tres valoraciones registradas del ciclo; en cada una, el puntaje anterior,
 * el ajustado y el sustento del ajuste (obligatorio donde el puntaje cambia). Arriba, la vista previa antes → después
 * de la calificación de cada valoración, la final y el nivel, con las mismas reglas de la ficha (lo que vale es lo que
 * recalcula el back). La versión anterior se conserva (Regla 19).
 */
function DialogValoracionAjustada({
  recurso,
  motivacion,
  onClose,
  onHecho,
}: {
  recurso: RecursoDetalle
  motivacion: string
  onClose: () => void
  onHecho: (r: ResultadoResolucion) => void
}) {
  const niveles = useLista("ED_NIVEL_DESEMPENO")
  const resolver = useResolverRecurso()
  const valoraciones: ValoracionRecurso[] = recurso.valoraciones ?? []
  const final = valoraciones.find((v) => v.nombre === "Valoración final") ?? valoraciones.at(-1)
  const inicial: AjusteFormValues = {
    seleccion: final ? [final.id] : [],
    ajustes: valoraciones.map((v) => ({
      valoracionId: v.id,
      competencias: v.competencias.map((c) => ({ competenciaId: c.id, puntaje: c.puntaje == null ? "" : String(c.puntaje), sustento: "" })),
    })),
    motivacion,
  }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeAjusteFormSchema(valoraciones) },
    onSubmit: ({ value }) => {
      const ajustes = value.ajustes
        .filter((a) => value.seleccion.includes(a.valoracionId))
        .map((a) => {
          const v = valoraciones.find((x) => x.id === a.valoracionId)!
          return {
            valoracionId: a.valoracionId,
            competencias: a.competencias
              .filter((c) => Number(c.puntaje) !== v.competencias.find((x) => x.id === c.competenciaId)?.puntaje)
              .map((c) => ({ competenciaId: c.competenciaId, puntaje: Number(c.puntaje), sustento: c.sustento })),
          }
        })
      resolver.mutate({ id: recurso.id, decision: "MODIFICA", motivacion: value.motivacion, ajustes }, { onSuccess: onHecho })
    },
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const elegidas = valoraciones.filter((v) => valores.seleccion.includes(v.id))
  // Vista previa: los puntajes escritos de las valoraciones elegidas (las demás quedan como estaban).
  const ajustados = Object.fromEntries(
    valores.ajustes
      .filter((a) => valores.seleccion.includes(a.valoracionId))
      .map((a) => [a.valoracionId, Object.fromEntries(a.competencias.map((c) => [c.competenciaId, c.puntaje.trim() === "" ? null : Number(c.puntaje)]))]),
  )
  const previa = vistaPreviaAjuste(valoraciones, ajustados)
  const cambios = previa.valoraciones.some((v) => v.ajustada) || JSON.stringify(valores) !== JSON.stringify(inicial)
  const cerrar = () => !resolver.isPending && onClose()
  const cifra = (n: number | null, d?: number) => (n == null ? "—" : d == null ? String(n) : decimales(n, d))

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Valoración ajustada — recurso de {recurso.evaluado}</DialogTitle>
          <DialogDescription>La versión anterior de la valoración se conserva; la ajustada queda vigente.</DialogDescription>
        </DialogHeader>
        {resolver.error ? <ErrorNoticeBanner error={resolver.error} /> : null}
        <form
          id="desempeno-valoracion-ajustada"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.Field name="seleccion">
              {(f) => {
                const invalido = isFieldInvalid(f, intentos)
                return (
                  <Field variant="outlined" data-invalid={invalido || undefined} className="gap-2">
                    <FieldLabel htmlFor="ajuste-valoraciones">Valoraciones que se ajustan*</FieldLabel>
                    <SubjectsMultiSelect
                      id="ajuste-valoraciones"
                      options={valoraciones.map((v) => ({ id: v.id, label: etiquetaValoracion(v) }))}
                      value={f.state.value}
                      onChange={(v) => f.handleChange(v)}
                      placeholder="Seleccione"
                      emptyMessage="No hay valoraciones registradas."
                      disabled={resolver.isPending}
                    />
                    {invalido ? <FieldError errors={toFieldErrors(f.state.meta.errors)} /> : null}
                  </Field>
                )
              }}
            </form.Field>
            <CampoSoloLectura id="ajuste-decision" label="Decisión del recurso" valor="Modifica la evaluación" />
          </div>

          <div className="flex flex-wrap gap-x-10 gap-y-3 rounded-md border border-border px-4 py-3" aria-label="Vista previa de la valoración ajustada">
            {previa.valoraciones
              .filter((v) => valores.seleccion.includes(v.id))
              .map((v) => (
                <Cambio key={v.id} etiqueta={`Calificación de la ${enMinuscula(v.nombre)}`} antes={cifra(v.antes, 1)} despues={cifra(v.despues, 1)} />
              ))}
            <Cambio etiqueta="Calificación final" antes={cifra(previa.finalAntes)} despues={cifra(previa.finalDespues)} />
            <Cambio etiqueta="Nivel de desempeño" antes={niveles.etiqueta(previa.nivelAntes)} despues={niveles.etiqueta(previa.nivelDespues)} />
          </div>

          {valores.ajustes.map((a, i) => {
            const v = valoraciones.find((x) => x.id === a.valoracionId)!
            if (!elegidas.includes(v)) return null
            return (
              <section key={v.id} className="flex flex-col gap-2" aria-label={etiquetaValoracion(v)}>
                <h3 className="text-base font-semibold">{etiquetaValoracion(v)}</h3>
                <Table className="table-fixed [&_td]:align-top">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[26%] text-foreground">Competencia</TableHead>
                      <TableHead className="w-40 text-center whitespace-nowrap text-foreground">Puntaje anterior</TableHead>
                      <TableHead className="w-44 whitespace-nowrap text-foreground">
                        Puntaje ajustado<span className="text-red">*</span>
                      </TableHead>
                      <TableHead className="text-foreground">
                        Sustento del ajuste<span className="text-red">*</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {v.competencias.map((c, j) => (
                      <TableRow key={c.id} className="hover:bg-transparent">
                        <TableCell className="pt-5 whitespace-normal">
                          <span className="flex flex-col gap-0.5">
                            <span>{c.nombre}</span>
                            <SubtituloCompetencia tipo={c.tipo} areaGestion={c.areaGestion} />
                          </span>
                        </TableCell>
                        <TableCell className="pt-5 text-center tabular-nums">{c.puntaje ?? "—"}</TableCell>
                        <TableCell>
                          <form.AppField name={`ajustes[${i}].competencias[${j}].puntaje`}>
                            {(f) => <f.NumberField label={`Puntaje ajustado de ${c.nombre}`} hideLabel maxDigits={3} placeholder="Agregar" disabled={resolver.isPending} />}
                          </form.AppField>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <form.AppField name={`ajustes[${i}].competencias[${j}].sustento`}>
                            {(f) => (
                              <f.TextareaField
                                label={`Sustento del ajuste de ${c.nombre}`}
                                hideLabel
                                rows={2}
                                maxLength={SUSTENTO_AJUSTE_MAX}
                                placeholder="Agregar"
                                disabled={resolver.isPending}
                              />
                            )}
                          </form.AppField>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>
            )
          })}

          <form.AppField name="motivacion">
            {(f) => <f.TextareaField label="Motivación de la decisión" required maxLength={MOTIVACION_RECURSO_MAX} rows={3} disabled={resolver.isPending} />}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-valoracion-ajustada"
          cambios={cambios}
          deshabilitado={!previa.valoraciones.some((v) => v.ajustada)}
          pendiente={resolver.isPending}
          accion={accionResolver(recurso.tipo)}
          icono={<GavelIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
