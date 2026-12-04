"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Input } from "@/components/ui/input"
import { getErrorMessage } from "@/lib/api-client"
import { toDigitsOnly } from "@/lib/text-input"

import type { ListaValor } from "@/features/administration/listas-valor/api/types/lista-valor"
import {
  CORTES,
  EDAD_MAX,
  EDAD_MIN,
  formatDiferencia,
  validarCortes,
  type Cortes,
  type CortesGrado,
  type EdadGrado,
} from "@/features/administration/parametros-edad/api/types"
import { EscalaSituacion } from "@/features/administration/parametros-edad/components/escala-situacion"
import {
  ACCIONES_SIZE,
  AccionesFila,
  ErrorCampo,
  SelectFila,
  TablaParametros,
  type FilaParametro,
} from "@/features/administration/parametros-edad/components/tabla-parametros"

/** id de la fila de alta, que aún no tiene grado. */
const NUEVO = "nuevo"

type CampoCorte = keyof Cortes

/** Fila en edición: `grado` null = alta. Un corte vacío = rige el corte por defecto. */
interface Edicion {
  grado: string | null
  nuevoGrado: string
  edad: string
  cortes: Record<CampoCorte, string>
}

/** Deja el signo menos inicial y hasta dos dígitos: los cortes son ±años. */
function toEnteroConSigno(value: string) {
  const negativo = value.trimStart().startsWith("-") || value.trimStart().startsWith("−")
  return (negativo ? "-" : "") + value.replace(/\D/g, "").slice(0, 2)
}

/**
 * S.5.EDI.1: la edad recomendada se agrega y modifica en la fila, como en el prototipo. Los cortes propios del
 * grado (md) van en la misma fila: vacíos, rige el corte por defecto. La regla de la fila sigue lo escrito.
 */
