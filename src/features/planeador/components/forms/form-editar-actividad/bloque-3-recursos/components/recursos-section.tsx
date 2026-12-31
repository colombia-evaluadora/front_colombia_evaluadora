import { useState } from "react"
import { useSelector } from "@tanstack/react-form"
import { Link } from "@tanstack/react-router"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { CharacterCounter } from "@/components/ui/character-counter"
import { cn } from "@/lib/utils"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ControlPointIcon, EyeIcon, FolderOpenIcon, RemoveCircleOutlineIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDominioMaterialCatalog } from "@/features/planeador/api/query/catalogos-lista-valor"
import { useProgramacionActividadQuery } from "@/features/planeador/api/query/use-programacion-actividad-query"
import type { Actividad, Recurso, RecursoTipo } from "@/features/planeador/api/types/actividad"
import { DialogBibliotecaRecursos } from "@/features/planeador/components/dialogs/dialog-biblioteca-recursos"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import { plural } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { MaterialForm, type RecursoDraft } from "@/features/planeador/components/forms/form-editar-actividad/bloque-3-recursos/components/material-form"
import { RECURSO_MAX_ITEMS } from "@/features/planeador/components/forms/form-editar-actividad/bloque-3-recursos/lib/material-validaciones"
import { saveActividadFormDraft, type ActividadFormDraftKey } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/actividad-form-draft"
import { TEXTAREA_OUTLINED, RECURSO_PRESENTACION } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { cryptoId } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import { SoloEdicion } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/solo-edicion"
import { useSoloLecturaActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/solo-lectura-context"

/** Bloque 3, primera mitad: «Materiales requeridos» (texto libre de hasta 500, sin adjuntos). */
export function MaterialesSection({ form, disabled }: { form: FormActividad; disabled: boolean }) {
  return (
    <form.Field name="materiales">
      {(field) => (
        <Field variant="outlined">
          <FieldLabel htmlFor={field.name}>Materiales requeridos</FieldLabel>
          <Textarea
            className={TEXTAREA_OUTLINED}
            id={field.name}
            name={field.name}
            placeholder="Ej: Cuadernos, colores, regla"
            maxLength={500}
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            rows={3}
            disabled={disabled}
          />
          <CharacterCounter value={field.state.value} max={500} />
        </Field>
      )}
    </form.Field>
  )
}

/** `valor` de la lista TIPO_RECURSO (`listas.tiposFuente`) → tipo del modelo. */
const TIPO_POR_VALOR: Record<string, RecursoTipo> = { ARCHIVO: "Archivo", URL: "URL", REPOSITORIO: "Unidad virtual" }


/**
 * Bloque 3, segunda mitad: «Materiales de apoyo» (hasta 10, Regla 84). Tabla con Nombre, Tipo - Fuente y
 * Archivo o URL; el tipo sale de la lista que sirve la configuración y, si el back rechaza el guardado,
 * se muestra su mensaje.
 */
export function RecursosSection({
  form,
  draftKey,
  disabled,
  actividadId,
}: {
  form: FormActividad
  draftKey: ActividadFormDraftKey
  disabled: boolean
  /** 0 mientras la actividad no se guardó: la biblioteca exige una actividad existente. */
  actividadId: number
}) {
  const rotulos = useRotulos()
  // Grupo del form: ancla de la biblioteca al crear, cuando la actividad aún no existe.
  const grupoId = useSelector(form.store, (state) => state.values.grupoId)
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId)
  const unidadId = useSelector(form.store, (state) => state.values.unidad.id)
  const recursos = useSelector(form.store, (state) => state.values.recursos as Recurso[])
  const limiteAlcanzado = recursos.length >= RECURSO_MAX_ITEMS
  const soloLectura = useSoloLecturaActividad()

  // Tipo - Fuente: la lista que sirve la configuración (TLISTA_VALOR TIPO_RECURSO).
  const { data: programacion } = useProgramacionActividadQuery(grupoId, asignaturaId, unidadId)
  const tiposFuente = (programacion?.listas.tiposFuente ?? []).filter((t) => TIPO_POR_VALOR[t.valor] != null)
  const nombreDelTipo = (tipo: RecursoTipo) =>
    tiposFuente.find((t) => TIPO_POR_VALOR[t.valor] === tipo)?.nombre ?? RECURSO_PRESENTACION[tipo].label

  // Mismo catálogo de dominios del backend (Regla 84). `undefined` mientras carga: no bloquea.
  const { data: dominiosUrl } = useDominioMaterialCatalog("DOMINIO_MATERIAL_URL")
  const { data: dominiosRepositorio } = useDominioMaterialCatalog("DOMINIO_MATERIAL_REPOSITORIO")
  const dominiosDe = (tipo: RecursoTipo) => (tipo === "Unidad virtual" ? dominiosRepositorio : dominiosUrl)

  const [agregando, setAgregando] = useState(false)
  const [bibliotecaOpen, setBibliotecaOpen] = useState(false)

  function agregar(recurso: RecursoDraft) {
    const lista = form.getFieldValue("recursos") as Recurso[]
    if (lista.length >= RECURSO_MAX_ITEMS) return
    form.setFieldValue("recursos", [...lista, { id: cryptoId(), ...recurso }])
    setAgregando(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">
          Materiales de apoyo{" "}
          <span className="text-muted-foreground font-normal">
            ({recursos.length} de {RECURSO_MAX_ITEMS})
          </span>
        </h4>
        <SoloEdicion>
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    color="primary"
                    size="icon-sm"
                    type="button"
                    onClick={() => setBibliotecaOpen(true)}
                    aria-label="Adjuntar desde biblioteca"
                    // La biblioteca necesita la actividad (edición) o el grupo (alta); sin ninguno el backend da 400.
                    disabled={disabled || limiteAlcanzado || (actividadId <= 0 && !grupoId)}
                  />
                }
              >
                <FolderOpenIcon />
              </TooltipTrigger>
              <TooltipContent>
                {actividadId > 0 || grupoId
                  ? "Adjuntar desde biblioteca"
                  : `Elija el grupo para ver los archivos de ${plural(rotulos.actividad)} anteriores`}
              </TooltipContent>
            </Tooltip>
            <Button
              variant="outline"
              color="neutral"
              size="sm"
              type="button"
              disabled={disabled || limiteAlcanzado || agregando}
              onClick={() => setAgregando(true)}
            >
              <ControlPointIcon data-icon="inline-start" />
              Agregar material
            </Button>
          </div>
        </SoloEdicion>
      </div>

      {limiteAlcanzado && !soloLectura && (
        <p className="text-muted-foreground text-sm">
          Alcanzó el máximo de {RECURSO_MAX_ITEMS} materiales de apoyo. Quite alguno para agregar otro.
        </p>
      )}

      {agregando && (
        <MaterialForm
          tiposFuente={tiposFuente.map((t) => ({ tipo: TIPO_POR_VALOR[t.valor]!, nombre: t.nombre }))}
          dominiosDe={dominiosDe}
          disabled={disabled}
          onAgregar={agregar}
          onCancelar={() => setAgregando(false)}
        />
      )}

      {recursos.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo - Fuente</TableHead>
              <TableHead>Archivo o URL</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {recursos.map((recurso, index) => {
              const { Icon, bg, text } = RECURSO_PRESENTACION[recurso.tipo]
              const esHttps = recurso.url.startsWith("https://")
              return (
                <TableRow key={recurso.id}>
                  <TableCell className="font-medium whitespace-normal [overflow-wrap:anywhere]" title={recurso.descripcion}>
                    {recurso.descripcion || "(sin nombre)"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="soft" className={cn("text-xs", bg, text)}>
                      <Icon data-icon="inline-start" />
                      {nombreDelTipo(recurso.tipo)}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-normal [overflow-wrap:anywhere]" title={recurso.fuente || recurso.url}>
                    {recurso.tipo !== "Archivo" && esHttps ? (
                      // Toda URL guardada se abre en otra pestaña y sin opener (Regla 84).
                      <a href={recurso.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        {recurso.url}
                      </a>
                    ) : (
                      recurso.fuente || recurso.url || "(sin archivo)"
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              color="neutral"
                              size="icon-sm"
                              type="button"
                              aria-label="Ver recurso"
                              nativeButton={!(recurso.url || recurso.archivoId !== undefined)}
                              render={
                                // Un material guardado no tiene `url`: se previsualiza por `archivoId`.
                                recurso.url || recurso.archivoId !== undefined ? (
                                  <Link
                                    to={paths.app.planeadorRecursoPreview.getHref()}
                                    search={{
                                      tipo: recurso.tipo,
                                      url: recurso.url,
                                      fuente: recurso.fuente,
                                      titulo: recurso.titulo,
                                      descripcion: recurso.descripcion,
                                      archivoId: recurso.archivoId,
                                    }}
                                    // "Ver recurso" desmonta el form: se guarda un borrador para restaurarlo al volver.
                                    onClick={() => saveActividadFormDraft(draftKey, form.state.values as Actividad)}
                                  />
                                ) : undefined
                              }
                            />
                          }
                        >
                          <EyeIcon />
                        </TooltipTrigger>
                        <TooltipContent>Ver recurso</TooltipContent>
                      </Tooltip>
                      <SoloEdicion>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                color="neutral"
                                size="icon-sm"
                                type="button"
                                aria-label="Quitar material"
                                disabled={disabled}
                                onClick={() => {
                                  const lista = (form.getFieldValue("recursos") as Recurso[]).slice()
                                  lista.splice(index, 1)
                                  form.setFieldValue("recursos", lista)
                                }}
                              />
                            }
                          >
                            <RemoveCircleOutlineIcon />
                          </TooltipTrigger>
                          <TooltipContent>Quitar material</TooltipContent>
                        </Tooltip>
                      </SoloEdicion>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      {/* Se le pasan los recursos actuales para excluir duplicados. */}
      <DialogBibliotecaRecursos
        open={bibliotecaOpen}
        onOpenChange={setBibliotecaOpen}
        actividadId={actividadId}
        grupoId={grupoId ?? 0}
        recursosActuales={recursos}
        onSelect={(recurso) => agregar(recurso)}
      />
    </div>
  )
}
