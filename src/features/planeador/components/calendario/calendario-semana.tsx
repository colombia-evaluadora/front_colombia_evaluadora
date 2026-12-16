import { CalendarioBanda } from "@/features/planeador/components/calendario/calendario-banda"
import { CalendarioBarraActividad } from "@/features/planeador/components/calendario/calendario-barra-actividad"
import { CalendarioCeldaClase } from "@/features/planeador/components/calendario/calendario-celda-clase"
import { CalendarioFondoDias } from "@/features/planeador/components/calendario/calendario-fondo-dias"
import type { VistaCalendarioProps } from "@/features/planeador/components/calendario/calendario-tipos"
import { barrasDeSemana } from "@/features/planeador/lib/calendario-carriles"
import { DIAS_SEMANA_CORTOS, diasHabilesDeSemana, numeroDeDia } from "@/features/planeador/lib/calendario-fechas"
import { cn } from "@/lib/utils"

interface CalendarioSemanaProps extends VistaCalendarioProps {
  ancla: string
  /** «Actividades», «Experiencias» o «Actividades y experiencias» según el nivel. */
  etiquetaActividades: string
}

const columnas = { gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }

export function CalendarioSemana({
  ancla,
  etiquetaActividades,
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
}: CalendarioSemanaProps) {
  const dias = diasHabilesDeSemana(ancla)
  const barras = barrasDeSemana(actividades, dias)

  return (
    <div className="bg-card overflow-hidden rounded-md border text-sm">
      <div className="flex border-b">
        <div className="w-24 shrink-0" />
        <div className="grid min-w-0 flex-1" style={columnas}>
          {dias.map((fecha, i) => (
            <div key={fecha} className={cn("flex items-center gap-1.5 border-l px-2 py-2", fecha === hoy && "bg-primary-22")}>
              <span className="text-muted-foreground">{DIAS_SEMANA_CORTOS[i]}</span>
              <span
                className={cn(
                  "font-semibold",
                  fecha === hoy && "bg-primary text-primary-foreground rounded-full px-1.5 text-xs",
                )}
              >
                {numeroDeDia(fecha)}
              </span>
              {fecha === hoy && <span className="text-primary text-xs">Hoy</span>}
            </div>
          ))}
        </div>
      </div>

      <CalendarioBanda etiqueta={etiquetaActividades}>
        <CalendarioFondoDias
          dias={dias}
          hoy={hoy}
          inhabiles={inhabiles}
          seleccionables={seleccionables}
          arrastre={arrastre}
          onDia={onDia}
        />
        <div className="pointer-events-none relative grid min-h-16 py-1" style={columnas}>
          {barras.map((barra) => (
            <CalendarioBarraActividad
              key={barra.actividad.id}
              barra={barra}
              mostrarNivel={mostrarNivel}
              rotulo={barra.actividad.referenteId == null ? undefined : rotuloPorReferente.get(barra.actividad.referenteId)}
              onAbrir={onAbrirActividad}
              onPrefetch={onPrefetchActividad}
            />
          ))}
        </div>
      </CalendarioBanda>

      <CalendarioBanda etiqueta="Clases">
        <CalendarioFondoDias dias={dias} hoy={hoy} inhabiles={inhabiles} />
        <div className="relative grid min-h-16" style={columnas}>
          {dias.map((fecha) => (
            <ul key={fecha} className="flex min-w-0 flex-col gap-1 p-1">
              {(clasesPorDia.get(fecha) ?? []).map((clase) => (
                <li key={`${clase.fk_grupo}-${clase.fk_asignatura}-${clase.hora_inicio}-${clase.bloque}`}>
                  <CalendarioCeldaClase clase={clase} hoy={hoy} onAbrir={onAbrirClase} horaSinCero={horaSinCero} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </CalendarioBanda>
    </div>
  )
}
