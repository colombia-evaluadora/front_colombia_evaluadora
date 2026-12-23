import { useNavigate } from "@tanstack/react-router"

import { paths } from "@/config/paths"

import { useCitacionesAccess } from "@/features/gestion-estudiantil/citaciones/hooks/use-citaciones-access"
import { esFinal } from "@/features/gestion-estudiantil/convivencia/api/ui-mappings"
import { resumenDeDetalle, type CasoDetalle } from "@/features/gestion-estudiantil/convivencia/api/types"
import { useDialogosCaso } from "@/features/gestion-estudiantil/convivencia/components/dialogs/use-dialogos-caso"
import { datosPendientesCaso } from "@/features/gestion-estudiantil/convivencia/utils/datos-pendientes"
import type { AccionCaso } from "@/features/gestion-estudiantil/convivencia/components/menu-acciones-caso"
import {
  banderasDe,
  banderasRestringidas,
  puedeReportarSiuceCerrado,
} from "@/features/gestion-estudiantil/convivencia/utils/access"
import { afectadosSinCodigo } from "@/features/gestion-estudiantil/convivencia/utils/siuce"

/** Navegación y orquestación de diálogos del detalle del caso. */
export function useCasoDetalle(caso: CasoDetalle) {
  const navigate = useNavigate()
  const { puedeCrearCitacion: puedeCitar, puedeCrearCompromiso } = useCitacionesAccess()
  const { abrir, dialogos } = useDialogosCaso()
  const resumen = resumenDeDetalle(caso)

  const onAccionMenu = (accion: AccionCaso) => {
    if (accion === "citar" || accion === "compromiso")
      navigate({
        to: accion === "citar" ? paths.app.citacionNueva.getHref() : paths.app.compromisoNuevo.getHref(),
        search: { origen_tipo: "CASO_CONVIVENCIA", origen_id: caso.id },
      } as never)
    else if (accion === "modificar") navigate({ to: paths.app.convivenciaEditar.getHref(caso.id) })
    else if (accion !== "ver") abrir(accion, resumen)
  }

  const abierto = !esFinal(caso.estado_codigo)
  const banderas = caso.acceso_completo ? banderasDe(caso) : banderasRestringidas(caso)
  const datosPendientes = abierto && caso.acceso_completo ? datosPendientesCaso(caso) : []

  return {
    banderas,
    puedeCitar: puedeCitar && caso.acceso_completo,
    puedeCrearCompromiso: puedeCrearCompromiso && caso.acceso_completo,
    abierto,
    puedeReportarSiuce: puedeReportarSiuceCerrado(caso.estado_codigo, banderas, afectadosSinCodigo(caso.afectados_siuce).length),
    datosPendientes,
    completarDatos: () => onAccionMenu("modificar"),
    abrirTipo: () => abrir("tipo", resumen),
    abrirAccion: () => abrir("accion", resumen),
    onAccionMenu,
    dialogos,
  }
}
