"use no memo"

import { AccionesFila, type AccionFila } from "@/components/acciones-fila"
import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { format, parseISO } from "date-fns"

import { DataTable } from "@/components/data-table"
import { TableScreen, TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import { CopyIcon, ListChecksIcon, PencilIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaInscritosRoute } from "@/router"

import {
  nombreGrupo,
  nombrePeriodo,
  useGruposAdmisionConfigQuery,
  usePeriodosConfigQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-configuracion-query"
import type {
  GrupoAdmisionConfig,
  PeriodoInscripcionConfig,
} from "@/features/coverage/inscripcion-reservas/api/types/configuracion"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { CopiarConfigPeriodoDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-copiar-config-periodo"
import { ConfigGrupoDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-config-grupo"
import { ConfigPeriodoDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-config-periodo"
import { ResultadoAdmisionDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-resultado-admision"
import { Marca } from "@/features/coverage/inscripcion-reservas/components/table/columns-inscripciones"
import { useOperaInscripcion } from "@/features/coverage/inscripcion-reservas/hooks/use-opera-inscripcion"

const fecha = (iso: string | null) => (iso ? format(parseISO(iso), "dd/MM/yyyy") : "—")
const MODO = { MANUAL: "Manual", AUTOMATICA: "Automática" } as const
const wrap = "whitespace-normal"

/** Pestaña Configuración (Sección 3.7): grupos de admisión y períodos. */
export function ConfiguracionTab({ encabezado }: { encabezado: ReactNode }) {
  return (
    <NoticeProvider>
      <ConfiguracionContenido encabezado={encabezado} />
    </NoticeProvider>
  )
}

function ConfiguracionContenido({ encabezado }: { encabezado: ReactNode }) {
  const { conf = "grupos" } = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()

  return (
    <TableScreen>
      <TableScreenHeader>
        {encabezado}
        <div className="px-(--screen-spacing) pt-4">
          <Tabs
            value={conf}
            onValueChange={(value) =>
              navigate({
                search: (prev) => ({
                  ...prev,
                  conf: value === "grupos" ? undefined : "periodos",
                  modificar: undefined,
                }),
              })
            }
          >
            <TabsList>
              <TabsTrigger value="grupos">Grupos de admisión</TabsTrigger>
              <TabsTrigger value="periodos">Períodos académicos</TabsTrigger>
            </TabsList>
          </Tabs>
          <p className="pt-4 text-sm text-muted-foreground">
            {conf === "grupos"
              ? "Un grupo por año, modalidad y ciclo, con sus períodos en Inscripciones: se crean solos. Aquí se configura la admisión: cierre, modo, criterios y sorteo."
              : "Uno por sede y jornada: se crea solo con el período. Aquí se define cuándo se liberan las reservas y cómo se aceptan los traslados."}
          </p>
          <NoticeOutlet className="mt-3" />
        </div>
      </TableScreenHeader>
      <TableScreenBody>{conf === "grupos" ? <GruposTable /> : <PeriodosTable />}</TableScreenBody>
    </TableScreen>
  )
}

function Acciones({
  etiqueta,
  onModificar,
  onCopiar,
  resultado,
}: {
  etiqueta: string
  onModificar: () => void
  onCopiar?: () => void
  /** Ver resultado (C.3.CFG.1a): `inactiva` dice por qué no se ofrece todavía. */
  resultado?: { onClick: () => void; inactiva?: string }
}) {
  const { opera } = useOperaInscripcion()
  const acciones: AccionFila[] = [
    ...(resultado
      ? [
          {
            id: "resultado",
            label: "Ver resultado",
            icon: <ListChecksIcon />,
            disabled: Boolean(resultado.inactiva),
            motivo: resultado.inactiva,
            onSelect: resultado.onClick,
          },
        ]
      : []),
    ...(opera ? [{ id: "modificar", label: "Modificar", icon: <PencilIcon />, onSelect: onModificar }] : []),
    ...(opera && onCopiar ? [{ id: "copiar", label: "Copiar configuración", icon: <CopyIcon />, onSelect: onCopiar }] : []),
  ]
  return <AccionesFila etiqueta={`Acciones de ${etiqueta}`} acciones={acciones} />
}

/** Modal Modificar abierto por `?modificar=id` (las rutas viejas de modificar redirigen aquí). */
function useModificarEnUrl() {
  const { modificar } = coberturaInscritosRoute.useSearch()
  const { opera } = useOperaInscripcion()
  const navigate = coberturaInscritosRoute.useNavigate()
  const ir = (id?: string) => navigate({ search: (prev) => ({ ...prev, modificar: id }) })
  return { id: (opera && modificar) || null, abrir: (id: string) => ir(id), cerrar: () => ir(undefined) }
}

const ACTIONS = {
  id: "actions",
  enableHiding: false,
  enableSorting: false,
  size: 2 * 32 + 4 + 16,
} as const

function GruposTable() {
  const { id: modificarId, abrir: abrirModificar, cerrar: cerrarModificar } = useModificarEnUrl()
  const [resultado, setResultado] = useState<{ id: string; nombre: string } | null>(null)
  const hoy = new Date().toISOString().slice(0, 10)
  const { data = [], isPending, isError, error, refetch } = useGruposAdmisionConfigQuery()

  const columns: ColumnDef<GrupoAdmisionConfig>[] = [
    {
      id: "grupo",
      header: "Grupo de admisión",
      cell: ({ row }) => <span className={wrap}>{nombreGrupo(row.original)}</span>,
    },
    {
      id: "periodos",
      header: "Períodos del grupo",
      cell: ({ row }) => <span className={wrap}>{row.original.periodos.join(", ")}</span>,
    },
    {
      id: "cierre",
      header: "Fecha de cierre de inscripción",
      cell: ({ row }) =>
        row.original.fechaCierre ? (
          <span className="tabular-nums">{fecha(row.original.fechaCierre)}</span>
        ) : (
          "—"
        ),
    },
    {
      id: "limite",
      header: "Menor fecha límite de matrícula",
      cell: ({ row }) => (
        <span className="tabular-nums">{fecha(row.original.menorFechaLimiteMatricula)}</span>
      ),
    },
    { id: "modo", header: "Modo de admisión", cell: ({ row }) => MODO[row.original.modoAdmision] },
    {
      id: "estado",
      header: "Estado",
      cell: ({ row }) =>
        row.original.configurado ? (
          <Marca label="Configurado" color="success" punto />
        ) : (
          <Marca label="Por configurar" color="orange" punto />
        ),
    },
    {
      ...ACTIONS,
      size: 3 * 32 + 8 + 16,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <Acciones
          etiqueta={nombreGrupo(row.original)}
          onModificar={() =>
            abrirModificar(row.original.id)
          }
          resultado={{
            onClick: () => setResultado({ id: row.original.id, nombre: nombreGrupo(row.original) }),
            inactiva:
              row.original.modoAdmision !== "AUTOMATICA"
                ? "Solo con Modo de admisión Automática"
                : !row.original.fechaCierre || row.original.fechaCierre.slice(0, 10) > hoy
                  ? "Disponible después de la Fecha de cierre de inscripción"
                  : undefined,
          }}
        />
      ),
    },
  ]

  const pagination = useTablePagination()
  // Pocas filas (una por grupo o período): sin paginar.
  const { table } = useDataTable({
    ...pagination,
    columns,
    data,
    pageCount: 1,
    getRowId: (r) => r.id,
  })
  return (
    <>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage="Aún no hay grupos de admisión. Se crean solos al habilitar Inscripciones en un período académico."
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <ResultadoAdmisionDialog grupo={resultado} onOpenChange={(o) => !o && setResultado(null)} />
      <ConfigGrupoDialog grupoId={modificarId} onOpenChange={(o) => !o && cerrarModificar()} />
    </>
  )
}

function PeriodosTable() {
  const { id: modificarId, abrir: abrirModificar, cerrar: cerrarModificar } = useModificarEnUrl()
  const { data = [], isPending, isError, error, refetch } = usePeriodosConfigQuery()
  const [copiarDe, setCopiarDe] = useState<PeriodoInscripcionConfig | null>(null)

  const columns: ColumnDef<PeriodoInscripcionConfig>[] = [
    {
      id: "periodo",
      header: "Período académico",
      cell: ({ row }) => <span className={wrap}>{nombrePeriodo(row.original)}</span>,
    },
    {
      id: "grupo",
      header: "Grupo de admisión",
      cell: ({ row }) => <span className={wrap}>{row.original.grupoAdmision}</span>,
    },
    {
      id: "liberacion",
      header: "Fecha de liberación de reservas",
      cell: ({ row }) => (
        <span className="tabular-nums">{fecha(row.original.fechaLiberacionReservas)}</span>
      ),
    },
    {
      id: "traslados",
      header: "Modo de aceptación de traslados",
      cell: ({ row }) => MODO[row.original.modoTraslado],
    },
    {
      id: "plazo",
      header: "Plazo de respuesta del traslado",
      cell: ({ row }) => `${row.original.plazoRespuestaTraslado} días`,
    },
    {
      id: "confirmacion",
      header: "Requiere confirmación del acudiente",
      cell: ({ row }) => (row.original.requiereConfirmacionAcudiente ? "Sí" : "No"),
    },
    {
      ...ACTIONS,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <Acciones
          etiqueta={nombrePeriodo(row.original)}
          onModificar={() =>
            abrirModificar(row.original.id)
          }
          onCopiar={() => setCopiarDe(row.original)}
        />
      ),
    },
  ]

  const pagination = useTablePagination()
  // Pocas filas (una por grupo o período): sin paginar.
  const { table } = useDataTable({
    ...pagination,
    columns,
    data,
    pageCount: 1,
    getRowId: (r) => r.id,
  })
  return (
    <>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage="Aún no hay períodos con Inscripciones habilitadas."
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <CopiarConfigPeriodoDialog
        origen={copiarDe}
        periodos={data}
        onOpenChange={(o) => !o && setCopiarDe(null)}
      />
      <ConfigPeriodoDialog
        periodoId={modificarId}
        onOpenChange={(o) => !o && cerrarModificar()}
      />
    </>
  )
}
