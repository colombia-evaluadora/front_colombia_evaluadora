import { useMemo, useState } from "react"

import { NotaObligatorios } from "@/components/nota-obligatorios"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { Switch } from "@/components/ui/switch"

import { useSubirImagenPlantilla } from "@/features/configuracion-reportes/api/mutations/plantillas"
import type { Firmante } from "@/features/configuracion-reportes/api/types"
import type { NivelPlantilla, OpcionesPlantillas, PlantillaDetalle } from "@/features/configuracion-reportes/api/types-plantillas"
import { CampoMarcaAgua } from "@/features/configuracion-reportes/components/campo-marca-agua"
import { CampoMultiple } from "@/features/configuracion-reportes/components/campos-plantilla"
import { DialogFirmante } from "@/features/configuracion-reportes/components/dialog-firmante"
import { DialogoApagarNivel } from "@/features/configuracion-reportes/components/dialogo-apagar-nivel"
import { PestanaTexto } from "@/features/configuracion-reportes/components/pestana-texto"
import { TablaFirmantes } from "@/features/configuracion-reportes/components/tabla-firmantes"
import type { PlantillaForm } from "@/features/configuracion-reportes/hooks/use-plantilla-form"
import { ordenarFirmantes, puedeAgregarFirmante } from "@/features/configuracion-reportes/lib/firmas"
import { agruparCampos, camposDelTexto, origenesSinCargo } from "@/features/configuracion-reportes/lib/plantilla-borrador"
import { textoDeApagar } from "@/features/configuracion-reportes/lib/plantilla-validacion"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"

interface PropsPestana {
  detalle: PlantillaDetalle
  form: PlantillaForm
  soloLectura: boolean
}

/** Pestaña Texto de la base (R.2.DOC.3 y CRE.4): el mismo editor de Documentos con el selector de campos obligatorios. */
export function PestanaTextoPlantilla({ detalle, opciones, form, soloLectura }: PropsPestana & { opciones: OpcionesPlantillas | undefined }) {
  const { fuente, valores } = form
  // El editor se vuelve a llenar si cambia la referencia de los campos: se conserva mientras no cambie la fuente.
  const texto = useMemo(
    () => ({
      admite: true,
      ajustable: true,
      texto: detalle.texto.texto,
      textoBase: detalle.texto.texto,
      textoProvisional: detalle.texto.provisional,
      campos: camposDelTexto(detalle, fuente),
    }),
    [detalle, fuente],
  )
  const etiquetas = texto.campos.map((c) => c.etiqueta)

  return (
    <div className="flex flex-col pt-6">
      <CampoMultiple
        id="plantilla-obligatorios"
        label="Campos obligatorios"
        required
        valor={valores.obligatorios}
        onChange={form.setObligatorios}
        opciones={etiquetas.map((e) => ({ value: e, label: e }))}
        descripcion="El texto de los establecimientos no puede perder estos campos."
        disabled={soloLectura}
      />
      <PestanaTexto
        key={form.versionEditor}
        texto={texto}
        valor={valores.texto}
        onChange={form.setTexto}
        soloLectura={soloLectura}
        error={form.errores.texto ?? null}
        obligatorios={valores.obligatorios}
        grupos={agruparCampos(etiquetas, opciones, valores.general.fuente)}
      />
      {!soloLectura && <NotaObligatorios />}
    </div>
  )
}

/** Pestaña Firmas por defecto: hasta 3 firmantes por cargo u origen; el funcionario lo pone cada establecimiento. */
export function PestanaFirmasPlantilla({ detalle, opciones, form, soloLectura }: PropsPestana & { opciones: OpcionesPlantillas }) {
  const [dialogo, setDialogo] = useState<{ firmante: Firmante | null } | null>(null)
  const firmantes = form.valores.firmas
  const maximo = detalle.firmas.maximo

  return (
    <section className="flex flex-col gap-4 pt-4 pb-6" aria-label="Firmas por defecto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold">Firmantes (máximo {maximo})</h2>
        {!soloLectura && (
          <Button type="button" size="sm" disabled={!puedeAgregarFirmante(firmantes, maximo)} onClick={() => setDialogo({ firmante: null })}>
            <ControlPointIcon data-icon="inline-start" />
            Agregar firmante
          </Button>
        )}
      </div>
      <TablaFirmantes
        firmantes={firmantes}
        encargados={[]}
        origenes={opciones.origenesFirmante}
        editable={!soloLectura}
        onModificar={(firmante) => setDialogo({ firmante })}
        onQuitar={(f) => form.setFirmas(firmantes.filter((x) => x !== f))}
      />
      {dialogo && (
        <DialogFirmante
          documento={{ id: detalle.id ?? 0, establecimiento: null }}
          base={{ cargos: opciones.cargos, origenes: origenesSinCargo(opciones), todosLosOrigenes: opciones.origenesFirmante }}
          firmante={dialogo.firmante}
          firmantes={firmantes}
          maximo={maximo}
          cargoFijo={false}
          onGuardar={(nuevo) => {
            form.setFirmas(ordenarFirmantes([...firmantes.filter((f) => f !== dialogo.firmante), nuevo]))
            setDialogo(null)
          }}
          onClose={() => setDialogo(null)}
        />
      )}
    </section>
  )
}

