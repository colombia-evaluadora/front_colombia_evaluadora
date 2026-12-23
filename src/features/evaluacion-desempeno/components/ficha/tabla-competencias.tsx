"use no memo"

import type { ReactNode } from "react"
import { useStore } from "@tanstack/react-form"
import type { ColumnDef } from "@tanstack/react-table"

import { Field, FieldError } from "@/components/ui/field"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { isFieldInvalid, toFieldErrors } from "@/lib/forms"

import { SubjectsMultiSelect } from "@/features/establishment/academic-period/components/fields/subjects-multi-select"
import type { EvidenciaAsociada, TipoCompetencia } from "@/features/evaluacion-desempeno/api/types"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import type { FormCompetencias } from "@/features/evaluacion-desempeno/hooks/use-form-competencias"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { SUSTENTO_MAX } from "@/features/evaluacion-desempeno/lib/valoracion"

/** Lo que se muestra de cada competencia del protocolo congelado. */
export interface CompetenciaFila {
  id: number
  nombre: string
  tipo: TipoCompetencia
  areaGestion: string | null
}

/** «Funcional · Académica» bajo el nombre de la competencia (D.2.FIC.5). */
export function SubtituloCompetencia({ tipo, areaGestion }: { tipo: TipoCompetencia; areaGestion: string | null }) {
  const tipos = useLista("ED_TIPO_COMPETENCIA")
  const areas = useLista("ED_AREA_GESTION")
  return <span className="text-xs text-muted-foreground">{[tipos.etiqueta(tipo), ...(areaGestion ? [areas.etiqueta(areaGestion)] : [])].join(" · ")}</span>
}

function CeldaCompetencia({ c }: { c: CompetenciaFila }) {
  return (
    <span className="flex flex-col gap-0.5 whitespace-normal">
      <span>{c.nombre}</span>
      <SubtituloCompetencia tipo={c.tipo} areaGestion={c.areaGestion} />
    </span>
  )
}

/**
 * Tabla editable de las competencias (D.2.FIC.5 y 20): puntaje (1 a 100), sustento (20 a 1000, con contador) y las
 * evidencias de la carpeta como chips. Los encabezados dicen el rango, como la preliminar del prototipo.
 */
