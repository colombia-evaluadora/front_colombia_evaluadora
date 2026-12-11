import type { AccionFila } from "@/components/acciones-fila"
import {
  ChatTextIcon,
  CheckCircleIcon,
  EyeIcon,
  ListChecksIcon,
  PaperPlaneTiltIcon,
  TrashIcon,
  UserMinusIcon,
  WarningCircleIcon,
} from "@/components/ui/icons"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { tieneResultadoReal } from "@/features/planeador/api/types/calificacion"
import type { RevisionCuestionario } from "@/features/planeador/api/types/cuestionario"
import type { EstadoEscribible } from "@/features/planeador/components/planilla/celda-estado-resultado"
import { esSoloLectura } from "@/features/planeador/components/planilla/resultado-estudiante"
import type { RevisionCuestionarioControl } from "@/features/planeador/hooks/use-revision-cuestionario"
import {
  MOTIVO_NO_PUEDE_PUBLICAR,
  MOTIVO_NO_PUEDE_VALORAR,
  MOTIVO_SIN_INTENTO_POR_REVISAR,
  MOTIVO_SIN_INTENTOS,
  pkIntentoARevisar,
} from "@/features/planeador/lib/revision-cuestionario"

export type ControlAcciones = Pick<RevisionCuestionarioControl, "puedeEditar" | "revisar" | "valorar" | "publicar">

/** Lo que la planilla ofrecía por estudiante y la tabla de revisión del cuestionario hereda. */
export interface RegistroEstudiante {
  estudianteDe: (pkTactividadEstudiante: number) => CalificacionEstudiante | undefined
  tieneEspacio: boolean
  sinRed: { disabled: boolean; tooltip: string | null }
  ocupado: boolean
  pedirEstado: (estudiante: CalificacionEstudiante, estado: EstadoEscribible) => void
  onEliminar: (estudiante: CalificacionEstudiante) => void
  onVerParticipaciones: (estudiante: CalificacionEstudiante) => void
}

const SIN_PERMISO = "No tiene permiso para modificar el cuestionario."
const SIN_RESULTADO_PARA_ELIMINAR = "No tiene resultado para eliminar."
const CON_RESULTADO = "Ya tiene resultado: elimínelo para marcar un estado."
const SIN_CURSAR = "El estudiante no está cursando o su resultado es de solo lectura."

export function motivoRevisar(fila: RevisionCuestionario | undefined): string | null {
  if (!fila) return null
  if (fila.intentosUsados === 0) return MOTIVO_SIN_INTENTOS
  return pkIntentoARevisar(fila) == null ? MOTIVO_SIN_INTENTO_POR_REVISAR : null
}

function accionesRegistro(registro: RegistroEstudiante, e: CalificacionEstudiante | undefined): AccionFila[] {
  const soloLectura = !e || esSoloLectura(e)
  const conResultado = e != null && tieneResultadoReal(e)
  const estadoBloqueado = soloLectura || conResultado || registro.sinRed.disabled || registro.ocupado
  const motivoEstado = soloLectura ? SIN_CURSAR : conResultado ? CON_RESULTADO : registro.sinRed.tooltip
  const elegir = (estado: EstadoEscribible) => () => e && registro.pedirEstado(e, estado)
  const eliminable = e != null && (e.puedeEliminar === true || e.esOrigenRefuerzo === true) && !soloLectura
  const conEstado = e?.estadoResultado === "NO_PRESENTO" || e?.estadoResultado?.startsWith("NO_ASISTIO") === true

  return [
    { id: "no-presento", label: "No presentó", icon: <UserMinusIcon />, disabled: estadoBloqueado, motivo: motivoEstado, onSelect: elegir("NO_PRESENTO") },
    {
      id: "no-asistido-justificada",
      label: "No asistido: justificada",
      icon: <CheckCircleIcon />,
      disabled: estadoBloqueado,
      motivo: motivoEstado,
      onSelect: elegir("NO_ASISTIO_JUSTIFICADA"),
    },
    {
      id: "no-asistido-no-justificada",
      label: "No asistido: no justificada",
      icon: <WarningCircleIcon />,
      disabled: estadoBloqueado,
      motivo: motivoEstado,
      onSelect: elegir("NO_ASISTIO_NO_JUSTIFICADA"),
    },
    ...(conEstado
      ? [{ id: "quitar-estado", label: "Quitar estado", icon: <UserMinusIcon />, disabled: estadoBloqueado, motivo: motivoEstado, onSelect: elegir("PENDIENTE") }]
      : []),
    ...(registro.tieneEspacio
      ? [{ id: "participaciones", label: "Ver participaciones", icon: <ChatTextIcon />, onSelect: () => e && registro.onVerParticipaciones(e) }]
      : []),
    {
      id: "eliminar",
      label: "Eliminar resultado",
      icon: <TrashIcon />,
      destructiva: true,
      disabled: !eliminable || registro.sinRed.disabled || registro.ocupado,
      motivo: !eliminable ? SIN_RESULTADO_PARA_ELIMINAR : registro.sinRed.tooltip,
      onSelect: () => e && registro.onEliminar(e),
    },
  ]
}

/** Acciones de un estudiante; cada una se habilita con su `puede_*` y nunca se oculta. */
export function accionesCuestionario(
  control: ControlAcciones,
  fila: RevisionCuestionario | undefined,
  registro?: RegistroEstudiante,
): AccionFila[] {
  const sinRevisar = !fila || motivoRevisar(fila) !== null
  const sinPermiso = !control.puedeEditar
  return [
    {
      id: "revisar-cuestionario",
      label: "Revisar cuestionario",
      icon: <EyeIcon />,
      disabled: sinRevisar,
      motivo: motivoRevisar(fila),
      onSelect: () => fila && control.revisar(fila),
    },
    {
      id: "valoracion-alternativa",
      label: "Valoración por medio alternativo",
      icon: <ListChecksIcon />,
      disabled: !fila?.puedeValorarAlternativa || sinPermiso,
      motivo: sinPermiso ? SIN_PERMISO : fila && !fila.puedeValorarAlternativa ? MOTIVO_NO_PUEDE_VALORAR : null,
      onSelect: () => fila && control.valorar(fila),
    },
    ...(registro ? accionesRegistro(registro, fila && registro.estudianteDe(fila.pkTactividadEstudiante)) : []),
    {
      id: "publicar-cuestionario",
      label: "Publicar resultado",
      icon: <PaperPlaneTiltIcon />,
      disabled: !fila?.puedePublicar || sinPermiso,
      motivo: sinPermiso ? SIN_PERMISO : fila && !fila.puedePublicar ? MOTIVO_NO_PUEDE_PUBLICAR : null,
      onSelect: () => fila && control.publicar([fila]),
    },
  ]
}
