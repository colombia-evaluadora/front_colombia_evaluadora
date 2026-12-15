import { Button } from "@/components/ui/button"
import { FileDownloadOutlinedIcon, FileTextIcon } from "@/components/ui/icons"
import type { ResultadosPublicos } from "@/features/publico/convocatoria/api/convocatoria"
import { Cifra } from "@/features/publico/convocatoria/components/cifra"
import { formatoFecha, formatoNumero, formatoPorcentaje, formatoVotos } from "@/features/publico/convocatoria/lib/formato"
import { cn } from "@/lib/utils"

function Barra({ nombre, votos, porcentaje, gris }: { nombre: string; votos: number; porcentaje: number; gris?: boolean }) {
  return (
    <li className="flex flex-col gap-1">
      <div className="flex justify-between gap-3 text-sm">
        <span className="font-medium">{nombre}</span>
        <span className="text-muted-foreground tabular-nums">{formatoVotos(votos, porcentaje)}</span>
      </div>
      <div className="bg-muted h-2.5 overflow-hidden rounded-full" aria-hidden>
        <div className={cn("h-full rounded-full", gris ? "bg-muted-foreground/50" : "bg-primary")} style={{ width: `${Math.min(porcentaje, 100)}%` }} />
      </div>
    </li>
  )
}

export function ResultadosPublicados({ resultados }: { resultados: ResultadosPublicos }) {
  const { conteo, acta, elegidos, reclamacionesHasta } = resultados
  return (
    <div className="flex flex-col gap-6">
      {conteo && (
        <>
          <div className="grid grid-cols-2 divide-x rounded-lg border sm:grid-cols-4">
            <Cifra etiqueta="Habilitados" valor={formatoNumero(conteo.habilitados)} />
            <Cifra etiqueta="Votos aceptados" valor={formatoNumero(conteo.votosAceptados)} />
            <Cifra etiqueta="Participación" valor={formatoPorcentaje(conteo.participacion)} />
            <Cifra etiqueta="Abstención" valor={formatoNumero(conteo.abstencion)} />
          </div>
          <ul className="flex flex-col gap-4">
            {conteo.porCandidatura.map((c, i) => (
              <Barra key={`${i}-${c.nombre}`} {...c} />
            ))}
            <Barra {...conteo.enBlanco} gris />
          </ul>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <FileTextIcon className="text-muted-foreground size-5" aria-hidden />
          {acta.definitiva ? "Acta definitiva" : conteo ? "Acta de escrutinio" : "Acta de selección"} v{acta.version}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {reclamacionesHasta && (
            <span className="text-muted-foreground text-sm">Reclamaciones hasta el {formatoFecha(reclamacionesHasta)}</span>
          )}
          <Button variant="outline" color="neutral" render={<a href={acta.url} target="_blank" rel="noreferrer" />}>
            <FileDownloadOutlinedIcon aria-hidden />
            Descargar
          </Button>
        </div>
      </div>
      {elegidos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">{acta.definitiva ? "Personas elegidas" : "Personas propuestas como elegidas"}</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {elegidos.map((e, i) => (
              <li key={`${i}-${e.nombre}`}>
                <span className="font-medium">{e.nombre}</span>
                <span className="text-muted-foreground"> · {e.cargo === "TITULAR" ? "Titular" : "Suplente"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