export function TablaCompetenciasEditable({
  form,
  competencias,
  evidencias,
  etiquetas,
  deshabilitado,
}: {
  form: FormCompetencias
  competencias: CompetenciaFila[]
  evidencias: EvidenciaAsociada[]
  etiquetas: { puntaje: string; sustento: string; evidencias: string }
  deshabilitado?: boolean
}) {
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const opciones = evidencias.map((x) => ({ id: x.id, label: x.descripcion }))
  // En una sola línea y con el `*` después del texto (CLAUDE.md §13).
  const encabezado = (texto: string, obligatorio = false): ReactNode => (
    <span className="whitespace-nowrap">
      {texto}
      {obligatorio ? <span className="text-red">*</span> : null}
    </span>
  )
  return (
    <Table className="min-w-5xl table-fixed [&_td]:align-top">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-[20%] text-foreground">Competencia</TableHead>
          {/* Ancho para que el título del puntaje quepa en una línea («Puntaje sugerido (1 a 100)» es el más largo). */}
          <TableHead className={cn("text-foreground", etiquetas.puntaje.length > 18 ? "w-60" : "w-48")}>{encabezado(etiquetas.puntaje, true)}</TableHead>
          <TableHead className="text-foreground">{encabezado(etiquetas.sustento, true)}</TableHead>
          <TableHead className="w-[31%] text-foreground">{encabezado(etiquetas.evidencias)}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {competencias.map((c, i) => (
          <TableRow key={c.id} className="hover:bg-transparent">
            <TableCell className="pt-5">
              <CeldaCompetencia c={c} />
            </TableCell>
            <TableCell>
              <form.AppField name={`competencias[${i}].puntaje`}>
                {(f) => <f.NumberField label={`Puntaje de ${c.nombre}`} hideLabel maxDigits={3} placeholder="Agregar" disabled={deshabilitado} />}
              </form.AppField>
            </TableCell>
            <TableCell className="whitespace-normal">
              <form.AppField name={`competencias[${i}].sustento`}>
                {(f) => (
                  <f.TextareaField
                    label={`Sustento de ${c.nombre}`}
                    hideLabel
                    rows={2}
                    maxLength={SUSTENTO_MAX}
                    placeholder="Agregar"
                    disabled={deshabilitado}
                  />
                )}
              </form.AppField>
            </TableCell>
            <TableCell className="whitespace-normal">
              <form.Field name={`competencias[${i}].evidencias`}>
                {(f) => (
                  <Field variant="outlined" data-invalid={isFieldInvalid(f, intentos) || undefined}>
                    <SubjectsMultiSelect
                      id={`evidencias-${c.id}`}
                      options={opciones}
                      value={f.state.value}
                      onChange={(v) => f.handleChange(v)}
                      placeholder="Seleccione evidencias"
                      emptyMessage="La carpeta no tiene evidencias."
                      disabled={deshabilitado}
                    />
                    {isFieldInvalid(f, intentos) ? <FieldError errors={toFieldErrors(f.state.meta.errors)} /> : null}
                  </Field>
                )}
              </form.Field>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Fila de solo lectura (valoración registrada o preliminar enviada, D.2.FIC.20a). */
export interface FilaLectura extends CompetenciaFila {
  puntaje: number | null
  sustento: string
  evidencias: EvidenciaAsociada[]
  /** Código de `ED_NIVEL_DESEMPENO`; sin él no se muestra la columna. */
  nivel?: string | null
}

/** Tabla de solo lectura de las competencias: «Puntaje sugerido» en la preliminar, «Puntaje» y «Nivel» en la valoración. */
export function TablaCompetenciasLectura({
  filas,
  etiquetaPuntaje,
  conNivel,
  storageKey,
}: {
  filas: FilaLectura[]
  etiquetaPuntaje: string
  conNivel?: boolean
  storageKey: string
}) {
  const niveles = useLista("ED_NIVEL_DESEMPENO")
  const columnas: ColumnDef<FilaLectura>[] = [
    {
      id: "competencia",
      accessorKey: "nombre",
      header: "Competencia",
      meta: { label: "Competencia" },
      enableSorting: false,
      cell: ({ row }) => <CeldaCompetencia c={row.original} />,
    },
    {
      id: "puntaje",
      accessorKey: "puntaje",
      header: () => <span className="block text-center">{etiquetaPuntaje}</span>,
      meta: { label: etiquetaPuntaje },
      enableSorting: false,
      cell: ({ row }) => <span className="block text-center font-semibold tabular-nums">{row.original.puntaje ?? "—"}</span>,
    },
    ...(conNivel
      ? [
          {
            id: "nivel",
            accessorKey: "nivel",
            header: "Nivel",
            meta: { label: "Nivel" },
            enableSorting: false,
            cell: ({ row }) => niveles.etiqueta(row.original.nivel),
          } satisfies ColumnDef<FilaLectura>,
        ]
      : []),
    {
      id: "sustento",
      accessorKey: "sustento",
      header: "Sustento",
      meta: { label: "Sustento" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.sustento || "—"}</span>,
    },
    {
      id: "evidencias",
      accessorFn: (f) => f.evidencias.map((x) => x.descripcion).join(", "),
      header: "Evidencias asociadas",
      meta: { label: "Evidencias asociadas" },
      enableSorting: false,
      cell: ({ row }) => (
        <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.evidencias.map((x) => x.descripcion).join(", ") || "—"}</span>
      ),
    },
  ]
  return (
    <TablaFicha
      columnas={columnas}
      datos={filas}
      getRowId={(f) => String(f.id)}
      storageKey={storageKey}
      isPending={false}
      onRetry={() => {}}
      vacio="No hay competencias."
    />
  )
}
