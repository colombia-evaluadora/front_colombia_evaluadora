import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { LoadingLabel } from "@/components/offline/loading-label"
import { getErrorMessage } from "@/lib/api-client"
import { useCalificarIntentoMutation } from "@/features/planeador/api/mutations/use-cuestionario-mutaciones"
import { useTipoPreguntaCatalogQuery } from "@/features/planeador/api/query/catalogos-lista-valor"
import { useIntentoCuestionarioQuery } from "@/features/planeador/api/query/use-cuestionario-query"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap } from "@/lib/catalog-options"
import type { IntentoCuestionario, IntentoPregunta, RevisionIntento } from "@/features/planeador/api/types/cuestionario"
import { avisarCuestionario } from "@/features/planeador/lib/aviso-cuestionario"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { formatoFechaHora } from "@/features/planeador/lib/cuestionario-validaciones"
import {
  COMENTARIO_MAX,
  formatoDecimal,
  puntajeCorregido,
  validarMotivoCorreccion,
  validarPuntosManual,
} from "@/features/planeador/lib/revision-cuestionario"
import { EnlaceArchivo } from "@/features/planeador/components/cuestionario-revision/enlace-archivo"

interface DialogRevisarIntentoProps {
  actividadId: number
  pkIntento: number
  intentos: RevisionIntento[]
  puedeGuardar: boolean
  onCerrar: () => void
}

const puntosATexto = (valor: number | null) => (valor == null ? "" : valor.toFixed(1).replace(".", ","))

function respuestaDe(pregunta: IntentoPregunta): React.ReactNode {
  if (pregunta.archivos.length > 0) {
    return pregunta.archivos.map((a) => <EnlaceArchivo key={a.pkTarchivo} pk={a.pkTarchivo} nombre={a.nombre} />)
  }
  if (pregunta.respuestaTexto?.trim()) return pregunta.respuestaTexto
  const elegidas = pregunta.opciones.filter((o) => pregunta.respuestaOpciones.includes(o.pkOpcion)).map((o) => o.texto)
  return elegidas.length > 0 ? elegidas.join(", ") : "Sin respuesta"
}

function BadgeValoracion({ pregunta }: { pregunta: IntentoPregunta }) {
  if (pregunta.esManual) {
    return pregunta.puntos == null ? (
      <Badge variant="soft" color="warning">
        Por valorar
      </Badge>
    ) : (
      <Badge variant="soft" color="info">
        Manual
      </Badge>
    )
  }
  return (
    <Badge variant="soft" color={(pregunta.puntos ?? 0) >= pregunta.puntajeMax ? "success" : "destructive"}>
      Automática
    </Badge>
  )
}

