import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { InfoIcon, ProhibitIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { ComboOpciones as Combo } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import {
  mensajeResolucion,
  useBapImportadaQuery,
  useResolverBapImportada,
  type BapImportadaRow,
} from "@/features/gestion-estudiantil/inclusion/orientacion/api/bap-importada"
import { buildColumnsBapImportada } from "@/features/gestion-estudiantil/inclusion/orientacion/components/table/columns-bap-importada"
import { TablaOrientacion } from "@/features/gestion-estudiantil/inclusion/orientacion/components/table/tabla-orientacion"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"

// VALOR de ESTADO_REVISION_BAP_IMPORTADA (las reglas se deciden por código; el nombre sale de la lista).
const ESTADO_PENDIENTE = "PENDIENTE_REVISION"
const DESCARTADA = "DESCARTADA"

/** G.4.ORI.BAP.4: aviso con botón «Revisar» que filtra la lista a los estudiantes por revisar. */
export function BannerBapImportada({ pendientes, onRevisar }: { pendientes: number; onRevisar: () => void }) {
  return (
    <Alert variant="info" role="status">
      <InfoIcon />
      <AlertDescription>
        {pendientes === 1
          ? "1 estudiante llegó con una barrera reportada en una importación. Revise su caso."
          : `${pendientes} estudiantes llegaron con una barrera reportada en una importación. Revise sus casos.`}
      </AlertDescription>
      <AlertAction>
        <Button size="sm" type="button" onClick={onRevisar}>
          Revisar
        </Button>
      </AlertAction>
    </Alert>
  )
}

interface Props {
  establecimiento: number | null
  puedeEditar: boolean
  onCerrar: () => void
}

/** Lista de estudiantes con BAP reportada por importación; el estado de revisión es el de la lista del back. */
export function ListaBapImportada({ establecimiento, puedeEditar, onCerrar }: Props) {
  const { notify } = useNotify()
  const estados = useCatalogo("ESTADO_REVISION_BAP_IMPORTADA")
  const [estado, setEstado] = useState(ESTADO_PENDIENTE)
  const [buscar, setBuscar] = useState("")
  const [pag, setPag] = useState({ i: 0, s: 10 })
  const [descartar, setDescartar] = useState<BapImportadaRow | null>(null)
  const lista = useBapImportadaQuery(establecimiento, { estado, search: buscar, pageIndex: pag.i, pageSize: pag.s })
  const revisar = useResolverBapImportada("revisar")
  const opciones = estados.map((e) => ({ value: e.codigo, label: e.label }))

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <h2 className="mr-auto text-lg font-semibold">Estudiantes con BAP reportada por importación</h2>
        <Input
          variant="outlined"
          aria-label="Buscar por estudiante o documento"
          placeholder="Buscar por estudiante o documento"
          className="w-64"
          value={buscar}
          onChange={(e) => {
            setBuscar(e.target.value)
            setPag((p) => ({ ...p, i: 0 }))
          }}
        />
        <div className="w-56">
          <Combo
            id="bap-importada-estado"
            label="Revisión"
            value={estado}
            options={opciones}
            onChange={(v) => {
              setEstado(v)
              setPag((p) => ({ ...p, i: 0 }))
            }}
          />
        </div>
        <Button size="sm" type="button" variant="outline" color="neutral" onClick={onCerrar}>
          <XIcon data-icon="inline-start" />
          Quitar filtro
        </Button>
      </div>
      <TablaOrientacion
        titulo="BAP importada"
        sinTitulo
        columns={buildColumnsBapImportada({
          puedeEditar,
          esPendiente: (r) => r.estado === ESTADO_PENDIENTE,
          esDescartada: (r) => r.estado === DESCARTADA,
          onRevisar: (r) =>
            revisar.mutate(r.id, {
              onSuccess: (res) => notify(mensajeResolucion(res) ?? `BAP de ${r.estudiante} revisada.`, { variant: "success" }),
              onError: (e) => notify(mensajePiar(e, "BAP importada"), { variant: "error" }),
            }),
          onDescartar: setDescartar,
        })}
        rows={lista.data?.rows ?? []}
        rowId={(r) => String(r.id)}
        pageIndex={pag.i}
        pageSize={pag.s}
        pageCount={lista.data?.pageCount ?? 1}
        totalCount={lista.data?.totalCount ?? 0}
        goToPage={(i) => setPag((p) => ({ ...p, i }))}
        setPageSize={(s) => setPag({ i: 0, s })}
        isPending={lista.isPending}
        isError={lista.isError}
        onRetry={() => lista.refetch()}
        errorMessage={lista.error ? mensajePiar(lista.error, "BAP importada") : undefined}
        emptyMessage="No hay estudiantes con BAP reportada por importación para este filtro."
      />
      {descartar && <DialogDescartarBap objetivo={descartar} onClose={() => setDescartar(null)} />}
    </section>
  )
}

function DialogDescartarBap({ objetivo, onClose }: { objetivo: BapImportadaRow; onClose: () => void }) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const descartar = useResolverBapImportada("descartar")
  return (
    <DialogoOperacionShell
      titulo="Descartar BAP importada"
      onClose={onClose}
      error={s.error}
      pending={descartar.isPending}
      sinCampos
      confirmar={{
        label: "Descartar",
        icon: <ProhibitIcon data-icon="inline-start" />,
        color: "destructive",
        onClick: () => {
          s.setError(null)
          descartar.mutate(objetivo.id, {
            onSuccess: (r) => {
              notify(mensajeResolucion(r) ?? `BAP de ${objetivo.estudiante} descartada.`, { variant: "success" })
              onClose()
            },
            onError: (e) => s.setError(e),
          })
        },
      }}
    >
      <p className="text-sm">{objetivo.estudiante} deja de contar como BAP reportada. ¿Desea descartarla?</p>
    </DialogoOperacionShell>
  )
}
