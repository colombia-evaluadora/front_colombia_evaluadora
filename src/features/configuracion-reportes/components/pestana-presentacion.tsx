import { NotaObligatorios } from "@/components/nota-obligatorios"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"

import { Skeleton } from "@/components/ui/skeleton"

import { useEncabezadoQuery } from "@/features/configuracion-reportes/api/query/use-encabezado-query"
import { useModelosOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-modelos-opciones-query"
import { useSubirMarcaAgua } from "@/features/configuracion-reportes/api/mutations/subir-marca-agua"
import type { BorradorPresentacion, DocumentoRef, PresentacionDocumento } from "@/features/configuracion-reportes/api/types"
import { CampoMarcaAgua } from "@/features/configuracion-reportes/components/campo-marca-agua"
import { CampoEntrada, CampoLista, TituloPestana } from "@/features/configuracion-reportes/components/campos-documento"
import { VistaPreviaEncabezado } from "@/features/configuracion-reportes/components/vista-previa-encabezado"
import { borradorEncabezadoInicial } from "@/features/configuracion-reportes/lib/encabezado"
import { MARGEN_MAX, MARGEN_MIN, type CampoPresentacion, type ErroresPestana } from "@/features/configuracion-reportes/lib/validacion-pestanas"

/**
 * Pestaña Presentación (R.1.PRE.1), en el orden del prototipo: modelo gráfico (obligatorio en los documentos de nivel G),
 * marca de agua (PNG que se sube al elegirlo y se referencia al guardar) y márgenes en mm (vacío = los de la plantilla base; el carné no los ofrece).
 */
export function PestanaPresentacion({
  documento,
  presentacion,
  valor,
  onChange,
  soloLectura,
  bloqueadaPorBase,
  errores,
}: {
  documento: DocumentoRef
  presentacion: PresentacionDocumento
  valor: BorradorPresentacion
  onChange: (cambio: Partial<BorradorPresentacion>) => void
  soloLectura: boolean
  bloqueadaPorBase: boolean
  errores: ErroresPestana<CampoPresentacion>
}) {
  const modelos = useModelosOpcionesQuery(documento, presentacion.requiereModelo)
  const subida = useSubirMarcaAgua()
  // El panel del prototipo es la hoja con el encabezado y el pie guardados del establecimiento (los de Encabezado y pie).
  const encabezado = useEncabezadoQuery({ establecimiento: documento.establecimiento })
  const opcionesModelo = (modelos.data ?? []).map((m) => ({ value: String(m.id), label: m.nombre }))

  return (
    <section className="flex flex-col gap-4 pt-4 pb-6" aria-label="Presentación">
      {/* Solo el modelo gráfico es obligatorio: sin él no hay campos con *. */}
      <TituloPestana titulo="Presentación" queNoSeAjusta="la presentación" bloqueadaPorBase={bloqueadaPorBase} />
      <ErrorNoticeBanner error={modelos.error} />
      <div className="grid items-start gap-x-6 gap-y-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          {presentacion.requiereModelo && (
            <CampoLista
              id="presentacion-modelo"
              label="Modelo gráfico"
              required
              value={valor.fkModelo != null ? String(valor.fkModelo) : ""}
              options={opcionesModelo}
              onChange={(v) => onChange({ fkModelo: Number(v) })}
              disabled={soloLectura}
              error={errores.fkModelo}
            />
          )}
          <CampoMarcaAgua
            id="presentacion-marca-agua"
            marca={{ id: valor.marcaAgua, nombre: valor.marcaAguaNombre }}
            onSubir={(archivo) =>
              subida.mutate(
                { ...documento, archivo },
                { onSuccess: (marca) => onChange({ marcaAgua: marca.id, marcaAguaNombre: marca.nombre }) },
              )
            }
            onQuitar={() => onChange({ marcaAgua: null, marcaAguaNombre: "" })}
            subiendo={subida.isPending}
            errorSubida={subida.error}
            soloLectura={soloLectura}
            error={errores.marcaAgua}
          />
          {presentacion.admiteMargenes && (
            <CampoEntrada
              id="presentacion-margenes"
              label="Márgenes (mm)"
              entero
              maxDigits={2}
              value={valor.margenMm}
              onChange={(v) => onChange({ margenMm: v })}
              placeholder={presentacion.margenMm != null ? `${presentacion.margenMm} (el de la plantilla base)` : "El de la plantilla base"}
              description={`De ${MARGEN_MIN} a ${MARGEN_MAX}, iguales en los cuatro lados; vacío usa los de la plantilla base.`}
              disabled={soloLectura}
              error={errores.margenMm}
            />
          )}
          {!soloLectura && presentacion.requiereModelo && <NotaObligatorios />}
        </div>
        {encabezado.data ? (
          <VistaPreviaEncabezado titulo="Vista previa del modelo" borrador={borradorEncabezadoInicial(encabezado.data)} datos={encabezado.data.establecimiento} />
        ) : encabezado.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : null}
      </div>
    </section>
  )
}
