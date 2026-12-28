import { Badge } from "@/components/ui/badge"
import { CaretDownIcon, CaretUpIcon, WarningIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { RatingSymbolView } from "@/features/establishment/academic-period/components/fields/rating-symbol"

import type {
  AsignaturaInforme,
  FilaInforme,
} from "@/features/academic-management/reports/api/types"
import { etiquetaPeriodo } from "@/features/academic-management/reports/utils/agrupar-filas"
import type { HomologadaSeleccionada } from "@/features/academic-management/reports/components/dialogs/dialog-homologada-origen"
import { NotaRecuperada } from "@/features/academic-management/reports/components/table/nota-recuperada"
import { formatNota } from "@/features/academic-management/reports/utils/formato-nota"

function ValorCualitativo({
  simbolo,
  valoracion,
  nombre,
}: {
  simbolo: string | null
  valoracion: string | null
  nombre: string
}) {
  // El símbolo de una escala cualitativa suele ser una IMAGEN (las caritas
  // de `TESCALA`), no un carácter: `RatingSymbolView` la resuelve y cae al
  // texto sola cuando el valor no es una imagen o no carga.
  if (simbolo) {
    return <RatingSymbolView value={simbolo} label={valoracion ?? nombre} className="mx-auto" />
  }
  return <span>{valoracion ?? "—"}</span>
}

/** Habilitación/Nivelación (Regla 68): R, la nota vigente que promedia y
 *  aprueba, encima; C, la original antes de recuperar, debajo. Si el docente
 *  recalificó después de consolidar, lo que se mueve es la C: al guardar, el
 *  backend recombina la R con la base nueva. */
function CeldaRecuperada({ asignatura }: { asignatura: AsignaturaInforme }) {
  const propone = asignatura.estado === "cambio_propuesto"
  const valor = (nota: number | null, valoracion: string | null, simbolo: string | null) =>
    asignatura.esNumerico ? (
      formatNota(nota)
    ) : (
      <ValorCualitativo simbolo={simbolo} valoracion={valoracion} nombre={asignatura.nombre} />
    )

  return (
    <NotaRecuperada
      vigente={valor(asignatura.nota, asignatura.valoracion, asignatura.simbolo)}
      original={valor(asignatura.notaOriginal, asignatura.valoracionOriginal, asignatura.simboloOriginal)}
      etiquetaVigente="R"
      etiquetaOriginal="C"
      extraOriginal={
        propone &&
        asignatura.esNumerico && (
          <span className="italic">
            → {asignatura.notaPropuesta != null ? formatNota(asignatura.notaPropuesta) : "sin nota"}
          </span>
        )
      }
      tooltip={
        propone
          ? "Nota recuperada (R) y original (C). El docente cambió la nota después de consolidar: al guardar, la recuperación se vuelve a aplicar sobre la nueva original."
          : "Nota recuperada (R) y nota original antes de la recuperación (C). El promedio usa la R."
      }
    />
  )
}

/** Regla 70 (fila Final): la final original junto a la de nivelación del área pendiente
 *  («5,2 → 7,0 Nivelada»), o «Pendiente» mientras no se nivele. No cambia el promedio. */
function CeldaNivelacion({
  asignatura,
  n,
}: {
  asignatura: AsignaturaInforme
  n: NonNullable<AsignaturaInforme["nivelacion"]>
}) {
  const texto = (nota: number | null, valoracion: string | null) =>
    asignatura.esNumerico ? formatNota(nota) : (valoracion ?? "—")
  const original = texto(asignatura.nota, asignatura.valoracion)
  return (
    <span className="inline-flex flex-col items-center leading-tight">
      <span className="tabular-nums">
        {n.estado === "NIVELADA" ? `${original} → ${texto(n.nota, n.valoracion)}` : original}
      </span>
      <span className={n.estado === "NIVELADA" ? "text-[10px] text-green" : "text-[10px] text-yellow"}>
        {n.estado === "NIVELADA" ? "Nivelada" : "Pendiente"}
      </span>
    </span>
  )
}

function CeldaAsignatura({ asignatura }: { asignatura: AsignaturaInforme | undefined }) {
  if (!asignatura || asignatura.estado === "sin_nota") {
    return <span className="text-muted-foreground">—</span>
  }

  // Configuración incompleta (sin criterio, escala…): no hay nota confiable
  // que mostrar ni consolidar; se explica el motivo.
  if (asignatura.errorConfiguracion) {
    return (
      <Tooltip>
        <TooltipTrigger
          className="inline-flex text-yellow outline-none"
          aria-label={`Error de configuración: ${asignatura.errorConfiguracion}`}
        >
          <WarningIcon className="size-4" />
        </TooltipTrigger>
        <TooltipContent>No se consolida: {asignatura.errorConfiguracion}</TooltipContent>
      </Tooltip>
    )
  }

  if (asignatura.estado === "final" && asignatura.nivelacion) {
    return <CeldaNivelacion asignatura={asignatura} n={asignatura.nivelacion} />
  }

  if (asignatura.conRecuperacion && asignatura.estado !== "requerido") {
    return <CeldaRecuperada asignatura={asignatura} />
  }

  if (!asignatura.esNumerico) {
    return (
      <ValorCualitativo
        simbolo={asignatura.simbolo}
        valoracion={asignatura.valoracion}
        nombre={asignatura.nombre}
      />
    )
  }

  if (asignatura.estado === "requerido") {
    const texto = asignatura.yaAsegurado
      ? "✓"
      : asignatura.alcanzable
        ? formatNota(asignatura.nota)
        : "*"
    const detalle = asignatura.yaAsegurado
      ? `Ya tiene asegurada ${asignatura.nombre}: no necesita nota en este período.`
      : asignatura.alcanzable
        ? `Nota mínima que debe sacar en este período para no perder ${asignatura.nombre}.`
        : `Ni sacando la nota máxima alcanzaría a aprobar ${asignatura.nombre} este año.`
    return (
      <Tooltip>
        <TooltipTrigger className="text-amber-600 italic outline-none dark:text-amber-500">
          {texto}
        </TooltipTrigger>
        <TooltipContent>{detalle}</TooltipContent>
      </Tooltip>
    )
  }

  if (asignatura.estado === "cambio_propuesto") {
    const subio =
      asignatura.notaPropuesta != null &&
      asignatura.nota != null &&
      asignatura.notaPropuesta > asignatura.nota
    return (
      <Tooltip>
        <TooltipTrigger className="inline-flex items-center gap-1 outline-none">
          <span className="font-medium">{formatNota(asignatura.nota)}</span>
          <span className="text-muted-foreground italic">
            {asignatura.notaPropuesta != null ? formatNota(asignatura.notaPropuesta) : "sin nota"}
          </span>
          {asignatura.notaPropuesta != null &&
            (subio ? (
              <CaretUpIcon className="size-3 text-green" />
            ) : (
              <CaretDownIcon className="size-3 text-red" />
            ))}
        </TooltipTrigger>
        <TooltipContent>
          {asignatura.notaPropuesta != null
            ? "El docente cambió la nota después de consolidar: primero la guardada, luego la propuesta."
            : "El docente dio de baja las actividades que sustentaban esta nota."}
        </TooltipContent>
      </Tooltip>
    )
  }

  const proyectada = asignatura.estado === "proyectada"
  return (
    <span
      className={cn(proyectada && "text-muted-foreground italic")}
      title={proyectada ? "Nota proyectada, sin consolidar" : undefined}
    >
      {formatNota(asignatura.nota)}
    </span>
  )
}

interface CeldaNotaProps {
  asignatura: AsignaturaInforme | undefined
  fila: FilaInforme
  onAbrirHomologada: (homologada: HomologadaSeleccionada) => void
}

const NOMBRE_MARCA = {
  P: "Proyectada: el período aún no tiene definitivas guardadas",
  M: "Mínima para aprobar",
  MC: "Menor calificación posible",
} as const

const textoSinCalificar = (causa: AsignaturaInforme["causaSinCalificar"]) =>
  causa ? `Sin calificar por el ${causa === "ESTUDIANTE" ? "estudiante" : "establecimiento"}` : "Sin calificar"

/** La nota con sus marcas: «Hom.» abre el origen, P/M explican de dónde sale, «SC» es sin calificar. */
export function CeldaNota({ asignatura, fila, onAbrirHomologada }: CeldaNotaProps) {
  if (asignatura?.estado === "sin_nota") {
    return (
      <Tooltip>
        <TooltipTrigger className="text-muted-foreground outline-none">SC</TooltipTrigger>
        <TooltipContent>{textoSinCalificar(asignatura.causaSinCalificar)}</TooltipContent>
      </Tooltip>
    )
  }
  const homologadaId = asignatura?.notaHomologadaId ?? null
  return (
    <span className="inline-flex items-center justify-center gap-1">
      {asignatura && homologadaId != null && (
        <Badge
          variant="outline"
          color="info"
          title={asignatura.corregida ? "Homologada (corregida)" : undefined}
          render={
            <button
              type="button"
              aria-label={`Ver origen de la definitiva homologada${asignatura.corregida ? " (corregida)" : ""} de ${asignatura.nombre}`}
              onClick={() =>
                onAbrirHomologada({
                  matriculaId: fila.matriculaId,
                  notaHomologadaId: homologadaId,
                  estudiante: fila.nombreCompleto,
                  asignatura: asignatura.nombre,
                  periodo: etiquetaPeriodo(fila),
                })
              }
            />
          }
        >
          {asignatura.corregida ? "Hom. (corregida)" : "Hom."}
        </Badge>
      )}
      <CeldaAsignatura asignatura={asignatura} />
      {asignatura?.marca && (
        <Tooltip>
          <TooltipTrigger render={<Badge variant="outline" color="neutral" />}>
            {asignatura.marca}
          </TooltipTrigger>
          <TooltipContent>
            {NOMBRE_MARCA[asignatura.marca]}
          </TooltipContent>
        </Tooltip>
      )}
    </span>
  )
}
