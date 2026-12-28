"use no memo"

import { GUARDADO_PENDIENTE_APROBACION } from "@/lib/offline/pending-approval"
import { useQueryClient } from "@tanstack/react-query"
import * as React from "react"
import { createPortal } from "react-dom"

import { queueNotice, useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { pendingStatusOf, useOfflineWritable, useOutboxOps } from "@/lib/offline/outbox/hooks"
import { PendingStatusBadge } from "@/features/offline/components/pending-badge"
import { isOutboxEnabled, OutboxRejectedError, QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import {
  CheckIcon,
  FloppyDiskIcon,
  InfoIcon,
  SpinnerIcon, XIcon } from "@/components/ui/icons"
import { DataTable } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"

import { getErrorMessage } from "@/lib/api-client"
import { useAsistenciaRosterPorBloquesQuery } from "@/features/academic-management/asistencia/api/query/use-asistencia-roster-query"
import { editarAsistencia } from "@/features/academic-management/asistencia/api/mutations/use-asistencia-editar-mutation"
import {
  invalidarAsistencia,
  registrarAsistencia,
} from "@/features/academic-management/asistencia/api/mutations/use-asistencia-registrar-mutation"
import { buildColumnsAsistenciaManual } from "@/features/academic-management/asistencia/components/table/columns-asistencia-manual"
import {
  DialogSolicitarAprobacion,
  type SolicitudAprobacion,
} from "@/features/academic-management/asistencia/components/dialogs/dialog-solicitar-aprobacion"
import { DialogJustificarAusencia } from "@/features/academic-management/asistencia/components/dialogs/dialog-justificar-ausencia"
import { CasillaTodosAsistieron } from "@/features/academic-management/asistencia/components/casilla-todos-asistieron"
import type {
  AsistenciaRegistroManual,
  JustificacionLocal,
  RosterEstudiante,
  TipoAsistencia,
} from "@/features/academic-management/asistencia/api/types/asistencia"
import {
  ASISTIO,
  cambiaRegistro,
  conCambioPendiente,
  LLEGO_TARDE,
  NO_ASISTIO,
  nombreSesion,
  registroAutoritativo,
  registrosPorBloque,
  textoActividades,
  tipoBase,
  type SesionControl,
  type SesionTab,
} from "@/features/academic-management/asistencia/utils/asistencia-manual"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

const NOMBRE_TIPO: Partial<Record<TipoAsistencia, string>> = {
  1: "Asistió",
  2: "No asistió",
  3: "No asistió",
  5: "Llegó tarde",
  6: "Llegó tarde",
}

const fechaCorta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`

export function AsistenciaSesionTabContent({
  sesion,
  fecha,
  controlRef,
  soloLectura = false,
  sinJustificar = false,
  accionesSlot = null,
}: {
  sesion: SesionTab
  fecha: string
  controlRef: React.RefObject<SesionControl | null>
  /** Regla 76: quien no dicta la clase la consulta sin Guardar, sin Todos asistieron ni excusas. */
  soloLectura?: boolean
  /** Consulta desde Seguimiento de la enseñanza: ni siquiera la justificación de la Regla 109. */
  sinJustificar?: boolean
  /** Encabezado de la página: ahí van Cancelar y Guardar. */
  accionesSlot?: HTMLElement | null
}) {
  const { notify } = useNotify()
  const { puedeEditar: puedeEditarMenu } = useMenuPermission("ASISTENCIAS")
  const puedeEditar = puedeEditarMenu && !soloLectura
  const [justificando, setJustificando] = React.useState<RosterEstudiante | null>(null)
  const {
    porBloque: rosterOficial,
    isPending,
    isError,
    error,
    refetch,
  } = useAsistenciaRosterPorBloquesQuery(
    {
      GRUPO: sesion.fkGrupo,
      FECHA: fecha,
      // Sesión formativa: se identifica por actividad, no por asignatura+bloque.
      ...(sesion.esFormativa
        ? { ACTIVIDAD: sesion.fkActividad ?? undefined }
        : { ASIGNATURA: sesion.fkAsignatura }),
    },
    sesion.bloques,
  )
  const rosterPorBloque = React.useMemo(
    () =>
      new Map([...rosterOficial].map(([bloque, rows]) => [bloque, rows.map(conCambioPendiente)])),
    [rosterOficial],
  )
  const periodoCerrado = [...rosterOficial.values()].some((rows) =>
    rows.some((r) => r.periodo_calificable === false),
  )
  // Regla 109: el back dice quién puede justificar sin archivo; en solo lectura es lo único que queda.
  const puedeJustificar =
    !sinJustificar && [...rosterOficial.values()].some((rows) => rows.some((r) => r.puede_justificar))
  const periodoNombre = [...rosterOficial.values()].flat().find((r) => r.periodo_nombre)?.periodo_nombre
  // Lo que el PATCH devolvió pendiente en esta sesión: hoy es la única señal para el badge.
  const [pendientesLocales, setPendientesLocales] = React.useState<Set<number>>(new Set())
  // String estable para no rearmar las columnas en cada render.
  const clavePendientes = [
    ...pendientesLocales,
    ...[...rosterOficial.values()].flatMap((rows) =>
      rows.filter((r) => r.pk_tsolicitud_aprobacion != null).map((r) => r.fk_tmatricula),
    ),
  ].join(",")
  const conPendiente = React.useMemo(
    () => new Set(clavePendientes ? clavePendientes.split(",").map(Number) : []),
    [clavePendientes],
  )
  const queryClient = useQueryClient()
  const [seleccion, setSeleccion] = React.useState<Record<number, TipoAsistencia>>({})
  const [soporte, setSoporte] = React.useState<Record<number, File>>({})
  const [soporteEliminado, setSoporteEliminado] = React.useState<Record<number, boolean>>({})
  const [bloqueTarde, setBloqueTarde] = React.useState<Record<number, number>>({})
  // Regla 109: justificación sin archivo hecha antes de guardar; viaja con el registro.
  const [justificacionLocal, setJustificacionLocal] = React.useState<Record<number, JustificacionLocal>>({})
  // Registrar/corregir se encola sin red solo en el piloto.
  const soloEnLinea = useOfflineWritable()
  // Estado en la outbox de esta sesión (registrar por bloque) y de sus correcciones (por pk).
  const outboxOps = useOutboxOps()
  const pksSesion = new Set(
    [...rosterOficial.values()].flatMap((rows) =>
      rows.map((r) => r.pk_tasistencia).filter((pk) => pk != null),
    ),
  )
  const pendienteSesion = pendingStatusOf(
    outboxOps,
    (k) =>
      (k.startsWith(`asistencia:sesion:${sesion.fkGrupo}:`) && k.includes(`:${fecha}:`)) ||
      (k.startsWith("asistencia:registro:") && pksSesion.has(Number(k.split(":")[2]))),
  )

  // El padrón es igual en todo bloque; el estado guardado sí varía y se reemplaza por fila.
  const primerBloqueRoster = React.useMemo(
    () => rosterPorBloque.get(sesion.bloque) ?? [],
    [rosterPorBloque, sesion.bloque],
  )
  const autoritativos = React.useMemo(() => {
    const mapa = new Map<number, { bloque: number | null; row: RosterEstudiante }>()
    for (const base of primerBloqueRoster) {
      const encontrado = registroAutoritativo(sesion.bloques, rosterPorBloque, base.fk_tmatricula)
      if (encontrado) mapa.set(base.fk_tmatricula, encontrado)
    }
    return mapa
  }, [primerBloqueRoster, rosterPorBloque, sesion.bloques])

  const roster_ = React.useMemo(
    () => primerBloqueRoster.map((base) => autoritativos.get(base.fk_tmatricula)?.row ?? base),
    [primerBloqueRoster, autoritativos],
  )

  const baseline = React.useRef<Record<number, TipoAsistencia>>({})
  const bloqueTardeBaseline = React.useRef<Record<number, number>>({})
  const precargado = React.useRef(false)
  // Sin ediciones locales: si el padrón cambia se precarga lo del servidor.
  const sinEdicionesLocales =
    Object.keys(soporte).length === 0 &&
    Object.keys(soporteEliminado).length === 0 &&
    Object.keys(justificacionLocal).length === 0 &&
    Object.keys(seleccion).length === Object.keys(baseline.current).length &&
    Object.entries(seleccion).every(([fk, tipo]) => baseline.current[Number(fk)] === tipo) &&
    Object.entries(bloqueTarde).every(([fk, b]) => bloqueTardeBaseline.current[Number(fk)] === b)
  // Firma por contenido: `autoritativos` cambia de referencia en cada render.
  const firmaServidor = [...autoritativos]
    .map(([fk, { bloque, row }]) => `${fk}:${row.tipo_asistencia_valor}:${bloque}`)
    .join(",")
  const ultimaFirma = React.useRef(firmaServidor)
  React.useEffect(() => {
    if (isPending) return
    const cambioServidor = ultimaFirma.current !== firmaServidor
    ultimaFirma.current = firmaServidor
    if (precargado.current && !(cambioServidor && sinEdicionesLocales)) return
    const inicialSeleccion: Record<number, TipoAsistencia> = {}
    const inicialBloqueTarde: Record<number, number> = {}
    for (const [fkMatricula, { bloque, row }] of autoritativos) {
      if (row.tipo_asistencia_valor == null) continue
      const base = tipoBase(row.tipo_asistencia_valor)
      inicialSeleccion[fkMatricula] = base
      // Sin bloque real no hay bloque de llegada que preseleccionar.
      if (base === LLEGO_TARDE && bloque !== null) {
        inicialBloqueTarde[fkMatricula] = bloque
      }
    }
    baseline.current = inicialSeleccion
    bloqueTardeBaseline.current = inicialBloqueTarde
    // Regla 36: el suspendido sin marca queda No asistió; se guarda con la sesión.
    const conSancion = { ...inicialSeleccion }
    for (const r of roster_) if (r.sancion) conSancion[r.fk_tmatricula] ??= NO_ASISTIO
    setSeleccion(conSancion)
    setBloqueTarde(inicialBloqueTarde)
    precargado.current = true
  }, [isPending, autoritativos, firmaServidor, sinEdicionesLocales, roster_])
  // Con excusa o justificación no se pide el bloque de llegada (Sección 7).
  function tieneExcusa(row: RosterEstudiante): boolean {
    const fk = row.fk_tmatricula
    if (soporte[fk]) return true
    if (justificacionLocal[fk]) return Boolean(justificacionLocal[fk].justificacion)
    if (soporteEliminado[fk]) return Boolean(row.justificacion)
    return Boolean(row.soporte_nombre || row.justificacion)
  }

  const columns = React.useMemo(
    () =>
      buildColumnsAsistenciaManual({
        seleccion,
        onChange: (fkMatricula, tipo) => setSeleccion((prev) => ({ ...prev, [fkMatricula]: tipo })),
        soporte,
        onSoporteChange: (fkMatricula, archivo) => {
          setSoporte((prev) => {
            if (!archivo) {
              const { [fkMatricula]: _omitido, ...resto } = prev
              return resto
            }
            return { ...prev, [fkMatricula]: archivo }
          })
          if (archivo) {
            setSoporteEliminado((prev) => {
              if (!prev[fkMatricula]) return prev
              const { [fkMatricula]: _omitido, ...resto } = prev
              return resto
            })
            // Soporte y justificación sin archivo son excluyentes: el archivo la reemplaza.
            setJustificacionLocal((prev) => {
              if (!prev[fkMatricula]) return prev
              const { [fkMatricula]: _omitido, ...resto } = prev
              return resto
            })
          }
        },
        soporteEliminado,
        onSoporteEliminar: (fkMatricula) => {
          setSoporte((prev) => {
            const { [fkMatricula]: _omitido, ...resto } = prev
            return resto
          })
          setSoporteEliminado((prev) => ({ ...prev, [fkMatricula]: true }))
        },
        bloques: sesion.bloques.filter((b): b is number => b !== null),
        horasPorBloque: sesion.horasPorBloque,
        bloqueTarde,
        onBloqueTardeChange: (fkMatricula, bloque) =>
          setBloqueTarde((prev) => ({ ...prev, [fkMatricula]: bloque })),
        tieneExcusa,
        conPendiente,
        soloLectura: !puedeEditar,
        puedeJustificar,
        onJustificar: setJustificando,
        justificacionLocal,
        onSoporteRechazado: (mensaje) => notify(mensaje, { variant: "error" }),
      }),
    [
      justificacionLocal,
      puedeEditar,
      puedeJustificar,
      conPendiente,
      fecha,
      sesion.horaInicio,
      sesion.horaFin,
      sesion.bloques,
      sesion.horasPorBloque,
      seleccion,
      soporte,
      soporteEliminado,
      bloqueTarde,
    ],
  )

  const [pageIndex, setPageIndex] = React.useState(0)
  const [pageSize, setPageSize] = React.useState(10)
  const pageCount = Math.max(1, Math.ceil(roster_.length / pageSize))
  const rows = React.useMemo(
    () => roster_.slice(pageIndex * pageSize, pageIndex * pageSize + pageSize),
    [roster_, pageIndex, pageSize],
  )

  function handleSetPageSize(size: number) {
    setPageSize(size)
    setPageIndex(0)
  }

  const { table } = useDataTable({
    columns,
    data: rows,
    pageCount,
    getRowId: (row) => String(row.fk_tmatricula),
    pageIndex,
    pageSize,
    goToPage: setPageIndex,
    setPageSize: handleSetPageSize,
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "asistencia-manual-column-visibility",
  })

  const seleccionLista = React.useMemo(() => {
    const listos = Object.entries(seleccion).filter(([fkMatriculaStr, tipo]) => {
      if (tipo !== LLEGO_TARDE || sesion.bloques.length <= 1) return true
      const row = roster_.find((x) => x.fk_tmatricula === Number(fkMatriculaStr))
      return bloqueTarde[Number(fkMatriculaStr)] != null || (row != null && tieneExcusa(row))
    })
    return Object.fromEntries(listos) as Record<number, TipoAsistencia>
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccion, bloqueTarde, sesion.bloques.length, roster_, soporte, soporteEliminado, justificacionLocal])
  const pendientesPorBloqueTarde =
    Object.keys(seleccion).length - Object.keys(seleccionLista).length
  // Quien no estaba Cursando ese día se ve, pero no se marca ni cuenta.
  const marcables = roster_.filter((r) => !r.solo_lectura)
  const totalEstudiantes = roster_[0]?.total_estudiantes ?? marcables.length
  // La sesión se guarda completa: todos marcados (el back lo exige igual).
  const sinMarcar = marcables.filter((r) => seleccion[r.fk_tmatricula] == null).length
  // Llegó tarde cuenta como asistencia.
  const asistieron = marcables.filter((r) => {
    const tipo = seleccion[r.fk_tmatricula]
    return tipo === ASISTIO || tipo === LLEGO_TARDE
  }).length

  const hayAlgoQueGuardar =
    Object.entries(seleccionLista).some(([fk, tipo]) => tipo !== baseline.current[Number(fk)]) ||
    // Cambiar solo el bloque de llegada también cuenta.
    Object.keys(seleccionLista).some(
      (fk) => bloqueTarde[Number(fk)] !== bloqueTardeBaseline.current[Number(fk)],
    ) ||
    Object.keys(soporte).some((fk) => Number(fk) in seleccionLista) ||
    Object.keys(soporteEliminado).some((fk) => Number(fk) in seleccionLista) ||
    Object.keys(justificacionLocal).some((fk) => Number(fk) in seleccionLista)
  const mostrarGuardar = hayAlgoQueGuardar

  // Cancelar: vuelve a lo guardado sin tocar el servidor.
  function descartarCambios() {
    setSeleccion(baseline.current)
    setBloqueTarde(bloqueTardeBaseline.current)
    setSoporte({})
    setSoporteEliminado({})
    setJustificacionLocal({})
  }

  // Solo completa a quien no tiene marca: no pisa lo que el docente ya tomó.
  function handleMarcarTodoAsistio() {
    setSeleccion((prev) => {
      const next = { ...prev }
      for (const est of marcables) next[est.fk_tmatricula] ??= est.sancion ? NO_ASISTIO : ASISTIO
      return next
    })
  }

  const [guardando, setGuardando] = React.useState(false)
  const [solicitud, setSolicitud] = React.useState<SolicitudAprobacion | null>(null)

  async function guardar(avisarSiNada: boolean, motivo?: string): Promise<boolean> {
    if (!hayAlgoQueGuardar) {
      if (avisarSiNada) {
        notify("Marca la asistencia de al menos un estudiante antes de guardar.", {
          variant: "error",
        })
      }
      return !avisarSiNada
    }
    if (sinMarcar > 0) {
      notify(
        sinMarcar === 1
          ? "Falta marcar la asistencia de 1 estudiante. La sesión se guarda completa."
          : `Falta marcar la asistencia de ${sinMarcar} estudiantes. La sesión se guarda completa.`,
        { variant: "error" },
      )
      return false
    }
    const porBloque = registrosPorBloque(
      sesion.bloques,
      seleccionLista,
      bloqueTarde,
      soporte,
      soporteEliminado,
      rosterPorBloque,
      justificacionLocal,
    )
    const seleccionGuardada = seleccionLista
    setGuardando(true)
    // Regla 75: `registrar` hace upsert sin aprobación, así que lo existente se corrige por PATCH.
    const yaPropuesto = (registro: AsistenciaRegistroManual) =>
      pendientesLocales.has(registro.fkMatricula) &&
      tipoBase(registro.tipoAsistencia) === baseline.current[registro.fkMatricula] &&
      !(registro.fkArchivo instanceof File)
    const nuevos = new Map<number | null, AsistenciaRegistroManual[]>()
    const correcciones: { fkMatricula: number; pk: number; registro: AsistenciaRegistroManual }[] =
      []
    for (const [bloque, registros] of porBloque) {
      for (const registro of registros) {
        const actual = rosterPorBloque
          .get(bloque)
          ?.find((r) => r.fk_tmatricula === registro.fkMatricula)
        // Con justificación va por registrar: el PATCH de corrección no la lleva y el upsert sí.
        if (actual?.pk_tasistencia == null || registro.justificacion !== undefined) {
          // Una captura tardía que ya espera aprobación no se reenvía igual.
          const yaPendiente =
            actual?.pk_tsolicitud_aprobacion != null && !cambiaRegistro(registro, actual, false)
          if (!yaPendiente && !yaPropuesto(registro))
            nuevos.set(bloque, [...(nuevos.get(bloque) ?? []), registro])
        } else if (
          cambiaRegistro(registro, actual, soporteEliminado[registro.fkMatricula] ?? false) &&
          !yaPropuesto(registro)
        ) {
          correcciones.push({
            fkMatricula: registro.fkMatricula,
            pk: actual.pk_tasistencia,
            registro,
          })
        }
      }
    }
    // Regla 77: con el período No calificable se pide el motivo antes de enviar a aprobación.
    if (periodoCerrado && motivo === undefined && (nuevos.size > 0 || correcciones.length > 0)) {
      setGuardando(false)
      setSolicitud(
        correcciones.length > 0
          ? {
              tipo: "correccion",
              fecha: fechaCorta(fecha),
              periodo: periodoNombre,
              cambios: correcciones.map(({ fkMatricula, registro }) => ({
                estudiante: roster_.find((r) => r.fk_tmatricula === fkMatricula)?.estudiante ?? "",
                antes: NOMBRE_TIPO[baseline.current[fkMatricula]] ?? "Sin marca",
                despues: NOMBRE_TIPO[tipoBase(registro.tipoAsistencia)] ?? "",
              })),
            }
          : {
              tipo: "pendiente",
              fecha: fechaCorta(fecha),
              periodo: periodoNombre,
              sesion: `${sesion.grado}${sesion.grupo} · ${nombreSesion(sesion)}`,
            },
      )
      return false
    }
    const encolados: number[] = []
    // Sección 7: actividades que quedaron No asistido, unidas entre las llamadas de la sesión.
    const actividadesMarcadas = new Set<number>()
    // CAS por estudiante (BE-5), solo con la outbox habilitada.
    const conVersiones = isOutboxEnabled()
    const versionDePk = (pk: number) =>
      [...rosterPorBloque.values()].flat().find((x) => x.pk_tasistencia === pk)?.version_registro ??
      null
    try {
      // allSettled: lo que sí se guardó se consolida aunque falle otra llamada.
      const [altas, solicitudes] = await Promise.all([
        Promise.allSettled(
          [...nuevos.entries()].map(async ([bloque, registros]) => {
            // Captura tardía en período cerrado: también queda pendiente (Regla 75).
            const { pendientes, actividades, queued } = await registrarAsistencia({
              GRUPO: sesion.fkGrupo,
              FECHA: fecha,
              REGISTROS: registros,
              ...(motivo && { MOTIVO: motivo }),
              ...(conVersiones && {
                versiones: Object.fromEntries(
                  registros.map((r) => [
                    r.fkMatricula,
                    // "NONE" = el docente vio la sesión sin registro de este estudiante.
                    rosterPorBloque.get(bloque)?.find((x) => x.fk_tmatricula === r.fkMatricula)
                      ?.version_registro ?? "NONE",
                  ]),
                ),
              }),
              ...(sesion.esFormativa
                ? { ACTIVIDAD: sesion.fkActividad ?? undefined }
                : { ASIGNATURA: sesion.fkAsignatura, BLOQUE: bloque }),
            })
            if (queued) encolados.push(...registros.map((r) => r.fkMatricula))
            for (const a of actividades) actividadesMarcadas.add(a)
            return pendientes.length > 0 ? registros.map((r) => r.fkMatricula) : []
          }),
        ),
        Promise.allSettled(
          correcciones.map(async ({ fkMatricula, pk, registro }) => {
            const { pendientes, actividades, queued } = await editarAsistencia({
              pks: [pk],
              ...(conVersiones && { versiones: { [pk]: versionDePk(pk) } }),
              body: {
                TIPO_ASISTENCIA: registro.tipoAsistencia,
                ...(registro.fkArchivo instanceof File && { SOPORTE_ARCHIVO: registro.fkArchivo }),
                ...(soporteEliminado[fkMatricula] && { LIMPIAR_ARCHIVO: true }),
                ...(motivo && { MOTIVO: motivo }),
              },
            })
            if (queued) encolados.push(fkMatricula)
            for (const a of actividades) actividadesMarcadas.add(a)
            return pendientes.length > 0 ? fkMatricula : null
          }),
        ),
      ])
      const fallidos = new Set<number>()
      let errorFallo: unknown = null
      const altasEntradas = [...nuevos.values()]
      altas.forEach((r, i) => {
        if (r.status === "rejected") {
          errorFallo ??= r.reason
          for (const reg of altasEntradas[i]) fallidos.add(reg.fkMatricula)
        }
      })
      solicitudes.forEach((r, i) => {
        if (r.status === "rejected") {
          errorFallo ??= r.reason
          fallidos.add(correcciones[i].fkMatricula)
        }
      })
      const quedaronPendientes = [
        ...altas.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
        ...solicitudes.flatMap((r) =>
          r.status === "fulfilled" && r.value !== null ? [r.value] : [],
        ),
      ]
      if (encolados.length > 0) notify(QUEUED_MESSAGE, { variant: "info" })
      if (quedaronPendientes.length > 0) {
        setPendientesLocales((prev) => new Set([...prev, ...quedaronPendientes]))
        notify(
          GUARDADO_PENDIENTE_APROBACION,
          {
            variant: "info",
          },
        )
      }
      const guardados = Object.fromEntries(
        Object.entries(seleccionGuardada).filter(([fk]) => !fallidos.has(Number(fk))),
      ) as Record<number, TipoAsistencia>
      baseline.current = { ...baseline.current, ...guardados }
      bloqueTardeBaseline.current = {
        ...bloqueTardeBaseline.current,
        ...Object.fromEntries(
          Object.entries(bloqueTarde).filter(([fk]) => Number(fk) in guardados),
        ),
      }
      setSoporte((prev) => {
        const next = { ...prev }
        for (const fk of Object.keys(guardados)) delete next[Number(fk)]
        return next
      })
      setSoporteEliminado((prev) => {
        const next = { ...prev }
        for (const fk of Object.keys(guardados)) delete next[Number(fk)]
        return next
      })
      setJustificacionLocal((prev) => {
        const next = { ...prev }
        for (const fk of Object.keys(guardados)) delete next[Number(fk)]
        return next
      })
      if (fallidos.size > 0) throw errorFallo
      // Guardado directo (ni en la outbox ni a aprobación): el aviso de la Sección 7.
      if (encolados.length === 0 && quedaronPendientes.length === 0) {
        const avisar = avisarSiNada ? notify : queueNotice
        avisar(
          `Asistencia guardada. Se marcó No asistido en ${textoActividades(actividadesMarcadas.size)} del ${fechaCorta(fecha)}.`,
          { variant: "success" },
        )
      }
      return true
    } catch (error) {
      // Sin espacio o fuera de la ventana de 14 días: el mensaje es del encolado.
      notify(
        error instanceof OutboxRejectedError
          ? error.message
          : "Ocurrió un error al guardar la asistencia.",
        {
          variant: "error",
        },
      )
      return false
    } finally {
      // Una sola recarga por guardado, no una por bloque o corrección.
      if (nuevos.size > 0 || correcciones.length > 0) invalidarAsistencia(queryClient)
      setGuardando(false)
    }
  }

  async function handleGuardar() {
    await guardar(true)
  }

  // Sin autoguardado: la página pregunta antes de cambiar de pestaña.
  controlRef.current = { hayCambios: () => hayAlgoQueGuardar, guardar: () => guardar(false) }
  React.useEffect(() => {
    return () => {
      controlRef.current = null
    }
  }, [controlRef])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">
            {sesion.grado}
            {sesion.grupo}
          </span>
          <span className="rounded-sm bg-muted px-1 text-[10px] font-semibold text-muted-foreground">
            {sesion.jornada}
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="font-medium">{nombreSesion(sesion)}</span>
          <PendingStatusBadge status={pendienteSesion} />
        </div>
      </div>

      {periodoCerrado && !soloLectura && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-orange-stroke bg-orange-22 px-4 py-3 text-sm"
        >
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-orange" />
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">{sesion.esFormativa ? "El período ya está cerrado." : "El período ya no es calificable."}</span>{" "}
            Lo que registres o corrijas queda pendiente hasta que el Supervisor de sede lo
            apruebe.
          </p>
        </div>
      )}

      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage={`No hay estudiantes en estado Cursando en ${sesion.grado}${sesion.grupo} · ${nombreSesion(sesion)}.`}
        errorMessage={error ? getErrorMessage(error) : undefined}
        cellClassName="py-2"
      />

      {roster_.length > 0 && (
        <Pagination
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex < pageCount - 1}
          onPageChange={setPageIndex}
          totalCount={roster_.length}
          pageSize={pageSize}
          onPageSizeChange={handleSetPageSize}
        />
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            Asistieron {asistieron} de {totalEstudiantes}
            {sinMarcar > 0 && ` · ${sinMarcar} sin marcar`}
          </span>
          {guardando ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <SpinnerIcon className="size-3 animate-spin" /> Guardando…
            </span>
          ) : (
            !hayAlgoQueGuardar &&
            Object.keys(seleccionLista).length > 0 && (
              <span className="flex items-center gap-1 text-xs text-emerald-600">
                <CheckIcon className="size-3" /> Guardado
              </span>
            )
          )}
          {pendientesPorBloqueTarde > 0 && (
            <span className="text-xs text-muted-foreground">
              {pendientesPorBloqueTarde === 1
                ? "1 estudiante espera el bloque de llegada"
                : `${pendientesPorBloqueTarde} estudiantes esperan el bloque de llegada`}
            </span>
          )}
        </div>
        <DialogSolicitarAprobacion
          solicitud={solicitud}
          enviando={guardando}
          onCancelar={() => setSolicitud(null)}
          onEnviar={async (m) => {
            if (await guardar(true, m)) setSolicitud(null)
          }}
        />
        {justificando &&
          (() => {
            const fk = justificando.fk_tmatricula
            const pks = [...rosterPorBloque.values()]
              .flat()
              .filter(
                (x) =>
                  x.fk_tmatricula === fk &&
                  x.pk_tasistencia != null &&
                  (x.tipo_asistencia_valor === 2 || x.tipo_asistencia_valor === 5),
              )
              .map((x) => x.pk_tasistencia!)
            // Sin registro guardado, o con el estado cambiado en pantalla, se justifica
            // aquí y viaja al guardar la sesión (también dentro de la solicitud de aprobación).
            // Con el soporte guardado quitado en pantalla también: el back no justifica sobre un soporte.
            const local =
              pks.length === 0 || seleccion[fk] !== baseline.current[fk] || Boolean(soporteEliminado[fk])
            const enPantalla = justificacionLocal[fk]
            return (
              <DialogJustificarAusencia
                open
                onOpenChange={(open) => !open && setJustificando(null)}
                estudiante={justificando.estudiante}
                estado={NOMBRE_TIPO[seleccion[fk] ?? justificando.tipo_asistencia_valor]}
                fecha={fecha}
                sesion={`${sesion.grado}${sesion.grupo} · ${nombreSesion(sesion)}`}
                pks={pks}
                justificacion={enPantalla ? enPantalla.justificacion : (justificando.justificacion ?? null)}
                fuente={enPantalla ? enPantalla.fuente : (justificando.fk_tlv_fuente_justificacion ?? null)}
                onJustificada={(mensaje) => notify(mensaje, { variant: "success" })}
                onLocal={
                  local
                    ? (valor) => {
                        setJustificacionLocal((prev) => ({ ...prev, [fk]: valor }))
                        // Justificar reemplaza el soporte: el elegido se descarta y el guardado se quita.
                        if (valor.justificacion) {
                          setSoporte((prev) => {
                            const { [fk]: _omitido, ...resto } = prev
                            return resto
                          })
                          if (justificando.soporte_nombre) {
                            setSoporteEliminado((prev) => ({ ...prev, [fk]: true }))
                          }
                        }
                      }
                    : undefined
                }
              />
            )
          })()}
        {puedeEditar &&
          accionesSlot &&
          createPortal(
            <>
              <CasillaTodosAsistieron
                completa={marcables.length > 0 && sinMarcar === 0}
                disabled={marcables.length === 0 || guardando || soloEnLinea.disabled}
                title={soloEnLinea.tooltip ?? undefined}
                onMarcar={handleMarcarTodoAsistio}
              />
              <Button
                type="button"
                variant="outline"
                color="neutral"
                size="sm"
                disabled={guardando || !mostrarGuardar}
                onClick={descartarCambios}
              >
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              <Button
                type="button"
                color="primary"
                size="sm"
                disabled={guardando || !mostrarGuardar || soloEnLinea.disabled}
                title={soloEnLinea.tooltip ?? undefined}
                aria-busy={guardando}
                onClick={handleGuardar}
              >
                {guardando ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                Guardar
              </Button>
            </>,
            accionesSlot,
          )}
      </div>
    </div>
  )
}
