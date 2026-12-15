import { Button } from "@/components/ui/button"
import { FileDownloadOutlinedIcon, FileTextIcon } from "@/components/ui/icons"
import type { ConvocatoriaPublica, ResultadosPublicos } from "@/features/publico/convocatoria/api/convocatoria"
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

export function ResultadosPublicados({ resultados, estado }: { resultados: ResultadosPublicos; estado: ConvocatoriaPublica["estado"] }) {
  const definitivos = estado === "DEFINITIVOS"
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 divide-x rounded-lg border sm:grid-cols-4">
        <Cifra etiqueta="Habilitados" valor={formatoNumero(resultados.habilitados)} />
        <Cifra etiqueta="Votos aceptados" valor={formatoNumero(resultados.votosAceptados)} />
        <Cifra etiqueta="Participación" valor={formatoPorcentaje(resultados.participacion)} />
        <Cifra etiqueta="Abstención" valor={formatoNumero(resultados.abstencion)} />
      </div>
      <ul className="flex flex-col gap-4">
        {resultados.porCandidatura.map((c) => (
          <Barra key={c.nombre} {...c} />
        ))}
        <Barra nombre="Voto en blanco" {...resultados.enBlanco} gris />
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <FileTextIcon className="text-muted-foreground size-5" aria-hidden />
          {definitivos ? "Acta definitiva" : resultados.acta.nombre} v{resultados.acta.version}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {resultados.reclamacionesHasta && (
            <span className="text-muted-foreground text-sm">Reclamaciones hasta el {formatoFecha(resultados.reclamacionesHasta)}</span>
          )}
          <Button variant="outline" color="neutral" render={<a href={resultados.acta.url} target="_blank" rel="noreferrer" />}>
            <FileDownloadOutlinedIcon aria-hidden />
            Descargar
          </Button>
        </div>
      </div>
      {definitivos && resultados.elegidos && resultados.elegidos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Personas elegidas</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {resultados.elegidos.map((e) => (
              <li key={`${e.cargo}-${e.nombre}`}>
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
