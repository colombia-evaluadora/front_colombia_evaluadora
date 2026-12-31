/** Datos del establecimiento con los que el back arma la vista previa del encabezado y el pie (V830.5). */
export interface EstablecimientoEncabezadoMock {
  nombre: string
  codigo_dane: string
  nit: string
  resolucion: string
  municipio: string
  direccion: string
  telefono: string
  correo: string
  pagina_web: string | null
  fk_escudo: number | null
}

export const establecimientosEncabezadoDb: Record<number, EstablecimientoEncabezadoMock> = {
  1: {
    nombre: "Institución Educativa IE Central",
    codigo_dane: "168001000123",
    nit: "890.200.123-4",
    resolucion: "0456 de 2010",
    municipio: "Bucaramanga",
    direccion: "Calle 5 # 2-10",
    telefono: "607 601 2345",
    correo: "contacto@iecentral.edu.co",
    pagina_web: "www.iecentral.edu.co",
    fk_escudo: null,
  },
  2: {
    nombre: "Institución Educativa IE Norte",
    codigo_dane: "168001000456",
    nit: "890.300.456-7",
    resolucion: "0812 de 2012",
    municipio: "Floridablanca",
    direccion: "Carrera 12 # 40-33",
    telefono: "607 612 7788",
    correo: "info@ienorte.edu.co",
    pagina_web: null,
    fk_escudo: null,
  },
  3: {
    nombre: "Institución Educativa IE Sur",
    codigo_dane: "168001000789",
    nit: "890.400.789-1",
    resolucion: "1020 de 2015",
    municipio: "Girón",
    direccion: "Calle 30 # 25-14",
    telefono: "607 653 4411",
    correo: "secretaria@iesur.edu.co",
    pagina_web: "www.iesur.edu.co",
    fk_escudo: null,
  },
}

/** Lo guardado en `TDOCUMENTO_ENCABEZADO_PIE` de un establecimiento. */
export interface EncabezadoGuardadoMock {
  tipo: string
  enc_codigo_dane: boolean
  enc_nit: boolean
  enc_resolucion: boolean
  enc_sede: boolean
  enc_municipio: boolean
  lema: string | null
  pie_direccion: boolean
  pie_telefono: boolean
  pie_correo: boolean
  pie_pagina_web: boolean
  texto_pie: string | null
  fk_membrete: number | null
  ultima_modificacion: string
}

/** Sin fila guardada el back devuelve los valores por defecto (Estándar con el encabezado y el pie habituales). */
export const encabezadoPorDefecto = (): Omit<EncabezadoGuardadoMock, "ultima_modificacion"> => ({
  tipo: "ESTANDAR",
  enc_codigo_dane: true,
  enc_nit: true,
  enc_resolucion: true,
  enc_sede: true,
  enc_municipio: false,
  lema: null,
  pie_direccion: true,
  pie_telefono: true,
  pie_correo: true,
  pie_pagina_web: false,
  texto_pie: null,
  fk_membrete: null,
})

export const encabezadosDb: Record<number, EncabezadoGuardadoMock> = {
  // IE Central conserva el membrete ya subido (lo muestra al elegir Membrete propio); IE Sur lo usa.
  1: { ...encabezadoPorDefecto(), lema: "Formamos con excelencia", fk_membrete: 9500, ultima_modificacion: "2027-02-03T11:20:00" },
  3: { ...encabezadoPorDefecto(), tipo: "MEMBRETE_PROPIO", fk_membrete: 9490, ultima_modificacion: "2027-04-10T09:00:00" },
}

export const TIPOS_ENCABEZADO_MOCK = [
  { valor: "ESTANDAR", nombre: "Estándar" },
  { valor: "MEMBRETE_PROPIO", nombre: "Membrete propio" },
]

/** Membretes ya subidos: pk del archivo → nombre. */
export const archivosMembreteDb: Record<number, string> = { 9500: "membrete-iecentral.png", 9490: "membrete-iesur.png" }
