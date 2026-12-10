import { useId } from "react"
import { MarcoOpciones } from "@/components/marco-opciones"
import type { OpcionesSeleccion, OpcionSeleccion } from "@/features/comunicaciones/chat/api/types"
import { useOpcionesSeleccionQuery } from "@/features/comunicaciones/chat/api/query/use-seleccion-grupal-query"
import { SelectorChips } from "@/features/comunicaciones/chat/components/selector-chips"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  etiquetaOpcion,
  OPCIONES_PARA,
  type ParaSeleccion,
  type SeleccionGrupal,
} from "@/features/comunicaciones/chat/lib/seleccion-grupal"

// Agregar a un grupo por grado, grupo académico (601, 802-A) o rol (todos los docentes), además del
// buscador de personas. Las opciones son de los establecimientos de quien crea el grupo
// (comms-service); los miembros se resuelven en el servidor al confirmar. De los grados y grupos se
// eligen sus estudiantes, sus acudientes (por invitación, una por acudiente) o ambos.
export function SelectorGrupal({
  enabled,
  value,
  onChange,
  leyenda = "O agrega por grado, grupo o rol",
  etiquetaPara = "De los grados y grupos, agregar a",
  ayuda = "Los acudientes reciben una invitación (una sola aunque tengan varios hijos) y entran al grupo solo si la aceptan.",
  opciones: externas,
}: {
  enabled: boolean
  value: SeleccionGrupal
  onChange: (v: SeleccionGrupal) => void
  // Textos según quién lo usa (en un comunicado los acudientes no se invitan: lo reciben directo).
  leyenda?: string
  etiquetaPara?: string
  ayuda?: string | null
  // Opciones ya acotadas por quien lo usa (el comunicado las pide a su propio endpoint, por alcance);
  // sin ellas, las del alta masiva de grupos.
  opciones?: {
    data: OpcionesSeleccion | undefined
    isPending: boolean
    isError: boolean
    refetch: () => unknown
  }
}) {
  const idPara = useId()
  const propias = useOpcionesSeleccionQuery(enabled && !externas)
  const opciones = externas ?? propias
  const datos = opciones.data

  return (
    // `min-w-0`: un fieldset tiene `min-inline-size: min-content` y se estiraba con los chips.
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-2 text-sm font-medium">{leyenda}</legend>
      {opciones.isError ? (
        <p className="text-sm text-muted-foreground">
          No se pudieron cargar los grados, grupos y roles.{" "}
          <button type="button" onClick={() => void opciones.refetch()} className="font-medium text-primary underline">
            Reintentar
          </button>
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo
            etiqueta="Grado"
            nombreAccesible="Grados"
            opciones={datos?.grados ?? []}
            cargando={opciones.isPending}
            value={value.grados}
            onChange={(grados) => onChange({ ...value, grados })}
            placeholder="P. ej.: Sexto"
            vacio="No hay grados con estudiantes matriculados."
          />
          <Campo
            etiqueta="Grupo"
            nombreAccesible="Grupos académicos"
            opciones={datos?.grupos ?? []}
            cargando={opciones.isPending}
            value={value.grupos}
            onChange={(grupos) => onChange({ ...value, grupos })}
            placeholder="P. ej.: 601"
            vacio="No hay grupos con estudiantes matriculados."
          />
          <Campo
            etiqueta="Rol"
            nombreAccesible="Roles"
            opciones={datos?.roles ?? []}
            cargando={opciones.isPending}
            value={value.roles}
            onChange={(roles) => onChange({ ...value, roles })}
            placeholder="P. ej.: Docente"
            vacio="No hay roles de funcionarios."
          />
        </div>
      )}
      {value.grados.length + value.grupos.length > 0 && (
        <MarcoOpciones id={idPara} label={etiquetaPara} className="min-w-0">
          <RadioGroup
            aria-labelledby={`${idPara}-label`}
            value={value.para ?? "ESTUDIANTES"}
            onValueChange={(v) => onChange({ ...value, para: v as ParaSeleccion })}
            className="flex flex-wrap gap-x-5 gap-y-2"
          >
            {OPCIONES_PARA.map((o) => (
              <label key={o.valor} className="flex items-center gap-2 text-sm">
                <RadioGroupItem value={o.valor} />
                {o.etiqueta}
              </label>
            ))}
          </RadioGroup>
        </MarcoOpciones>
      )}
      {ayuda && <p className="text-xs text-muted-foreground">{ayuda}</p>}
    </fieldset>
  )
}

function Campo({
  etiqueta,
  nombreAccesible,
  opciones,
  cargando,
  value,
  onChange,
  placeholder,
  vacio,
}: {
  etiqueta: string
  nombreAccesible: string
  opciones: OpcionSeleccion[]
  cargando: boolean
  value: OpcionSeleccion[]
  onChange: (v: OpcionSeleccion[]) => void
  placeholder: string
  vacio: string
}) {
  return (
    <div className="relative min-w-0">
      <span className="pointer-events-none absolute -top-2.5 left-3 z-10 bg-popover px-1 text-sm font-medium">
        {etiqueta}
      </span>
      <SelectorChips
        items={opciones}
        value={value}
        onChange={onChange}
        getId={(o) => o.valor}
        getLabel={etiquetaOpcion}
        cargando={cargando}
        conFlecha
        ariaLabel={nombreAccesible}
        placeholder={placeholder}
        vacio={vacio}
        renderItem={(o) => (
          <span className="flex items-center gap-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate">{o.etiqueta}</span>
              {o.detalle && <span className="block truncate text-xs text-muted-foreground">{o.detalle}</span>}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {o.total === 1 ? "1 persona" : `${o.total} personas`}
            </span>
          </span>
        )}
      />
    </div>
  )
}
