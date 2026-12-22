"use no memo"

import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { useNotify } from "@/components/notice/notice-context"
import { EyeIcon, PaperclipIcon, TrashIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { useEvidenciasQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import type { Evidencia, FichaEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { BarraPestana, BotonAccionPestana } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import {
  DialogAportarEvidencia,
  DialogArchivosEvidencia,
  DialogRetirarEvidencia,
  DialogVerEvidencia,
} from "@/features/evaluacion-desempeno/components/ficha/dialogos-evidencia"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import { EvidenciaSistemaBloque } from "@/features/evaluacion-desempeno/components/mi-evaluacion/evidencia-sistema"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { autoria, nombresCompetencias } from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

type Modal = { tipo: "aportar" } | { tipo: "ver" | "archivos" | "retirar"; e: Evidencia }

function motivoNoRetira(ficha: FichaEvaluacion, e: Evidencia) {
  if (ficha.estado !== "EN_SEGUIMIENTO") return "La evidencia ya no se retira: la evaluación tiene valoración."
  if (e.aportadaPor.nombre !== ficha.persona) return "Solo quien aportó la evidencia puede retirarla."
  return "No se puede retirar."
}

/**
 * Evidencias (D.2.FIC.3 y 3a): la carpeta de la evaluación. Aportan el evaluador, el apoyo y el evaluado mientras está
 * En seguimiento; cada quien retira solo lo propio y antes de la valoración (D.2.FIC.13). Lo retirado no se muestra.
 */
export function EvidenciasTab({ ficha }: PestanaFichaProps) {
  const { notify } = useNotify()
  const q = useEvidenciasQuery(ficha.id)
  const tipos = useLista("ED_TIPO_EVIDENCIA")
  const [modal, setModal] = useState<Modal | null>(null)
  const navigate = useNavigate()

  const columnas: ColumnDef<Evidencia>[] = [
    {
      id: "fecha",
      accessorKey: "fecha",
      header: "Fecha",
      meta: { label: "Fecha" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.fecha)}</span>,
    },
    {
      id: "tipo",
      accessorKey: "tipo",
      header: "Tipo",
      meta: { label: "Tipo" },
      enableSorting: false,
      cell: ({ row }) => tipos.etiqueta(row.original.tipo),
    },
    {
      id: "competencias",
      accessorFn: (e) => nombresCompetencias(e),
      header: "Competencias",
      meta: { label: "Competencias" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{nombresCompetencias(row.original)}</span>,
    },
    {
      id: "descripcion",
      accessorKey: "descripcion",
      header: "Descripción",
      meta: { label: "Descripción" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.descripcion}</span>,
    },
    {
      id: "aportadaPor",
      accessorFn: (e) => e.aportadaPor.nombre,
      header: "Aportada por",
      meta: { label: "Aportada por" },
      enableSorting: false,
      cell: ({ row }) => autoria(row.original.aportadaPor),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(3),
      cell: ({ row }) => {
        const e = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de la evidencia ${e.descripcion}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => setModal({ tipo: "ver", e }) },
              {
                id: "archivos",
                label: "Ver archivos",
                icon: <PaperclipIcon />,
                disabled: e.archivos.length === 0,
                motivo: e.archivos.length === 0 ? "La evidencia no tiene archivos." : null,
                onSelect: () => setModal({ tipo: "archivos", e }),
              },
              {
                id: "retirar",
                label: "Retirar evidencia",
                icon: <TrashIcon />,
                destructiva: true,
                disabled: !e.puedeRetirar,
                motivo: e.puedeRetirar ? null : motivoNoRetira(ficha, e),
                onSelect: () => setModal({ tipo: "retirar", e }),
              },
            ]}
          />
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <EvidenciaSistemaBloque ficha={ficha} />
      <BarraPestana>
        <BotonAccionPestana
          visible={ficha.funcion === "EVALUADOR"}
          disabled={false}
          motivo=""
          onClick={() => navigate({ to: paths.app.desempenoEncuestasResultados.getHref(ficha.id) })}
        >
          Ver encuestas
        </BotonAccionPestana>
        <BotonAccionPestana
          visible={ficha.funcion === "EVALUADOR" || ficha.funcion === "APOYO"}
          disabled={ficha.estado !== "EN_SEGUIMIENTO"}
          motivo="La pauta se registra con la evaluación En seguimiento."
          onClick={() => navigate({ to: paths.app.desempenoPautaObservacion.getHref(ficha.id) })}
        >
          Pauta de observación
        </BotonAccionPestana>
        <BotonAccionPestana
          visible={ficha.funcion !== "SUPERIOR"}
          disabled={!ficha.puede.aportarEvidencia}
          motivo="Las evidencias se aportan con la evaluación En seguimiento."
          onClick={() => setModal({ tipo: "aportar" })}
        >
          Aportar evidencia
        </BotonAccionPestana>
      </BarraPestana>
      <TablaFicha
        columnas={columnas}
        datos={q.data}
        getRowId={(e) => String(e.id)}
        storageKey="desempeno-evidencias-column-visibility"
        isPending={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
        vacio="La carpeta de evidencias está vacía."
      />

      {modal?.tipo === "aportar" && (
        <DialogAportarEvidencia
          ficha={ficha}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Evidencia aportada a la carpeta.", { variant: "success" })
          }}
        />
      )}
      {modal?.tipo === "ver" && <DialogVerEvidencia evaluacionId={ficha.id} evidencia={modal.e} onClose={() => setModal(null)} />}
      {modal?.tipo === "archivos" && <DialogArchivosEvidencia evidencia={modal.e} onClose={() => setModal(null)} />}
      {modal?.tipo === "retirar" && (
        <DialogRetirarEvidencia
          evidencia={modal.e}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Evidencia retirada. Quedó registrada en la Bitácora.", { variant: "success" })
          }}
        />
      )}
    </div>
  )
}
