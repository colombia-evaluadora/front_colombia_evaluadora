import { Link } from "@tanstack/react-router"

import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { Badge } from "@/components/ui/badge"
import { CheckCircleIcon, PencilIcon } from "@/components/ui/icons"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { usePeriodosPiarQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { Ajuste } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import type { Dialogo } from "@/features/gestion-estudiantil/inclusion/piar/components/dialogos/tipos"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"
import { BotonSeccion, EnlaceArchivo, ListaDatos, Par } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"

interface Props {
  ajuste: Ajuste
  indice: number
  piarId: number
  /** Agregar, modificar y quitar: solo en Borrador (fn_piar_validar_ajuste). */
  editaAjuste: boolean
  puedeEditar: boolean
  /** `puede_registrar_seguimiento` del expediente; sin él, el seguimiento sigue a `puedeEditar`. */
  puedeSeguimiento?: boolean
  /** Las acciones se ven pero no responden (sin `puede_modificar` / sin `puede_registrar_seguimiento`). */
  bloqueado?: boolean
  /** `puede_registrar_expediente`: la evidencia directa se registra también en Vigente. */
  evidenciaBloqueada?: boolean
  seguimientoBloqueado?: boolean
  sensible: boolean
  /** AJU.6: PIAR Vigente y permiso de gestión de orientación; el ⋮ ofrece «Modificar ajuste» (crea una versión). */
  versionable?: boolean
  /** FIC.8: el ajuste ya tiene una versión pendiente de acuerdo; no admite otra modificación. */
  pendienteAcuerdo?: boolean
  onDialogo: (d: Dialogo) => void
}

function Evidencias({ ajuste }: { ajuste: Ajuste }) {
  return (ajuste.evidencias ?? []).flatMap((e) =>
    e.archivos.length
      ? e.archivos.map((a) => (
          <span key={a.id}>
            <EnlaceArchivo archivo={a} /> ({formatFecha(e.fecha)})
          </span>
        ))
      : [<span key={e.id}>{e.descripcion} ({formatFecha(e.fecha)})</span>],
  )
}

/** Todos los Períodos de Evaluación, registrados o pendientes (FIC.1). */
function PeriodosSeguimiento({ ajuste, piarId }: { ajuste: Ajuste; piarId: number }) {
  const { data } = usePeriodosPiarQuery(piarId, ajuste.id)
  return (data ?? []).map((p) => (
    <span key={p.fk_tperiodo_evaluacion} className="inline-flex items-center gap-1" title={ajuste.seguimientos.find((s) => s.fk_tperiodo_evaluacion === p.fk_tperiodo_evaluacion)?.avance}>
      {p.nombre}
      {p.tiene_seguimiento ? <CheckCircleIcon className="size-4 text-green" aria-label="registrado" /> : <span className="text-xs text-muted-foreground">pendiente</span>}
    </span>
  ))
}

export function TarjetaAjuste({ ajuste, indice, piarId, editaAjuste, puedeEditar, puedeSeguimiento = puedeEditar, bloqueado = false, evidenciaBloqueada = bloqueado, seguimientoBloqueado = false, sensible, versionable = false, pendienteAcuerdo = false, onDialogo }: Props) {
  // FIC.7: el enlace al escalamiento solo para quien tiene el menú; el backend vuelve a validar.
  const verEscalamiento = useMenuPermission("INCLUSION_ESCALAMIENTO").puedeVer
  return (
    <article className="grid gap-3 rounded-lg border border-border p-4 text-sm">
      <header className="flex flex-wrap items-center gap-2">
        <strong>{ajuste.por_mapear ? `Ajuste ${indice}` : (ajuste.asignatura_nombre ?? "Transversal")}</strong>
        {ajuste.por_mapear ? <Badge variant="soft" color="warning">Por mapear</Badge> : <Badge variant="soft" color="info"><span>{ajuste.tipo_ajuste.nombre}</span></Badge>}
        <span className="text-muted-foreground">· {ajuste.tipo_adaptacion.nombre}</span>
        {pendienteAcuerdo && <Badge variant="soft" color="warning"><span>Versión pendiente de acuerdo</span></Badge>}
        {versionable && (
          <span className="ml-auto flex items-center gap-1">
            <AccionesFila
              modo="menu"
              etiqueta={`Acciones del ajuste ${ajuste.asignatura_nombre ?? indice}`}
              acciones={[{ id: "modificar-version", label: "Modificar ajuste", icon: <PencilIcon />, disabled: pendienteAcuerdo || ajuste.por_mapear, onSelect: () => onDialogo({ tipo: "versionAjuste", ajuste }) }]}
            />
          </span>
        )}
        {editaAjuste && (
          <span className="ml-auto flex items-center gap-1">
            {ajuste.por_mapear && sensible && <BotonSeccion disabled={bloqueado} onClick={() => onDialogo({ tipo: "asignar", ajuste, indice })}>Asignar asignatura</BotonSeccion>}
            {sensible && <BotonQuitar label="Quitar ajuste" disabled={bloqueado} onClick={() => onDialogo({ tipo: "quitarAjuste", ajuste })} />}
            {/* FIC.1: Modificar ajuste va en el ⋮ del ajuste; `bloqueado` sale de `puede_modificar` del expediente (FIC.4). */}
            <AccionesFila
              modo="menu"
              etiqueta={`Acciones del ajuste ${ajuste.asignatura_nombre ?? indice}`}
              acciones={[{ id: "modificar", label: "Modificar ajuste", icon: <PencilIcon />, disabled: bloqueado, onSelect: () => onDialogo({ tipo: "ajuste", ajuste }) }]}
            />
          </span>
        )}
      </header>
      <ListaDatos>
        {ajuste.por_mapear && <Par label="Asignatura">Sin asignar{ajuste.asignatura_origen ? ` (origen: ${ajuste.asignatura_origen})` : ""}</Par>}
        {ajuste.barrera_concreta && <Par label="Barrera concreta">{ajuste.barrera_concreta}</Par>}
        <Par label="Meta de aprendizaje">{ajuste.meta}</Par>
        <Par label="Ajuste">{ajuste.ajuste}</Par>
        {ajuste.recursos && <Par label="Recursos">{ajuste.recursos}</Par>}
        {ajuste.apoyos_requeridos && <Par label="Apoyos requeridos">{ajuste.apoyos_requeridos}</Par>}
        {Boolean(ajuste.adaptaciones_planeadas?.length) && (
          <Par label="Planeado en actividades">
            <ul className="grid gap-1">
              {ajuste.adaptaciones_planeadas?.map((a, i) => (
                <li key={i}>
                  {a.actividad}
                  {a.fecha ? ` (${formatFecha(a.fecha)})` : ""}
                  <span className="block text-xs text-muted-foreground">
                    {[
                      a.aplicacion,
                      a.fecha_aplicacion && formatFecha(a.fecha_aplicacion),
                      a.observacion_aplicacion,
                      a.registrado_por,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    {a.ajuste_usado && <span className="block">Planeado con: {a.ajuste_usado}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </Par>
        )}
        {sensible && (
          <Par label="Evidencia">
            <span className="flex flex-wrap items-center gap-2">
              <Evidencias ajuste={ajuste} />
              {!ajuste.evidencias?.length && !puedeEditar && <span className="text-muted-foreground">Sin evidencia directa</span>}
              {puedeEditar && !ajuste.por_mapear && <BotonSeccion disabled={evidenciaBloqueada} onClick={() => onDialogo({ tipo: "evidencia", ajuste })}>Registrar evidencia</BotonSeccion>}
            </span>
          </Par>
        )}
        {!ajuste.por_mapear && (
          <Par label="Seguimiento">
            <span className="flex flex-wrap items-center gap-2">
              <PeriodosSeguimiento ajuste={ajuste} piarId={piarId} />
              {puedeSeguimiento && <BotonSeccion disabled={seguimientoBloqueado} onClick={() => onDialogo({ tipo: "seguimiento", ajuste })}>Registrar</BotonSeccion>}
            </span>
            {ajuste.seguimientos.some((s) => s.decision || s.resultado) && (
              <ul className="mt-1 grid gap-0.5 text-xs text-muted-foreground">
                {ajuste.seguimientos.map((s) => (
                  <li key={s.id}>
                    {s.periodo_nombre}: {s.resultado ?? "Sin resultado"} · Decisión: {s.decision ?? "sin registrar"}
                    {verEscalamiento && /escalar/i.test(s.decision ?? "") && (
                      <> · <Link className="text-primary hover:underline" to={paths.app.piarEscalamiento.getHref(ajuste.id)}>Ver escalamiento</Link></>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Par>
        )}
      </ListaDatos>
    </article>
  )
}
