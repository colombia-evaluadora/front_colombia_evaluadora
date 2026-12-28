import { useState } from "react"

import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldLabel } from "@/components/ui/field"
import { InfoIcon, PaperPlaneTiltIcon, WarningCircleIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { MarcoOpciones } from "@/components/marco-opciones"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"

import { useMomentoRegistroCatalog } from "@/features/planeador/api/query/catalogos-lista-valor"
import { useNotaEstudianteQuery } from "@/features/planeador/api/query/use-nota-estudiante-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { useAutoguardadoObservacion } from "@/features/planeador/hooks/use-autoguardado-observacion"
import { useObservacionEstudiante } from "@/features/planeador/hooks/use-observacion-estudiante"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { DialogCorregirResultado } from "@/features/planeador/components/planilla/dialog-corregir-resultado"
import { TarjetaEvidencias } from "@/features/planeador/components/planilla/tarjeta-evidencias"
import { OBSERVACION_MAX_CARACTERES } from "@/features/planeador/lib/observacion"

interface TarjetaRegistroProps {
  actividad: Actividad
  estudiante: CalificacionEstudiante
  periodoCerrado: boolean
  /** Motivo por el que no se puede registrar; `null` = editable. */
  bloqueo: string | null
  onGuardado: () => void
}

interface Cambio {
  texto: string
  momento?: string
  enlace?: string
}

/** Registro narrativo del estudiante: observación, momento y evidencia, con guardado automático. */
export function TarjetaRegistro({ actividad, estudiante, periodoCerrado, bloqueo, onGuardado }: TarjetaRegistroProps) {
  const soloEnLinea = useOfflineWritable()
  const { data: momentos = [] } = useMomentoRegistroCatalog()
  const { data: nota } = useNotaEstudianteQuery(estudiante.id)
  const [correccion, setCorreccion] = useState<Cambio | null>(null)
  const { observar, agregarEvidencia, quitarEvidencia, errorEvidencia } = useObservacionEstudiante({
    avisarGuardado: false,
    onGuardado,
  })

  const nombre = `${estudiante.nombres} ${estudiante.apellidos}`.trim()
  const fecha = estudiante.fechaAsistencia ?? null
  // Regla 55: corregir lo registrado (texto, enlace o archivo) con el periodo No calificable pide motivo.
  const requiereMotivo = periodoCerrado && estudiante.registrado === true
  const [evidencia, setEvidencia] = useState<{ archivo: File } | { pk: number } | null>(null)
  const motivoBloqueo = bloqueo ?? (fecha === null ? "Sin asistencia registrada en la ventana de la actividad." : soloEnLinea.tooltip)
  const bloqueado = Boolean(motivoBloqueo)
  const enlaceGuardado = estudiante.evidenciaEnlace?.trim() ?? ""

  function enviar(cambio: Cambio, motivo?: string) {
    if (!fecha) return
    observar.mutate({
      pkTactividadEstudiante: estudiante.id,
      actividadId: actividad.id,
      observacion: cambio.texto,
      fecha,
      momento: cambio.momento || undefined,
      enlace: cambio.enlace,
      motivo,
    })
  }

  function pedir(cambio: Cambio) {
    if (requiereMotivo) setCorreccion(cambio)
    else enviar(cambio)
  }

  const registro = useAutoguardadoObservacion({
    observacionGuardada: estudiante.observacion,
    momentoGuardado: estudiante.momento,
    momentos,
    autoguardado: !bloqueado && !requiereMotivo && !observar.isError,
    guardando: observar.isPending,
    guardar: (texto, momento) => enviar({ texto, momento }),
  })

  function cambiarEnlace(url: string) {
    const textoValido = registro.texto.trim() !== "" && !registro.errorTexto && !registro.errorMomento
    const texto = textoValido ? registro.texto.trim() : (estudiante.observacion ?? "")
    pedir({ texto, momento: registro.momentoNombre, enlace: url })
  }

  function cambiarEvidencia(cambio: { archivo: File } | { pk: number }, motivo?: string) {
    if (!fecha) return
    if (requiereMotivo && !motivo) {
      setEvidencia(cambio)
      return
    }
    if ("archivo" in cambio) {
      agregarEvidencia.mutate({ pkTactividadEstudiante: estudiante.id, archivo: cambio.archivo, fecha, motivo })
    } else {
      quitarEvidencia.mutate({ pkTactividadSoporte: cambio.pk, pkTactividadEstudiante: estudiante.id, fecha, motivo })
    }
  }

  const evidencias = nota?.evidencias ?? []
  const errorGuardar = observar.error ? getErrorMessage(observar.error) : null

  return (
    <div className="flex flex-col gap-4 pt-4">
      {motivoBloqueo && (
        <p className="text-muted-foreground flex items-start gap-1.5 text-xs">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
          {motivoBloqueo}
        </p>
      )}
      <Field variant="outlined">
        <FieldLabel htmlFor={`observacion-${estudiante.id}`}>Observación pedagógica / registro narrativo</FieldLabel>
        <Textarea
          kind="texto-largo"
          id={`observacion-${estudiante.id}`}
          value={registro.texto}
          maxLength={OBSERVACION_MAX_CARACTERES}
          disabled={bloqueado}
          onChange={(e) => {
            observar.reset()
            registro.setTexto(e.target.value)
          }}
          placeholder="Escriba la observación de este estudiante…"
          className={cn("min-h-20 resize-y", TEXTAREA_OUTLINED)}
        />
        <CharacterCounter value={registro.texto} max={OBSERVACION_MAX_CARACTERES} />
        {registro.errorTexto && (
          <p role="alert" className="text-red text-xs">
            {registro.errorTexto}
          </p>
        )}
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <MarcoOpciones
          id={`momento-${estudiante.id}`}
          label="Momento del registro"
          required
          error={registro.errorMomento ?? undefined}
        >
          <RadioGroup
            value={registro.momentoId}
            disabled={bloqueado}
            onValueChange={(valor) => {
              observar.reset()
              registro.setMomento(String(valor))
            }}
          >
            {momentos.map((momento) => (
              <label key={momento.id} className="flex cursor-pointer items-center gap-2">
                <RadioGroupItem value={String(momento.id)} />
                {momento.nombre}
              </label>
            ))}
          </RadioGroup>
        </MarcoOpciones>
        <TarjetaEvidencias
          estudianteNombre={nombre}
          evidencias={evidencias}
          enlace={enlaceGuardado}
          soloLectura={bloqueado}
          agregando={agregarEvidencia.isPending}
          quitandoPk={quitarEvidencia.isPending ? (quitarEvidencia.variables?.pkTactividadSoporte ?? null) : null}
          error={errorEvidencia}
          onAgregar={(archivo) => cambiarEvidencia({ archivo })}
          onQuitar={(e) => cambiarEvidencia({ pk: e.pk })}
          onEnlace={cambiarEnlace}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs">Los campos marcados con * son obligatorios</span>
        <div className="flex items-center gap-3">
          {errorGuardar && (
            <p role="alert" className="text-red flex items-start gap-1.5 text-xs">
              <WarningCircleIcon className="mt-0.5 size-3.5 shrink-0" />
              {errorGuardar}
            </p>
          )}
          {observar.isPending && <span className="text-muted-foreground text-xs">Guardando…</span>}
          {!observar.isPending && observar.isSuccess && !registro.hayCambios && (
            <span className="text-muted-foreground text-xs">Guardado</span>
          )}
          {requiereMotivo && !bloqueado && (
            <Button
              type="button"
              size="sm"
              color="primary"
              disabled={!registro.guardable || observar.isPending}
              onClick={() => pedir({ texto: registro.texto.trim(), momento: registro.momentoNombre })}
            >
              <PaperPlaneTiltIcon data-icon="inline-start" />
              Enviar corrección
            </Button>
          )}
        </div>
      </div>
      <DialogCorregirResultado
        open={correccion != null}
        enviando={observar.isPending}
        descripcion={
          <p>
            El periodo ya está No calificable. La corrección del registro de {nombre} necesita la aprobación del
            Supervisor de sede. Mientras tanto, sigue vigente el valor anterior.
          </p>
        }
        onEnviar={(motivo) => {
          if (correccion) enviar(correccion, motivo)
          setCorreccion(null)
        }}
        onCancelar={() => setCorreccion(null)}
      />
      <DialogCorregirResultado
        open={evidencia != null}
        enviando={agregarEvidencia.isPending || quitarEvidencia.isPending}
        descripcion={
          <p>
            El periodo ya está No calificable. El cambio en las evidencias de {nombre} necesita la aprobación del
            Supervisor de sede. Mientras tanto, sigue vigente lo anterior.
          </p>
        }
        onEnviar={(motivo) => {
          if (evidencia) cambiarEvidencia(evidencia, motivo)
          setEvidencia(null)
        }}
        onCancelar={() => setEvidencia(null)}
      />
    </div>
  )
}
