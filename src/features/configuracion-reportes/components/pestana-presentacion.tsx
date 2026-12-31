import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"

import { useModelosOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-modelos-opciones-query"
import { useSubirMarcaAgua } from "@/features/configuracion-reportes/api/mutations/subir-marca-agua"
import type { BorradorPresentacion, DocumentoRef, PresentacionDocumento } from "@/features/configuracion-reportes/api/types"
import { CampoMarcaAgua } from "@/features/configuracion-reportes/components/campo-marca-agua"
import { CampoEntrada, CampoLista, TituloPestana } from "@/features/configuracion-reportes/components/campos-documento"
import { VistaPreviaModelo } from "@/features/configuracion-reportes/components/vista-previa-modelo"
import { MARGEN_MAX, MARGEN_MIN, type CampoPresentacion, type ErroresPestana } from "@/features/configuracion-reportes/lib/validacion-pestanas"

/**
 * Pestaña Presentación (R.1.PRE.1): modelo gráfico (obligatorio en los documentos de nivel G), marca de agua (PNG que se
 * sube al elegirlo y se referencia al guardar) y márgenes en mm (vacío = los de la plantilla base; el carné no los ofrece).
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
  const opcionesModelo = (modelos.data ?? []).map((m) => ({ value: String(m.id), label: m.nombre }))
  const elegido = [...(modelos.data ?? []), ...presentacion.modelos].find((m) => m.id === valor.fkModelo)

  return (
    <section className="flex flex-col gap-4 pt-4 pb-6" aria-label="Presentación">
      <TituloPestana titulo="Presentación" queNoSeAjusta="la presentación" bloqueadaPorBase={bloqueadaPorBase} />
      <ErrorNoticeBanner error={modelos.error} />
      <div className={presentacion.requiereModelo ? "grid items-start gap-x-8 gap-y-6 lg:grid-cols-2" : undefined}>
      <div className="grid gap-x-4 gap-y-5 md:grid-cols-2">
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
        {presentacion.admiteMargenes && (
          <CampoEntrada
            id="presentacion-margenes"
            label="Márgenes (mm)"
            numerico
            value={valor.margenMm}
            onChange={(v) => onChange({ margenMm: v.slice(0, 4) })}
            placeholder={presentacion.margenBaseMm != null ? `${presentacion.margenBaseMm} (el de la plantilla base)` : "El de la plantilla base"}
            description={`De ${MARGEN_MIN} a ${MARGEN_MAX}, iguales en los cuatro lados; vacío usa los de la plantilla base.`}
            disabled={soloLectura}
            error={errores.margenMm}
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
      </div>
      {presentacion.requiereModelo && <VistaPreviaModelo establecimiento={documento.establecimiento} imagen={elegido?.fkArchivo ?? null} />}
      </div>
    </section>
  )
}
