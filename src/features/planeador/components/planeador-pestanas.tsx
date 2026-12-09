import { Link, useNavigate } from "@tanstack/react-router"

import { TableScreenTabs } from "@/components/layout/table-screen"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { plegarTexto } from "@/features/assistant/lib/campos-ui"
import { usePestanasAsistente } from "@/features/assistant/lib/registro-ui"
import type {
  PestanaActiva,
  PestanaItem,
  PestanaPlaneador,
  SecuenciasSearch,
} from "@/features/planeador/lib/planeador-pestana"

interface PlaneadorPestanasProps {
  /** Salida de `armarPestanas`: Calendario y los rótulos de Ejecuciones y Secuencias (por referente en «Todos los niveles»). */
  pestanas: PestanaItem[]
  pestana: PestanaActiva
  /** Referente de la pestaña activa en «Todos los niveles». */
  referenteId?: number
  /** Abrir Calendario o Ejecuciones; desde Unidades implica cambiar de página. */
  onPestana: (pestana: PestanaPlaneador, referenteId?: number) => void
  secuenciasSearch: (referenteId?: number) => SecuenciasSearch
}

/** «Calendario | [Ejecuciones] | [Secuencias]»: las dos primeras son vistas de la página; la tercera abre Unidades. */
export function PlaneadorPestanas({
  pestanas,
  pestana,
  referenteId,
  onPestana,
  secuenciasSearch,
}: PlaneadorPestanasProps) {
  const navigate = useNavigate()
  const abrir = (item: PestanaItem) => {
    if (item.tipo === "secuencias") {
      navigate({ to: paths.app.planeadorUnidades.getHref(), search: secuenciasSearch(item.referenteId) })
    } else {
      onPestana(item.tipo as PestanaPlaneador, item.referenteId)
    }
  }
  const activa = pestanas.find((p) => p.tipo === pestana && p.referenteId === referenteId) ?? pestanas.find((p) => p.tipo === pestana)

  usePestanasAsistente({
    abrir: (nombre) => {
      const buscado = plegarTexto(nombre)
      const item = pestanas.find((p) => plegarTexto(p.etiqueta) === buscado)
      if (!item) return false
      abrir(item)
      return true
    },
  })

  return (
    <TableScreenTabs>
      <Tabs
        value={activa?.valor}
        onValueChange={(valor) => {
          const item = pestanas.find((p) => p.valor === valor)
          if (item) abrir(item)
        }}
        aria-label="Vistas del planeador"
      >
        <TabsList className="border-b-0">
          {pestanas.map((item) =>
            item.tipo === "secuencias" ? (
              <TabsTrigger
                key={item.valor}
                value={item.valor}
                nativeButton={false}
                render={
                  <Link to={paths.app.planeadorUnidades.getHref()} search={secuenciasSearch(item.referenteId)} />
                }
              >
                {item.etiqueta}
              </TabsTrigger>
            ) : (
              <TabsTrigger key={item.valor} value={item.valor}>
                {item.etiqueta}
              </TabsTrigger>
            ),
          )}
        </TabsList>
      </Tabs>
    </TableScreenTabs>
  )
}
