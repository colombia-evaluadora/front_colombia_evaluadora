import { useState } from "react"

import { NoticeProvider } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"

import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"
import { usePrematriculaQuery } from "@/features/portal/prematricula/api/query/use-prematricula-query"
import { FormPrematricula } from "@/features/portal/prematricula/components/form-prematricula"
import { PantallaPrematricula } from "@/features/portal/prematricula/components/pantalla-prematricula"
import { TarjetaEstudiante } from "@/features/portal/prematricula/components/tarjeta-estudiante"
import { VistaPrematricula } from "@/features/portal/prematricula/components/vista-prematricula"
import { fechaCorta } from "@/features/portal/prematricula/utils/fechas"
import { modoPrematricula } from "@/features/portal/prematricula/utils/modo"

/**
 * Portal del acudiente › Matrícula › Prematrícula (W.5): la del estudiante elegido en la cabecera. El
 * NoticeProvider es ancestro de las vistas para que sus avisos salgan en la pantalla.
 */
export function PrematriculaPage() {
  return (
    <NoticeProvider>
      <PrematriculaContent />
    </NoticeProvider>
  )
}

function Cargando() {
  return (
    <PantallaPrematricula>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-40 w-full" />
    </PantallaPrematricula>
  )
}

function PrematriculaContent() {
  const { estudiante, isPending, isError } = useEstudiantePortal()
  if (isPending) return <Cargando />
  if (isError || !estudiante) {
    return (
      <PantallaPrematricula>
        <Aviso tono="info">
          {isError
            ? "No fue posible cargar sus estudiantes. Intente de nuevo más tarde."
            : "No tiene estudiantes con una matrícula activa."}
        </Aviso>
      </PantallaPrematricula>
    )
  }
  // Otro estudiante empieza sin el modo Cambiar del anterior.
  return (
    <PrematriculaEstudiante key={estudiante.matriculaId} matriculaId={estudiante.matriculaId} />
  )
}

function PrematriculaEstudiante({ matriculaId }: { matriculaId: number }) {
  const { data: p, isPending, error } = usePrematriculaQuery(matriculaId)
  const [editando, setEditando] = useState(false)

  if (isPending) return <Cargando />
  if (error || !p) {
    return (
      <PantallaPrematricula>
        <Aviso tono="warning">
          {error ? getErrorMessage(error) : "No se encontró la matrícula del estudiante."}
        </Aviso>
      </PantallaPrematricula>
    )
  }

  const modo = modoPrematricula(p, editando)
  if (modo === "vista")
    return <VistaPrematricula prematricula={p} onCambiar={() => setEditando(true)} />
  if (modo === "formulario") {
    // `key`: Cambiar abre con lo guardado; tras confirmar, la vista vuelve con los datos nuevos.
    return (
      <FormPrematricula
        key={String(editando)}
        prematricula={p}
        editando={editando}
        onCerrar={() => setEditando(false)}
      />
    )
  }
  return (
    <PantallaPrematricula>
      <TarjetaEstudiante prematricula={p} />
      <Aviso tono="info">
        {modo === "vencida"
          ? `El plazo de la prematrícula venció el ${fechaCorta(p.plazo)}: solo el establecimiento puede registrarla.`
          : `La prematrícula en línea aún no está habilitada para el período siguiente de ${p.estudiante}.`}
      </Aviso>
    </PantallaPrematricula>
  )
}
