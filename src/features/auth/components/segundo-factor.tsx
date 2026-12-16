import { useEffect, useState } from "react"
import QRCode from "qrcode"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CheckIcon, FileDownloadOutlinedIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import type { ConfiguracionApp } from "@/features/auth/api/segundo-factor"

const PASOS = ["Escanear", "Confirmar", "Códigos de respaldo"]

/** Pasos de la configuración (U.5.DOS.3): los anteriores al activo van con ✓. */
export function PasosConfiguracion({ activo }: { activo: 1 | 2 | 3 }) {
  return (
    <ol className="flex items-center justify-center gap-2 text-xs" aria-label="Pasos de la configuración">
      {PASOS.map((nombre, i) => {
        const numero = i + 1
        const hecho = numero < activo
        const estilo = hecho
          ? "border-green bg-green text-white"
          : numero === activo
            ? "border-primary bg-primary text-white"
            : "text-muted-foreground"
        return (
          <li key={nombre} className="flex items-center gap-2" aria-current={numero === activo ? "step" : undefined}>
            <span className={`flex size-6 items-center justify-center rounded-full border font-semibold ${estilo}`}>
              {hecho ? <CheckIcon className="size-4" aria-hidden="true" /> : numero}
            </span>
            <span className={numero === activo ? "font-semibold" : "text-muted-foreground"}>{nombre}</span>
            {numero < PASOS.length && <span className="bg-border h-px w-4" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}

function agruparClave(secreto: string) {
  return secreto.replace(/\s+/g, "").replace(/(.{4})(?=.)/g, "$1 ")
}

/** QR de la app de autenticación + la clave para escribirla a mano (U.5.DOS.3). */
export function QrApp({ config }: { config: ConfiguracionApp }) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    QRCode.toDataURL(config.uri, { margin: 1, width: 192 })
      .then((url) => vigente && setSrc(url))
      .catch(() => vigente && setSrc(null))
    return () => {
      vigente = false
    }
  }, [config.uri])

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
      {src ? (
        <img src={src} alt="Código QR para la app de autenticación" className="size-44 rounded-lg border bg-white p-1" />
      ) : (
        <Skeleton className="size-44 rounded-lg" />
      )}
      <div className="text-sm">
        <p>
          1. Abra su app de autenticación (p. ej. Google Authenticator o Microsoft Authenticator) y escanee el
          código.
        </p>
        <p className="text-muted-foreground mt-2">
          ¿No puede escanear? Clave: <span className="font-mono font-semibold tracking-wider">{agruparClave(config.secreto)}</span>
        </p>
      </div>
    </div>
  )
}

interface CodigosRespaldoProps {
  codigos: string[]
  /** Casilla «Ya guardé mis códigos» (13.3): parte sin marcar y habilita el botón Listo de quien la usa. */
  guardados: boolean
  onGuardadosChange: (guardados: boolean) => void
}

/** Los 10 códigos de respaldo, que solo se muestran esta vez. */
export function CodigosRespaldo({ codigos, guardados, onGuardadosChange }: CodigosRespaldoProps) {
  function descargar() {
    const texto = [
      "Colombia Evaluadora — códigos de respaldo de la verificación en dos pasos",
      "Cada código sirve una sola vez. Guárdelos en un lugar seguro.",
      "",
      ...codigos,
    ].join("\n")
    const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "codigos-de-respaldo.txt"
    a.click()
    URL.revokeObjectURL(url)
  }

  function imprimir() {
    const w = window.open("", "_blank", "width=480,height=640")
    if (!w) return
    w.document.title = "Códigos de respaldo"
    const pre = w.document.createElement("pre")
    pre.style.font = "16px monospace"
    pre.textContent = ["Códigos de respaldo — Colombia Evaluadora", "", ...codigos].join("\n")
    w.document.body.appendChild(pre)
    w.print()
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border p-3">
        <p className="mb-2 text-sm font-semibold">Códigos de respaldo</p>
        <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
          {codigos.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" color="primary" onClick={descargar}>
          <FileDownloadOutlinedIcon data-icon="inline-start" />
          Descargar
        </Button>
        <Button variant="outline" color="primary" onClick={imprimir}>
          Imprimir
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">Cada código sirve una sola vez. Guárdelos en un lugar seguro.</p>
      <label htmlFor="codigos-guardados" className="flex w-fit cursor-pointer items-center gap-2 text-sm">
        <Checkbox
          id="codigos-guardados"
          checked={guardados}
          onCheckedChange={(checked) => onGuardadosChange(checked === true)}
        />
        Ya guardé mis códigos
      </label>
    </div>
  )
}
