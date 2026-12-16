import { FichaDatos } from "@/components/ficha-datos"
import { LockIcon } from "@/components/ui/icons"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { CampoCasillas } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-casillas"
import { CampoLista } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-lista"
import { CampoSiNo } from "@/features/gestion-estudiantil/prevencion/components/caracterizacion/form/campo-si-no"
import { CampoTexto } from "@/features/gestion-estudiantil/prevencion/components/estrategias/form/campo-texto"
import {
  codigoDeOpcion,
  CODIGO,
  esOtraVivienda,
  MAX,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"
import type { FormularioFamilia } from "@/features/portal/seguimiento/familia/hooks/use-familia-form"

const digitos = (t: string, largo: number) => t.replace(/\D/g, "").slice(0, largo)
const siNo = (v: boolean | null) => (v == null ? null : v ? "Sí" : "No")

/** Datos de la matrícula (solo lectura): los administra el establecimiento. */
export function SeccionMatriculaFamilia({ datos }: { datos: DatosFamilia }) {
  const m = datos.matricula
  const acudiente = m.acudiente
    ? m.acudiente_parentesco
      ? `${m.acudiente} (${m.acudiente_parentesco.nombre.toLowerCase()})`
      : m.acudiente
    : null
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Datos de la matrícula"
      subtitulo={
        <span className="inline-flex items-center gap-1">
          <LockIcon aria-hidden="true" className="size-3.5" />
          Solo lectura
        </span>
      }
      contentClassName="px-4 py-4"
    >
      <FichaDatos
        datos={[
          { etiqueta: "Domicilio", valor: m.direccion },
          { etiqueta: "Estrato", valor: m.estrato?.nombre },
          { etiqueta: "Sisbén", valor: m.sisben?.nombre },
          { etiqueta: "Población víctima del conflicto", valor: m.victima_conflicto?.nombre },
          { etiqueta: "Subsidiado", valor: siNo(m.subsidiado) },
          { etiqueta: "Acudiente", valor: acudiente },
        ]}
      />
    </SeccionPlegable>
  )
}

/** Vivienda: tipo, tenencia, cambio de domicilio y servicios básicos (la casilla Internet marca el internet del hogar). */
export function SeccionViviendaFamilia({ f }: { f: FormularioFamilia }) {
  const { v, set, listas } = f
  const otra = esOtraVivienda(listas.TIPO_VIVIENDA, v.tipoVivienda) || esOtraVivienda(listas.TENENCIA_VIVIENDA, v.tenencia)
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Vivienda"
      forzarAbierta={f.seccionConError("vivienda")}
      contentClassName="flex flex-col gap-4 px-4 py-4"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id="vivienda-tipo"
          label="Tipo de vivienda"
          required
          opciones={listas.TIPO_VIVIENDA}
          value={v.tipoVivienda}
          disabled={f.lectura}
          error={f.error("vivienda-tipo")}
          onChange={(tipoVivienda) => set({ tipoVivienda })}
        />
        <CampoLista
          id="vivienda-tenencia"
          label="Tenencia de la vivienda"
          required
          opciones={listas.TENENCIA_VIVIENDA}
          value={v.tenencia}
          disabled={f.lectura}
          error={f.error("vivienda-tenencia")}
          onChange={(tenencia) => set({ tenencia })}
        />
        <CampoLista
          id="vivienda-frecuencia-domicilio"
          label="Frecuencia de cambio de domicilio"
          opciones={listas.FRECUENCIA_DOMICILIO}
          value={v.frecuenciaDomicilio}
          disabled={f.lectura}
          onChange={(frecuenciaDomicilio) => set({ frecuenciaDomicilio })}
        />
        {otra && (
          <div className="lg:col-span-2 xl:col-span-3">
            <CampoTexto
              id="vivienda-descripcion-otra"
              label="Descripción de otra vivienda o tenencia"
              required
              max={MAX.descripcionOtra}
              value={v.descripcionOtra}
              disabled={f.lectura}
              error={f.error("vivienda-descripcion-otra")}
              onChange={(descripcionOtra) => set({ descripcionOtra })}
            />
          </div>
        )}
      </div>
      <CampoCasillas
        id="vivienda-servicios"
        label="Servicios básicos"
        opciones={listas.SERVICIO_BASICO_VIVIENDA}
        value={v.servicios}
        disabled={f.lectura}
        error={f.error("vivienda-servicios")}
        onChange={(servicios) => set({ servicios })}
      />
    </SeccionPlegable>
  )
}

