import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { InfoIcon, PencilIcon, SpinnerIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import {
  articuloIndefinidoRotulo,
  deArticuloRotulo,
  demostrativoRotulo,
  pluralizarRotulo,
  terminacionRotulo,
} from "@/features/academic-management/commons/utils/rotulos"
import { ROTULO_ACTIVIDAD_FALLBACK } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { ROTULO_UNIDAD_FALLBACK } from "@/features/planeador/lib/unidad-instrumento-label"
import type { ReferenteEnunciado } from "@/features/planeador/api/query/use-referente-curricular-query"
import type { CriterioUnidad } from "@/features/planeador/api/types/unidad-tematica"

function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">—</p>
  }
  return (
    <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

/** Cada sección trae su Título (negrita) como encabezado, seguido de su
 *  Descripción completa — sin título, se muestra solo la descripción (como
 *  antes de que `titulo` existiera). Exportado: también la usa
 *  `unidad-detalle-panel.tsx` (pestaña "Información general" de la unidad). */
export function ContenidosList({ items }: { items: { titulo?: string; descripcion: string }[] }) {
  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">—</p>
  }
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} className="text-sm">
          {item.titulo && <p className="font-semibold">{item.titulo}</p>}
          <p className="text-muted-foreground whitespace-pre-line">{item.descripcion}</p>
        </li>
      ))}
    </ul>
  )
}

interface UnidadFichaProps {
  nombre: string
  descripcion: string
  objetivos: string[]
  contenidos: { titulo?: string; descripcion: string }[]
  /** Rótulo real del instrumento ("Proyecto pedagógico" en Preescolar,
   *  "Unidad temática" en el resto) — mismo dato que ya resuelve el resto
   *  del form/detalle (`resolveInstrumentoLabel`/`instrumentoLabelFromReferente`).
   *  Default `ROTULO_UNIDAD_FALLBACK`: antes el título decía "Unidad temática
   *  seleccionada" siempre, aunque la unidad fuera un Proyecto pedagógico. */
  instrumentoLabel?: string
  /** Si se pasa, muestra el lápiz de "editar" arriba a la derecha. */
  onEditar?: () => void
  className?: string
}

/**
 * Ficha de la unidad temática elegida en una actividad — 3 columnas
 * (Descripción / Objetivos / Contenidos) con el título "<instrumento>
 * seleccionado: <nombre>" y un lápiz opcional para ir a editar la unidad.
 *
 * Presentacional pura (sin fetch propio): tanto `UnidadSection`
 * (`form-editar-actividad.tsx`, al elegir la unidad en el form) como
 * `DetailSections` (panel de detalle de solo lectura) la usan con los
 * datos ya resueltos — la unidad no lleva su descripción/objetivos/
 * contenidos "congelados" en la actividad (esos campos quedan siempre
 * vacíos contra el backend real, ver `toActividadDetalle`), así que cada
 * lugar los trae de la unidad misma (`useUnidadDetalleQuery`).
 */
export function UnidadFicha({
  nombre,
  descripcion,
  objetivos,
  contenidos,
  instrumentoLabel = ROTULO_UNIDAD_FALLBACK,
  onEditar,
  className,
}: UnidadFichaProps) {
  return (
    <fieldset className={cn("rounded-md border bg-card px-4 pb-4", className)}>
      <legend className="flex w-full items-center justify-between gap-2 px-1.5 text-sm font-semibold">
        <span>
          {instrumentoLabel}: {nombre}
        </span>
        {onEditar && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  color="neutral"
                  size="icon-xs"
                  aria-label={`Editar ${nombre}`}
                  onClick={onEditar}
                />
              }
            >
              <PencilIcon />
            </TooltipTrigger>
            <TooltipContent>{`Editar ${nombre}`}</TooltipContent>
          </Tooltip>
        )}
      </legend>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="mb-2 text-sm font-semibold">Descripción</p>
          {descripcion ? (
            <p className="text-muted-foreground text-sm">{descripcion}</p>
          ) : (
            <p className="text-muted-foreground text-sm">—</p>
          )}
        </div>
        <div>
          {/* Sin "de la unidad" — mismo motivo que `Columna` en
              `unidad-detalle-panel.tsx`: el rótulo real del instrumento
              (Unidad temática / Proyecto pedagógico) no concuerda en género
              con "de la". */}
          <p className="mb-2 text-sm font-semibold">Objetivos</p>
          <BulletList items={objetivos} />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Contenidos</p>
          <ContenidosList items={contenidos} />
        </div>
      </div>
    </fieldset>
  )
}

