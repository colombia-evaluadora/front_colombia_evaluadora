import { useState } from "react"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { PaperPlaneTiltIcon, WarningCircleIcon, WarningIcon } from "@/components/ui/icons"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useLicenciaQuery } from "@/features/administration/licencia/api/query/use-licencia-query"
import { CupoLicencia } from "@/features/administration/licencia/components/cupo-licencia"
import { DatosLicencia } from "@/features/administration/licencia/components/datos-licencia"
import { DialogSolicitarAmpliacion } from "@/features/administration/licencia/components/dialog-solicitar-ampliacion"
import { ModulosLicencia } from "@/features/administration/licencia/components/modulos-licencia"
import { avisosLicencia } from "@/features/administration/licencia/lib/licencia"

export function LicenciaPage() {
  return (
    <NoticeProvider>
      <LicenciaContent />
    </NoticeProvider>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <h2 className="shrink-0 text-base font-medium">{titulo}</h2>
        <Separator className="flex-1" />
      </div>
      {children}
    </section>
  )
}

function LicenciaContent() {
  // Solo el Superadministrador puede solicitar ampliación (Regla 56): el territorial la ve en consulta.
  const { puedeCrear: puedeSolicitar } = useMenuPermission("LICENCIA")
  const [solicitando, setSolicitando] = useState(false)
  const { data, isPending, isError, error } = useLicenciaQuery()

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>Licencia</TableScreenTitle>
        {puedeSolicitar && data ? (
          <Button size="sm" color="primary" className="ml-auto" onClick={() => setSolicitando(true)}>
            <PaperPlaneTiltIcon data-icon="inline-start" />
            Solicitar ampliación
          </Button>
        ) : null}
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-8">
          <NoticeOutlet />
          {isError ? (
            <ErrorNoticeBanner error={error} />
          ) : isPending ? (
            <div className="flex flex-col gap-6">
              <Skeleton className="h-32" />
              <Skeleton className="h-40" />
              <Skeleton className="h-64" />
            </div>
          ) : (
            <>
              {avisosLicencia(data, puedeSolicitar).map((a) => (
                <Alert key={a.texto} variant={a.variante}>
                  {a.variante === "destructive" ? <WarningCircleIcon /> : <WarningIcon />}
                  <AlertDescription>{a.texto}</AlertDescription>
                </Alert>
              ))}
              <DatosLicencia licencia={data} />
              <Seccion titulo="Cupo de establecimientos">
                <CupoLicencia licencia={data} />
              </Seccion>
              <Seccion titulo="Módulos y submódulos habilitados">
                <ModulosLicencia modulos={data.modulos} />
              </Seccion>
            </>
          )}
        </div>
      </TableScreenBody>
      {solicitando && data ? (
        <DialogSolicitarAmpliacion cupoContratado={data.cupoContratado} onClose={() => setSolicitando(false)} />
      ) : null}
    </TableScreen>
  )
}