export function TablaEdades({
  filas,
  opciones,
  defecto,
  puedeEditar,
  guardando,
  onGuardar,
}: {
  filas: EdadGrado[]
  opciones: ListaValor[]
  /** Cortes por defecto: rigen donde el grado no tiene uno propio. */
  defecto: Cortes
  puedeEditar: boolean
  guardando: boolean
  onGuardar: (grado: string, edad: number, cortes: CortesGrado, nuevo: boolean) => Promise<unknown>
}) {
  const [edicion, setEdicion] = useState<Edicion | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Se sigue el orden de la lista GRADO (Prejardín → Undécimo).
  const orden = new Map(opciones.map((o, i) => [String(o.pkListaValor), i]))
  const ordenadas = [...filas].sort(
    (a, b) => (orden.get(a.grado) ?? 999) - (orden.get(b.grado) ?? 999),
  )
  const libres = opciones.filter(
    (o) => o.habilitado && !filas.some((f) => f.grado === String(o.pkListaValor)),
  )

  // Cortes que rigen para el grado: los propios o, si faltan, los por defecto.
  const vigentes = (f: CortesGrado): Cortes => ({
    bajaEdadHasta: f.bajaEdadHasta ?? defecto.bajaEdadHasta,
    preextraedadDesde: f.preextraedadDesde ?? defecto.preextraedadDesde,
    extraedadDesde: f.extraedadDesde ?? defecto.extraedadDesde,
  })

  /** Cortes escritos: todos vacíos = por defecto (null); si hay alguno, deben estar los tres. */
  function leerCortes(e: Edicion): CortesGrado | "incompletos" {
    const valores = CORTES.map((c) => e.cortes[c.campo])
    if (valores.every((v) => v === "")) return { bajaEdadHasta: null, preextraedadDesde: null, extraedadDesde: null }
    if (valores.some((v) => v === "" || v === "-")) return "incompletos"
    return {
      bajaEdadHasta: Number(e.cortes.bajaEdadHasta),
      preextraedadDesde: Number(e.cortes.preextraedadDesde),
      extraedadDesde: Number(e.cortes.extraedadDesde),
    }
  }

  function cancelar() {
    setEdicion(null)
    setError(null)
  }

  function cambiar(parcial: Partial<Edicion>) {
    setError(null)
    setEdicion((p) => p && { ...p, ...parcial })
  }

  async function guardar(ev: React.FormEvent) {
    ev.preventDefault()
    if (!edicion) return
    const grado = edicion.grado ?? edicion.nuevoGrado
    const edad = Number(edicion.edad)
    const cortes = leerCortes(edicion)
    if (!grado) return setError("Seleccione el grado.")
    if (edicion.edad === "" || edad < EDAD_MIN || edad > EDAD_MAX) {
      return setError(`La edad debe estar entre ${EDAD_MIN} y ${EDAD_MAX} años.`)
    }
    if (cortes === "incompletos") return setError("Complete los tres cortes o déjelos vacíos para usar los por defecto.")
    if (cortes.bajaEdadHasta != null) {
      const fallo = validarCortes(cortes as Cortes)
      if (fallo) return setError(fallo)
    }
    // Sin cambios no se guarda: no hay nada que confirmar.
    const actual = filas.find((f) => f.grado === edicion.grado)
    if (actual && actual.edad === edad && CORTES.every((c) => actual[c.campo] === cortes[c.campo])) return cancelar()
    try {
      await onGuardar(grado, edad, cortes, edicion.grado == null)
      cancelar()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const data: FilaParametro<EdadGrado>[] = [
    ...(edicion?.grado === null ? [{ id: NUEVO, fila: null }] : []),
    ...ordenadas.map((f) => ({ id: f.grado, fila: f })),
  ]
  const editandoId = edicion ? (edicion.grado ?? NUEVO) : null
  const enEdicion = (id: string) => id === editandoId

  // Lo escrito, para la regla de la fila en edición: si aún no es válido, se queda con lo que rige.
  const escritos = edicion ? leerCortes(edicion) : null
  const cortesVista =
    escritos && escritos !== "incompletos" && (escritos.bajaEdadHasta == null || !validarCortes(escritos as Cortes))
      ? vigentes(escritos)
      : defecto

  const columns: ColumnDef<FilaParametro<EdadGrado>>[] = [
    {
      id: "grado",
      accessorFn: (r) => r.fila?.nombre ?? "",
      meta: { label: "Grado" },
      enableHiding: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Grado" />,
      cell: ({ row }) => {
        const f = row.original.fila
        if (f) return f.nombre
        return (
          <div className="flex flex-col gap-1">
            <SelectFila
              label="Grado"
              placeholder="Elija el grado"
              opciones={libres.map((o) => ({ value: String(o.pkListaValor), label: o.nombre }))}
              value={edicion?.nuevoGrado ?? ""}
              onChange={(v) => cambiar({ nuevoGrado: v })}
            />
            <ErrorCampo mensaje={error} />
          </div>
        )
      },
    },
    {
      id: "edad",
      accessorFn: (r) => r.fila?.edad ?? 0,
      meta: { label: "Edad recomendada" },
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Edad recomendada" className="justify-center" />
      ),
      cell: ({ row }) => {
        if (enEdicion(row.id)) {
          return (
            <div className="flex flex-col items-center gap-1">
              <Input
                aria-label="Edad recomendada en años"
                inputMode="numeric"
                variant="outlined"
                placeholder="Años"
                autoFocus={row.original.fila != null}
                className="h-10 w-20 text-center tabular-nums"
                value={edicion?.edad ?? ""}
                onChange={(e) => cambiar({ edad: toDigitsOnly(e.target.value, 2) })}
              />
              {row.original.fila ? <ErrorCampo mensaje={error} /> : null}
            </div>
          )
        }
        return <span className="block text-center tabular-nums">{row.original.fila!.edad} años</span>
      },
    },
    // Cortes propios del grado, como en el md: «—» = rige el corte por defecto.
    ...CORTES.map(
      (c): ColumnDef<FilaParametro<EdadGrado>> => ({
        id: c.campo,
        accessorFn: (r) => r.fila?.[c.campo] ?? null,
        meta: { label: c.label },
        enableHiding: false,
        enableSorting: false,
        header: () => (
          <span className="flex justify-center">
            <TituloConAyuda
              titulo={c.label}
              ayuda={`Corte propio del grado, en años de diferencia. «—» o vacío: rige el corte por defecto (${formatDiferencia(defecto[c.campo])}).`}
            />
          </span>
        ),
        cell: ({ row }) => {
          if (enEdicion(row.id)) {
            return (
              <Input
                aria-label={`${c.label} (vacío: ${formatDiferencia(defecto[c.campo])}, por defecto)`}
                inputMode="numeric"
                variant="outlined"
                placeholder={formatDiferencia(defecto[c.campo])}
                className="mx-auto h-10 w-20 text-center tabular-nums"
                value={edicion?.cortes[c.campo] ?? ""}
                onChange={(e) =>
                  edicion && cambiar({ cortes: { ...edicion.cortes, [c.campo]: toEnteroConSigno(e.target.value) } })
                }
              />
            )
          }
          const v = row.original.fila![c.campo]
          return (
            <span className="block text-center tabular-nums">
              {v == null ? <span className="text-muted-foreground">—</span> : formatDiferencia(v)}
            </span>
          )
        },
      }),
    ),
    {
      id: "situacion",
      meta: { label: "Edad cumplida por situación" },
      enableHiding: false,
      enableSorting: false,
      header: () => "Edad cumplida por situación",
      cell: ({ row }) => {
        if (enEdicion(row.id)) {
          const edad = Number(edicion?.edad)
          // `pr-24`: los botones × y √ de la fila en edición flotan sobre el final de la fila.
          return edad >= EDAD_MIN && edad <= EDAD_MAX ? (
            <EscalaSituacion cortes={cortesVista} edad={edad} className="min-w-56 pr-24" />
          ) : (
            <span className="pr-24 text-sm text-muted-foreground">Escriba la edad para ver la regla.</span>
          )
        }
        const f = row.original.fila!
        return <EscalaSituacion cortes={vigentes(f)} edad={f.edad} className="min-w-56" />
      },
    },
    {
      id: "actions",
      size: ACCIONES_SIZE,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const f = row.original.fila
        return (
          <AccionesFila
            editando={enEdicion(row.id)}
            puedeEditar={puedeEditar && !edicion}
            guardando={guardando}
            etiqueta={f?.nombre ?? "grado"}
            onModificar={() =>
              f &&
              setEdicion({
                grado: f.grado,
                nuevoGrado: "",
                edad: String(f.edad),
                cortes: Object.fromEntries(
                  CORTES.map((x) => [x.campo, f[x.campo] == null ? "" : String(f[x.campo])]),
                ) as Edicion["cortes"],
              })
            }
            onCancelar={cancelar}
          />
        )
      },
    },
  ]

  return (
    <TablaParametros
      titulo="Edad recomendada por grado"
      agregarLabel="Agregar grado"
      agregarBloqueado={libres.length === 0 ? "Todos los grados ya tienen edad recomendada." : undefined}
      columns={columns}
      data={data}
      editandoId={editandoId}
      emptyMessage="Aún no hay edades recomendadas. Use Agregar grado para agregar la primera."
      puedeAgregar={puedeEditar && libres.length > 0 && !edicion}
      onAgregar={() =>
        setEdicion({
          grado: null,
          nuevoGrado: "",
          edad: "",
          cortes: { bajaEdadHasta: "", preextraedadDesde: "", extraedadDesde: "" },
        })
      }
      onSubmit={guardar}
      valorOrden={(f, columna) => (columna === "edad" ? f.edad : (orden.get(f.grado) ?? 999))}
    />
  )
}
