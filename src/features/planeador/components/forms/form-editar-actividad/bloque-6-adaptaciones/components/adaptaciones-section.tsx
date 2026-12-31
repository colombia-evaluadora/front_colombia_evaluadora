import { useCallback, useMemo } from "react"
import { useSelector } from "@tanstack/react-form"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import {
  capitalizar,
  conArticulo,
  conDemostrativo,
  plural,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { SugerenciasPiar, type SugerenciaPiar } from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones/components/sugerencias-piar"
import { BloquePlegable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/bloque-plegable"
import { AvisoCerrable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/aviso-cerrable"
import {
  EstudiantesActividadSelector,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/components/estudiantes-actividad-selector"
import {
  useMatriculasConPiarQuery,
  usePiarVinculosQuery,
  useSugerenciasPiarQuery,
} from "@/features/planeador/api/query/use-piar-actividad-queries"
import { AjustesPiarSelector } from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones/components/ajustes-piar-selector"
import { Card } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Input } from "@/components/ui/input"
import { CampoArchivo } from "@/components/campo-archivo"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { esEstudianteDeLaActividad } from "@/features/planeador/lib/adaptacion-estudiantes"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
  ComboboxEmpty,
} from "@/components/ui/combobox"
import {
  useAdaptacionesReutilizablesQuery,
  type AdaptacionReutilizable,
} from "@/features/planeador/api/query/use-adaptaciones-reutilizables-query"
import { TIPO_ADAPTACION_OTRO, toTipoAdaptacionOptions, useTipoAdaptacionCatalogQuery } from "@/features/planeador/api/query/catalogos-lista-valor"
import { useQuery } from "@tanstack/react-query"
import { selectCategoryQueryOptions, usePredeterminadoQuery } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import {
  ControlPointIcon,
  EyeIcon,
  RemoveCircleOutlineIcon,
} from "@/components/ui/icons"
import type { Adaptacion, AdaptacionArchivo } from "@/features/planeador/api/types/actividad"
import type { MatriculaGrupo } from "@/features/planeador/api/query/use-actividad-matriculas-grupo-query"
import {
  OBSERVACIONES_DOCENTE_MAX,
  faltaTipoEvidencia,
  observacionesCaracteresInvalidos,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/campos-obligatorios-faltantes"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import {
  useErrorObligatorio,
  ERROR_OBLIGATORIO,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"
import { SoloEdicion } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/solo-edicion"
import { CampoNombrePlantilla } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/campo-nombre-plantilla"
import { useAdaptacionItem } from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones/hooks/use-adaptacion-item"
import { CamposAdaptacionCuestionario } from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones/components/campos-adaptacion-cuestionario"
import { adaptacionCuestionarioVacia, type VentanaActividad } from "@/features/planeador/lib/adaptacion-cuestionario"
import { NOMBRE_INSTRUMENTO_CUESTIONARIO, totalPuntaje } from "@/features/planeador/lib/cuestionario-validaciones"
import {
  ADAPTACION_ARCHIVO_ACCEPT,
  adaptacionDesdeSugerencia,
  adaptacionNueva,
  errorArchivoAdaptacion,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones/lib/adaptacion-formulario"

const OPCIONES_INSTRUMENTO_MODIFICADO = [
  { valor: "no", etiqueta: "No" },
  { valor: "archivo", etiqueta: "Archivo" },
  { valor: "enlace", etiqueta: "Enlace" },
  { valor: "biblioteca", etiqueta: "Biblioteca" },
]

/** Con el instrumento Cuestionario en línea, la adaptación por estudiante es la del cuestionario. */
interface ContextoCuestionario {
  duracionBase: number | null | undefined
  totalGeneral: number
  /** Puntaje de cada pregunta del cuestionario general, en orden (columna «Gral.» de la versión). */
  puntajesGenerales: (number | undefined)[]
  ventana: VentanaActividad
}

export function AdaptacionesSection({
  form,
  matriculas,
  disabled,
  actividadId,
}: {
  form: FormActividad
  matriculas: MatriculaGrupo[]
  disabled: boolean
  actividadId: number
}) {
  const rotulos = useRotulos()
  const grupoId = useSelector(form.store, (state) => state.values.grupoId)
  // Error de "obligatorio" = "tocado" local del item o intento de guardar del form.
  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)
  // Regla 47: solo estudiantes de la actividad, no todo el grupo (el backend rechaza el resto).
  const asignarTodoElGrupo = useSelector(form.store, (state) => state.values.asignarTodoElGrupo)
  const matriculasIds = useSelector(form.store, (state) => state.values.matriculasIds)
  // Adaptación nueva: arranca con el tipo predeterminado de Listas valor
  const { data: tiposAdaptacion } = useTipoAdaptacionCatalogQuery()
  const { data: tipoPredeterminadoRow } = usePredeterminadoQuery("TIPO_ADAPTACION")
  const tipoPredeterminado = tipoPredeterminadoRow ? (toTipoAdaptacionOptions([tipoPredeterminadoRow])[0]?.tipo ?? "") : ""
  const estudiantesActividad = useMemo(
    () => matriculas.filter((m) => esEstudianteDeLaActividad({ asignarTodoElGrupo, matriculasIds }, m.id)),
    [matriculas, asignarTodoElGrupo, matriculasIds],
  )
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId)
  const contextoPiar = { grupoId, asignaturaId, matriculas: estudiantesActividad.map((m) => m.id) }
  const { data: ajustesPiar } = useSugerenciasPiarQuery(contextoPiar)
  const { data: conPiar } = useMatriculasConPiarQuery(grupoId)
  // Adaptaciones ya guardadas ligadas a un ajuste del PIAR: ocultan su sugerencia y dan el aviso BL6.5.
  const { data: vinculos } = usePiarVinculosQuery(actividadId)
  const esEvaluativa = useSelector(form.store, (state) => state.values.esEvaluativa)
  const instrumento = useSelector(form.store, (state) => state.values.instrumento)
  const fechaInicio = useSelector(form.store, (state) => state.values.fechaInicio)
  const fechaCierre = useSelector(form.store, (state) => state.values.fechaCierre)
  const cuestionarioDefinicion = useSelector(form.store, (state) => state.values.cuestionario)
  const contextoCuestionario = useMemo<ContextoCuestionario | undefined>(
    () =>
      esEvaluativa && instrumento === NOMBRE_INSTRUMENTO_CUESTIONARIO
        ? {
            duracionBase: cuestionarioDefinicion?.duracionMin,
            totalGeneral: totalPuntaje(cuestionarioDefinicion?.preguntas ?? []),
            puntajesGenerales: (cuestionarioDefinicion?.preguntas ?? []).map((p) => p.puntajeMax),
            ventana: { inicio: fechaInicio?.slice(0, 10) ?? "", fin: fechaCierre?.slice(0, 10) ?? "" },
          }
        : undefined,
    [esEvaluativa, instrumento, cuestionarioDefinicion, fechaInicio, fechaCierre],
  )
  const nombreDe = useCallback(
    (matriculaId: number) => matriculas.find((m) => m.id === matriculaId)?.nombre ?? "el estudiante",
    [matriculas],
  )
  return (
    <form.Field name="adaptaciones">
        {(field) => {
          const adaptaciones = field.state.value as Adaptacion[]
          const pksVigentes = new Set(adaptaciones.flatMap((a) => (a.pk !== undefined ? [a.pk] : [])))
          const vinculosVigentes = (vinculos ?? []).filter((v) => pksVigentes.has(v.pk_tactividad_adaptacion))
          const modificados = vinculosVigentes.filter((v) => v.modificado)
          const ajustesYaLigados = [
            ...vinculosVigentes.map((v) => v.fk_tpiar_ajuste),
            ...adaptaciones.flatMap((a) => a.piarAjusteIds ?? []),
          ]
          const add = () => field.handleChange([...adaptaciones, adaptacionNueva(tipoPredeterminado)])
          const agregarSugerencias = (sugerencias: SugerenciaPiar[]) =>
            field.handleChange([...adaptaciones, ...sugerencias.map((s) => adaptacionDesdeSugerencia(s, tiposAdaptacion ?? []))])
          return (
            <BloquePlegable
              numero={6}
              titulo="Adaptaciones curriculares"
              accion={
                <SoloEdicion>
                  <Button variant="outline" color="neutral" size="sm" type="button" disabled={disabled} onClick={add}>
                    <ControlPointIcon data-icon="inline-start" />
                    Agregar adaptación
                  </Button>
                </SoloEdicion>
              }
            >
              <div className="flex flex-col gap-4">
                {modificados.length > 0 && (
                  <AvisoCerrable variante="warning">
                    <span className="flex flex-col gap-1">
                      {modificados.map((v) => (
                        <span key={v.pk_tactividad_adaptacion} className="flex flex-col gap-1">
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              {`Orientación modificó un ajuste del PIAR de ${nombreDe(v.fk_tmatricula)} vinculado a ${conDemostrativo(rotulos.actividad)}. Revise la sugerencia: su adaptación conserva la versión usada al planear.`}
                            </span>
                            <Button
                              variant="outline"
                              color="neutral"
                              size="sm"
                              type="button"
                              onClick={() =>
                                document
                                  .getElementById(`adaptacion-pk-${v.pk_tactividad_adaptacion}`)
                                  ?.scrollIntoView({ behavior: "smooth", block: "center" })
                              }
                            >
                              Revisar
                            </Button>
                          </span>
                          <span className="text-xs">
                            {`Ajuste actual: ${v.tipo_ajuste_actual ?? ""} · ${v.ajuste_actual ?? ""} (antes: ${v.ajuste_planeado ?? ""}).`}
                          </span>
                        </span>
                      ))}
                    </span>
                  </AvisoCerrable>
                )}
                <SoloEdicion>
                  <SugerenciasPiar
                    contexto={contextoPiar}
                    yaAgregadas={ajustesYaLigados}
                    disabled={disabled}
                    onAgregar={agregarSugerencias}
                  />
                </SoloEdicion>
              {adaptaciones.length === 0 && (
                <p className="text-muted-foreground text-sm">Si aplica, registre las adaptaciones.</p>
              )}

              {adaptaciones.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {adaptaciones.map((adapt, aIndex) => (
                    <AdaptacionItem
                      key={adapt.pk ?? `nueva-${aIndex}`}
                      index={aIndex}
                      adaptacion={adapt}
                      matriculas={estudiantesActividad}
                      conPiar={conPiar ?? []}
                      ajustesPiar={(ajustesPiar ?? []).filter((s) => adapt.estudiantesIds.includes(s.fk_tmatricula))}
                      ajustesMarcados={
                        adapt.piarAjusteIds ??
                        vinculosVigentes.filter((v) => v.pk_tactividad_adaptacion === adapt.pk).map((v) => v.fk_tpiar_ajuste)
                      }
                      disabled={disabled}
                      actividadId={actividadId}
                      grupoId={grupoId ?? 0}
                      submissionAttempts={submissionAttempts}
                      cuestionario={contextoCuestionario}
                      onChange={(next) => {
                        const list = adaptaciones.slice()
                        list[aIndex] = next
                        field.handleChange(list)
                      }}
                      onRemove={() => {
                        const list = adaptaciones.slice()
                        list.splice(aIndex, 1)
                        field.handleChange(list)
                      }}
                    />
                  ))}
                </ul>
              )}
              </div>
            </BloquePlegable>
          )
        }}
    </form.Field>
  )
}

/** Sin `RecursoPreview`: no hay nombre para adivinar el tipo, decide el `Content-Type`. */
function VerPlantillaAdaptacion({ archivoId }: { archivoId: number }) {
  const { data: url, isPending } = useArchivoViewUrl(archivoId)
  if (isPending || !url) return null
  return (
    <Button
      variant="ghost"
      color="neutral"
      size="sm"
      type="button"
      nativeButton={false}
      render={<a href={url} target="_blank" rel="noopener noreferrer" />}
    >
      <EyeIcon data-icon="inline-start" />
      Ver plantilla cargada
    </Button>
  )
}

/** Regla 50: plantillas del docente en otras actividades; una página de 100, filtrada en el cliente. */
function AdaptacionBibliotecaField({
  actividadId,
  grupoId,
  adaptacion,
  onChange,
  disabled,
}: {
  actividadId: number
  grupoId: number
  adaptacion: Adaptacion
  onChange: (next: Adaptacion) => void
  disabled: boolean
}) {
  const rotulos = useRotulos()
  const tieneAncla = actividadId > 0 || grupoId > 0
  const { data: tipoAdaptacionOptions } = useTipoAdaptacionCatalogQuery()
  const tipoAdaptacionId = tipoAdaptacionOptions?.find((o) => o.tipo === adaptacion.tipo)?.id
  const { data, isPending } = useAdaptacionesReutilizablesQuery(
    { actividadId, grupoId, tipoAdaptacionId, search: "", pagina: 1, size: 100 },
    tieneAncla,
  )
  const items = data?.items ?? []
  // Se identifica por la fila de origen: una plantilla de solo enlace no tiene archivo.
  const seleccionado = items.find((item) =>
    item.archivoId != null
      ? item.archivoId === adaptacion.archivoId
      : item.url != null && item.url === adaptacion.versionModificadaRef,
  )
  const etiqueta = (item: AdaptacionReutilizable) => item.nombrePlantilla || item.nombreArchivo || item.url || "—"

  function handleChange(value: string | null) {
    const item = items.find((it) => String(it.pkTactividadAdaptacion) === value)
    onChange({
      ...adaptacion,
      archivoId: item?.archivoId,
      archivoNombre: item?.nombreArchivo,
      // El recurso puede tener hasta 3 archivos: viajan todos.
      archivos: (item?.archivos ?? []).map((a) => ({ fkTarchivo: a.fkTarchivo, nombre: a.nombre })),
      // Sin blob: el recurso ya está en el servidor; si es de solo enlace viaja la URL.
      versionModificadaRef: item?.archivoId == null ? (item?.url ?? "") : "",
    })
  }

  return (
    <ComboboxField
      items={Object.fromEntries(
        items.map((item) => [String(item.pkTactividadAdaptacion), `${etiqueta(item)} — de: ${item.actividadOrigenTitulo}`]),
      )}
      value={seleccionado ? String(seleccionado.pkTactividadAdaptacion) : null}
      onValueChange={handleChange}
      disabled={disabled || !tieneAncla}
    >
      <ComboboxFieldTrigger className="w-full">
        <ComboboxFieldValue placeholder={!tieneAncla ? "Elegí un grupo primero" : "Seleccione"}>
          {() => (seleccionado ? etiqueta(seleccionado) : "Seleccione")}
        </ComboboxFieldValue>
      </ComboboxFieldTrigger>
      <ComboboxFieldContent>
        <ComboboxGroup>
          {items.map((item) => (
            <ComboboxFieldItem key={item.pkTactividadAdaptacion} value={String(item.pkTactividadAdaptacion)}>
              <span className="flex flex-col">
                <span>{etiqueta(item)}</span>
                <span className="text-muted-foreground text-xs">de: {item.actividadOrigenTitulo}</span>
              </span>
            </ComboboxFieldItem>
          ))}
        </ComboboxGroup>
        <ComboboxEmpty>
          {isPending
            ? "Buscando…"
            : `No hay plantillas guardadas en tus ${plural(rotulos.actividad)} todavía.`}
        </ComboboxEmpty>
      </ComboboxFieldContent>
    </ComboboxField>
  )
}

/** El checklist de estudiantes valida también con `submissionAttempts`: el backend rechaza la lista vacía. */
function AdaptacionItem({
  index,
  adaptacion,
  matriculas,
  conPiar,
  ajustesPiar,
  ajustesMarcados,
  disabled,
  actividadId,
  grupoId,
  submissionAttempts,
  cuestionario,
  onChange,
  onRemove,
}: {
  cuestionario: ContextoCuestionario | undefined
  index: number
  adaptacion: Adaptacion
  matriculas: MatriculaGrupo[]
  conPiar: number[]
  ajustesPiar: SugerenciaPiar[]
  ajustesMarcados: number[]
  disabled: boolean
  actividadId: number
  grupoId: number
  submissionAttempts: number
  onChange: (next: Adaptacion) => void
  onRemove: () => void
}) {
  const {
    setTocoEspecificacionTipo,
    setTocoNombrePlantilla,
    setTocoEnlace,
    setTocoEstudiantes,
    errorArchivo,
    setErrorArchivo,
    especificacionTipoInvalida,
    nombrePlantillaInvalida,
    enlaceInvalido,
    estudiantesInvalido,
    estudiantesSeleccionados,
    opcionesEstudiantes,
    mensajeRegistro,
  } = useAdaptacionItem(index, adaptacion, matriculas, submissionAttempts)
  const rotulos = useRotulos()
  const { data: tipoOptions } = useTipoAdaptacionCatalogQuery()
  const borradorCuestionario = useMemo(() => adaptacion.cuestionario ?? adaptacionCuestionarioVacia(), [adaptacion.cuestionario])

  return (
    <li id={adaptacion.pk !== undefined ? `adaptacion-pk-${adaptacion.pk}` : undefined} className="rounded-md border bg-card p-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Adaptación {index + 1}</h4>
        <SoloEdicion>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                color="neutral"
                size="icon-sm"
                type="button"
                aria-label={`Quitar adaptación ${index + 1}`}
                disabled={disabled || mensajeRegistro !== null}
                onClick={onRemove}
              />
            }
          >
            <RemoveCircleOutlineIcon />
          </TooltipTrigger>
          <TooltipContent className="max-w-64">
            {mensajeRegistro ? "No se puede eliminar la adaptación: ya tiene un registro de aplicación." : `Quitar adaptación ${index + 1}`}
          </TooltipContent>
        </Tooltip>
        </SoloEdicion>
      </div>

      {mensajeRegistro && (
        <Alert variant="warning" className="mt-3">
          <AlertDescription>
            <strong className="font-semibold">No se puede eliminar la adaptación. </strong>
            {mensajeRegistro}
          </AlertDescription>
        </Alert>
      )}

      {cuestionario && adaptacion.cuestionarioDivergente && (
        <Alert variant="warning" className="mt-3">
          <AlertDescription>
            Los estudiantes de esta adaptación tenían adaptaciones del cuestionario distintas. Se muestra la del primero;
            si la modifica, se aplicará a todos.
          </AlertDescription>
        </Alert>
      )}

      <div className="mt-3 grid gap-x-4 gap-y-5 sm:grid-cols-2">
      <Field variant="outlined">
        <FieldLabel>Tipo de adaptación *</FieldLabel>
        <Select
          value={(adaptacion.tipo || "__none__") as never}
          onValueChange={(value) =>
            onChange({
              ...adaptacion,
              tipo: (!value || value === "__none__" ? "" : value) as Adaptacion["tipo"],
            })
          }
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder="Seleccione">
              {(value) =>
                value === "__none__"
                  ? "Seleccione"
                  : (tipoOptions?.find((o) => o.tipo === value)?.nombre ?? (value as string))
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">Seleccione</SelectItem>
            {tipoOptions?.map((option) => (
              <SelectItem key={option.id} value={option.tipo}>
                {option.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {/* Visible siempre; solo con Tipo = Otro se habilita y es obligatoria (spec Bloque 6). */}
      <Field variant="outlined" data-invalid={especificacionTipoInvalida}>
        <FieldLabel>{adaptacion.tipo === TIPO_ADAPTACION_OTRO ? "Especificación *" : "Especificación"}</FieldLabel>
        <Input placeholder="Agregar"
          maxLength={100}
          value={adaptacion.especificacionTipo}
          onChange={(e) => onChange({ ...adaptacion, especificacionTipo: e.target.value })}
          onBlur={() => setTocoEspecificacionTipo(true)}
          aria-invalid={especificacionTipoInvalida}
          disabled={disabled || adaptacion.tipo !== TIPO_ADAPTACION_OTRO}
        />
        <CharacterCounter value={adaptacion.especificacionTipo} max={100} />
        {especificacionTipoInvalida && <FieldError errors={ERROR_OBLIGATORIO} />}
      </Field>

      <Field variant="outlined" className="sm:col-span-2">
        <FieldLabel>Descripción *</FieldLabel>
        <Textarea kind="texto-largo"
          rows={3}
          maxLength={500}
          placeholder="Describa la adaptación…"
          value={adaptacion.descripcion}
          onChange={(e) => onChange({ ...adaptacion, descripcion: e.target.value })}
          className={TEXTAREA_OUTLINED}
          disabled={disabled}
        />
        <FieldDescription>Mínimo 10 caracteres.</FieldDescription>
        <CharacterCounter value={adaptacion.descripcion} max={500} />
      </Field>

      {!cuestionario && (
      <Field variant="outlined">
        <FieldLabel>¿Instrumento modificado? *</FieldLabel>
        <Select
          value={adaptacion.versionModificada as never}
          onValueChange={(value) =>
            onChange({
              ...adaptacion,
              versionModificada: (value ?? "") as Adaptacion["versionModificada"],
              // Al cambiar de modo se limpia el auxiliar.
              versionModificadaRef: "",
              archivoNombre: undefined,
              archivoId: undefined,
              archivos: [],
            })
          }
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder="Seleccione">
              {(value) => OPCIONES_INSTRUMENTO_MODIFICADO.find((o) => o.valor === value)?.etiqueta ?? "Seleccione"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">Seleccione</SelectItem>
            {OPCIONES_INSTRUMENTO_MODIFICADO.map((o) => (
              <SelectItem key={o.valor} value={o.valor}>
                {o.etiqueta}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      )}

      {!cuestionario && (adaptacion.versionModificada === "archivo" || adaptacion.versionModificada === "enlace") && (
        <CampoNombrePlantilla
          value={adaptacion.nombrePlantilla}
          invalid={nombrePlantillaInvalida}
          disabled={disabled}
          onChange={(nombrePlantilla) => onChange({ ...adaptacion, nombrePlantilla })}
          onBlur={() => setTocoNombrePlantilla(true)}
        />
      )}
      </div>

      {cuestionario &&
        (actividadId > 0 ? (
          <CamposAdaptacionCuestionario
            indice={index}
            borrador={borradorCuestionario}
            disabled={disabled}
            duracionBase={cuestionario.duracionBase}
            totalGeneral={cuestionario.totalGeneral}
            puntajesGenerales={cuestionario.puntajesGenerales}
            ventana={cuestionario.ventana}
            intentoGuardar={submissionAttempts > 0}
            onChange={(siguiente) => onChange({ ...adaptacion, cuestionario: siguiente })}
          />
        ) : (
          <p className="text-muted-foreground mt-4 text-sm">
            Guarde la actividad y su cuestionario para adaptarlo por estudiante.
          </p>
        ))}

      {!cuestionario && adaptacion.versionModificada === "archivo" && (
        <>
          {/* `CampoArchivo` ya es un campo con etiqueta flotante: aquí solo se agrupa la lista y el error. */}
          <Field className="mt-4" data-invalid={Boolean(errorArchivo)}>
            {adaptacion.archivos.length >= 3 && <FieldLabel>Archivos de plantilla (hasta 3) *</FieldLabel>}
            {adaptacion.archivos.length > 0 && (
              <ul className="mb-2 flex flex-col gap-1">
                {adaptacion.archivos.map((archivo, archivoIndex) => (
                  <li
                    // Un archivo recién elegido aún no tiene id: cae al `blobUrl`.
                    key={archivo.fkTarchivo ?? archivo.blobUrl}
                    className="flex items-center justify-between gap-2 rounded-sm border px-2 py-1 text-sm"
                  >
                    <span className="truncate">{archivo.nombre}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {archivo.fkTarchivo !== undefined && !archivo.blobUrl && (
                        <VerPlantillaAdaptacion archivoId={archivo.fkTarchivo} />
                      )}
                      <SoloEdicion>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              color="neutral"
                              size="icon-sm"
                              type="button"
                              aria-label={`Quitar ${archivo.nombre}`}
                              disabled={disabled}
                              onClick={() => {
                                if (archivo.blobUrl) URL.revokeObjectURL(archivo.blobUrl)
                                onChange({
                                  ...adaptacion,
                                  archivos: adaptacion.archivos.filter((_, i) => i !== archivoIndex),
                                })
                              }}
                            />
                          }
                        >
                          <RemoveCircleOutlineIcon />
                        </TooltipTrigger>
                        <TooltipContent>{`Quitar ${archivo.nombre}`}</TooltipContent>
                      </Tooltip>
                      </SoloEdicion>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {adaptacion.archivos.length < 3 && (
              // Sin archivo propio: cada elección se suma a la lista y el campo vuelve a quedar vacío.
              <CampoArchivo
                id={`adaptacion-archivo-${index}`}
                label="Archivos de plantilla (hasta 3) *"
                archivo={null}
                accept={ADAPTACION_ARCHIVO_ACCEPT}
                validar={errorArchivoAdaptacion}
                disabled={disabled}
                onChange={(file) => {
                  if (!file) return
                  const rechazo = errorArchivoAdaptacion(file)
                  if (rechazo) {
                    setErrorArchivo(rechazo)
                    return
                  }
                  setErrorArchivo(null)
                  const nuevo: AdaptacionArchivo = { nombre: file.name, blobUrl: URL.createObjectURL(file) }
                  onChange({ ...adaptacion, archivos: [...adaptacion.archivos, nuevo] })
                }}
              />
            )}
            {errorArchivo && <FieldError errors={[{ message: errorArchivo }]} />}
            {adaptacion.archivos.length === 0 && !errorArchivo && (
              <FieldDescription>
                Hasta 3 archivos — PDF, Word (.doc/.docx), JPG o PNG, máx. 10 MB cada uno.
              </FieldDescription>
            )}
          </Field>
        </>
      )}

      {!cuestionario && adaptacion.versionModificada === "enlace" && (
        <>
          <Field variant="outlined" className="mt-4" data-invalid={enlaceInvalido}>
            <FieldLabel>Enlace de la plantilla</FieldLabel>
            <Input
              type="url"
              placeholder="https://…"
              maxLength={2048}
              value={adaptacion.versionModificadaRef}
              onChange={(e) =>
                onChange({ ...adaptacion, versionModificadaRef: e.target.value })
              }
              onBlur={() => setTocoEnlace(true)}
              aria-invalid={enlaceInvalido}
              disabled={disabled}
            />
            <CharacterCounter value={adaptacion.versionModificadaRef} max={2048} />
            {enlaceInvalido && (
              <FieldError
                errors={[{ message: "Ingresá una URL válida (debe empezar con http:// o https://)." }]}
              />
            )}
          </Field>
        </>
      )}

      {!cuestionario && adaptacion.versionModificada === "biblioteca" && (
        <Field variant="outlined" className="mt-4">
          <FieldLabel>Seleccionar desde su biblioteca</FieldLabel>
          <AdaptacionBibliotecaField
            actividadId={actividadId}
            grupoId={grupoId}
            adaptacion={adaptacion}
            onChange={onChange}
            disabled={disabled}
          />
        </Field>
      )}

      {/* ¿A quién se aplica?: estudiantes de la actividad marcados uno a uno, sin «Todos» (Regla 47);
      marcarlos a todos equivale a todo el grupo y el back lo deriva. */}
      <div className="mt-4 flex flex-col gap-2" data-invalid={estudiantesInvalido || undefined}>
        <label className="text-sm font-medium" htmlFor={`adaptacion-${index}-estudiantes`}>
          ¿A quién se aplica esta adaptación? *
        </label>
        <EstudiantesActividadSelector
          id={`adaptacion-${index}-estudiantes`}
          modo="chips"
          opciones={opcionesEstudiantes.map((o) =>
            conPiar.includes(o.id) ? { ...o, etiquetas: [...(o.etiquetas ?? []), { texto: "PIAR", tono: "info" as const }] } : o,
          )}
          seleccionados={estudiantesSeleccionados}
          onChange={(ids) => {
            setTocoEstudiantes(true)
            onChange({ ...adaptacion, estudiantesIds: ids })
          }}
          permitirTodos={false}
          invalid={estudiantesInvalido}
          disabled={disabled}
          placeholder={matriculas.length === 0 ? `${capitalizar(conArticulo(rotulos.actividad))} todavía no tiene estudiantes` : "Buscar estudiante"}
        />
        {estudiantesInvalido && <FieldError errors={ERROR_OBLIGATORIO} />}
      </div>

      <AjustesPiarSelector
        ajustes={ajustesPiar}
        seleccionados={ajustesMarcados}
        disabled={disabled}
        onChange={(piarAjusteIds) => onChange({ ...adaptacion, piarAjusteIds })}
      />
    </li>
  )
}

/** Seguimiento solo aparece con alguna adaptación registrada. */
export function SeguimientoSection({ form, disabled }: { form: FormActividad; disabled: boolean }) {
  // Solo se monta con referente no formativo, por eso `false`.
  const tipoEvidenciaInvalido = useErrorObligatorio(
    form,
    useSelector(form.store, (state) => faltaTipoEvidencia(state.values, false)),
  )
  const { data: tiposEvidencia = [] } = useQuery(selectCategoryQueryOptions("TIPO_EVIDENCIA"))
  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)
  const observacionesInvalidas = useSelector(form.store, (state) =>
    observacionesCaracteresInvalidos(state.values, false).join(""),
  )
  return (
    <form.Subscribe selector={(state) => state.values.adaptaciones.length > 0}>
      {(hasAdaptaciones) =>
        !hasAdaptaciones ? null : (
          <Card className="gap-4 p-4">
            <h3 className="text-base font-semibold">Seguimiento</h3>

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        <form.Field name="generaEvidencias">
          {(field) => (
            <>
              <Field variant="outlined">
                <FieldLabel htmlFor={field.name}>¿Genera evidencias?</FieldLabel>
                <Select
                  value={field.state.value ? "si" : "no"}
                  onValueChange={(value) => field.handleChange(value === "si")}
                  disabled={disabled}
                >
                  <SelectTrigger id={field.name}>
                    <SelectValue>{(value) => (value === "si" ? "Sí" : "No")}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="si">Sí</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              {/* Deshabilitado (no oculto) cuando no genera evidencias. */}
              <form.Field name="tipoEvidencia">
                {(tipoField) => (
                  <Field variant="outlined" data-invalid={tipoEvidenciaInvalido}>
                    <FieldLabel htmlFor={tipoField.name}>Tipo de evidencia{field.state.value ? " *" : ""}</FieldLabel>
                    <Select
                      value={tipoField.state.value}
                      onValueChange={(v) => v && tipoField.handleChange(v)}
                      disabled={!field.state.value || disabled}
                    >
                      <SelectTrigger id={tipoField.name} aria-invalid={tipoEvidenciaInvalido}>
                        <SelectValue />
                      </SelectTrigger>
                      {/* Valores = `nombre` de `TIPO_EVIDENCIA`, servido por el back. */}
                      <SelectContent>
                        {tiposEvidencia.map((t) => (
                          <SelectItem key={t.pk_lista_valor} value={t.nombre}>
                            {t.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {tipoEvidenciaInvalido && <FieldError errors={ERROR_OBLIGATORIO} />}
                  </Field>
                )}
              </form.Field>
            </>
          )}
        </form.Field>
      </div>

      <form.Field name="observaciones">
        {(field) => (
          <Field
            variant="outlined"
            data-invalid={Boolean(observacionesInvalidas) && (field.state.meta.isTouched || submissionAttempts > 0)}
          >
            <FieldLabel htmlFor={field.name}>Observaciones del docente</FieldLabel>
            <Textarea kind="texto-largo" className={TEXTAREA_OUTLINED}
              id={field.name}
              rows={4}
              placeholder="Ej: Reforzar con ejemplos del contexto local, revisar individualmente la participación de los estudiantes con bajo rendimiento…"
              maxLength={OBSERVACIONES_DOCENTE_MAX}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={Boolean(observacionesInvalidas) && (field.state.meta.isTouched || submissionAttempts > 0)}
              disabled={disabled}
            />
            {/* Misma regla de caracteres que los textos de la unidad (PLAIN_TEXT_PUNCT_PATTERN). */}
            {observacionesInvalidas && (field.state.meta.isTouched || submissionAttempts > 0) && (
              <FieldError
                errors={[
                  {
                    message: `Solo se admiten letras, números, espacios, guiones, apóstrofos y . , : ; ¿ ? ¡ ! ( ). Quita: ${[...observacionesInvalidas].map((c) => (c.trim() ? `"${c}"` : "salto o tabulación")).join(" ")}`,
                  },
                ]}
              />
            )}
            <CharacterCounter value={field.state.value ?? ""} max={OBSERVACIONES_DOCENTE_MAX} />
          </Field>
        )}
      </form.Field>
          </Card>
        )
      }
    </form.Subscribe>
  )
}
