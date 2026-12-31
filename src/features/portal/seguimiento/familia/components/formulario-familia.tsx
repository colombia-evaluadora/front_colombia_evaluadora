import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CheckIcon, InfoIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import type { ListasCaracterizacion } from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import { BadgeEstadoCaracterizacion } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/badge-estado-caracterizacion"
import { PantallaPortal } from "@/features/portal/components/pantalla-portal"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"
import { SeccionNucleoFamilia } from "@/features/portal/seguimiento/familia/components/seccion-nucleo-familia"
import {
  SeccionMatriculaFamilia,
  SeccionHabitosFamilia,
  SeccionTrayectoriaFamilia,
} from "@/features/portal/seguimiento/familia/components/secciones-familia"
import { DialogoConfirmarLimpieza } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/dialogo-confirmar-limpieza"
import { SeccionEstrategias } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/seccion-estrategias"
import { SeccionInternetEquipo } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/seccion-internet-equipo"
import { SeccionSituacionEstudiante } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/seccion-situacion-estudiante"
import { SeccionSocioeconomica } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/seccion-socioeconomica"
import { SeccionVivienda } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/seccion-vivienda"
import { useFamiliaForm } from "@/features/portal/seguimiento/familia/hooks/use-familia-form"
import { bannerFamilia } from "@/features/portal/seguimiento/familia/utils/familia"
import { BotonEnLinea } from "@/features/portal/seguimiento/components/boton-en-linea"

/** Familia y vivienda (W.15.FAM.1): el formulario de la caracterización sin factores de vulnerabilidad ni registro del establecimiento. */
export function FormularioFamilia({
  matriculaId,
  datos,
  listas,
}: {
  matriculaId: number
  datos: DatosFamilia
  listas: ListasCaracterizacion
}) {
  const f = useFamiliaForm(matriculaId, datos, listas)
  const banner = bannerFamilia(datos)

  return (
    <PantallaPortal
      titulo={`Familia y vivienda · ${datos.anio}`}
      chip={<BadgeEstadoCaracterizacion estado={datos.estado} nombre={datos.estado_nombre} />}
      acciones={
        f.lectura ? undefined : (
          <>
            {f.cambios && (
              <Button type="button" variant="outline" color="neutral" disabled={f.pending} onClick={f.cancelar}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
            )}
            <BotonEnLinea type="button" disabled={!f.puedeGuardar || f.pending} onClick={f.guardar}>
              {f.pending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
              Guardar y confirmar
            </BotonEnLinea>
          </>
        )
      }
    >
      {banner && (
        <Alert variant={banner.tono}>
          {banner.tono === "warning" ? <WarningIcon aria-hidden="true" /> : <InfoIcon aria-hidden="true" />}
          <AlertTitle>{banner.titulo}</AlertTitle>
          <AlertDescription>{banner.texto}</AlertDescription>
        </Alert>
      )}
      {f.errorServidor && (
        <Alert variant="destructive">
          <WarningIcon aria-hidden="true" />
          <AlertTitle>No se pudieron guardar los datos</AlertTitle>
          <AlertDescription>{f.errorServidor.mensaje}</AlertDescription>
        </Alert>
      )}
      <SeccionMatriculaFamilia datos={datos} />
      <SeccionNucleoFamilia f={f} />
      <SeccionVivienda f={f} />
      <SeccionInternetEquipo f={f} />
      <SeccionSocioeconomica f={f} />
      <SeccionSituacionEstudiante f={f} />
      <SeccionHabitosFamilia f={f} />
      <SeccionEstrategias f={f} />
      <SeccionTrayectoriaFamilia f={f} />
      <DialogoConfirmarLimpieza f={f} />
      <p className="pb-6 text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
    </PantallaPortal>
  )
}
