import { useState } from "react"

import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FileDownloadOutlinedIcon, SpinnerIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { subtituloEstudiante } from "@/features/portal/academico/utils/subtitulo"
import { PantallaPortal } from "@/features/portal/components/pantalla-portal"
import { useDescargarConstancia } from "@/features/portal/constancia/api/mutations/use-descargar-constancia"
import { useConstanciaQuery } from "@/features/portal/constancia/api/query/use-constancia-query"
import type { Constancia } from "@/features/portal/constancia/api/types"
import {
  colorEstadoMatricula,
  DIRIGIDA_A_MAX,
  mensajeNoDisponible,
  validarDirigidaA,
} from "@/features/portal/constancia/utils/constancia"
import { useEsAcudiente, useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"
import { avisarExito } from "@/features/portal/utils/avisos"

const TITULO = "Constancia de estudio"

/** Portal › Matrícula › Constancia de estudio (W.7): el PDF de la matrícula del estudiante elegido. */
export function ConstanciaPage() {
  return (
    <NoticeProvider>
      <ConstanciaContent />
    </NoticeProvider>
  )
}

function Cargando() {
  return (
    <PantallaPortal titulo={TITULO}>
      <Skeleton className="h-6 w-96" />
      <Skeleton className="h-24 w-full" />
    </PantallaPortal>
  )
}

function ConstanciaContent() {
  const { estudiante, isPending, isError } = useEstudiantePortal()
  if (isPending) return <Cargando />
  if (isError || !estudiante) {
    return (
      <PantallaPortal titulo={TITULO}>
        <Aviso tono="info">
          {isError
            ? "No fue posible cargar sus estudiantes. Intente de nuevo más tarde."
            : "No tiene estudiantes con una matrícula activa."}
        </Aviso>
      </PantallaPortal>
    )
  }
  return <ConstanciaEstudiante key={estudiante.matriculaId} matriculaId={estudiante.matriculaId} />
}

function ConstanciaEstudiante({ matriculaId }: { matriculaId: number }) {
  const { data: constancia, isPending, error, refetch } = useConstanciaQuery(matriculaId)
  if (isPending) return <Cargando />
  if (error || !constancia) {
    const sinRed = typeof navigator !== "undefined" && !navigator.onLine
    return (
      <PantallaPortal titulo={TITULO}>
        {sinRed ? (
          <OfflineEmptyState onRetry={() => refetch()} />
        ) : (
          <Aviso tono="warning">
            {error ? getErrorMessage(error) : "No se encontró la matrícula del estudiante."}
          </Aviso>
        )}
      </PantallaPortal>
    )
  }
  return <FormConstancia matriculaId={matriculaId} constancia={constancia} />
}

function FormConstancia({ matriculaId, constancia }: { matriculaId: number; constancia: Constancia }) {
  const esAcudiente = useEsAcudiente()
  const { notify } = useNotify()
  const descargar = useDescargarConstancia()
  const [dirigidaA, setDirigidaA] = useState(constancia.dirigidaADefecto)
  const [intento, setIntento] = useState(false)
  const error = intento ? validarDirigidaA(dirigidaA) : null

  const enviar = () => {
    setIntento(true)
    if (validarDirigidaA(dirigidaA)) return
    descargar.mutate(
      { matriculaId, dirigidaA: dirigidaA.trim() },
      { onSuccess: () => avisarExito(notify, "Se descargó la constancia de estudio.") },
    )
  }

  return (
    <PantallaPortal titulo={TITULO}>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>{subtituloEstudiante(constancia, esAcudiente)}</span>
        <Badge variant="soft" color={colorEstadoMatricula(constancia.estado)}>
          {constancia.estado}
        </Badge>
      </div>
      {!constancia.disponible ? (
        <Aviso tono="info">{mensajeNoDisponible(constancia.motivo)}</Aviso>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            enviar()
          }}
        >
          <Field data-invalid={error ? true : undefined} className="md:w-1/2">
            <FieldLabel htmlFor="constancia-dirigida-a">
              Dirigida a <span className="text-red">*</span>
            </FieldLabel>
            <div className="relative">
              <Input
                id="constancia-dirigida-a"
                variant="outlined"
                value={dirigidaA}
                maxLength={DIRIGIDA_A_MAX}
                aria-required
                aria-invalid={Boolean(error)}
                className="pr-20"
                onChange={(e) => setDirigidaA(e.target.value)}
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground tabular-nums">
                {dirigidaA.length} / {DIRIGIDA_A_MAX}
              </span>
            </div>
            {error ? <FieldError>{error}</FieldError> : null}
          </Field>
          {descargar.error ? (
            <Aviso tono="warning">{getErrorMessage(descargar.error)}</Aviso>
          ) : null}
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div>
            <Button type="submit" disabled={descargar.isPending} aria-busy={descargar.isPending}>
              {descargar.isPending ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <FileDownloadOutlinedIcon data-icon="inline-start" />
              )}
              Descargar constancia
            </Button>
          </div>
        </form>
      )}
    </PantallaPortal>
  )
}
