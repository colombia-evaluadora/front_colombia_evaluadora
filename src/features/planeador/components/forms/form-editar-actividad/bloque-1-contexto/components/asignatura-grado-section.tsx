import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { quitadosConAdaptacion, sinEstudiantesEnAdaptaciones } from "@/features/planeador/lib/adaptacion-estudiantes"
import { BotonSeguimientoAdaptaciones } from "@/features/planeador/components/boton-seguimiento-adaptaciones"
import { type ReactNode, useMemo, useState } from "react"
import { mensajeQuitarEstudianteConRegistro } from "@/features/planeador/lib/actividad-guardado"
import { DialogoAviso } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/dialogo-aviso"
import { useSelector } from "@tanstack/react-form"
import { useQueries } from "@tanstack/react-query"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import {
  concordancia,
  conArticulo,
  conDemostrativo,
  deConArticulo,
  conIndefinido,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import type { ActividadTab } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { useCambioGrupos } from "@/features/planeador/components/forms/form-editar-actividad/bloque-1-contexto/hooks/use-cambio-grupos"
import { useAutocompletarContexto } from "@/features/planeador/components/forms/form-editar-actividad/bloque-1-contexto/hooks/use-autocompletar-contexto"
import {

  grupoLabel,
  opcionesEstudiantesRecuperacion,
  seleccionEstudiantes,
  unirConY,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-1-contexto/lib/contexto-actividad"
import { useDocenteGruposQuery } from "@/features/planeador/api/query/use-docente-grupos-query"
import { useGradoGruposQuery } from "@/features/planeador/api/query/use-grado-grupos-query"
import { useDocenteGradoAsignaturaQuery } from "@/features/planeador/api/query/use-docente-grado-asignatura-query"
import { matriculasGrupoQueryOptions } from "@/features/planeador/api/query/use-actividad-matriculas-grupo-query"
import { useRecuperacionConfigQuery } from "@/features/planeador/api/query/use-configuracion-actividad-query"
import {
  useStudyPlanSubjectLabel,
} from "@/features/establishment/academic-period/api/query/use-study-plan-subject-label"
import { AvisoCerrable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/aviso-cerrable"
import { EsqueletoCampos } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/esqueleto-campos"
import {
  EstudiantesActividadSelector,
  type OpcionEstudiante,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/components/estudiantes-actividad-selector"
import {
  GruposSelector,
  type OpcionGrupo,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/components/grupos-selector"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import {
  useErrorObligatorio,
  ERROR_OBLIGATORIO,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"

/**
 * Bloque 1 · Contexto académico y estudiantes.
 *
 * - **Grado/Grupo:** multiselección al crear (Regla 112: cada grupo extra viaja como réplica en
 *   `FK_TGRUPOS_REPLICAS`); único al modificar (Regla 37) y en una recuperación (Refuerzo, Nivelación
 *   y Habilitación no se replican). Cambiar los grupos limpia lo que depende de ellos (FRM.5).
 * - **Estudiantes:** según la modalidad de recuperación salen del padrón de los grupos, de los candidatos
 *   de Nivelación de período o Habilitación (FRM.3 y FRM.4) o del roster de la actividad original del
 *   Refuerzo (FRM.2). Ninguna recuperación preselecciona estudiantes salvo el Refuerzo (Reglas 65 y 88).
 */
export function AsignaturaGradoSection({
  form,
  bloqueadoPorRecuperacion,
  soloLectura = false,
  unidadBloqueada = false,
  esNueva = false,
  unidadSlot,
  tab,
  onDependientesLimpiadas,
}: {
  form: FormActividad
  /** Refuerzo con original elegida: Grado/Grupo, Asignatura y Unidad heredados (`useRecuperacionBloqueaCampos`). */
  bloqueadoPorRecuperacion: boolean
  soloLectura?: boolean
  /** `true` en el alta desde una Unidad: Grado/Grupo y Asignatura quedan deshabilitados. */
  unidadBloqueada?: boolean
  /** Regla 37: tras guardar, Grado/Grupo y Asignatura no cambian. */
  esNueva?: boolean
  unidadSlot?: ReactNode
  /** Pestaña activa (`?rotulo=`): acota Grado/Grupo y Asignatura a `tab.pares`. */
  tab?: ActividadTab
  /** Se limpió lo que dependía del grupo; el Bloque 2 avisa de las evidencias. */
  onDependientesLimpiadas?: () => void
}) {
  const { data: docenteGrupos = [], isPending: isPendingDocenteGrupos } = useDocenteGruposQuery()
  const { data: docenteGradoAsignatura = [], isPending: isPendingGradoAsignatura } = useDocenteGradoAsignaturaQuery()

  const esRecuperacion = useSelector(form.store, (state) => state.values.esRecuperacion)
  const recuperacionDestino = useSelector(form.store, (state) => state.values.recuperacionDestino)
  const periodoNivelarId = useSelector(form.store, (state) => state.values.recuperacionPeriodoNivelarId)
  const actividadOriginalId = useSelector(form.store, (state) => state.values.recuperacionActividadId)

  const gradoId = useSelector(form.store, (state) => state.values.gradoId)
  const grupoId = useSelector(form.store, (state) => state.values.grupoId)
  const gruposReplicasIds = useSelector(form.store, (state) => state.values.gruposReplicasIds)
  // El id guardado puede no estar en el catálogo del docente: los labels del detalle sirven de respaldo.
  const grado = useSelector(form.store, (state) => state.values.grado)
  const grupo = useSelector(form.store, (state) => state.values.grupo)
  const asignatura = useSelector(form.store, (state) => state.values.asignatura)
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId)
  const matriculasIds = useSelector(form.store, (state) => state.values.matriculasIds)
  const asignarTodoElGrupo = useSelector(form.store, (state) => state.values.asignarTodoElGrupo)
  const hasGradoGrupo = gradoId != null && grupoId != null
  const hasGradoAsignatura = hasGradoGrupo && asignaturaId != null

  // La unidad puede ser de un grado fuera de `docentes/grupos`; se espera a que cargue
  // antes de decidir que no hay match y caer al fallback.
  const necesitaFallbackGrupo =
    gradoId != null && grupoId == null && !isPendingDocenteGrupos && !docenteGrupos.some((g) => g.gradoId === gradoId)
  const { data: gradoGrupos = [] } = useGradoGruposQuery(necesitaFallbackGrupo ? gradoId : undefined)

  // Rótulo real (Regla 13): nunca "actividad" fijo.
  const rotulos = useRotulos()

  const subjectLabel = useStudyPlanSubjectLabel(gradoId, false)

  // Regla 112: una recuperación se queda en un solo grupo.
  const gruposElegidos = useMemo(
    () => (grupoId != null ? [grupoId, ...(esRecuperacion ? [] : (gruposReplicasIds ?? []))] : []),
    [grupoId, gruposReplicasIds, esRecuperacion],
  )
  const multiGrupo = gruposElegidos.length > 1

  // Padrón de cada grupo elegido (solo fuera de recuperación: ahí mandan los candidatos de la modalidad).
  const padrones = useQueries({
    queries: gruposElegidos.map((g) => ({
      ...matriculasGrupoQueryOptions(g),
      enabled: hasGradoAsignatura && !esRecuperacion,
    })),
  })
  const isPendingPadron = hasGradoAsignatura && !esRecuperacion && padrones.some((q) => q.isPending)

  // `RECUPERAR=S` en recuperación (candidatos, origen del Refuerzo); `N` fuera de ella, solo por el PIAR (Regla 50).
  const { data: configRecuperacion, isPending: isPendingConfig } = useRecuperacionConfigQuery(
    {
      grupoId,
      asignaturaId,
      periodoNivelarId: recuperacionDestino === "PERIODO" ? periodoNivelarId : undefined,
      actividadRecuperarId: recuperacionDestino === "ACTIVIDAD" ? actividadOriginalId : undefined,
      recuperar: esRecuperacion,
    },
    hasGradoAsignatura,
  )

  useAutocompletarContexto(
    form,
    { gradoId, grupoId, asignaturaId, grado, asignatura },
    docenteGrupos,
    gradoGrupos,
    docenteGradoAsignatura,
  )

  const asignaturas = docenteGradoAsignatura.filter((par) => par.gradoId === gradoId)

  // Se filtra por `tab.pares`: un grado puede repartir asignaturas en dos pestañas.
  const tienePar = (gradoIdPar: number | undefined, asignaturaIdPar: number | undefined) =>
    !tab ||
    tab.pares.some((p) => p.gradoId === gradoIdPar && (p.asignaturaId == null || p.asignaturaId === asignaturaIdPar))

  const opcionesGrupo = useMemo<OpcionGrupo[]>(
    () =>
      docenteGrupos
        // `unidadBloqueada` acota a los grupos del grado de la unidad; `tab` compone con él.
        .filter((g) => !unidadBloqueada || gradoId == null || g.gradoId === gradoId)
        .filter((g) => !tab || tab.gradoIds.includes(g.gradoId))
        .map((g) => ({ grupoId: g.grupoId, gradoId: g.gradoId, etiqueta: `${g.gradoNombre}/${grupoLabel(g)}` })),
    [docenteGrupos, unidadBloqueada, gradoId, tab],
  )
  const asignaturasVisibles = asignaturas.filter((a) => tienePar(a.gradoId, a.asignaturaId))

  const grupoInvalido = useErrorObligatorio(form, grupoId == null)
  const asignaturaInvalida = useErrorObligatorio(form, asignaturaId == null)

  const { avisoLimpieza, cambiarGrupos } = useCambioGrupos(form, docenteGrupos, onDependientesLimpiadas, unidadBloqueada)

  // ----- Estudiantes -----
  const modoRecuperacion = esRecuperacion ? recuperacionDestino : ""
  const idPrincipalPadron = gruposElegidos.indexOf(grupoId ?? -1)
  const padronPrincipal = padrones[idPrincipalPadron]?.data

  const opciones = useMemo<OpcionEstudiante[]>(() => {
    if (!hasGradoAsignatura) return []
    if (esRecuperacion) return opcionesEstudiantesRecuperacion(modoRecuperacion, configRecuperacion)
    const etiquetaGrupo = new Map(opcionesGrupo.map((o) => [o.grupoId, o.etiqueta.split("/").pop() ?? o.etiqueta]))
    return padrones.flatMap((q) =>
      (q.data ?? []).map((m) => ({
        id: m.id,
        nombre: m.nombre,
        grupoId: m.grupoId,
        grupo: etiquetaGrupo.get(m.grupoId),
      })),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `padrones` cambia de referencia en cada render; sus datos entran por `padronPrincipal` y `isPendingPadron`.
  }, [hasGradoAsignatura, esRecuperacion, modoRecuperacion, configRecuperacion, padronPrincipal, isPendingPadron, gruposElegidos, grupoId, opcionesGrupo])

  const idsPrincipal = useMemo(() => (padronPrincipal ?? []).map((m) => m.id), [padronPrincipal])
  // Regla 112: cada réplica lleva los de su grupo, menos los que el docente quite.
  const matriculasReplicasIds = useSelector(form.store, (state) => state.values.matriculasReplicasIds)
  const idsReplicas = multiGrupo ? opciones.filter((o) => o.grupoId !== grupoId).map((o) => o.id) : []
  const seleccionados = esRecuperacion
    ? matriculasIds
    : [...(asignarTodoElGrupo ? idsPrincipal : matriculasIds), ...(matriculasReplicasIds ?? idsReplicas)]

  const conRegistroAplicacion = useSelector(form.store, (state) => state.values.matriculasConRegistroAplicacion)
  const [avisoRegistro, setAvisoRegistro] = useState<string | null>(null)
  // Cambios de [Área] que limpiaron campos (su `key` vuelve a mostrar el aviso).
  const [avisoArea, setAvisoArea] = useState(0)
  // Regla 48: la selección pedida espera la confirmación si deja fuera a alguien con adaptaciones.
  const adaptaciones = useSelector(form.store, (state) => state.values.adaptaciones)
  const [porConfirmar, setPorConfirmar] = useState<{ ids: number[]; quitados: number[] } | null>(null)

  function cambiarEstudiantes(pedidos: number[]) {
    const protegidos = (conRegistroAplicacion ?? []).filter(
      (e) => seleccionados.includes(e.matriculaId) && !pedidos.includes(e.matriculaId),
    )
    const ids = [...pedidos, ...protegidos.map((e) => e.matriculaId)]
    if (protegidos.length > 0) {
      setAvisoRegistro(
        mensajeQuitarEstudianteConRegistro({ matriculasIds: pedidos, asignarTodoElGrupo: false }, protegidos, rotulos.actividad),
      )
    }
    const quitados = quitadosConAdaptacion(adaptaciones, seleccionados, ids)
    if (quitados.length > 0) {
      setPorConfirmar({ ids, quitados })
      return
    }
    aplicarSeleccion(ids)
  }

  function confirmarQuitar() {
    if (!porConfirmar) return
    form.setFieldValue("adaptaciones", sinEstudiantesEnAdaptaciones(adaptaciones, porConfirmar.quitados))
    aplicarSeleccion(porConfirmar.ids)
    setPorConfirmar(null)
  }

  function aplicarSeleccion(ids: number[]) {
    const { matriculasIds: nuevos, asignarTodoElGrupo: todo } = seleccionEstudiantes(ids, esRecuperacion, idsPrincipal)
    form.setFieldValue("matriculasIds", nuevos)
    form.setFieldValue("asignarTodoElGrupo", todo)
    const enReplicas = idsReplicas.filter((id) => ids.includes(id))
    form.setFieldValue("matriculasReplicasIds", enReplicas.length === idsReplicas.length ? undefined : enReplicas)
  }

  // Mismo criterio que `faltanEstudiantes`: «Ningún estudiante» con un grupo que sí los tiene.
  const grupoTieneEstudiantes = esRecuperacion ? opciones.length > 0 : idsPrincipal.length > 0
  const estudiantesInvalido = useErrorObligatorio(
    form,
    hasGradoAsignatura && grupoTieneEstudiantes && !asignarTodoElGrupo && matriculasIds.length === 0,
  )
  const fueraDeLaOriginal =
    modoRecuperacion === "ACTIVIDAD"
      ? (configRecuperacion?.origen?.estudiantes ?? []).filter(
          (e) => !e.asignadoEnOriginal && matriculasIds.includes(e.pkTmatricula),
        ).length
      : 0
  // Ningún grupo elegido puede quedar sin estudiantes (el back rechaza la réplica vacía).
  const replicaVacia =
    matriculasReplicasIds != null &&
    gruposElegidos.some(
      (g) => g !== grupoId && !opciones.some((o) => o.grupoId === g && matriculasReplicasIds.includes(o.id)),
    )

  const gruposFiltro = useMemo(
    () =>
      gruposElegidos.map((g) => ({
        id: g,
        nombre: opcionesGrupo.find((o) => o.grupoId === g)?.etiqueta ?? `Grupo ${g}`,
      })),
    [gruposElegidos, opcionesGrupo],
  )

  // Regla 50: estudiantes con PIAR vigente del grupo que no quedaron en la actividad.
  const estudiantesPiarFuera = useMemo(() => {
    if (!hasGradoAsignatura) return []
    const elegidos = new Set(esRecuperacion || !asignarTodoElGrupo ? matriculasIds : idsPrincipal)
    return (configRecuperacion?.estudiantesPiar ?? []).filter((p) => !elegidos.has(p.pkTmatricula))
  }, [hasGradoAsignatura, esRecuperacion, matriculasIds, asignarTodoElGrupo, idsPrincipal, configRecuperacion])

  if (isPendingDocenteGrupos || isPendingGradoAsignatura) {
    return (
      <div className="col-span-full">
        <EsqueletoCampos columnas={3} lista />
      </div>
    )
  }

  // Desde una secuencia se hereda el grado; el grupo lo elige el docente (Regla 23).
  const gruposBloqueados = soloLectura || bloqueadoPorRecuperacion || !esNueva
  const refuerzoActivo = bloqueadoPorRecuperacion && !soloLectura
  const estudiantesPorModalidad = esRecuperacion && modoRecuperacion !== ""
  const textoDefecto = multiGrupo
    ? "por defecto, todos los de los grupos elegidos"
    : "por defecto, todos los estudiantes del grupo"

  return (
    <>
      {avisoLimpieza > 0 && (
        <AvisoCerrable key={avisoLimpieza} cerrable>
          Se limpiaron los campos que dependen del Grado/Grupo.
        </AvisoCerrable>
      )}
      {avisoArea > 0 && (
        <AvisoCerrable key={`area-${avisoArea}`} cerrable>
          {`Se limpiaron los campos que dependen ${deConArticulo(rotulos.area)}.`}
        </AvisoCerrable>
      )}
      {/* Grado/Grupo primero: Asignatura y Unidad dependen de él. */}
      <Field variant="outlined" data-invalid={grupoInvalido}>
        <FieldLabel htmlFor="grado-grupo">
          <TituloConAyuda
            titulo="Grado/Grupo"
            ayuda={`Al crear puede elegir varios grupos del mismo grado: se crea ${conIndefinido(rotulos.actividad)} independiente en cada grupo. Al modificar, el grupo no cambia.`}
          >
            Grado/Grupo *
          </TituloConAyuda>
        </FieldLabel>
        <GruposSelector
          id="grado-grupo"
          opciones={opcionesGrupo}
          valor={gruposElegidos}
          onChange={cambiarGrupos}
          unico={!esNueva || esRecuperacion}
          disabled={gruposBloqueados}
          invalid={grupoInvalido}
          etiquetaRespaldo={[grado, grupo].filter(Boolean).join("/") || undefined}
        />
        {grupoInvalido && <FieldError errors={ERROR_OBLIGATORIO} />}
      </Field>

      <form.Field name="asignaturaId">
        {(field) => (
          <Field variant="outlined" data-invalid={asignaturaInvalida}>
            <FieldLabel htmlFor={field.name}>{subjectLabel} *</FieldLabel>
            <Select
              // `__none__` permite volver a "sin asignatura".
              value={field.state.value != null ? String(field.state.value) : "__none__"}
              onValueChange={(v) => {
                if (!v) return
                if (v === "__none__") {
                  field.handleChange(undefined)
                  form.setFieldValue("asignatura", "")
                } else {
                  const par = asignaturas.find((a) => String(a.asignaturaId) === v)
                  if (!par) return
                  field.handleChange(par.asignaturaId)
                  form.setFieldValue("asignatura", par.asignaturaNombre)
                }
                // La unidad se identifica por (grado, asignatura) y el padrón depende de grupo + asignatura.
                if (form.getFieldValue("unidad").id !== 0 || form.getFieldValue("evidenciasIds").length > 0) {
                  setAvisoArea((n) => n + 1)
                  onDependientesLimpiadas?.()
                }
                form.setFieldValue("unidad", { id: 0, nombre: "" })
                form.setFieldValue("evidenciasIds", [])
                form.setFieldValue("criteriosUnidadIds", [])
                form.setFieldValue("matriculasIds", [])
                form.setFieldValue("asignarTodoElGrupo", !form.getFieldValue("esRecuperacion"))
              }}
              disabled={!hasGradoGrupo || gruposBloqueados}
            >
              <SelectTrigger id={field.name} aria-invalid={asignaturaInvalida || undefined}>
                <SelectValue placeholder={hasGradoGrupo ? "Seleccione" : "Elija primero el Grado/Grupo"}>
                  {(value) =>
                    value === "__none__"
                      ? "Seleccione"
                      : // `||`, no `??`: `asignatura` llega `""` cuando el detalle real no trae ninguna.
                        (asignaturas.find((a) => String(a.asignaturaId) === value)?.asignaturaNombre ||
                          asignatura ||
                          "Seleccione")
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Seleccione</SelectItem>
                {asignaturasVisibles.map((a) => (
                  <SelectItem key={a.asignaturaId} value={String(a.asignaturaId)}>
                    {a.asignaturaNombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {avisoLimpieza > 0 && asignaturaId == null && <FieldDescription>Se limpió: elija de nuevo.</FieldDescription>}
            {asignaturaInvalida && <FieldError errors={ERROR_OBLIGATORIO} />}
          </Field>
        )}
      </form.Field>

      {unidadSlot}

      {refuerzoActivo && (
        <FieldDescription className="col-span-full -mt-3">
          {`Bloqueados al elegir ${conArticulo(rotulos.actividad)} original del Refuerzo.`}
        </FieldDescription>
      )}

      {/* Estudiantes depende de Grado/Grupo y Asignatura (y, en una recuperación, de la modalidad). */}
      <div className="col-span-full flex flex-col gap-1.5" data-invalid={estudiantesInvalido || undefined}>
        <Label htmlFor="estudiantes-actividad" className="text-sm font-normal tracking-normal normal-case">
          {estudiantesPorModalidad ? (
            <TituloConAyuda
              titulo="Estudiantes"
              ayuda="Solo se ofrecen los estudiantes que pueden recuperar. Ninguno sale preseleccionado, salvo en el Refuerzo."
            >
              Estudiantes *
            </TituloConAyuda>
          ) : (
            <>Estudiantes *</>
          )}
        </Label>
        {!hasGradoAsignatura ? (
          <FieldDescription>{`Elija primero ${conArticulo(rotulos.area)}.`}</FieldDescription>
        ) : esRecuperacion && modoRecuperacion === "" ? (
          <FieldDescription>Elija primero la modalidad de recuperación.</FieldDescription>
        ) : esRecuperacion && modoRecuperacion === "PERIODO" && periodoNivelarId == null ? (
          <FieldDescription>Elija primero el período a nivelar.</FieldDescription>
        ) : esRecuperacion && modoRecuperacion === "ACTIVIDAD" && actividadOriginalId == null ? (
          <FieldDescription>{`Elija primero ${conArticulo(rotulos.actividad)} sumativ${concordancia(rotulos.actividad)} original.`}</FieldDescription>
        ) : (
          <EstudiantesActividadSelector
            id="estudiantes-actividad"
            modo={estudiantesPorModalidad && modoRecuperacion !== "ACTIVIDAD" ? "lista" : "chips"}
            opciones={opciones}
            seleccionados={seleccionados}
            onChange={cambiarEstudiantes}
            grupos={gruposFiltro}
            textoPorDefecto={textoDefecto}
            mostrarTextoPorDefectoSiTodos={!esRecuperacion && asignarTodoElGrupo}
            disabled={soloLectura}
            invalid={estudiantesInvalido}
            isPending={isPendingPadron || (esRecuperacion && isPendingConfig)}
          />
        )}
        {estudiantesInvalido && <FieldError errors={ERROR_OBLIGATORIO} />}
        {esNueva && modoRecuperacion === "NOTA_FINAL" && configRecuperacion?.ventanaHabilitacion?.abierta === false && (
          <FieldError errors={[{ message: configRecuperacion.ventanaHabilitacion.motivo ?? "" }]} />
        )}
        {fueraDeLaOriginal > 0 && (
          <FieldDescription>
            {fueraDeLaOriginal === 1
              ? "1 estudiante elegido no estaba en la original: su nota no se aplicará."
              : `${fueraDeLaOriginal} estudiantes elegidos no estaban en la original: su nota no se aplicará.`}
          </FieldDescription>
        )}
        {replicaVacia && <FieldError errors={[{ message: "Cada grupo necesita al menos un estudiante." }]} />}
      </div>

      <AlertDialog open={porConfirmar != null} onOpenChange={(abierto) => !abierto && setPorConfirmar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Estudiantes con adaptaciones</AlertDialogTitle>
            <AlertDialogDescription>
              {porConfirmar &&
                `${porConfirmar.quitados.length === 1 ? "1 estudiante que quitó tiene" : `${porConfirmar.quitados.length} estudiantes que quitó tienen`} adaptaciones en el Bloque 6: ${unirConY(
                  porConfirmar.quitados.map((id) => opciones.find((o) => o.id === id)?.nombre ?? `matrícula ${id}`),
                )}. Sus adaptaciones se eliminarán de ${conDemostrativo(rotulos.actividad)}. ¿Desea continuar?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction type="button" color="primary" variant="fill" onClick={confirmarQuitar}>
              Continuar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DialogoAviso
        abierto={avisoRegistro != null}
        titulo="No se puede quitar al estudiante"
        onCerrar={() => setAvisoRegistro(null)}
        acciones={
          <BotonSeguimientoAdaptaciones />
        }
      >
        {avisoRegistro}
      </DialogoAviso>

      {estudiantesPiarFuera.length > 0 && (
        <AvisoCerrable variante="info">
          {estudiantesPiarFuera.length === 1
            ? `1 estudiante con PIAR del grupo no está en ${conDemostrativo(rotulos.actividad)}: `
            : `${estudiantesPiarFuera.length} estudiantes con PIAR del grupo no están en ${conDemostrativo(rotulos.actividad)}: `}
          {unirConY(estudiantesPiarFuera.map((p) => p.estudiante))}.
        </AvisoCerrable>
      )}
    </>
  )
}
