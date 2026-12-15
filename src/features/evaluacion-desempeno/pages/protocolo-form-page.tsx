"use no memo"

import { useState } from "react"
import { useStore } from "@tanstack/react-form"
import { useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable } from "@/components/data-table"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, CopyIcon, FloppyDiskIcon, InfoIcon, PencilIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"
import { cn } from "@/lib/utils"

import { useGuardarProtocolo } from "@/features/evaluacion-desempeno/api/mutations/configuracion"
import { useContextoDesempenoQuery, useProtocoloQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { protocoloFormSchema, type ProtocoloFormValues } from "@/features/evaluacion-desempeno/api/schema"
import type { Competencia, Protocolo, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { DialogCompetencia } from "@/features/evaluacion-desempeno/components/configuracion/dialog-competencia"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { MAXIMO_COMPETENCIAS, mensajesProtocolo } from "@/features/evaluacion-desempeno/lib/protocolo"
import { desempenoProtocoloAgregarRoute, desempenoProtocoloDetalleRoute, desempenoProtocoloEditarRoute } from "@/router"

type Modo = "agregar" | "version" | "editar" | "detalle"

/** Nuevo protocolo o, con `?desde=`, la versión nueva de uno usado (D.5.PRO.2; Regla 6). */
export function ProtocoloAgregarPage() {
  const { desde } = desempenoProtocoloAgregarRoute.useSearch()
  return <ProtocoloPantalla id={desde ?? null} modo={desde != null ? "version" : "agregar"} />
}

/** Modificar un protocolo que todavía no se ha usado en un ciclo. */
export function ProtocoloEditarPage() {
  const { id } = desempenoProtocoloEditarRoute.useParams()
  return <ProtocoloPantalla id={Number(id)} modo="editar" />
}

/** Detalle de un protocolo en solo lectura. */
export function ProtocoloDetallePage() {
  const { id } = desempenoProtocoloDetalleRoute.useParams()
  return <ProtocoloPantalla id={Number(id)} modo="detalle" />
}

function ProtocoloPantalla({ id, modo }: { id: number | null; modo: Modo }) {
  const q = useProtocoloQuery(id)
  const contexto = useContextoDesempenoQuery()
  const navigate = useNavigate()
  const volver = () => navigate({ to: paths.app.desempenoConfiguracion.getHref(), search: { pestana: "protocolos", page: 0, pageSize: 50 } })

  const listo = (id == null || q.data) && contexto.data
  return (
    <NoticeProvider>
      <TableScreen>
        {listo ? (
          <FormProtocolo
            key={`${modo}-${id}`}
            modo={modo}
            origen={q.data ?? null}
            puedeEditar={contexto.data!.puedeConfigurar}
            onVolver={volver}
          />
        ) : (
          <>
            <TableScreenHeader>
              <TableScreenTitle ruta="Configuración" onVolver={volver}>
                Protocolo de evaluación
              </TableScreenTitle>
            </TableScreenHeader>
            <TableScreenBody>
              {q.isError || contexto.isError ? <ErrorNoticeBanner error={q.error ?? contexto.error} /> : <Skeleton className="h-96 w-full" />}
            </TableScreenBody>
          </>
        )}
      </TableScreen>
    </NoticeProvider>
  )
}

/** Si la versión es un número, propone el siguiente; si es texto libre, la deja para escribirla. */
const versionSiguiente = (v: string) => (/^\d+$/.test(v) ? String(Number(v) + 1) : "")

const valoresIniciales = (modo: Modo, origen: Protocolo | null): ProtocoloFormValues =>
  !origen
    ? { nombre: "", version: "1", actoAdopcion: "", vigenteDesde: "" }
    : modo === "version"
      ? // La versión nueva parte del protocolo usado, con la versión siguiente y sin acto ni fecha propios.
        { nombre: origen.nombre, version: versionSiguiente(origen.version), actoAdopcion: "", vigenteDesde: "" }
      : { nombre: origen.nombre, version: origen.version, actoAdopcion: origen.actoAdopcion, vigenteDesde: origen.vigenteDesde }

/**
 * Protocolo de evaluación (D.5.PRO.2; informe, Sección 8.1): datos del protocolo y constructor de competencias (hasta
 * 50). El 70/30 entre funcionales y comportamentales no se configura (Regla 5). Un protocolo usado no se edita: se
 * crea una versión nueva, que parte de sus competencias.
 */
function FormProtocolo({
  modo,
  origen,
  puedeEditar,
  onVolver,
}: {
  modo: Modo
  origen: Protocolo | null
  puedeEditar: boolean
  onVolver: () => void
}) {
  const navigate = useNavigate()
  const evaluados = useLista("ED_TIPO_EVALUADO")
  const tiposCompetencia = useLista("ED_TIPO_COMPETENCIA")
  const areas = useLista("ED_AREA_GESTION")
  const guardar = useGuardarProtocolo()
  const soloLectura = modo === "detalle" || !puedeEditar
  // En una versión nueva las competencias se copian sin id: son del protocolo nuevo.
  const competenciasIniciales = (origen?.competencias ?? []).map((c) => (modo === "version" ? { ...c, id: null } : c))
  const [competencias, setCompetencias] = useState<Competencia[]>(competenciasIniciales)
  const [modal, setModal] = useState<{ competencia: Competencia | null } | null>(null)
  const [errorLocal, setErrorLocal] = useState<string | null>(null)

  const inicial = valoresIniciales(modo, origen)
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: protocoloFormSchema },
    onSubmit: ({ value }) => {
      const mensajes = mensajesProtocolo(competencias, (t) => evaluados.etiqueta(t))
      if (mensajes.length) {
        setErrorLocal(mensajes.join(" "))
        return
      }
      setErrorLocal(null)
      guardar.mutate(
        {
          id: modo === "editar" ? origen!.id : null,
          versionDe: modo === "version" ? origen!.id : null,
          valores: { ...value, competencias },
        },
        {
          onSuccess: () => {
            queueNotice(modo === "editar" ? "Protocolo guardado." : modo === "version" ? "Versión del protocolo creada." : "Protocolo creado.", {
              variant: "success",
            })
            onVolver()
          },
        },
      )
    },
  })
  const cambiosForm = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  // Una versión nueva siempre tiene algo que guardar: es un protocolo nuevo.
  const cambios = modo === "version" || cambiosForm || JSON.stringify(competencias) !== JSON.stringify(competenciasIniciales)

  const titulo =
    modo === "agregar"
      ? "Nuevo protocolo"
      : modo === "version"
        ? `Nueva versión del ${origen!.nombre}`
        : modo === "editar"
          ? "Modificar protocolo"
          : `${origen!.nombre} · versión ${origen!.version}`

  const columnas: ColumnDef<Competencia>[] = [
    {
      id: "nombre",
      accessorKey: "nombre",
      header: "Nombre",
      meta: { label: "Nombre" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.nombre}</span>,
    },
    // La celda resuelve la etiqueta al pintarse: el valor de la fila queda en caché y la lista puede llegar después.
    {
      id: "tipo",
      accessorKey: "tipo",
      header: "Tipo de competencia",
      meta: { label: "Tipo de competencia" },
      enableSorting: false,
      cell: ({ row }) => tiposCompetencia.etiqueta(row.original.tipo),
    },
    {
      id: "aplicaA",
      accessorFn: (c) => c.aplicaA.join(", "),
      header: "Aplica a",
      meta: { label: "Aplica a" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal">{row.original.aplicaA.map((t: TipoEvaluado) => evaluados.etiqueta(t)).join(", ")}</span>,
    },
    {
      id: "areaGestion",
      accessorFn: (c) => c.areaGestion ?? "",
      header: "Área de gestión",
      meta: { label: "Área de gestión" },
      enableSorting: false,
      cell: ({ row }) => areas.etiqueta(row.original.areaGestion),
    },
    {
      id: "peso",
      accessorKey: "peso",
      meta: { label: "Peso" },
      enableSorting: false,
      header: () => <span className="flex justify-center">Peso</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.peso}</span>,
    },
    ...(soloLectura
      ? []
      : [
          {
            id: "actions",
            header: () => <span className="sr-only">Acciones</span>,
            enableSorting: false,
            enableHiding: false,
            size: anchoAccionesFila(2),
            cell: ({ row }) => {
              const c = row.original
              return (
                <AccionesFila
                  etiqueta={`Acciones de la competencia ${c.nombre}`}
                  acciones={[
                    { id: "modificar", label: "Modificar", icon: <PencilIcon />, onSelect: () => setModal({ competencia: c }) },
                    {
                      id: "quitar",
                      label: "Quitar",
                      icon: <TrashIcon />,
                      destructiva: true,
                      onSelect: () => setCompetencias((lista) => lista.filter((x) => x !== c)),
                    },
                  ]}
                />
              )
            },
          } satisfies ColumnDef<Competencia>,
        ]),
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: competencias,
    pageCount: 1,
    getRowId: (c) => String(competencias.indexOf(c)),
    pageIndex: 0,
    pageSize: MAXIMO_COMPETENCIAS,
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-competencias-column-visibility",
  })

  const acciones = soloLectura ? (
    puedeEditar && origen ? (
      // En modo ver, la acción es secundaria (CLAUDE.md §13): Modificar si no se ha usado; si no, Nueva versión.
      <Button
        size="sm"
        variant="outline"
        color="neutral"
        onClick={() =>
          origen.puedeEditar
            ? navigate({ to: paths.app.desempenoProtocoloEditar.getHref(origen.id) })
            : navigate({ to: paths.app.desempenoProtocoloAgregar.getHref(), search: { desde: origen.id } })
        }
      >
        {origen.puedeEditar ? <PencilIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
        {origen.puedeEditar ? "Modificar" : "Nueva versión"}
      </Button>
    ) : null
  ) : (
    <div className="flex shrink-0 items-center gap-2">
      <Button size="sm" variant="outline" color="neutral" disabled={guardar.isPending} onClick={onVolver}>
        <XIcon data-icon="inline-start" />
        {cambios ? "Cancelar" : "Cerrar"}
      </Button>
      <Button size="sm" disabled={guardar.isPending || !cambios} onClick={() => void form.handleSubmit()}>
        <FloppyDiskIcon data-icon="inline-start" />
        Guardar
      </Button>
    </div>
  )

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle ruta="Configuración" onVolver={onVolver} action={acciones}>
          <span className="inline-flex items-center gap-2">
            {titulo}
            {modo === "detalle" && origen && (
              <Badge variant="soft" color={origen.estado === "ACTIVO" ? "success" : "neutral"}>
                {origen.estado === "ACTIVO" ? "Activo" : "Inactivo"}
              </Badge>
            )}
          </span>
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        <form
          className="flex flex-col gap-5 pt-4 pb-6"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          {modo === "detalle" && origen && !origen.puedeEditar && (
            <Alert>
              <InfoIcon aria-hidden="true" />
              <AlertDescription>
                Este protocolo ya se usó en {origen.usadoEnCiclos === 1 ? "un ciclo" : `${origen.usadoEnCiclos} ciclos`}: no se modifica. Para
                cambiarlo, cree una versión nueva.
              </AlertDescription>
            </Alert>
          )}
          <ErrorNoticeBanner error={guardar.error ?? (errorLocal ? new Error(errorLocal) : null)} />
          <FormDisabledProvider disabled={soloLectura}>
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
              <form.AppField name="nombre">{(f) => <f.TextField label="Nombre" required maxLength={100} placeholder="Agregar" />}</form.AppField>
              <form.AppField name="version">{(f) => <f.TextField label="Versión" required maxLength={20} />}</form.AppField>
              <form.AppField name="actoAdopcion">
                {(f) => <f.TextField label="Acto de adopción" required maxLength={200} placeholder="Agregar" />}
              </form.AppField>
              <form.AppField name="vigenteDesde">{(f) => <f.DateField label="Vigente desde" required />}</form.AppField>
            </div>
          </FormDisabledProvider>

          <section aria-labelledby="protocolo-competencias" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
              <h3 id="protocolo-competencias" className="text-base font-semibold">
                Competencias{!soloLectura && <span className="text-red">*</span>}
                <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">
                  {competencias.length} de {MAXIMO_COMPETENCIAS}
                </span>
              </h3>
              {!soloLectura && (
                <Button
                  type="button"
                  size="sm"
                  disabled={competencias.length >= MAXIMO_COMPETENCIAS}
                  onClick={() => setModal({ competencia: null })}
                >
                  <ControlPointIcon data-icon="inline-start" />
                  Agregar competencia
                </Button>
              )}
            </div>
            <DataTable table={table} isPending={false} isError={false} onRetry={() => {}} emptyMessage="Aún no hay competencias. Agregue la primera." />
            <p className={cn("text-xs text-muted-foreground", soloLectura && "hidden")}>
              Para cada tipo de evaluado, al menos una competencia funcional y una comportamental. Los campos marcados con * son obligatorios
            </p>
          </section>
        </form>
      </TableScreenBody>

      {modal && (
        <DialogCompetencia
          competencia={modal.competencia}
          onClose={() => setModal(null)}
          onGuardar={(c) => {
            // La competencia nueva aparece de primera (CLAUDE.md §13).
            setCompetencias((lista) => (modal.competencia ? lista.map((x) => (x === modal.competencia ? c : x)) : [c, ...lista]))
            setModal(null)
          }}
        />
      )}
    </>
  )
}
