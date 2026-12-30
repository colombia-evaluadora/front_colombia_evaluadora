import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { GearIcon } from "@/components/ui/icons"

import type { IndicadorExtraedadRow } from "@/features/gestion-estudiantil/prevencion/api/types"
import { DialogParametrosExtraedad } from "@/features/gestion-estudiantil/prevencion/components/indicadores/dialog-parametros-extraedad"
import { formatPorcentaje } from "@/features/gestion-estudiantil/prevencion/utils/indicadores"
import { colorNivel, INDICADORES_EXTRAEDAD } from "@/features/gestion-estudiantil/prevencion/utils/indicadores-extraedad"

interface Props {
  filas: IndicadorExtraedadRow[]
  establecimientoId: number
  /** PREVENCION_IND_PARAM/EDITAR: muestra el engranaje de parámetros. */
  puedeParametrizar: boolean
}

/** Tarjetas de extraedad e inclusión (G.8.IND.1): resultado, línea de cifras, nivel y engranaje de parámetros. */
export function TarjetasExtraedad({ filas, establecimientoId, puedeParametrizar }: Props) {
  const [editando, setEditando] = useState<IndicadorExtraedadRow | null>(null)
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {INDICADORES_EXTRAEDAD.map((def) => {
          const f = filas.find((x) => x.indicador === def.codigo)
          if (!f) return null
          const sinCasos = f.resultado_pct == null
          return (
            <Card key={def.codigo} size="sm" className="gap-2">
              <div className="flex items-center justify-between gap-2 px-(--card-spacing) text-sm text-muted-foreground">
                <span title={def.ayuda}>{def.titulo}</span>
                {puedeParametrizar && (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    color="neutral"
                    aria-label={`Parámetros de ${def.titulo}`}
                    onClick={() => setEditando(f)}
                  >
                    <GearIcon />
                  </Button>
                )}
              </div>
              <p className="flex items-baseline gap-2 px-(--card-spacing) text-2xl">
                {sinCasos ? <span className="text-base text-muted-foreground">Sin casos para medir</span> : formatPorcentaje(f.resultado_pct)}
                {f.nivel && (
                  <Badge variant="soft" color={colorNivel(f.nivel)}>
                    {f.nivel}
                  </Badge>
                )}
              </p>
              <div className="flex flex-col gap-0.5 px-(--card-spacing) text-sm text-muted-foreground">
                <span>
                  {def.resumen} {f.numerador} de {f.exigibles} {def.base}
                </span>
                {f.resultado_a_tiempo_pct != null && <span>A tiempo: {formatPorcentaje(f.resultado_a_tiempo_pct)}</span>}
                <span>
                  {f.a_tiempo == null
                    ? `En curso ${f.pendientes}`
                    : `A tiempo ${f.a_tiempo} · Tarde ${f.tarde} · Vencidos ${f.vencidos} · Pendientes ${f.pendientes}`}
                </span>
                {f.en_curso_vencidos > 0 && <span>En curso con acción vencida: {f.en_curso_vencidos}</span>}
                {f.excl_retirado + f.excl_cerrada + f.excl_sin_parametros > 0 && (
                  <span>
                    Excluidos: retiro {f.excl_retirado} · cierre o cancelación {f.excl_cerrada} · sin parámetros de edad{" "}
                    {f.excl_sin_parametros}
                  </span>
                )}
                {f.plazo_dias != null && <span>Plazo: {f.plazo_dias} días hábiles</span>}
              </div>
            </Card>
          )
        })}
      </div>
      {editando && (
        <DialogParametrosExtraedad
          key={editando.indicador}
          establecimientoId={establecimientoId}
          fila={editando}
          onClose={() => setEditando(null)}
        />
      )}
    </>
  )
}
