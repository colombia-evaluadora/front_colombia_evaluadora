import { useState } from "react"

import { MarcoOpciones } from "@/components/marco-opciones"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { Checkbox } from "@/components/ui/checkbox"

import {
  ESTADOS_PLANTILLA,
  ETIQUETA_ESTADO_PLANTILLA,
  ETIQUETA_ORIGEN_PLANTILLA,
  ETIQUETA_SALIDA,
  PAPEL_TARJETA,
  SALIDAS,
  type OpcionesPlantillas,
  type PlantillaDetalle,
} from "@/features/configuracion-reportes/api/types-plantillas"
import { CampoEntrada, CampoLista, CampoTextoContador } from "@/features/configuracion-reportes/components/campos-documento"
import { CampoInterruptor, CampoMultiple, CampoRadios, TituloGrupo } from "@/features/configuracion-reportes/components/campos-plantilla"
import { DialogoApagarNivel } from "@/features/configuracion-reportes/components/dialogo-apagar-nivel"
import type { PlantillaForm } from "@/features/configuracion-reportes/hooks/use-plantilla-form"
import { resumenOrigenes } from "@/features/configuracion-reportes/lib/plantilla-borrador"
import { NOMBRE_MAX, textoDeApagar } from "@/features/configuracion-reportes/lib/plantilla-validacion"
import { MARGEN_MAX, MARGEN_MIN } from "@/features/configuracion-reportes/lib/validacion-pestanas"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"

const OPCIONES_ESTADO = ESTADOS_PLANTILLA.map((e) => ({ value: e, label: ETIQUETA_ESTADO_PLANTILLA[e] }))

/** La vista donde se genera un documento, por su fuente (informe 3.2). */
const VISTA_DE_FUENTE: Record<string, { nombre: string; completa: string }> = {
  MATRICULA: { nombre: "Matrícula", completa: "Matrícula (Cobertura Educativa)" },
  FUNCIONARIO: { nombre: "Funcionarios", completa: "Funcionarios (Establecimiento)" },
}

interface Props {
  detalle: PlantillaDetalle
  opciones: OpcionesPlantillas | undefined
  form: PlantillaForm
  soloLectura: boolean
}

/**
 * Pestaña General (R.2.DOC.6, CRE.2 y CRE.3): el formato con que sale el documento y, en los creados, su nombre, la fuente de
 * datos, en qué estados y con qué roles se genera. En los del sistema el nombre, el módulo y el origen son fijos.
 */
export function PestanaGeneral(props: Props) {
  const creado = props.detalle.origen === "CREADO"
  return (
    <section className="flex flex-col gap-6 pt-6 pb-6" aria-label="General">
      {creado ? (
        <>
          <DatosCreado {...props} />
          <TituloGrupo>Formato del documento</TituloGrupo>
        </>
      ) : (
        <div className="grid gap-x-4 gap-y-5 md:grid-cols-3">
          <CampoSoloLectura id="general-nombre" label="Nombre" valor={props.detalle.nombre} />
          <CampoSoloLectura id="general-modulo" label="Módulo dueño" valor={props.detalle.modulo} />
          <CampoSoloLectura id="general-origen" label="Origen" valor={ETIQUETA_ORIGEN_PLANTILLA[props.detalle.origen]} />
        </div>
      )}
      <Formato {...props} creado={creado} />
      {!props.soloLectura && <NotaObligatorios />}
    </section>
  )
}

function CampoEstado({ form, soloLectura }: Pick<Props, "form" | "soloLectura">) {
  return (
    <CampoRadios
      id="general-estado"
      label="Estado"
      required
      valor={form.valores.general.estado}
      onChange={(estado) => form.setGeneral({ estado })}
      opciones={OPCIONES_ESTADO}
      descripcion="Solo un documento Activo se genera."
      error={form.errores.estado}
      disabled={soloLectura}
    />
  )
}

