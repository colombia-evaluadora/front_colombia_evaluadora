import { useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Stepper } from "@/components/ui/stepper"

import {
  TIPO_IMPORTACION_SLUG,
  TITULO_IMPORTACION,
  type ResultadoImportacion,
  type SlugImportacion,
  type TipoImportacion,
  type Validacion,
} from "@/features/coverage/matricula/api/importaciones"
import { PasoArchivo } from "@/features/coverage/matricula/components/importar/paso-archivo"
import { PasoResultado } from "@/features/coverage/matricula/components/importar/paso-resultado"
import { PasoRevision } from "@/features/coverage/matricula/components/importar/paso-revision"
import { PasoValidacion } from "@/features/coverage/matricula/components/importar/paso-validacion"

/** Asistente de una importación en un modal sobre la lista (C.1.IMP.2 a 6, 8 a 9a y 10 a 12). */
export function DialogImportar({
  slug,
  onCerrar,
  onVerImportaciones,
}: {
  slug: SlugImportacion | undefined
  onCerrar: () => void
  onVerImportaciones: () => void
}) {
  const [sinConfirmar, setSinConfirmar] = useState(false)
  const [descartando, setDescartando] = useState(false)
  const tipo = slug ? TIPO_IMPORTACION_SLUG[slug] : null

  const cerrar = () => {
    setSinConfirmar(false)
    onCerrar()
  }
  const pedirCierre = () => (sinConfirmar ? setDescartando(true) : cerrar())

  return (
    <>
      <Dialog open={tipo != null} onOpenChange={(abierto) => !abierto && pedirCierre()}>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
          {/* NoticeProvider: los errores salen en el modal y no también en un toast global. */}
          <NoticeProvider>
            {tipo && (
              <Asistente
                key={tipo}
                tipo={tipo}
                onSinConfirmar={setSinConfirmar}
                onCancelar={pedirCierre}
                onVerImportaciones={() => {
                  cerrar()
                  onVerImportaciones()
                }}
              />
            )}
          </NoticeProvider>
        </DialogContent>
      </Dialog>
      <ConfirmDiscardDialog
        open={descartando}
        onOpenChange={setDescartando}
        description="Se perderá el archivo elegido y su validación; no se importa nada."
        onConfirm={() => {
          setDescartando(false)
          cerrar()
        }}
      />
    </>
  )
}

function Asistente({
  tipo,
  onSinConfirmar,
  onCancelar,
  onVerImportaciones,
}: {
  tipo: TipoImportacion
  onSinConfirmar: (sucio: boolean) => void
  onCancelar: () => void
  onVerImportaciones: () => void
}) {
  const [validacion, setValidacion] = useState<Validacion | null>(null)
  const [revisando, setRevisando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null)

  // La revisión solo existe con diferencias que decidir y para quien ve los datos (C.1.IMP.9a, 11).
  const conRevision = tipo !== "SIMAT" && (validacion?.veSensible ?? true)
  const pasos = conRevision
    ? ["Archivo", "Validación previa", "Revisión", "Resultado"]
    : ["Archivo", "Validación previa", "Resultado"]
  const paso = resultado ? pasos.length - 1 : revisando ? 2 : validacion ? 1 : 0

  const validado = (v: Validacion) => {
    setValidacion(v)
    onSinConfirmar(true)
  }
  const confirmado = (r: ResultadoImportacion) => {
    setResultado(r)
    onSinConfirmar(false)
  }

  return (
    <>
      <DialogHeader className="shrink-0 gap-4 px-6 pt-6 pb-4">
        <DialogTitle>{TITULO_IMPORTACION[tipo]}</DialogTitle>
        <Stepper steps={pasos} currentStep={paso} />
        <NoticeOutlet />
      </DialogHeader>
      {resultado && validacion ? (
        <PasoResultado
          tipo={tipo}
          validacion={validacion}
          resultado={resultado}
          onVerImportaciones={onVerImportaciones}
        />
      ) : revisando && validacion ? (
        <PasoRevision validacion={validacion} volver={() => setRevisando(false)} onConfirmado={confirmado} />
      ) : validacion ? (
        <PasoValidacion
          tipo={tipo}
          validacion={validacion}
          conRevision={conRevision}
          volver={() => setValidacion(null)}
          continuar={() => setRevisando(true)}
          onConfirmado={confirmado}
        />
      ) : (
        <PasoArchivo tipo={tipo} onArchivo={onSinConfirmar} onCancelar={onCancelar} onValidado={validado} />
      )}
    </>
  )
}
