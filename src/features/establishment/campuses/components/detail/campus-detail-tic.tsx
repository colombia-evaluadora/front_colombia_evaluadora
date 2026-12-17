import type { ReactNode } from "react"

import { BloqueBuscable } from "@/components/busqueda-detalle"
import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"

import { TablaDetalle } from "@/features/establishment/campuses/components/detail/tabla-detalle"
import { useListValueNames } from "@/features/establishment/campuses/components/detail/use-list-value-names"
import { siNoTexto } from "@/features/establishment/campuses/lib/conditions"
import {
  goodTotal,
  TIC_LISTS,
  TIC_YES_NO_LABELS,
  ticVisibility,
  type CampusTicDetail,
  type TicYesNoKey,
} from "@/features/establishment/campuses/lib/tic"

const CATEGORIAS = Object.values(TIC_LISTS)

/** Subtítulo y tabla: se ocultan juntos si la búsqueda no deja filas. */
function SubTabla({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <BloqueBuscable className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      {children}
    </BloqueBuscable>
  )
}

/**
 * TIC de la sede en solo lectura (E.2.DET.1): las mismas preguntas del formulario, y las que dependen de otra
 * respuesta solo cuando aplican (pases del C600).
 */
export function CampusTicDetailView({ detail }: { detail: CampusTicDetail }) {
  const { tic } = detail
  const { nombre, nombres, codigo } = useListValueNames(CATEGORIAS)
  const v = ticVisibility(tic, { codeOf: codigo, nonOfficial: detail.nonOfficial })
  const siNo = (key: TicYesNoKey): DatoFicha => ({ etiqueta: TIC_YES_NO_LABELS[key], valor: siNoTexto(tic[key]) })
  const lista = (etiqueta: string, ids: number[]): DatoFicha => ({ etiqueta, valor: nombres(ids), ancho: true })
  const si = (aplica: boolean, ...datos: DatoFicha[]) => (aplica ? datos : [])

  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm text-muted-foreground">
        Módulo VIII del formulario C600 del DANE (preguntas 55 a 78). Se actualizan cada año y alimentan la hoja de apoyo C600 (Cobertura educativa, sección 3.9).
      </div>
      <FichaDatos
        datos={[
          siNo("electricity"),
          ...si(v.energyTypes, lista("Tipos de energía", tic.energyTypeIds)),
          siNo("educationalTv"),
          siNo("phoneLine"),
          ...si(v.phoneLines, { etiqueta: "Cantidad de líneas telefónicas", valor: tic.phoneLines }),
          siNo("educationalRadio"),
          siNo("lan"),
          siNo("internet"),
          ...si(v.noInternetReasons, lista("Motivo de no tener internet", tic.noInternetReasonIds)),
          lista("Presencia de la sede en la web", tic.webPresenceIds),
          ...si(v.socialNetworks, { etiqueta: "Cantidad de redes sociales", valor: tic.socialNetworks }),
          ...si(v.blogs, { etiqueta: "Cantidad de blogs", valor: tic.blogs }),
          siNo("ticGoods"),
          siNo("computerRooms"),
          ...si(v.computerRoomsCount, { etiqueta: "Cantidad de aulas o laboratorios", valor: tic.computerRoomsCount }),
        ]}
      />
      {v.goods ? (
        <SubTabla titulo="Bienes TIC (preguntas 63 y 63a)">
          <TablaDetalle
            etiqueta="Bienes TIC"
            columnas={[
              { titulo: "Tipo de bien TIC" },
              { titulo: "Total en uso", numerica: true },
              { titulo: "Total sin uso", numerica: true },
              { titulo: "Total", numerica: true },
              { titulo: "En préstamo", numerica: true },
              { titulo: "En la sede", numerica: true },
            ]}
            filas={tic.goods.map((g, i) => ({
              id: g.typeId ?? `bien-${i}`,
              celdas: [nombre(g.typeId), g.inUse, g.notInUse, String(goodTotal(g) ?? ""), g.onLoan, g.atCampus],
            }))}
            vacio="Sin bienes TIC registrados."
          />
        </SubTabla>
      ) : null}
      <FichaDatos
        datos={[
          lista("Causas del cambio de los bienes TIC en uso", tic.changeCauseIds),
          ...si(v.otherChangeCause, { etiqueta: "Otra causa del cambio", valor: tic.otherChangeCause, ancho: true }),
          ...si(v.additionalOrigins, lista("Origen de los bienes TIC adicionales", tic.additionalOriginIds)),
          siNo("outsideAccess"),
          siNo("teacherUse"),
          ...si(v.useActivities, lista("Actividades en que se usan los bienes y servicios TIC", tic.useActivityIds)),
        ]}
      />
      {v.frequencies ? (
        <SubTabla titulo="Frecuencia de uso por nivel de enseñanza (pregunta 67)">
          <TablaDetalle
            etiqueta="Frecuencia de uso por nivel de enseñanza"
            columnas={[{ titulo: "Nivel de enseñanza" }, { titulo: "Frecuencia de uso" }]}
            filas={tic.frequencies.map((f, i) => ({
              id: f.levelId ?? `nivel-${i}`,
              celdas: [nombre(f.levelId), nombre(f.frequencyId)],
            }))}
            vacio="Sin frecuencias registradas."
          />
        </SubTabla>
      ) : null}
      <FichaDatos
        datos={[
          ...si(v.teacherActivities, lista("Actividades de los docentes con TIC", tic.teacherActivityIds)),
          lista("Entidades con las que participó en actividades TIC", tic.entityIds),
          ...si(v.followUpActions, lista("Acciones de seguimiento y evaluación con TIC", tic.followUpActionIds)),
          lista("Proyectos, programas o estrategias de uso de TIC", tic.projectIds),
          ...si(v.resources, lista("Recursos educativos que se usan", tic.resourceIds)),
          lista("Servicios del Portal Colombia Aprende", tic.colombiaAprendeIds),
          siNo("practiceCommunity"),
          ...si(v.communityChannels, lista("Canales de la comunidad de práctica", tic.communityChannelIds)),
          ...si(v.repositories, lista("Repositorios a los que tiene acceso", tic.repositoryIds)),
          siNo("managementPlan"),
          ...si(v.planComponents, lista("Componentes del plan de gestión TIC", tic.planComponentIds)),
          lista("Estrategias flexibles pedagógicas", tic.flexibleStrategyIds),
          ...si(v.virtualPlatforms, { etiqueta: "Plataformas virtuales que usa", valor: tic.virtualPlatforms, ancho: true }),
          ...si(v.communicationApps, { etiqueta: "Aplicaciones de comunicación que usa", valor: tic.communicationApps, ancho: true }),
        ]}
      />
    </div>
  )
}
