import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import type { BorradorEncabezado, DatosEstablecimientoEncabezado } from "@/features/configuracion-reportes/api/types"
import { inicialesDe, lineasEncabezado, lineasPie } from "@/features/configuracion-reportes/lib/encabezado"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"

const AYUDA_VISTA_PREVIA =
  "El logo de la plataforma, el número de página, la fecha de generación y el código QR no se pueden quitar."

function Escudo({ datos }: { datos: DatosEstablecimientoEncabezado }) {
  const { data: url } = useArchivoViewUrl(datos.fkEscudo)
  return url ? (
    <img src={url} alt={`Escudo de ${datos.nombre}`} className="size-12 shrink-0 rounded-full object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-primary text-xs font-bold text-foreground"
    >
      {inicialesDe(datos.nombre)}
    </span>
  )
}

function Membrete({ fkMembrete, nombre }: { fkMembrete: number | null; nombre: string }) {
  const { data: url } = useArchivoViewUrl(fkMembrete)
  if (fkMembrete == null) {
    return <p className="min-w-0 flex-1 rounded-sm border border-dashed border-input px-3 py-4 text-center text-xs text-muted-foreground">Sin membrete cargado</p>
  }
  return url ? (
    <img src={url} alt={nombre ? `Membrete ${nombre}` : "Membrete"} className="max-h-16 min-w-0 flex-1 object-contain object-left" />
  ) : (
    <p className="min-w-0 flex-1 truncate rounded-sm bg-muted px-3 py-4 text-xs font-bold text-foreground">{nombre || "Membrete"}</p>
  )
}

/**
 * Vista previa en vivo del encabezado y el pie (R.1.ENC.1 y 2), armada en el cliente con lo que el formulario tiene y los
 * datos del establecimiento que devuelve el back: no genera ningún PDF. El código QR queda siempre a la derecha.
 */
export function VistaPreviaEncabezado({
  borrador,
  datos,
  titulo = "Vista previa",
  imagen = null,
}: {
  borrador: BorradorEncabezado
  datos: DatosEstablecimientoEncabezado
  titulo?: string
  /** `pk_tarchivo` del modelo gráfico: ocupa el lugar del contenido. */
  imagen?: number | null
}) {
  const { data: imagenUrl } = useArchivoViewUrl(imagen)
  const encabezado = lineasEncabezado(borrador, datos)
  const pie = lineasPie(borrador, datos)
  const membrete = borrador.tipo === "MEMBRETE_PROPIO"

  return (
    <section aria-label={titulo === "Vista previa" ? "Vista previa del encabezado y el pie" : titulo} className="flex flex-col gap-2">
      <h2 className="text-sm font-bold">
        <TituloConAyuda titulo={titulo} ayuda={AYUDA_VISTA_PREVIA} />
      </h2>
      <div className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-sm">
        <div className="h-1 rounded-full bg-primary" aria-hidden="true" />
        <div className="flex items-center gap-3 border-b border-border pb-3">
          {membrete ? (
            <Membrete fkMembrete={borrador.fkMembrete} nombre={borrador.membreteNombre} />
          ) : (
            <>
              <Escudo datos={datos} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-xs">
                <p className="font-bold text-foreground">{encabezado.nombre}</p>
                {encabezado.lema && <p className="text-muted-foreground">{encabezado.lema}</p>}
                {encabezado.datos && <p className="text-muted-foreground">{encabezado.datos}</p>}
                {encabezado.sede && <p className="text-muted-foreground">{encabezado.sede}</p>}
              </div>
            </>
          )}
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-sm border border-dashed border-input text-[10px] text-muted-foreground"
          >
            QR
          </span>
        </div>
        {imagenUrl ? (
          <img src={imagenUrl} alt="Imagen del modelo gráfico" className="max-h-64 w-full object-contain" />
        ) : (
          <p className="py-10 text-center text-xs text-muted-foreground">Contenido del documento</p>
        )}
        <div className="flex items-end justify-between gap-3 border-t border-border pt-2 text-[11px] text-muted-foreground">
          <span className="flex min-w-0 flex-col gap-0.5">
            {pie.datos && <span>{pie.datos}</span>}
            {pie.texto && <span>{pie.texto}</span>}
          </span>
          <span className="shrink-0">bySloz · Página 1 de 1</span>
        </div>
      </div>
    </section>
  )
}
