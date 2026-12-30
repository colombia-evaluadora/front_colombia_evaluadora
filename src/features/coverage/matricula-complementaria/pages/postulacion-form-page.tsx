import { useNavigate, useParams } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { SpinnerIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"

import { usePostulacionQuery } from "@/features/coverage/matricula-complementaria/api/postulaciones"
import type { Postulacion } from "@/features/coverage/matricula-complementaria/api/types"
import { ESTADO_OPCION, Marca } from "@/features/coverage/matricula-complementaria/api/ui-mappings"
import { FormularioPostulacion } from "@/features/coverage/matricula-complementaria/components/formulario-postulacion"

/** Cambiar cupo con la forma Abierta (Sección 2.16.2). Nueva postulación es un modal sobre la lista. */
export function PostulacionFormPage() {
  const { postulacionId } = useParams({ strict: false }) as { postulacionId?: string }
  const postulacion = usePostulacionQuery(postulacionId ? Number(postulacionId) : null)
  return (
    <NoticeProvider>
      {postulacion.data ? (
        <CambiarCupo postulacion={postulacion.data} />
      ) : (
        <TableScreen>
          <TableScreenHeader>
            <TableScreenTitle ruta="Matrícula complementaria">Cambiar cupo</TableScreenTitle>
          </TableScreenHeader>
          <TableScreenBody>
            {postulacion.isError ? (
              <p className="p-10 text-center text-red">{getErrorMessage(postulacion.error)}</p>
            ) : (
              <div className="flex items-center justify-center gap-2 p-10 text-muted-foreground">
                <SpinnerIcon className="animate-spin" aria-hidden />
                Cargando…
              </div>
            )}
          </TableScreenBody>
        </TableScreen>
      )}
    </NoticeProvider>
  )
}

function CambiarCupo({ postulacion: p }: { postulacion: Postulacion }) {
  const navigate = useNavigate()
  const volver = () => navigate({ to: paths.app.coberturaComplementaria.getHref(), search: { tab: "postulaciones" } })
  return (
    <FormularioPostulacion
      postulacion={p}
      onCerrar={volver}
      onGuardado={(mensaje) => {
        queueNotice(mensaje, { variant: "success" })
        volver()
      }}
      marco={({ campos, botones, dialogos }) => (
        <TableScreen>
          <TableScreenHeader>
            <TableScreenTitle
              ruta="Matrícula complementaria"
              action={
                <div className="flex items-center gap-2">
                  {botones}
                </div>
              }
            >
              <span className="inline-flex flex-wrap items-center gap-2">
                Cambiar cupo — Postulación {p.numero}
                <Marca {...ESTADO_OPCION[p.estado]} />
              </span>
            </TableScreenTitle>
          </TableScreenHeader>
          <TableScreenBody>
            <NotaObligatorios className="mb-4" />
            {campos}
          </TableScreenBody>
          {dialogos}
        </TableScreen>
      )}
    />
  )
}
