import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon } from "@/components/ui/icons"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

import type { BorradorOpcion, OpcionDocumento } from "@/features/configuracion-reportes/api/types"
import { TituloPestana } from "@/features/configuracion-reportes/components/campos-documento"
import { agruparOpciones, ayudaDeOpcion, estaAgrupado, estaSinEfecto, valorDeOpcion } from "@/features/configuracion-reportes/lib/opciones"

const AVISO_AGRUPADO =
  "Siempre salen el nombre, el grado, el [Área] o Dimensión y la descripción. Lo demás se puede ocultar. Solo el Responsable de enseñanza imprime este reporte, y solo lo suyo (Gestión Académica, Regla 113)."

/**
 * Pestaña Opciones (R.1.OPC.1 a 3): un interruptor Sí/No por opción del documento, en el orden y con las etiquetas que
 * trae el back. Las opciones que la pantalla sabe agrupar (el reporte de la unidad o el proyecto) salen con su título,
 * sus sangrías y el aviso de lo que siempre sale; las demás, en una lista simple.
 */
export function PestanaOpciones({
  opciones,
  valor,
  onChange,
  soloLectura,
  bloqueadaPorBase,
}: {
  opciones: OpcionDocumento[]
  valor: BorradorOpcion[]
  onChange: (codigo: string, valor: boolean) => void
  soloLectura: boolean
  bloqueadaPorBase: boolean
}) {
  const grupos = agruparOpciones(opciones)

  return (
    <section className="flex flex-col gap-4 pt-4 pb-6" aria-label="Opciones">
      {bloqueadaPorBase && <TituloPestana titulo="Opciones" queNoSeAjusta="las opciones" bloqueadaPorBase />}
      {estaAgrupado(grupos) && (
        <Alert variant="info">
          <InfoIcon aria-hidden="true" />
          <AlertDescription>{AVISO_AGRUPADO}</AlertDescription>
        </Alert>
      )}
      {grupos.map((g) => (
        <div key={g.titulo ?? "sin-grupo"} className="flex flex-col gap-1">
          {g.titulo && <h3 className="text-base font-bold">{g.titulo}</h3>}
          <ul className="flex flex-col divide-y divide-border border-b border-border">
            {g.items.map(({ opcion, nivel }) => {
              const id = `opcion-${opcion.codigo}`
              const sinEfecto = estaSinEfecto(valor, opcion.codigo)
              const activa = !sinEfecto && valorDeOpcion(valor, opcion.codigo)
              const ayuda = ayudaDeOpcion(opcion)
              return (
                <li key={opcion.codigo} className={cn("flex items-center justify-between gap-3 py-2", nivel === 1 && "pl-7")}>
                  <span className="text-sm">{ayuda ? <TituloConAyuda titulo={opcion.etiqueta} ayuda={ayuda} /> : opcion.etiqueta}</span>
                  <span className="flex items-center gap-2 text-sm">
                    <Switch
                      round
                      id={id}
                      aria-label={opcion.etiqueta}
                      checked={activa}
                      disabled={soloLectura || sinEfecto}
                      onCheckedChange={(v) => onChange(opcion.codigo, v)}
                    />
                    <span className="w-5">{activa ? "Sí" : "No"}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
