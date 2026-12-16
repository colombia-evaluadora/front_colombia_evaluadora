import { useRef, useState } from "react"
import { addHours } from "date-fns"
import { useNavigate } from "@tanstack/react-router"

import { PublicBand } from "@/components/public/public-page"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon, ShieldCheckIcon } from "@/components/ui/icons"
import { env } from "@/config/env"
import { paths } from "@/config/paths"

import { CopiaDocumento } from "@/features/publico/verificar/components/copia-documento"
import {
  EJEMPLOS_DEMO,
  HORAS_BLOQUEO_CONTENIDO,
  MAX_INTENTOS_CONTENIDO,
  buscarDocumentoDemo,
  esCodigoDemo,
  type DocumentoVerificado,
} from "@/features/publico/verificar/datos-demo"
import type { ResultadoContenido } from "@/features/verificacion/api/documento-verificacion"
import { FormularioCodigo } from "@/features/verificacion/components/formulario-codigo"
import { NoEncontrado } from "@/features/verificacion/components/no-encontrado"
import { VistaDocumento } from "@/features/verificacion/components/vista-documento"

/**
 * U.4.COD.1 Verificar un documento: escribir el código es para quien no puede
 * escanear el QR. Va a /verificar/<código>; solo con mocks, los códigos de
 * ejemplo (`datos-demo.ts`) se resuelven aquí.
 */
export function VerificarPage() {
  const navigate = useNavigate()
  const [demo, setDemo] = useState<DocumentoVerificado | null>(null)
  const [noEncontrado, setNoEncontrado] = useState<string | null>(null)

  function verificar(codigo: string) {
    if (!env.ENABLE_API_MOCKING || !esCodigoDemo(codigo)) {
      navigate({ to: paths.verificarDocumento.getHref(codigo) })
      return
    }
    const documento = buscarDocumentoDemo(codigo)
    setDemo(documento)
    setNoEncontrado(documento ? null : codigo)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (demo) return <DocumentoDemo key={demo.codigo} documento={demo} onOtroCodigo={() => setDemo(null)} />
  if (noEncontrado) return <NoEncontrado codigo={noEncontrado} onVerificar={verificar} />

  return (
    <PublicBand
      icon={ShieldCheckIcon}
      title="Verificar un documento"
      subtitle="Escriba el código que aparece debajo del código QR del documento."
      points={["Autenticidad en segundos", "Sin mostrar datos personales", "Con el código o el código QR"]}
      breadcrumb={["Verificar un documento"]}
      width="md"
      backToHome
    >
      <div className="flex flex-col gap-5">
        {env.ENABLE_API_MOCKING && (
          <Alert variant="info">
            <InfoIcon />
            <AlertDescription>Vista previa con códigos de ejemplo: {EJEMPLOS_DEMO.join(" · ")}.</AlertDescription>
          </Alert>
        )}
        <FormularioCodigo onVerificar={verificar} />
      </div>
    </PublicBand>
  )
}

/** Con mocks: mismas pantallas que el servicio, con el documento de ejemplo. */
function DocumentoDemo({ documento, onOtroCodigo }: { documento: DocumentoVerificado; onOtroCodigo: () => void }) {
  const intentos = useRef(MAX_INTENTOS_CONTENIDO)

  async function ver(numero: string): Promise<ResultadoContenido> {
    if (numero === documento.contenido?.documentoCompleto) return { autorizado: true, paginas: [] }
    intentos.current -= 1
    return {
      autorizado: false,
      intentosRestantes: intentos.current,
      bloqueadoHasta: intentos.current > 0 ? null : addHours(new Date(), HORAS_BLOQUEO_CONTENIDO).toISOString(),
    }
  }

  return (
    <VistaDocumento
      documento={{
        codigo: documento.codigo,
        carne: documento.tipo === "CARNE",
        estado: documento.estado,
        reemplazadoEl: documento.reemplazadoEl ?? null,
        detalle: documento.detalle,
        conContenido: Boolean(documento.contenido) && documento.estado !== "ANULADO",
        conArchivo: Boolean(documento.contenido),
        bloqueadoHasta: null,
      }}
      onOtroCodigo={onOtroCodigo}
      ver={ver}
      // Coincide si el nombre del archivo trae el código.
      comprobar={async (archivo) => archivo.name.toUpperCase().includes(documento.codigo)}
      copiaDemo={<CopiaDocumento documento={documento} />}
    />
  )
}
