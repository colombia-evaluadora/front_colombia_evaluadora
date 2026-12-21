"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { DataTable } from "@/components/data-table"
import { TableScreenBody } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, FloppyDiskIcon, LockIcon, PaperPlaneTiltIcon, PencilIcon, TrashIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useDataTable } from "@/hooks/use-data-table"
import { toDigitsOnly } from "@/lib/text-input"

import { EncabezadoConfiguracion } from "@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion"
import { useGuardarCronograma, usePublicarCronograma } from "@/features/evaluacion-desempeno/api/mutations/configuracion"
import { useCronogramaQuery, useProtocolosActivosQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { Cronograma, Etapa, TipoEtapa } from "@/features/evaluacion-desempeno/api/types"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { DialogEtapa } from "@/features/evaluacion-desempeno/components/configuracion/dialog-etapa"
import { useCalendarios, useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { erroresPublicacion, esValoracion, ordenarEtapas, sumaPesos } from "@/features/evaluacion-desempeno/lib/cronograma"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoConfiguracionRoute } from "@/router"

/** Año escolar que abre la pestaña si la URL no trae otro (el del ciclo vigente del prototipo). */
const ANIO_INICIAL = 2026

interface Props {
  tabs: ReactNode
  aviso: ReactNode
  puedeEditar: boolean
}

/**
 * Cronograma del ciclo (D.5.CRO.1 a 3; informe, Sección 8.2). Lo publica la entidad territorial para toda la
 * instalación y los establecimientos lo heredan sin modificarlo (Regla 24). El año y el calendario eligen qué
 * cronograma se edita (viven en la URL); las etapas son un constructor repetible y los pesos de las valoraciones
 * suman 100 al publicar. Cambiar uno publicado genera una versión nueva.
 */
export function CronogramaTab({ tabs, aviso, puedeEditar }: Props) {
  const search = desempenoConfiguracionRoute.useSearch()
  const anio = search.anio ?? ANIO_INICIAL
  const calendario = search.calendario ?? "A"
  const q = useCronogramaQuery(anio, calendario)

  if (q.data) {
    return <FormCronograma key={JSON.stringify(q.data)} inicial={q.data} tabs={tabs} aviso={aviso} puedeEditar={puedeEditar} />
  }
  return (
    <>
      <EncabezadoConfiguracion tabs={tabs}>{aviso}</EncabezadoConfiguracion>
      <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
    </>
  )
}

type Modal = { tipo: "etapa"; etapa: Etapa | null } | { tipo: "eliminar"; etapa: Etapa } | { tipo: "publicar" } | null

function FormCronograma({ inicial, tabs, aviso, puedeEditar }: Props & { inicial: Cronograma }) {
  const navigate = desempenoConfiguracionRoute.useNavigate()
  const { notify } = useNotify()
  const [cronograma, setCronograma] = useState(inicial)
  const [modal, setModal] = useState<Modal>(null)
  // Cambio de año o calendario pendiente de confirmar porque hay cambios sin guardar.
  const [cambioPendiente, setCambioPendiente] = useState<{ anio: number; calendario: string } | null>(null)
  const [anioTexto, setAnioTexto] = useState(String(inicial.anio))

  const tipos = useLista("ED_TIPO_ETAPA")
  const calendarios = useCalendarios()
  const protocolos = useProtocolosActivosQuery()
  const etiquetas = Object.fromEntries(tipos.opciones.map((o) => [o.value, o.label])) as Partial<Record<TipoEtapa, string>>
  const guardar = useGuardarCronograma()
  const publicar = usePublicarCronograma()

  const cambios = JSON.stringify(cronograma) !== JSON.stringify(inicial)
  const pendiente = guardar.isPending || publicar.isPending
  const bloqueado = !puedeEditar || pendiente
  const etapas = ordenarEtapas(cronograma.etapas)
  const suma = sumaPesos(etapas)
  const erroresPublicar = erroresPublicacion(etapas, etiquetas)
  const publicado = cronograma.estado === "PUBLICADO" && !cambios

  const irA = (destino: { anio: number; calendario: string }) =>
    navigate({ search: (prev) => ({ ...prev, anio: destino.anio, calendario: destino.calendario }), replace: true })
  const elegir = (destino: { anio: number; calendario: string }) => (cambios ? setCambioPendiente(destino) : irA(destino))

  // Opciones de protocolo: los activos y, si el cronograma tiene uno que ya se inactivó, también ese.
  const opcionesProtocolo = (protocolos.data?.rows ?? []).map((p) => ({ value: String(p.id), label: `${p.nombre} · v${p.version}` }))

  const columnas: ColumnDef<Etapa>[] = [
    // La celda resuelve la etiqueta al pintarse: el valor de la fila queda en caché y la lista puede llegar después.
    { id: "tipo", accessorKey: "tipo", header: "Etapa", meta: { label: "Etapa" }, enableSorting: false, cell: ({ row }) => etiquetas[row.original.tipo] ?? row.original.tipo },
    { id: "nombre", accessorFn: (e) => e.nombre ?? "—", header: "Nombre", meta: { label: "Nombre" }, enableSorting: false },
    {
      id: "inicio",
      accessorKey: "inicio",
      header: "Fecha de inicio",
      meta: { label: "Fecha de inicio" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.inicio)}</span>,
    },
    {
      id: "fin",
      accessorKey: "fin",
      header: "Fecha de fin",
      meta: { label: "Fecha de fin" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.fin)}</span>,
    },
    {
      id: "peso",
      accessorKey: "peso",
      meta: { label: "Peso en la calificación final" },
      enableSorting: false,
      header: () => <span className="flex justify-center">Peso en la calificación final</span>,
      cell: ({ row }) => (
        <span className="block text-center tabular-nums">{esValoracion(row.original.tipo) && row.original.peso != null ? `${row.original.peso} %` : "—"}</span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(2),
      cell: ({ row }) => {
        const e = row.original
        const nombre = e.nombre ?? etiquetas[e.tipo] ?? e.tipo
        return (
          <AccionesFila
            etiqueta={`Acciones de la etapa ${nombre}`}
            acciones={[
              { id: "modificar", label: "Modificar", icon: <PencilIcon />, disabled: bloqueado, onSelect: () => setModal({ tipo: "etapa", etapa: e }) },
              { id: "eliminar", label: "Eliminar", icon: <TrashIcon />, destructiva: true, disabled: bloqueado, onSelect: () => setModal({ tipo: "eliminar", etapa: e }) },
            ]}
          />
        )
      },
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: etapas,
    pageCount: 1,
    getRowId: (e) => String(e.id ?? `${e.tipo}-${e.inicio}`),
    pageIndex: 0,
    pageSize: 50,
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-etapas-column-visibility",
  })

  // Las etapas nuevas no tienen id hasta guardar: se identifican por su posición en la lista original.
  const reemplazar = (anterior: Etapa | null, nueva: Etapa) =>
    setCronograma((c) => ({
      ...c,
      etapas: anterior ? c.etapas.map((x) => (x === anterior ? nueva : x)) : [nueva, ...c.etapas],
    }))

  const acciones = (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {cambios && (
        <Button size="sm" variant="outline" color="neutral" disabled={bloqueado} onClick={() => setCronograma(inicial)}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        color="neutral"
        disabled={bloqueado || !cambios}
        onClick={() =>
          guardar.mutate(cronograma, { onSuccess: (c) => notify(`Cronograma guardado (v${c.version}).`, { variant: "success" }) })
        }
      >
        <FloppyDiskIcon data-icon="inline-start" />
        Guardar
      </Button>
      <Button size="sm" disabled={bloqueado || publicado} onClick={() => setModal({ tipo: "publicar" })}>
        <PaperPlaneTiltIcon data-icon="inline-start" />
        Publicar cronograma
      </Button>
    </div>
  )

  return (
    <>
      <EncabezadoConfiguracion tabs={tabs} action={acciones}>
        {aviso}
      </EncabezadoConfiguracion>
      <TableScreenBody>
        <div className="flex flex-col gap-5 pt-4 pb-6">
          <ErrorNoticeBanner error={guardar.error} />
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
            <Field variant="outlined">
              <FieldLabel htmlFor="cronograma-anio">
                Año escolar evaluado*
              </FieldLabel>
              <Input placeholder="Agregar"
                id="cronograma-anio"
                inputMode="numeric"
                value={anioTexto}
                onChange={(e) => setAnioTexto(toDigitsOnly(e.target.value, 4))}
                // Al salir del campo con un año completo se abre su cronograma.
                onBlur={() => {
                  const n = Number(anioTexto)
                  if (anioTexto.length === 4 && n !== cronograma.anio) elegir({ anio: n, calendario: cronograma.calendario })
                  else setAnioTexto(String(cronograma.anio))
                }}
              />
            </Field>
            <Field variant="outlined">
              <FieldLabel htmlFor="cronograma-calendario">
                Calendario*
              </FieldLabel>
              <Select
                items={Object.fromEntries(calendarios.opciones.map((o) => [o.value, o.label]))}
                value={cronograma.calendario}
                onValueChange={(v) => v && v !== cronograma.calendario && elegir({ anio: cronograma.anio, calendario: v })}
              >
                <SelectTrigger id="cronograma-calendario">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {calendarios.opciones.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field variant="outlined">
              <FieldLabel htmlFor="cronograma-protocolo">
                Protocolo de evaluación*
              </FieldLabel>
              <Select
                items={Object.fromEntries(opcionesProtocolo.map((o) => [o.value, o.label]))}
                value={cronograma.protocoloId == null ? null : String(cronograma.protocoloId)}
                disabled={bloqueado}
                onValueChange={(v) => v && setCronograma((c) => ({ ...c, protocoloId: Number(v) }))}
              >
                <SelectTrigger id="cronograma-protocolo">
                  <SelectValue placeholder="Seleccione" />
                </SelectTrigger>
                <SelectContent>
                  {opcionesProtocolo.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <section aria-labelledby="cronograma-etapas" className="flex flex-col gap-3">
            {/* Título del constructor con su «Agregar etapa» a la derecha (CLAUDE.md §13: el ítem nuevo entra arriba). */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
              <h3 id="cronograma-etapas" className="text-base font-semibold">
                Etapas del ciclo<span className="text-red">*</span>
              </h3>
              <Button size="sm" disabled={bloqueado} onClick={() => setModal({ tipo: "etapa", etapa: null })}>
                <ControlPointIcon data-icon="inline-start" />
                Agregar etapa
              </Button>
            </div>
            <DataTable table={table} isPending={false} isError={false} onRetry={() => {}} emptyMessage="Aún no hay etapas. Agregue la primera." />
          </section>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="tabular-nums">
              Pesos de las valoraciones: <strong>{suma} %</strong>
              {suma !== 100 && etapas.some((e) => esValoracion(e.tipo)) ? " (deben sumar 100 al publicar)" : ""}
            </span>
            <span className="flex items-center gap-1.5">
              <LockIcon aria-hidden className="size-4 text-muted-foreground" />
              Versión {cronograma.version}
            </span>
            <span className="flex items-center gap-1.5">
              Estado{" "}
              {publicado ? (
                <Badge variant="soft" color="success">
                  Publicado
                </Badge>
              ) : (
                <Badge variant="soft" color="neutral">
                  Borrador
                </Badge>
              )}
            </span>
          </div>
          {cronograma.estado === "PUBLICADO" && cambios && (
            <Alert>
              <WarningIcon aria-hidden="true" />
              <AlertDescription>
                Este cronograma ya está publicado: al guardar los cambios se crea la versión {cronograma.version + 1} y se avisa a
                evaluadores y evaluados de los ciclos abiertos.
              </AlertDescription>
            </Alert>
          )}
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
        </div>
      </TableScreenBody>

      {modal?.tipo === "etapa" && (
        <DialogEtapa
          etapa={modal.etapa}
          otras={cronograma.etapas.filter((x) => x !== modal.etapa)}
          onClose={() => setModal(null)}
          onGuardar={(nueva) => {
            reemplazar(modal.etapa, nueva)
            setModal(null)
          }}
        />
      )}
      {modal?.tipo === "eliminar" && (
        <DialogoConfirmar
          titulo={`Eliminar la etapa ${modal.etapa.nombre ?? etiquetas[modal.etapa.tipo] ?? ""}`}
          accion="Eliminar"
          icono={<TrashIcon data-icon="inline-start" />}
          destructiva
          pendiente={false}
          onClose={() => setModal(null)}
          onConfirmar={() => {
            const quitada = modal.etapa
            setCronograma((c) => ({ ...c, etapas: c.etapas.filter((x) => x !== quitada) }))
            setModal(null)
          }}
        >
          <p>Se quita del cronograma al guardar. Las etapas que ya cerraron no se pueden quitar de uno publicado.</p>
        </DialogoConfirmar>
      )}
      {modal?.tipo === "publicar" && (
        <DialogoConfirmar
          titulo="Publicar cronograma"
          accion="Publicar"
          icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
          pendiente={publicar.isPending}
          error={publicar.error ?? (erroresPublicar.length ? new Error(erroresPublicar[0]) : null)}
          onClose={() => {
            publicar.reset()
            setModal(null)
          }}
          onConfirmar={() =>
            publicar.mutate(cronograma, {
              onSuccess: (c) => {
                notify(`Cronograma publicado (v${c.version}).`, { variant: "success" })
                setModal(null)
              },
            })
          }
        >
          <p>
            Cronograma v{cronograma.version} · Calendario {cronograma.calendario}
            {cronograma.protocoloId != null ? ` · ${opcionesProtocolo.find((o) => o.value === String(cronograma.protocoloId))?.label ?? ""}` : ""}.
            Al publicarlo, los establecimientos pueden abrir su ciclo con estas fechas y no las pueden modificar.
          </p>
          <p>
            Los pesos de las valoraciones suman {suma} (
            {etapas
              .filter((e) => esValoracion(e.tipo))
              .map((e) => `${e.peso ?? 0} %`)
              .join(" y ")}
            ). Cambiar fechas o pesos después genera una versión nueva y avisa a evaluadores y evaluados de los ciclos abiertos; las etapas
            cerradas no se cambian ni se acortan las que están en curso.
          </p>
        </DialogoConfirmar>
      )}
      <ConfirmDiscardDialog
        open={cambioPendiente != null}
        onOpenChange={(o) => {
          if (!o) {
            setCambioPendiente(null)
            setAnioTexto(String(cronograma.anio))
          }
        }}
        onConfirm={() => {
          if (cambioPendiente) irA(cambioPendiente)
          setCambioPendiente(null)
        }}
      />
    </>
  )
}
