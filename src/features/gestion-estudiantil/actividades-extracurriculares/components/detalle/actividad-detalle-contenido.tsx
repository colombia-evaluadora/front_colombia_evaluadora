import { useCallback, useState } from "react"

import { TableScreenBody } from "@/components/layout/table-screen"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CalendarPlusIcon, PersonAddIcon, WarningIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TablePaginationProvider } from "@/hooks/use-table-pagination"

import { useSedesGeQuery } from "@/features/gestion-estudiantil/commons/api/use-opciones-ge"
import { DialogReconocerParticipante } from "@/features/gestion-estudiantil/reconocimientos/components/dialogos/dialog-reconocimiento-form"
import {
  TIPO_SERVICIO_SOCIAL,
  type ActividadDetalle,
  type ParticipanteRow,
  type SesionRow,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { DialogoAnularSesion } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-anular-sesion"
import { DialogoEstadoActividad } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-estado-actividad"
import { DialogoInscribir } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-inscribir"
import { DialogoCorregirSesion, DialogoNuevaSesion } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-nueva-sesion"
import { DialogoRetirar } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-retirar"
import { DialogoVerSesion } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-ver-sesion"
import {
  EncabezadoActividad,
  type PestanaActividad,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/components/detalle/encabezado-actividad"
import { ResumenActividad } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/detalle/resumen-actividad"
import { TabParticipantes } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/detalle/tab-participantes"
import { TabSesiones } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/detalle/tab-sesiones"
import { motivoSinInscripcion } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"
import { useNavegacionActividades } from "@/features/gestion-estudiantil/actividades-extracurriculares/hooks/use-navegacion-actividades"

type Dialogo =
  | { tipo: "inscribir" | "sesion" | "estado" }
  | { tipo: "retirar" | "reconocer"; participante: ParticipanteRow }
  | { tipo: "ver-sesion" | "corregir-sesion"; id: number }
  | { tipo: "anular-sesion"; sesion: SesionRow }

/** Detalle de la actividad (G.5.ACT.DET.1): cabecera, resumen y las pestañas Participantes y Sesiones. */
export function ActividadDetalleContenido({ actividad }: { actividad: ActividadDetalle }) {
  const [pestana, setPestana] = useState<PestanaActividad>("participantes")
  const { irListado, irEditar } = useNavegacionActividades()
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const cerrar = useCallback(() => setDialogo(null), [])
  const onRetirar = useCallback((participante: ParticipanteRow) => setDialogo({ tipo: "retirar", participante }), [])
  const onReconocer = useCallback((participante: ParticipanteRow) => setDialogo({ tipo: "reconocer", participante }), [])
  const sedes = useSedesGeQuery()
  const establecimiento = sedes.data?.find((s) => s.id === actividad.fk_tsede)?.establecimientoId ?? null
  const onVerSesion = useCallback((id: number) => setDialogo({ tipo: "ver-sesion", id }), [])
  const onCorregirSesion = useCallback((id: number) => setDialogo({ tipo: "corregir-sesion", id }), [])
  const onAnularSesion = useCallback((sesion: SesionRow) => setDialogo({ tipo: "anular-sesion", sesion }), [])
  // Sesiones solo existe si la actividad registra asistencia.
  const activa: PestanaActividad = pestana === "sesiones" && actividad.registra_asistencia ? "sesiones" : "participantes"
  // Cupo completo o actividad terminada: se avisa en la pantalla y no se deja abrir el modal (solo en una activa).
  const sinInscripcion = actividad.esta_activa ? motivoSinInscripcion(actividad) : null

  return (
    <>
      <EncabezadoActividad
        actividad={actividad}
        onVolver={() => irListado()}
        onModificar={() => irEditar(actividad.id)}
        onEstado={() => setDialogo({ tipo: "estado" })}
      />
      <TableScreenBody>
        <div className="flex flex-col gap-4 pb-6">
          <ResumenActividad actividad={actividad} />
          <Tabs value={activa} onValueChange={(v) => setPestana(v as PestanaActividad)}>
            <TabsList aria-label="Secciones de la actividad">
              <TabsTrigger value="participantes">Participantes</TabsTrigger>
              {actividad.registra_asistencia && <TabsTrigger value="sesiones">Sesiones</TabsTrigger>}
            </TabsList>
          </Tabs>
          {/* Una paginación por pestaña. */}
          <TablePaginationProvider key={activa}>
            {activa === "participantes" ? (
              <>
              {sinInscripcion && (
                <Alert variant="warning" className="mb-3">
                  <WarningIcon />
                  <AlertDescription>{sinInscripcion.aviso}</AlertDescription>
                </Alert>
              )}
              <TabParticipantes
                actividadId={actividad.id}
                puedeRetirar={actividad.puede_retirar}
                onRetirar={onRetirar}
                onReconocer={onReconocer}
                acciones={
                  // Deshabilitado, el botón no recibe el mouse: el tooltip con el motivo va en un span que lo envuelve.
                  <Tooltip>
                    <TooltipTrigger render={<span tabIndex={sinInscripcion ? 0 : -1} />}>
                      <Button
                        size="sm"
                        type="button"
                        disabled={!actividad.puede_inscribir || sinInscripcion != null}
                        onClick={() => setDialogo({ tipo: "inscribir" })}
                      >
                        <PersonAddIcon data-icon="inline-start" />
                        Inscribir estudiante
                      </Button>
                    </TooltipTrigger>
                    {sinInscripcion && <TooltipContent>{sinInscripcion.corto}</TooltipContent>}
                  </Tooltip>
                }
              />
              </>
            ) : (
              <TabSesiones
                actividadId={actividad.id}
                conSoporte={Boolean(actividad.entidad_externa)}
                onVer={onVerSesion}
                onCorregir={onCorregirSesion}
                onAnular={onAnularSesion}
                acciones={
                  <Button size="sm" type="button" disabled={!actividad.puede_registrar_sesion} onClick={() => setDialogo({ tipo: "sesion" })}>
                    <CalendarPlusIcon data-icon="inline-start" />
                    Nueva sesión
                  </Button>
                }
              />
            )}
          </TablePaginationProvider>
        </div>
      </TableScreenBody>
      {dialogo?.tipo === "inscribir" && <DialogoInscribir actividad={actividad} onClose={cerrar} />}
      {dialogo?.tipo === "sesion" && (
        <DialogoNuevaSesion
          actividad={actividad}
          servicioSocial={actividad.tipo_valor === TIPO_SERVICIO_SOCIAL}
          onClose={cerrar}
        />
      )}
      {dialogo?.tipo === "corregir-sesion" && (
        <DialogoCorregirSesion
          actividad={actividad}
          servicioSocial={actividad.tipo_valor === TIPO_SERVICIO_SOCIAL}
          sesionId={dialogo.id}
          onClose={cerrar}
        />
      )}
      {dialogo?.tipo === "anular-sesion" && (
        <DialogoAnularSesion
          actividadNombre={actividad.nombre}
          servicioSocial={actividad.tipo_valor === TIPO_SERVICIO_SOCIAL}
          sesion={dialogo.sesion}
          onClose={cerrar}
        />
      )}
      {dialogo?.tipo === "estado" && (
        <DialogoEstadoActividad
          actividad={{ ...actividad, grados_texto: actividad.grados.map((g) => g.nombre).join(", ") }}
          onClose={cerrar}
        />
      )}
      {dialogo?.tipo === "retirar" && (
        <DialogoRetirar actividadNombre={actividad.nombre} participante={dialogo.participante} onClose={cerrar} />
      )}
      {dialogo?.tipo === "reconocer" && (
        <DialogReconocerParticipante
          establecimiento={establecimiento}
          matricula={dialogo.participante.fk_tmatricula}
          estudianteNombre={dialogo.participante.estudiante_nombre}
          actividad={{ id: actividad.id, nombre: actividad.nombre }}
          onClose={cerrar}
        />
      )}
      {dialogo?.tipo === "ver-sesion" &&<DialogoVerSesion sesionId={dialogo.id} onClose={cerrar} />}
    </>
  )
}
