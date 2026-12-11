import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { useParticipanteQuery } from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import type { ParticipanteDetalle } from "@/features/evaluacion-desempeno/api/types"
import { EstadoEvaluacionBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { documento, fecha, meses } from "@/features/evaluacion-desempeno/lib/formato"

const TITULO_EVENTO = { INCLUSION: "Inclusión", EXCLUSION: "Exclusión", REINCORPORACION: "Reincorporación" } as const

/**
 * «Ver participante» (D.1.PAR.2): los datos del participante en el ciclo en solo lectura (`FichaDatos`, CLAUDE.md
 * §13), sin calificaciones ni nivel (Regla 3): funcionario, tipo de evaluado, períodos, meses, elegibilidad,
 * evaluador, apoyos y el historial de inclusión, exclusión y reincorporación.
 */
export function DialogVerParticipante({ cicloId, idEvaluacion, onClose }: { cicloId: number; idEvaluacion: number; onClose: () => void }) {
  const q = useParticipanteQuery(cicloId, idEvaluacion)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-3">
            {q.data ? q.data.funcionario.nombre : "Participante"}
            {q.data ? <EstadoEvaluacionBadge estado={q.data.estado} /> : null}
          </DialogTitle>
        </DialogHeader>
        {q.data ? <Ficha p={q.data} /> : q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-64 w-full" />}
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Ficha({ p }: { p: ParticipanteDetalle }) {
  const tipos = useLista("ED_TIPO_EVALUADO")
  const condiciones = useLista("ED_CONDICION_VINCULACION")
  const alcances = useLista("ED_ALCANCE_APOYO")
  const datos: DatoFicha[] = [
    { etiqueta: "Funcionario", valor: p.funcionario.nombre },
    { etiqueta: "Documento", valor: documento(p.funcionario.tipoDocumento, p.funcionario.documento) },
    { etiqueta: "Cargo", valor: p.funcionario.cargo },
    { etiqueta: "Establecimiento", valor: p.establecimiento },
    { etiqueta: "Tipo de evaluado", valor: tipos.etiqueta(p.tipoEvaluado) },
    { etiqueta: "Condición de vinculación", valor: condiciones.etiqueta(p.condicionVinculacion) },
    { etiqueta: "Meses acumulados", valor: meses(p.mesesAcumulados) },
    { etiqueta: "Elegible", valor: p.elegible ? "Sí" : "No" },
    {
      etiqueta: "Períodos de servicio en el año",
      ancho: true,
      valor: (
        <ul className="flex flex-col gap-1">
          {p.periodos.map((x) => (
            <li key={`${x.inicio}-${x.fin}`}>
              {fecha(x.inicio)} – {fecha(x.fin)} · {tipos.etiqueta(x.tipo)}
            </li>
          ))}
        </ul>
      ),
    },
    { etiqueta: p.tipoEvaluado === "RECTOR" ? "Evaluador de rectores" : "Evaluador", valor: p.evaluador ?? "Sin asignar" },
    {
      etiqueta: "Apoyo del evaluador",
      valor: p.apoyos.length ? p.apoyos.map((a) => `${a.nombre} (${alcances.etiqueta(a.alcance).toLowerCase()})`).join(", ") : "Sin apoyo",
    },
    { etiqueta: "Origen", valor: p.origen === "MANUAL" ? "Agregado al ciclo" : "Propuesto por el sistema" },
    { etiqueta: "Con solicitud sobre el evaluador", valor: p.conSolicitud ? "Sí" : "No" },
    ...p.historial.flatMap((h): DatoFicha[] => [
      { etiqueta: `${TITULO_EVENTO[h.tipo]}`, valor: fecha(h.fecha) },
      { etiqueta: "Soportes", valor: h.soportes.length ? h.soportes.join(", ") : "Sin soportes" },
      { etiqueta: `Motivo de la ${TITULO_EVENTO[h.tipo].toLowerCase()}`, valor: h.motivo, ancho: true },
    ]),
  ]
  return <FichaDatos datos={datos} />
}
