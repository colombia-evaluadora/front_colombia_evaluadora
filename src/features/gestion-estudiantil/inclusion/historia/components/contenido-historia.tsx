import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { paths } from "@/config/paths"

import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { HistoriaContenido } from "@/features/gestion-estudiantil/inclusion/historia/api/types"
import type { EstadoPiar } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { EnlaceArchivo, Vacio } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"
import { COLOR_ESTADO } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"

const datos = (...partes: (string | number | null | undefined)[]) => partes.filter(Boolean).join(" · ")
const fecha = (f: string | null) => (f ? formatFecha(f) : null)
const version = (v: string | number | null) => (v != null ? `Versión ${v}` : null)

function Seccion<T>({ titulo, filas, vacio, children }: { titulo: string; filas: T[]; vacio: string; children: (fila: T) => ReactNode }) {
  return (
    <section className="grid gap-3 text-sm">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {filas.length ? (
        <ul className="grid gap-2">{filas.map((f) => <li key={JSON.stringify(f)} className="grid gap-0.5">{children(f)}</li>)}</ul>
      ) : (
        <Vacio>{vacio}</Vacio>
      )}
    </section>
  )
}

/** Sin id: el archivo es de otro establecimiento y no se puede abrir desde aquí. */
function Archivo({ id, nombre }: { id: number | null; nombre: string }) {
  return id != null ? <EnlaceArchivo archivo={{ id, nombre }} /> : <span>{nombre}</span>
}

export function ContenidoHistoria({ contenido }: { contenido: HistoriaContenido }) {
  const certificado = contenido.certificado_medico
  return (
    <>
      <Seccion titulo="PIAR por período académico" filas={contenido.piares ?? []} vacio="Sin PIAR.">
        {(p) => (
          <span className="flex flex-wrap items-center gap-2">
            {p.consultable === false ? (
              <span>{p.periodo_academico ?? "PIAR"}</span>
            ) : (
              <Link className="text-primary hover:underline" to={paths.app.piarFicha.getHref(p.id)}>
                {p.periodo_academico ?? "PIAR"}
              </Link>
            )}
            <Badge variant="soft" color={COLOR_ESTADO[p.estado_codigo as EstadoPiar] ?? "muted"}>
              <span>{p.estado_nombre}</span>
            </Badge>
            {version(p.version)}
          </span>
        )}
      </Seccion>
      <Seccion titulo="Actas de acuerdo" filas={contenido.actas ?? []} vacio="Sin actas.">
        {(a) => (
          <>
            <span>{datos(a.tipo === "ACTUALIZACION" ? "Actualización del acuerdo" : "Acta de acuerdo", version(a.version), fecha(a.fecha))}</span>
            {a.fk_tarchivo != null && <span><EnlaceArchivo archivo={{ id: a.fk_tarchivo, nombre: a.archivo_nombre ?? "Documento firmado" }} /></span>}
          </>
        )}
      </Seccion>
      <Seccion titulo="Seguimientos de los ajustes" filas={contenido.seguimientos ?? []} vacio="Sin seguimientos.">
        {(s) => (
          <>
            <span className="[overflow-wrap:anywhere]">{s.ajuste ?? "Ajuste"}</span>
            <span className="text-muted-foreground">{datos(s.periodo, fecha(s.fecha), s.decision && `Decisión: ${s.decision}`)}</span>
          </>
        )}
      </Seccion>
      <Seccion titulo="Informe anual" filas={contenido.informes_anuales ?? []} vacio="Sin informe anual.">
        {(i) => (
          <>
            <strong className="font-medium">{datos(i.periodo_academico, i.tipo)}</strong>
            <p className="whitespace-pre-line [overflow-wrap:anywhere]">{i.texto ?? "—"}</p>
          </>
        )}
      </Seccion>
      <Seccion titulo="Informes de profesionales" filas={contenido.informes_profesionales ?? []} vacio="Sin informes.">
        {(i) => (
          <span className="flex flex-wrap items-center gap-2">
            <Archivo id={i.fk_tarchivo} nombre={i.nombre} />
            <span className="text-muted-foreground">{fecha(i.fecha)}</span>
          </span>
        )}
      </Seccion>
      <Seccion titulo="Certificado médico" filas={certificado ? [certificado] : []} vacio="Sin certificado médico.">
        {(c) => (
          <span className="flex flex-wrap items-center gap-2">
            <Archivo id={c.fk_tarchivo} nombre={c.nombre} />
            <span className="text-muted-foreground">{fecha(c.fecha)}</span>
          </span>
        )}
      </Seccion>
      <Seccion titulo="Copias entregadas" filas={contenido.copias ?? []} vacio="Sin copias entregadas.">
        {(c) => <span>{datos(c.firmante, c.calidad, fecha(c.fecha), c.medio)}</span>}
      </Seccion>
    </>
  )
}
