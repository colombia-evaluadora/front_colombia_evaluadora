import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckIcon, PencilIcon } from "@/components/ui/icons"
import { BotonQuitar } from "@/features/gestion-estudiantil/commons/components/boton-quitar"
import { CampoLista } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-lista"
import { CampoSiNo } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-si-no"
import { CampoTexto } from "@/features/gestion-estudiantil/prevencion/components/estrategias/form/campo-texto"
import {
  esProgenitor,
  MAX,
  type IntegranteForm,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import type { FormularioFamilia } from "@/features/portal/seguimiento/familia/hooks/use-familia-form"
import { resumenIntegrante } from "@/features/portal/seguimiento/familia/utils/familia"

const digitos = (t: string, largo: number) => t.replace(/\D/g, "").slice(0, largo)

/** Un integrante: plegado a una línea de resumen salvo el que se edita (o todos, en solo lectura). */
export function FilaIntegranteFamilia({
  f,
  integrante: i,
  indice: n,
  abierta,
}: {
  f: FormularioFamilia
  integrante: IntegranteForm
  indice: number
  abierta: boolean
}) {
  const p = `integrante-${n}`
  const titulo = (
    <h3 className="flex items-center gap-2 text-sm font-medium">
      Integrante {n + 2}
      {i.esAcudiente && (
        <Badge variant="soft" color="info">
          Acudiente de la matrícula
        </Badge>
      )}
    </h3>
  )

  if (!abierta) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-border px-4 py-2">
        {titulo}
        <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{resumenIntegrante(i, f.listas) || "Sin datos"}</p>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          color="neutral"
          aria-label={`Editar al integrante ${n + 2}`}
          onClick={() => f.integrantes.editar(i.clave)}
        >
          <PencilIcon />
        </Button>
        <BotonQuitar label={`Quitar al integrante ${n + 2}`} onClick={() => f.integrantes.quitar(i.clave)} />
      </div>
    )
  }

  const cambiar = (parche: Partial<IntegranteForm>) => f.integrantes.cambiar(i.clave, parche)
  const aceptaHijos = esProgenitor(f.listas.PARENTESCO, i.parentesco) || i.esAcudiente

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <div className="flex items-center gap-2">
        {titulo}
        {!f.lectura && (
          <div className="ml-auto flex items-center gap-1">
            <Button type="button" size="sm" variant="outline" color="neutral" onClick={() => f.integrantes.editar(null)}>
              <CheckIcon data-icon="inline-start" />
              Listo
            </Button>
            <BotonQuitar label={`Quitar al integrante ${n + 2}`} onClick={() => f.integrantes.quitar(i.clave)} />
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id={`${p}-parentesco`}
          label="Parentesco"
          required
          opciones={f.listas.PARENTESCO}
          value={i.parentesco}
          disabled={f.lectura}
          error={f.error(`${p}-parentesco`)}
          onChange={(parentesco) =>
            cambiar({ parentesco, hijos: esProgenitor(f.listas.PARENTESCO, parentesco) || i.esAcudiente ? i.hijos : "" })
          }
        />
        <CampoTexto
          id={`${p}-nombre`}
          label="Nombre"
          max={MAX.nombre}
          value={i.nombre}
          disabled={f.lectura}
          onChange={(nombre) => cambiar({ nombre })}
        />
        <CampoTexto
          id={`${p}-edad`}
          label="Edad"
          inputMode="numeric"
          value={i.edad}
          disabled={f.lectura}
          error={f.error(`${p}-edad`)}
          onChange={(t) => cambiar({ edad: digitos(t, 3) })}
        />
        <CampoLista
          id={`${p}-escolaridad`}
          label="Escolaridad"
          opciones={f.listas.NIVEL_ESTUDIO}
          value={i.escolaridad}
          disabled={f.lectura}
          onChange={(escolaridad) => cambiar({ escolaridad })}
        />
        <CampoLista
          id={`${p}-empleo`}
          label="Tipo de empleo"
          opciones={f.listas.TIPO_EMPLEO}
          value={i.empleo}
          disabled={f.lectura}
          onChange={(empleo) => cambiar({ empleo })}
        />
        <CampoSiNo
          id={`${p}-vive`}
          label="Convive"
          required
          value={i.vive}
          disabled={f.lectura}
          error={f.error(`${p}-vive`)}
          onChange={(vive) => cambiar({ vive })}
        />
        <CampoTexto
          id={`${p}-hijos`}
          label="Hijos"
          inputMode="numeric"
          value={i.hijos}
          disabled={f.lectura || !aceptaHijos}
          ayuda="Solo para el padre, la madre y el acudiente."
          error={f.error(`${p}-hijos`)}
          onChange={(t) => cambiar({ hijos: digitos(t, 2) })}
        />
      </div>
    </div>
  )
}