function CampoCodigoQr({ detalle, form, soloLectura }: Pick<Props, "detalle" | "form" | "soloLectura">) {
  return (
    <CampoInterruptor
      id="general-qr"
      label="Código QR"
      valor={form.valores.general.codigoQr}
      onChange={(codigoQr) => form.setGeneral({ codigoQr })}
      descripcion="Solo en los documentos verificables."
      disabled={soloLectura || !detalle.general.admiteQr}
    />
  )
}

function DatosCreado({ detalle, opciones, form, soloLectura }: Props) {
  const g = form.valores.general
  const vista = VISTA_DE_FUENTE[g.fuente]
  return (
    <div className="grid gap-x-4 gap-y-5 md:grid-cols-2">
      <CampoTextoContador
        id="general-nombre"
        label="Nombre"
        required
        max={NOMBRE_MAX}
        placeholder="Agregar"
        value={g.nombre}
        onChange={(nombre) => form.setGeneral({ nombre })}
        error={form.errores.nombre}
        disabled={soloLectura}
      />
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <CampoRadios
          id="general-fuente"
          label="Fuente de datos"
          required
          ayuda="El registro del que sale el documento: fija la vista donde se genera y los campos disponibles. No se cambia después de activarlo."
          valor={g.fuente}
          onChange={form.setFuente}
          opciones={(opciones?.fuentes ?? []).map((f) => ({ value: f.valor, label: f.nombre }))}
          error={form.errores.fuente}
          disabled={soloLectura || !detalle.general.fuenteEditable}
        />
        <CampoSoloLectura id="general-vista" label="Vista donde se genera" valor={vista?.completa} />
      </div>
      <CampoMultiple
        id="general-estados"
        label="Estados en que se genera"
        required
        valor={g.estados}
        onChange={(estados) => form.setGeneral({ estados })}
        opciones={form.fuente?.estados ?? []}
        error={form.errores.estados}
        disabled={soloLectura}
      />
      <CampoMultiple
        id="general-roles"
        label="Roles que lo generan"
        required
        valor={g.roles}
        onChange={(roles) => form.setGeneral({ roles })}
        opciones={rolesElegibles(detalle, form).map((r) => ({ value: r.id, label: r.nombre }))}
        descripcion={vista ? `Solo roles con acceso a la vista ${vista.nombre}.` : undefined}
        error={form.errores.roles}
        disabled={soloLectura}
      />
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <CampoInterruptor
          id="general-dirigida"
          label="Dirigida a"
          valor={g.dirigidaA}
          onChange={(dirigidaA) => form.setGeneral({ dirigidaA })}
          descripcion="Con Sí, al generar se pide a quién va dirigido."
          disabled={soloLectura}
        />
        <CampoCodigoQr detalle={detalle} form={form} soloLectura={soloLectura} />
      </div>
      <CampoEstado form={form} soloLectura={soloLectura} />
    </div>
  )
}

/** Los roles de la fuente y los ya elegidos que perdieron el acceso a la vista: se ven para poder quitarlos. */
function rolesElegibles(detalle: PlantillaDetalle, form: PlantillaForm) {
  const ofrecidos = form.fuente?.roles ?? []
  const ids = new Set(ofrecidos.map((r) => r.id))
  return [...ofrecidos, ...detalle.general.roles.filter((r) => !ids.has(r.id) && form.valores.general.roles.includes(r.id))]
}

