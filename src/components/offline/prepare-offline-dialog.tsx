import { useState, useSyncExternalStore } from "react"
import { format, isToday } from "date-fns"
import { es } from "date-fns/locale"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  CaretDownIcon,
  CheckCircleIcon,
  CloudOffIcon,
  CloudSyncIcon,
  WarningIcon,
} from "@/components/ui/icons"
import { Progress } from "@/components/ui/progress"
import {
  defaultPeriodos,
  prepareFreshness,
  type PrepareFreshness,
  uniqueAsignaturas,
} from "@/components/offline/prepare-offline-plan"
import { OnlineOnlyTooltip } from "@/components/offline/online-only-tooltip"
import { StorageStatusCard } from "@/components/offline/storage-status-card"
import { vaultStore } from "@/lib/offline/vault"
import { PinSetupCard } from "@/components/offline/pin-setup-card"
import { InstallAppNotice } from "@/components/offline/install-app-notice"
import { useUser } from "@/lib/auth"
import { formatBytes } from "@/lib/offline/storage-status"
import { getDeviceMode } from "@/lib/offline/query-persister"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import {
  cancelPrepare,
  hasResumableCheckpoint,
  prepareStore,
  preparePercent,
  type PrepareRunStats,
  type PrepareSnapshot,
} from "@/features/offline/lib/prepare-engine"
import { fetchPrepareOptions } from "@/features/offline/lib/prepare-tasks"
import { retryFailedPrepare, startPrepareJob } from "@/features/offline/lib/prepare-job"
import { failedCountText } from "@/features/offline/lib/prepare-labels"
import { isAutoPrepareEnabled, setAutoPrepareEnabled } from "@/features/offline/lib/auto-prepare"

const FRESHNESS_CLASS: Record<PrepareFreshness, string> = {
  fresca: "text-green",
  envejeciendo: "text-yellow",
  vieja: "text-red",
}

/** Alcance para roles sin grupos propios (super admin, rector, coordinación). */
const MENU_SCOPE_COPY =
  "Se guardará todo lo de tu menú: establecimientos, sedes, periodos, informes, catálogos y lo que ya abriste en esta sesión."

export const BACKGROUND_TOAST =
  "Preparando en segundo plano. Puedes seguir trabajando; te avisamos al terminar."

function formatPreparacion(at: number): string {
  return isToday(at) ? `hoy ${format(at, "HH:mm")}` : format(at, "d MMM, HH:mm", { locale: es })
}

function toggle(set: Set<number>, id: number, checked: boolean): Set<number> {
  const next = new Set(set)
  if (checked) next.add(id)
  else next.delete(id)
  return next
}

interface CheckListProps<T> {
  legend: string
  items: T[]
  getId: (item: T) => number
  getLabel: (item: T) => string
  selected: Set<number>
  onChange: (next: Set<number>) => void
  disabled: boolean
}

