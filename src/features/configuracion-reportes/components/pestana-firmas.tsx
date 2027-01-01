import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, InfoIcon, PersonAddIcon } from "@/components/ui/icons"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"

import type { DocumentoRef, Encargado, Firmante, FirmasDocumento } from "@/features/configuracion-reportes/api/types"
import { DialogEncargado } from "@/features/configuracion-reportes/components/dialog-encargado"
import { DialogFirmante } from "@/features/configuracion-reportes/components/dialog-firmante"
import { ListaEncargados } from "@/features/configuracion-reportes/components/lista-encargados"
import { TablaFirmantes } from "@/features/configuracion-reportes/components/tabla-firmantes"
import { encargadoVigente, fechaCorta, hoyISO, ordenarFirmantes, puedeAgregarFirmante, tieneEncargado } from "@/features/configuracion-reportes/lib/firmas"

const AYUDA_FIJAS = "Las firmas de este documento las fija la plantilla base: no se cambian los firmantes, no se agregan otros y no admiten firmante encargado."
const AYUDA_NO_AJUSTABLE = "La plantilla base no permite ajustar las firmas de este documento."

type Dialogo = { tipo: "firmante"; firmante: Firmante | null } | { tipo: "encargado"; encargado: Encargado | null } | null

/**
 * Pestaña Firmas (R.1.FIR.1 a 4): hasta 3 firmantes, el firmante encargado y el aviso del encargado vigente. En los
 * documentos de firmas fijas (Regla 3) es de solo lectura: sin botones ni acciones por fila y sin encargado.
 */
export function PestanaFirmas({
  documento,
  firmas,
  firmantes,
  encargados,
  soloConsulta,
  onFirmantes,
  onEncargados,
}: {
  documento: DocumentoRef
  firmas: FirmasDocumento
  firmantes: Firmante[]
  encargados: Encargado[]
  /** Quien consulta sin escribir (Superadministrador): se ve todo, sin controles. */
  soloConsulta: boolean
  onFirmantes: (firmantes: Firmante[]) => void
  onEncargados: (encargados: Encargado[]) => void
}) {
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const bloqueadaPorBase = firmas.soloLectura || !firmas.ajustable
  const editable = !soloConsulta && !bloqueadaPorBase
  const hoy = hoyISO()
  const vigente = encargadoVigente(encargados, hoy)
  const titular = vigente ? firmantes.find((f) => f.cargo === vigente.cargo) : undefined
  const cargoTitular = titular?.cargoMostrado ?? vigente?.cargoNombre ?? ""
  // «la Rectora firma como…», como el prototipo; los cargos masculinos van con «el».
  const articulo = (cargo: string) => (/a$/i.test(cargo.trim()) ? "la" : "el")

  const guardarFirmante = (nuevo: Firmante) => {
    const reemplazado = dialogo?.tipo === "firmante" ? dialogo.firmante : null
    onFirmantes(ordenarFirmantes([...firmantes.filter((f) => f !== reemplazado), nuevo]))
    setDialogo(null)
  }
  const guardarEncargado = (nuevo: Encargado) => {
    const reemplazado = dialogo?.tipo === "encargado" ? dialogo.encargado : null
    onEncargados([nuevo, ...encargados.filter((e) => e !== reemplazado)])
    setDialogo(null)
  }

  return (
    <section className="flex flex-col gap-4 pt-4 pb-6" aria-label="Firmas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold">
          {bloqueadaPorBase ? (
            <TituloConAyuda titulo="Firmantes" ayuda={firmas.soloLectura ? AYUDA_FIJAS : AYUDA_NO_AJUSTABLE} />
          ) : (
            `Firmantes (máximo ${firmas.maximo})`
          )}
        </h2>
        {bloqueadaPorBase && (
          <Badge variant="soft" color="neutral">
            Solo lectura
          </Badge>
        )}
        {editable && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              color="neutral"
              size="sm"
              disabled={!firmantes.some((f) => f.cargo && f.cargo !== "RESPONSABLE_GRUPO")}
              onClick={() => setDialogo({ tipo: "encargado", encargado: null })}
            >
              <PersonAddIcon data-icon="inline-start" />
              Firmante encargado
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!puedeAgregarFirmante(firmantes, firmas.maximo)}
              onClick={() => setDialogo({ tipo: "firmante", firmante: null })}
            >
              <ControlPointIcon data-icon="inline-start" />
              Agregar firmante
            </Button>
          </div>
        )}
      </div>

      <TablaFirmantes
        firmantes={firmantes}
        encargados={encargados}
        editable={editable}
        onModificar={(f) => setDialogo({ tipo: "firmante", firmante: f })}
        onQuitar={(f) => onFirmantes(firmantes.filter((x) => x !== f))}
      />

      {encargados.length > 0 && (
        <ListaEncargados
          encargados={encargados}
          hoy={hoy}
          editable={editable}
          onModificar={(e) => setDialogo({ tipo: "encargado", encargado: e })}
          onQuitar={(e) => onEncargados(encargados.filter((x) => x !== e))}
        />
      )}

      {vigente && (
        <Alert variant="info">
          <InfoIcon aria-hidden="true" />
          <AlertDescription>
            <strong>Encargado vigente:</strong> {articulo(cargoTitular)} {cargoTitular} firma como {vigente.funcionario}, «{vigente.cargoMostrado}», del{" "}
            {fechaCorta(vigente.desde)} al {fechaCorta(vigente.hasta)}.
          </AlertDescription>
        </Alert>
      )}

      {dialogo?.tipo === "firmante" && (
        <DialogFirmante
          documento={documento}
          firmante={dialogo.firmante}
          firmantes={firmantes}
          maximo={firmas.maximo}
          cargoFijo={dialogo.firmante != null && tieneEncargado(dialogo.firmante.cargo, encargados)}
          onGuardar={guardarFirmante}
          onClose={() => setDialogo(null)}
        />
      )}
      {dialogo?.tipo === "encargado" && (
        <DialogEncargado
          documento={documento}
          encargado={dialogo.encargado}
          encargados={encargados}
          firmantes={firmantes}
          onGuardar={guardarEncargado}
          onClose={() => setDialogo(null)}
        />
      )}
    </section>
  )
}