/** Pestaña Presentación de la base: la marca de agua de toda la plataforma; los márgenes van en General. */
export function PestanaPresentacionPlantilla({ detalle, form, soloLectura }: PropsPestana) {
  const subida = useSubirImagenPlantilla()
  const modelo = detalle.presentacion.modeloPredeterminado
  return (
    <section className="grid gap-x-4 gap-y-5 pt-6 pb-6 md:grid-cols-2" aria-label="Presentación">
      {modelo && (
        <CampoSoloLectura
          id="plantilla-modelo"
          label="Modelo gráfico"
          valor={modelo}
          descripcion="El predeterminado del documento; se cambia en Modelos gráficos."
        />
      )}
      <CampoMarcaAgua
        id="plantilla-marca-agua"
        marca={form.valores.marcaAgua}
        onSubir={(archivo) => subida.mutate(archivo, { onSuccess: form.setMarcaAgua })}
        onQuitar={() => form.setMarcaAgua({ id: null, nombre: "" })}
        subiendo={subida.isPending}
        errorSubida={subida.error}
        soloLectura={soloLectura}
        error={form.errores.marcaAgua}
      />
    </section>
  )
}

/** Con las firmas apagadas en General, el documento deja de admitir su nivel. */
const nivelVigente = (n: NivelPlantilla, conFirmas: boolean): NivelPlantilla =>
  n.codigo === "FIRMAS" && !conFirmas ? { ...n, admite: false, ayuda: n.ayuda ?? "Este documento no tiene Firmas." } : n

/** Pestaña Niveles (R.2.DOC.4 y 5): qué pestañas puede ajustar cada establecimiento. Apagar una ya ajustada se confirma. */
export function PestanaNiveles({ detalle, form, soloLectura }: PropsPestana) {
  const [porApagar, setPorApagar] = useState<NivelPlantilla | null>(null)
  const cambiar = (n: NivelPlantilla, encendido: boolean) => {
    if (!encendido && n.encendido && n.ajustadoEn > 0) setPorApagar(n)
    else form.setNivel(n.codigo, encendido)
  }

  return (
    <section className="flex flex-col gap-2 pt-6 pb-6" aria-label="Niveles">
      <h2 className="text-base font-bold">
        <TituloConAyuda
          titulo="Lo que puede ajustar cada establecimiento"
          ayuda="Una pestaña encendida aparece en la vista Documentos de los establecimientos. Al apagarla, usan lo de la plantilla base."
        />
      </h2>
      <ul className="flex flex-col divide-y divide-border border-b border-border">
        {detalle.niveles
          .map((n) => nivelVigente(n, form.valores.general.firmas))
          .map((n) => {
            const encendido = n.admite && form.valores.niveles[n.codigo]
            return (
              <li key={n.codigo} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className={n.admite ? undefined : "text-muted-foreground"}>{n.ayuda ? <TituloConAyuda titulo={n.nombre} ayuda={n.ayuda} /> : n.nombre}</span>
                <span className="flex items-center gap-2">
                  <Switch aria-label={n.nombre} checked={encendido} disabled={soloLectura || !n.admite} onCheckedChange={(v) => cambiar(n, v)} />
                  <span className="w-5">{encendido ? "Sí" : "No"}</span>
                </span>
              </li>
            )
          })}
      </ul>
      {porApagar && (
        <DialogoApagarNivel
          nivel={porApagar.nombre}
          mensaje={textoDeApagar(porApagar.nombre, porApagar.ajustadoEn)}
          onConfirmar={() => {
            form.setNivel(porApagar.codigo, false)
            setPorApagar(null)
          }}
          onClose={() => setPorApagar(null)}
        />
      )}
    </section>
  )
}
