import { useMemo, useState } from "react"
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, PencilIcon, PrinterIcon } from "@/components/ui/icons"
import { LoadingLabel } from "@/components/offline/loading-label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NoticeProvider } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { formatPersonShort } from "@/features/academic-management/commons/utils/persona"

import { UnidadActividadesTab } from "@/features/planeador/components/unidades/unidad-actividades-tab"
import { UnidadRubricasTab } from "@/features/planeador/components/unidades/unidad-rubricas-tab"
import { UnidadReporteView } from "@/features/planeador/components/unidades/unidad-reporte-view"
import { ROTULO_UNIDAD_FALLBACK } from "@/features/planeador/lib/unidad-instrumento-label"
import { esAjena } from "@/features/planeador/lib/docente-dueno"
import { formaCalculoConRotulo, metodoCalculoInfo } from "@/features/planeador/lib/metodo-calculo-info"
import { deArticuloRotulo, pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { useRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"
import { metodoDeOpcion } from "@/features/planeador/components/forms/form-unidad-info-general"
import { ROTULO_ACTIVIDAD_FALLBACK } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { useUnidadDetalleQuery } from "@/features/planeador/api/query/use-unidades-query"
import { useUnidadReferenteQuery } from "@/features/planeador/api/query/use-unidad-referente-query"
import { useUnidadOpcionesCalculoQuery } from "@/features/planeador/api/query/use-unidad-opciones-query"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { PlaneadorSoloLecturaScope } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"

type DetalleTab = "general" | "rubricas" | "actividades"

const PANEL = "min-w-0 rounded-lg border bg-background p-4"

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Detalle de una unidad en página propia (A.2.UNI.INF.2 propietario / INF.3 colaborador). */
export function PlaneadorUnidadDetallePage() {
  return (
    <NoticeProvider>
      <PlaneadorUnidadDetalleContent />
    </NoticeProvider>
  )
}

function PlaneadorUnidadDetalleContent() {
  const navigate = useNavigate()
  const { unidadId } = useParams({ strict: false }) as { unidadId?: string }
  const { instrumento } = useSearch({ strict: false }) as { instrumento?: string }
  const scope = usePlaneadorDocenteScope()
  const [tab, setTab] = useState<DetalleTab>("general")
  const [imprimiendo, setImprimiendo] = useState(false)
  const { data: unidad, isPending, isError, error } = useUnidadDetalleQuery(unidadId ? Number(unidadId) : undefined)
  const { data: referente } = useUnidadReferenteQuery(unidad?.id)
  const rotulo = useRotuloUnidad(unidad, instrumento) || ROTULO_UNIDAD_FALLBACK
  const esFormativo = referente?.esFormativo ?? false
  const rotuloActividad = unidad?.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK
  const actividadesPlural = pluralizarRotulo(rotuloActividad.toLowerCase())
  const rotuloPlural = capitalizar(pluralizarRotulo(rotulo.toLowerCase()))
  // Rúbricas no existe en formativo: una pestaña activa que desaparece cae a la general sin efectos.
  const pestana: DetalleTab = tab === "rubricas" && esFormativo ? "general" : tab
  const colaborador = esAjena(unidad)

  const volver = () =>
    void navigate({
      to: paths.app.planeadorUnidades.getHref(),
      search: instrumento ? { instrumento } : undefined,
    })

  // Vista previa de impresión (IMP, `GET /:ID/reporte`).
  const imprimir = () => setImprimiendo(true)

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta={rotuloPlural}
          onVolver={volver}
          description={
            unidad && (
              <Badge variant="soft" color="neutral">
                {/* Nodo y no string: el Badge pasa a sentence case los hijos string. */}
                <span>{`Nivel: ${unidad.nivelEnsenanza ?? unidad.grado} · Enfoque: ${esFormativo ? "Formativo" : "Evaluativo"}`}</span>
              </Badge>
            )
          }
          action={
            <div className="flex items-center gap-2">
              <Button type="button" color="neutral" variant="outline" size="sm" onClick={volver}>
                <ArrowLeftIcon data-icon="inline-start" />
                Volver
              </Button>
              <Button
                type="button"
                color="neutral"
                variant="outline"
                size="sm"
                disabled={!unidad?.puedeImprimir}
                onClick={imprimir}
              >
                <PrinterIcon data-icon="inline-start" />
                Imprimir
              </Button>
              {unidad && !colaborador && (
                <Button
                  color="primary"
                  variant="fill"
                  size="sm"
                  disabled={unidad.puedeModificar === false}
                  nativeButton={false}
                  render={
                    <Link to={paths.app.planeadorUnidadEditar.getHref(String(unidad.id))} search={{ instrumento: rotulo }} />
                  }
                >
                  <PencilIcon data-icon="inline-start" />
                  Modificar
                </Button>
              )}
            </div>
          }
        >
          {unidad?.nombre ?? rotulo}
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        {isPending && (
          <div className="text-muted-foreground flex items-center justify-center gap-2 px-6 py-12 text-sm">
            <LoadingLabel>Cargando…</LoadingLabel>
          </div>
        )}
        {isError && <p className="text-red px-6 py-12 text-center text-sm">{getErrorMessage(error)}</p>}
        {unidad && (
          <PlaneadorSoloLecturaScope activo={scope.puedeElegirDocente && colaborador}>
            <div className="flex flex-col gap-4">
              {colaborador && (
                <Alert variant="info">
                  <AlertDescription>
                    {`Creada por ${formatPersonShort(unidad.docenteNombre ?? "")}. Usted puede ver la información general${
                      esFormativo ? " y" : ", usar y agregar criterios en Rúbricas, y"
                    } gestionar sus propias ${actividadesPlural}.`}
                  </AlertDescription>
                </Alert>
              )}
              <Tabs value={pestana} onValueChange={(v) => setTab(v as DetalleTab)} className="w-full min-w-0">
                <TabsList>
                  <TabsTrigger value="general">Información general</TabsTrigger>
                  {!esFormativo && <TabsTrigger value="rubricas">Rúbricas</TabsTrigger>}
                  <TabsTrigger value="actividades">{capitalizar(actividadesPlural)}</TabsTrigger>
                </TabsList>
                <TabsContent value="general" className={PANEL}>
                  <InformacionGeneral unidad={unidad} rotulo={rotulo} esFormativo={esFormativo} />
                </TabsContent>
                {!esFormativo && (
                  <TabsContent value="rubricas" className={PANEL}>
                    <UnidadRubricasTab unidad={unidad} rotuloUnidad={rotulo} />
                  </TabsContent>
                )}
                <TabsContent value="actividades" className={PANEL}>
                  <UnidadActividadesTab unidad={unidad} rotuloUnidad={rotulo} />
                </TabsContent>
              </Tabs>
            </div>
          </PlaneadorSoloLecturaScope>
        )}
      </TableScreenBody>
      {imprimiendo && unidad && (
        <UnidadReporteView
          unidadId={unidad.id}
          rotuloUnidad={rotulo}
          rotuloEjecucionPlural={capitalizar(actividadesPlural)}
          onClose={() => setImprimiendo(false)}
        />
      )}
    </TableScreen>
  )
}

function Fila({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="text-muted-foreground text-sm font-semibold">{etiqueta}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  )
}

/** INF.2: ficha, descripción, objetivos, DBA/Propósito, forma de cálculo, nota máxima y estructura. */
function InformacionGeneral({
  unidad,
  rotulo,
  esFormativo,
}: {
  unidad: UnidadTematica
  rotulo: string
  esFormativo: boolean
}) {
  const { data: referente } = useUnidadReferenteQuery(unidad.id)
  const { data: opcionesCalculo = [] } = useUnidadOpcionesCalculoQuery(!esFormativo)
  const rotuloActividad = unidad.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK
  // Descripción de la forma de cálculo según el modo del catálogo (no por el texto del nombre).
  const descripcionCalculo = useMemo(() => {
    const opcion = opcionesCalculo.find((o) => o.id === unidad.calculoId)
    const metodo = (opcion && metodoDeOpcion(opcion)) ?? unidad.metodoCalculo
    const texto = metodoCalculoInfo(rotuloActividad)[metodo].description
    return `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`
  }, [opcionesCalculo, unidad.calculoId, unidad.metodoCalculo, rotuloActividad])

  const enunciados = referente?.enunciados ?? []
  const rotuloEnunciados = referente?.nombre ?? referente?.nivel1Etiqueta ?? "DBA"

  return (
    <div className="flex flex-col gap-5">
      <dl className="flex flex-col gap-3">
        <div className="grid gap-4 sm:grid-cols-3">
          <Fila etiqueta="Grado">{unidad.grado}</Fila>
          <Fila etiqueta={unidad.rotuloArea ?? "Asignatura"}>{unidad.asignatura}</Fila>
          <Fila etiqueta={rotulo}>{unidad.nombre}</Fila>
        </div>
        <Fila etiqueta="Descripción">
          <span className="text-muted-foreground">{unidad.descripcion || "—"}</span>
        </Fila>
        <Fila etiqueta="Objetivos específicos">
          {unidad.objetivos.length > 0 ? (
            <ul className="text-muted-foreground flex flex-col gap-1">
              {unidad.objetivos.map((objetivo, i) => (
                <li key={`${i}-${objetivo}`}>· {objetivo}</li>
              ))}
            </ul>
          ) : (
            "—"
          )}
        </Fila>
        <Fila etiqueta={rotuloEnunciados}>
          {enunciados.length > 0 ? (
            <ul className="text-muted-foreground flex flex-col gap-1">
              {enunciados.map((enunciado) => (
                <li key={enunciado.id}>· {enunciado.text}</li>
              ))}
            </ul>
          ) : (
            "—"
          )}
        </Fila>
        {!esFormativo && (
          <Fila etiqueta="Forma de cálculo">
            <span className="font-semibold">{formaCalculoConRotulo(unidad.calculoDefinitiva, rotuloActividad) ?? unidad.metodoCalculo}</span>
            <span className="text-muted-foreground">{`: ${descripcionCalculo}`}</span>
          </Fila>
        )}
        {!esFormativo && unidad.notaMaxima != null && (
          <Fila etiqueta="Nota máxima">
            {unidad.formatoMaximo != null ? `${unidad.notaMaxima} (máximo de la escala: ${unidad.formatoMaximo})` : String(unidad.notaMaxima)}
          </Fila>
        )}
      </dl>

      {unidad.contenidos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-semibold">{`Estructura ${deArticuloRotulo(rotulo)} ${rotulo.toLowerCase()}`}</h3>
          <ul className="flex flex-col gap-3">
            {unidad.contenidos.map((seccion, i) => (
              <li key={`${i}-${seccion.titulo ?? ""}`} className="flex flex-col gap-0.5">
                {seccion.titulo && <span className="text-sm font-semibold">{seccion.titulo}</span>}
                <span className="text-muted-foreground text-sm">{seccion.descripcion}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
