"use no memo"

import { createContext, useContext } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { DataTableColumnHeader } from "@/components/data-table"
import { CheckIcon, LockIcon, PencilIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { formatPersonShort } from "@/features/academic-management/commons/utils/persona"
import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { NivelTexto } from "@/features/planeador/components/table/criterio-nivel-texto"
import { CRITERIO_NOMBRE_MAX, INDICADOR_MAX } from "@/features/planeador/lib/criterio-unidad-validaciones"
import type { CriterioUnidad } from "@/features/planeador/api/types/unidad-tematica"

/** Borrador de la fila en edición: nombre e indicadores por nivel (mismo orden que `criterio.niveles`). */
export interface BorradorCriterio {
  nombre: string
  indicadores: string[]
}

export interface ErroresCriterio {
  nombre?: string
  indicadores: (string | undefined)[]
}

/**
 * Estado de la edición en línea. Va por contexto para que las celdas (componentes estables) lean el borrador sin
 * que las columnas se recreen en cada tecla, lo que haría perder el foco al campo.
 */
export interface EdicionCriterio {
  editandoId: number | null
  borrador: BorradorCriterio
  errores: ErroresCriterio
  guardando: boolean
  onNombre: (valor: string) => void
  onIndicador: (indice: number, valor: string) => void
  onGuardar: () => void
  onCancelar: () => void
}

const EdicionContext = createContext<EdicionCriterio | null>(null)
export const EdicionCriterioProvider = EdicionContext.Provider

const TEXTAREA_OUTLINED =
  "rounded-sm border border-input px-3 py-2 hover:border-ring focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 aria-invalid:border-red aria-invalid:focus-visible:border-red aria-invalid:focus-visible:ring-red/20"

/** «Creado por usted» o «Creado por J. de la Torre». */
export function autoriaCriterio(criterio: CriterioUnidad, esMio: boolean): string {
  if (esMio) return "Creado por usted"
  return criterio.autor ? `Creado por ${formatPersonShort(criterio.autor)}` : "Creado por otro usuario"
}

interface ColumnasCriteriosOptions {
  /** Encabezado de cada nivel de la escala: nombre y rango. */
  niveles: { nombre: string; rango: string }[]
  esMio: (criterio: CriterioUnidad) => boolean
  /** Permiso efectivo del menú (solo lectura); la bandera por fila la pone el backend. */
  puedeEditar: boolean
  puedeEliminar: boolean
  onModificar: (criterio: CriterioUnidad) => void
  onEliminar: (criterio: CriterioUnidad) => void
}

function CeldaNombre({ criterio, esMio }: { criterio: CriterioUnidad; esMio: boolean }) {
  const edicion = useContext(EdicionContext)
  const editando = edicion?.editandoId === criterio.id
  return (
    <div className="flex min-w-48 flex-col gap-1 whitespace-normal">
      {editando && edicion ? (
        <>
          <Input placeholder="Agregar"
            variant="outlined"
            aria-label="Criterio"
            value={edicion.borrador.nombre}
            maxLength={CRITERIO_NOMBRE_MAX}
            aria-invalid={Boolean(edicion.errores.nombre) || undefined}
            disabled={edicion.guardando}
            onChange={(e) => edicion.onNombre(e.target.value)}
          />
          {edicion.errores.nombre && (
            <p role="alert" className="text-red text-xs">
              {edicion.errores.nombre}
            </p>
          )}
        </>
      ) : (
        <span className="font-semibold">{criterio.nombre}</span>
      )}
      <span className="text-muted-foreground flex items-center gap-1 text-xs">
        {autoriaCriterio(criterio, esMio)}
        {criterio.puedeGestionar === false && <LockIcon className="size-3" />}
      </span>
    </div>
  )
}

function CeldaNivel({ criterio, indice }: { criterio: CriterioUnidad; indice: number }) {
  const edicion = useContext(EdicionContext)
  if (edicion?.editandoId !== criterio.id) return <NivelTexto>{criterio.niveles[indice]?.descripcion}</NivelTexto>
  return (
    <div className="flex min-w-48 flex-col gap-1 whitespace-normal">
      <Textarea placeholder="Agregar"
        kind="texto-largo"
        className={TEXTAREA_OUTLINED}
        rows={3}
        aria-label={criterio.niveles[indice]?.nombre}
        maxLength={INDICADOR_MAX}
        aria-invalid={Boolean(edicion.errores.indicadores[indice]) || undefined}
        disabled={edicion.guardando}
        value={edicion.borrador.indicadores[indice] ?? ""}
        onChange={(e) => edicion.onIndicador(indice, e.target.value)}
      />
      {edicion.errores.indicadores[indice] && (
        <p role="alert" className="text-red text-xs">
          {edicion.errores.indicadores[indice]}
        </p>
      )}
    </div>
  )
}

function CeldaAcciones({
  criterio,
  options,
}: {
  criterio: CriterioUnidad
  options: ColumnasCriteriosOptions
}) {
  const edicion = useContext(EdicionContext)
  if (edicion?.editandoId === criterio.id) {
    return (
      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" color="neutral" size="sm" disabled={edicion.guardando} onClick={edicion.onCancelar}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button type="button" color="primary" size="sm" disabled={edicion.guardando} onClick={edicion.onGuardar}>
          {edicion.guardando ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
          Guardar
        </Button>
      </div>
    )
  }
  // La bandera `puede_gestionar` y su motivo (autoría o criterio en uso, R106) vienen del backend, tal cual.
  const bloqueadoPorBackend = criterio.puedeGestionar === false
  const motivo = bloqueadoPorBackend ? (criterio.motivoNoGestionable ?? null) : null
  const acciones: AccionFila[] = [
    {
      id: "modificar",
      label: "Modificar",
      icon: <PencilIcon />,
      disabled: !options.puedeEditar || bloqueadoPorBackend,
      motivo,
      onSelect: () => options.onModificar(criterio),
    },
    {
      id: "eliminar",
      label: "Eliminar",
      icon: <TrashIcon />,
      destructiva: true,
      disabled: !options.puedeEliminar || bloqueadoPorBackend,
      motivo,
      onSelect: () => options.onEliminar(criterio),
    },
  ]
  return <AccionesFila etiqueta={`Opciones del criterio ${criterio.nombre}`} acciones={acciones} />
}

export function createCriteriosUnidadColumns(options: ColumnasCriteriosOptions): ColumnDef<CriterioUnidad>[] {
  return [
    {
      id: "nombre",
      accessorFn: (c) => c.nombre,
      meta: { label: "Criterio" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Criterio" />,
      cell: ({ row }) => <CeldaNombre criterio={row.original} esMio={options.esMio(row.original)} />,
    },
    ...options.niveles.map(
      (nivel, indice): ColumnDef<CriterioUnidad> => ({
        id: `nivel-${indice}`,
        accessorFn: (c) => c.niveles[indice]?.descripcion ?? "",
        enableSorting: false,
        meta: { label: nivel.nombre },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={nivel.rango ? `${nivel.nombre} · ${nivel.rango}` : nivel.nombre} />
        ),
        cell: ({ row }) => <CeldaNivel criterio={row.original} indice={indice} />,
      }),
    ),
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => <CeldaAcciones criterio={row.original} options={options} />,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(2),
    },
  ]
}
