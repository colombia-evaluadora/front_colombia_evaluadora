"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, ArrowLeftIcon, CheckIcon, FileTextIcon } from "@/components/ui/icons"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import {
  useConfirmarImportacion,
  type Diferencia,
  type ResultadoImportacion,
  type Validacion,
} from "@/features/coverage/matricula/api/importaciones"
import {
  DialogAplicarTodas,
  DialogConfirmarImportacion,
} from "@/features/coverage/matricula/components/importar/dialogs-revision"
import { CuerpoPaso, PiePaso } from "@/features/coverage/matricula/components/importar/marco-paso"
import { TablaImportacion } from "@/features/coverage/matricula/components/importar/tabla-importacion"
import { plural } from "@/features/coverage/matricula/lib/importar-ui"

const DECISION = [
  { value: "PLATAFORMA", label: "Plataforma" },
  { value: "ARCHIVO", label: "Archivo" },
]

export function PasoRevision({
  validacion: v,
  volver,
  onConfirmado,
}: {
  validacion: Validacion
  volver: () => void
  onConfirmado: (r: ResultadoImportacion) => void
}) {
  const confirmar = useConfirmarImportacion()
  // Todas parten con el dato de la plataforma (C.1.IMP.4).
  const [delArchivo, setDelArchivo] = useState<Set<string>>(new Set())
  const [aplicarTodas, setAplicarTodas] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const total = v.diferencias.length
  const n = delArchivo.size
  const decision = (d: Diferencia) => (delArchivo.has(d.id) ? "ARCHIVO" : "PLATAFORMA")

  const columns: ColumnDef<Diferencia>[] = [
    {
      id: "documento",
      accessorFn: (r) => r.documento,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Documento" />,
      meta: { label: "Documento" },
      cell: ({ row }) => <span className="tabular-nums">{row.original.documento}</span>,
    },
    {
      id: "estudiante",
      accessorFn: (r) => r.estudiante,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiante" />,
      meta: { label: "Estudiante" },
      cell: ({ row }) => <span className="whitespace-normal">{row.original.estudiante}</span>,
    },
    {
      id: "dato",
      accessorFn: (r) => r.dato,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Dato" />,
      meta: { label: "Dato" },
      cell: ({ row }) => row.original.dato,
    },
    {
      id: "plataforma",
      accessorFn: (r) => r.enPlataforma,
      header: ({ column }) => <DataTableColumnHeader column={column} title="En la plataforma" />,
      meta: { label: "En la plataforma" },
      cell: ({ row }) => (
        <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.enPlataforma}</span>
      ),
    },
    {
      id: "archivo",
      accessorFn: (r) => r.enArchivo,
      header: ({ column }) => <DataTableColumnHeader column={column} title="En el archivo" />,
      meta: { label: "En el archivo" },
      cell: ({ row }) => (
        <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.enArchivo}</span>
      ),
    },
    {
      id: "decision",
      accessorFn: decision,
      header: () => (
        <TituloConAyuda
          titulo="Dato que se guarda"
          ayuda="El dato que quedará guardado si confirma la importación"
        >
          <span className="font-bold">Dato que se guarda</span>
        </TituloConAyuda>
      ),
      enableSorting: false,
      meta: { label: "Dato que se guarda" },
      cell: ({ row }) => (
        <ToggleGroup
          value={[decision(row.original)]}
          onValueChange={(val) => {
            const next = new Set(delArchivo)
            if (val[0] === "ARCHIVO") next.add(row.original.id)
            else if (val[0] === "PLATAFORMA") next.delete(row.original.id)
            setDelArchivo(next)
          }}
          multiple={false}
          aria-label={`Dato que se guarda — ${row.original.estudiante}, ${row.original.dato}`}
        >
          {DECISION.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value} size="sm">
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ),
    },
  ]

  return (
    <>
      <CuerpoPaso>
        <p className="text-sm text-muted-foreground">
          {total === 0 ? (
            "No hay filas con diferencias. Los vacíos se llenan solos."
          ) : (
            <>
              <strong className="font-bold text-foreground">
                {plural(total, "fila con diferencias", "filas con diferencias")}
              </strong>
              {n === 0
                ? ` · ${total === 1 ? "parte" : "todas parten"} con el dato de la plataforma`
                : ` · ${n} con el dato del archivo, ${total - n} con el de la plataforma`}
            </>
          )}
        </p>
        <ErrorNoticeBanner error={confirmar.error} />
        <TablaImportacion
          id="importar-revision-buscar"
          placeholder="Buscar por documento o estudiante"
          filas={v.diferencias}
          columns={columns}
          getRowId={(r) => r.id}
          textoBuscable={(r) => `${r.documento} ${r.estudiante}`}
          filtros={[
            {
              key: "dato",
              label: "Dato",
              opciones: [...new Set(v.diferencias.map((d) => d.dato))].map((d) => ({ value: d, label: d })),
              valor: (r) => r.dato,
            },
            { key: "se-guarda", label: "Se guarda", opciones: DECISION, valor: decision },
          ]}
          acciones={
            total > 0 ? (
              <>
                <Button variant="outline" color="neutral" onClick={() => setDelArchivo(new Set())}>
                  <ArrowCounterClockwiseIcon data-icon="inline-start" />
                  Conservar todas las de la plataforma
                </Button>
                <Button variant="outline" color="neutral" onClick={() => setAplicarTodas(true)}>
                  <FileTextIcon data-icon="inline-start" />
                  Aplicar todas del archivo
                </Button>
              </>
            ) : undefined
          }
          emptyMessage="No hay diferencias que decidir."
          columnVisibilityStorageKey="matricula-importar-revision-column-visibility"
        />
      </CuerpoPaso>
      <PiePaso>
        <Button variant="outline" color="neutral" onClick={volver} disabled={confirmar.isPending}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver
        </Button>
        <Button onClick={() => setConfirmando(true)} disabled={confirmar.isPending}>
          <CheckIcon data-icon="inline-start" />
          Confirmar importación
        </Button>
      </PiePaso>

      <DialogAplicarTodas
        open={aplicarTodas}
        onOpenChange={setAplicarTodas}
        diferencias={v.diferencias}
        onAplicar={() => {
          setDelArchivo(new Set(v.diferencias.map((d) => d.id)))
          setAplicarTodas(false)
        }}
      />
      <DialogConfirmarImportacion
        open={confirmando}
        onOpenChange={(o) => !confirmar.isPending && setConfirmando(o)}
        validacion={v}
        pendiente={confirmar.isPending}
        onConfirmar={() =>
          confirmar.mutate(
            { id: v.id, delArchivo: [...delArchivo] },
            {
              onSuccess: (r) => {
                setConfirmando(false)
                onConfirmado(r)
              },
              onError: () => setConfirmando(false),
            },
          )
        }
      />
    </>
  )
}