/** A.2.CUE.3b: respuestas de un intento, valoración automática y puntaje manual de las preguntas abiertas y de archivo. */
export function DialogRevisarIntento({ actividadId, pkIntento: pkInicial, intentos, puedeGuardar, onCerrar }: DialogRevisarIntentoProps) {
  const [pkIntento, setPkIntento] = useState(pkInicial)
  const { data: intento, isPending, isError, error, refetch } = useIntentoCuestionarioQuery(actividadId, pkIntento)
  const opciones = intentos.map((i) => ({ value: String(i.pk), label: `Intento ${i.numero}` }))

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl">
        {opciones.length > 1 && (
          <Field variant="outlined">
            <FieldLabel htmlFor="revision-intento">Intento</FieldLabel>
            <Select items={toSelectItemsMap(opciones)} value={String(pkIntento)} onValueChange={(v) => v && setPkIntento(Number(v))}>
              <SelectTrigger id="revision-intento">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opciones.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        {isPending ? (
          <>
            <DialogHeader>
              <DialogTitle>Revisar cuestionario</DialogTitle>
            </DialogHeader>
            <div className="text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm">
              <LoadingLabel>Cargando intento…</LoadingLabel>
            </div>
          </>
        ) : isError ? (
          <>
            <DialogHeader>
              <DialogTitle>Revisar cuestionario</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <p className="text-red text-sm">{getErrorMessage(error)}</p>
              <Button variant="outline" color="neutral" size="sm" onClick={() => refetch()}>
                Reintentar
              </Button>
            </div>
            <DialogFooter>
              <Button variant="outline" color="neutral" onClick={onCerrar}>
                <XIcon data-icon="inline-start" />
                Cerrar
              </Button>
            </DialogFooter>
          </>
        ) : (
          <FormularioIntento key={intento.pkIntento} actividadId={actividadId} intento={intento} puedeGuardar={puedeGuardar} onCerrar={onCerrar} />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface FormularioIntentoProps {
  actividadId: number
  intento: IntentoCuestionario
  puedeGuardar: boolean
  onCerrar: () => void
}

function FormularioIntento({ actividadId, intento, puedeGuardar, onCerrar }: FormularioIntentoProps) {
  const { notify } = useNotify()
  const { data: tipos = [] } = useTipoPreguntaCatalogQuery()
  const nombreTipo = (valor: string) => tipos.find((t) => t.valor === valor)?.nombre ?? valor
  const manuales = intento.preguntas.filter((p) => p.esManual)
  const [inicial] = useState(() => ({
    puntos: Object.fromEntries(intento.preguntas.map((p) => [p.pkPregunta, puntosATexto(p.puntos)])),
    comentario: manuales.find((p) => p.comentario?.trim())?.comentario ?? "",
  }))
  const [puntos, setPuntos] = useState(inicial.puntos)
  const [comentario, setComentario] = useState(inicial.comentario)
  const [intentoGuardar, setIntentoGuardar] = useState(false)

  const calificar = useCalificarIntentoMutation({
    mutationConfig: {
      onSuccess: () => {
        avisarCuestionario(notify, "Valoración guardada.")
        onCerrar()
      },
    },
  })

  const corregidas = intento.preguntas.filter((p) => !p.esManual && puntajeCorregido(puntos[p.pkPregunta] ?? "", p.puntos))
  const enviables = [...manuales, ...corregidas]
  const errores = Object.fromEntries(enviables.map((p) => [p.pkPregunta, validarPuntosManual(puntos[p.pkPregunta] ?? "", p.puntajeMax)]))
  const errorMotivo = validarMotivoCorreccion(corregidas.length > 0, comentario)
  const sucio = JSON.stringify({ puntos, comentario }) !== JSON.stringify(inicial)
  const valido = enviables.every((p) => !errores[p.pkPregunta]) && !errorMotivo

  function guardar() {
    setIntentoGuardar(true)
    if (!valido) return
    calificar.mutate({
      actividadId,
      pkIntento: intento.pkIntento,
      calificaciones: enviables.map((p) => ({
        pregunta: p.pkPregunta,
        puntos: Number((puntos[p.pkPregunta] ?? "").replace(",", ".")),
        comentario: comentario.trim() || undefined,
      })),
    })
  }

  const finalizado = formatoFechaHora(intento.finalizadoEn)
  const titulo = `Revisar cuestionario · ${intento.estudiante} · Intento ${intento.numero}${finalizado ? ` (finalizado ${finalizado})` : ""}`

  return (
    <>
      <DialogHeader>
        <DialogTitle>{titulo}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pregunta</TableHead>
                <TableHead>Valoración</TableHead>
                <TableHead>Respuesta del estudiante</TableHead>
                <TableHead className="text-right">Puntaje</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {intento.preguntas.map((pregunta) => (
                <TableRow key={pregunta.pkPregunta}>
                  <TableCell className="whitespace-normal">
                    {pregunta.orden} · {nombreTipo(pregunta.tipo)}
                  </TableCell>
                  <TableCell>
                    <BadgeValoracion pregunta={pregunta} />
                  </TableCell>
                  <TableCell className="whitespace-normal [overflow-wrap:anywhere]">{respuestaDe(pregunta)}</TableCell>
                  <TableCell className="text-right whitespace-nowrap tabular-nums">
                    <Field variant="outlined" data-invalid={intentoGuardar && !!errores[pregunta.pkPregunta]}>
                        <div className="flex items-center justify-end gap-2">
                          <Input placeholder="Agregar"
                            aria-label={`Puntaje de la pregunta ${pregunta.orden}`}
                            inputMode="decimal"
                            maxLength={7}
                            className="w-20 text-right"
                            disabled={!puedeGuardar}
                            value={puntos[pregunta.pkPregunta] ?? ""}
                            aria-invalid={intentoGuardar && !!errores[pregunta.pkPregunta]}
                            onChange={(e) =>
                              setPuntos((p) => ({ ...p, [pregunta.pkPregunta]: e.target.value.replace(/[^\d.,]/g, "") }))
                            }
                          />
                          <span className="text-muted-foreground">/ {formatoDecimal(pregunta.puntajeMax)}</span>
                        </div>
                        {intentoGuardar && errores[pregunta.pkPregunta] && (
                          <FieldError errors={[{ message: errores[pregunta.pkPregunta] ?? "" }]} />
                        )}
                    </Field>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <Field variant="outlined" data-invalid={intentoGuardar && !!errorMotivo}>
          <FieldLabel htmlFor="revision-comentario">
            Comentario
            {corregidas.length > 0 && <span className="text-red"> *</span>}
          </FieldLabel>
          <Textarea placeholder="Agregar"
            id="revision-comentario"
            className={TEXTAREA_OUTLINED}
            rows={2}
            maxLength={COMENTARIO_MAX}
            disabled={!puedeGuardar}
            value={comentario}
            aria-invalid={intentoGuardar && !!errorMotivo}
            onChange={(e) => setComentario(e.target.value)}
          />
          <CharacterCounter value={comentario} max={COMENTARIO_MAX} />
          {intentoGuardar && errorMotivo && <FieldError errors={[{ message: errorMotivo }]} />}
        </Field>
        <p className="text-muted-foreground text-xs">Corregir una valoración automática pide un motivo.</p>
        <ErrorNoticeBanner error={calificar.error} />
      </div>
      <DialogFooter>
        <Button variant="outline" color="neutral" type="button" disabled={calificar.isPending} onClick={onCerrar}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button color="primary" type="button" disabled={!sucio || !puedeGuardar || calificar.isPending} onClick={guardar}>
          {calificar.isPending ? (
            <SpinnerIcon className="animate-spin" data-icon="inline-start" />
          ) : (
            <FloppyDiskIcon data-icon="inline-start" />
          )}
          Guardar valoración
        </Button>
      </DialogFooter>
    </>
  )
}
