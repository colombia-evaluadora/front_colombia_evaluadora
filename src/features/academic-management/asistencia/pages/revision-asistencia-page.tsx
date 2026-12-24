import * as React from "react"
import { useQuery } from "@tanstack/react-query"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider, queueNotice, useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { CheckIcon, InfoIcon, PaperclipIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { cn } from "@/lib/utils"
import { paths } from "@/config/paths"
import { asistenciaRevisionRoute } from "@/router"

import { useAprobacionesAsistenciaMutation } from "@/features/academic-management/asistencia/api/mutations/use-aprobaciones-asistencia-mutation"
import {
  agruparPorSesion,
  useAprobacionesAsistenciaQuery,
} from "@/features/academic-management/asistencia/api/query/use-aprobaciones-asistencia-query"
import { useAsistenciaDiariaPlanillaQuery } from "@/features/academic-management/asistencia/api/query/use-asistencia-diaria-query"
import { fetchEstudiantesSesion } from "@/features/academic-management/asistencia/api/query/use-asistencia-roster-query"
import { useTipoAsistenciaCatalogQuery } from "@/features/academic-management/asistencia/api/query/use-tipo-asistencia-catalog-query"
import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"
import type { TipoAsistencia } from "@/features/academic-management/asistencia/api/types/asistencia"
import {
  agruparPorEstudiante,
  type CambioEstudiante,
} from "@/features/academic-management/asistencia/lib/revision-cambios"

// A.2.APR.2: el motivo del rechazo lo ve el Responsable de enseñanza.
const MOTIVO_MIN = 10
const MOTIVO_MAX = 500

const fechaCorta = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "")

/** Fila de la tabla: el estado vigente del estudiante y, si lo tiene, el cambio por aprobar. */
interface FilaRevision {
  clave: string
  estudiante: string
  tipo: TipoAsistencia | null
  excusa: string | null
  cambio: CambioEstudiante | null
}

export function RevisionAsistenciaPage() {
  return (
    <NoticeProvider>
      <RevisionAsistenciaContent />
    </NoticeProvider>
  )
}

