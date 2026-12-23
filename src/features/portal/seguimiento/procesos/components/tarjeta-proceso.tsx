import { ChipEstado } from "@/features/portal/seguimiento/components/chip-estado"
import { TarjetaSeguimiento } from "@/features/portal/seguimiento/components/tarjeta-seguimiento"
import type { ProcesoDisciplinario } from "@/features/portal/seguimiento/procesos/api/types"
import { BloqueCargos } from "@/features/portal/seguimiento/procesos/components/bloque-cargos"
import { BloqueDecision, BloqueRecurso } from "@/features/portal/seguimiento/procesos/components/bloque-decision"
import { CHIP_PROCESO } from "@/features/portal/seguimiento/procesos/utils/procesos"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

export function TarjetaProceso({ proceso: p, matriculaId }: { proceso: ProcesoDisciplinario; matriculaId: number }) {
  return (
    <TarjetaSeguimiento
      titulo={`Proceso ${p.numero} · Abierto el ${fechaOGuion(p.fechaApertura)}`}
      chip={<ChipEstado {...CHIP_PROCESO[p.estado]} />}
    >
      {p.cargos ? <BloqueCargos cargos={p.cargos} matriculaId={matriculaId} /> : null}
      {p.decision ? <BloqueDecision decision={p.decision} matriculaId={matriculaId} /> : null}
      {p.recursos.map((r) => (
        <BloqueRecurso key={`${r.tipo}-${r.fechaPresentacion}`} recurso={r} matriculaId={matriculaId} />
      ))}
    </TarjetaSeguimiento>
  )
}
