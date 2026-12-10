"use no memo"

import { useState } from "react"
import type { ColumnDef, Table as TanstackTable } from "@tanstack/react-table"
import { format, parseISO } from "date-fns"
import { toast } from "sonner"
import { z } from "zod"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowLeftIcon, ChatCircleTextIcon, EyeIcon, LockIcon, XIcon } from "@/components/ui/icons"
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
  AccionFila as Accion,
  BotonExportar,
  Buscador,
  Cargando,
  exportarCsv,
  FIJA,
  Ficha,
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
      meta: { label: "Inscripción y aspirante", className: cn(FIJA, "left-10") },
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
      header: () => <span className={wrap}>Confirmada por el acudiente</span>,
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
      header: () => <span className={wrap}>Días para el límite</span>,
      meta: { label: "Días para el límite" },
      cell: ({ row }) => <span className={num}>{row.original.diasParaLimite}</span>,
    },
    {
      id: "actions",
      enableHiding: false,
      size: 2 * 32 + 4 + 16,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <>
          <Accion
            etiqueta={`Ver — ${row.original.aspirante}`}
            icono={<EyeIcon />}
            onClick={() => ver(row.original.id)}
          />
          <Accion
            etiqueta={`Pedir explicación al establecimiento — ${row.original.aspirante}`}
            icono={<ChatCircleTextIcon />}
            onClick={() => setExplicar(row.original)}
          />
          <Accion
            etiqueta={`Liberar ubicación — ${row.original.aspirante}`}
            icono={<LockIcon />}
            onClick={() => setLiberar(row.original)}
          />
        </>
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
      <div className="flex flex-wrap items-start gap-2 px-(--screen-spacing)">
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

export function UbicadoDetalle({ id, volver }: { id: number; volver: () => void }) {
  const { data, isPending } = useUbicadosQuery()
  const [liberar, setLiberar] = useState<UbicadoSinGrupo | null>(null)
  const [explicar, setExplicar] = useState<UbicadoSinGrupo | null>(null)
  const u = data?.find((x) => x.id === id)
  if (isPending) return <Cargando volver={volver} />
  if (!u)
    return (
      <Cargando
        volver={volver}
        error="La ubicación ya no existe: quizá se liberó o ya tiene grupo."
      />
    )
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 px-(--screen-spacing)">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="outline" color="neutral" onClick={volver}>
            <ArrowLeftIcon data-icon="inline-start" />
            Volver
          </Button>
          <span className="text-sm font-medium">
            Reserva de {u.aspirante} · Inscripción {u.numero}
          </span>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" color="neutral" onClick={() => setExplicar(u)}>
            <ChatCircleTextIcon data-icon="inline-start" />
            Pedir explicación
          </Button>
          <Button variant="outline" color="neutral" onClick={() => setLiberar(u)}>
            <LockIcon data-icon="inline-start" />
            Liberar ubicación
          </Button>
        </div>
      </div>
      <Ficha
        datos={[
          ["Número de inscripción", u.numero],
          ["Aspirante", u.aspirante],
          ["Grado y modalidad", `${u.grado} · ${u.modalidad}`],
          ["Establecimiento", u.establecimiento],
          ["Sede", u.sede],
          ["Jornada", u.jornada],
          ["Tipo de cupo", TIPO_CUPO[u.tipoCupo]],
          ["Confirmada por el acudiente", siNo(u.confirmadaAcudiente)],
          ["Fecha de la reserva", format(parseISO(u.fechaReserva), "dd/MM/yyyy")],
          ["Días para el límite", u.diasParaLimite],
          ["Estado de la reserva", ESTADO_UBICACION[u.estado]],
        ]}
      />
      <DetalleRedistribucion inscripcionId={u.inscripcion} />
      <LiberarDialog
        ubicado={liberar}
        onOpenChange={(o) => !o && setLiberar(null)}
        onLiberado={volver}
      />
      <PedirExplicacionDialog ubicado={explicar} onOpenChange={(o) => !o && setExplicar(null)} />
    </div>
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
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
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
