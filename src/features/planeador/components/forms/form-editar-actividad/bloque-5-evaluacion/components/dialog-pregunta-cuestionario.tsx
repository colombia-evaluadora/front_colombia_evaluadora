import { useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap, type SelectOption } from "@/lib/catalog-options"
import type { CuestionarioBorradorOpcion, CuestionarioBorradorPregunta } from "@/features/planeador/api/types/cuestionario"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { scrollToFirstInvalidField } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import {
  ENUNCIADO_MAX,
  OPCION_MAX,
  OPCIONES_MAX,
  OPCIONES_VERDADERO_FALSO,
  TIPO_PREGUNTA,
  nuevoIdLocal,
  parsePuntaje,
  preguntaValida,
  tipoLlevaOpciones,
  tipoUnaCorrecta,
  validarPregunta,
} from "@/features/planeador/lib/cuestionario-validaciones"

const opcionNueva = (texto = ""): CuestionarioBorradorOpcion => ({ id: nuevoIdLocal(), texto, esCorrecta: false })

const opcionesVerdaderoFalso = () => OPCIONES_VERDADERO_FALSO.map((texto) => opcionNueva(texto))

const puntajeATexto = (valor: number | undefined) => (valor == null ? "" : valor.toFixed(1).replace(".", ","))

/** Deja una sola correcta (la primera) cuando el tipo nuevo no admite un conjunto. */
function unaSolaCorrecta(opciones: CuestionarioBorradorOpcion[]): CuestionarioBorradorOpcion[] {
  const primera = opciones.findIndex((o) => o.esCorrecta)
  return opciones.map((o, i) => (o.esCorrecta && i !== primera ? { ...o, esCorrecta: false } : o))
}

function opcionesParaTipo(tipo: string, actuales: CuestionarioBorradorOpcion[]): CuestionarioBorradorOpcion[] {
  if (!tipoLlevaOpciones(tipo)) return []
  if (tipo === TIPO_PREGUNTA.verdaderoFalso) return opcionesVerdaderoFalso()
  const base = actuales.length > 0 ? actuales : [opcionNueva(), opcionNueva()]
  return tipoUnaCorrecta(tipo) ? unaSolaCorrecta(base) : base
}

interface DialogPreguntaCuestionarioProps {
  /** Posición de la pregunta (de 1) para el título «Pregunta N». */
  numero: number
  /** `undefined` para una pregunta nueva. */
  pregunta: CuestionarioBorradorPregunta | undefined
  tipos: SelectOption<string>[]
  onGuardar: (pregunta: CuestionarioBorradorPregunta) => void
  onCerrar: () => void
}

