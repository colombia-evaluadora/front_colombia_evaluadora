import { Button } from "@/components/ui/button"
import { FileDownloadOutlinedIcon, FileTextIcon } from "@/components/ui/icons"
import type { ResultadosPublicos } from "@/features/publico/convocatoria/api/convocatoria"
import { Cifra } from "@/features/publico/convocatoria/components/cifra"
import { formatoFecha, formatoNumero, formatoPorcentaje, formatoVotos } from "@/features/publico/convocatoria/lib/formato"
import { cn } from "@/lib/utils"

function Barra({ nombre, votos, porcentaje, gris }: { nombre: string; votos: number; porcentaje: number; gris?: boolean }) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[8rem_minmax(0,22rem)_auto] sm:justify-start">
      <span className="min-w-0 break-words">{nombre}</span>
      <span className="tabular-nums sm:order-last">{formatoVotos(votos, porcentaje)}</span>
      <div className="bg-muted col-span-2 h-2 overflow-hidden rounded-full sm:col-span-1" aria-hidden>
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
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Cifra etiqueta="Habilitados" valor={formatoNumero(conteo.habilitados)} />
            <Cifra etiqueta="Votos aceptados" valor={formatoNumero(conteo.votosAceptados)} />
            <Cifra etiqueta="Participación" valor={formatoPorcentaje(conteo.participacion)} />
            <Cifra etiqueta="Abstención" valor={formatoNumero(conteo.abstencion)} />
          </div>
          <ul className="flex flex-col gap-2">
            {conteo.porCandidatura.map((c, i) => (
              <Barra key={`${i}-${c.nombre}`} {...c} />
            ))}
            <Barra {...conteo.enBlanco} gris />
          </ul>
        </>
      )}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="flex items-center gap-2">
          <FileTextIcon className="size-4" aria-hidden />
          {acta.definitiva ? "Acta definitiva" : conteo ? "Acta de escrutinio" : "Acta de selección"} v{acta.version}
        </span>
        <Button variant="outline" color="neutral" render={<a href={acta.url} target="_blank" rel="noreferrer" />}>
          <FileDownloadOutlinedIcon aria-hidden />
          Descargar
        </Button>
        {reclamacionesHasta && (
          <span className="text-muted-foreground">Reclamaciones hasta el {formatoFecha(reclamacionesHasta)}</span>
        )}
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
