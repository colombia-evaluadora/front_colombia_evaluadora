import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PencilIcon, ProhibitIcon } from "@/components/ui/icons"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { PantallaPortal } from "@/features/portal/components/pantalla-portal"
import type { Postulacion } from "@/features/portal/postulacion/api/types"
import { DialogAnularPostulacion } from "@/features/portal/postulacion/components/dialog-anular-postulacion"
import { TablaOpcion } from "@/features/portal/postulacion/components/tabla-opcion"
import { TarjetaPostulacion } from "@/features/portal/postulacion/components/tarjeta-postulacion"
import {
  colorEstado,
  esSoloLectura,
  etiquetaEstado,
  pieOrigen,
  resumenEstudiante,
  resumenPostulacion,
  textoColegioPostula,
  textoResultado,
  textoSinPostulacion,
  tituloPostulacion,
  type VistaPostulacion,
} from "@/features/portal/postulacion/utils/estado"

interface Props {
  postulacion: Postulacion
  vista: Exclude<VistaPostulacion, "formulario">
  matriculaId: number
  estudiante: string
  onCambiar: () => void
}

/**
 * Lo que ya hay: la postulación vigente (W.6.AUT.1), sus resultados (W.6.RES.1), la vista de solo lectura cuando
 * postula el establecimiento de origen (W.6.EST.1a y 1b) o el aviso de que no hay nada que hacer.
 */
export function VistaPostulacion({ postulacion: p, vista, matriculaId, estudiante, onCambiar }: Props) {
  const [anulando, setAnulando] = useState(false)
  const v = p.postulacion
  const soloLectura = esSoloLectura(p)

  if (!v || vista === "origen" || vista === "sin-postulacion" || vista === "sin-convocatoria") {
    return (
      <PantallaPortal titulo={tituloPostulacion(vista, p.anio)}>
        {soloLectura ? <Aviso tono="info">{textoColegioPostula(p)}</Aviso> : null}
        <TarjetaPostulacion estudiante={estudiante} detalle={resumenEstudiante(p)} />
        <Aviso tono="info">
          {soloLectura
            ? "Su establecimiento aún no ha registrado una postulación."
            : textoSinPostulacion(p)}
        </Aviso>
      </PantallaPortal>
    )
  }

  const pie = soloLectura ? pieOrigen(p, v) : null
  const acciones =
    p.puedeModificar || p.puedeAnular ? (
      <>
        {p.puedeModificar ? (
          <Button variant="outline" color="neutral" onClick={onCambiar}>
            <PencilIcon data-icon="inline-start" />
            Cambiar cupo
          </Button>
        ) : null}
        {p.puedeAnular ? (
          <Button variant="outline" color="destructive" onClick={() => setAnulando(true)}>
            <ProhibitIcon data-icon="inline-start" />
            Anular postulación
          </Button>
        ) : null}
      </>
    ) : undefined

  return (
    <PantallaPortal
      titulo={tituloPostulacion(vista, p.anio)}
      chip={
        soloLectura ? undefined : (
          <Badge variant="soft" color={colorEstado(v.estado)}>
            {etiquetaEstado(v.estado)}
          </Badge>
        )
      }
      acciones={acciones}
    >
      {soloLectura ? <Aviso tono="info">{textoColegioPostula(p)}</Aviso> : null}
      <TarjetaPostulacion
        estudiante={estudiante}
        detalle={
          soloLectura
            ? resumenEstudiante(p)
            : resumenPostulacion(p, v, { conRegistro: vista === "vigente" })
        }
      />
      <TablaOpcion postulacion={v} resultado={vista === "resultados"} />
      {vista === "resultados" ? <Aviso tono="success">{textoResultado(estudiante, v)}</Aviso> : null}
      {pie ? <Aviso tono={pie.tono}>{pie.texto}</Aviso> : null}

      <DialogAnularPostulacion
        open={anulando}
        onOpenChange={setAnulando}
        matriculaId={matriculaId}
        postulacionId={v.id}
        numero={v.numero}
        estudiante={estudiante}
      />
    </PantallaPortal>
  )
}
