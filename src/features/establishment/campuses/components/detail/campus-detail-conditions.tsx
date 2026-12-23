import { normalizarBusqueda, useBusquedaDetalle } from "@/components/busqueda-detalle"
import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"

import {
  CONDITION_YES_NO_KEYS,
  type CampusConditions,
  type ConditionYesNoKey,
} from "@/features/establishment/campuses/api/types/campus"
import { TablaDetalle } from "@/features/establishment/campuses/components/detail/tabla-detalle"
import { useListValueNames } from "@/features/establishment/campuses/components/detail/use-list-value-names"
import { CONDITION_LISTS, YES_NO_LABELS, siNoTexto } from "@/features/establishment/campuses/lib/conditions"

const CATEGORIAS = Object.values(CONDITION_LISTS)

/** Condiciones de la sede en solo lectura (E.2.DET.1), en el orden del formulario; las listas a lo ancho. */
export function CampusConditionsFicha({ conditions }: { conditions: CampusConditions }) {
  const { nombre, nombres } = useListValueNames(CATEGORIAS)
  const siNo = (key: ConditionYesNoKey): DatoFicha => ({ etiqueta: YES_NO_LABELS[key], valor: siNoTexto(conditions[key]) })
  const lista = (etiqueta: string, ids: number[]): DatoFicha => ({ etiqueta, valor: nombres(ids), ancho: true })
  return (
    <FichaDatos
      datos={[
        { etiqueta: "Estado general de la infraestructura", valor: nombre(conditions.infrastructureStateId) },
        siNo("accessibleRamps"),
        siNo("safeAccess"),
        lista("Zonas de riesgo", conditions.riskZoneIds),
        lista("Servicios de la sede", conditions.serviceIds),
        ...CONDITION_YES_NO_KEYS.slice(2).map(siNo),
        lista("Laboratorios", conditions.laboratoryIds),
        lista("Jornadas escolares complementarias", conditions.complementarySessionIds),
      ]}
    />
  )
}

/** Otras plantas físicas (solo sector No oficial): una fila por dirección. */
export function CampusPlantsDetail({ plants }: { plants: string[] }) {
  const buscando = normalizarBusqueda(useBusquedaDetalle()) !== ""
  return (
    <>
    {buscando ? null : (
      <p className="text-sm text-muted-foreground">
        Solo si el establecimiento es del sector No oficial. Una fila por planta física en la que la sede ofrece el
        servicio educativo; la cantidad de plantas es el número de filas.
      </p>
    )}
    <TablaDetalle
      etiqueta="Otras plantas físicas"
      columnas={[{ titulo: "Dirección de la planta física" }]}
      filas={plants.filter((p) => p.trim()).map((p, i) => ({ id: i, celdas: [p] }))}
      vacio="Sin otras plantas físicas."
    />
    </>
  )
}
