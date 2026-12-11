import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { CopyIcon, FloppyDiskIcon, PaperPlaneTiltIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"

import { useGuardarPreliminar, type CompetenciaEscrita } from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import { useEvidenciasQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { usePreliminarQuery } from "@/features/evaluacion-desempeno/api/query/use-valoracion-query"
import type { FichaEvaluacion, ValoracionPreliminar } from "@/features/evaluacion-desempeno/api/types"
import { AvisoPestana, BotonConMotivo } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { DialogEnviarPreliminar, DialogUsarComoBase } from "@/features/evaluacion-desempeno/components/ficha/dialogos-valoracion"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { TablaCompetenciasEditable, TablaCompetenciasLectura } from "@/features/evaluacion-desempeno/components/ficha/tabla-competencias"
import { useFormCompetencias, type ValoresCompetencias } from "@/features/evaluacion-desempeno/hooks/use-form-competencias"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

/**
 * Valoración preliminar (D.2.FIC.20 a 20d; informe, Regla 37). El apoyo del evaluador la escribe como insumo: puntaje
 * sugerido y sustento por competencia, sin promedios ni nivel; la guarda y la envía. El evaluador ve solo lo enviado,
 * en solo lectura, y puede usarlo como base de su borrador. No aplica a rectores (el back no manda la pestaña).
 */
export function ValoracionPreliminarTab({ ficha }: PestanaFichaProps) {
  const q = usePreliminarQuery(ficha.id)
  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (!q.data) return <Skeleton className="h-96 w-full" />
  return ficha.funcion === "APOYO" ? (
    // Se vuelve a montar cuando cambia lo guardado.
    <PreliminarApoyo key={JSON.stringify(q.data.competencias)} ficha={ficha} preliminar={q.data} />
  ) : (
    <PreliminarEvaluador preliminar={q.data} />
  )
}

const valoresDe = (p: ValoracionPreliminar): ValoresCompetencias => ({
  competencias: p.competencias.map((c) => ({
    competenciaId: c.id,
    puntaje: c.puntajeSugerido == null ? "" : String(c.puntajeSugerido),
    sustento: c.sustento,
    evidencias: c.evidencias.map((x) => x.id),
  })),
  observaciones: "",
})

function EstadoPreliminar({ p }: { p: ValoracionPreliminar }) {
  if (p.estado === "ENVIADA") {
    return (
      <Badge variant="soft" color="success">
        {`Enviada el ${fecha(p.enviadaEl)}`}
      </Badge>
    )
  }
  return (
    <Badge variant="soft" color="info">
      {p.cambiosSinEnviar ? `Valoración preliminar: borrador (enviada el ${fecha(p.enviadaEl)})` : "Valoración preliminar: borrador"}
    </Badge>
  )
}

/** El apoyo escribe su preliminar (D.2.FIC.20) y la envía al evaluador (D.2.FIC.20d). */
function PreliminarApoyo({ ficha, preliminar }: { ficha: FichaEvaluacion; preliminar: ValoracionPreliminar }) {
  const { notify } = useNotify()
  const evidencias = useEvidenciasQuery(ficha.id)
  const guardar = useGuardarPreliminar()
  const [enviar, setEnviar] = useState<{ competencias: CompetenciaEscrita[] | null } | null>(null)
  const inicial = valoresDe(preliminar)
  const evaluador = ficha.evaluador?.nombre ?? "El evaluador"

  const formulario = useFormCompetencias(inicial, "El puntaje sugerido", (valores, modo) => {
    const cambiado = JSON.stringify(valores) !== JSON.stringify(inicial)
    if (modo === "completo") return setEnviar({ competencias: cambiado ? valores.competencias : null })
    guardar.mutate(
      { evaluacionId: ficha.id, competencias: valores.competencias },
      {
        onSuccess: () => notify("Borrador de la valoración preliminar guardado. El evaluador no lo ve hasta que lo envíe.", { variant: "success" }),
        onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
      },
    )
  })
  const { form, cambios } = formulario
  // Sin cambios y ya enviada, no hay nada nuevo que enviar.
  const nadaQueEnviar = !cambios && preliminar.estado === "ENVIADA"

  return (
    <div className="flex flex-col gap-4">
      <AvisoPestana>Insumo para el evaluador: no es una calificación y el evaluado no la ve.</AvisoPestana>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {preliminar.estado ? <EstadoPreliminar p={preliminar} /> : null}
        {preliminar.puedeEditar ? (
          <>
            <BotonConMotivo
              variant="outline"
              color="neutral"
              icono={<FloppyDiskIcon data-icon="inline-start" />}
              disabled={!cambios}
              pendiente={guardar.isPending}
              onClick={() => formulario.enviar("borrador")}
            >
              Guardar borrador
            </BotonConMotivo>
            <BotonConMotivo
              icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
              disabled={!preliminar.puedeEnviar || nadaQueEnviar || guardar.isPending}
              motivo={nadaQueEnviar ? "Ya se envió; corríjala para volver a enviarla." : null}
              onClick={() => formulario.enviar("completo")}
            >
              Enviar al evaluador
            </BotonConMotivo>
          </>
        ) : null}
      </div>
      {preliminar.puedeEditar ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            formulario.enviar("borrador")
          }}
        >
          <TablaCompetenciasEditable
            form={form}
            competencias={preliminar.competencias}
            evidencias={(evidencias.data ?? []).map((x) => ({ id: x.id, descripcion: x.descripcion }))}
            etiquetas={{ puntaje: "Puntaje sugerido (1 a 100)", sustento: "Sustento (20 a 1000 caracteres)", evidencias: "Evidencias asociadas" }}
          />
        </form>
      ) : (
        <>
          <AvisoPestana>Ya se registró la valoración final: la valoración preliminar no se corrige.</AvisoPestana>
          <TablaCompetenciasLectura
            filas={preliminar.competencias.map((c) => ({ ...c, puntaje: c.puntajeSugerido }))}
            etiquetaPuntaje="Puntaje sugerido"
            storageKey="desempeno-preliminar-column-visibility"
          />
        </>
      )}
      {enviar ? (
        <DialogEnviarPreliminar
          evaluacionId={ficha.id}
          evaluado={ficha.evaluado.nombre}
          evaluador={evaluador}
          competencias={enviar.competencias}
          onClose={() => setEnviar(null)}
          onHecho={() => {
            setEnviar(null)
            notify(`Valoración preliminar enviada. ${evaluador} recibe un aviso, sin puntajes.`, { variant: "success" })
          }}
        />
      ) : null}
    </div>
  )
}

