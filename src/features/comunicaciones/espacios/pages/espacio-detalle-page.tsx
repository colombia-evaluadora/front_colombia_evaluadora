import { useState } from "react"
import { ClipboardCheckIcon, GearIcon, InfoIcon, SpeakerHighIcon } from "@/components/ui/icons"
import { getRouteApi, Link } from "@tanstack/react-router"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useSilenciar } from "@/features/comunicaciones/espacios/api/mutations/use-acciones-espacio"
import { useEspacioQuery } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"
import type { EspacioDetalle, HerramientaEspacio } from "@/features/comunicaciones/espacios/api/types"
import { BuscarEspacio } from "@/features/comunicaciones/espacios/components/buscar-espacio"
import { EquiposEspacio } from "@/features/comunicaciones/espacios/components/equipos-espacio"
import { ForoEspacio } from "@/features/comunicaciones/espacios/components/foro-espacio"
import { ChatEspacio } from "@/features/comunicaciones/espacios/components/chat-espacio"
import { EncuestasEspacio } from "@/features/comunicaciones/espacios/components/encuestas-espacio"
import { ExternosEspacio } from "@/features/comunicaciones/espacios/components/externos-espacio"
import { useExternosQuery, useProveedoresExternosQuery } from "@/features/comunicaciones/espacios/api/query/use-externos-espacio"
import { HerramientasDialog } from "@/features/comunicaciones/espacios/components/herramientas-dialog"
import { MaterialesEspacio } from "@/features/comunicaciones/espacios/components/materiales-espacio"
import { BadgeEstadoEspacio, EncabezadoHerramienta, fechaDiaMes } from "@/features/comunicaciones/espacios/components/ui-espacio"

const route = getRouteApi("/app/comunicaciones/espacios/detalle/$id")

const ETIQUETA: Partial<Record<HerramientaEspacio, string>> = {
  CHAT: "Chat",
  FORO: "Foro",
  ENCUESTAS: "Encuestas",
  EQUIPOS: "Equipos",
}
const ORDEN: HerramientaEspacio[] = ["CHAT", "FORO", "ENCUESTAS", "EQUIPOS"]

/** Tira de silenciados sobre el contenido (M.3.MOD.3): reactivar solo el docente. */
function TiraSilenciados({ detalle }: { detalle: EspacioDetalle }) {
  const { notify } = useNotify()
  const { reactivar } = useSilenciar(detalle.espacio.id)
  if (detalle.silenciados.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm">
      <span className="text-muted-foreground">Silenciados en este espacio:</span>
      <ul aria-label="Silenciados en este espacio" className="flex flex-wrap gap-2">
      {detalle.silenciados.map((s) => (
        <li key={s.usuarioId} className="flex items-center gap-2">
          <span className="font-semibold">{s.nombre}</span>
          <Badge variant="soft" color="warning">
            Silenciado
          </Badge>
          {detalle.espacio.rol === "PROPIETARIO" && (
            <Button
              variant="link"
              size="sm"
              onClick={() =>
                reactivar.mutate(s.usuarioId, {
                  onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
                })
              }
            >
              <SpeakerHighIcon data-icon="inline-start" aria-hidden />
              Reactivar
            </Button>
          )}
        </li>
      ))}
      </ul>
    </div>
  )
}

