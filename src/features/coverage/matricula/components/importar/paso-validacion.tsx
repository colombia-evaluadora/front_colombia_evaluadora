import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  FileDownloadOutlinedIcon,
  InfoIcon,
  WarningIcon,
} from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"

import {
  descargarErrores,
  useConfirmarImportacion,
  type ResultadoImportacion,
  type TipoImportacion,
  type Validacion,
} from "@/features/coverage/matricula/api/importaciones"
import { CuerpoPaso, PiePaso } from "@/features/coverage/matricula/components/importar/marco-paso"
import { columnasValidacion } from "@/features/coverage/matricula/components/importar/columnas-validacion"
import { ResumenImportacion } from "@/features/coverage/matricula/components/importar/resumen-importacion"
import { TablaImportacion } from "@/features/coverage/matricula/components/importar/tabla-importacion"
import {
  AYUDA_SOLO_PLATAFORMA,
  RESULTADO_UI,
  RESUMEN,
  TITULO_TARJETA,
  enumerar,
  kb,
  plural,
} from "@/features/coverage/matricula/lib/importar-ui"

export function PasoValidacion({
  tipo,
  validacion: v,
  conRevision,
  volver,
  continuar,
  onConfirmado,
}: {
  tipo: TipoImportacion
  validacion: Validacion
  conRevision: boolean
  volver: () => void
  continuar: () => void
  onConfirmado: (r: ResultadoImportacion) => void
}) {
  const { notify } = useNotify()
  const confirmar = useConfirmarImportacion()
  const errores = v.resumen.CON_ERROR ?? 0
  const diferencias = v.resumen.CON_DIFERENCIAS ?? 0
  const simat = tipo === "SIMAT"
  const claves = RESUMEN[simat ? "SIMAT" : "PLATAFORMA"]
  const totalArchivo = claves
    .filter((k) => k !== "SOLO_PLATAFORMA")
    .reduce((s, k) => s + (v.resumen[k] ?? 0), 0)
  const nadaQueImportar = !simat && errores === totalArchivo
  const soloPlataforma = v.resumen.SOLO_PLATAFORMA ?? 0

  return (
    <>
      <CuerpoPaso>
        <p className="text-sm text-muted-foreground">
          {v.archivo} · {kb(v.tamanoBytes)} · {plural(totalArchivo, "fila", "filas")}
        </p>
        {!v.veSensible && (
          <Alert variant="info">
            <InfoIcon />
            <AlertDescription>
              Como Administrador territorial usted ve solo las cantidades y los errores.{" "}
              {diferencias === 1
                ? "La diferencia de barreras se conserva como está"
                : `Las ${diferencias.toLocaleString("es-CO")} diferencias de barreras se conservan como están`}
              , sin paso de revisión, y las filas con error no se importan. La barrera de cada estudiante la ve el
              Profesional de orientación de su establecimiento.
            </AlertDescription>
          </Alert>
        )}
        {v.columnasIgnoradas.length > 0 && (
          <Alert variant="warning">
            <WarningIcon />
            <AlertDescription>
              {v.columnasIgnoradas.length === 1 ? "Se ignoró" : "Se ignoraron"} {plural(v.columnasIgnoradas.length, "columna", "columnas")} que el sistema no reconoce:{" "}
              {enumerar(v.columnasIgnoradas.map((c) => `«${c}»`))}.
            </AlertDescription>
          </Alert>
        )}
        <ErrorNoticeBanner error={confirmar.error} />

        <ResumenImportacion
          items={claves.map((k) => ({
            label: TITULO_TARJETA[k] ?? RESULTADO_UI[k].label,
            valor: v.resumen[k] ?? 0,
            nota: k === "NUEVO" && v.conAdvertencia ? `${v.conAdvertencia} de ellas con advertencia` : undefined,
            ayuda: k === "SOLO_PLATAFORMA" ? AYUDA_SOLO_PLATAFORMA : undefined,
          }))}
        >
          {simat
            ? `Las ${plural(totalArchivo, "fila del archivo se reparte", "filas del archivo se reparten")} en las cuatro primeras categorías; ${soloPlataforma === 1 ? "el de" : `los ${soloPlataforma.toLocaleString("es-CO")} de`} «Solo en la plataforma» no ${soloPlataforma === 1 ? "está" : "están"} en el archivo.`
            : errores > 0
              ? errores === 1
                ? "La fila con error no se importará; descárguela para corregirla."
                : `Las ${errores.toLocaleString("es-CO")} filas con error no se importarán; descárguelas para corregirlas.`
              : "No hay filas con error."}
        </ResumenImportacion>

        <TablaImportacion
          id="importar-validacion-buscar"
          placeholder="Buscar por documento o estudiante"
          filas={v.filas}
          columns={columnasValidacion(tipo, tipo === "BARRERAS" && v.veSensible)}
          getRowId={(r) => `${r.fila}-${r.documento}`}
          textoBuscable={(r) => `${r.documento} ${r.estudiante}`}
          filtros={
            v.veSensible
              ? [
                  {
                    key: "resultado",
                    label: "Resultado",
                    opciones: claves.map((k) => ({ value: k, label: RESULTADO_UI[k].label })),
                    valor: (r) => r.resultado,
                  },
                ]
              : []
          }
          emptyMessage="No hay filas en el archivo."
          columnVisibilityStorageKey={`matricula-importar-validacion-${tipo.toLowerCase()}-column-visibility`}
        />
      </CuerpoPaso>
      <PiePaso>
        <Button variant="outline" color="neutral" onClick={volver} disabled={confirmar.isPending}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver
        </Button>
        {errores > 0 && (
          <Button
            variant="outline"
            color="neutral"
            onClick={() => descargarErrores(v.id).catch((e) => notify(getErrorMessage(e), { variant: "error" }))}
          >
            <FileDownloadOutlinedIcon data-icon="inline-start" />
            Descargar errores
          </Button>
        )}
        {conRevision ? (
          <Button disabled={nadaQueImportar} onClick={continuar}>
            Continuar a la revisión
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        ) : (
          <Button
            disabled={confirmar.isPending || nadaQueImportar}
            onClick={() => confirmar.mutate({ id: v.id, delArchivo: [] }, { onSuccess: onConfirmado })}
          >
            {confirmar.isPending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            {simat ? "Confirmar carga" : "Confirmar importación"}
          </Button>
        )}
      </PiePaso>
    </>
  )
}
