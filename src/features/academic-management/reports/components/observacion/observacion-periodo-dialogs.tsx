import { DialogAvisoBloqueo } from "@/features/academic-management/reports/components/dialogs/dialog-aviso-bloqueo"
import { DialogObservacionIndividual } from "@/features/academic-management/reports/components/observacion/dialog-observacion-individual"
import { DialogObservacionLote } from "@/features/academic-management/reports/components/observacion/dialog-observacion-lote"
import {
  claveObjetivo,
  type useObservacionPeriodo,
} from "@/features/academic-management/reports/hooks/use-observacion-periodo"

interface ObservacionPeriodoDialogsProps {
  controlador: ReturnType<typeof useObservacionPeriodo>
  periodoId: number
  periodoNombre: string
  grupoEtiqueta: string
}

/** Muestra el diálogo que corresponde al flujo de observación en curso: OBS.2, OBS.3 u OBS.4. */
export function ObservacionPeriodoDialogs({
  controlador,
  periodoId,
  periodoNombre,
  grupoEtiqueta,
}: ObservacionPeriodoDialogsProps) {
  const { flujo, textos, cerrar } = controlador
  if (!flujo) return null

  if (flujo.modo === "individual") {
    return (
      <DialogObservacionIndividual
        objetivo={flujo.objetivo}
        propuesta={flujo.propuesta}
        periodoId={periodoId}
        periodoNombre={periodoNombre}
        texto={textos[claveObjetivo(flujo.objetivo)] ?? ""}
        onTextoChange={(texto) => controlador.setTexto(claveObjetivo(flujo.objetivo), texto)}
        ocupado={controlador.generando}
        guardando={controlador.guardando}
        onRegenerar={() => void controlador.generarIndividual(flujo.objetivo)}
        onConfirmar={() => void controlador.confirmarIndividual()}
        onCerrar={cerrar}
      />
    )
  }

  if (flujo.modo === "lote") {
    const estudiantes = new Set([...flujo.items, ...flujo.omitidas].map((x) => x.objetivo.matriculaId)).size
    return (
      <DialogObservacionLote
        items={flujo.items}
        omitidas={flujo.omitidas}
        total={flujo.total}
        resumen={`${estudiantes} ${estudiantes === 1 ? "estudiante" : "estudiantes"} · ${grupoEtiqueta}`}
        periodoNombre={periodoNombre}
        textos={textos}
        onTextoChange={controlador.setTexto}
        guardando={controlador.guardando}
        onConfirmar={() => void controlador.confirmarLote()}
        onCerrar={cerrar}
      />
    )
  }

  const { objetivo } = flujo
  return (
    <DialogAvisoBloqueo open onOpenChange={(open) => !open && cerrar()} titulo="No se puede generar la observación del período">
      No hay observaciones de <strong>{objetivo.estudiante}</strong> en <strong>{objetivo.area}</strong> durante{" "}
      <strong>{periodoNombre}</strong>. Registre la observación en al menos una actividad del período para poder
      generarla.
    </DialogAvisoBloqueo>
  )
}
