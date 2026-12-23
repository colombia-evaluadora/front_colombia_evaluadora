import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, BallotIcon, ClipboardTextIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { MisElecciones } from "@/features/comunicaciones/procesos/components/mis-elecciones"
import { MisReclamaciones } from "@/features/comunicaciones/procesos/components/mis-reclamaciones"
import { useMisProcesosQuery } from "@/features/comunicaciones/procesos/api/procesos"
import { DialogoVotar } from "@/features/portal/comunicaciones/mis-procesos/components/dialogo-votar"
import { FormPostularme } from "@/features/portal/comunicaciones/mis-procesos/components/form-postularme"
import { FormSubsanar } from "@/features/portal/comunicaciones/mis-procesos/components/form-subsanar"
import { ListaMisProcesos } from "@/features/portal/comunicaciones/mis-procesos/components/lista-mis-procesos"
import { portalMisProcesosRoute } from "@/router"

export function MisProcesosPortalPage() {
  return (
    <NoticeProvider>
      <MisProcesosPortalContent />
    </NoticeProvider>
  )
}

/** M.4.POS.* y M.4.VOT.*: Mis procesos, Mis elecciones habilitadas y Mis reclamaciones, con el estado en la URL. */
function MisProcesosPortalContent() {
  const search = portalMisProcesosRoute.useSearch()
  const navigate = portalMisProcesosRoute.useNavigate()
  const mios = useMisProcesosQuery()
  const ir = (cambios: Partial<typeof search>, replace = false) =>
    void navigate({ search: (prev) => ({ ...prev, ...cambios }), replace })
  const volver = () => void navigate({ search: {}, replace: true })

  const m = search.eleccion != null ? mios.data?.find((x) => x.eleccion === search.eleccion) : undefined
  if (search.accion === "postular" || search.accion === "subsanar") {
    if (mios.isPending) return <Skeleton className="h-64 w-full" />
    if (m) {
      return search.accion === "postular" ? <FormPostularme m={m} onSalir={volver} /> : <FormSubsanar m={m} onSalir={volver} />
    }
  }

  const vista = search.vista
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            vista ? (
              <Button variant="outline" color="neutral" onClick={volver}>
                <ArrowLeftIcon data-icon="inline-start" />
                Mis procesos
              </Button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" color="neutral" onClick={() => ir({ vista: "elecciones" })}>
                  <BallotIcon data-icon="inline-start" />
                  Mis elecciones habilitadas
                </Button>
                <Button variant="outline" color="neutral" onClick={() => ir({ vista: "reclamaciones" })}>
                  <ClipboardTextIcon data-icon="inline-start" />
                  Mis reclamaciones
                </Button>
              </div>
            )
          }
        >
          {vista === "elecciones" ? "Mis elecciones habilitadas" : vista === "reclamaciones" ? "Mis reclamaciones" : "Mis procesos"}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        {vista === "elecciones" ? (
          <MisElecciones
            portal={{
              eleccion: search.eleccion ?? null,
              onEleccion: (eleccion) => ir({ eleccion: eleccion ?? undefined }, true),
              onVotar: (x) => ir({ eleccion: x.eleccion, accion: "votar" }),
            }}
          />
        ) : vista === "reclamaciones" ? (
          <MisReclamaciones />
        ) : (
          <ListaMisProcesos
            resaltado={search.proceso}
            onPostular={(eleccion) => ir({ eleccion, accion: "postular", proceso: undefined })}
            onSubsanar={(eleccion) => ir({ eleccion, accion: "subsanar", proceso: undefined })}
            onVotar={(eleccion) => ir({ eleccion, accion: "votar" })}
          />
        )}
        {search.accion === "votar" && m?.canal != null && (
          <DialogoVotar key={m.eleccion} m={m} onCerrar={() => ir({ accion: undefined, eleccion: vista === "elecciones" ? search.eleccion : undefined }, true)} />
        )}
      </TableScreenBody>
    </TableScreen>
  )
}
