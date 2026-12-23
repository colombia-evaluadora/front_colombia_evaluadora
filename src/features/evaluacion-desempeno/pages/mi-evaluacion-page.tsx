import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { abrirNotificacionElectronica } from "@/features/evaluacion-desempeno/api/mutations/mi-evaluacion"
import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { useMiEvaluacionQuery } from "@/features/evaluacion-desempeno/api/query/use-mi-evaluacion-query"
import type { PestanaFichaUrl } from "@/features/evaluacion-desempeno/api/schema"
import type { MiEvaluacion, PestanaFicha } from "@/features/evaluacion-desempeno/api/types"
import { EstadoEvaluacionBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { AvisoPestana } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { DialogDetalleRecurso } from "@/features/evaluacion-desempeno/components/recursos/dialog-detalle-recurso"
import { PESTANAS_FICHA, pestanaDeUrl } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { plazoEtapa } from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { TEXTO_PLAZO_RECURSO } from "@/features/evaluacion-desempeno/lib/mi-evaluacion"
import { desempenoMiEvaluacionRoute } from "@/router"

/**
 * Mi evaluación (D.6; informe, Sección 15): la opción personal de todo funcionario evaluable. Es la misma ficha de
 * Evaluaciones vista con la función evaluado (`GET /mi-evaluacion`), con sus pestañas (Resumen, Compromisos, Evidencias,
 * Seguimientos, Valoración, Plan de desarrollo y Evaluaciones anteriores, nunca «Notificación y recursos») y sus
 * acciones. Solo la propia; sin evaluación en curso, el estado vacío (D.6.MIE.6).
 */
export function MiEvaluacionPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <MiEvaluacionContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function MiEvaluacionContent() {
  const q = useMiEvaluacionQuery()
  const queryClient = useQueryClient()
  // Entrar a Mi evaluación abre la notificación electrónica pendiente (el enlace del correo lleva aquí): el back la
  // marca abierta y la evaluación queda Notificada. Solo si cambió algo se recargan los datos.
  useEffect(() => {
    abrirNotificacionElectronica()
      .then((r) => {
        if (r?.abierta === "S") void queryClient.invalidateQueries({ queryKey: desempenoKeys.all })
      })
      .catch(() => undefined)
  }, [queryClient])
  if (q.data) return <Vista mi={q.data} />
  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Mi evaluación</TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        {q.isError ? (
          <ErrorNoticeBanner error={q.error} />
        ) : q.isPending ? (
          <Skeleton className="h-96 w-full" />
        ) : (
          <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-border p-8 text-sm text-muted-foreground">
            No tiene una evaluación de desempeño en curso.
          </div>
        )}
      </TableScreenBody>
    </>
  )
}

/** Aviso del estado de la evaluación, sobre las pestañas (D.6.MIE.1 y 2). */
function avisoEstado(mi: MiEvaluacion, tipoRecurso: (codigo: string) => string, decision: (codigo: string) => string): string | null {
  const { ficha } = mi
  // Fase 5: el recurso resuelto se avisa sin calificaciones (las ve en el detalle del recurso y en la valoración).
  const resuelto = mi.recursoResuelto
    ? `Su recurso de ${tipoRecurso(mi.recursoResuelto.tipo).toLowerCase()} se resolvió el ${fecha(mi.recursoResuelto.resuelto)} con la decisión «${decision(mi.recursoResuelto.decision)}». `
    : ""
  switch (ficha.estado) {
    case "EN_SEGUIMIENTO":
      return ficha.etapaActual
        ? `Etapa actual: ${ficha.etapaActual.nombre}, ${plazoEtapa({ hasta: ficha.etapaActual.hasta, estado: ficha.estado, hoy: ficha.hoy })}.`
        : null
    case "VALORADA":
      return "Su valoración final está registrada. La verá cuando la evaluación esté notificada."
    case "NOTIFICADA":
      if (mi.recursoHasta && ficha.hoy > mi.recursoHasta) {
        return `${resuelto}Su evaluación fue notificada el ${fecha(mi.notificadaEl)}. El plazo para presentar recurso venció el ${fecha(mi.recursoHasta)}.`
      }
      return `${resuelto}Su evaluación fue notificada el ${fecha(mi.notificadaEl)}. Puede presentar recurso hasta el ${fecha(mi.recursoHasta)}.`
    case "EN_RECURSO":
      return mi.recursoPresentado
        ? `Presentó un recurso de ${tipoRecurso(mi.recursoPresentado.tipo).toLowerCase()} el ${fecha(mi.recursoPresentado.presentado)}. ${TEXTO_PLAZO_RECURSO.slice(0, -1)} (hasta el ${fecha(mi.recursoPresentado.resolverHasta)}).`
        : "Su evaluación tiene un recurso por resolver."
    case "EN_FIRME":
      return `Su evaluación está en firme desde el ${fecha(mi.enFirmeDesde)}.`
    default:
      return null
  }
}

function Vista({ mi }: { mi: MiEvaluacion }) {
  const search = desempenoMiEvaluacionRoute.useSearch()
  const navigate = desempenoMiEvaluacionRoute.useNavigate()
  const tiposRecurso = useLista("ED_TIPO_RECURSO")
  const decisiones = useLista("ED_DECISION_RECURSO")
  // El evaluado ve el recurso resuelto en el mismo modal de Recursos, sin salir de Mi evaluación.
  const [verRecurso, setVerRecurso] = useState(false)
  const { ficha } = mi
  const pestana = pestanaDeUrl(search.pestana, ficha.pestanas)
  const { Componente } = PESTANAS_FICHA[pestana]
  const aviso = avisoEstado(mi, tiposRecurso.etiqueta, decisiones.etiqueta)
  const recursoResuelto = mi.recursoResuelto

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>
          <span className="flex flex-wrap items-center gap-3">
            Mi evaluación · Ciclo {ficha.ciclo}
            <EstadoEvaluacionBadge estado={ficha.estado} />
          </span>
        </TableScreenTitle>
        {aviso ? (
          <div className="px-(--screen-spacing) pt-4">
            <AvisoPestana>
              {aviso}
              {recursoResuelto ? (
                <>
                  {" "}
                  <Button
                    variant="link"
                    className="h-auto p-0 align-baseline"
                    onClick={() => setVerRecurso(true)}
                  >
                    Ver el recurso
                  </Button>
                </>
              ) : null}
            </AvisoPestana>
          </div>
        ) : null}
        <TableScreenTabs>
          <Tabs
            value={pestana}
            onValueChange={(v) => navigate({ search: { pestana: PESTANAS_FICHA[v as PestanaFicha].url as PestanaFichaUrl }, replace: true })}
          >
            <TabsList className="border-b-0" aria-label="Secciones de mi evaluación">
              {ficha.pestanas.map((p) => (
                <TabsTrigger key={p} value={p}>
                  {PESTANAS_FICHA[p].etiqueta}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </TableScreenTabs>
        <NoticeOutlet className="mx-(--screen-spacing) mt-4" />
      </TableScreenHeader>
      <TableScreenBody>
        <Componente key={pestana} ficha={ficha} />
      </TableScreenBody>
      {verRecurso && recursoResuelto ? <DialogDetalleRecurso id={recursoResuelto.id} onClose={() => setVerRecurso(false)} /> : null}
    </>
  )
}
