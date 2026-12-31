import { NotaObligatorios } from "@/components/nota-obligatorios"

import { useListaOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-lista-opciones-query"
import {
  CATEGORIA_LIBRO_NUEVO_CADA,
  CATEGORIA_REINICIO_NUMERACION,
  REINICIO_CADA_ANIO,
  REINICIO_CONTINUO,
  type BorradorNumeracion,
  type NumeracionDocumento,
} from "@/features/configuracion-reportes/api/types"
import { CampoEntrada, CampoLista, CampoTextoContador, TituloPestana } from "@/features/configuracion-reportes/components/campos-documento"
import {
  formatoFolio,
  PREFIJO_MAX,
  type CampoNumeracion,
  type ErroresPestana,
} from "@/features/configuracion-reportes/lib/validacion-pestanas"

interface VariantProps {
  numeracion: NumeracionDocumento
  valor: BorradorNumeracion
  onChange: (cambio: Partial<BorradorNumeracion>) => void
  soloLectura: boolean
  errores: ErroresPestana<CampoNumeracion>
}

const AYUDA_REINICIO: Record<string, string> = {
  [REINICIO_CADA_ANIO]: "El número lleva el año y vuelve a 1 cada año lectivo.",
  [REINICIO_CONTINUO]: "La numeración sigue sin reiniciar.",
}

/**
 * Pestaña Numeración (R.1.NUM.1 a 4): en los libros, libro en curso, siguiente folio y cuándo se abre un libro nuevo; en
 * los demás documentos numerados, siguiente número, prefijo opcional y reinicio. Es el valor con el que arranca: desde ahí
 * el sistema asigna cada número al generar el documento como definitivo.
 */
export function PestanaNumeracion({ bloqueadaPorBase, ...variante }: VariantProps & { bloqueadaPorBase: boolean }) {
  return (
    <section className="flex flex-col gap-4 pt-4 pb-6" aria-label="Numeración">
      <TituloPestana titulo="Numeración" queNoSeAjusta="la numeración" bloqueadaPorBase={bloqueadaPorBase} />
      {variante.valor.tipo === "LIBRO" ? <NumeracionLibro {...variante} /> : <NumeracionNumero {...variante} />}
      {!variante.soloLectura && <NotaObligatorios />}
    </section>
  )
}

function NumeracionLibro({ numeracion, valor, onChange, soloLectura, errores }: VariantProps) {
  const libros = useListaOpcionesQuery(CATEGORIA_LIBRO_NUEVO_CADA)
  const ayudaFolio =
    numeracion.ultimoFolio != null ? `Último folio emitido en el Libro ${numeracion.libroEnCurso}: ${formatoFolio(numeracion.ultimoFolio)}.` : undefined
  return (
    <div className="grid items-start gap-x-4 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
      <CampoEntrada
        id="numeracion-libro"
        label="Libro en curso"
        required
        entero
        value={valor.libroEnCurso}
        onChange={(v) => onChange({ libroEnCurso: v })}
        disabled={soloLectura}
        error={errores.libroEnCurso}
      />
      <CampoEntrada
        id="numeracion-folio"
        label="Siguiente folio"
        required
        entero
        value={valor.siguienteFolio}
        onChange={(v) => onChange({ siguienteFolio: v })}
        description={ayudaFolio}
        disabled={soloLectura}
        error={errores.siguienteFolio}
      />
      <CampoLista
        id="numeracion-libro-nuevo"
        label="Libro nuevo cada"
        required
        value={valor.libroNuevoCada}
        options={libros.data ?? []}
        onChange={(v) => onChange({ libroNuevoCada: v })}
        description="Con un libro nuevo, el folio vuelve a 1."
        disabled={soloLectura}
        error={errores.libroNuevoCada}
      />
    </div>
  )
}

function NumeracionNumero({ numeracion, valor, onChange, soloLectura, errores }: VariantProps) {
  const reinicios = useListaOpcionesQuery(CATEGORIA_REINICIO_NUMERACION)
  const ultimo = numeracion.ultimoTexto ?? (numeracion.ultimoNumero != null ? String(numeracion.ultimoNumero) : null)
  return (
    <div className="grid items-start gap-x-4 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
      <CampoEntrada
        id="numeracion-numero"
        label="Siguiente número"
        required
        entero
        value={valor.siguienteNumero}
        onChange={(v) => onChange({ siguienteNumero: v })}
        description={ultimo ? `Último número emitido: ${ultimo}.` : undefined}
        disabled={soloLectura}
        error={errores.siguienteNumero}
      />
      <CampoTextoContador
        id="numeracion-prefijo"
        label="Prefijo"
        max={PREFIJO_MAX}
        value={valor.prefijo}
        onChange={(v) => onChange({ prefijo: v })}
        description="Opcional: letras, números y guion."
        disabled={soloLectura}
        error={errores.prefijo}
      />
      <CampoLista
        id="numeracion-reinicio"
        label="Reinicio"
        required
        value={valor.reinicio}
        options={reinicios.data ?? []}
        onChange={(v) => onChange({ reinicio: v })}
        description={AYUDA_REINICIO[valor.reinicio]}
        disabled={soloLectura}
        error={errores.reinicio}
      />
    </div>
  )
}
