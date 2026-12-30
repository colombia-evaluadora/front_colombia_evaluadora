import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { WarningCircleIcon } from "@/components/ui/icons"
import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { useEjecutarPiar } from "@/features/gestion-estudiantil/inclusion/piar/api/mutations/piar"
import { useParticipantesOpcionQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"

import { FormDialogPiar } from "@/features/gestion-estudiantil/inclusion/piar/components/form-dialog-piar"
import type { DialogoProps } from "@/features/gestion-estudiantil/inclusion/piar/components/dialogos/tipos"
import { nulo, texto } from "@/features/gestion-estudiantil/inclusion/piar/components/dialogos/tipos"
import { noAnteriorA, noPosteriorAHoy } from "@/features/gestion-estudiantil/inclusion/piar/utils/validaciones-piar"
import { claveElemento, textosFaltantes } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"

const CAMPOS_AJUSTE = [
  { value: "META", label: "Meta de aprendizaje" },
  { value: "AJUSTE", label: "Ajuste" },
  { value: "BARRERA_CONCRETA", label: "Barrera concreta" },
  { value: "RECURSOS", label: "Recursos" },
  { value: "APOYOS_REQUERIDOS", label: "Apoyos requeridos" },
]

export function DialogosActa({ piar, dialogo, onClose, pendiente }: DialogoProps) {
  const ejecutar = useEjecutarPiar()
  const estudiante = piar.estudiante.nombre
  const tiposPersona = useCatalogo("TIPO_PERSONA_ACTA")
  const calidades = useCatalogo("CALIDAD_PARTICIPACION_PIAR")
  const firmas = useCatalogo("ESTADO_FIRMA")
  const medios = useCatalogo("MEDIO_ENTREGA_PIAR")
  const tiposCambio = useCatalogo("TIPO_CAMBIO_PIAR")
  const personas = useParticipantesOpcionQuery(piar.id, dialogo?.tipo === "participante" || dialogo?.tipo === "antecedente").data ?? []
  const version = piar.version_actual
  const versionFirma = dialogo.tipo === "participante" && dialogo.version ? dialogo.version : version?.id
  const comunes = { onClose, abierto: true }

  switch (dialogo.tipo) {
    case "participante": {
      const externo = tiposPersona.find((t) => t.codigo === "PERSONA_EXTERNA")?.value
      const firmo = firmas.find((f) => f.codigo === "FIRMO")?.value
      const otra = calidades.find((c) => c.codigo === "OTRA")?.value
      const codigoTipo = (value: string) => tiposPersona.find((t) => t.value === value)?.codigo
      const fila = dialogo.fila
      return (
        <FormDialogPiar
          {...comunes}
          titulo={fila ? `Modificar participante — ${fila.nombre}` : "Agregar participante — Acta de acuerdo"}
          confirmar={fila ? "Guardar" : "Agregar"}
          inicial={{
            tipo: tiposPersona.find((t) => t.codigo === fila?.tipo_persona)?.value,
            calidad: fila?.calidad.id.toString(),
            otra: fila?.otra_calidad,
            compromisos: fila?.compromisos,
            firmar: fila && !fila.debe_firmar ? "NO" : "SI",
            firma: dialogo.firmando ? firmo : firmas.find((f) => f.codigo === (fila?.estado_firma ?? "PENDIENTE"))?.value,
            fecha_firma: fila?.fecha_firma,
            externo_nombre: fila?.tipo_persona === "PERSONA_EXTERNA" ? fila.nombre : "",
            externo_id: fila?.externo_identificacion,
            persona: "",
          }}
          archivos={{ label: "Soporte individual", max: 1, ayuda: fila?.fk_tarchivo_firma ? "Ya tiene un soporte; cárguelo solo para reemplazarlo." : "Opcional: el acta firmada acredita la firma. PDF o imagen, máximo 10 MB" }}
          campos={[
            { name: "tipo", label: "Tipo de persona", kind: "select", required: true, options: tiposPersona },
            { name: "persona", label: "Persona registrada", kind: "select", required: !fila, visible: (v) => !fila && Boolean(v.tipo) && v.tipo !== externo, options: (v) => personas.flatMap((p, i) => (p.tipo_persona === codigoTipo(v.tipo) ? [{ value: String(i), label: p.detalle ? `${p.nombre} · ${p.detalle}` : p.nombre }] : [])) },
            { name: "externo_nombre", label: "Persona externa", kind: "texto", required: true, max: 150, visible: (v) => v.tipo === externo },
            { name: "externo_id", label: "Identificación", kind: "texto", min: 3, max: 150, visible: (v) => v.tipo === externo },
            { name: "calidad", label: "Calidad en que participa", kind: "select", required: true, options: calidades },
            { name: "otra", label: "Otra calidad y justificación", kind: "texto", required: true, min: 3, max: 300, visible: (v) => v.calidad === otra },
            texto("compromisos", "Compromisos asumidos", 2000),
            { name: "firmar", label: "Debe firmar", kind: "select", required: true, options: [{ value: "SI", label: "Sí" }, { value: "NO", label: "No" }] },
            { name: "firma", label: "Estado de firma", kind: "select", options: firmas, visible: (v) => v.firmar === "SI" },
            { name: "fecha_firma", label: "Fecha de firma", kind: "fecha", required: true, validar: (v) => noPosteriorAHoy(v, "La fecha de firma"), visible: (v) => v.firmar === "SI" && v.firma === firmo },
          ]}
          onSubmit={(v, archivos) => {
            const esExterno = v.tipo === externo
            const persona = esExterno ? null : fila ?? personas[Number(v.persona)]
            if (!fila && persona && persona.tipo_persona !== codigoTipo(v.tipo)) throw new Error("La persona elegida no corresponde al tipo de persona.")
            return ejecutar("post", `/versiones/${versionFirma}/participantes`, {
              PARTICIPANTE: fila?.id ?? null,
              FK_IPO_PERSONA: Number(v.tipo),
              FK_FUNCIONARIO: persona?.fk_tfuncionario ?? null,
              FK_ESTUDIANTE: persona?.fk_testudiante ?? null,
              FK_PADRE: persona?.fk_tpadre ?? null,
              EXTERNO_NOMBRE: esExterno ? v.externo_nombre : null,
              EXTERNO_IDENTIFICACION: esExterno ? nulo(v.externo_id) : null,
              FK_CALIDAD: Number(v.calidad),
              OTRA_CALIDAD: v.calidad === otra ? v.otra : null,
              COMPROMISOS: nulo(v.compromisos),
              DEBE_FIRMAR: v.firmar === "SI",
              FK_ESTADO_FIRMA: v.firmar === "SI" ? nulo(v.firma) : null,
              FECHA_FIRMA: v.firma === firmo ? v.fecha_firma : null,
              FK_ARCHIVO_FIRMA: v.firmar === "SI" && v.firma === firmo ? (archivos[0] ?? fila?.fk_tarchivo_firma ?? null) : null,
            })
          }}
        />
      )
    }
    case "acta": {
      const sinGuardar = pendiente?.()
      return (
        <FormDialogPiar
          {...comunes}
          titulo={`Activar PIAR — ${estudiante}`}
          descripcion="Al cargar el acta de acuerdo firmada, el PIAR pasa de Borrador a Vigente. Si la copia a la familia aún no se entregó, deje la entrega vacía: el sistema la recordará a los 5 días hábiles. Si la entregó solo a algunos firmantes, regístrela después por cada uno."
          confirmar="Activar PIAR"
          archivos={{ label: "Acta de acuerdo firmada", max: 1, required: true, ayuda: "PDF o imagen, máximo 10 MB." }}
          inicial={{ fecha_acuerdo: sinGuardar?.acta.fecha_acuerdo || version?.fecha_acuerdo?.slice(0, 10) }}
          campos={[
            { name: "fecha_acuerdo", label: "Fecha del acuerdo", kind: "fecha", required: true, validar: (v) => noAnteriorA(v, piar.fecha_elaboracion, "La fecha del acuerdo no puede ser anterior a la fecha de elaboración del PIAR.") ?? noPosteriorAHoy(v, "La fecha del acuerdo") },
            { name: "copia_fecha", label: "Copia a todos los firmantes: fecha de entrega", kind: "fecha", required: (v) => Boolean(v.copia_medio) },
            { name: "copia_medio", label: "Medio de entrega", kind: "select", options: medios, required: (v) => Boolean(v.copia_fecha) },
          ]}
          onSubmit={async (v, archivos) => {
            if (sinGuardar?.datos) await ejecutar("put", `/${piar.id}`, sinGuardar.datos)
            await ejecutar("put", `/versiones/${version?.id}/acta`, {
              FECHA_ACUERDO: v.fecha_acuerdo,
              COMPROMISOS_ESTABLECIMIENTO: sinGuardar ? sinGuardar.acta.compromisos_establecimiento.trim() || null : version?.compromisos_establecimiento,
              COMPROMISOS_FAMILIA: sinGuardar ? sinGuardar.acta.compromisos_familia.trim() || null : version?.compromisos_familia,
              FK_ARCHIVO_ACTA: archivos[0],
            })
            return ejecutar("post", `/${piar.id}/activar`, { COPIA_FECHA: v.copia_fecha || null, FK_MEDIO_COPIA: v.copia_medio ? Number(v.copia_medio) : null })
          }}
        />
      )
    }
    case "bloqueos":
      return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>No se puede activar el PIAR de {estudiante}</DialogTitle>
            </DialogHeader>
            <p className="text-sm">Para activarlo falta:</p>
            <ul className="grid gap-2 text-sm">
              {textosFaltantes(piar.activacion_faltantes, piar).map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <WarningCircleIcon className="mt-0.5 size-4 shrink-0 text-yellow" />
                  {f}
                </li>
              ))}
            </ul>
            <DialogFooter>
              <DialogClose render={<Button size="sm" type="button" />}>Entendido</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )
    case "copia":
      return (
        <FormDialogPiar
          {...comunes}
          titulo={dialogo.firmante ? `Registrar copia entregada — ${dialogo.firmante.nombre}` : `Registrar copia a los que faltan — ${estudiante}`}
          confirmar="Registrar"
          campos={[
            { name: "fecha", label: "Fecha de entrega", kind: "fecha", required: true },
            { name: "medio", label: "Medio de entrega", kind: "select", required: true, options: medios },
          ]}
          onSubmit={(v) => ejecutar("post", `/${piar.id}/copia-familia`, { FECHA: v.fecha, FK_MEDIO: Number(v.medio), FK_PARTICIPANTE: dialogo.firmante?.id ?? null })}
        />
      )
    case "actualizar": {
      const sustancial = tiposCambio.find((x) => x.codigo === "CAMBIO_SUSTANCIAL")?.value
      // AJUSTE_<id>_<CAMPO>: el backend lo aplica al ajuste cuando la versión queda acordada.
      const clave = (v: Record<string, string>) => (v.ajuste ? `AJUSTE_${v.ajuste}_${v.campo}` : claveElemento(v.elemento))
      const valorAjuste = (v: Record<string, string>) => {
        const x = piar.ajustes.find((y) => String(y.id) === v.ajuste)
        return x && { META: x.meta, AJUSTE: x.ajuste, BARRERA_CONCRETA: x.barrera_concreta, RECURSOS: x.recursos, APOYOS_REQUERIDOS: x.apoyos_requeridos }[v.campo]
      }
      return (
        <FormDialogPiar
          {...comunes}
          titulo={`Actualizar el acuerdo — ${estudiante}`}
          confirmar="Registrar cambio"
          archivos={{ label: "Documento de actualización firmado", max: 1, ayuda: "En un cambio sustancial, la versión queda pendiente hasta cargarlo." }}
          campos={[
            { name: "tipo", label: "Tipo de cambio", kind: "radio", ancho: true, required: true, options: tiposCambio },
            { name: "aplica", label: "Aplica desde", kind: "fecha", required: true },
            { name: "ajuste", label: "Ajuste que cambia", kind: "select", options: piar.ajustes.map((x) => ({ value: String(x.id), label: `${x.asignatura_nombre ?? "Transversal"} · ${x.ajuste}` })), visible: (v) => v.tipo === sustancial },
            { name: "campo", label: "Campo del ajuste", kind: "select", required: (v) => Boolean(v.ajuste), visible: (v) => Boolean(v.ajuste), options: CAMPOS_AJUSTE },
            { name: "elemento", label: "Elemento que cambia", kind: "texto", required: true, max: 200, ancho: true, visible: (v) => !v.ajuste },
            texto("antes", "Antes", 1000, { required: true, visible: (v) => !v.ajuste }),
            texto("ahora", "Ahora", 1000, { required: true }),
            texto("que", "Qué cambió", 1000, { required: true, min: 3 }),
            texto("porque", "Por qué", 1000, { required: true, min: 3 }),
          ]}
          onSubmit={(v, archivos) =>
            ejecutar("post", `/${piar.id}/actualizaciones`, {
              FK_IPO_CAMBIO: Number(v.tipo),
              QUE_CAMBIO: v.que,
              POR_QUE: v.porque,
              APLICA_DESDE: v.aplica,
              // query-service recibe los JSONB como cadena JSON.
              VALORES_ANTERIORES: JSON.stringify({ [clave(v)]: v.ajuste ? String(valorAjuste(v) ?? "—") : v.antes }),
              VALORES_NUEVOS: JSON.stringify({ [clave(v)]: v.ahora }),
              FK_ARCHIVO_SOPORTE: archivos[0] ?? null,
            })
          }
        />
      )
    }
    default:
      return null
  }
}
