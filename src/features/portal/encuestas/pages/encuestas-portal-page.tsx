import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PencilIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { paths } from "@/config/paths"

import { useEncuestasPortalQuery } from "@/features/evaluacion-desempeno/api/instrumentos"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

/** Encuestas anónimas del estudiante o del acudiente (D.7.ENC.3 y 4): las abiertas primero. */
export function EncuestasPortalPage() {
  const q = useEncuestasPortalQuery()
  const navigate = useNavigate()
  const conEstudiante = (q.data ?? []).some((e) => e.estudiante)

  return (
    <NoticeProvider>
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle>Encuestas</TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>
          {q.isError ? <ErrorNoticeBanner error={q.error} /> : null}
          {q.isPending ? (
            <Skeleton className="h-48 w-full" />
          ) : (q.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No tiene encuestas por responder.</p>
          ) : (
            <Table aria-label="Encuestas">
              <TableHeader>
                <TableRow>
                  <TableHead>Encuesta</TableHead>
                  <TableHead>Docente</TableHead>
                  {conEstudiante ? <TableHead>Estudiante</TableHead> : null}
                  <TableHead>Cierra</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {q.data!.map((e) => (
                  <TableRow key={`${e.id}-${e.estudianteId}`}>
                    <TableCell className="whitespace-normal">{e.titulo}</TableCell>
                    <TableCell>{e.docente}</TableCell>
                    {conEstudiante ? <TableCell>{e.estudiante ?? "—"}</TableCell> : null}
                    <TableCell className="tabular-nums">{fecha(e.cierra)}</TableCell>
                    <TableCell>
                      {e.respondida ? (
                        <Badge variant="soft" color="success">
                          Respondida
                        </Badge>
                      ) : e.puedeResponder ? (
                        <Badge variant="soft" color="info">
                          Por responder
                        </Badge>
                      ) : (
                        <Badge variant="soft" color="muted">
                          Cerrada
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        disabled={!e.puedeResponder}
                        onClick={() =>
                          navigate({ to: paths.app.portalEncuestaResponder.getHref(e.id), search: { estudiante: e.estudianteId } })
                        }
                      >
                        <PencilIcon data-icon="inline-start" />
                        Responder
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TableScreenBody>
      </TableScreen>
    </NoticeProvider>
  )
}