/** El evaluador la ve en solo lectura (D.2.FIC.20a) o el estado vacío (D.2.FIC.20b), y puede usarla como base (20c). */
function PreliminarEvaluador({ preliminar }: { preliminar: ValoracionPreliminar }) {
  const navigate = useNavigate()
  const [usar, setUsar] = useState(false)
  if (!preliminar.estado) {
    return (
      <div className="rounded-md border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
        El apoyo aún no ha enviado una valoración preliminar.
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Badge variant="soft" color="success">
            Enviada
          </Badge>
          {`${preliminar.autor} · ${fecha(preliminar.enviadaEl)}`}
        </span>
        <BotonConMotivo icono={<CopyIcon data-icon="inline-start" />} disabled={!preliminar.puedeUsarComoBase} motivo={preliminar.motivoNoUsa} onClick={() => setUsar(true)}>
          Usar como base
        </BotonConMotivo>
      </div>
      <TablaCompetenciasLectura
        filas={preliminar.competencias.map((c) => ({ ...c, puntaje: c.puntajeSugerido }))}
        etiquetaPuntaje="Puntaje sugerido"
        storageKey="desempeno-preliminar-column-visibility"
      />
      {usar && preliminar.valoracionDestinoId ? (
        <DialogUsarComoBase
          valoracionId={preliminar.valoracionDestinoId}
          autor={preliminar.autor ?? "el apoyo"}
          onClose={() => setUsar(false)}
          onHecho={() => {
            setUsar(false)
            // El aviso con «Deshacer» queda en la pestaña Valoración (D.2.FIC.5a-bis).
            void navigate({ to: ".", search: { pestana: "valoracion" }, replace: true })
          }}
        />
      ) : null}
    </div>
  )
}
