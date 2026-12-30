import type { DecisionProceso, RecursoProceso } from "@/features/portal/seguimiento/procesos/api/types"
import { ArchivoDelProceso } from "@/features/portal/seguimiento/procesos/components/archivo-proceso"
import { ConfirmarRecibido } from "@/features/portal/seguimiento/procesos/components/confirmar-recibido"
import { TablaSanciones } from "@/features/portal/seguimiento/procesos/components/tabla-sanciones"
import { textoCargosProbados, textoRecursos } from "@/features/portal/seguimiento/procesos/utils/procesos"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

export function BloqueDecision({ decision, matriculaId }: { decision: DecisionProceso; matriculaId: number }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {decision.notificadaEl
            ? `Decisión · Notificada el ${fechaOGuion(decision.notificadaEl)}`
            : `Decisión del ${fechaOGuion(decision.decididaEl ?? decision.fecha)}`}
        </h3>
        <ConfirmarRecibido
          matriculaId={matriculaId}
          recibo={decision}
          titulo="Confirmar recibido de la decisión"
          efecto="Al confirmar, queda notificada la decisión y desde hoy corre el plazo para presentar recursos. Esta acción no se puede deshacer."
        />
      </div>
      <p className="text-sm">
        {[decision.instancia, fechaOGuion(decision.fecha), textoCargosProbados(decision.cargosProbados)]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">
        <span className="font-medium">Motivación: </span>
        {decision.motivacion}
      </p>
      {decision.sanciones.length > 0 ? <TablaSanciones sanciones={decision.sanciones} /> : null}
      {decision.acto ? (
        <div className="flex flex-wrap items-center gap-1 text-sm">
          Acto: <ArchivoDelProceso archivo={decision.acto} />
        </div>
      ) : null}
      {decision.plazoRecursosDias != null ? (
        <p className="text-sm">
          <span className="font-medium">Recursos: </span>
          {textoRecursos(decision.instancia, decision.plazoRecursosDias)}
          {decision.limiteRecursos ? ` Último día para recurrir: ${fechaOGuion(decision.limiteRecursos)}.` : ""}
        </p>
      ) : null}
    </div>
  )
}

export function BloqueRecurso({ recurso, matriculaId }: { recurso: RecursoProceso; matriculaId: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {recurso.tipo} · presentado el {fechaOGuion(recurso.fechaPresentacion)}
        </h3>
        {recurso.resueltoEl ? (
          <ConfirmarRecibido
            matriculaId={matriculaId}
            recibo={recurso}
            titulo="Confirmar recibido de la resolución"
            efecto="Confirma que recibió la resolución del recurso. Esta acción no se puede deshacer."
          />
        ) : (
          <span className="text-sm text-muted-foreground">Sin resolver</span>
        )}
      </div>
      {recurso.resueltoEl ? (
        <>
          <p className="text-sm">
            {[recurso.instancia, fechaOGuion(recurso.resueltoEl), recurso.resultado].filter(Boolean).join(" · ")}
          </p>
          <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">
            <span className="font-medium">Motivación: </span>
            {recurso.motivacion}
          </p>
          {recurso.acto ? (
            <div className="flex flex-wrap items-center gap-1 text-sm">
              Acto: <ArchivoDelProceso archivo={recurso.acto} />
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
