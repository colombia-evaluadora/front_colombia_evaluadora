import { Link } from "@tanstack/react-router"

import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  FileDownloadOutlinedIcon,
} from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"

import {
  descargarErrores,
  type ResultadoImportacion,
  type TipoImportacion,
  type Validacion,
} from "@/features/coverage/matricula/api/importaciones"
import { CuerpoPaso, PiePaso } from "@/features/coverage/matricula/components/importar/marco-paso"
import { ResumenImportacion } from "@/features/coverage/matricula/components/importar/resumen-importacion"
import { AYUDA_SOLO_PLATAFORMA, plural } from "@/features/coverage/matricula/lib/importar-ui"

export function PasoResultado({
  tipo,
  validacion: v,
  resultado: r,
  onVerImportaciones,
}: {
  tipo: TipoImportacion
  validacion: Validacion
  resultado: ResultadoImportacion
  /** Cierra el modal y refresca la lista. */
  onVerImportaciones: () => void
}) {
  const { notify } = useNotify()
  const simat = tipo === "SIMAT"
  const comparadas = (r.concuerdan ?? 0) + (r.discordantes ?? 0) + (r.soloSimat ?? 0)
  const fecha = r.fecha ? r.fecha.split("-").reverse().join("/") : ""
  const mensaje = simat
    ? `Carga guardada con fecha ${fecha}: ${comparadas.toLocaleString("es-CO")} de las ${(comparadas + r.rechazadas).toLocaleString("es-CO")} filas del archivo comparadas; ${r.rechazadas.toLocaleString("es-CO")} con error.`
    : `Importación terminada: ${plural(r.creadas + r.actualizadas, "estudiante cargado", "estudiantes cargados")}.`

  return (
    <>
      <CuerpoPaso>
        <Alert className="border-green-stroke bg-green-22 *:[svg]:text-green">
          <CheckCircleIcon />
          <AlertDescription>{mensaje}</AlertDescription>
        </Alert>
        <ResumenImportacion
          items={
            simat
              ? [
                  { label: "Concuerdan", valor: r.concuerdan ?? 0 },
                  { label: "Discordantes", valor: r.discordantes ?? 0 },
                  { label: "Solo en el SIMAT", valor: r.soloSimat ?? 0 },
                  { label: "Solo en la plataforma", valor: r.soloPlataforma ?? 0, ayuda: AYUDA_SOLO_PLATAFORMA },
                ]
              : [
                  { label: "Creadas", valor: r.creadas },
                  { label: "Actualizadas", valor: r.actualizadas },
                  { label: "Sin cambios", valor: r.sinCambios },
                  { label: "Rechazadas", valor: r.rechazadas },
                ]
          }
        />
        {r.rechazadas > 0 && (
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <Button
              variant="outline"
              color="neutral"
              onClick={() => descargarErrores(v.id).catch((e) => notify(getErrorMessage(e), { variant: "error" }))}
            >
              <FileDownloadOutlinedIcon data-icon="inline-start" />
              Descargar errores
            </Button>
            {r.rechazadas === 1
              ? `1 fila no se ${simat ? "comparó" : "cargó"}; el archivo trae el motivo.`
              : `${r.rechazadas.toLocaleString("es-CO")} filas no se ${simat ? "compararon" : "cargaron"}; el archivo trae el motivo de cada una.`}
          </div>
        )}
      </CuerpoPaso>
      <PiePaso>
        <Button variant="outline" color="neutral" onClick={onVerImportaciones}>
          <ClockCounterClockwiseIcon data-icon="inline-start" />
          Ver importaciones
        </Button>
        <Button render={<Link to={paths.app.coberturaMatricula.getHref()} />} nativeButton={false}>
          <ArrowRightIcon data-icon="inline-start" />
          Ir a Matrícula
        </Button>
      </PiePaso>
    </>
  )
}