function Formato({ detalle, opciones, form, soloLectura, creado }: Props & { creado: boolean }) {
  const g = form.valores.general
  const tarjeta = g.tamanioPapel === PAPEL_TARJETA
  const [confirmar, setConfirmar] = useState(false)
  const ajustadasEn = detalle.niveles.find((n) => n.codigo === "FIRMAS")?.ajustadoEn ?? 0
  return (
    <div className="grid gap-x-4 gap-y-5 md:grid-cols-3">
      <MarcoOpciones id="general-salidas" label="Salidas" required descripcion="Excel solo en listados y reportes de datos." error={form.errores.salidas}>
        {SALIDAS.map((s) => (
          <label key={s} htmlFor={`general-salida-${s}`} className="flex cursor-pointer items-center gap-2">
            <Checkbox
              id={`general-salida-${s}`}
              checked={g.salidas.includes(s)}
              disabled={soloLectura || (s === "EXCEL" && !detalle.general.admiteExcel)}
              // Excel deshabilitado atenúa todo el grupo: PDF se puede marcar y debe verse así.
              className={s === "PDF" && !soloLectura ? "group-has-disabled/field:opacity-100" : undefined}
              onCheckedChange={(marcada) => form.setGeneral({ salidas: SALIDAS.filter((x) => (x === s ? marcada : g.salidas.includes(x))) })}
            />
            {ETIQUETA_SALIDA[s]}
          </label>
        ))}
      </MarcoOpciones>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <CampoLista
          id="general-papel"
          label="Tamaño del papel"
          required
          value={g.tamanioPapel}
          options={opciones?.tamaniosPapel ?? []}
          onChange={(tamanioPapel) => form.setGeneral({ tamanioPapel })}
          disabled={soloLectura}
        />
        <CampoLista
          id="general-orientacion"
          label="Orientación"
          required={!tarjeta}
          value={tarjeta ? "" : g.orientacion}
          placeholder={tarjeta ? "No aplica" : "Seleccione"}
          options={opciones?.orientaciones ?? []}
          onChange={(orientacion) => form.setGeneral({ orientacion })}
          disabled={soloLectura || tarjeta}
        />
      </div>
      <CampoEntrada
        id="general-margenes"
        label="Márgenes (mm)"
        required={!tarjeta}
        entero
        maxDigits={2}
        value={tarjeta ? "" : g.margenMm}
        placeholder={tarjeta ? "No aplica" : undefined}
        onChange={(margenMm) => form.setGeneral({ margenMm })}
        description={`De ${MARGEN_MIN} a ${MARGEN_MAX}, iguales en los cuatro lados; no aplica al carné. Cada establecimiento lo ajusta en Presentación.`}
        error={form.errores.margenMm}
        disabled={soloLectura || tarjeta}
      />
      <CampoInterruptor
        id="general-encabezado"
        label="Encabezado"
        valor={g.encabezado}
        onChange={(encabezado) => form.setGeneral({ encabezado })}
        descripcion={
          detalle.general.encabezadoEditable
            ? "Con el de Encabezado y pie del establecimiento."
            : "Solo los documentos de la plataforma pueden ir sin encabezado: llevan su propio logo."
        }
        disabled={soloLectura || !detalle.general.encabezadoEditable}
      />
      <CampoInterruptor id="general-pie" label="Pie" valor={g.pie} onChange={(pie) => form.setGeneral({ pie })} disabled={soloLectura} />
      <CampoInterruptor
        id="general-firmas"
        label="Firmas"
        valor={g.firmas}
        onChange={(firmas) => (!firmas && detalle.general.firmas && ajustadasEn > 0 ? setConfirmar(true) : form.setGeneral({ firmas }))}
        descripcion={
          detalle.general.firmasFijas ? "Firmas fijas: el documento siempre las lleva." : "Con Sí, los firmantes se definen en Firmas por defecto."
        }
        disabled={soloLectura || detalle.general.firmasFijas}
      />
      {!creado && <CampoCodigoQr detalle={detalle} form={form} soloLectura={soloLectura} />}
      <div className={creado ? "md:col-span-3" : "md:col-span-2"}>
        <CampoSoloLectura
          id="general-origen-firmantes"
          label="Origen de los firmantes"
          valor={g.firmas ? resumenOrigenes(form.valores.firmas, opciones) : ""}
          descripcion="De dónde sale el nombre de cada firmante: Establecimiento, grupo del estudiante, matrícula, quien genera o participantes del acta."
        />
      </div>
      {!creado && (
        <div className="md:col-span-3">
          <CampoEstado form={form} soloLectura={soloLectura} />
        </div>
      )}
      {confirmar && (
        <DialogoApagarNivel
          nivel="Firmas"
          mensaje={textoDeApagar("Firmas", ajustadasEn)}
          onConfirmar={() => {
            form.setGeneral({ firmas: false })
            setConfirmar(false)
          }}
          onClose={() => setConfirmar(false)}
        />
      )}
    </div>
  )
}