/** Situación socioeconómica: ingresos, personas que aportan, equipo para estudiar y programas sociales. */
export function SeccionSocioeconomicaFamilia({ f }: { f: FormularioFamilia }) {
  const { v, set, listas } = f
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Situación socioeconómica"
      forzarAbierta={f.seccionConError("socio")}
      contentClassName="flex flex-col gap-4 px-4 py-4"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id="socio-ingresos"
          label="Ingresos mensuales del hogar"
          opciones={listas.RANGO_INGRESOS_HOGAR}
          value={v.ingresos}
          disabled={f.lectura}
          onChange={(ingresos) => set({ ingresos })}
        />
        <CampoTexto
          id="socio-aportantes-conv"
          label="Personas que aportan ingresos"
          inputMode="numeric"
          value={v.aportantesConv}
          disabled={f.lectura}
          ayuda="No mayor que Personas en el hogar."
          error={f.error("socio-aportantes-conv")}
          onChange={(t) => set({ aportantesConv: digitos(t, 2) })}
        />
        <CampoLista
          id="internet-equipo"
          label="Computador o tableta para estudiar"
          required
          opciones={listas.DISPONIBILIDAD_EQUIPO}
          value={v.equipo}
          disabled={f.lectura}
          error={f.error("internet-equipo")}
          onChange={(equipo) => set({ equipo })}
        />
      </div>
      <CampoCasillas
        id="socio-programas"
        label="Programas sociales que recibe el hogar"
        opciones={listas.PROGRAMA_SOCIAL_HOGAR}
        value={v.programas}
        disabled={f.lectura}
        error={f.error("socio-programas")}
        onChange={(programas) => set({ programas })}
      />
    </SeccionPlegable>
  )
}

/** Situación del estudiante: vive solo, trabajo, hábitos de estudio y estrategias que requiere. */
export function SeccionSituacionFamilia({ f }: { f: FormularioFamilia }) {
  const { v, set, listas } = f
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Situación del estudiante"
      forzarAbierta={f.seccionConError("situacion")}
      contentClassName="flex flex-col gap-4 px-4 py-4"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoSiNo
          id="situacion-vive-solo"
          label="Vive solo"
          required
          value={v.viveSolo}
          disabled={f.lectura}
          ayuda="Sí exige una persona en el hogar y ningún integrante conviviente."
          error={f.error("situacion-vive-solo")}
          onChange={(viveSolo) => set({ viveSolo })}
        />
        <CampoLista
          id="situacion-trabajo"
          label="Trabajo del estudiante"
          required
          opciones={listas.TRABAJO_ESTUDIANTE}
          value={v.trabajo}
          disabled={f.lectura}
          error={f.error("situacion-trabajo")}
          onChange={(trabajo) => set({ trabajo })}
        />
        <CampoLista
          id="situacion-temprana-edad"
          label="Madre o padre a temprana edad"
          required
          opciones={listas.RESPUESTA_ACOMPANAMIENTO}
          value={v.tempranaEdad}
          disabled={f.lectura}
          error={f.error("situacion-temprana-edad")}
          onChange={(tempranaEdad) => set({ tempranaEdad })}
        />
        <CampoTexto
          id="situacion-desea"
          label="Qué desea estudiar"
          max={MAX.desea}
          value={v.desea}
          disabled={f.lectura}
          onChange={(desea) => set({ desea })}
        />
        <CampoLista
          id="familiar-desempeno"
          label="Desempeño académico percibido"
          opciones={listas.DESEMPENO_PERCIBIDO}
          value={v.desempeno}
          disabled={f.lectura}
          onChange={(desempeno) => set({ desempeno })}
        />
        <CampoLista
          id="familiar-lugar-estudio"
          label="Lugar adecuado para estudiar en casa"
          opciones={listas.RESPUESTA_DISPONIBILIDAD}
          value={v.lugarEstudio}
          disabled={f.lectura}
          onChange={(lugarEstudio) => set({ lugarEstudio })}
        />
        <CampoLista
          id="familiar-horas-estudio"
          label="Horas diarias de estudio fuera del colegio"
          opciones={listas.HORAS_ESTUDIO}
          value={v.horasEstudio}
          disabled={f.lectura}
          onChange={(horasEstudio) => set({ horasEstudio })}
        />
      </div>
      <CampoCasillas
        id="estrategias-requeridas"
        label="Estrategias que requiere el estudiante"
        opciones={listas.TIPO_ESTRATEGIA_PERMANENCIA}
        value={v.estrategias}
        disabled={f.lectura}
        ayuda="Las que necesitaría para permanecer, las reciba o no."
        onChange={(estrategias) => set({ estrategias })}
      />
    </SeccionPlegable>
  )
}

