"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { useNotify } from "@/components/notice/notice-context"
import { ArrowUUpLeftIcon, CheckIcon, EyeIcon, PencilSimpleIcon } from "@/components/ui/icons"

import { useCompromisosQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import type { Compromiso, FichaEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import {
  DialogDecidirCompromiso,
  DialogProponerCompromiso,
  DialogVerCompromiso,
  EstadoCompromisoBadge,
} from "@/features/evaluacion-desempeno/components/ficha/dialogos-compromiso"
import { BarraPestana, BotonAccionPestana } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { autoria, FUNCION_CORTA } from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

type Modal =
  | { tipo: "proponer" }
  | { tipo: "ajustar"; c: Compromiso }
  | { tipo: "ver"; c: Compromiso }
  | { tipo: "decidir"; c: Compromiso; decision: "ACEPTAR" | "DEVOLVER" }

/** Quien propuso un compromiso Devuelto lo ajusta y lo vuelve a proponer (informe, Sección 4.2). */
const puedeAjustar = (ficha: FichaEvaluacion, c: Compromiso) =>
  c.estado === "DEVUELTO" && ficha.estado === "EN_SEGUIMIENTO" && c.propuestoPor.funcion === ficha.funcion

/** Por qué no se puede decidir un compromiso (tooltip del ícono deshabilitado). */
function motivoNoDecide(ficha: FichaEvaluacion, c: Compromiso, estados: (codigo: string) => string) {
  if (ficha.funcion === "APOYO" || ficha.funcion === "SUPERIOR") return "Los compromisos los conciertan el evaluador y el evaluado."
  if (c.estado !== "EN_CONCERTACION") return `El compromiso ya está ${estados(c.estado).toLowerCase()}.`
  if (ficha.estado !== "EN_SEGUIMIENTO") return "La evaluación ya no está En seguimiento."
  return `Lo decide la otra parte: lo propuso ${c.propuestoPor.nombre} (${FUNCION_CORTA[c.propuestoPor.funcion]}).`
}

/**
 * Compromisos (D.2.FIC.2 y 2a): los conciertan el evaluador y el evaluado; el apoyo y el superior los consultan. La
 * parte que no propuso un compromiso lo acepta o lo devuelve con observaciones (D.2.FIC.11).
 */
export function CompromisosTab({ ficha }: PestanaFichaProps) {
  const { notify } = useNotify()
  const q = useCompromisosQuery(ficha.id)
  const estados = useLista("ED_ESTADO_COMPROMISO")
  const [modal, setModal] = useState<Modal | null>(null)

  const columnas: ColumnDef<Compromiso>[] = [
    { id: "competencia", accessorKey: "competencia", header: "Competencia", meta: { label: "Competencia" }, enableSorting: false },
    {
      id: "compromiso",
      accessorKey: "compromiso",
      header: "Compromiso",
      meta: { label: "Compromiso" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.compromiso}</span>,
    },
    {
      id: "evidenciaEsperada",
      accessorKey: "evidenciaEsperada",
      header: "Evidencia esperada",
      meta: { label: "Evidencia esperada" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.evidenciaEsperada}</span>,
    },
    {
      id: "revision",
      accessorKey: "fechaRevision",
      header: "Revisión",
      meta: { label: "Revisión" },
      enableSorting: false,
      cell: ({ row }) => fecha(row.original.fechaRevision),
    },
    {
      id: "propuestoPor",
      accessorFn: (c) => c.propuestoPor.nombre,
      header: "Propuesto por",
      meta: { label: "Propuesto por" },
      enableSorting: false,
      cell: ({ row }) => autoria(row.original.propuestoPor),
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoCompromisoBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(4),
      cell: ({ row }) => {
        const c = row.original
        const motivo = c.puedeDecidir ? null : motivoNoDecide(ficha, c, estados.etiqueta)
        return (
          <AccionesFila
            etiqueta={`Acciones del compromiso ${c.compromiso}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => setModal({ tipo: "ver", c }) },
              {
                id: "aceptar",
                label: "Aceptar compromiso",
                icon: <CheckIcon />,
                disabled: !c.puedeDecidir,
                motivo,
                onSelect: () => setModal({ tipo: "decidir", c, decision: "ACEPTAR" }),
              },
              {
                id: "devolver",
                label: "Devolver con observaciones",
                icon: <ArrowUUpLeftIcon />,
                disabled: !c.puedeDecidir,
                motivo,
                onSelect: () => setModal({ tipo: "decidir", c, decision: "DEVOLVER" }),
              },
              {
                id: "ajustar",
                label: "Ajustar y volver a proponer",
                icon: <PencilSimpleIcon />,
                disabled: !puedeAjustar(ficha, c),
                motivo: puedeAjustar(ficha, c) ? null : "Lo ajusta quien lo propuso, cuando está Devuelto.",
                onSelect: () => setModal({ tipo: "ajustar", c }),
              },
            ]}
          />
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <BarraPestana>
        <BotonAccionPestana
          visible={ficha.funcion === "EVALUADOR" || ficha.funcion === "EVALUADO"}
          disabled={!ficha.puede.proponerCompromiso}
          motivo="Los compromisos se proponen con la evaluación En seguimiento."
          onClick={() => setModal({ tipo: "proponer" })}
        >
          Proponer compromiso
        </BotonAccionPestana>
      </BarraPestana>
      <TablaFicha
        columnas={columnas}
        datos={q.data}
        getRowId={(c) => String(c.id)}
        storageKey="desempeno-compromisos-column-visibility"
        isPending={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
        vacio="Aún no hay compromisos."
        isRowMuted={(row) => row.original.estado === "DEVUELTO"}
      />

      {modal?.tipo === "proponer" && (
        <DialogProponerCompromiso
          ficha={ficha}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Compromiso propuesto. Queda En concertación hasta que la otra parte lo acepte o lo devuelva.", { variant: "success" })
          }}
        />
      )}
      {modal?.tipo === "ajustar" && (
        <DialogProponerCompromiso
          ficha={ficha}
          original={modal.c}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Compromiso propuesto de nuevo. Queda En concertación.", { variant: "success" })
          }}
        />
      )}
      {modal?.tipo === "ver" && <DialogVerCompromiso compromiso={modal.c} onClose={() => setModal(null)} />}
      {modal?.tipo === "decidir" && (
        <DialogDecidirCompromiso
          compromiso={modal.c}
          decision={modal.decision}
          onClose={() => setModal(null)}
          onHecho={(d) => {
            setModal(null)
            notify(d === "ACEPTAR" ? "Compromiso aceptado: quedó Concertado." : "Compromiso devuelto con observaciones.", { variant: "success" })
          }}
        />
      )}
    </div>
  )
}
