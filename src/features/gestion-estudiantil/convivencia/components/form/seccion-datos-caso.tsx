import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import type { CasoDetalle } from "@/features/gestion-estudiantil/convivencia/api/types"
import type { CasoFormState } from "@/features/gestion-estudiantil/convivencia/hooks/use-caso-form"
import { conGuardado } from "@/features/gestion-estudiantil/convivencia/utils/detalle"

/** Tipo de situación, manifestación y lugar. */
export function SeccionDatosCaso({
  form,
  caso,
}: {
  form: Pick<CasoFormState, "v" | "set" | "errores" | "editar" | "tipos" | "cambiarTipo">
  /** El caso que se modifica. */
  caso?: CasoDetalle
}) {
  const { v, set, errores, editar, tipos, cambiarTipo } = form
  const manifestaciones = useCatalogo("MANIFESTACION_SITUACION")
  const lugares = useCatalogo("LUGAR_SITUACION")
  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
          <ComboOpciones
            id="caso-tipo"
            label="Tipo de situación"
            required
            size="default"
            todos={false}
            disabled={editar}
            value={v.tipo}
            options={tipos}
            error={errores.tipo}
            onChange={cambiarTipo}
          />
          <ComboOpciones
            id="caso-manifestacion"
            label="Manifestación"
            required
            size="default"
            todos={false}
            value={v.manifestacion}
            options={conGuardado(manifestaciones, caso?.fk_tlv_manifestacion, caso?.manifestacion_nombre)}
            error={errores.manifestacion}
            onChange={(manifestacion) => set({ manifestacion })}
          />
          <ComboOpciones
            id="caso-lugar"
            label="Lugar"
            required
            size="default"
            todos={false}
            value={v.lugar}
            options={conGuardado(lugares, caso?.fk_tlv_lugar, caso?.lugar_nombre)}
            error={errores.lugar}
            onChange={(lugar) => set({ lugar })}
          />
        </div>
        {editar && <p className="text-xs text-muted-foreground">El tipo se cambia con la acción Cambiar tipo.</p>}
      </div>
    </>
  )
}
