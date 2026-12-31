import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, InfoIcon, WarningIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { TablePaginationProvider } from "@/hooks/use-table-pagination"

import { useConvivenciaAccess } from "@/features/gestion-estudiantil/convivencia/api/use-convivencia-access"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import type { SesionFila } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { DialogCancelarConvocatoria } from "@/features/gestion-estudiantil/convivencia/components/comite/dialog-cancelar-convocatoria"
import { DialogConvocatoria } from "@/features/gestion-estudiantil/convivencia/components/comite/dialog-convocatoria"
import { RecuadroIntegrantes } from "@/features/gestion-estudiantil/convivencia/components/comite/recuadro-integrantes"
import { SeccionSesiones } from "@/features/gestion-estudiantil/convivencia/components/comite/seccion-sesiones"
import { useComiteNavegacion } from "@/features/gestion-estudiantil/convivencia/hooks/use-comite-navegacion"
import { useComiteTab } from "@/features/gestion-estudiantil/convivencia/hooks/use-comite-tab"
import { establecimientosDe, periodoPorDefecto, rotuloPeriodo } from "@/features/gestion-estudiantil/convivencia/utils/comite"

interface Props {
  periodo?: number
  onPeriodoChange: (periodo: number) => void
  /** «Convocar sesión» del encabezado está abierto. */
  convocando?: boolean
  onConvocarCerrado?: () => void
}

function Contenido({ periodo, onPeriodoChange, convocando = false, onConvocarCerrado = () => {} }: Props) {
  const { puedeGestionarComite } = useConvivenciaAccess()
  const [modificando, setModificando] = useState<number | null>(null)
  const [cancelando, setCancelando] = useState<SesionFila | null>(null)
  const nav = useComiteNavegacion()
  const tab = useComiteTab(periodo)
  const { actual, comite } = tab

  if (tab.periodos.isPending) return <Skeleton className="h-96" />
  if (tab.periodos.isError) return <ErrorNoticeBanner error={tab.periodos.error} fallback="No se pudieron cargar los períodos." />
  if (!actual)
    return (
      <Alert variant="info">
        <InfoIcon aria-hidden="true" />
        <AlertDescription>No hay períodos académicos para el comité de convivencia.</AlertDescription>
      </Alert>
    )

  const establecimientos = establecimientosDe(tab.lista)

  return (
    <div className="flex flex-col gap-5 pb-6">
      <div className="flex w-full flex-col gap-3 sm:flex-row">
        {establecimientos.length > 1 && (
          <ComboOpciones
            id="comite-establecimiento"
            label="Establecimiento"
            size="default"
            todos={false}
            className="gap-2 sm:w-80"
            value={String(actual.fk_establecimiento)}
            options={establecimientos}
            onChange={(v) => {
              const destino = periodoPorDefecto(tab.lista.filter((p) => String(p.fk_establecimiento) === v))
              if (destino) onPeriodoChange(destino.fk_periodo)
            }}
          />
        )}
        <ComboOpciones
          id="comite-periodo"
          label="Período académico"
          size="default"
          todos={false}
          className="min-w-0 flex-1 gap-2"
          value={String(actual.fk_periodo)}
          options={tab.lista
            .filter((p) => p.fk_establecimiento === actual.fk_establecimiento)
            .map((p) => ({ value: String(p.fk_periodo), label: rotuloPeriodo(p, tab.lista) }))}
          onChange={(v) => v && onPeriodoChange(Number(v))}
        />
      </div>

      {comite.isPending ? (
        <Skeleton className="h-64" />
      ) : comite.isError || !comite.data ? (
        <ErrorNoticeBanner error={comite.error ?? true} fallback="No se pudo cargar el comité." />
      ) : comite.data.fk_comite == null ? (
        <Alert variant="info">
          <InfoIcon aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>Este período aún no tiene comité de convivencia.{puedeGestionarComite && " Registre a sus integrantes para empezar a documentar sesiones."}</span>
            {puedeGestionarComite && (
              <Button size="sm" onClick={() => nav.aIntegrantes(actual.fk_periodo)}>
                <ControlPointIcon data-icon="inline-start" />
                Registrar integrantes
              </Button>
            )}
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <RecuadroIntegrantes
            comite={comite.data}
            puedeGestionar={puedeGestionarComite}
          />
          {comite.data.sin_ordinaria_dos_meses && (
            <Alert variant="warning">
              <WarningIcon aria-hidden="true" />
              <AlertDescription>
                Hace más de dos meses que el comité no realiza una sesión ordinaria.
              </AlertDescription>
            </Alert>
          )}
          <SeccionSesiones
            tab={tab}
            onVer={nav.aSesion}
            onModificar={nav.aSesionEditar}
            puedeGestionar={puedeGestionarComite}
            onModificarConvocatoria={setModificando}
            onCancelarConvocatoria={setCancelando}
            onRegistrarConvocatoria={(id) => nav.aSesionDesdeConvocatoria(id, actual.fk_periodo)}
          />
          <DialogConvocatoria
            destino={convocando ? "convocar" : modificando}
            comite={comite.data.fk_comite}
            periodo={actual}
            onClose={() => {
              setModificando(null)
              onConvocarCerrado()
            }}
          />
          <DialogCancelarConvocatoria convocatoria={cancelando} onClose={() => setCancelando(null)} />
        </>
      )}
    </div>
  )
}

/** Pestaña «Comité» de Convivencia (G.2.COM.SES.1): período, integrantes y sesiones. */
export function TabComite(props: Props) {
  return (
    // key: al cambiar de período la tabla vuelve a la primera página.
    <TablePaginationProvider key={props.periodo ?? "abierto"}>
      <Contenido {...props} />
    </TablePaginationProvider>
  )
}
