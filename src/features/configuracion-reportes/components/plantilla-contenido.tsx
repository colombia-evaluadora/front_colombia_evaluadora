import { useState } from "react"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import type { OpcionesPlantillas, PlantillaDetalle } from "@/features/configuracion-reportes/api/types-plantillas"
import { AccionesFormulario } from "@/features/configuracion-reportes/components/acciones-formulario"
import { DialogVistaPrevia } from "@/features/configuracion-reportes/components/dialog-vista-previa"
import { DialogoApagarNivel } from "@/features/configuracion-reportes/components/dialogo-apagar-nivel"
import { EstadoPlantillaBadge } from "@/features/configuracion-reportes/components/estado-plantilla-badge"
import { PestanaGeneral } from "@/features/configuracion-reportes/components/pestana-general"
import { PestanaOpciones } from "@/features/configuracion-reportes/components/pestana-opciones"
import {
  PestanaFirmasPlantilla,
  PestanaNiveles,
  PestanaPresentacionPlantilla,
  PestanaTextoPlantilla,
} from "@/features/configuracion-reportes/components/pestanas-plantilla"
import { usePlantillaForm } from "@/features/configuracion-reportes/hooks/use-plantilla-form"
import { ETIQUETA_PESTANA_PLANTILLA, pestanasDePlantilla, type PestanaPlantilla } from "@/features/configuracion-reportes/lib/plantilla-borrador"

/**
 * Un documento de la base abierto, nuevo o existente (R.2.DOC.3 a 6, CRE.2 a 4): cabecera con sus acciones y la pestaña activa
 * sobre un formulario único. Solo se ven las pestañas que el documento tiene.
 */
export function PlantillaContenido({
  detalle,
  opciones,
  pestana: pedida,
  onPestana,
  soloLectura,
  onVolver,
  onGuardada,
}: {
  detalle: PlantillaDetalle
  opciones: OpcionesPlantillas
  pestana: PestanaPlantilla | undefined
  onPestana: (pestana: PestanaPlantilla) => void
  soloLectura: boolean
  onVolver: () => void
  onGuardada?: (guardada: PlantillaDetalle) => void
}) {
  const form = usePlantillaForm({ detalle, opciones, onPestana, onGuardada })
  const [dialogo, setDialogo] = useState<"vista-previa" | "salir" | null>(null)
  const pestanas = pestanasDePlantilla(detalle, form.valores)
  const pestana = pedida && pestanas.includes(pedida) ? pedida : "GENERAL"
  const salir = () => (form.hayCambios ? setDialogo("salir") : onVolver())
  const comun = { detalle, form, soloLectura }
  // Con texto sin guardar, la vista previa lo usa en lugar del guardado.
  const textoSinGuardar = form.valores.texto !== detalle.texto.texto ? form.valores.texto : undefined

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Plantillas base"
          onVolver={salir}
          action={
            <AccionesFormulario
              hayCambios={form.hayCambios}
              guardando={form.guardando}
              soloLectura={soloLectura}
              sinVistaPrevia={detalle.id == null ? "Guarde el documento para ver su vista previa." : undefined}
              onVistaPrevia={() => setDialogo("vista-previa")}
              onSalir={salir}
              onCancelar={form.cancelar}
              onGuardar={form.guardar}
            />
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {detalle.nombre || "Nuevo documento"}
            <EstadoPlantillaBadge estado={detalle.estado} />
          </span>
        </TableScreenTitle>
        <TableScreenTabs>
          <Tabs value={pestana} onValueChange={(v) => onPestana(v as PestanaPlantilla)}>
            <TabsList className="border-b-0" aria-label="Secciones del documento">
              {pestanas.map((p) => (
                <TabsTrigger key={p} value={p}>
                  {ETIQUETA_PESTANA_PLANTILLA[p]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </TableScreenTabs>
      </TableScreenHeader>
      <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      <TableScreenBody>
        <ErrorNoticeBanner error={form.errorGuardar} />
        {pestana === "GENERAL" && <PestanaGeneral {...comun} opciones={opciones} />}
        {pestana === "TEXTO" && <PestanaTextoPlantilla {...comun} opciones={opciones} />}
        {pestana === "FIRMAS" && <PestanaFirmasPlantilla {...comun} opciones={opciones} />}
        {pestana === "PRESENTACION" && <PestanaPresentacionPlantilla {...comun} />}
        {pestana === "OPCIONES" && (
          <PestanaOpciones
            opciones={detalle.opciones.opciones}
            valor={form.valores.opciones}
            onChange={form.setOpcion}
            soloLectura={soloLectura}
            bloqueadaPorBase={false}
          />
        )}
        {pestana === "NIVELES" && <PestanaNiveles {...comun} />}
      </TableScreenBody>

      {dialogo === "vista-previa" && detalle.id != null && (
        <DialogVistaPrevia
          documento={{ id: detalle.id, nombre: detalle.nombre, establecimiento: null, base: true, texto: textoSinGuardar }}
          onClose={() => setDialogo(null)}
        />
      )}
      {form.confirmarApagar && (
        <DialogoApagarNivel
          nivel="un nivel ajustado"
          mensaje={form.confirmarApagar}
          pendiente={form.guardando}
          onConfirmar={form.guardarConfirmado}
          onClose={form.descartarError}
        />
      )}
      <ConfirmDiscardDialog open={dialogo === "salir"} onOpenChange={(abierto) => !abierto && setDialogo(null)} onConfirm={onVolver} />
    </>
  )
}
