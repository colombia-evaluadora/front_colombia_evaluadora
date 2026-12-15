import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { SelectOpciones } from "@/components/select-opciones"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"
import { toDigitsOnly } from "@/lib/text-input"
import { cn } from "@/lib/utils"
import { useAccionProceso, useValoracionQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { CriterioValoracion, EleccionProceso, FilaValoracion, Proceso, Valoracion } from "@/features/comunicaciones/procesos/api/procesos"
import { formatoTotal, totalValoracion } from "@/features/comunicaciones/procesos/lib/valoracion"

const MAX_FUNDAMENTO = 1000

/** «Ana María Pérez Gil» → «Ana Pérez»: nombre y primer apellido (si hay cuatro palabras, la tercera). */
function nombreCorto(nombre: string | null | undefined) {
  const partes = (nombre ?? "").trim().split(/\s+/).filter(Boolean)
  if (partes.length <= 2) return partes.join(" ")
  return `${partes[0]} ${partes[partes.length >= 4 ? 2 : 1]}`
}

const claveFila = (f: FilaValoracion) => `${f.postulacion}:${f.evaluador}`

/**
 * M.4.COM.1 (Informe 9.7): valoración por comité de una elección. El evaluador autorizado (o el sustituto
 * asignado) puntúa por criterio a cada candidatura habilitada y escribe el fundamento; su total es
 * Σ (puntaje / puntaje máximo × peso), en escala 0-100. Si es candidato, su fila queda con impedimento
 * (Regla 7). El administrador ve cuántas valoraciones están completas, asigna sustitutos y el resultado
 * final (promedio) cuando todas lo están: una faltante no cuenta como cero.
 */
export function ValoracionPanel({ proceso, e }: { proceso: Proceso; e: EleccionProceso }) {
  const q = useValoracionQuery(e.id)
  if (q.isPending) return <Spinner className="my-4" />
  if (q.isError) return <p className="py-4 text-sm text-red">{getErrorMessage(q.error)}</p>
  const v = q.data?.[0]
  if (!v) return <p className="py-4 text-sm text-muted-foreground">No hay datos de valoración.</p>
  return (
    <div className="flex flex-col gap-4 py-2">
      {v.evaluador && <TarjetaEvaluador key={v.congeladaEn ?? "nueva"} v={v} />}
      {v.evaluadores.length > 0 && <EstadoValoracion proceso={proceso} v={v} />}
      {!v.evaluador && v.evaluadores.length === 0 && (
        <p className="text-sm text-muted-foreground">Aún no hay evaluadores autorizados para esta elección.</p>
      )}
    </div>
  )
}

function TarjetaEvaluador({ v }: { v: Valoracion }) {
  const m = useAccionProceso()
  const { notify } = useNotify()
  const [puntajes, setPuntajes] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(v.filas.map((f) => [claveFila(f), v.criterios.map((_, i) => (f.puntajes?.[i] != null ? String(f.puntajes[i]) : ""))])),
  )
  const [fundamento, setFundamento] = useState(v.fundamento ?? "")
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const enDecision = v.etapa === "DECISION"
  const usuario = useUser()
  const propio = v.filas.find((f) => !f.sustitucion)
  const evaluadorNombre = nombreCorto(propio?.evaluadorNombre ?? usuario.data?.name)

  const cambiar = (clave: string, i: number, valor: string, maximo: number) => {
    const digitos = toDigitsOnly(valor, 4)
    const acotado = digitos === "" ? "" : String(Math.min(Number(digitos), maximo))
    setPuntajes((prev) => ({ ...prev, [clave]: (prev[clave] ?? []).map((p, j) => (j === i ? acotado : p)) }))
  }
  const editables = v.filas.filter((f) => !f.impedimento)
  const parciales = editables.filter((f) => {
    const p = puntajes[claveFila(f)] ?? []
    return p.some((x) => x !== "") && p.some((x) => x === "")
  })
  const completas = editables.filter((f) => (puntajes[claveFila(f)] ?? []).every((x) => x !== ""))
  const sinFundamento = !fundamento.trim()

  const guardar = () => {
    setIntento(true)
    setError(null)
    if (sinFundamento) return setError("Escriba el fundamento de la valoración.")
    if (parciales.length > 0) return setError("Complete el puntaje de todos los criterios en cada candidato que valore.")
    if (completas.length === 0) return setError("Registre el puntaje de al menos un candidato.")
    m.mutate(
      {
        ruta: `/elecciones/${v.eleccion}/valoracion`,
        metodo: "put",
        cuerpo: {
          FUNDAMENTO: fundamento.trim(),
          FILAS: completas.map((f) => ({
            POSTULACION: f.postulacion,
            ...(f.sustitucion ? { EVALUADOR: f.evaluador } : {}),
            PUNTAJES: (puntajes[claveFila(f)] ?? []).map(Number),
          })),
        },
      },
      {
        onSuccess: () => notify("Valoración guardada."),
        onError: (x) => setError(getErrorMessage(x)),
      },
    )
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border p-4">
      <header className="flex flex-col gap-0.5">
        <h3 className="text-base font-semibold">Valoración · {v.nombre}</h3>
        <p className="text-sm text-muted-foreground">Evaluador: {evaluadorNombre || "—"}</p>
      </header>
      {!enDecision && (
        <p className="text-sm text-muted-foreground">La valoración se registra en la etapa de decisión, con la lista definitiva publicada.</p>
      )}
      {error && <p role="alert" className="rounded-md bg-red-22 px-3 py-2 text-sm text-red">{error}</p>}
      {v.filas.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay candidaturas habilitadas para valorar.</p>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Candidato</TableHead>
                {v.criterios.map((c) => (
                  <TableHead key={c.nombre} className="text-center">
                    <TituloConAyuda
                      titulo={`${c.nombre} (${c.peso} %)`}
                      ayuda={`${c.descriptor ? `${c.descriptor}. ` : ""}Puntaje de 0 a ${c.puntajeMaximo ?? "—"}.`}
                    />
                  </TableHead>
                ))}
                <TableHead className="text-center">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {v.filas.map((f) => {
                const clave = claveFila(f)
                const valores = puntajes[clave] ?? []
                const total = f.impedimento ? null : totalValoracion(valores, v.criterios)
                return (
                  <TableRow key={clave} className={cn(f.impedimento && "opacity-50")}>
                    <TableCell>
                      <p className="font-medium">{f.candidato}</p>
                      {f.sustitucion && <p className="text-xs text-muted-foreground">En sustitución de {f.evaluadorNombre}</p>}
                      {f.impedimento && (
                        <Badge variant="soft" color="neutral" className="mt-1">Impedimento</Badge>
                      )}
                    </TableCell>
                    {v.criterios.map((c, i) => (
                      <TableCell key={c.nombre} className="text-center">
                        <CeldaPuntaje
                          id={`puntaje-${clave}-${i}`}
                          criterio={c}
                          candidato={f.candidato}
                          valor={valores[i] ?? ""}
                          disabled={f.impedimento || !enDecision || m.isPending}
                          invalido={intento && parciales.includes(f) && (valores[i] ?? "") === ""}
                          onChange={(x) => cambiar(clave, i, x, c.puntajeMaximo ?? 0)}
                        />
                      </TableCell>
                    ))}
                    <TableCell className="text-center font-medium tabular-nums">{f.impedimento ? "—" : formatoTotal(total)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <Field variant="outlined" data-invalid={(intento && sinFundamento) || undefined}>
        <FieldLabel htmlFor={`fundamento-${v.eleccion}`}>
          Fundamento de la valoración <span className="text-red">*</span>
        </FieldLabel>
        <Textarea placeholder="Agregar"
          id={`fundamento-${v.eleccion}`}
          className={TEXTAREA_OUTLINED}
          value={fundamento}
          maxLength={MAX_FUNDAMENTO}
          disabled={!enDecision || m.isPending}
          aria-invalid={(intento && sinFundamento) || undefined}
          onChange={(x) => setFundamento(x.target.value)}
        />
        <CharacterCounter value={fundamento} max={MAX_FUNDAMENTO} />
      </Field>
      <div className="flex items-center justify-end gap-2">
        <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios.</p>
        <Button disabled={!enDecision || m.isPending} onClick={guardar}>
          <FloppyDiskIcon data-icon="inline-start" />
          Guardar
        </Button>
      </div>
    </section>
  )
}

function CeldaPuntaje({ id, criterio, candidato, valor, disabled, invalido, onChange }: {
  id: string
  criterio: CriterioValoracion
  candidato: string
  valor: string
  disabled: boolean
  invalido: boolean
  onChange: (valor: string) => void
}) {
  return (
    <Input
      id={id}
      aria-label={`${criterio.nombre} de ${candidato} (0 a ${criterio.puntajeMaximo ?? "—"})`}
      inputMode="numeric"
      className="mx-auto w-20 text-center tabular-nums"
      placeholder={`0-${criterio.puntajeMaximo ?? ""}`}
      value={valor}
      disabled={disabled}
      aria-invalid={invalido || undefined}
      onChange={(x) => onChange(x.target.value)}
    />
  )
}

/** Panel del administrador (y selectores): avance «n de m valoraciones», sustitutos y resultado final. */
function EstadoValoracion({ proceso, v }: { proceso: Proceso; v: Valoracion }) {
  const admin = proceso.misFunciones.includes("ADMINISTRADOR")
  const m = useAccionProceso()
  const { notify } = useNotify()
  const [sustitutos, setSustitutos] = useState<Record<number, string>>({})
  const selectores = proceso.funciones.filter((f) => f.funcion === "SELECTOR")
  const asignar = (evaluador: number) => {
    const sustituto = Number(sustitutos[evaluador])
    if (!sustituto) return
    m.mutate(
      { ruta: `/elecciones/${v.eleccion}/valoracion/sustituto`, metodo: "put", cuerpo: { EVALUADOR: evaluador, SUSTITUTO: sustituto } },
      {
        onSuccess: () => notify("Sustituto asignado."),
        onError: (x) => notify(getErrorMessage(x), { variant: "error" }),
      },
    )
  }
  return (
    <section className="flex flex-col gap-3 rounded-lg border p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">Estado de la valoración</h3>
        <Badge variant="soft" color={v.completas === v.requeridas ? "success" : "warning"}>
          {v.completas} de {v.requeridas} {v.requeridas === 1 ? "valoración" : "valoraciones"}
        </Badge>
      </header>
      {v.congeladaEn && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <LockIcon className="size-3.5" aria-hidden />
          Criterios, pesos y evaluadores congelados desde {new Date(v.congeladaEn).toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Bogota" })}.
        </p>
      )}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Evaluador</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Impedimento</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {v.evaluadores.map((ev) => (
              <TableRow key={ev.id}>
                <TableCell>{ev.nombre}</TableCell>
                <TableCell>
                  <Badge variant="soft" color={ev.completa ? "success" : "neutral"}>{ev.completa ? "Completa" : "Pendiente"}</Badge>
                </TableCell>
                <TableCell>
                  {!ev.impedimento ? "—" : ev.sustituto && !admin ? `Sustituto: ${ev.sustituto.nombre}` : !admin ? "Sin sustituto" : (
                    <div className="flex flex-wrap items-end gap-2">
                      <Field variant="outlined" className="w-64">
                        <FieldLabel htmlFor={`sustituto-${ev.id}`}>Sustituto</FieldLabel>
                        <SelectOpciones
                          id={`sustituto-${ev.id}`}
                          value={sustitutos[ev.id] ?? (ev.sustituto ? String(ev.sustituto.id) : "")}
                          onValueChange={(x) => setSustitutos((s) => ({ ...s, [ev.id]: x }))}
                          opciones={selectores.filter((s) => s.usuario !== ev.id).map((s) => ({ value: String(s.usuario), label: s.nombre }))}
                        />
                      </Field>
                      <Button size="sm" disabled={m.isPending || !sustitutos[ev.id] || v.etapa !== "DECISION"} onClick={() => asignar(ev.id)}>
                        Asignar
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {v.resultados.length > 0 ? (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Candidato</TableHead>
                <TableHead className="text-center">
                  <TituloConAyuda titulo="Resultado final" ayuda="Promedio de los totales de todos los evaluadores, de 0 a 100." />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {v.resultados.map((r) => (
                <TableRow key={r.postulacion}>
                  <TableCell>{r.candidato}</TableCell>
                  <TableCell className="text-center tabular-nums">{formatoTotal(r.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">El resultado final se muestra cuando todos los evaluadores completen su valoración.</p>
      )}
    </section>
  )
}
