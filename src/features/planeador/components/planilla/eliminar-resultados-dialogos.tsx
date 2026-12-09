import type { useEliminarResultados } from "@/features/planeador/hooks/use-eliminar-resultados"
import type { RegistroResumen } from "@/features/planeador/api/types/registro-resultados"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { DialogCorregirResultado } from "@/features/planeador/components/planilla/dialog-corregir-resultado"
import {
  DialogEliminarResultado,
  DialogEliminarTodos,
  DialogNoSePuedeEliminar,
} from "@/features/planeador/components/planilla/dialogs-eliminar-resultados"

interface EliminarResultadosDialogosProps {
  eliminar: ReturnType<typeof useEliminarResultados>
  actividad: Actividad
  resumen: RegistroResumen | undefined
  /** Filas con resultado y Cursando. */
  cantidad: number
  periodoCerrado: boolean
  /** «% · nota» actual del estudiante a eliminar. */
  valorActual: (estudianteId: number) => string
  /** «Criterio (valor), …, % · nota» de lo que se borra. */
  detalleActual: (estudianteId: number) => string
}

/** ELI.1 a ELI.5: el modal depende de si el periodo es calificable y de lo que responda el backend. */
export function EliminarResultadosDialogos({ eliminar, actividad, resumen, cantidad, periodoCerrado, valorActual, detalleActual }: EliminarResultadosDialogosProps) {
  const { objetivo, bloqueo, pendiente } = eliminar
  const uno = objetivo?.tipo === "uno" ? objetivo.estudiante : null
  const todos = objetivo?.tipo === "todos"
  const nombre = uno ? `${uno.nombres} ${uno.apellidos}`.trim() : ""
  const valor = uno ? valorActual(uno.id) : ""
  const periodo = `El ${resumen?.periodoNombre ?? "periodo"}`

  return (
    <>
      <DialogEliminarResultado
        open={uno != null && !periodoCerrado}
        pendiente={pendiente}
        estudiante={nombre}
        ejecucion={actividad.nombre}
        valores={uno ? detalleActual(uno.id) : ""}
        onConfirmar={() => eliminar.confirmar()}
        onCancelar={eliminar.cancelar}
      />
      <DialogEliminarTodos
        open={todos && !periodoCerrado}
        pendiente={pendiente}
        cantidad={cantidad}
        noCursando={resumen?.noCursando ?? 0}
        ejecucion={actividad.nombre}
        grupo={actividad.grupo ?? ""}
        onConfirmar={() => eliminar.confirmar()}
        onCancelar={eliminar.cancelar}
      />
      <DialogCorregirResultado
        open={objetivo != null && periodoCerrado}
        enviando={pendiente}
        descripcion={
          <p>
            {periodo} ya está No calificable.{" "}
            {uno
              ? `La eliminación del resultado de ${nombre} (${valor} → Sin resultado) necesita`
              : `La eliminación de los resultados de ${cantidad} ${cantidad === 1 ? "estudiante" : "estudiantes"} en ${actividad.nombre} (valores actuales → Sin resultado) necesita`}{" "}
            la aprobación del Supervisor de sede. Mientras tanto, {uno ? "sigue vigente el valor anterior" : "siguen vigentes los valores anteriores"}.
          </p>
        }
        onEnviar={eliminar.confirmar}
        onCancelar={eliminar.cancelar}
      />
      <DialogNoSePuedeEliminar
        open={bloqueo != null}
        mensaje={bloqueo?.mensaje}
        estudiante={bloqueo?.estudiante}
        ejecucion={actividad.nombre}
        onCerrar={eliminar.cerrarBloqueo}
      />
    </>
  )
}
