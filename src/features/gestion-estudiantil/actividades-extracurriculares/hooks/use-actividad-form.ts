"use no memo"

import { useCallback, useMemo, useState } from "react"

import { queueNotice, useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import { codigoDe, useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { useOpcionesCascada } from "@/features/gestion-estudiantil/commons/hooks/use-opciones-cascada"
import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import {
  enfocarPrimerError,
  errorLargo,
  obligatorioSegun,
} from "@/features/gestion-estudiantil/commons/utils/validaciones"
import {
  useCrearActividad,
  useModificarActividad,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/mutations/actividades"
import { useResponsablesQuery } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-actividades-query"
import { usePeriodoAcademicoDeJornada } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-periodo-academico-query"
import { useParametrosServicioSocialQuery } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-servicio-social-query"
import {
  TIPO_SERVICIO_SOCIAL,
  type ActividadDetalle,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { useNavegacionActividades } from "@/features/gestion-estudiantil/actividades-extracurriculares/hooks/use-navegacion-actividades"
import { campoDelError, type CampoConErrorDelBackend } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/errores-actividad"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import {
  dateAFechaIso,
  enteroPositivo,
  fechaIsoADate,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"

export const NOMBRE_MIN = 3
export const NOMBRE_MAX = 100
export const HORARIO_MAX = 150
export const EXTERNO_MAX = 150
export const DESCRIPCION_MAX = 1000
const CAMPO_SUPERVISOR = "El supervisor externo"

export type CampoActividad =
  | "nombre"
  | "tipo"
  | "responsable"
  | "sede"
  | "jornada"
  | "inicio"
  | "fin"
  | "cupo"
  | "grados"
  | "supervisor"
  | "entidad"

/**
 * Estado, validación y envío del formulario de la actividad (G.5.ACT.NUE): crea (sin `actividad`) o modifica.
 * Al modificar, Sede, Jornada, Período y Estado no cambian. El Período Académico no se elige: sale de la
 * Jornada de la sede (la cascada de Informes lo trae por jornada). El Estado (6.1) solo se elige en el alta;
 * después cambia desde el listado o el detalle.
 */
export function useActividadForm(
  actividad?: ActividadDetalle,
  /** El formulario va en un modal: «Cerrar» lo cierra y, al modificar, guardar avisa y lo cierra sin navegar. */
  opciones: { alCerrar?: () => void } = {},
) {
  const edicion = actividad != null
  const { irListado, irActividad } = useNavegacionActividades()
  const { notify } = useNotify()
  const s = useEstadoDialogo()

  const [nombre, setNombre] = useState(actividad?.nombre ?? "")
  // Rechazo del backend que nombra un campo: va en él, no en el banner, mientras no se cambie el formulario.
  const [errorServidor, setErrorServidor] = useState<{ campo: CampoConErrorDelBackend; mensaje: string; valores: string } | null>(null)
  const [tipo, setTipo] = useState(actividad ? String(actividad.fk_tlv_tipo) : "")
  const [sede, setSede] = useState(actividad ? String(actividad.fk_tsede) : "")
  const [jornada, setJornada] = useState(actividad ? String(actividad.fk_tlv_jornada) : "")
  const [responsable, setResponsable] = useState(actividad ? String(actividad.fk_tfuncionario_responsable) : "")
  const [inicio, setInicio] = useState<Date | undefined>(fechaIsoADate(actividad?.fecha_inicio))
  const [fin, setFin] = useState<Date | undefined>(fechaIsoADate(actividad?.fecha_fin))
  const [horario, setHorario] = useState(actividad?.horario ?? "")
  const [cupo, setCupo] = useState(actividad?.cupo != null ? String(actividad.cupo) : "")
  const [grados, setGrados] = useState<number[]>(actividad?.grados.map((g) => g.pk) ?? [])
  const [registraAsistencia, setRegistraAsistencia] = useState(actividad?.registra_asistencia ?? false)
  const [entidad, setEntidad] = useState(actividad?.entidad_externa ?? "")
  const [supervisor, setSupervisor] = useState(actividad?.supervisor_externo ?? "")
  const [descripcion, setDescripcion] = useState(actividad?.descripcion ?? "")
  const [estado, setEstado] = useState("ACTIVA")

  // «Guardar sin cambios = deshabilitado» (CLAUDE.md §13): lo actual contra lo que se abrió (vacío al crear,
  // lo guardado al modificar). Las fechas van como texto para que la comparación no dependa de la hora.
  const valores = {
    nombre,
    tipo,
    sede,
    jornada,
    responsable,
    inicio: inicio ? dateAFechaIso(inicio) : "",
    fin: fin ? dateAFechaIso(fin) : "",
    horario,
    cupo,
    grados,
    registraAsistencia,
    entidad,
    supervisor,
    descripcion,
    estado,
  }
  const [inicial] = useState(() => JSON.stringify(valores))
  const actual = JSON.stringify(valores)
  const hayCambios = actual !== inicial
  /** Cancelar: vuelve a como se abrió. */
  const deshacer = () => {
    const v = JSON.parse(inicial) as typeof valores
    setNombre(v.nombre)
    setErrorServidor(null)
    setTipo(v.tipo)
    setSede(v.sede)
    setJornada(v.jornada)
    setResponsable(v.responsable)
    setInicio(fechaIsoADate(v.inicio || undefined))
    setFin(fechaIsoADate(v.fin || undefined))
    setHorario(v.horario)
    setCupo(v.cupo)
    setGrados(v.grados)
    setRegistraAsistencia(v.registraAsistencia)
    setEntidad(v.entidad)
    setSupervisor(v.supervisor)
    setDescripcion(v.descripcion)
    setEstado(v.estado)
    s.setIntento(false)
    s.setError(null)
  }

  const tipos = useCatalogo("TIPO_ACTIVIDAD_EXTRA")
  const esServicioSocial = codigoDe(tipos, tipo) === TIPO_SERVICIO_SOCIAL
  const cascada = useOpcionesCascada(sede, jornada)
  const periodo = usePeriodoAcademicoDeJornada(sede, jornada)
  const parametros = useParametrosServicioSocialQuery(esServicioSocial).data
  const responsables = useResponsablesQuery(sede ? Number(sede) : null, jornada ? Number(jornada) : null).data

  const tipoOpciones = useMemo<Opcion[]>(() => tipos.map((t) => ({ value: t.value, label: t.label })), [tipos])

  const responsableOpciones = useMemo<Opcion[]>(() => {
    const lista = (responsables ?? []).map((r) => ({ value: String(r.id), label: r.nombre }))
    // Al modificar, el responsable vigente aparece aunque la lista aún no haya cargado.
    if (
      actividad &&
      responsable === String(actividad.fk_tfuncionario_responsable) &&
      !lista.some((o) => o.value === responsable)
    )
      lista.push({ value: responsable, label: actividad.responsable_nombre })
    return lista
  }, [responsables, actividad, responsable])

  const gradosPermitidos = useCallback(
    (lista: Opcion[]) => {
      if (!esServicioSocial || !parametros) return lista
      // Los grados del servicio social vienen por VALOR del catálogo GRADOS; el grado de la sede, por su código.
      const permitidos = new Set(parametros.grados.map((g) => g.valor))
      return lista.filter((g) => permitidos.has(cascada.gradoCodigos.get(g.value) ?? ""))
    },
    [esServicioSocial, parametros, cascada.gradoCodigos],
  )

  const gradoOpciones = useMemo<Opcion[]>(() => {
    const base = new Map(gradosPermitidos(cascada.gradoOpciones).map((g) => [g.value, g]))
    // Los grados ya guardados se conservan en la lista aunque la cascada sea de otro año o el filtro no los ofrezca.
    for (const g of actividad?.grados ?? [])
      if (!base.has(String(g.pk))) base.set(String(g.pk), { value: String(g.pk), label: g.nombre })
    return [...base.values()]
  }, [cascada.gradoOpciones, actividad, gradosPermitidos])

  const elegirSede = useCallback((v: string) => {
    setSede(v)
    setJornada("")
    setResponsable("")
    setGrados([])
  }, [])
  const elegirJornada = useCallback((v: string) => {
    setJornada(v)
    setResponsable("")
    setGrados([])
  }, [])
  const elegirTipo = useCallback(
    (v: string) => {
      setTipo(v)
      if (codigoDe(tipos, v) === TIPO_SERVICIO_SOCIAL) {
        setRegistraAsistencia(true)
        // Quita los grados que el servicio social no admite.
        if (parametros) {
          const permitidos = new Set(parametros.grados.map((g) => g.valor))
          const validos = new Set(
            cascada.gradoOpciones.filter((g) => permitidos.has(cascada.gradoCodigos.get(g.value) ?? "")).map((g) => Number(g.value)),
          )
          setGrados((gs) => gs.filter((g) => validos.has(g)))
        }
      } else {
        setEntidad("")
        setSupervisor("")
      }
    },
    [tipos, parametros, cascada.gradoOpciones, cascada.gradoCodigos],
  )

  const errores: Partial<Record<CampoActividad, string>> = {}
  const eNombre = errorLargo(nombre, NOMBRE_MIN, NOMBRE_MAX, "El nombre")
  if (eNombre) errores.nombre = eNombre
  if (!tipo) errores.tipo = "El tipo de actividad es obligatorio."
  if (!sede) errores.sede = "La sede es obligatoria."
  if (!jornada) errores.jornada = "La jornada es obligatoria."
  else if (!edicion && periodo.id == null) errores.jornada = "La jornada no tiene un período académico vigente."
  if (!responsable) errores.responsable = "El responsable es obligatorio."
  if (!inicio) errores.inicio = "La fecha de inicio es obligatoria."
  if (!fin) errores.fin = "La fecha de fin es obligatoria."
  else if (inicio && fin <= inicio) errores.fin = "La fecha de fin debe ser posterior a la fecha de inicio."
  if (cupo.trim() && enteroPositivo(cupo) == null) errores.cupo = "El cupo debe ser un número entero mayor o igual a 1."
  if (grados.length === 0) errores.grados = "Elija al menos un grado."
  if (entidad.trim() && !supervisor.trim())
    errores.supervisor = `${CAMPO_SUPERVISOR} ${obligatorioSegun(CAMPO_SUPERVISOR)} si hay entidad externa.`
  const error = (c: CampoActividad) =>
    errorServidor?.campo === c && errorServidor.valores === actual ? errorServidor.mensaje : s.intento ? errores[c] : undefined

  const alFallar = (e: Error) => {
    const mensaje = getErrorMessage(e)
    const campo = campoDelError(mensaje)
    if (campo) {
      setErrorServidor({ campo, mensaje, valores: actual })
      enfocarPrimerError()
    } else s.setError(e)
  }

  const alExito = ({ id, queued }: { id: number; queued?: boolean }) => {
    // Sin conexión: quedó en la cola; una actividad nueva todavía no tiene id, se vuelve al listado.
    if (queued) {
      queueNotice(QUEUED_MESSAGE, { variant: "success" })
      return actividad ? irActividad(actividad.id) : irListado()
    }
    if (edicion && opciones.alCerrar) {
      notify("Actividad actualizada.", { variant: "success" })
      return opciones.alCerrar()
    }
    queueNotice(edicion ? "Actividad actualizada." : "Actividad creada.", { variant: "success" })
    irActividad(id)
  }
  const crear = useCrearActividad({ mutationConfig: { onSuccess: alExito, onError: alFallar } })
  const modificar = useModificarActividad({
    mutationConfig: { onSuccess: alExito, onError: alFallar },
  })

  const guardar = () => {
    s.setIntento(true)
    s.setError(null)
    setErrorServidor(null)
    if (Object.keys(errores).length > 0) {
      enfocarPrimerError()
      return
    }
    const comun = {
      NOMBRE: nombre,
      FK_TIPO: Number(tipo),
      DESCRIPCION: descripcion.trim() || null,
      FK_RESPONSABLE: Number(responsable),
      FECHA_INICIO: dateAFechaIso(inicio!),
      FECHA_FIN: dateAFechaIso(fin!),
      HORARIO: horario.trim() || null,
      GRADOS: grados,
      CUPO: enteroPositivo(cupo),
      ENTIDAD_EXTERNA: esServicioSocial ? entidad.trim() || null : null,
      SUPERVISOR_EXTERNO: esServicioSocial && entidad.trim() ? supervisor.trim() : null,
      REGISTRA_ASISTENCIA: esServicioSocial ? true : registraAsistencia,
    }
    if (actividad) modificar.mutate({ id: actividad.id, ...comun })
    else
      crear.mutate({
        ...comun,
        FK_SEDE: Number(sede),
        FK_JORNADA: Number(jornada),
        FK_PERIODO: periodo.id!,
        ESTA_ACTIVA: estado === "ACTIVA",
      })
  }

  const volver = () => (opciones.alCerrar ? opciones.alCerrar() : actividad ? irActividad(actividad.id) : irListado())

  return {
    edicion,
    titulo: edicion ? "Modificar actividad" : "Nueva actividad",
    nombre,
    setNombre,
    tipo,
    elegirTipo,
    tipoOpciones,
    sede,
    elegirSede,
    sedeOpciones: cascada.sedeOpciones,
    jornada,
    elegirJornada,
    jornadaOpciones: cascada.jornadaOpciones,
    // Al modificar, Sede y Jornada no cambian: se muestran con candado.
    sedeNombre: actividad?.sede_nombre ?? "",
    jornadaNombre: actividad?.jornada_nombre ?? "",
    periodoNombre: edicion ? actividad.periodo_nombre : periodo.nombre,
    responsable,
    setResponsable,
    responsableOpciones,
    inicio,
    setInicio,
    fin,
    setFin,
    horario,
    setHorario,
    cupo,
    setCupo,
    grados,
    setGrados,
    gradoOpciones,
    registraAsistencia: esServicioSocial ? true : registraAsistencia,
    setRegistraAsistencia,
    esServicioSocial,
    entidad,
    setEntidad,
    supervisor,
    setSupervisor,
    descripcion,
    setDescripcion,
    estado,
    setEstado,
    error,
    errorBackend: s.error,
    pending: crear.isPending || modificar.isPending,
    guardar,
    volver,
    hayCambios,
    deshacer,
  }
}

export type ActividadForm = ReturnType<typeof useActividadForm>
