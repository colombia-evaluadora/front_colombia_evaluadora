import { useEffect, useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { TableScreenBody } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { configuracionReportesDocumentoConfigurarRoute } from "@/router"

import type { DocumentoDetalle, DocumentoRef, PestanaDocumento } from "@/features/configuracion-reportes/api/types"
import { CabeceraDocumento } from "@/features/configuracion-reportes/components/cabecera-documento"
import { DialogRestablecerDocumento } from "@/features/configuracion-reportes/components/dialog-restablecer-documento"
import { DialogVistaPrevia } from "@/features/configuracion-reportes/components/dialog-vista-previa"
import { PestanaFirmas } from "@/features/configuracion-reportes/components/pestana-firmas"
import { PestanaNumeracion } from "@/features/configuracion-reportes/components/pestana-numeracion"
import { PestanaOpciones } from "@/features/configuracion-reportes/components/pestana-opciones"
import { PestanaPresentacion } from "@/features/configuracion-reportes/components/pestana-presentacion"
import { PestanaTexto } from "@/features/configuracion-reportes/components/pestana-texto"
import { useDocumentoForm } from "@/features/configuracion-reportes/hooks/use-documento-form"
import { useSalidaConCambios } from "@/features/configuracion-reportes/hooks/use-salida-con-cambios"
import { pestanasVisibles } from "@/features/configuracion-reportes/lib/borrador"

type Dialogo = { tipo: "vista-previa"; texto?: string; borrador?: Record<string, string> } | { tipo: "restablecer" } | null

/** La pestaña pedida si está a la vista; si no, la primera que lo está. */
const pestanaActiva = (detalle: DocumentoDetalle, pedida: PestanaDocumento | undefined): PestanaDocumento => {
  const visibles = pestanasVisibles(detalle)
  return pedida && visibles.includes(pedida) ? pedida : (visibles[0] ?? "TEXTO")
}

/**
 * El documento abierto: cabecera con sus acciones y la pestaña activa sobre un formulario único (R.1.TEX, FIR, PRE, NUM,
 * OPC, ACC). Una pestaña que la plantilla base no deja ajustar, o todas si solo se consulta, se ve sin controles.
 */
export function DocumentoConfigurarContenido({ detalle, documento, onVolver }: { detalle: DocumentoDetalle; documento: DocumentoRef; onVolver: () => void }) {
  const search = configuracionReportesDocumentoConfigurarRoute.useSearch()
  const navigate = configuracionReportesDocumentoConfigurarRoute.useNavigate()
  const verPestana = (p: PestanaDocumento) => void navigate({ search: (prev) => ({ ...prev, pestana: p }), replace: true })
  // Cada rechazo pide el foco de nuevo, aunque la pestaña ya sea esa.
  const [rechazos, setRechazos] = useState(0)
  const form = useDocumentoForm({
    detalle,
    documento,
    onError: (p) => {
      verPestana(p)
      setRechazos((n) => n + 1)
    },
  })
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const pestana = pestanaActiva(detalle, search.pestana)
  const soloConsulta = detalle.soloLectura
  const salida = useSalidaConCambios(form.hayCambios)

  useEffect(() => {
    if (rechazos === 0) return
    const cuadro = requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return () => cancelAnimationFrame(cuadro)
  }, [rechazos, pestana])

  // La vista previa incluye todo lo que aún no se ha guardado.
  const vistaPrevia = () => setDialogo({ tipo: "vista-previa", ...form.borradorSinGuardar() })

  return (
    <>
      <CabeceraDocumento
        detalle={detalle}
        pestana={pestana}
        onPestana={verPestana}
        hayCambios={form.hayCambios}
        guardando={form.guardando}
        onSalir={onVolver}
        onCancelar={form.cancelar}
        onGuardar={form.guardar}
        onVistaPrevia={vistaPrevia}
        onRestablecer={() => setDialogo({ tipo: "restablecer" })}
      />
      <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      <TableScreenBody>
        <ErrorNoticeBanner error={form.errorGuardar} />
        {pestana === "TEXTO" && (
          <PestanaTexto
            key={form.versionEditor}
            texto={detalle.texto}
            valor={form.valores.texto}
            onChange={form.setTexto}
            soloLectura={soloConsulta || !detalle.texto.ajustable}
            error={form.errorTexto}
          />
        )}
        {pestana === "FIRMAS" && (
          <PestanaFirmas
            documento={documento}
            firmas={detalle.firmas}
            firmantes={form.valores.firmas}
            encargados={form.valores.encargados}
            soloConsulta={soloConsulta}
            onFirmantes={form.setFirmantes}
            onEncargados={form.setEncargados}
          />
        )}
        {pestana === "PRESENTACION" && (
          <PestanaPresentacion
            documento={documento}
            presentacion={detalle.presentacion}
            valor={form.valores.presentacion}
            onChange={form.setPresentacion}
            soloLectura={soloConsulta || !detalle.presentacion.ajustable}
            bloqueadaPorBase={!detalle.presentacion.ajustable}
            errores={form.erroresPresentacion}
          />
        )}
        {pestana === "NUMERACION" && (
          <PestanaNumeracion
            numeracion={detalle.numeracion}
            valor={form.valores.numeracion}
            onChange={form.setNumeracion}
            soloLectura={soloConsulta || !detalle.numeracion.ajustable}
            bloqueadaPorBase={!detalle.numeracion.ajustable}
            errores={form.erroresNumeracion}
          />
        )}
        {pestana === "OPCIONES" && (
          <PestanaOpciones
            opciones={detalle.opciones.opciones}
            valor={form.valores.opciones}
            onChange={form.setOpcion}
            soloLectura={soloConsulta || !detalle.opciones.ajustable}
            bloqueadaPorBase={!detalle.opciones.ajustable}
          />
        )}
      </TableScreenBody>

      {dialogo?.tipo === "vista-previa" && (
        <DialogVistaPrevia
          documento={{ ...documento, nombre: detalle.nombre, texto: dialogo.texto, borrador: dialogo.borrador }}
          onClose={() => setDialogo(null)}
        />
      )}
      {dialogo?.tipo === "restablecer" && <DialogRestablecerDocumento documento={{ ...documento, nombre: detalle.nombre }} onClose={() => setDialogo(null)} />}
      <ConfirmDiscardDialog open={salida.preguntando} onOpenChange={(abierto) => !abierto && salida.seguir()} onConfirm={salida.descartar} />
    </>
  )
}
