import { useSelector } from "@tanstack/react-form"
import { FieldError } from "@/components/ui/field"
import type { ListaCotejo, ListaCotejoItem } from "@/features/planeador/api/types/actividad"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { cryptoId } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import { CeldaPuntaje, CeldaTexto } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/celdas"
import { TablaEditable, type ColumnaEditable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/tabla-editable"
import {
  ELEMENTO_DESCRIPCION_MAX,
  ELEMENTO_DESCRIPCION_MIN,
  formatoPuntaje,
} from "@/features/planeador/lib/instrumento-faltantes"

/**
 * Lista de cotejo (BL5.7, y BL5.8 con «Otro»): tabla de elementos con su descripción y su puntaje; el
 * total posible es la suma de los puntajes y es de solo lectura. Al calificar solo se marca Cumple o
 * No cumple por elemento. El puntaje es obligatorio y mayor que 0 (Regla 99).
 */
export function ListaCotejoSection({
  form,
  disabled,
  titulo = "Elementos de verificación",
  totalEtiqueta = "Total posible (calculado)",
}: {
  form: FormActividad
  disabled: boolean
  titulo?: string
  totalEtiqueta?: string
}) {
  // Tras un intento de guardar, los elementos marcan sus obligatorios aunque no se hayan tocado.
  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)

  return (
    <form.Field
      name="listaCotejo"
      validators={{
        onChange: ({ value }) =>
          (value as ListaCotejo).items.length === 0
            ? { message: "Agrega al menos un elemento de la lista de cotejo." }
            : undefined,
      }}
    >
      {(field) => {
        const listaCotejo = field.state.value as ListaCotejo
        const items = listaCotejo.items
        const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
        const mostrarErrores = submissionAttempts > 0
        const cambiar = (nuevos: ListaCotejoItem[]) => field.handleChange({ ...listaCotejo, items: nuevos })
        const cambiarItem = (indice: number, patch: Partial<ListaCotejoItem>) =>
          cambiar(items.map((it, i) => (i === indice ? { ...it, ...patch } : it)))
        const totalPosible = items.reduce((suma, it) => suma + (Number.isFinite(it.ponderacion) ? (it.ponderacion as number) : 0), 0)

        const columnas: ColumnaEditable<ListaCotejoItem>[] = [
          {
            id: "numero",
            titulo: "#",
            className: "w-10 text-muted-foreground",
            render: (_, i) => <span className="inline-block pt-2 text-sm">{i + 1}</span>,
          },
          {
            id: "descripcion",
            titulo: "Descripción del elemento",
            requerida: true,
            render: (it, i) => (
              <CeldaTexto
                value={it.descripcion}
                onChange={(descripcion) => cambiarItem(i, { descripcion })}
                etiqueta={`Descripción del elemento ${i + 1}`}
                minLength={ELEMENTO_DESCRIPCION_MIN}
                maxLength={ELEMENTO_DESCRIPCION_MAX}
                disabled={disabled}
                mostrarErrores={mostrarErrores}
              />
            ),
          },
          {
            id: "puntaje",
            titulo: "Puntaje del elemento",
            requerida: true,
            className: "w-40",
            render: (it, i) => (
              <CeldaPuntaje
                value={it.ponderacion}
                onChange={(ponderacion) => cambiarItem(i, { ponderacion })}
                etiqueta={`Puntaje del elemento ${i + 1}`}
                positivo
                disabled={disabled}
                mostrarErrores={mostrarErrores}
              />
            ),
          },
        ]

        return (
          <div className="flex flex-col gap-2" data-invalid={isInvalid || undefined} tabIndex={-1}>
            <h4 className="text-sm font-medium">
              <span className="text-red">* </span>
              {titulo}
            </h4>
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
            <TablaEditable
              filas={items}
              columnas={columnas}
              etiquetaQuitar={(_, i) => `Quitar elemento ${i + 1}`}
              onQuitar={(i) => cambiar(items.filter((_, j) => j !== i))}
              textoAgregar="Agregar elemento"
              onAgregar={() => cambiar([...items, { id: cryptoId(), descripcion: "" }])}
              disabled={disabled}
              pie={
                items.length > 0 && (
                  <div className="flex flex-col items-end gap-1 text-sm">
                    <p>
                      {totalEtiqueta}: <strong>{formatoPuntaje(totalPosible)}</strong>
                    </p>
                    <p className="text-muted-foreground">Al calificar se marca Cumple o No cumple por elemento.</p>
                  </div>
                )
              }
            />
          </div>
        )
      }}
    </form.Field>
  )
}
