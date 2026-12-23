import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { SelectOpciones } from "@/components/select-opciones"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, PaperPlaneTiltIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { required } from "@/lib/forms/messages"
import { paths } from "@/config/paths"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { PantallaPortal } from "@/features/portal/components/pantalla-portal"
import {
  useCambiarCupo,
  useEnviarPostulacion,
} from "@/features/portal/postulacion/api/mutations/acciones-postulacion"
import type { Postulacion } from "@/features/portal/postulacion/api/types"
import { TarjetaPostulacion } from "@/features/portal/postulacion/components/tarjeta-postulacion"
import {
  cuposDe,
  elegirConvocatoria,
  elegirEspecialidad,
  seleccionInicial,
} from "@/features/portal/postulacion/utils/cascada"
import {
  colorEstado,
  etiquetaEstado,
  resumenEstudiante,
  resumenPostulacion,
  textoAyudaCambiar,
  textoAyudaPostular,
  tituloPostulacion,
} from "@/features/portal/postulacion/utils/estado"
import { avisarExito } from "@/features/portal/utils/avisos"

interface Props {
  postulacion: Postulacion
  matriculaId: number
  estudiante: string
  /** Con `onCerrar` es Cambiar cupo (W.6.MOD.1); sin él, una postulación nueva (W.6.EST.1). */
  onCerrar?: () => void
}

