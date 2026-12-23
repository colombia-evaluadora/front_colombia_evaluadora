import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, InfoIcon, LockIcon } from "@/components/ui/icons"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { CampoLista } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-lista"
import { CampoTexto } from "@/features/gestion-estudiantil/prevencion/components/estrategias/form/campo-texto"
import { esProgenitor, MAX, PERSONAS_MAX } from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import { FilaIntegranteFamilia } from "@/features/portal/seguimiento/familia/components/fila-integrante-familia"
import type { FormularioFamilia } from "@/features/portal/seguimiento/familia/hooks/use-familia-form"
import { avisoDiferenciaHogar } from "@/features/portal/seguimiento/familia/utils/familia"

/** Núcleo familiar: personas en el hogar, integrantes (el acudiente de la matrícula, solo lectura), estado civil y tipología. */
export function SeccionNucleoFamilia({ f }: { f: FormularioFamilia }) {
  const { v, set, listas } = f
  const derivado = f.detalle.hogar.integrantes.find((i) => i.derivado)
  const total = v.integrantes.length + (derivado ? 1 : 0)
  const aviso = avisoDiferenciaHogar(v.personas, v.integrantes)
  const sinPadresConvivientes = !v.integrantes.some((i) => i.vive === true && esProgenitor(listas.PARENTESCO, i.parentesco))

  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Núcleo familiar"
      forzarAbierta={f.seccionConError("nucleo")}
      contentClassName="flex flex-col gap-4 px-4 py-4"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoTexto
          id="hogar-personas"
          label="Personas en el hogar"
          required
          inputMode="numeric"
          value={v.personas}
          disabled={f.lectura}
          ayuda={`Incluye al estudiante (1 a ${PERSONAS_MAX}).`}
          error={f.error("hogar-personas")}
          onChange={(t) => set({ personas: t.replace(/\D/g, "").slice(0, 2) })}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium">Integrantes del núcleo familiar ({total})</h3>
          {!f.lectura && (
            <Button type="button" size="sm" variant="outline" color="neutral" className="ml-auto" onClick={f.integrantes.agregar}>
              <ControlPointIcon data-icon="inline-start" />
              Agregar integrante
            </Button>
          )}
        </div>
        {aviso && (
          <Alert variant="info">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>{aviso}</AlertDescription>
          </Alert>
        )}
        {derivado && (
          <div className="flex flex-col gap-1 rounded-lg border border-dashed border-border bg-muted/30 p-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-medium">Integrante 1</h3>
              <Badge variant="soft" color="info">
                Acudiente de la matrícula
              </Badge>
              <LockIcon aria-hidden="true" className="size-4 text-muted-foreground" />
            </div>
            <p className="text-sm">{[derivado.parentesco?.nombre, derivado.nombre].filter(Boolean).join(" · ") || "—"}</p>
            <p className="text-xs text-muted-foreground">
              Viene de la matrícula. Si vive con el estudiante o lo cuida, agréguelo también como integrante.
            </p>
          </div>
        )}
        {v.integrantes.map((i, n) => (
          <FilaIntegranteFamilia
            key={i.clave}
            f={f}
            integrante={i}
            indice={n}
            abierta={f.lectura || f.integrantes.editando === i.clave || f.seccionConError("nucleo")}
          />
        ))}
        {total === 0 && <p className="text-sm text-muted-foreground">Aún no hay integrantes registrados.</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id="hogar-estado-civil"
          label="Estado civil de los padres"
          opciones={listas.ESTADO_CIVIL_PADRES}
          value={v.estadoCivil}
          disabled={f.lectura}
          onChange={(estadoCivil) => set({ estadoCivil })}
        />
        <CampoLista
          id="hogar-tipologia"
          label="Tipología familiar"
          opciones={listas.TIPOLOGIA_FAMILIAR}
          value={v.tipologia}
          disabled={f.lectura}
          onChange={(tipologia) => set({ tipologia })}
        />
        {(sinPadresConvivientes || v.motivoNoVive || f.error("hogar-motivo-no-vive")) && (
          <CampoTexto
            id="hogar-motivo-no-vive"
            label="Por qué no vive con sus padres"
            max={MAX.motivoNoVive}
            value={v.motivoNoVive}
            disabled={f.lectura}
            ayuda="Obligatorio si el estudiante es menor de 18 años y ningún padre vive con él; puede escribir Sin información."
            error={f.error("hogar-motivo-no-vive")}
            onChange={(motivoNoVive) => set({ motivoNoVive })}
          />
        )}
      </div>
      <TextoLargo
        id="familiar-temas"
        label="Temas de la escuela de padres"
        max={MAX.temas}
        rows={2}
        value={v.temas}
        disabled={f.lectura}
        descripcion="Los temas que el acudiente quisiera que se trabajen en la escuela de padres. Opcional."
        onChange={(temas) => set({ temas })}
      />
    </SeccionPlegable>
  )
}