/** A.2.CUE.1b: tipo, puntaje, enunciado y opciones de una pregunta. El padre lo monta solo mientras está abierto. */
export function DialogPreguntaCuestionario({ numero, pregunta, tipos, onGuardar, onCerrar }: DialogPreguntaCuestionarioProps) {
  const inicial = useMemo<CuestionarioBorradorPregunta>(
    () => pregunta ?? { id: nuevoIdLocal(), tipo: "", enunciado: "", puntajeMax: undefined, opciones: [] },
    [pregunta],
  )
  const [actual, setActual] = useState(inicial)
  const [puntajeTexto, setPuntajeTexto] = useState(() => puntajeATexto(inicial.puntajeMax))
  const [intentoGuardar, setIntentoGuardar] = useState(false)
  const contenidoRef = useRef<HTMLDivElement>(null)

  const puntajeMax = parsePuntaje(puntajeTexto)
  const errores = validarPregunta({ ...actual, puntajeMax })
  const sucio = JSON.stringify({ ...actual, puntajeMax }) !== JSON.stringify(inicial)
  const llevaOpciones = tipoLlevaOpciones(actual.tipo)
  const esVerdaderoFalso = actual.tipo === TIPO_PREGUNTA.verdaderoFalso
  const mostrar = intentoGuardar

  const cambiarTipo = (tipo: string) =>
    setActual((p) => ({ ...p, tipo, opciones: opcionesParaTipo(tipo, p.opciones) }))
  const cambiarOpcion = (id: number, parche: Partial<CuestionarioBorradorOpcion>) =>
    setActual((p) => ({ ...p, opciones: p.opciones.map((o) => (o.id === id ? { ...o, ...parche } : o)) }))
  const marcarCorrecta = (id: number, marcada: boolean) =>
    setActual((p) => ({
      ...p,
      opciones: p.opciones.map((o) =>
        o.id === id ? { ...o, esCorrecta: marcada } : tipoUnaCorrecta(p.tipo) && marcada ? { ...o, esCorrecta: false } : o,
      ),
    }))

  function guardar() {
    setIntentoGuardar(true)
    if (!preguntaValida(errores)) {
      if (contenidoRef.current) scrollToFirstInvalidField(contenidoRef.current)
      return
    }
    onGuardar({ ...actual, puntajeMax })
  }

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Pregunta {numero}</DialogTitle>
        </DialogHeader>
        <div ref={contenidoRef} className="flex flex-col gap-5">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Field variant="outlined" data-invalid={mostrar && !!errores.tipo}>
              <FieldLabel htmlFor="pregunta-tipo">Tipo *</FieldLabel>
              <Select
                items={toSelectItemsMap(tipos)}
                value={actual.tipo || null}
                onValueChange={(valor) => valor && cambiarTipo(valor)}
              >
                <SelectTrigger id="pregunta-tipo" aria-invalid={mostrar && !!errores.tipo}>
                  <SelectValue placeholder="Seleccione" />
                </SelectTrigger>
                <SelectContent>
                  {tipos.map((tipo) => (
                    <SelectItem key={tipo.value} value={tipo.value}>
                      {tipo.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {mostrar && errores.tipo && <FieldError errors={[{ message: errores.tipo }]} />}
            </Field>

            <Field variant="outlined" data-invalid={mostrar && !!errores.puntajeMax}>
              <FieldLabel htmlFor="pregunta-puntaje">Puntaje máximo *</FieldLabel>
              <Input placeholder="Agregar"
                id="pregunta-puntaje"
                inputMode="decimal"
                maxLength={7}
                value={puntajeTexto}
                onChange={(e) => setPuntajeTexto(e.target.value.replace(/[^\d.,]/g, ""))}
                aria-invalid={mostrar && !!errores.puntajeMax}
              />
              {mostrar && errores.puntajeMax && <FieldError errors={[{ message: errores.puntajeMax }]} />}
            </Field>
          </div>

          <Field variant="outlined" data-invalid={mostrar && !!errores.enunciado}>
            <FieldLabel htmlFor="pregunta-enunciado">Enunciado *</FieldLabel>
            <Textarea placeholder="Agregar"
              id="pregunta-enunciado"
              className={TEXTAREA_OUTLINED}
              rows={3}
              maxLength={ENUNCIADO_MAX}
              value={actual.enunciado}
              onChange={(e) => setActual((p) => ({ ...p, enunciado: e.target.value }))}
              aria-invalid={mostrar && !!errores.enunciado}
            />
            {mostrar && errores.enunciado && <FieldError errors={[{ message: errores.enunciado }]} />}
            <CharacterCounter value={actual.enunciado} max={ENUNCIADO_MAX} />
          </Field>

          {llevaOpciones && (
            <div className="flex flex-col gap-2" data-invalid={mostrar && !!errores.opciones}>
              <p className="text-sm font-medium">
                <span className="text-red">* </span>Opciones
              </p>
              {actual.opciones.map((opcion, indice) => (
                <div key={opcion.id} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={opcion.esCorrecta}
                      onCheckedChange={(marcada) => marcarCorrecta(opcion.id, marcada === true)}
                      aria-label={`Opción ${indice + 1} correcta`}
                      aria-invalid={mostrar && !!errores.opciones}
                    />
                    <Input variant="outlined" placeholder="Agregar"
                      aria-label={`Texto de la opción ${indice + 1}`}
                      maxLength={OPCION_MAX}
                      value={opcion.texto}
                      readOnly={esVerdaderoFalso}
                      onChange={(e) => cambiarOpcion(opcion.id, { texto: e.target.value })}
                      aria-invalid={mostrar && !!errores.opcion[opcion.id]}
                    />
                    {!esVerdaderoFalso && (
                      <Button
                        variant="ghost"
                        color="neutral"
                        size="icon-sm"
                        type="button"
                        aria-label={`Quitar la opción ${indice + 1}`}
                        onClick={() => setActual((p) => ({ ...p, opciones: p.opciones.filter((o) => o.id !== opcion.id) }))}
                      >
                        <XIcon />
                      </Button>
                    )}
                  </div>
                  {mostrar && errores.opcion[opcion.id] && (
                    <p className="text-red ml-7 text-xs">{errores.opcion[opcion.id]}</p>
                  )}
                </div>
              ))}
              {mostrar && errores.opciones && <p className="text-red text-xs">{errores.opciones}</p>}
              {!esVerdaderoFalso && (
                <div>
                  <Button
                    variant="outline"
                    color="neutral"
                    size="sm"
                    type="button"
                    disabled={actual.opciones.length >= OPCIONES_MAX}
                    onClick={() => setActual((p) => ({ ...p, opciones: [...p.opciones, opcionNueva()] }))}
                  >
                    <ControlPointIcon data-icon="inline-start" />
                    Agregar opción
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <p className="text-muted-foreground mr-auto text-xs">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            {sucio ? "Cancelar" : "Cerrar"}
          </Button>
          <Button color="primary" type="button" disabled={!sucio} onClick={guardar}>
            <FloppyDiskIcon data-icon="inline-start" />
            Guardar pregunta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
