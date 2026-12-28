import { useSelector } from "@tanstack/react-form"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import {
  conArticulo,
  enMinuscula,
  plural,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { useReferenteCurricularQuery } from "@/features/planeador/api/query/use-referente-curricular-query"
import type { MetodoCalculo, UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { useSoloLecturaActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/solo-lectura-context"
import { SoloEdicion } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/solo-edicion"
import { CrearUnidadPopover } from "./crear-unidad-popover"

/** "Unidad temática asociada" depende de Grado + Asignatura: va después en el grid. */
export function UnidadAsociadaSection({
  form,
  unidades,
  onCrearUnidad,
  disabled,
  onEvidenciasLimpiadas,
}: {
  form: FormActividad
  unidades: UnidadTematica[]
  disabled: boolean
  /** Había evidencias marcadas y cambiar la unidad las limpió: el Bloque 2 lo avisa (FRM.5). */
  onEvidenciasLimpiadas?: () => void
  onCrearUnidad: (data: {
    nombre: string
    contenidos: string[]
    objetivos: string[]
    descripcion: string
    enunciadosDba: { id: number; text: string }[]
    metodoCalculo: MetodoCalculo
    gradoId: number | undefined
    grado: string
    asignaturaId: number | undefined
    asignatura: string
  }) => Promise<UnidadTematica>
}) {
  const soloLectura = useSoloLecturaActividad()
  // El rótulo depende del nivel educativo del Grado elegido ("Proyecto pedagógico" en
  // Preescolar); con Grado elegido hay a lo sumo un instrumento en `unidadTabs`.
  const rotulos = useRotulos()
  // El enfoque formativo lo decide el referente de Grado + Asignatura, no
  // `UnidadTematica.enfoquePedagogico` (siempre llega "Evaluativo").
  const gradoIdSel = useSelector(form.store, (state) => state.values.gradoId)
  const asignaturaIdSel = useSelector(form.store, (state) => state.values.asignaturaId)
  const { data: referenteActual } = useReferenteCurricularQuery(gradoIdSel, asignaturaIdSel)
  const referenteAviso = useSelector(form.store, (state) => state.values.referenteAviso)

  return (
    <>
        <form.Subscribe
          selector={(state) => `${state.values.grado}/${state.values.asignatura}/${state.values.gradoId}`}
        >
          {() => {
            // Depende de Grado + Asignatura, no del grupo: una unidad se identifica por (asignatura, grado).
            const grado = form.getFieldValue("grado")
            const asignatura = form.getFieldValue("asignatura")
            // Se chequean los ids (como `CrearUnidadPopover`), no los labels: el detalle real
            // puede traer labels sin ids.
            const gradoId = form.getFieldValue("gradoId")
            const asignaturaId = form.getFieldValue("asignaturaId")
            const hasGradoAsignatura = gradoId != null && asignaturaId != null
            const unidadesDelGradoTodas = hasGradoAsignatura
              ? unidades.filter((u) => u.grado === grado && u.asignatura === asignatura)
              : []
            // FRM.10: con el referente inactivo solo se puede cambiar a una unidad del vigente.
            const idsVigente = referenteAviso?.unidades ? new Set(referenteAviso.unidades.map((u) => u.pk)) : null
            const unidadesDelGrado = idsVigente
              ? unidadesDelGradoTodas.filter((u) => idsVigente.has(u.id) || u.id === form.getFieldValue("unidad").id)
              : unidadesDelGradoTodas
            const nombreVigente = referenteAviso?.referenteVigente?.nombre
            const etiquetaUnidad = (u: UnidadTematica) =>
              idsVigente && nombreVigente && idsVigente.has(u.id) ? `${u.nombre} (${nombreVigente})` : u.nombre

            const instrumentoLabel = rotulos.unidad

            return (
              <form.Field name="unidad">
                {(field) => (
                  <div className="flex flex-col gap-1">
                  {/* `gap-0` y bordes/redondeados anulados: select + botón se leen como un split-button. */}
                  <div className="flex items-end gap-0">
                    <Field
                      variant="outlined"
                      // En solo lectura el "+" no se renderiza y el select recupera sus esquinas.
                      className={cn(
                        "min-w-0 flex-1",
                        !soloLectura && "[&_[data-slot=select-trigger]]:rounded-r-none [&_[data-slot=select-trigger]]:border-r-0",
                      )}
                    >
                      <FieldLabel htmlFor={field.name} className="truncate" title={instrumentoLabel}>
                        {instrumentoLabel}
                      </FieldLabel>
                      <Select
                        // `0` es el sentinel de "sin unidad" (ningún PK real es 0).
                        value={field.state.value.id === 0 ? "__none__" : String(field.state.value.id)}
                        disabled={disabled || !hasGradoAsignatura}
                        onValueChange={(value) => {
                          // `__none__` ("Seleccione") se maneja aparte para poder vaciar el campo;
                          // se guarda `0` como "sin unidad".
                          if (value === "__none__") {
                            if (form.getFieldValue("evidenciasIds").length > 0) onEvidenciasLimpiadas?.()
                            field.handleChange({ id: 0, nombre: "" })
                            form.setFieldValue("evidenciasIds", [])
                            form.setFieldValue("criteriosUnidadIds", [])
                            form.setFieldValue("ponderacion", 0)
                            form.setFieldValue("notaMaxima", undefined)
                            return
                          }
                          const next = unidadesDelGrado.find((u) => String(u.id) === value)
                          if (!next) return
                          field.handleChange({ id: next.id, nombre: next.nombre })
                          // Al cambiar de unidad el backend suelta las evidencias/criterios de la
                          // anterior y exige marcar los de la nueva (Regla 36, QA 73): no arrastrarlos.
                          if (form.getFieldValue("evidenciasIds").length > 0) onEvidenciasLimpiadas?.()
                          form.setFieldValue("evidenciasIds", [])
                          form.setFieldValue("criteriosUnidadIds", [])
                          // Regla: una unidad de enfoque formativo no admite actividades sumativas, así que se
                          // apaga `esEvaluativa` de inmediato. Usa `referenteActual`, no `next.enfoquePedagogico`.
                          if (referenteActual?.esFormativo) {
                            form.setFieldValue("esEvaluativa", false)
                          }
                          // `ponderacion`/`notaMaxima` dependen del `metodoCalculo` de la unidad: se limpian
                          // para no mandar un valor de la unidad anterior.
                          if (next.metodoCalculo !== "Ponderado") form.setFieldValue("ponderacion", 0)
                          if (next.metodoCalculo !== "Suma de puntos") form.setFieldValue("notaMaxima", undefined)
                        }}
                      >
                        <SelectTrigger id={field.name}>
                          <SelectValue
                            placeholder={hasGradoAsignatura ? "Seleccione" : `Elegí grado/${enMinuscula(rotulos.area)} primero`}
                          >
                            {(value) => {
                              const elegida = unidadesDelGrado.find((u) => String(u.id) === value)
                              return elegida ? etiquetaUnidad(elegida) : `Sin ${enMinuscula(rotulos.unidad)}`
                            }}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">{`Sin ${enMinuscula(rotulos.unidad)}`}</SelectItem>
                          {unidadesDelGrado.map((u) => (
                            <SelectItem key={u.id} value={String(u.id)}>
                              {etiquetaUnidad(u)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <SoloEdicion>
                    <CrearUnidadPopover
                      className="rounded-l-none border-l-0"
                      gradoId={form.getFieldValue("gradoId")}
                      asignaturaId={form.getFieldValue("asignaturaId")}
                      disabled={disabled || !hasGradoAsignatura}
                      onCreate={async (data) => {
                        // La unidad ya existe con id real cuando se asigna; hereda Grado/Asignatura de la actividad.
                        const nueva = await onCrearUnidad({
                          ...data,
                          gradoId: form.getFieldValue("gradoId"),
                          grado,
                          asignaturaId: form.getFieldValue("asignaturaId"),
                          asignatura,
                        })
                        field.handleChange({ id: nueva.id, nombre: nueva.nombre })
                        if (form.getFieldValue("evidenciasIds").length > 0) onEvidenciasLimpiadas?.()
                        form.setFieldValue("evidenciasIds", [])
                        form.setFieldValue("criteriosUnidadIds", [])
                      }}
                    />
                    </SoloEdicion>
                  </div>
                  <FieldDescription>
                    {nombreVigente && idsVigente
                      ? `Solo ${plural(rotulos.unidad)} del Referente vigente: ${nombreVigente}.`
                      : `Opcional: ${conArticulo(rotulos.actividad)} puede crearse sin ${enMinuscula(rotulos.unidad)}.`}
                  </FieldDescription>
                  </div>
                )}
              </form.Field>
            )
          }}
        </form.Subscribe>
    </>
  )
}
