import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { useForm, useSelector } from "@tanstack/react-form"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  RotulosReferenteContext,
  useRotulosReferente,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import {
  conArticulo,
  concordancia,
  deConArticulo,
  enMinuscula,
  todosLos,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { useNotify } from "@/components/notice/notice-context"
import type { ActividadTab } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { useActividadMatriculasGrupoQuery } from "@/features/planeador/api/query/use-actividad-matriculas-grupo-query"
import {
  useStudyPlanSubjectLabel,
} from "@/features/establishment/academic-period/api/query/use-study-plan-subject-label"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { useAsistenteFormulario } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-asistente-formulario"
import { useUnidadesActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-unidades-actividad"
import { nombresGrupos } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/nombres-grupos"
import { consumeActividadFormDraft, type ActividadFormDraftKey } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/actividad-form-draft"
import {
  avisoCamposObligatorios,
  camposObligatoriosFaltantes,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/campos-obligatorios-faltantes"
import { faltantesInstrumento } from "@/features/planeador/lib/instrumento-faltantes"
import { precargarPredeterminado, scrollToFirstInvalidField } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import { usePredeterminadoQuery } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import {
  useHasGradoAsignatura,
  useRecuperacionBloqueaCampos,
  useRecuperacionAutoFill,
  useCamposEvaluacionEfectivos,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"
import { SoloLecturaActividadContext } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/solo-lectura-context"
import { useDocenteGruposQuery } from "@/features/planeador/api/query/use-docente-grupos-query"
import { AvisoCerrable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/aviso-cerrable"
import { BloquePlegable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/bloque-plegable"
import { RecuperacionSection } from "@/features/planeador/components/forms/form-editar-actividad/bloque-0-recuperacion"
import {
  IdentificacionSection,
  UnidadSection,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-2-identificacion"
import {
  AsignaturaGradoSection,
  UnidadAsociadaSection,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-1-contexto"
import {
  MaterialesSection,
  RecursosSection,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-3-recursos"
import { ProgramacionSection } from "@/features/planeador/components/forms/form-editar-actividad/bloque-4-programacion"
import { EvaluacionSection } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion"
import { SeguimientoFormativoSection } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion"
import {
  AdaptacionesSection,
  SeguimientoSection,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones"

/**
 * Lo que la página devuelve tras guardar para que el form marque errores que solo
 * detecta el backend (p. ej. ninguna evidencia marcada).
 */
export interface ResultadoGuardadoActividad {
  evidenciasFaltantes?: boolean
  /** El backend rechazó el instrumento de evaluación (p. ej. 400/22023 del PUT del instrumento). */
  instrumentoInvalido?: boolean
}

interface EditarActividadFormProps {
  actividad: Actividad
  onDirtyChange?: (isDirty: boolean) => void
  formId: string
  /** Submit real. Opcional: sin él el submit no hace nada. */
  onSubmit?: (values: Actividad) => void | Promise<void | ResultadoGuardadoActividad>
  /**
   * `true` en el alta: `actividad.id` es un `draftId()` inexistente en el backend,
   * así que no se piden calificaciones con él.
   */
  esNueva?: boolean
  /**
   * Pestaña de Rótulo de Ejecución (`?rotulo=`) que acota Grado/Asignatura.
   * `undefined` en edición o con un solo rótulo.
   */
  tab?: ActividadTab
  /**
   * Solo lectura: deshabilita cada sección con `disabled` explícito (Base UI ignora
   * `<fieldset disabled>`) y el submit no hace nada.
   */
  readOnly?: boolean
  /**
   * Por qué está en solo lectura (Regla 37 o permisos): el asistente lo
   * devuelve si le piden rellenar este formulario.
   */
  motivoSoloLectura?: string
  /** Rótulo vigente de la actividad («Actividad», «Experiencia»…) para el título de la página. */
  onRotuloChange?: (rotulo: string) => void
}

/**
 * Form de una actividad, compartido por edición y alta (`crearActividadVacia`).
 * Reporta el estado "dirty" hacia arriba.
 */
export function EditarActividadForm({
  actividad,
  onDirtyChange,
  formId,
  onSubmit,
  esNueva = false,
  tab,
  readOnly = false,
  motivoSoloLectura,
  onRotuloChange,
}: EditarActividadFormProps) {
  const { unidades, crearUnidad } = useUnidadesActividad()

  // El alta usa el sentinel "nueva": `actividad.id` es un `draftId()` que cambia en cada montaje.
  const draftKey: ActividadFormDraftKey = esNueva ? "nueva" : actividad.id
  // `defaultValues` SIEMPRE es la actividad del servidor, nunca el borrador: si no,
  // al volver de "Ver recurso" el form se vería limpio con cambios sin guardar.
  const [actividadOriginal] = useState(() => actividad)
  // El borrador se aplica aparte como valores actuales, sin tocar los defaults.
  const [draftInicial] = useState(() => consumeActividadFormDraft(draftKey))

  const { notify } = useNotify()
  // Error del backend "Marque al menos una evidencia…": resalta el checklist hasta que se tilde alguna.
  const [evidenciasFaltantes, setEvidenciasFaltantes] = useState(false)
  const [instrumentoErrorServidor, setInstrumentoErrorServidor] = useState(false)
  // FRM.5: había evidencias marcadas y cambió la unidad o el grupo: el Bloque 2 lo avisa.
  const [evidenciasLimpiadas, setEvidenciasLimpiadas] = useState(0)
  const form = useForm({
    defaultValues: actividadOriginal,
    onSubmit: async ({ value }) => {
      if (readOnly) return
      if (camposObligatoriosFaltantes(value, camposEfectivosRef.current).length > 0) return
      // El instrumento se guarda en un PUT aparte tras la actividad: se frena acá si
      // está incompleto para no dejar la actividad guardada sin él.
      if (faltantesDelInstrumento(value).length > 0) return
      // Se espera el guardado: el `.then()` del submit lleva la vista al checklist ya resaltado.
      const resultado = await onSubmit?.(value)
      if (resultado && resultado.evidenciasFaltantes) setEvidenciasFaltantes(true)
      if (resultado && resultado.instrumentoInvalido) setInstrumentoErrorServidor(true)
    },
  })

  // `keepDefaultValues: true`: `isDirty` sigue comparando contra la actividad del servidor.
  useEffect(() => {
    if (draftInicial) {
      form.reset(draftInicial, { keepDefaultValues: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Solo en el alta y sin borrador: el borrador ya trae lo que eligió el usuario
  const precargar = esNueva && !draftInicial && !readOnly
  const { data: tipoPredeterminado } = usePredeterminadoQuery("TIPO_ACTIVIDAD")
  useEffect(() => {
    if (!precargar || !tipoPredeterminado || form.state.values.tipo) return
    precargarPredeterminado(form, "tipo", tipoPredeterminado.nombre as Actividad["tipo"])
  }, [precargar, tipoPredeterminado, form])

  const isDirty = useSelector(form.store, (state) => !state.isDefaultValue)
  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  const { camposEfectivos, esFormativa, tipoEvaluacion } = useCamposEvaluacionEfectivos(
    form,
    actividad.camposDisponibles,
    actividad.unidad.id,
  )
  // `grupoTieneEstudiantes` se completa más abajo, con el padrón del grupo.
  const rotulos = useRotulosReferente(form, unidades, tab?.rotulo)
  const camposEfectivosRef = useRef({
    camposEfectivos,
    esFormativa,
    grupoTieneEstudiantes: false,
    subjectLabel: rotulos.area,
    rotulos,
  })

  /**
   * Faltantes del instrumento (Bloque 5). El puntaje es obligatorio en todo instrumento (Regla 99);
   * un referente formativo no tiene instrumento.
   */
  function faltantesDelInstrumento(values: Actividad): string[] {
    if (camposEfectivosRef.current.esFormativa) return []
    return faltantesInstrumento(values)
  }

  // Todo depende de Grado + Asignatura: hasta elegirlos las secciones quedan deshabilitadas.
  // Se pasa `disabled` explícito: Base UI ignora `<fieldset disabled>`.
  const sinGradoAsignatura = !useHasGradoAsignatura(form)
  const disabled = readOnly || sinGradoAsignatura
  // Padrón del grupo para el checklist de cada adaptación: sus ids son `pk_tmatricula`
  // (lo que espera el backend) y está disponible desde el alta.
  const grupoIdActual = useSelector(form.store, (state) => state.values.grupoId)
  const gradoIdActual = useSelector(form.store, (state) => state.values.gradoId)
  const subjectLabel = useStudyPlanSubjectLabel(gradoIdActual ?? undefined, false)
  const { data: matriculas = [] } = useActividadMatriculasGrupoQuery(disabled ? undefined : grupoIdActual)
  // El ref se actualiza tras el commit (no en el render, que React puede repetir o descartar).
  useLayoutEffect(() => {
    camposEfectivosRef.current = {
      camposEfectivos,
      esFormativa,
      grupoTieneEstudiantes: matriculas.length > 0,
      subjectLabel,
      rotulos,
    }
  })

  useAsistenteFormulario({
    form,
    actividad,
    esNueva,
    readOnly,
    motivoSoloLectura,
    rotuloActividad: rotulos.actividad,
    camposEfectivos,
    esFormativa,
  })
  const bloqueadoPorRecuperacion = useRecuperacionBloqueaCampos(form)
  // Alta desde una Unidad ya elegida: esa unidad fija Grado, Asignatura y Unidad.
  // Se detecta con `actividadOriginal` (capturada al montar).
  const unidadBloqueada = esNueva && actividadOriginal.unidad.id !== 0
  // Regla: una recuperación siempre es sumativa, sea cual sea el destino.
  const esRecuperacion = useSelector(form.store, (state) => state.values.esRecuperacion)
  useRecuperacionAutoFill(form)


  // Cabecera: «Nivel: … · Enfoque: …» y, en una actividad replicada, dónde está su familia (FRM.8).
  const { data: docenteGrupos = [] } = useDocenteGruposQuery()
  const rotuloActividad = rotulos.actividad
  useEffect(() => {
    onRotuloChange?.(rotuloActividad)
  }, [onRotuloChange, rotuloActividad])
  // Sin grupo elegido (alta), el nivel es el único que enseña el docente, si es uno solo.
  const nivelesDocente = new Set(docenteGrupos.map((g) => g.nivelEnsenanzaNombre))
  const nivelNombre =
    docenteGrupos.find((g) => g.grupoId === grupoIdActual)?.nivelEnsenanzaNombre ??
    (grupoIdActual == null && nivelesDocente.size === 1 ? [...nivelesDocente][0] : undefined)
  const enfoque = esFormativa ? "Formativo" : "Evaluativo"
  const replicas = actividadOriginal.replicas ?? []
  const replicasSinResultados = replicas.filter((r) => !r.conResultados)

  return (
    <SoloLecturaActividadContext.Provider value={readOnly}>
    <RotulosReferenteContext.Provider value={rotulos}>
    <form
      id={formId}
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (readOnly) return
        // Se captura antes del `.then()`: el evento puede no sobrevivir al handler, el nodo sí.
        const formEl = e.currentTarget
        const values = form.state.values
        // Un solo aviso: campos generales y faltantes del instrumento van en el mismo mensaje.
        const aviso = avisoCamposObligatorios(camposObligatoriosFaltantes(values, camposEfectivosRef.current), {
          nombre: values.instrumento,
          faltantes: faltantesDelInstrumento(values),
        })
        // "Ir al campo" repite el salto: el docente pudo haber hecho scroll después del aviso.
        if (aviso) {
          notify(aviso, {
            variant: "error",
            action: { label: "Ir al campo", onClick: () => scrollToFirstInvalidField(formEl) },
          })
        }
        // Se espera a `handleSubmit()` (sube `submissionAttempts`) antes de llevar la vista
        // al primer campo inválido.
        void form.handleSubmit().then(() => scrollToFirstInvalidField(formEl))
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        {nivelNombre && (
          <Badge variant="soft" color="info" className="text-xs normal-case tracking-normal">
            <span>
              Nivel: {nivelNombre} · Enfoque: {enfoque}
            </span>
          </Badge>
        )}
        {replicas.length > 0 && (
          <Badge variant="soft" color="muted" className="text-xs normal-case tracking-normal">
            <span>Replicada en {nombresGrupos(replicas)}</span>
          </Badge>
        )}
      </div>
      {/* FRM.8: en una actividad replicada, aplicar el cambio a las réplicas que aún no tienen resultados. */}
      {!esNueva && replicas.length > 0 && !readOnly && (
        <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/40 px-4 py-3">
          <form.Field name="aplicarReplicas">
            {(field) => (
              <Label className="flex items-center gap-2 text-sm font-normal normal-case">
                <Checkbox
                  checked={field.state.value === true}
                  disabled={replicasSinResultados.length === 0}
                  onCheckedChange={(marcado) => {
                    field.handleChange(marcado === true)
                    // «Incluir las fechas» solo cuenta con el primero marcado.
                    if (marcado !== true) form.setFieldValue("incluirFechas", false)
                  }}
                />
                Aplicar también a las réplicas que aún no tienen resultados
                {replicasSinResultados.length > 0 ? ` (${nombresGrupos(replicasSinResultados)})` : ""}
              </Label>
            )}
          </form.Field>
          <form.Subscribe selector={(state) => state.values.aplicarReplicas === true}>
            {(aplicar) => (
              <form.Field name="incluirFechas">
                {(field) => (
                  <Label className="ml-6 flex items-center gap-2 text-sm font-normal normal-case">
                    <Checkbox
                      checked={field.state.value === true}
                      disabled={!aplicar}
                      onCheckedChange={(marcado) => field.handleChange(marcado === true)}
                    />
                    Incluir las fechas
                  </Label>
                )}
              </form.Field>
            )}
          </form.Subscribe>
        </div>
      )}
      <div className="overflow-hidden rounded-md border border-border">
        {/* Bloque 0 va primero: reclasifica la actividad entera, así que se responde antes que el resto. */}
        <BloquePlegable numero={0} titulo={`Tipo de ${enMinuscula(rotulos.actividad)}`} defaultAbierto={esNueva || actividadOriginal.esRecuperacion}>
          <RecuperacionSection
            // No usa el `disabled` de Grado/Asignatura: con `destino = ACTIVIDAD` elegir el origen
            // es lo que llena Grado/Asignatura, exigirlos antes sería un candado sin salida.
            form={form}
            disabled={readOnly}
            // Una recuperación ya guardada no deja cambiar si lo es ni el origen: revertirla deshace
            // las notas aplicadas y cambiar el origen rompe la herencia. El resto sigue editable.
            recuperacionFijada={!esNueva && actividadOriginal.esRecuperacion}
            camposEfectivos={camposEfectivos}
            actividadId={actividad.id}
          />
        </BloquePlegable>
        <BloquePlegable numero={1} titulo="Contexto académico y estudiantes">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
            {actividadOriginal.referenteAviso?.aviso && (
              <AvisoCerrable>{actividadOriginal.referenteAviso.aviso}</AvisoCerrable>
            )}
            <AsignaturaGradoSection
              form={form}
              // En solo lectura se reusa el candado de la recuperación.
              bloqueadoPorRecuperacion={bloqueadoPorRecuperacion || readOnly}
              soloLectura={readOnly}
              unidadBloqueada={unidadBloqueada}
              esNueva={esNueva}
              tab={tab}
              onDependientesLimpiadas={() => setEvidenciasLimpiadas((n) => n + 1)}
              unidadSlot={
                <UnidadAsociadaSection
                  form={form}
                  unidades={unidades}
                  onCrearUnidad={crearUnidad}
                  disabled={disabled || bloqueadoPorRecuperacion || unidadBloqueada}
                  onEvidenciasLimpiadas={() => setEvidenciasLimpiadas((n) => n + 1)}
                />
              }
            />
          </div>
        </BloquePlegable>
        <BloquePlegable numero={2} titulo={`Identificación y estructura ${deConArticulo(rotulos.unidad)}`}>
          <div className="flex flex-col gap-4">
            {evidenciasLimpiadas > 0 && (
              <AvisoCerrable key={evidenciasLimpiadas} cerrable>
                {`Se limpiaron ${todosLos(rotulos.nivel2).replace(/^tod[ao]s /, "")} marcad${concordancia(rotulos.nivel2)}s en el Bloque 2 porque cambió ${conArticulo(rotulos.unidad)}.`}{" "}
                {`Marque de nuevo ${todosLos(rotulos.nivel2).replace(/^tod[ao]s /, "")} ${deConArticulo(rotulos.unidad)} elegid${concordancia(rotulos.unidad)}.`}
              </AvisoCerrable>
            )}
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <IdentificacionSection
                form={form}
                disabled={disabled}
                bloqueadoPorRecuperacion={bloqueadoPorRecuperacion}
              />
            </div>
            <UnidadSection
              form={form}
              unidades={unidades}
              readOnly={readOnly}
              evidenciasFaltantes={evidenciasFaltantes}
              onEvidenciasChange={() => setEvidenciasFaltantes(false)}
            />
          </div>
        </BloquePlegable>
        <BloquePlegable numero={3} titulo="Recursos y materiales">
          <div className="flex flex-col gap-6">
            <MaterialesSection form={form} disabled={disabled} />
            <RecursosSection form={form} draftKey={draftKey} disabled={disabled} actividadId={actividad.id} />
          </div>
        </BloquePlegable>
        <BloquePlegable numero={4} titulo="Programación">
          <ProgramacionSection form={form} disabled={disabled} />
        </BloquePlegable>
        {/* Bloque 5 alternativo: referente formativo (preescolar) sin instrumento ni nota. */}
        <BloquePlegable numero={5} titulo={esFormativa ? "Registro narrativo" : "Estrategias de evaluación"}>
          {esFormativa && <SeguimientoFormativoSection />}
          {/* Siempre montada: sus efectos fijan `esEvaluativa`; con referente formativo no pinta nada. */}
          <EvaluacionSection
            form={form}
            unidades={unidades}
            camposEfectivos={camposEfectivos}
            esFormativa={esFormativa}
            esRecuperacion={esRecuperacion}
            precargar={precargar}
            tipoEvaluacion={tipoEvaluacion}
            disabled={disabled}
            actividadId={esNueva ? undefined : actividad.id}
            instrumentoErrorServidor={instrumentoErrorServidor}
            onInstrumentoChange={() => setInstrumentoErrorServidor(false)}
          />
        </BloquePlegable>
        {/* Bloque 6 siempre visible (Regla 49): el Decreto 1421/PIAR exige documentar ajustes
        razonables también en referentes formativos. */}
        <AdaptacionesSection form={form} matriculas={matriculas} disabled={disabled} actividadId={esNueva ? 0 : actividad.id} />
      </div>
      {!esFormativa && <SeguimientoSection form={form} disabled={disabled} />}
      <p className="text-muted-foreground text-sm">Los campos marcados con * son obligatorios.</p>
    </form>
    </RotulosReferenteContext.Provider>
    </SoloLecturaActividadContext.Provider>
  )
}