/** A.2.APR.3: la sesión del Responsable de enseñanza en solo lectura, con la corrección resaltada. */
function RevisionAsistenciaContent() {
  const search = asistenciaRevisionRoute.useSearch()
  const navigate = asistenciaRevisionRoute.useNavigate()
  const { notify } = useNotify()
  const { data: solicitudes = [], isPending, isError, error } = useAprobacionesAsistenciaQuery(true)
  const { data: tipoOptions = [] } = useTipoAsistenciaCatalogQuery()
  const decidir = useAprobacionesAsistenciaMutation()
  const soloEnLinea = useOnlineOnly()
  const [rechazarAbierto, setRechazarAbierto] = React.useState(false)

  const diaria = search.registro === "diaria"
  const sesion =
    agruparPorSesion(solicitudes).find(
      (s) =>
        s.fkGrupo === search.grupo &&
        s.fecha === search.fecha &&
        s.diaria === diaria &&
        (diaria || ((s.fkAsignatura ?? undefined) === search.asignatura && (s.fkActividad ?? undefined) === search.formativa)),
    ) ?? null
  const cambios = agruparPorEstudiante(sesion?.solicitudes ?? [])
  const primera = sesion?.solicitudes[0]

  // La planilla vigente de la sesión: los estudiantes sin cambio se ven como están.
  const bloque = primera?.bloque ?? primera?.valor_anterior?.bloque ?? null
  const rosterClase = useQuery({
    queryKey: asistenciaKeys.sesionEstudiantes({
      GRUPO: search.grupo,
      ASIGNATURA: search.asignatura,
      ACTIVIDAD: search.formativa,
      FECHA: search.fecha,
      BLOQUE: bloque,
    }),
    queryFn: () =>
      fetchEstudiantesSesion({
        GRUPO: search.grupo!,
        FECHA: search.fecha!,
        ...(search.formativa != null ? { ACTIVIDAD: search.formativa } : { ASIGNATURA: search.asignatura }),
        ...(bloque != null && { BLOQUE: bloque }),
      }),
    enabled: !diaria && sesion != null,
    retry: false,
  })
  const rosterDiaria = useAsistenciaDiariaPlanillaQuery(
    diaria && sesion != null && search.grupo != null && search.fecha != null
      ? { GRUPO: search.grupo, FECHA: search.fecha }
      : null,
  )

  const porMatricula = new Map(cambios.filter((c) => c.fkMatricula != null).map((c) => [c.fkMatricula!, c]))
  const base = diaria
    ? (rosterDiaria.data ?? []).map((r) => ({
        fk: r.fk_tmatricula,
        estudiante: r.estudiante,
        tipo: r.tipo_asistencia_valor as TipoAsistencia | null,
        excusa: r.soporte_nombre ?? (r.justificacion ? `Justificada · ${r.fuente_justificacion ?? ""}` : (r.sancion ?? null)),
      }))
    : (rosterClase.data ?? []).map((r) => ({
        fk: r.fk_tmatricula,
        estudiante: r.estudiante,
        tipo: r.tipo_asistencia_valor,
        excusa: r.soporte_nombre ?? (r.justificacion ? `Justificada · ${r.fuente_justificacion ?? ""}` : (r.sancion ?? null)),
      }))
  // Sin la planilla (p. ej. un rol que no la puede leer) se muestran solo los cambios.
  const filas: FilaRevision[] =
    base.length > 0
      ? base.map((r) => ({
          clave: String(r.fk),
          estudiante: r.estudiante,
          tipo: r.tipo,
          excusa: r.excusa,
          cambio: porMatricula.get(r.fk) ?? null,
        }))
      : cambios.map((c) => ({ clave: String(c.fkMatricula ?? c.estudiante), estudiante: c.estudiante, tipo: c.anterior, excusa: null, cambio: c }))

  function nombreTipo(tipo: TipoAsistencia | null): string {
    if (tipo == null) return "Sin registro"
    return tipoOptions.find((o) => o.value === tipo)?.label ?? `Tipo ${tipo}`
  }

  function volver() {
    navigate({ to: paths.app.asistencia.getHref(), search: {} })
  }

  async function resolver(decision: "aprobar" | "rechazar", motivo = "") {
    try {
      // Aprobar y Rechazar actúan sobre la solicitud completa, con todos sus cambios (A.2.APR.1).
      const { fallidas } = await decidir.mutateAsync({ decision, ids: cambios.flatMap((c) => c.ids), motivo })
      if (fallidas > 0) {
        notify(`${fallidas} cambio${fallidas === 1 ? "" : "s"} no se pudo resolver. Vuelva a intentarlo.`, { variant: "error" })
        return
      }
      queueNotice(decision === "aprobar" ? "Corrección aprobada." : "Corrección rechazada.")
      volver()
    } catch (e) {
      notify(getErrorMessage(e), { variant: "error" })
    }
  }

  const titulo = sesion
    ? `Sesión del ${fechaCorta(sesion.fecha)} · ${sesion.grupo} · ${sesion.materia}`
    : "Aprobación de cambios"
  const ocupado = decidir.isPending || soloEnLinea.disabled

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Asistencias"
          onVolver={volver}
          action={
            sesion && cambios.length > 0 ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  color="destructive"
                  size="sm"
                  title={soloEnLinea.tooltip ?? undefined}
                  disabled={ocupado}
                  onClick={() => setRechazarAbierto(true)}
                >
                  <XIcon data-icon="inline-start" />
                  Rechazar
                </Button>
                <Button
                  color="primary"
                  size="sm"
                  title={soloEnLinea.tooltip ?? undefined}
                  disabled={ocupado}
                  onClick={() => resolver("aprobar")}
                >
                  {decidir.isPending ? (
                    <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                  ) : (
                    <CheckIcon data-icon="inline-start" />
                  )}
                  Aprobar
                </Button>
              </div>
            ) : undefined
          }
        >
          {titulo}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        {isPending ? (
          <Skeleton className="h-80 w-full" />
        ) : isError ? (
          <p className="text-sm text-red">{getErrorMessage(error)}</p>
        ) : !sesion ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Esta sesión ya no tiene cambios pendientes de aprobación.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>
                Responsable de enseñanza: <b>{sesion.solicitante ?? "Sin registro"}</b>
              </span>
              <span className="text-muted-foreground">
                · {diaria ? "Corrección de la asistencia diaria" : "Corrección de asistencia"} ·{" "}
                {fechaCorta(primera?.fecha_solicitud?.slice(0, 10) ?? null)}
              </span>
              <Badge variant="soft" color="warning">
                Pendiente de aprobación
              </Badge>
              <Badge variant="soft" color="neutral">
                Solo lectura
              </Badge>
            </div>
            <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-4 py-3 text-sm">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" />
              <span>
                {primera?.periodo_evaluacion ? `${primera.periodo_evaluacion} · ` : ""}No calificable. El cambio por
                aprobar está resaltado, con el estado nuevo arriba y el anterior tachado debajo, y el motivo de la
                corrección.
              </span>
            </p>
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Estudiante</th>
                    <th className="px-3 py-2 font-semibold">Estado de asistencia</th>
                    <th className="px-3 py-2 font-semibold">Excusa</th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((f) => (
                    <FilaTabla key={f.clave} fila={f} nombreTipo={nombreTipo} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </TableScreenBody>
      <DialogRechazar
        open={rechazarAbierto}
        onOpenChange={setRechazarAbierto}
        pendiente={decidir.isPending}
        resumen={cambios
          .map((c) => `${c.estudiante} (${nombreTipo(c.anterior)} → ${nombreTipo(c.propuesto)})`)
          .join(", ")}
        onRechazar={(motivo) => resolver("rechazar", motivo)}
      />
    </TableScreen>
  )
}

function FilaTabla({ fila, nombreTipo }: { fila: FilaRevision; nombreTipo: (t: TipoAsistencia | null) => string }) {
  const c = fila.cambio
  if (!c) {
    return (
      <tr className="border-t border-border">
        <td className="px-3 py-2">{fila.estudiante}</td>
        <td className="px-3 py-2">{nombreTipo(fila.tipo)}</td>
        <td className="px-3 py-2 text-muted-foreground">{fila.excusa ?? "—"}</td>
      </tr>
    )
  }
  return (
    <>
      <tr className={cn("border-t border-border bg-yellow-22")}>
        <td className="px-3 py-2 align-top font-medium">
          {fila.estudiante}
          {c.bloques && <span className="block text-xs font-normal text-muted-foreground">{c.bloques}</span>}
        </td>
        <td className="px-3 py-2 align-top">
          <span className="block font-semibold">{nombreTipo(c.propuesto)}</span>
          <span className="block text-muted-foreground line-through">{nombreTipo(c.anterior)}</span>
        </td>
        <td className="px-3 py-2 align-top">
          {c.soporteDespues || fila.excusa ? (
            <span className="flex items-center gap-1">
              <PaperclipIcon className="size-3.5 shrink-0" />
              {fila.excusa ?? "Con justificación"}
            </span>
          ) : (
            "—"
          )}
        </td>
      </tr>
      {c.motivo && (
        <tr className="bg-yellow-22">
          <td colSpan={3} className="px-3 pb-3 text-sm">
            <span className="font-semibold">Motivo de la corrección:</span> {c.motivo}
          </td>
        </tr>
      )}
    </>
  )
}

/** A.2.APR.2: Rechazar la corrección, con el motivo que ve el Responsable de enseñanza. */
function DialogRechazar({
  open,
  onOpenChange,
  pendiente,
  resumen,
  onRechazar,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  pendiente: boolean
  resumen: string
  onRechazar: (motivo: string) => void
}) {
  const [motivo, setMotivo] = React.useState("")
  const largo = motivo.trim().length
  const valido = largo >= MOTIVO_MIN && largo <= MOTIVO_MAX

  function cambiarAbierto(next: boolean) {
    if (pendiente) return
    if (!next) setMotivo("")
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={cambiarAbierto}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Rechazar la corrección</DialogTitle>
          <DialogDescription>
            La corrección de {resumen} no se integrará a los cálculos y seguirá vigente el registro anterior. Lo que
            registró el Responsable de enseñanza no se borra. El rechazo es final: si hace falta, el Responsable de
            enseñanza hace una corrección nueva, que crea otra solicitud.
          </DialogDescription>
        </DialogHeader>
        <Field variant="outlined">
          <FieldLabel htmlFor="motivo-rechazo">
            Motivo del rechazo<span className="text-red">*</span>
          </FieldLabel>
          <Textarea placeholder="Agregar"
            kind="texto-largo"
            id="motivo-rechazo"
            value={motivo}
            maxLength={MOTIVO_MAX}
            onChange={(e) => setMotivo(e.target.value)}
            className="rounded-sm border border-input px-3 py-2 hover:border-ring focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
          />
          <FieldDescription>
            De {MOTIVO_MIN} a {MOTIVO_MAX} caracteres · {motivo.length} / {MOTIVO_MAX}
          </FieldDescription>
        </Field>
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" size="sm" disabled={pendiente} onClick={() => cambiarAbierto(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button size="sm" color="destructive" disabled={!valido || pendiente} onClick={() => onRechazar(motivo.trim())}>
            {pendiente ? <SpinnerIcon className="animate-spin" data-icon="inline-start" /> : <XIcon data-icon="inline-start" />}
            Rechazar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
