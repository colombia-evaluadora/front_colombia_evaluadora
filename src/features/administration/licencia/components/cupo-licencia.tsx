import type { ReactNode } from "react"

import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { cn } from "@/lib/utils"

import type { Licencia } from "@/features/administration/licencia/api/types"
import { cupoDisponible, porcentajeUso } from "@/features/administration/licencia/lib/licencia"

function Cifra({ titulo, valor }: { titulo: ReactNode; valor: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border p-3">
      <span className="text-xs text-muted-foreground">{titulo}</span>
      <span className="text-2xl font-semibold tabular-nums">{valor}</span>
    </div>
  )
}

export function CupoLicencia({ licencia }: { licencia: Licencia }) {
  const pct = porcentajeUso(licencia)
  const tono = pct >= 100 ? "red" : pct >= 90 ? "yellow" : "blue"

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Cifra titulo="Contratado" valor={licencia.cupoContratado} />
        <Cifra
          titulo={
            <TituloConAyuda
              titulo="Utilizados"
              ayuda="Establecimientos que consumen cupo. Archivar un establecimiento no libera el cupo."
            />
          }
          valor={licencia.cupoUtilizado}
        />
        <Cifra
          titulo={
            <TituloConAyuda
              titulo="En trámite"
              ayuda="Cupos apartados mientras se termina de crear un establecimiento; vuelven a los disponibles si la creación no se completa en 15 minutos."
            />
          }
          valor={licencia.cupoEnTramite}
        />
        <Cifra titulo="Disponibles" valor={cupoDisponible(licencia)} />
      </div>
      <div className="flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Cupo utilizado"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(pct, 100)}
          className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full",
              tono === "red" ? "bg-red" : tono === "yellow" ? "bg-yellow" : "bg-blue",
            )}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
        <span
          className={cn(
            "text-sm tabular-nums",
            tono === "red" ? "text-red" : tono === "yellow" ? "text-yellow" : "text-foreground",
          )}
        >
          {licencia.cupoUtilizado} de {licencia.cupoContratado} utilizados ({pct} %)
        </span>
      </div>
    </div>
  )
}