/** Formulario de la opción de especialidad: Establecimiento → especialidad → cupo, una sola opción. */
export function FormPostulacion({ postulacion: p, matriculaId, estudiante, onCerrar }: Props) {
  const { notify } = useNotify()
  const enviar = useEnviarPostulacion()
  const cambiar = useCambiarCupo()
  const vigente = onCerrar ? p.postulacion : null
  const opciones = p.opciones
  const [seleccion, setSeleccion] = useState(() =>
    opciones
      ? seleccionInicial(opciones, vigente?.opcion.cupoId ?? null)
      : { convocatoriaId: "", especialidadId: "", cupoId: "" },
  )
  const [intento, setIntento] = useState(false)

  const pendiente = enviar.isPending || cambiar.isPending
  const errorEnvio = enviar.error ?? cambiar.error
  const convocatoria = opciones?.convocatorias.find((c) => String(c.id) === seleccion.convocatoriaId)
  const especialidad = convocatoria?.especialidades.find((e) => String(e.id) === seleccion.especialidadId)
  const hayCambios = seleccion.cupoId !== String(vigente?.opcion.cupoId ?? "")
  const errorCupo = intento && !seleccion.cupoId ? required("La opción de especialidad", { femenino: true }) : null

  const guardar = () => {
    setIntento(true)
    if (!seleccion.cupoId) return
    const cupoId = Number(seleccion.cupoId)
    if (vigente) {
      cambiar.mutate(
        { matriculaId, postulacionId: vigente.id, cupoId },
        {
          onSuccess: () => {
            onCerrar?.()
            avisarExito(notify, "Se cambió el cupo de la postulación.")
          },
        },
      )
      return
    }
    enviar.mutate(
      { matriculaId, cupoId },
      { onSuccess: () => avisarExito(notify, "Se envió la postulación.") },
    )
  }

  const acciones = vigente ? (
    <>
      <Button variant="outline" color="neutral" disabled={pendiente} onClick={onCerrar}>
        <XIcon data-icon="inline-start" />
        Cancelar
      </Button>
      <Button disabled={!hayCambios || pendiente} onClick={guardar}>
        {pendiente ? (
          <SpinnerIcon data-icon="inline-start" className="animate-spin" />
        ) : (
          <FloppyDiskIcon data-icon="inline-start" />
        )}
        Guardar cambios
      </Button>
    </>
  ) : (
    <Button disabled={pendiente} onClick={guardar}>
      {pendiente ? (
        <SpinnerIcon data-icon="inline-start" className="animate-spin" />
      ) : (
        <PaperPlaneTiltIcon data-icon="inline-start" />
      )}
      Enviar postulación
    </Button>
  )

  return (
    <PantallaPortal
      titulo={tituloPostulacion("formulario", p.anio)}
      chip={
        vigente ? (
          <Badge variant="soft" color={colorEstado(vigente.estado)}>
            {etiquetaEstado(vigente.estado)}
          </Badge>
        ) : undefined
      }
      acciones={acciones}
    >
      {vigente && convocatoria ? (
        <Aviso tono="info">{textoAyudaCambiar(convocatoria.cierre)}</Aviso>
      ) : p.convocatoria ? (
        <Aviso tono="info">
          <span className="block">
            {textoAyudaPostular(p.convocatoria.cierre, p.convocatoria.publicacion)}
          </span>
          <span className="block">
            Al continuar con la postulación, se confirma y acepta la Política de tratamiento de datos.{" "}
            <a
              href={paths.publico.politicaDatos.getHref()}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              Ver la política
            </a>
          </span>
        </Aviso>
      ) : null}
      {errorEnvio ? (
        <Alert variant="destructive">
          <WarningIcon aria-hidden="true" />
          <AlertDescription>{getErrorMessage(errorEnvio)}</AlertDescription>
        </Alert>
      ) : null}
      <TarjetaPostulacion
        estudiante={estudiante}
        detalle={vigente ? resumenPostulacion(p, vigente, { conGrupo: true }) : resumenEstudiante(p)}
      />
      {opciones ? (
        <Field data-invalid={errorCupo ? true : undefined}>
          <FieldLabel>
            <TituloConAyuda
              titulo="Opción de especialidad"
              ayuda="Elija el establecimiento que recibe, la especialidad y el cupo (sede y jornada). Solo se postula a una opción."
            >
              <span>
                Opción de especialidad <span className="text-red">*</span>
              </span>
            </TituloConAyuda>
          </FieldLabel>
          <div className="grid gap-3 md:grid-cols-3">
            <SelectOpciones
              variant="outlined"
              aria-label="Establecimiento que recibe"
              placeholder="Establecimiento"
              disabled={vigente != null || pendiente}
              opciones={opciones.convocatorias.map((c) => ({ value: String(c.id), label: c.receptor }))}
              value={seleccion.convocatoriaId}
              onValueChange={(v) => setSeleccion(elegirConvocatoria(v))}
            />
            <SelectOpciones
              variant="outlined"
              aria-label="Especialidad"
              placeholder="Especialidad"
              disabled={!convocatoria || pendiente}
              opciones={(convocatoria?.especialidades ?? []).map((e) => ({
                value: String(e.id),
                label: e.nombre,
              }))}
              value={seleccion.especialidadId}
              onValueChange={(v) => setSeleccion((s) => elegirEspecialidad(convocatoria, s, v))}
            />
            <SelectOpciones
              variant="outlined"
              aria-label="Cupo"
              placeholder="Cupo"
              disabled={!especialidad || pendiente}
              aria-invalid={Boolean(errorCupo)}
              opciones={cuposDe(convocatoria, seleccion.especialidadId).map((q) => ({
                value: String(q.id),
                label: q.label,
              }))}
              value={seleccion.cupoId}
              onValueChange={(v) => setSeleccion((s) => ({ ...s, cupoId: v }))}
            />
          </div>
          {errorCupo ? <FieldError>{errorCupo}</FieldError> : null}
          {especialidad?.ficha.descripcion ? (
            <div className="text-sm text-muted-foreground">
              <p>{especialidad.ficha.descripcion}</p>
              {especialidad.ficha.actividades ? <p>{especialidad.ficha.actividades}</p> : null}
            </div>
          ) : null}
        </Field>
      ) : (
        <Aviso tono="warning">No fue posible cargar los cupos disponibles. Intente de nuevo más tarde.</Aviso>
      )}
    </PantallaPortal>
  )
}
