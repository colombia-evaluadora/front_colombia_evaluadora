import { useMemo, useState, type ReactNode } from "react"

import { DatePicker } from "@/components/date-picker"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import { useGuardarCalidad } from "@/features/configuracion-reportes/api/mutations/parametros-calidad"
import { useDetalleCalidadQuery } from "@/features/configuracion-reportes/api/query/use-parametros-calidad-query"
import { useListaPkQuery } from "@/features/configuracion-reportes/api/query/use-reportes-externos-query"
import { toCalidadValores } from "@/features/configuracion-reportes/api/rows-calidad"
import { errorCalidad } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import { LIMITES_CALIDAD, type CalidadValores, type DetalleCalidad } from "@/features/configuracion-reportes/api/types-calidad"
import { EstadoReporteBadge } from "@/features/configuracion-reportes/components/estado-reporte-badge"
import { TablaCortesCalidad } from "@/features/configuracion-reportes/components/tabla-cortes-calidad"
import { TablaCiclosCalidad, TablaEdadesCalidad } from "@/features/configuracion-reportes/components/tablas-edades-calidad"

const CICLOS_ADULTOS = new Set(["21", "22", "23", "24", "25", "26"])

function Seccion({ titulo, ayuda, accion, children }: { titulo: string; ayuda?: string; accion: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">{titulo}</h3>
          {ayuda && <p className="text-xs text-muted-foreground">{ayuda}</p>}
        </div>
        {accion}
      </div>
      {children}
    </section>
  )
}

/** Detalle de una versión de los parámetros de calidad (R.3.CAL.1): se edita solo en Borrador. `onCerrar` lo cierra (sin cambios). */
export function EditorCalidad({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const q = useDetalleCalidadQuery(id)
  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (!q.data) return <Skeleton className="h-64 w-full" />
  // Al guardar, el formulario se rearma con lo guardado.
  return <FormularioCalidad key={`${q.data.id}|${JSON.stringify(toCalidadValores(q.data))}`} detalle={q.data} onCerrar={onCerrar} />
}

function FormularioCalidad({ detalle, onCerrar }: { detalle: DetalleCalidad; onCerrar: () => void }) {
  const { notify } = useNotify()
  const guardar = useGuardarCalidad()
  const grados = useListaPkQuery("GRADOS")
  const inicial = useMemo(() => toCalidadValores(detalle), [detalle])
  const [valores, setValores] = useState<CalidadValores>(inicial)
  const soloLectura = !detalle.puedeModificar
  const hayCambios = JSON.stringify(valores) !== JSON.stringify(inicial)

  const opcionesGrado = useMemo(() => (grados.data ?? []).map((g) => ({ value: String(g.id), label: g.nombre })), [grados.data])
  const opcionesCiclo = useMemo(
    () => (grados.data ?? []).filter((g) => CICLOS_ADULTOS.has(g.valor)).map((g) => ({ value: String(g.id), label: g.nombre })),
    [grados.data],
  )
  const cambiar = (cambio: Partial<CalidadValores>) => setValores((v) => ({ ...v, ...cambio }))

  const enviar = () => {
    const error = errorCalidad(valores)
    if (error) {
      notify(error, { variant: "error" })
      return
    }
    guardar.mutate(
      { id: detalle.id, valores },
      { onSuccess: () => notify(`La versión ${detalle.version} se guardó.`, { variant: "success" }) },
    )
  }

  const agregar = (texto: string, alAgregar: () => void) => (
    <Button type="button" size="sm" disabled={soloLectura} onClick={alAgregar}>
      <ControlPointIcon data-icon="inline-start" />
      {texto}
    </Button>
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold">
          Versión {detalle.version}
          <EstadoReporteBadge estado={detalle.estado} />
        </h2>
        {!soloLectura && (
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              color="neutral"
              disabled={guardar.isPending}
              onClick={hayCambios ? () => setValores(inicial) : onCerrar}
            >
              <XIcon data-icon="inline-start" />
              {hayCambios ? "Cancelar" : "Cerrar"}
            </Button>
            <Button type="button" size="sm" disabled={!hayCambios || guardar.isPending} onClick={enviar}>
              {guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
              Guardar
            </Button>
          </div>
        )}
      </div>
      <ErrorNoticeBanner error={guardar.error} />
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field variant="outlined" className="gap-2">
          <FieldLabel htmlFor="calidad-vigente-desde">
            Vigente desde<span data-required-mark="">*</span>
          </FieldLabel>
          <DatePicker
            mode="date"
            id="calidad-vigente-desde"
            disabled={soloLectura}
            value={parseDateValue(valores.vigenteDesde)}
            onChange={(fecha) => cambiar({ vigenteDesde: formatDateValue(fecha) })}
          />
          <FieldDescription>No se superpone con otra versión Activa.</FieldDescription>
        </Field>
        <Field variant="outlined" className="gap-2">
          <FieldLabel htmlFor="calidad-umbral">
            Umbral de dirección repetida<span data-required-mark="">*</span>
          </FieldLabel>
          <Input
            placeholder="Agregar"
            id="calidad-umbral"
            inputMode="numeric"
            maxLength={String(LIMITES_CALIDAD.umbralMax).length}
            disabled={soloLectura}
            value={valores.umbral}
            onChange={(e) => cambiar({ umbral: e.target.value.replace(/\D/g, "") })}
          />
          <FieldDescription>Estudiantes con la misma dirección a partir de los cuales el control C7 avisa.</FieldDescription>
        </Field>
      </div>
      <Seccion
        titulo="Fechas de corte"
        accion={agregar("Agregar corte", () => cambiar({ cortes: [{ nombre: "", mes: "", dia: "" }, ...valores.cortes] }))}
      >
        <TablaCortesCalidad cortes={valores.cortes} soloLectura={soloLectura} onChange={(cortes) => cambiar({ cortes })} />
      </Seccion>
      <Seccion
        titulo="Límites de edad atípica por grado"
        ayuda="Los grados sin límite no se evalúan en el control C4."
        accion={agregar("Agregar grado", () => cambiar({ edades: [{ grado: "", edadMinima: "", edadMaxima: "" }, ...valores.edades] }))}
      >
        <TablaEdadesCalidad edades={valores.edades} grados={opcionesGrado} soloLectura={soloLectura} onChange={(edades) => cambiar({ edades })} />
      </Seccion>
      <Seccion
        titulo="Edades mínimas de los ciclos de adultos"
        ayuda="Un ciclo por fila; alimenta el control C6."
        accion={agregar("Agregar ciclo", () => cambiar({ ciclos: [{ grado: "", edadMinima: "" }, ...valores.ciclos] }))}
      >
        <TablaCiclosCalidad ciclos={valores.ciclos} grados={opcionesCiclo} soloLectura={soloLectura} onChange={(ciclos) => cambiar({ ciclos })} />
      </Seccion>
      {soloLectura && (
        <Badge variant="soft" color="neutral" className="self-start">
          Solo un Borrador se modifica
        </Badge>
      )}
      {!soloLectura && <NotaObligatorios />}
    </div>
  )
}
