import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { useAgendaActividadQuery } from "@/features/portal/academico/api/query/use-agenda-queries"
import type { ContextoAcademico, DetalleActividad } from "@/features/portal/academico/api/types"
import { RecursoEnlace } from "@/features/portal/academico/agenda/components/recurso-enlace"
import { fechaCompleta, formatoNota } from "@/features/portal/academico/utils/fechas"

interface Props {
  matriculaId: number
  actividadId: number | undefined
  contexto: ContextoAcademico
  onCerrar: () => void
}

/** Modal de una actividad de la agenda: sus datos, recursos y, si ya lo hay, su resultado. */
export function DialogActividad({ matriculaId, actividadId, contexto, onCerrar }: Props) {
  const { data, isPending, error } = useAgendaActividadQuery(matriculaId, actividadId)
  return (
    <Dialog open={actividadId != null} onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{data?.titulo ?? "Actividad"}</DialogTitle>
        </DialogHeader>
        {isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : error ? (
          <p role="alert" className="text-sm">{getErrorMessage(error)}</p>
        ) : data ? (
          <Contenido actividad={data} contexto={contexto} />
        ) : (
          <p className="text-muted-foreground text-sm">No se encontró la actividad.</p>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Contenido({ actividad: a, contexto }: { actividad: DetalleActividad; contexto: ContextoAcademico }) {
  const fecha =
    a.fechaInicio === a.fechaCierre
      ? fechaCompleta(a.fechaCierre)
      : `${fechaCompleta(a.fechaInicio)} al ${fechaCompleta(a.fechaCierre)}`
  const datos: DatoFicha[] = [
    {
      etiqueta: a.formativo ? "Dimensión" : "Asignatura",
      valor: (
        <Badge variant="soft" color="neutral">
          {a.asignatura}
        </Badge>
      ),
    },
    { etiqueta: "Fecha", valor: fecha },
    ...(a.descripcion ? [{ etiqueta: "Descripción", valor: a.descripcion, ancho: true }] : []),
    ...(a.recursos.length > 0
      ? [
          {
            etiqueta: "Recursos",
            ancho: true,
            valor: (
              <div className="flex flex-col items-start gap-1">
                {a.recursos.map((r) => (
                  <RecursoEnlace key={`${r.archivoId ?? r.url}`} nombre={r.nombre} archivoId={r.archivoId} url={r.url} />
                ))}
              </div>
            ),
          },
        ]
      : []),
  ]
  return (
    <div className="flex flex-col gap-4">
      <FichaDatos datos={datos} />
      <ResultadoActividadSeccion actividad={a} decimales={contexto.decimales} />
    </div>
  )
}

function ResultadoActividadSeccion({ actividad: a, decimales }: { actividad: DetalleActividad; decimales: number }) {
  const r = a.resultado
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">Resultado</h3>
      {!r ? (
        <p className="text-muted-foreground text-sm">Aún no tiene resultado registrado.</p>
      ) : a.formativo ? (
        <>
          <p className="text-sm">
            {r.registradoAt ? `Registrado el ${fechaCompleta(r.registradoAt)}` : "Registrado"}
            {r.momento ? ` · Momento del registro: ${r.momento}` : ""}
          </p>
          {r.evidencias.length > 0 && (
            <div className="flex flex-col items-start gap-1">
              <span className="text-sm font-semibold">Evidencias</span>
              {r.evidencias.map((e) => (
                <RecursoEnlace key={e.archivoId} nombre={e.nombre} archivoId={e.archivoId} />
              ))}
            </div>
          )}
          {r.enlace && <RecursoEnlace nombre={r.enlace} url={r.enlace} />}
        </>
      ) : (
        <FichaDatos
          datos={[
            {
              etiqueta: "Nota",
              valor: (
                <span className="tabular-nums">
                  {r.notaOriginal != null ? `${formatoNota(r.notaOriginal, decimales)} / ` : ""}
                  {formatoNota(r.nota, decimales)}
                </span>
              ),
            },
            { etiqueta: "Valoración", valor: r.valoracion ?? "" },
          ]}
        />
      )}
    </section>
  )
}