/** Trayectoria escolar: solo lo que la plataforma no tiene. */
export function SeccionTrayectoriaFamilia({ f }: { f: FormularioFamilia }) {
  const { v, set, listas } = f
  const calculada = f.detalle.trayectoria.calculada
  const cursoSi = codigoDeOpcion(listas.RESPUESTA_ACOMPANAMIENTO, v.cursoPreescolar) === CODIGO.si
  const dificultadesSi = codigoDeOpcion(listas.RESPUESTA_ACOMPANAMIENTO, v.dificultades) === CODIGO.si
  return (
    <SeccionPlegable
      encuadrada
      comoSeccion
      titulo="Trayectoria escolar"
      forzarAbierta={f.seccionConError("trayectoria")}
      contentClassName="flex flex-col gap-4 px-4 py-4"
    >
      <p className="text-sm text-muted-foreground">
        Solo lo que la plataforma no tiene: la repitencia, la asistencia, las asignaturas reprobadas y los antecedentes
        disciplinarios salen de Cobertura educativa, Gestión académica y Convivencia.
      </p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id="trayectoria-curso-preescolar"
          label="Cursó preescolar"
          required
          opciones={listas.RESPUESTA_ACOMPANAMIENTO}
          value={v.cursoPreescolar}
          disabled={f.lectura}
          error={f.error("trayectoria-curso-preescolar")}
          onChange={(cursoPreescolar) => set({ cursoPreescolar, aniosPreescolar: "" })}
        />
        <CampoTexto
          id="trayectoria-anios-preescolar"
          label="Años de preescolar"
          inputMode="numeric"
          value={v.aniosPreescolar}
          disabled={f.lectura || !cursoSi}
          error={f.error("trayectoria-anios-preescolar")}
          onChange={(t) => set({ aniosPreescolar: digitos(t, 1) })}
        />
        <CampoTexto
          id="trayectoria-retiros"
          label="Retiros sin terminar el año"
          inputMode="numeric"
          value={v.retiros}
          disabled={f.lectura}
          ayuda="Antes de llegar a la plataforma."
          error={f.error("trayectoria-retiros")}
          onChange={(t) => set({ retiros: digitos(t, 2) })}
        />
        <CampoTexto
          id="trayectoria-interrupciones"
          label="Abandonos temporales"
          inputMode="numeric"
          value={v.interrupciones}
          disabled={f.lectura}
          ayuda="Antes de llegar a la plataforma."
          error={f.error("trayectoria-interrupciones")}
          onChange={(t) => set({ interrupciones: digitos(t, 2) })}
        />
        <CampoTexto
          id="trayectoria-meses"
          label="Meses fuera del sistema"
          inputMode="numeric"
          value={v.meses}
          disabled={f.lectura}
          error={f.error("trayectoria-meses")}
          onChange={(t) => set({ meses: digitos(t, 3) })}
        />
      </div>
      {!calculada.matricula_anio_anterior && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CampoTexto
            id="trayectoria-asistencia-pct"
            label="Asistencia del año anterior (%)"
            inputMode="numeric"
            value={v.asistenciaPct}
            disabled={f.lectura}
            ayuda={`Solo si en ${f.detalle.anio - 1} no estuvo matriculado en la plataforma.`}
            error={f.error("trayectoria-asistencia-pct")}
            onChange={(t) => set({ asistenciaPct: digitos(t, 3) })}
          />
          <CampoTexto
            id="trayectoria-asistencia-periodo"
            label="Año o período de esa asistencia"
            max={MAX.periodoAsistencia}
            value={v.asistenciaPeriodo}
            disabled={f.lectura}
            error={f.error("trayectoria-asistencia-periodo")}
            onChange={(asistenciaPeriodo) => set({ asistenciaPeriodo })}
          />
          <CampoTexto
            id="trayectoria-asistencia-institucion"
            label="Institución"
            max={MAX.institucionAsistencia}
            value={v.asistenciaInstitucion}
            disabled={f.lectura}
            error={f.error("trayectoria-asistencia-institucion")}
            onChange={(asistenciaInstitucion) => set({ asistenciaInstitucion })}
          />
          <CampoTexto
            id="trayectoria-asistencia-fuente"
            label="Fuente"
            max={MAX.fuente}
            value={v.asistenciaFuente}
            disabled={f.lectura}
            error={f.error("trayectoria-asistencia-fuente")}
            onChange={(asistenciaFuente) => set({ asistenciaFuente })}
          />
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <CampoLista
          id="trayectoria-dificultades"
          label="Dificultades de aprendizaje diagnosticadas"
          required
          opciones={listas.RESPUESTA_ACOMPANAMIENTO}
          value={v.dificultades}
          disabled={f.lectura}
          error={f.error("trayectoria-dificultades")}
          onChange={(dificultades) => set({ dificultades })}
        />
        <div className="lg:col-span-2">
          <CampoTexto
            id="trayectoria-dificultades-cuales"
            label="Cuáles"
            required={dificultadesSi}
            max={MAX.dificultadesCuales}
            value={v.dificultadesCuales}
            disabled={f.lectura}
            error={f.error("trayectoria-dificultades-cuales")}
            onChange={(dificultadesCuales) => set({ dificultadesCuales })}
          />
        </div>
      </div>
      <TextoLargo
        id="trayectoria-causas-repitencia"
        label="Causas de la repitencia"
        required={calculada.repitente === true}
        max={MAX.causasRepitencia}
        rows={2}
        value={v.causasRepitencia}
        disabled={f.lectura}
        error={f.error("trayectoria-causas-repitencia")}
        onChange={(causasRepitencia) => set({ causasRepitencia })}
      />
    </SeccionPlegable>
  )
}