interface EnunciadosEvidenciasChecklistProps {
  /** Rótulo real del instrumento ("Unidad temática", "Proyecto pedagógico",
   *  …) — ver `resolveInstrumentoLabel` en `use-unidades-tabs-query.ts`.
   *  Nunca un literal fijo: varía por nivel educativo. */
  instrumentoLabel: string
  nivel1Etiqueta: string
  nivel2Etiqueta: string
  /** `ROTULO_EJECUCION` ("Actividad", "Experiencia"…) para los avisos; sin él, el genérico. */
  actividadLabel?: string
  enunciados: ReferenteEnunciado[]
  /** Ids de evidencias tildadas para esta actividad. */
  seleccionadas: number[]
  onToggle: (evidenciaId: number) => void
  /** Evidencias que quedan tildadas y sin poder destildar. Lo usa SOLO el
   *  panel de detalle de solo lectura (`DetailSections`), donde tocar el
   *  checkbox guarda al instante con `POST /actividades/:id/evidencias` —
   *  ese endpoint únicamente agrega, no hay forma de desvincular desde ahí
   *  todavía. El form de crear/editar actividad (`form-editar-actividad.tsx`)
   *  NO pasa esta prop: ahí la selección completa viaja recién al enviar el
   *  form, con `PUT /actividades/:id` (reemplazo completo, ver
   *  `update-actividad.ts`), así que tildar y destildar funciona igual. */
  disabledIds?: number[]
  /** Deshabilita TODO el checklist (form de actividad en solo lectura). */
  disabled?: boolean
  /** Id de la evidencia que se está guardando ahora mismo (panel de
   *  detalle, guardado inmediato) — le muestra un spinner en vez del
   *  checkbox mientras la mutación está en vuelo. */
  pendingId?: number | null
  /** Marca la sección en rojo (form de actividad: el backend rechazó el guardado
   *  porque no hay ninguna evidencia marcada). `scrollToFirstInvalidField` la
   *  encuentra por `data-invalid` y enfoca el primer checkbox. */
  invalid?: boolean
  className?: string
}

/**
 * Sección "Enunciado y evidencias del <instrumento>": un grupo por cada
 * enunciado que la UNIDAD ya relacionó (`unidad.enunciadosDba`, elegidos en
 * `UnidadInfoGeneralFields`/`CrearUnidadPopover`) — no todo el catálogo del
 * referente curricular de GRADO + ASIGNATURA (`GET /planeador/referente-
 * curricular`, `useReferenteCurricularQuery`), que trae TODOS los
 * enunciados posibles de ese nivel educativo, los haya adoptado la unidad o
 * no. El caller (`UnidadFichaYEvidencias`/`UnidadFichaYEvidenciasDetalle`)
 * ya filtra `enunciados` antes de pasarlos acá. Cada enunciado muestra un
 * checkbox por cada una de sus evidencias (nivel 2, hijas de ese enunciado).
 *
 * Los rótulos ("Enunciado"/"Evidencia" vs "Propósito"/"Imprescindible", y el
 * nombre del instrumento en el título) son SIEMPRE los que trae
 * `nivel1Etiqueta`/`nivel2Etiqueta`/`instrumentoLabel` — nunca un literal
 * fijo, varían por nivel educativo.
 */
