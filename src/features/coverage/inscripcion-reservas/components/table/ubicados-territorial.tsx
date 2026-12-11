"use no memo"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { useState } from "react"
import type { ColumnDef, Table as TanstackTable } from "@tanstack/react-table"
import { format, parseISO } from "date-fns"
import { toast } from "sonner"
import { z } from "zod"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ChatCircleTextIcon, EyeIcon, LockIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useDataTable } from "@/hooks/use-data-table"
import { columnasCsv } from "@/lib/columnas-export"
import { Paginas, usePaginado } from "./paginado-territorial"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { cn } from "@/lib/utils"

import { useLiberarUbicacion } from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import { useUbicadosQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import {
  DetalleRedistribucion,
  PedirExplicacionDialog,
} from "@/features/coverage/inscripcion-reservas/components/table/detalle-redistribucion"
import type {
  EstadoUbicacion,
  TipoCupo,
  UbicadoSinGrupo,
} from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import {
  BotonExportar,
  Buscador,
  exportarCsv,
  FIJA,
  nombre,
  num,
  siNo,
  useBusquedaTerritorial,
  wrap,
} from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"

const TIPO_CUPO: Record<TipoCupo, string> = { OFICIAL: "Oficial", CONTRATADO: "Contratado" }

// Columnas que se exportan, por id de columna: el aspirante sale en dos (número y nombre).
const CSV_UBICADOS = {
  aspirante: [
    ["Inscripción", (u: UbicadoSinGrupo) => u.numero],
    ["Aspirante", (u: UbicadoSinGrupo) => u.aspirante],
  ],
  establecimiento: [["Establecimiento", (u: UbicadoSinGrupo) => u.establecimiento]],
  sede: [["Sede", (u: UbicadoSinGrupo) => u.sede]],
  jornada: [["Jornada", (u: UbicadoSinGrupo) => u.jornada]],
  tipo: [["Tipo de cupo", (u: UbicadoSinGrupo) => TIPO_CUPO[u.tipoCupo]]],
  confirmada: [["Confirmada por el acudiente", (u: UbicadoSinGrupo) => siNo(u.confirmadaAcudiente)]],
  fecha: [["Fecha de la reserva", (u: UbicadoSinGrupo) => u.fechaReserva]],
  limite: [["Días para el límite", (u: UbicadoSinGrupo) => u.diasParaLimite]],
} as const

/** Cabecera y filas del CSV con las columnas visibles, en su orden. */
function csvUbicados(table: TanstackTable<UbicadoSinGrupo>, filas: UbicadoSinGrupo[]) {
  const { cabecera, fila } = columnasCsv(table, CSV_UBICADOS)
  return [cabecera, filas.map(fila)] as const
}
const ESTADO_UBICACION: Record<EstadoUbicacion, string> = {
  RESERVADA: "Reservada",
  PENDIENTE_CONFIRMACION: "Pendiente de confirmación",
}

const coincide = (x: { numero: string; aspirante: string }, q: string) =>
  !q || x.numero.includes(q) || x.aspirante.toLowerCase().includes(q)

export function UbicadosLista({ ver }: { ver: (id: number) => void }) {
  const { data = [], isPending, isError, error, refetch } = useUbicadosQuery()
  const [explicar, setExplicar] = useState<UbicadoSinGrupo | null>(null)
  const { texto, setTexto, q } = useBusquedaTerritorial()
  const [valores, setValores] = useState<Record<string, string>>({})
  const { tipo, establecimiento } = valores
  const [liberar, setLiberar] = useState<UbicadoSinGrupo | null>(null)
  const filas = data.filter(
    (u) =>
      coincide(u, q) && (!tipo || u.tipoCupo === tipo) && (!establecimiento || u.establecimiento === establecimiento),
  )
  // Establecimientos con ubicados, sin repetir, por nombre.
  const establecimientos = [...new Set(data.map((u) => u.establecimiento))]
    .sort((a, b) => a.localeCompare(b))
    .map((e): [string, string] => [e, e])

  const columns: ColumnDef<UbicadoSinGrupo>[] = [
    {
      id: "aspirante",
      accessorFn: () => null,
      header: "Inscripción y aspirante",
      meta: { label: "Inscripción y aspirante", className: cn(FIJA, "left-0") },
      cell: ({ row }) => <span className={wrap}>{nombre(row.original)}</span>,
    },
    {
      id: "establecimiento",
      accessorFn: () => null,
      header: "Establecimiento",
      meta: { label: "Establecimiento" },
      cell: ({ row }) => row.original.establecimiento,
    },
    {
      id: "sede",
      accessorFn: () => null,
      header: "Sede",
      meta: { label: "Sede" },
      cell: ({ row }) => row.original.sede,
    },
    {
      id: "jornada",
      accessorFn: () => null,
      header: "Jornada",
      meta: { label: "Jornada" },
      cell: ({ row }) => row.original.jornada,
    },
    {
      id: "tipo",
      accessorFn: () => null,
      header: "Tipo de cupo",
      meta: { label: "Tipo de cupo" },
      cell: ({ row }) => TIPO_CUPO[row.original.tipoCupo],
    },
    {
      id: "confirmada",
      accessorFn: () => null,
      header: "Confirmada por el acudiente",
      meta: { label: "Confirmada por el acudiente" },
      cell: ({ row }) => siNo(row.original.confirmadaAcudiente),
    },
    {
      id: "fecha",
      accessorFn: () => null,
      header: "Fecha de la reserva",
      meta: { label: "Fecha de la reserva" },
      cell: ({ row }) => (
        <span className={num}>{format(parseISO(row.original.fechaReserva), "dd/MM/yyyy")}</span>
      ),
    },
    {
      id: "limite",
      accessorFn: () => null,
      header: "Días para el límite",
      meta: { label: "Días para el límite", className: "text-center" },
      cell: ({ row }) => <div className="text-center tabular-nums">{row.original.diasParaLimite}</div>,
    },
    {
      id: "actions",
      enableHiding: false,
      size: anchoAccionesFila(3),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.aspirante}`}
          acciones={[
            { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => ver(row.original.id) },
            { id: "explicar", label: "Pedir explicación al establecimiento", icon: <ChatCircleTextIcon />, onSelect: () => setExplicar(row.original) },
            { id: "liberar", label: "Liberar ubicación", icon: <LockIcon />, onSelect: () => setLiberar(row.original) },
          ]}
        />
      ),
    },
  ]

  const paginado = usePaginado(filas)
  const { table } = useDataTable({
    ...paginado.pagination,
    columns,
    data: paginado.pagina,
    pageCount: paginado.pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "territorial-ubicados-column-visibility",
  })

  return (
    <>
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-full max-w-md">
          <Buscador
            id="territorial-ubicados-search"
            texto={texto}
            onTexto={setTexto}
            valores={valores}
            onValores={setValores}
            filtros={[
              { clave: "establecimiento", etiqueta: "Establecimiento", opciones: establecimientos },
              {
                clave: "tipo",
                etiqueta: "Tipo de cupo",
                opciones: [
                  ["OFICIAL", "Oficial"],
                  ["CONTRATADO", "Contratado"],
                ],
              },
            ]}
          />
        </div>
        <div className="ml-auto">
          <BotonExportar
            disabled={!filas.length}
            onClick={() =>
              exportarCsv("ubicados-sin-grupo.csv", ...csvUbicados(table, filas)
              )
            }
          />
        </div>
      </div>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage={
          q || tipo
            ? "Ninguna ubicación coincide con la búsqueda."
            : "No hay estudiantes ubicados sin grupo."
        }
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Paginas p={paginado} viewOptions={<DataTableViewOptions table={table} />} />
      <LiberarDialog
        ubicado={liberar}
        onOpenChange={(o) => !o && setLiberar(null)}
        onLiberado={() => undefined}
      />
      <PedirExplicacionDialog ubicado={explicar} onOpenChange={(o) => !o && setExplicar(null)} />
    </>
  )
}

const COLOR_ESTADO_UBICACION: Record<EstadoUbicacion, "success" | "warning"> = {
  RESERVADA: "success",
  PENDIENTE_CONFIRMACION: "warning",
}

/** Ver detalle de un ubicado sin grupo: modal sobre la lista (`?terrId=`). */
export function UbicadoDialog({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const { data, isPending } = useUbicadosQuery()
  const [liberar, setLiberar] = useState<UbicadoSinGrupo | null>(null)
  const [explicar, setExplicar] = useState<UbicadoSinGrupo | null>(null)
  const u = data?.find((x) => x.id === id)
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{u?.aspirante ?? "Ubicado sin grupo"}</DialogTitle>
          <DialogDescription>{u ? `Inscripción ${u.numero}` : "Detalle de la ubicación."}</DialogDescription>
        </DialogHeader>
        {isPending ? (
          <Skeleton className="h-80 w-full" />
        ) : !u ? (
          <p className="py-10 text-center text-sm text-red">
            La ubicación ya no existe: quizá se liberó o ya tiene grupo.
          </p>
        ) : (
          <DetalleRedistribucion
            inscripcionId={u.inscripcion}
            datos={[
              { etiqueta: "Número de inscripción", valor: u.numero },
              { etiqueta: "Aspirante", valor: u.aspirante },
              { etiqueta: "Grado y modalidad", valor: `${u.grado} · ${u.modalidad}` },
              { etiqueta: "Establecimiento", valor: u.establecimiento },
              { etiqueta: "Sede", valor: u.sede },
              { etiqueta: "Jornada", valor: u.jornada },
              { etiqueta: "Tipo de cupo", valor: TIPO_CUPO[u.tipoCupo] },
              { etiqueta: "Confirmada por el acudiente", valor: siNo(u.confirmadaAcudiente) },
              { etiqueta: "Fecha de la reserva", valor: format(parseISO(u.fechaReserva), "dd/MM/yyyy") },
              { etiqueta: "Días para el límite", valor: u.diasParaLimite },
              {
                etiqueta: "Estado de la reserva",
                valor: (
                  <Badge variant="soft" color={COLOR_ESTADO_UBICACION[u.estado]}>
                    {ESTADO_UBICACION[u.estado]}
                  </Badge>
                ),
              },
            ]}
          />
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
          <Button variant="outline" color="neutral" disabled={!u} onClick={() => setExplicar(u ?? null)}>
            <ChatCircleTextIcon data-icon="inline-start" />
            Pedir explicación
          </Button>
          <Button disabled={!u} onClick={() => setLiberar(u ?? null)}>
            <LockIcon data-icon="inline-start" />
            Liberar ubicación
          </Button>
        </DialogFooter>
        <LiberarDialog ubicado={liberar} onOpenChange={(o) => !o && setLiberar(null)} onLiberado={onCerrar} />
        <PedirExplicacionDialog ubicado={explicar} onOpenChange={(o) => !o && setExplicar(null)} />
      </DialogContent>
    </Dialog>
  )
}

const liberarSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(10, "El motivo debe tener entre 10 y 500 caracteres.")
    .max(500, "El motivo debe tener entre 10 y 500 caracteres."),
})

/** Liberar ubicación (3.10): anula la reserva y el aspirante vuelve a En redistribución. */
function LiberarDialog({
  ubicado,
  onOpenChange,
  onLiberado,
}: {
  ubicado: UbicadoSinGrupo | null
  onOpenChange: (open: boolean) => void
  onLiberado: () => void
}) {
  const liberar = useLiberarUbicacion()
  const form = useAppForm({
    defaultValues: { motivo: "" },
    validators: { onSubmit: liberarSchema },
    onSubmit: ({ value }) =>
      liberar.mutateAsync(
        { id: ubicado?.id ?? 0, motivo: value.motivo.trim() },
        {
          onSuccess: () => {
            toast.success(
              `Ubicación liberada. ${ubicado?.aspirante} vuelve a la lista de redistribución.`,
            )
            form.reset()
            onOpenChange(false)
            onLiberado()
          },
        },
      ),
  })
  return (
    <Dialog
      open={ubicado != null}
      onOpenChange={(o) => {
        if (liberar.isPending) return
        form.reset()
        onOpenChange(o)
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Liberar ubicación — {ubicado?.aspirante}</DialogTitle>
          <DialogDescription className="sr-only">
            La reserva se anula y el aspirante vuelve a En redistribución.
          </DialogDescription>
        </DialogHeader>
        <form
          id="liberar-ubicacion-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">
            {(f) => (
              <f.TextareaField kind="texto-largo"
                label="Motivo"
                required
                maxLength={500}
                rows={3}
                placeholder="Escriba el motivo"
                description="Entre 10 y 500 caracteres."
              />
            )}
          </form.AppField>
        </form>
        <DialogFooter>
          <Button variant="outline" color="neutral"
            disabled={liberar.isPending}
            onClick={() => onOpenChange(false)}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            type="submit"
            form="liberar-ubicacion-form"
            color="primary"
            disabled={liberar.isPending}
          >
            {liberar.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <LockIcon data-icon="inline-start" />
            )}
            Liberar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
