import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { CheckIcon, CopyIcon, PaperPlaneTiltIcon, WarningIcon } from "@/components/ui/icons"

import {
  useEnviarPreliminar,
  useRegistrarValoracion,
  useUsarPreliminarComoBase,
  type BorradorValoracion,
  type CompetenciaEscrita,
} from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import type { ResultadoRegistroValoracion, Valoracion } from "@/features/evaluacion-desempeno/api/types"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { enumerar } from "@/features/evaluacion-desempeno/lib/ficha"

const Advertencia = () => <WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />

/**
 * Registrar la valoración final (D.2.FIC.6) o una intermedia (D.2.FIC.6a). Queda registrada y no se modifica (Regla
 * 17). Si hay cambios sin guardar, se guardan antes de registrar.
 */
export function DialogRegistrarValoracion({
  valoracion,
  evaluado,
  borrador,
  onClose,
  onHecho,
}: {
  valoracion: Valoracion
  evaluado: string
  /** Lo escrito, si cambió respecto de lo guardado. */
  borrador: BorradorValoracion | null
  onClose: () => void
  onHecho: (r: ResultadoRegistroValoracion) => void
}) {
  const registrar = useRegistrarValoracion()
  const final = valoracion.tipo === "VALORACION_FINAL"
  return (
    <DialogoConfirmar
      titulo={`Registrar la valoración ${final ? "final" : "intermedia"} de ${evaluado}`}
      iconoTitulo={<Advertencia />}
      accion="Registrar valoración"
      icono={<CheckIcon data-icon="inline-start" />}
      pendiente={registrar.isPending}
      error={registrar.error}
      onConfirmar={() => registrar.mutate({ valoracionId: valoracion.id, borrador }, { onSuccess: onHecho })}
      onClose={onClose}
    >
      <p>
        Quedará registrada y no podrá modificarse; solo cambia por un recurso resuelto o por anulación con motivo.
        {final ? null : " La evaluación sigue En seguimiento."}
      </p>
    </DialogoConfirmar>
  )
}

/**
 * Segunda valoración No satisfactoria consecutiva (D.2.FIC.15): el sistema solo avisa. El plan de desarrollo es
 * obligatorio y el seguimiento del plan del año anterior queda en la ficha.
 */
export function DialogAvisoConsecutiva({ evaluado, resultado, onClose }: { evaluado: string; resultado: ResultadoRegistroValoracion; onClose: () => void }) {
  const niveles = useLista("ED_NIVEL_DESEMPENO")
  return (
    <AlertDialog open onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Advertencia />
            Segunda valoración No satisfactoria consecutiva
          </AlertDialogTitle>
          <AlertDialogDescription render={<div className="flex flex-col gap-2" />}>
            <p>
              La valoración de <strong>{evaluado}</strong> queda registrada como <strong>{niveles.etiqueta(resultado.nivel)}</strong>. Es la segunda
              consecutiva{resultado.ciclosConsecutivos.length ? ` (ciclos ${enumerar(resultado.ciclosConsecutivos.map(String))})` : ""}.
            </p>
            <p>El plan de desarrollo es obligatorio y el seguimiento del plan del año anterior queda en la ficha.</p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose}>
            <CheckIcon data-icon="inline-start" />
            Entendido
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Usar la valoración preliminar como base (D.2.FIC.20c): confirmación azul. Copia puntajes y sustentos del apoyo al
 * borrador del evaluador; si ya había uno, se reemplaza y se puede deshacer justo después.
 */
export function DialogUsarComoBase({ valoracionId, autor, onClose, onHecho }: { valoracionId: number; autor: string; onClose: () => void; onHecho: () => void }) {
  const usar = useUsarPreliminarComoBase()
  return (
    <DialogoConfirmar
      titulo="Usar la valoración preliminar como base"
      iconoTitulo={<Advertencia />}
      accion="Usar como base"
      icono={<CopyIcon data-icon="inline-start" />}
      pendiente={usar.isPending}
      error={usar.error}
      onConfirmar={() => usar.mutate(valoracionId, { onSuccess: onHecho })}
      onClose={onClose}
    >
      <p>Se copiarán los puntajes y sustentos de {autor} a su borrador de la valoración. Podrá modificarlos antes de registrarla.</p>
      <p className="text-muted-foreground">Si ya había escrito un borrador, se reemplaza; podrá deshacerlo justo después.</p>
    </DialogoConfirmar>
  )
}

/**
 * Enviar la valoración preliminar al evaluador (D.2.FIC.20d). El aviso al evaluador y la Bitácora no llevan puntajes.
 * Se puede corregir y volver a enviar mientras no se registre la valoración final.
 */
export function DialogEnviarPreliminar({
  evaluacionId,
  evaluado,
  evaluador,
  competencias,
  onClose,
  onHecho,
}: {
  evaluacionId: number
  evaluado: string
  evaluador: string
  /** Lo escrito, si cambió respecto de lo guardado. */
  competencias: CompetenciaEscrita[] | null
  onClose: () => void
  onHecho: () => void
}) {
  const enviar = useEnviarPreliminar()
  return (
    <DialogoConfirmar
      titulo={`Enviar la valoración preliminar de ${evaluado}`}
      accion="Enviar al evaluador"
      icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
      pendiente={enviar.isPending}
      error={enviar.error}
      onConfirmar={() => enviar.mutate({ evaluacionId, competencias }, { onSuccess: onHecho })}
      onClose={onClose}
    >
      <p>
        {evaluador}, quien evalúa, la verá como insumo para su valoración. Puede corregirla mientras no se registre la valoración final.
      </p>
    </DialogoConfirmar>
  )
}