export function EnunciadosEvidenciasChecklist({
  instrumentoLabel,
  nivel1Etiqueta,
  nivel2Etiqueta,
  actividadLabel = ROTULO_ACTIVIDAD_FALLBACK,
  enunciados,
  seleccionadas,
  onToggle,
  disabledIds = [],
  disabled: disabledTodo = false,
  pendingId = null,
  invalid = false,
  className,
}: EnunciadosEvidenciasChecklistProps) {
  // "Propósitos e imprescindibles del…" en Preescolar, "Enunciados y
  // evidencias del…" en el resto — nunca el literal "Enunciado y
  // evidencias" fijo (lo que decía antes): el título tiene que salir de
  // `nivel1Etiqueta`/`nivel2Etiqueta`, los mismos rótulos reales que ya
  // resuelve `EnunciadosEvidenciasChecklist` para el resto de sus textos.
  const titulo = capitalizar(`${pluralizar(nivel1Etiqueta)} y ${pluralizar(nivel2Etiqueta)} ${deArticuloRotulo(instrumentoLabel)} ${instrumentoLabel.toLowerCase()}`)

  if (enunciados.length === 0) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        <h4 className="text-sm font-semibold">{titulo}</h4>
        <p className="text-muted-foreground text-sm">
          {`${capitalizar(demostrativoRotulo(instrumentoLabel))} ${instrumentoLabel.toLowerCase()} todavía no tiene ${pluralizar(nivel1Etiqueta)} relacionados.`}
        </p>
      </div>
    )
  }

  return (
    <div
      data-invalid={invalid || undefined}
      className={cn("flex flex-col gap-4", invalid && "border-red-stroke bg-red-22 rounded-md border p-3", className)}
    >
      <h4 className={cn("text-sm font-semibold", invalid && "text-red")}>{titulo}</h4>

      {/* `auto-fill` + `minmax(...,1fr)` en vez de un `grid-cols-N` fijo: con
          un solo propósito, esa columna ocupaba 1/4 del ancho y el resto
          quedaba vacío (ver captura del feedback). Así la columna estira
          hasta llenar la fila cuando hay pocos, y el mínimo hace que las
          demás bajen de línea en vez de angostarse sin límite cuando hay
          muchos. */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
        {enunciados.map((enunciado) => (
          <div key={enunciado.id} className="flex flex-col gap-2">
            <p className="text-sm font-semibold">{enunciado.text}</p>
            <ul className="flex flex-col gap-2">
              {enunciado.evidencias.map((evidencia) => {
                const checked = seleccionadas.includes(evidencia.id)
                const disabled = disabledTodo || disabledIds.includes(evidencia.id)
                const pending = pendingId === evidencia.id
                return (
                  <li key={evidencia.id} className="flex items-start gap-2">
                    {pending ? (
                      <SpinnerIcon className="mt-0.5 size-4.5 shrink-0 animate-spin" />
                    ) : (
                      <Checkbox
                        checked={checked}
                        disabled={disabled}
                        onCheckedChange={() => onToggle(evidencia.id)}
                        aria-label={evidencia.text}
                        aria-invalid={invalid || undefined}
                      />
                    )}
                    <span className="text-sm">{evidencia.text}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      {invalid && (
        <p role="alert" className="text-red text-sm">
          {`Debe quedar marcad${terminacionRotulo(nivel2Etiqueta)} al menos ${articuloIndefinidoRotulo(nivel2Etiqueta)} ${nivel2Etiqueta.trim().toLowerCase()}.`}
        </p>
      )}

      <div className="border-blue-stroke bg-blue-22 text-blue flex items-start gap-2 rounded-md border p-3 text-sm">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        {`Seleccione ${pluralizar(nivel2Etiqueta).toLowerCase()} para trabajar en ${demostrativoRotulo(actividadLabel)} ${actividadLabel.toLowerCase()}.`}
      </div>
    </div>
  )
}

interface CriteriosUnidadChecklistProps {
  criterios: CriterioUnidad[]
  /** Ids de criterios de la unidad tildados para esta actividad. */
  seleccionados: number[]
  onToggle: (criterioId: number) => void
  /** Igual que `disabledIds` en `EnunciadosEvidenciasChecklist`: lo usa
   *  SOLO el panel de detalle de solo lectura (guardado inmediato,
   *  `POST /actividades/:id/criterios`) — no hay forma de desvincular un
   *  criterio ya relacionado desde ahí (`PATCH /actividades/criterios/:id`
   *  pide el pk de la RELACIÓN, que ese panel no conoce). El form de crear/
   *  editar actividad no pasa esta prop: guarda la selección completa al
   *  enviar el form (`PUT /actividades/:id`, reemplazo completo). */
  disabledIds?: number[]
  /** Deshabilita TODO el checklist (form de actividad en solo lectura). */
  disabled?: boolean
  className?: string
  /** Rótulo de Ejecución del referente. */
  actividadLabel?: string
}

/**
 * Checklist "Criterios de la unidad": relaciona criterios de la RÚBRICA DE
 * LA UNIDAD (`UnidadTematica.criterios`, `TCRITERIO_UNIDAD`) con esta
 * actividad puntual — distinto de la rúbrica PROPIA de la actividad
 * (`RubricasSection`/`InstrumentoEvaluacionSection`, que define la
 * evaluación con `PUT .../instrumento`). Solo tiene sentido con una unidad
 * elegida que ya tenga criterios cargados en su pestaña "Rúbricas".
 */
export function CriteriosUnidadChecklist({
  criterios,
  seleccionados,
  onToggle,
  disabledIds = [],
  disabled: disabledTodo = false,
  className,
  actividadLabel = ROTULO_ACTIVIDAD_FALLBACK,
}: CriteriosUnidadChecklistProps) {
  if (criterios.length === 0) return null

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <h4 className="text-sm font-semibold">Criterios de la unidad</h4>
      <ul className="flex flex-col gap-2">
        {criterios.map((criterio) => {
          const checked = seleccionados.includes(criterio.id)
          const disabled = disabledTodo || disabledIds.includes(criterio.id)
          return (
            <li key={criterio.id} className="flex items-start gap-2">
              <Checkbox
                checked={checked}
                disabled={disabled}
                onCheckedChange={() => onToggle(criterio.id)}
                aria-label={criterio.nombre}
              />
              <span className="text-sm">{criterio.nombre}</span>
            </li>
          )
        })}
      </ul>
      <div className="border-blue-stroke bg-blue-22 text-blue flex items-start gap-2 rounded-md border p-3 text-sm">
        <InfoIcon className="mt-0.5 size-4 shrink-0" />
        {`Seleccione los criterios de la rúbrica que aplican a ${demostrativoRotulo(actividadLabel)} ${actividadLabel.toLowerCase()}.`}
      </div>
    </div>
  )
}

function pluralizar(etiqueta: string): string {
  return pluralizarRotulo(etiqueta.toLowerCase())
}

/** Mayúscula inicial para un título armado a partir de rótulos ya en
 *  minúscula (`pluralizar`) — sin esto el `<h4>` arrancaba en minúscula. */
function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