function Contenido({ id }: { id: number }) {
  const { data: detalle, isPending, isError } = useEspacioQuery(id)
  const [verHerramientas, setVerHerramientas] = useState(false)
  const [pestana, setPestana] = useState<string | null>(null)
  // Documentos · Sesiones · Pizarra (5.6): con proveedor del establecimiento o con recursos ya asociados.
  const externos = useExternosQuery(id)
  const proveedores = useProveedoresExternosQuery(id)
  const verExternos = (proveedores.data?.length ?? 0) > 0 || (externos.data?.length ?? 0) > 0

  if (isPending) return <Skeleton className="m-4 h-64" />
  if (isError || !detalle) {
    return (
      <p className="p-6 text-sm">
        No tiene acceso a este espacio o ya no existe.{" "}
        <Link className="underline" to={paths.app.comunicacionesEspacios.getHref()}>
          Volver a Espacios académicos
        </Link>
      </p>
    )
  }

  const { espacio, herramientas, conContenido } = detalle
  // Una herramienta deshabilitada con historial se sigue consultando (Sección 5.1).
  const visibles = ORDEN.filter((h) => herramientas.includes(h) || conContenido.includes(h))
  const supervision = espacio.rol === "SUPERVISOR"

  return (
    <TableScreen>
      <TableScreenHeader>
        {/* M.3.HER.1: la cabecera es grupo · [Área] · docente · fechas con el estado; la [Ejecución] debajo. */}
        <TableScreenTitle
          description={espacio.actividad}
          action={
            espacio.rol === "ESTUDIANTE" && detalle.cuestionario ? (
              <Button
                variant="outline"
                color="neutral"
                render={<Link to={paths.app.comunicacionesCuestionario.getHref(espacio.actividadId)} />}
                nativeButton={false}
              >
                <ClipboardCheckIcon data-icon="inline-start" />
                Cuestionario en línea
              </Button>
            ) : (
              espacio.rol === "PROPIETARIO" && (
              <Button variant="outline" color="neutral" onClick={() => setVerHerramientas(true)}>
                <GearIcon data-icon="inline-start" />
                Herramientas
              </Button>
              )
            )
          }
        >
          {/* Los estados van al lado del título, no empujados a la derecha. */}
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate">
              {[espacio.grupo, espacio.asignatura, espacio.docente].filter(Boolean).join(" · ")} ·{" "}
              {fechaDiaMes(espacio.fechaInicio)} – {fechaDiaMes(espacio.fechaCierre)}
            </span>
            <span className="flex shrink-0 gap-2 text-sm font-normal">
              {supervision && (
                <Badge variant="soft" color="info">
                  Solo lectura · Supervisión
                </Badge>
              )}
              <BadgeEstadoEspacio estado={espacio.estado} />
              {detalle.silenciado && (
                <Badge variant="soft" color="destructive">
                  Silenciado
                </Badge>
              )}
            </span>
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody contentClassName="space-y-3">
      {supervision && (
        <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
          <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
          Consulta en solo lectura: un espacio académico es un aula supervisada. Moderan el Responsable de enseñanza
          y los estudiantes participan.
        </p>
      )}
      <TiraSilenciados detalle={detalle} />
      <Tabs value={pestana ?? visibles[0] ?? "MATERIALES"} onValueChange={(v) => setPestana(String(v))}>
        {/* M.3.CHA.3: la búsqueda va en la fila de las pestañas, a la derecha. */}
        <div className="flex flex-wrap items-end justify-between gap-2">
        <TabsList>
          {visibles.map((h) => (
            <TabsTrigger key={h} value={h}>
              {ETIQUETA[h]}
            </TabsTrigger>
          ))}
          {verExternos && <TabsTrigger value="EXTERNOS">Documentos · Sesiones · Pizarra</TabsTrigger>}
          <TabsTrigger value="MATERIALES">Materiales</TabsTrigger>
        </TabsList>
        <BuscarEspacio
          espacioId={id}
          onIr={(h) => {
            // Un resultado de equipo vive en la pestaña Equipos; los demás, en Chat o Foro.
            setPestana(h.equipoId && visibles.includes("EQUIPOS") ? "EQUIPOS" : h.donde)
            setTimeout(() => {
              document
                .getElementById(`participacion-${h.participacion.id}`)
                ?.scrollIntoView({ behavior: "smooth", block: "center" })
            }, 150)
          }}
        />
        </div>
        {visibles.includes("CHAT") && (
          <TabsContent value="CHAT" className="space-y-3 pt-3">
            <EncabezadoHerramienta herramienta="Chat" detalle={detalle} />
            <ChatEspacio detalle={detalle} puedeEscribir={detalle.puedeEscribir && herramientas.includes("CHAT")} />
          </TabsContent>
        )}
        {visibles.includes("FORO") && (
          <TabsContent value="FORO" className="space-y-3 pt-3">
            <EncabezadoHerramienta herramienta="Foro" detalle={detalle} />
            <ForoEspacio detalle={detalle} puedeEscribir={detalle.puedeEscribir && herramientas.includes("FORO")} />
          </TabsContent>
        )}
        {visibles.includes("EQUIPOS") && (
          <TabsContent value="EQUIPOS" className="pt-3">
            <EquiposEspacio detalle={detalle} />
          </TabsContent>
        )}
        {visibles.includes("ENCUESTAS") && (
          <TabsContent value="ENCUESTAS" className="pt-3">
            <EncuestasEspacio detalle={detalle} />
          </TabsContent>
        )}
        {verExternos && (
          <TabsContent value="EXTERNOS" className="pt-3">
            <ExternosEspacio detalle={detalle} />
          </TabsContent>
        )}
        <TabsContent value="MATERIALES" className="pt-3">
          <MaterialesEspacio espacioId={id} />
        </TabsContent>
      </Tabs>
      {verHerramientas && (
        <HerramientasDialog actividadId={espacio.actividadId} onClose={() => setVerHerramientas(false)} />
      )}
      </TableScreenBody>
    </TableScreen>
  )
}

export function EspacioDetallePage() {
  const { id } = route.useParams()
  return (
    <NoticeProvider>
      <Contenido key={id} id={Number(id)} />
    </NoticeProvider>
  )
}
