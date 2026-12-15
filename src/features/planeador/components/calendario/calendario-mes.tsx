import { CalendarioBarraActividad } from "@/features/planeador/components/calendario/calendario-barra-actividad"
import { CalendarioFondoDias } from "@/features/planeador/components/calendario/calendario-fondo-dias"
import { CalendarioResumenDia } from "@/features/planeador/components/calendario/calendario-resumen-dia"
import type { VistaCalendarioProps } from "@/features/planeador/components/calendario/calendario-tipos"
import { barrasDeSemana } from "@/features/planeador/lib/calendario-carriles"
import { DIAS_SEMANA_CORTOS, numeroDeDia, semanasDelMes } from "@/features/planeador/lib/calendario-fechas"
import { cn } from "@/lib/utils"

interface CalendarioMesProps extends VistaCalendarioProps {
  ancla: string
}

const columnas = { gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }

export function CalendarioMes({
  ancla,
  actividades,
  clasesPorDia,
  inhabiles,
  hoy,
  mostrarNivel,
  rotuloPorReferente,
  onAbrirActividad,
  onPrefetchActividad,
  onAbrirClase,
  horaSinCero,
  seleccionables,
  arrastre,
  onDia,
}: CalendarioMesProps) {
  const mes = ancla.slice(0, 7)
  const semanas = semanasDelMes(ancla)
  const fueraDeMes = (fecha: string) => !fecha.startsWith(mes)

  return (
    <div className="bg-card overflow-hidden rounded-md border text-sm">
      <div className="grid border-b" style={columnas}>
        {DIAS_SEMANA_CORTOS.map((dia) => (
          <div key={dia} className="text-muted-foreground border-l px-2 py-2 first:border-l-0">
            {dia}
          </div>
        ))}
      </div>
      {semanas.map((dias) => {
        const barras = barrasDeSemana(actividades, dias)
        return (
          <div key={dias[0]} className="relative border-t first:border-t-0">
            <CalendarioFondoDias
              dias={dias}
              hoy={hoy}
              inhabiles={inhabiles}
              seleccionables={seleccionables}
              arrastre={arrastre}
              onDia={onDia}
              fueraDeMes={fueraDeMes}
            />
            <div className="pointer-events-none relative flex flex-col">
              <div className="grid" style={columnas}>
                {dias.map((fecha) => (
                  <span
                    key={fecha}
                    className={cn(
                      "px-2 pt-1 text-xs font-semibold",
                      fecha === hoy && "text-primary",
                      fueraDeMes(fecha) && "text-muted-foreground",
                    )}
                  >
                    {numeroDeDia(fecha)}
                    {fecha === hoy && " · Hoy"}
                  </span>
                ))}
              </div>
              <div className="grid min-h-6" style={columnas}>
                {barras.map((barra) => (
                  <CalendarioBarraActividad
                    key={barra.actividad.id}
                    barra={barra}
                    compacta
                    mostrarNivel={mostrarNivel}
                    rotulo={
                      barra.actividad.referenteId == null ? undefined : rotuloPorReferente.get(barra.actividad.referenteId)
                    }
                    onAbrir={onAbrirActividad}
                    onPrefetch={onPrefetchActividad}
                  />
                ))}
              </div>
              <div className="grid pb-1" style={columnas}>
                {dias.map((fecha) => (
                  <div key={fecha} className="min-w-0 px-2">
                    <CalendarioResumenDia
                      fecha={fecha}
                      clases={clasesPorDia.get(fecha) ?? []}
                      hoy={hoy}
                      onAbrirClase={onAbrirClase}
                      horaSinCero={horaSinCero}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
