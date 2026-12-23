import { Suspense, useState } from "react"
import { Link, lazyRouteComponent } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { OnlineOnlyAction } from "@/components/offline/online-only-action"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ControlPointIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { coberturaComplementariaRoute } from "@/router"

import type { PestanaComplementaria } from "@/features/coverage/matricula-complementaria/api/schema"
import { ConvocatoriasTab, MENU_COMPLEMENTARIA } from "@/features/coverage/matricula-complementaria/components/convocatorias-tab"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

const ContinuidadTab = lazyRouteComponent(() => import("@/features/coverage/matricula-complementaria/components/continuidad-tab"), "ContinuidadTab")
const ConveniosTab = lazyRouteComponent(() => import("@/features/coverage/matricula-complementaria/components/convenios-tab"), "ConveniosTab")
const DialogNuevoConvenio = lazyRouteComponent(() => import("@/features/coverage/matricula-complementaria/components/dialogs-convenio"), "DialogNuevoConvenio")
const DialogNuevaPostulacion = lazyRouteComponent(() => import("@/features/coverage/matricula-complementaria/components/formulario-postulacion"), "DialogNuevaPostulacion")
const PostulacionesTab = lazyRouteComponent(() => import("@/features/coverage/matricula-complementaria/components/postulaciones-tab"), "PostulacionesTab")

const PESTANAS: { value: PestanaComplementaria; label: string }[] = [
  { value: "convocatorias", label: "Convocatorias" },
  { value: "postulaciones", label: "Postulaciones" },
  { value: "convenios", label: "Convenios de adscripción" },
  { value: "continuidad", label: "Continuidad" },
]

/**
 * Vista Matrícula complementaria (Sección 2.16; Administración del Sistema, 4.3):
 * solo para la adscripción. La complementaria del estudiante propio se agrega
 * desde la vista Matrícula; todas se ven allí con su badge.
 */
export function MatriculaComplementariaPage() {
  return (
    <NoticeProvider>
      <Contenido />
    </NoticeProvider>
  )
}

function Contenido() {
  const { tab = "convocatorias", nueva } = coberturaComplementariaRoute.useSearch()
  const navigate = coberturaComplementariaRoute.useNavigate()
  const { puedeCrear } = useMenuPermission(MENU_COMPLEMENTARIA)
  const [nuevoConvenio, setNuevoConvenio] = useState(false)

  // Botón de crear de cada pestaña: va en su barra, a la derecha del buscador (CLAUDE.md §13).
  const accion =
    tab === "convenios" && puedeCrear ? (
      <OnlineOnlyAction>
        <Button type="button" variant="fill" color="primary" size="sm" onClick={() => setNuevoConvenio(true)}>
          <ControlPointIcon data-icon="inline-start" />
          Nuevo convenio
        </Button>
      </OnlineOnlyAction>
    ) : tab === "postulaciones" && puedeCrear ? (
      <OnlineOnlyAction>
        <Button
          type="button"
          variant="fill"
          color="primary"
          size="sm"
          onClick={() => navigate({ search: (prev) => ({ ...prev, nueva: "postulacion" }) })}
        >
          <ControlPointIcon data-icon="inline-start" />
          Nueva postulación
        </Button>
      </OnlineOnlyAction>
    ) : tab === "convocatorias" && puedeCrear ? (
      <OnlineOnlyAction>
        <Button
          render={<Link to={paths.app.coberturaConvocatoriaNueva.getHref()} />}
          nativeButton={false}
          variant="fill"
          color="primary"
          size="sm"
        >
          <ControlPointIcon data-icon="inline-start" />
          Nueva convocatoria
        </Button>
      </OnlineOnlyAction>
    ) : null

  const encabezado = (
    <>
      <TableScreenTitle>Matrícula complementaria</TableScreenTitle>
      <TableScreenTabs>
        <Tabs
          value={tab}
          onValueChange={(value) =>
            navigate({ search: { tab: value === "convocatorias" ? undefined : (value as PestanaComplementaria) } })
          }
        >
          <TabsList className="border-b-0">
            {PESTANAS.map((p) => (
              <TabsTrigger key={p.value} value={p.value}>
                {p.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
    </>
  )

  if (tab === "convocatorias") return <ConvocatoriasTab encabezado={encabezado} accion={accion} />

  return (
    <>
      <Suspense
        fallback={
          <TableScreen>
            <TableScreenHeader>{encabezado}</TableScreenHeader>
            <TableScreenBody>
              <Skeleton className="h-48 w-full" />
            </TableScreenBody>
          </TableScreen>
        }
      >
        {tab === "postulaciones" ? <PostulacionesTab encabezado={encabezado} accion={accion} /> : null}
        {tab === "convenios" ? <ConveniosTab encabezado={encabezado} accion={accion} /> : null}
        {tab === "continuidad" ? <ContinuidadTab encabezado={encabezado} /> : null}
      </Suspense>
      <Suspense fallback={null}>
        {tab === "postulaciones" && nueva === "postulacion" && puedeCrear ? (
          <DialogNuevaPostulacion onCerrar={() => navigate({ search: (prev) => ({ ...prev, nueva: undefined }), replace: true })} />
        ) : null}
        {tab === "convenios" && nuevoConvenio ? <DialogNuevoConvenio onOpenChange={setNuevoConvenio} /> : null}
      </Suspense>
    </>
  )
}
