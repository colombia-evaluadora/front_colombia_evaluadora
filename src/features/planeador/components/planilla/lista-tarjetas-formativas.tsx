import { useState } from "react"

import { Accordion } from "@/components/ui/accordion"

import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { DialogDuplicarObservacion } from "@/features/planeador/components/planilla/dialog-duplicar-observacion"
import {
  TarjetaFormativa,
  type TarjetaFormativaProps,
} from "@/features/planeador/components/planilla/tarjeta-formativa"

type ComunTarjeta = Omit<TarjetaFormativaProps, "estudiante" | "guardandoAsistencia" | "onDuplicar">

interface ListaTarjetasFormativasProps extends ComunTarjeta {
  actividad: Actividad
  estudiantes: CalificacionEstudiante[]
  guardandoId: number | null
}

/** Lista de tarjetas por estudiante del Registro de resultados formativo y su «Duplicar en…». */
export function ListaTarjetasFormativas({ estudiantes, guardandoId, ...comun }: ListaTarjetasFormativasProps) {
  const [origen, setOrigen] = useState<CalificacionEstudiante | null>(null)
  const destinos = estudiantes
    .filter((e) => e.registrado !== true && e.cursando !== false && e.id !== origen?.id)
    .map((e) => ({ id: e.id, nombre: `${e.nombres} ${e.apellidos}`.trim() }))

  return (
    <>
      <Accordion multiple className="border-input overflow-hidden rounded-md border">
        {estudiantes.map((estudiante) => (
          <TarjetaFormativa
            key={estudiante.id}
            {...comun}
            estudiante={estudiante}
            guardandoAsistencia={guardandoId === estudiante.id}
            onDuplicar={setOrigen}
          />
        ))}
      </Accordion>
      <DialogDuplicarObservacion
        open={origen != null}
        actividadId={comun.actividad.id}
        origen={{ id: origen?.id ?? 0, nombre: origen ? `${origen.nombres} ${origen.apellidos}`.trim() : "" }}
        texto={origen?.observacion ?? ""}
        destinos={destinos}
        onCerrar={() => setOrigen(null)}
        onDuplicado={() => {
          setOrigen(null)
          comun.onGuardado()
        }}
      />
    </>
  )
}
