import { useState } from "react"

import { CampoAdjunto } from "@/components/campo-adjunto"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CheckIcon, FileDownloadOutlinedIcon, WarningCircleIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"

import {
  descargarPlantilla,
  usePeriodosImportacionQuery,
  useValidarImportacion,
  type TipoImportacion,
  type Validacion,
} from "@/features/coverage/matricula/api/importaciones"
import { CuerpoPaso, PiePaso } from "@/features/coverage/matricula/components/importar/marco-paso"
import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import { contarFilas } from "@/features/coverage/matricula/lib/contar-filas"
import { MAX_MB, plural } from "@/features/coverage/matricula/lib/importar-ui"

const EXPLICACION: Partial<Record<TipoImportacion, string>> = {
  BARRERAS: "La barrera se guarda en la matrícula del período: importe primero las matrículas.",
  SIMAT:
    "Cargue el reporte de matrícula contratada que descarga del SIMAT. No crea ni modifica matrículas ni reservas: guarda una foto con su fecha para la concordancia de registros.",
}

export function PasoArchivo({
  tipo,
  onArchivo,
  onCancelar,
  onValidado,
}: {
  tipo: TipoImportacion
  /** Avisa si hay un archivo elegido: cerrar el modal pide confirmación. */
  onArchivo: (hay: boolean) => void
  onCancelar: () => void
  onValidado: (v: Validacion) => void
}) {
  const { notify } = useNotify()
  const conPeriodo = tipo !== "SIMAT"
  const { data: periodos = [] } = usePeriodosImportacionQuery(conPeriodo)
  const [periodo, setPeriodo] = useState("")
  const [archivos, setArchivos] = useState<File[]>([])
  const [conteo, setConteo] = useState<{ archivo: File; filas: number | null } | null>(null)
  const [rechazo, setRechazo] = useState<string | null>(null)
  const validar = useValidarImportacion()
  const archivo = archivos[0]
  const filas = conteo && conteo.archivo === archivo ? conteo.filas : null
  const listo = Boolean(archivo) && (!conPeriodo || Boolean(periodo))

  const elegir = (f: File[]) => {
    setRechazo(null)
    validar.reset()
    setArchivos(f)
    onArchivo(Boolean(f[0]))
    if (f[0]) void contarFilas(f[0]).then((n) => setConteo({ archivo: f[0], filas: n }))
  }

  return (
    <>
      <CuerpoPaso>
        {EXPLICACION[tipo] && <p className="text-sm text-muted-foreground">{EXPLICACION[tipo]}</p>}
        <div className="grid gap-4">
          {rechazo && (
            <Alert variant="destructive">
              <WarningCircleIcon />
              <AlertTitle className="font-medium">{rechazo}</AlertTitle>
              <AlertDescription>Descargue la plantilla para ver las columnas esperadas.</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-x-4 gap-y-4 md:grid-cols-2">
            {conPeriodo && (
              <MatriculaSelectField
                id="importar-periodo"
                label="Período académico"
                required
                value={periodo}
                onChange={setPeriodo}
                options={periodos.map((p) => p.clave)}
                labelFor={(c) => periodos.find((p) => p.clave === c)?.nombre ?? c}
                description="Solo períodos Abiertos. El sistema no supone el período en curso."
              />
            )}
            <CampoAdjunto
              id="importar-archivo"
              label="Archivo"
              required
              archivos={archivos}
              onChange={(a) => elegir(a as File[])}
              accept=".xlsx,.csv,.txt"
              maxMb={MAX_MB}
              placeholder="Seleccione o arrastre el archivo"
              descripcion={
                archivo
                  ? `${filas != null ? `${plural(filas, "fila", "filas")}. ` : ""}Listo para validar; todavía no se guarda nada.`
                  : undefined
              }
            />
          </div>
        </div>
      </CuerpoPaso>
      <PiePaso nota="Los campos marcados con * son obligatorios">
        <Button variant="outline" color="neutral" onClick={onCancelar} disabled={validar.isPending}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button
          variant="outline"
          color="neutral"
          onClick={() => descargarPlantilla(tipo).catch((e) => notify(getErrorMessage(e), { variant: "error" }))}
        >
          <FileDownloadOutlinedIcon data-icon="inline-start" />
          Descargar plantilla
        </Button>
        <Button
          disabled={!listo || validar.isPending}
          onClick={() =>
            validar.mutate(
              { tipo, periodo: conPeriodo ? periodo : null, archivo },
              {
                onSuccess: onValidado,
                // El archivo rechazado se descarta (C.1.IMP.2b).
                onError: (e) => {
                  elegir([])
                  setRechazo(getErrorMessage(e))
                },
              },
            )
          }
        >
          {validar.isPending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
          Validar archivo
        </Button>
      </PiePaso>
    </>
  )
}
