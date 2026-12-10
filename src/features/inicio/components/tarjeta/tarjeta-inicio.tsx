import { Link } from "@tanstack/react-router"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { ArrowSquareOutIcon, ArrowsOutIcon, GearIcon, WarningIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import type { Tarjeta } from "@/features/inicio/api/types/inicio"
import { BarrasHorizontales } from "@/features/inicio/components/graficas/barras-horizontales"
import { Columnas } from "@/features/inicio/components/graficas/columnas"
import { MapaCalor } from "@/features/inicio/components/graficas/mapa-calor"
import { Tendencia } from "@/features/inicio/components/graficas/tendencia"
import { Ficha } from "@/features/inicio/components/tarjeta/ficha"
import { enColumnas } from "@/features/inicio/lib/graficas"
import { verDisponible } from "@/features/inicio/lib/rejilla"
import { Cifra, ListaCorta, Mensaje, Nivel, SinValor, Variacion } from "@/features/inicio/components/tarjeta/partes-tarjeta"

function BotonIcono({
  texto,
  children,
  render,
  onClick,
}: {
  texto: string
  children: React.ReactNode
  render?: React.ReactElement
  onClick?: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            color="neutral"
            size="icon-sm"
            aria-label={texto}
            onClick={onClick}
            render={render}
            nativeButton={render == null}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{texto}</TooltipContent>
    </Tooltip>
  )
}

/**
 * Tarjeta del Inicio (Guía, Sección 23). La tarjeta es el único contenedor, sin botones al pie: el título es la
 * pregunta que responde y los controles (ⓘ, Ampliar ⤢ y Ver ↗) van a la derecha en su misma línea si caben; si no, bajan a
 * una fila propia y el título usa todo el ancho. Orden del cuerpo: cifra, variación, gráfica o lista, mensaje y,
 * al final, el nivel.
 */
export function TarjetaInicio({
  tarjeta: t,
  className,
  onAmpliar,
  onEngranaje,
}: {
  tarjeta: Tarjeta
  className?: string
  /** Abre el panel Ampliar; solo en las tarjetas que lo llevan (Regla 48). */
  onAmpliar?: (t: Tarjeta) => void
  /** Abre Configurar indicador / Ver configuración, o la comparación, según el engranaje de la tarjeta. */
  onEngranaje?: (t: Tarjeta) => void
}) {
  const cifra = t.cifras[0]
  const sinDatos = t.estado === "SIN_DATOS_PERIODO"
  const sinValor = t.estado === "SIN_CASOS" || t.estado === "FALTA_INSUMO"
  const conGrafica = t.estado === "CON_DATOS" && t.grafica != null

  return (
    <article
      aria-labelledby={`tarjeta-${t.codigo}`}
      className={cn("flex flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground", className)}
    >
      {/* Título y botones en la misma fila: el título toma el ancho que sobra y se parte en líneas; los botones,
          compactos (28 px) para no apretarlo, quedan arriba a la derecha, centrados con la primera línea. */}
      <header className="flex items-start gap-2">
        <h3 id={`tarjeta-${t.codigo}`} className="min-w-0 flex-1 text-sm font-semibold">
          {t.titulo}
        </h3>
        <div className={cn("-mt-1 -mr-1.5 flex shrink-0 items-center [&>*]:size-7 [&_svg]:size-4", ACTIONS_BUTTON_HOVER_CLASS)}>
          {t.avisoPeriodo && (
            <BotonIcono texto={t.avisoPeriodo}>
              <WarningIcon className="text-yellow" />
            </BotonIcono>
          )}
          <Ficha tarjeta={t} />
          {/* Una lista con 5 o menos no lleva Ampliar: ya se ve completa. */}
          {t.ampliar && onAmpliar && t.estado === "CON_DATOS" && (!t.lista || t.lista.total > t.lista.items.length) && (
            <BotonIcono texto={`Ampliar ${t.titulo}`} onClick={() => onAmpliar(t)}>
              <ArrowsOutIcon />
            </BotonIcono>
          )}
          {verDisponible(t) && (
            <BotonIcono texto={`Ver ${t.ver!.destino}`} render={<Link to={t.ver!.ruta} />}>
              <ArrowSquareOutIcon />
            </BotonIcono>
          )}
          {/* El engranaje va al final: Configurar indicador quien edita, Ver configuración quien consulta. */}
          {t.engranaje && onEngranaje && (
            <BotonIcono
              texto={
                t.engranaje.tipo === "COMPARACION"
                  ? t.engranaje.modo === "EDITAR"
                    ? "Configurar la comparación"
                    : "Ver la comparación"
                  : t.engranaje.modo === "EDITAR"
                    ? "Configurar indicador"
                    : "Ver configuración"
              }
              onClick={() => onEngranaje(t)}
            >
              <GearIcon />
            </BotonIcono>
          )}
        </div>
      </header>

      {sinDatos ? (
        <Mensaje>Aún no hay datos para este período.</Mensaje>
      ) : sinValor ? (
        <div className="flex flex-col gap-1">
          <SinValor texto={t.estadoMensaje ?? "Sin casos para medir"} />
          {cifra?.mensaje && <Mensaje>{cifra.mensaje}</Mensaje>}
          {t.estadoAccion && (
            <Button
              variant="outline"
              color="neutral"
              size="sm"
              className="mt-1 w-fit"
              nativeButton={false}
              render={<Link to={t.estadoAccion.ruta} />}
            >
              {t.estadoAccion.texto}
            </Button>
          )}
        </div>
      ) : (
        <>
          {t.cifras.map((c, i) => (
            <Cifra key={i} cifra={c} lineaGrupo={i === 0 ? t.lineaGrupo : null} />
          ))}
          {t.variacion && <Variacion variacion={t.variacion} />}
          {t.avisoEscalas && <Mensaje>Escalas distintas: agrupado por tipo</Mensaje>}
          {conGrafica && t.grafica!.tipo === "MAPA_CALOR" && <MapaCalor grafica={t.grafica!} />}
          {conGrafica && (t.grafica!.tipo === "LINEA" || t.grafica!.tipo === "AREA") && <Tendencia grafica={t.grafica!} />}
          {conGrafica && enColumnas(t) && <Columnas grafica={t.grafica!} />}
          {conGrafica && !enColumnas(t) && (t.grafica!.tipo === "BARRAS" || t.grafica!.tipo === "BARRAS_APILADAS") && (
            <BarrasHorizontales grafica={t.grafica!} lectura={t.nivel?.lectura} />
          )}
          {t.lista && <ListaCorta lista={t.lista} />}
          {/* Con varias cifras, cada una lleva su mensaje debajo; con una, el mensaje va después de la gráfica. */}
          {/* Patrón 4 (cifra con lista): la tarjeta muestra la cifra y la lista; el mensaje va en el panel Ampliar. */}
          {!(t.patron === "CIFRA_LISTA" && t.lista) && t.cifras.map((c, i) => c.mensaje && <Mensaje key={i}>{c.mensaje}</Mensaje>)}
          {t.nivel && <Nivel nivel={t.nivel} />}
        </>
      )}
      {t.marca && <p className="w-fit rounded-sm bg-yellow-22 px-2 py-0.5 text-xs">{t.marca}</p>}
    </article>
  )
}