function CheckList<T>({
  legend,
  items,
  getId,
  getLabel,
  selected,
  onChange,
  disabled,
}: CheckListProps<T>) {
  if (items.length === 0) return null
  const allChecked = items.every((item) => selected.has(getId(item)))
  return (
    <div role="group" aria-label={legend} className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{legend}</span>
        {items.length > 1 && (
          <Button
            variant="link"
            color="primary"
            size="sm"
            disabled={disabled}
            onClick={() => onChange(allChecked ? new Set() : new Set(items.map(getId)))}
          >
            {allChecked ? "Ninguno" : "Todos"}
          </Button>
        )}
      </div>
      <div className="flex max-h-36 min-w-0 flex-col gap-1 overflow-y-auto pr-1">
        {items.map((item) => {
          const id = getId(item)
          const label = getLabel(item)
          return (
            <label key={id} className="flex min-w-0 items-center gap-2 text-sm">
              <Checkbox
                checked={selected.has(id)}
                disabled={disabled}
                aria-label={label}
                onCheckedChange={(checked) => onChange(toggle(selected, id, checked === true))}
              />
              <span className="min-w-0 truncate">{label}</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

function OptionCheckbox({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex min-w-0 items-start gap-2">
      <Checkbox
        className="mt-0.5"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onCheckedChange={(next) => onChange(next === true)}
      />
      <span className="min-w-0">
        {label}
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </label>
  )
}

/** Lista legible de lo que falló (se reusa en el popover del header). */
export function PrepareFailedList({ snapshot }: { snapshot: PrepareSnapshot }) {
  if (snapshot.failedDetails.length === 0) return null
  return (
    <ul
      data-slot="prepare-failed-list"
      className="flex max-h-40 list-disc flex-col gap-0.5 overflow-y-auto pl-4 text-xs break-words"
    >
      {snapshot.failedDetails.map((f, i) => (
        <li key={i}>
          {f.label}: {f.message}
        </li>
      ))}
    </ul>
  )
}

/**
 * Qué hizo la última corrida: cuánto se actualizó y cuánto ya estaba al día
 * (no se bajó ni se reescribió). Los `data-*` los lee el E2E incremental.
 */
function PrepareRunSummary({ stats }: { stats: PrepareRunStats }) {
  const alDia = stats.fresh + stats.notModified
  const segundos = Math.max(1, Math.round(stats.durationMs / 1000))
  return (
    <p
      className="text-xs text-muted-foreground"
      data-slot="prepare-run-summary"
      data-written={stats.rowsWritten}
      data-unchanged={stats.rowsUnchanged}
      data-fresh={stats.fresh}
      data-not-modified={stats.notModified}
      data-fetched={stats.fetched}
      data-conditional={stats.conditionalRequests}
      data-duration-ms={stats.durationMs}
    >
      {stats.force ? "Se volvió a bajar todo" : `${alDia} ya estaban al día`} ·{" "}
      {stats.rowsWritten === 1 ? "1 dato actualizado" : `${stats.rowsWritten} datos actualizados`} · {segundos} s
    </p>
  )
}

/** Estado de la corrida en curso o de la última (dentro del diálogo). */
function PrepareStatus({
  snapshot,
  onRetry,
  retryDisabled,
}: {
  snapshot: PrepareSnapshot
  onRetry: () => void
  retryDisabled: boolean
}) {
  if (snapshot.running || snapshot.remote != null) {
    const { done, total } = snapshot.remote ?? snapshot
    const texto = snapshot.paused
      ? `En pausa: esperando conexión (${done} de ${total}). Sigue sola cuando vuelva.`
      : `Preparando en segundo plano… ${done} de ${total}${snapshot.remote ? " (en otra pestaña)" : ""}`
    return (
      <div className="flex min-w-0 flex-col gap-2 rounded-md border px-3 py-2" role="status">
        <Progress value={preparePercent(snapshot)} aria-label="Progreso de la preparación">
          <span className="text-sm">{texto}</span>
        </Progress>
        <p className="text-xs text-muted-foreground">
          Puedes cerrar esta ventana y seguir trabajando: el progreso queda en el indicador del
          encabezado.
        </p>
        <Button
          variant="ghost"
          color="destructive"
          size="sm"
          className="self-start"
          onClick={cancelPrepare}
        >
          Cancelar preparación
        </Button>
      </div>
    )
  }
  switch (snapshot.lastOutcome) {
    case "ok":
      return (
        <Alert>
          <CheckCircleIcon className="text-green" />
          <AlertTitle className="text-green">
            Listo. Este equipo puede usarse sin conexión.
          </AlertTitle>
          {snapshot.archivoBytes != null && (
            <AlertDescription>
              Archivos guardados: {formatBytes(snapshot.archivoBytes)}.
            </AlertDescription>
          )}
        </Alert>
      )
    case "parcial":
      return (
        <Alert variant="destructive">
          <WarningIcon />
          <AlertTitle>{failedCountText(snapshot.failed.length)}</AlertTitle>
          <AlertDescription className="flex min-w-0 flex-col gap-2">
            <span>Lo demás quedó guardado. Puedes reintentar solo lo que falló.</span>
            <PrepareFailedList snapshot={snapshot} />
            <Button
              variant="outline"
              color="primary"
              size="sm"
              className="self-start"
              disabled={retryDisabled}
              onClick={onRetry}
            >
              Reintentar lo que falló
            </Button>
          </AlertDescription>
        </Alert>
      )
    case "sin-conexion":
      return (
        <Alert variant="destructive">
          <CloudOffIcon />
          <AlertTitle>Sin conexión</AlertTitle>
          <AlertDescription>
            Lo descargado quedó guardado. Usa "Continuar" cuando vuelva la red.
          </AlertDescription>
        </Alert>
      )
    case "sin-espacio":
      return (
        <Alert variant="destructive">
          <WarningIcon />
          <AlertTitle>El almacenamiento del equipo está casi lleno</AlertTitle>
          <AlertDescription>Libera espacio y usa "Continuar".</AlertDescription>
        </Alert>
      )
    case "cancelada":
      return (
        <Alert>
          <CloudSyncIcon />
          <AlertTitle>Preparación cancelada</AlertTitle>
          <AlertDescription>
            Lo descargado quedó guardado. Usa "Continuar" para seguir desde ahí.
          </AlertDescription>
        </Alert>
      )
    case "sesion":
      return (
        <Alert>
          <CloudSyncIcon />
          <AlertTitle>Preparación detenida: se cerró la sesión</AlertTitle>
          <AlertDescription>
            Lo descargado quedó guardado. Usa "Continuar" para seguir desde ahí.
          </AlertDescription>
        </Alert>
      )
    default:
      return null
  }
}

/**
 * "Preparar para usar sin conexión" (plan offline §7.9, D-6/D-14). Un solo
 * botón principal: "Preparar este equipo" (todo el año, sin archivos: lo más
 * útil para un docente que no quiere decidir nada) o "Continuar" si quedó una
 * corrida a medias. Retroalimentación de soporte (2026-11): el público son
 * docentes con poca experiencia tecnológica, así que periodos, archivos y
 * "Volver a descargar todo" quedan en "Opciones avanzadas", cerrado. La corrida es un TRABAJO EN SEGUNDO PLANO
 * (`prepare-job.ts`): el diálogo se cierra enseguida y el progreso,
 * "Cancelar" y el aviso de fin viven en el header (`OfflineDataStatus`);
 * reabrir el diálogo muestra el progreso. Grupos/asignaturas/periodos,
 * archivos y "automático" van en "Opciones avanzadas"; los selectores solo aparecen si
 * el usuario tiene grupos propios (super admin, rector o coordinación no los
 * tienen: se guarda lo de su menú).
 */
export function PrepareOfflineDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const { data: user } = useUser()
  const onlineOnly = useOnlineOnly()
  const shared = getDeviceMode() === "compartido"
  const snapshot = useSyncExternalStore(
    prepareStore.subscribe,
    prepareStore.getSnapshot,
    prepareStore.getSnapshot,
  )
  const [incluirArchivos, setIncluirArchivos] = useState(false)
  const [forzar, setForzar] = useState(false)
  const [autoPrepare, setAutoPrepare] = useState(isAutoPrepareEnabled)
  // `null` = sin tocar: rige "todo el año" (todos los grupos, asignaturas y periodos).
  const [grupos, setGrupos] = useState<Set<number> | null>(null)
  const [asignaturas, setAsignaturas] = useState<Set<number> | null>(null)
  const [periodos, setPeriodos] = useState<Set<number> | null>(null)

  const options = useQuery({
    queryKey: ["offline", "prepare-options"],
    queryFn: () => fetchPrepareOptions(queryClient),
    enabled: open && !shared && !onlineOnly.disabled,
    staleTime: 60_000,
  })
  const opciones = options.data ?? { grupos: [], asignaturas: [], periodos: [] }
  const asignaturasUnicas = uniqueAsignaturas(opciones.asignaturas)
  // Super admin, rector o coordinación SIN rol docente: no tienen grupos
  // propios que elegir (el backend devuelve listas vacías, o en el mock todas
  // las del colegio). Para ellos no hay selectores: se guarda su menú.
  const roles = user?.roles ?? []
  const soloDirectivo =
    roles.some((r) => /RECTOR|COORDINADOR|SUPER_ADMINISTRADOR/.test(r)) &&
    !roles.some((r) => /DOCENTE|DIRECTOR_GRUPO/.test(r))
  const conGrupos = opciones.grupos.length > 0 && !soloDirectivo
  const personalizada = grupos != null || asignaturas != null || periodos != null
  const gruposSel = grupos ?? new Set(opciones.grupos.map((g) => g.grupoId))
  const asignaturasSel = asignaturas ?? new Set(asignaturasUnicas.map((a) => a.asignaturaId))
  const periodosSel = periodos ?? new Set(opciones.periodos.map((p) => p.id))

  const enCurso = snapshot.running || snapshot.remote != null
  const reanudable = !enCurso && hasResumableCheckpoint()
  // PIN obligatorio: sin él no se descarga nada al equipo.
  const vault = useSyncExternalStore(vaultStore.subscribe, vaultStore.get, () => "sin-pin" as const)
  const sinPin = !shared && vault === "sin-pin"
  const disabled = shared || sinPin || onlineOnly.disabled || enCurso
  const cargandoOpciones = options.fetchStatus === "fetching" && options.isPending
  const lastPrepare = snapshot.lastPrepareAt

  function iniciar() {
    void startPrepareJob(queryClient, {
      roles,
      origin: "manual",
      options: opciones,
      selection: personalizada
        ? { grupos: gruposSel, asignaturas: asignaturasSel, periodos: periodosSel }
        : undefined,
      incluirArchivos,
      resume: reanudable && !forzar,
      force: forzar,
    })
    toast.info(BACKGROUND_TOAST)
    onOpenChange(false)
  }

  function reintentar() {
    void retryFailedPrepare(queryClient)
    toast.info(BACKGROUND_TOAST)
    onOpenChange(false)
  }

  const primaryLabel = forzar
    ? "Volver a descargar todo"
    : reanudable
    ? "Continuar"
    : personalizada
      ? "Preparar selección"
      : "Preparar este equipo"
  const nGrupos = opciones.grupos.length
  const scope = cargandoOpciones
    ? "Revisando qué hay para guardar…"
    : conGrupos
      ? `Se guardarán tus ${nGrupos} ${nGrupos === 1 ? "grupo" : "grupos"} con sus planillas, actividades, unidades, asistencia e informes${personalizada ? " (según tu selección)" : " de todo el año"}, además de los catálogos y lo ya abierto.`
      : MENU_SCOPE_COPY

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="flex max-h-[90dvh] min-w-0 flex-col gap-4 overflow-hidden sm:max-w-lg">
        <DialogHeader className="min-w-0 shrink-0 pr-8">
          <DialogTitle>Preparar para usar sin conexión</DialogTitle>
          <DialogDescription>
            Guarda en este equipo lo que necesita para trabajar sin internet. Tarda unos minutos y
            puede seguir usando la plataforma mientras tanto.
          </DialogDescription>
        </DialogHeader>

        <div className="scrollbar-slim -mx-6 flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto px-6 text-sm">
          {shared && <InstallAppNotice />}
          {sinPin && !onlineOnly.disabled && <PinSetupCard onCreated={iniciar} />}
          {!shared && onlineOnly.disabled && !enCurso && (
            <Alert>
              <CloudOffIcon />
              <AlertDescription>{onlineOnly.tooltip}</AlertDescription>
            </Alert>
          )}

          {!shared && (
            <PrepareStatus
              snapshot={snapshot}
              onRetry={reintentar}
              retryDisabled={onlineOnly.disabled || enCurso}
            />
          )}

          {!shared && !enCurso && snapshot.lastRunStats && (
            <PrepareRunSummary stats={snapshot.lastRunStats} />
          )}

          {!shared && !enCurso && lastPrepare && (
            <p className={FRESHNESS_CLASS[prepareFreshness(lastPrepare)]}>
              Última preparación: {formatPreparacion(lastPrepare)}
              {prepareFreshness(lastPrepare) === "vieja"
                ? ". Hace más de un mes: conviene volver a preparar."
                : "."}
            </p>
          )}

          {!shared && !sinPin && !onlineOnly.disabled && (
            <>
              <p className="text-muted-foreground" data-slot="prepare-scope">
                {scope}
              </p>
              {options.isError && (
                <p className="text-red">
                  No pudimos cargar tus grupos y asignaturas. Se prepararán solo los catálogos y lo
                  ya abierto.
                </p>
              )}

              <Collapsible className="min-w-0 rounded-md border">
                <CollapsibleTrigger
                  render={
                    <Button
                      variant="ghost"
                      color="neutral"
                      className="group w-full justify-between rounded-md px-3"
                    />
                  }
                >
                  Opciones avanzadas
                  <CaretDownIcon
                    data-icon="inline-end"
                    className="transition-transform group-data-[panel-open]:rotate-180"
                  />
                </CollapsibleTrigger>
                <CollapsibleContent className="flex min-w-0 flex-col gap-3 border-t border-border px-3 pt-3 pb-3">
                  {conGrupos && (
                    <div className="grid min-w-0 gap-3 sm:grid-cols-3">
                      <CheckList
                        legend="Grupos"
                        items={opciones.grupos}
                        getId={(g) => g.grupoId}
                        getLabel={(g) => g.nombre}
                        selected={gruposSel}
                        onChange={setGrupos}
                        disabled={disabled || cargandoOpciones}
                      />
                      <CheckList
                        legend="Asignaturas"
                        items={asignaturasUnicas}
                        getId={(a) => a.asignaturaId}
                        getLabel={(a) => a.nombre}
                        selected={asignaturasSel}
                        onChange={setAsignaturas}
                        disabled={disabled || cargandoOpciones}
                      />
                      <CheckList
                        legend="Periodos"
                        items={opciones.periodos}
                        getId={(p) => p.id}
                        getLabel={(p) => p.nombre}
                        selected={periodosSel}
                        onChange={setPeriodos}
                        disabled={disabled || cargandoOpciones}
                      />
                    </div>
                  )}
                  {conGrupos && periodos == null && opciones.periodos.length > 1 && (
                    <Button
                      variant="link"
                      color="primary"
                      size="sm"
                      className="self-start px-0"
                      disabled={disabled}
                      onClick={() =>
                        setPeriodos(
                          new Set(
                            defaultPeriodos(opciones.periodos, format(new Date(), "yyyy-MM-dd")),
                          ),
                        )
                      }
                    >
                      Solo el periodo actual (más rápido)
                    </Button>
                  )}
                  {conGrupos && (
                    <OptionCheckbox
                      label="Incluir archivos"
                      hint="Evidencias de las planillas elegidas (hasta 5 MB cada una). Ocupa más espacio y tarda más."
                      checked={incluirArchivos}
                      disabled={disabled}
                      onChange={setIncluirArchivos}
                    />
                  )}
                  <OptionCheckbox
                    label="Volver a descargar todo"
                    hint="Úselo solo si algo se ve desactualizado. Tarda más que la preparación normal."
                    checked={forzar}
                    disabled={disabled}
                    onChange={setForzar}
                  />
                  <OptionCheckbox
                    label="Guardar datos automáticamente"
                    hint="Con conexión, este equipo vuelve a preparar todo el año cada pocas horas (solo lo que cambió y sin pasarse del espacio disponible)."
                    checked={autoPrepare}
                    onChange={(checked) => {
                      setAutoPrepare(checked)
                      setAutoPrepareEnabled(checked)
                    }}
                  />
                </CollapsibleContent>
              </Collapsible>
            </>
          )}

          {!shared && !sinPin && <StorageStatusCard />}
        </div>

        <DialogFooter className="min-w-0 shrink-0">
          <Button variant="outline" color="neutral" onClick={() => onOpenChange(false)}>
            {sinPin ? "Ahora no" : "Cerrar"}
          </Button>
          {!shared && !sinPin && !enCurso && (
            <Button disabled={disabled || cargandoOpciones} onClick={iniciar}>
              {primaryLabel}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * "Preparar sin conexión" en el header de Planeador y Asistencia (mismo
 * diálogo que el menú de la cuenta). Sin red queda deshabilitado con el
 * tooltip estándar.
 */
export function PrepareOfflineButton() {
  const [open, setOpen] = useState(false)
  const onlineOnly = useOnlineOnly()
  return (
    <>
      <OnlineOnlyTooltip tooltip={onlineOnly.tooltip}>
        <Button
          variant="outline"
          color="primary"
          size="sm"
          className="shrink-0"
          disabled={onlineOnly.disabled}
          onClick={() => setOpen(true)}
        >
          <CloudOffIcon data-icon="inline-start" />
          Preparar sin conexión
        </Button>
      </OnlineOnlyTooltip>
      <PrepareOfflineDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
