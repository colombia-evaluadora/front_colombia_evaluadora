import { useState } from "react"

import { DropzoneArchivo } from "@/components/dropzone-archivo"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FieldError } from "@/components/ui/field"
import { ImageIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { useSubirMembrete } from "@/features/configuracion-reportes/api/mutations/subir-membrete"
import {
  ETIQUETA_TIPO_ENCABEZADO,
  LEMA_MAX,
  TEXTO_PIE_MAX,
  TIPOS_ENCABEZADO,
  type BorradorEncabezado,
  type DatosEstablecimientoEncabezado,
  type EncabezadoRef,
  type TipoEncabezado,
} from "@/features/configuracion-reportes/api/types"
import { CampoTextoContador } from "@/features/configuracion-reportes/components/campos-documento"
import { VistaPreviaEncabezado } from "@/features/configuracion-reportes/components/vista-previa-encabezado"
import { errorMembreteVertical, type ErroresEncabezado } from "@/features/configuracion-reportes/lib/encabezado"
import { medirImagen } from "@/features/configuracion-reportes/lib/medir-imagen"

const AYUDA_MEMBRETE = "PNG, JPG o SVG, horizontal, máximo 2 MB. Reemplaza el escudo y los datos; el código QR se mantiene."

type CampoCasilla = "encCodigoDane" | "encNit" | "encResolucion" | "encSede" | "encMunicipio" | "pieDireccion" | "pieTelefono" | "pieCorreo" | "piePaginaWeb"

const CASILLAS_ENCABEZADO: { campo: CampoCasilla; texto: string }[] = [
  { campo: "encCodigoDane", texto: "Código DANE" },
  { campo: "encNit", texto: "NIT" },
  { campo: "encResolucion", texto: "Resolución de aprobación" },
  { campo: "encSede", texto: "Sede" },
  { campo: "encMunicipio", texto: "Municipio" },
]

const CASILLAS_PIE: { campo: CampoCasilla; texto: string }[] = [
  { campo: "pieDireccion", texto: "Dirección" },
  { campo: "pieTelefono", texto: "Teléfono" },
  { campo: "pieCorreo", texto: "Correo electrónico" },
  { campo: "piePaginaWeb", texto: "Página web" },
]

function GrupoCasillas({
  id,
  label,
  casillas,
  valor,
  onChange,
  disabled,
}: {
  id: string
  label: string
  casillas: { campo: CampoCasilla; texto: string }[]
  valor: BorradorEncabezado
  onChange: (cambio: Partial<BorradorEncabezado>) => void
  disabled: boolean
}) {
  return (
    <MarcoOpciones id={id} label={label}>
      {casillas.map(({ campo, texto }) => (
        <label key={campo} htmlFor={`${id}-${campo}`} className="flex cursor-pointer items-center gap-2">
          <Checkbox id={`${id}-${campo}`} checked={valor[campo]} disabled={disabled} onCheckedChange={(v) => onChange({ [campo]: v } as Partial<BorradorEncabezado>)} />
          {texto}
        </label>
      ))}
    </MarcoOpciones>
  )
}

/**
 * Pestaña Encabezado y pie (R.1.ENC.1 y 2): tipo de encabezado, datos y lema del encabezado, datos y texto del pie, y la
 * vista previa en vivo a la derecha. Con Membrete propio se pide el archivo y se ocultan los datos y el lema del encabezado.
 */
export function PestanaEncabezadoPie({
  referencia,
  valor,
  datos,
  onChange,
  soloLectura,
  errores,
}: {
  referencia: EncabezadoRef
  valor: BorradorEncabezado
  datos: DatosEstablecimientoEncabezado
  onChange: (cambio: Partial<BorradorEncabezado>) => void
  soloLectura: boolean
  errores: ErroresEncabezado
}) {
  const subida = useSubirMembrete()
  const membrete = valor.tipo === "MEMBRETE_PROPIO"
  const nombreMembrete = valor.fkMembrete != null ? valor.membreteNombre || "Membrete guardado" : null

  const [errorForma, setErrorForma] = useState<string | null>(null)

  const subir = async (archivo: File | null) => {
    if (!archivo) return
    const medida = await medirImagen(archivo)
    const error = medida ? errorMembreteVertical(archivo.name, medida.ancho, medida.alto) : null
    setErrorForma(error)
    if (error) return
    subida.mutate({ ...referencia, archivo }, { onSuccess: (m) => onChange({ fkMembrete: m.id, membreteNombre: m.nombre }) })
  }

  return (
    <section className="grid gap-x-8 gap-y-6 pt-6 pb-6 lg:grid-cols-2" aria-label="Encabezado y pie">
      <div className="flex flex-col gap-5">
        <MarcoOpciones id="encabezado-tipo" label="Tipo de encabezado" required>
          <RadioGroup
            aria-labelledby="encabezado-tipo-label"
            value={valor.tipo}
            disabled={soloLectura}
            onValueChange={(v) => onChange({ tipo: v as TipoEncabezado })}
          >
            {TIPOS_ENCABEZADO.map((tipo) => (
              <label key={tipo} htmlFor={`encabezado-tipo-${tipo}`} className="flex cursor-pointer items-center gap-2">
                <RadioGroupItem id={`encabezado-tipo-${tipo}`} value={tipo} />
                {ETIQUETA_TIPO_ENCABEZADO[tipo]}
              </label>
            ))}
          </RadioGroup>
        </MarcoOpciones>

        {membrete ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">
              Membrete<span data-required-mark="">*</span>
            </span>
            {nombreMembrete ? (
              <div className="flex w-fit items-center justify-between gap-3 rounded-sm border border-input px-3 py-2">
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <ImageIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{nombreMembrete}</span>
                </span>
                {!soloLectura && (
                  <span className={ACTIONS_BUTTON_HOVER_CLASS}>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            color="neutral"
                            size="icon-sm"
                            aria-label="Quitar el membrete"
                            onClick={() => onChange({ fkMembrete: null, membreteNombre: "" })}
                          />
                        }
                      >
                        <XIcon />
                      </TooltipTrigger>
                      <TooltipContent>Quitar el membrete</TooltipContent>
                    </Tooltip>
                  </span>
                )}
              </div>
            ) : (
              <DropzoneArchivo
                id="encabezado-membrete"
                label="Membrete"
                required
                archivo={null}
                onChange={(archivo) => void subir(archivo)}
                accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                titulo="Arrastre o haga clic para cargar"
                descripcion="PNG, JPG o SVG, máx. 2 MB"
                disabled={soloLectura || subida.isPending}
                error={errorForma ?? errores.membrete}
              />
            )}
            {subida.isPending && <p className="text-sm text-muted-foreground">Subiendo el membrete…</p>}
            {errores.membrete && nombreMembrete != null && <FieldError>{errores.membrete}</FieldError>}
            <p className="text-sm text-muted-foreground">{AYUDA_MEMBRETE}</p>
            <ErrorNoticeBanner error={subida.error} />
          </div>
        ) : (
          <>
            <GrupoCasillas
              id="encabezado-datos"
              label="Datos del encabezado"
              casillas={CASILLAS_ENCABEZADO}
              valor={valor}
              onChange={onChange}
              disabled={soloLectura}
            />
            <CampoTextoContador
              id="encabezado-lema"
              label="Lema o texto adicional"
              max={LEMA_MAX}
              value={valor.lema}
              onChange={(lema) => onChange({ lema })}
              disabled={soloLectura}
              error={errores.lema}
            />
          </>
        )}

        <GrupoCasillas id="pie-datos" label="Datos del pie" casillas={CASILLAS_PIE} valor={valor} onChange={onChange} disabled={soloLectura} />
        <CampoTextoContador
          id="pie-texto"
          label="Texto adicional del pie"
          max={TEXTO_PIE_MAX}
          value={valor.textoPie}
          onChange={(textoPie) => onChange({ textoPie })}
          disabled={soloLectura}
          error={errores.textoPie}
        />
        <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
      </div>
      <VistaPreviaEncabezado borrador={valor} datos={datos} />
    </section>
  )
}
