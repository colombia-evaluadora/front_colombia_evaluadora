/**
 * Tablas de los desgloses del prototipo navegable (pantallas H.1.IND.*, corte 04/12/2026): columnas, filas y Total
 * con sus cifras. Generado a partir del texto de cada pantalla; el mock las usa en la agrupación inicial y reparte
 * sus totales para las demás agrupaciones.
 */
import type { TablaRow } from "@/features/inicio/api/rows"

export interface TablaPrototipo extends TablaRow {
  titulo: string | null
  /** Línea bajo el título («Estudiantes sin profesional a cargo, a la fecha de hoy»). */
  nota: string | null
}

export const DESGLOSES_PROTOTIPO: Record<string, TablaPrototipo> = {
  "IND.1": {
    "titulo": "Cupo contratado con ingreso confirmado",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Oferente",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Cumplen",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Deben cumplir",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c4",
        "rotulo": "Faltan por matricular",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Colegio Nuevo Horizonte",
        "c1": 160,
        "c2": 190,
        "c3": 84.2,
        "c4": 30
      },
      {
        "grupo": "Fundación Educativa del Caribe",
        "c1": 142,
        "c2": 200,
        "c3": 71,
        "c4": 58
      },
      {
        "grupo": "Instituto San Judas",
        "c1": 110,
        "c2": 130,
        "c3": 84.6,
        "c4": 20
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 412,
      "c2": 520,
      "c3": 79.2,
      "c4": 108
    }
  },
  "IND.10": {
    "titulo": "PIAR elaborados oportunamente y con componentes aplicables",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "PIAR a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "PIAR tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin PIAR",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 53,
        "c2": 29,
        "c3": 12,
        "c4": 7,
        "c5": 5,
        "c6": 48,
        "c7": 85.4,
        "c8": 60.4
      },
      {
        "grupo": "IE Sur",
        "c1": 43,
        "c2": 24,
        "c3": 11,
        "c4": 6,
        "c5": 2,
        "c6": 41,
        "c7": 85.4,
        "c8": 58.5
      },
      {
        "grupo": "IE San José",
        "c1": 35,
        "c2": 17,
        "c3": 8,
        "c4": 5,
        "c5": 5,
        "c6": 30,
        "c7": 83.3,
        "c8": 56.7
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 131,
      "c2": 70,
      "c3": 31,
      "c4": 18,
      "c5": 12,
      "c6": 119,
      "c7": 84.9,
      "c8": 58.8
    }
  },
  "IND.10a": {
    "titulo": "PIAR elaborados oportunamente y con componentes aplicables › Excluidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiante retirado",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Condición especial retirada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Total excluidos",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 1,
        "c2": 1,
        "c3": 2
      },
      {
        "grupo": "IE Sur",
        "c1": 1,
        "c2": 1,
        "c3": 2
      },
      {
        "grupo": "IE San José",
        "c1": 1,
        "c2": 1,
        "c3": 2
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 3,
      "c2": 3,
      "c3": 6
    }
  },
  "IND.11": {
    "titulo": "Apoyos y ajustes razonables revisados con evidencia de resultados",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Deben cumplir",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Cumplen",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 99,
        "c2": 84,
        "c3": 84.8
      },
      {
        "grupo": "IE Sur",
        "c1": 89,
        "c2": 72,
        "c3": 80.9
      },
      {
        "grupo": "IE San José",
        "c1": 74,
        "c2": 54,
        "c3": 73
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 262,
      "c2": 210,
      "c3": 80.2
    }
  },
  "IND.11a": {
    "titulo": "Apoyos y ajustes razonables revisados con evidencia de resultados › Excluidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "PIAR cerrado antes del fin del período",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Estudiante retirado",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Total excluidos",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 2,
        "c2": 2,
        "c3": 4
      },
      {
        "grupo": "IE Sur",
        "c1": 1,
        "c2": 2,
        "c3": 3
      },
      {
        "grupo": "IE San José",
        "c1": 2,
        "c2": 1,
        "c3": 3
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 5,
      "c2": 5,
      "c3": 10
    }
  },
  "IND.12": {
    "titulo": "Estudiantes con condición especial con profesional de orientación",
    "nota": "Estudiantes sin profesional a cargo, a la fecha de hoy",
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiantes sin profesional a cargo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Sedes sin profesional",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "% con profesional a cargo",
        "tipo": "PORCENTAJE",
        "ayuda": "Sobre los estudiantes con condición especial: los que tienen profesional de orientación a cargo."
      }
    ],
    "filas": [
      {
        "grupo": "IE San José",
        "c1": 5,
        "c2": 1,
        "c3": 86.1
      },
      {
        "grupo": "IE Central",
        "c1": 3,
        "c2": 1,
        "c3": 94.1
      },
      {
        "grupo": "IE Sur",
        "c1": 3,
        "c2": 0,
        "c3": 92.7
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 11,
      "c2": 2,
      "c3": 91.4
    }
  },
  "IND.13": {
    "titulo": "Planes de acompañamiento preventivo cumplidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Superados",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Incumplidos",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "En curso",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Acción vencida",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Terminados",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Cerrados por matrícula",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 39,
        "c2": 21,
        "c3": 7,
        "c4": 11,
        "c5": 3,
        "c6": 28,
        "c7": 75,
        "c8": 1
      },
      {
        "grupo": "IE Sur",
        "c1": 44,
        "c2": 21,
        "c3": 10,
        "c4": 13,
        "c5": 4,
        "c6": 31,
        "c7": 67.7,
        "c8": 3
      },
      {
        "grupo": "IE San José",
        "c1": 41,
        "c2": 19,
        "c3": 6,
        "c4": 16,
        "c5": 2,
        "c6": 25,
        "c7": 76,
        "c8": 3
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 124,
      "c2": 61,
      "c3": 23,
      "c4": 40,
      "c5": 9,
      "c6": 84,
      "c7": 72.6,
      "c8": 7
    }
  },
  "IND.14": {
    "titulo": "Estudiantes por profesional de orientación",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Profesional de orientación",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c2",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c3",
        "rotulo": "Estudiantes a cargo",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Laura Ortiz",
        "c1": "IE Central",
        "c2": "Sede Principal · Mañana",
        "c3": 29
      },
      {
        "grupo": "Andrea Pardo",
        "c1": "IE San José",
        "c2": "Sede Única · Mañana",
        "c3": 18
      },
      {
        "grupo": "Diana Torres",
        "c1": "IE Sur",
        "c2": "Sede Sur · Mañana",
        "c3": 16
      },
      {
        "grupo": "Marta Ruiz",
        "c1": "IE Central",
        "c2": "Sede Principal · Tarde",
        "c3": 14
      },
      {
        "grupo": "Jorge Castaño",
        "c1": "IE San José",
        "c2": "Sede Única · Tarde",
        "c3": 13
      },
      {
        "grupo": "Felipe Rojas",
        "c1": "IE Sur",
        "c2": "Sede Sur · Mañana",
        "c3": 13
      },
      {
        "grupo": "Natalia Vega",
        "c1": "IE Sur",
        "c2": "Sede Sur · Tarde",
        "c3": 9
      },
      {
        "grupo": "Carlos Mejía",
        "c1": "IE Central",
        "c2": "Sede Principal · Mañana",
        "c3": 5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": "",
      "c2": "",
      "c3": 117
    }
  },
  "IND.15": {
    "titulo": "Alertas de extraedad valoradas con plan de acción",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Valorados a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Valorados tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin valorar",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 14,
        "c2": 10,
        "c3": 3,
        "c4": 0,
        "c5": 1,
        "c6": 13,
        "c7": 100,
        "c8": 76.9
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 18,
        "c2": 11,
        "c3": 5,
        "c4": 2,
        "c5": 0,
        "c6": 18,
        "c7": 88.9,
        "c8": 61.1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 16,
        "c2": 8,
        "c3": 4,
        "c4": 2,
        "c5": 2,
        "c6": 14,
        "c7": 85.7,
        "c8": 57.1
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 48,
      "c2": 29,
      "c3": 12,
      "c4": 4,
      "c5": 3,
      "c6": 45,
      "c7": 91.1,
      "c8": 64.4
    }
  },
  "IND.16": {
    "titulo": "Alternativas educativas efectivamente iniciadas",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Iniciaron a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Iniciaron tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin iniciar",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 7,
        "c2": 4,
        "c3": 1,
        "c4": 1,
        "c5": 1,
        "c6": 6,
        "c7": 83.3,
        "c8": 66.7
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 8,
        "c2": 4,
        "c3": 2,
        "c4": 2,
        "c5": 0,
        "c6": 8,
        "c7": 75,
        "c8": 50
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 7,
        "c2": 2,
        "c3": 1,
        "c4": 2,
        "c5": 2,
        "c6": 5,
        "c7": 60,
        "c8": 40
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 22,
      "c2": 10,
      "c3": 4,
      "c4": 5,
      "c5": 3,
      "c6": 19,
      "c7": 73.7,
      "c8": 52.6
    }
  },
  "IND.16a": {
    "titulo": "Alternativas educativas efectivamente iniciadas › Excluidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiante retirado",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Alternativa cancelada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Total excluidos",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 1,
        "c2": 0,
        "c3": 1
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 0,
        "c2": 1,
        "c3": 1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 0,
        "c2": 0,
        "c3": 0
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 1,
      "c2": 1,
      "c3": 2
    }
  },
  "IND.17": {
    "titulo": "Historias escolares completas y actualizadas",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Cumplen",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Sin historia",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Con faltantes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Desactualizada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 15,
        "c2": 11,
        "c3": 1,
        "c4": 3,
        "c5": 0,
        "c6": 73.3
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 22,
        "c2": 17,
        "c3": 2,
        "c4": 2,
        "c5": 1,
        "c6": 77.3
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 14,
        "c2": 10,
        "c3": 2,
        "c4": 1,
        "c5": 1,
        "c6": 71.4
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 51,
      "c2": 38,
      "c3": 5,
      "c4": 6,
      "c5": 2,
      "c6": 74.5
    }
  },
  "IND.18": {
    "titulo": "PIAR elaborados oportunamente y con componentes aplicables",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "PIAR a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "PIAR tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin PIAR",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 9,
        "c2": 6,
        "c3": 2,
        "c4": 0,
        "c5": 1,
        "c6": 8,
        "c7": 100,
        "c8": 75
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 15,
        "c2": 8,
        "c3": 4,
        "c4": 2,
        "c5": 1,
        "c6": 14,
        "c7": 85.7,
        "c8": 57.1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 11,
        "c2": 5,
        "c3": 2,
        "c4": 2,
        "c5": 2,
        "c6": 9,
        "c7": 77.8,
        "c8": 55.6
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 35,
      "c2": 19,
      "c3": 8,
      "c4": 4,
      "c5": 4,
      "c6": 31,
      "c7": 87.1,
      "c8": 61.3
    }
  },
  "IND.18a": {
    "titulo": "PIAR elaborados oportunamente y con componentes aplicables › Excluidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiante retirado",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Condición especial retirada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Total excluidos",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 1,
        "c2": 0,
        "c3": 1
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 0,
        "c2": 1,
        "c3": 1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 0,
        "c2": 0,
        "c3": 0
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 1,
      "c2": 1,
      "c3": 2
    }
  },
  "IND.19": {
    "titulo": "Apoyos y ajustes razonables revisados con evidencia de resultados",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Deben cumplir",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Cumplen",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 28,
        "c2": 23,
        "c3": 82.1
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 36,
        "c2": 29,
        "c3": 80.6
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 26,
        "c2": 22,
        "c3": 84.6
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 90,
      "c2": 74,
      "c3": 82.2
    }
  },
  "IND.19a": {
    "titulo": "Apoyos y ajustes razonables revisados con evidencia de resultados › Excluidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "PIAR cerrado antes del fin del período",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Estudiante retirado",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Total excluidos",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 1,
        "c2": 0,
        "c3": 1
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 0,
        "c2": 1,
        "c3": 1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 1,
        "c2": 0,
        "c3": 1
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 2,
      "c2": 1,
      "c3": 3
    }
  },
  "IND.1b": {
    "titulo": "Riesgo de extraedad intervenido antes de materializarse",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Intervenidos a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Intervenidos tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin intervención",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 72,
        "c2": 39,
        "c3": 14,
        "c4": 12,
        "c5": 7,
        "c6": 65,
        "c7": 81.5,
        "c8": 60
      },
      {
        "grupo": "IE Sur",
        "c1": 61,
        "c2": 32,
        "c3": 13,
        "c4": 11,
        "c5": 5,
        "c6": 56,
        "c7": 80.4,
        "c8": 57.1
      },
      {
        "grupo": "IE San José",
        "c1": 52,
        "c2": 23,
        "c3": 10,
        "c4": 10,
        "c5": 9,
        "c6": 43,
        "c7": 76.7,
        "c8": 53.5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 185,
      "c2": 94,
      "c3": 37,
      "c4": 33,
      "c5": 21,
      "c6": 164,
      "c7": 79.9,
      "c8": 57.3
    }
  },
  "IND.1c": {
    "titulo": "Cupo contratado con ingreso confirmado › Excluidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Oferente",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Ubicación liberada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "La familia desiste",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Retiro del estudiante",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Fecha límite vencida",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Matrícula retirada o anulada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Total excluidos",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Colegio Nuevo Horizonte",
        "c1": 1,
        "c2": 1,
        "c3": 1,
        "c4": 1,
        "c5": 1,
        "c6": 5
      },
      {
        "grupo": "Fundación Educativa del Caribe",
        "c1": 1,
        "c2": 1,
        "c3": 1,
        "c4": 1,
        "c5": 1,
        "c6": 5
      },
      {
        "grupo": "Instituto San Judas",
        "c1": 1,
        "c2": 1,
        "c3": 0,
        "c4": 1,
        "c5": 1,
        "c6": 4
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 3,
      "c2": 3,
      "c3": 2,
      "c4": 3,
      "c5": 3,
      "c6": 14
    }
  },
  "IND.1d": {
    "titulo": "Riesgo de extraedad intervenido antes de materializarse",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Intervenidos a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Intervenidos tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin intervención",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 72,
        "c2": 39,
        "c3": 14,
        "c4": 12,
        "c5": 7,
        "c6": 65,
        "c7": 81.5,
        "c8": 60
      },
      {
        "grupo": "IE Sur",
        "c1": 61,
        "c2": 32,
        "c3": 13,
        "c4": 11,
        "c5": 5,
        "c6": 56,
        "c7": 80.4,
        "c8": 57.1
      },
      {
        "grupo": "IE San José",
        "c1": 52,
        "c2": 23,
        "c3": 10,
        "c4": 10,
        "c5": 9,
        "c6": 43,
        "c7": 76.7,
        "c8": 53.5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 185,
      "c2": 94,
      "c3": 37,
      "c4": 33,
      "c5": 21,
      "c6": 164,
      "c7": 79.9,
      "c8": 57.3
    }
  },
  "IND.1e": {
    "titulo": "Riesgo de extraedad intervenido antes de materializarse",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Intervenidos a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Intervenidos tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin intervención",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 72,
        "c2": 39,
        "c3": 14,
        "c4": 12,
        "c5": 7,
        "c6": 65,
        "c7": 81.5,
        "c8": 60
      },
      {
        "grupo": "IE Sur",
        "c1": 61,
        "c2": 32,
        "c3": 13,
        "c4": 11,
        "c5": 5,
        "c6": 56,
        "c7": 80.4,
        "c8": 57.1
      },
      {
        "grupo": "IE San José",
        "c1": 52,
        "c2": 23,
        "c3": 10,
        "c4": 10,
        "c5": 9,
        "c6": 43,
        "c7": 76.7,
        "c8": 53.5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 185,
      "c2": 94,
      "c3": 37,
      "c4": 33,
      "c5": 21,
      "c6": 164,
      "c7": 79.9,
      "c8": 57.3
    }
  },
  "IND.2": {
    "titulo": "Riesgo de extraedad intervenido antes de materializarse",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Intervenidos a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Intervenidos tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin intervención",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 23,
        "c2": 16,
        "c3": 4,
        "c4": 1,
        "c5": 2,
        "c6": 21,
        "c7": 95.2,
        "c8": 76.2
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 29,
        "c2": 17,
        "c3": 7,
        "c4": 4,
        "c5": 1,
        "c6": 28,
        "c7": 85.7,
        "c8": 60.7
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 24,
        "c2": 12,
        "c3": 6,
        "c4": 3,
        "c5": 3,
        "c6": 21,
        "c7": 85.7,
        "c8": 57.1
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 76,
      "c2": 45,
      "c3": 17,
      "c4": 8,
      "c5": 6,
      "c6": 70,
      "c7": 88.6,
      "c8": 64.3
    }
  },
  "IND.20": {
    "titulo": "Estudiantes con condición especial con profesional de orientación",
    "nota": "Estudiantes sin profesional a cargo, a la fecha de hoy · IE Central",
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiantes sin profesional a cargo",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Norte · Tarde",
        "c1": 3
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 3
    }
  },
  "IND.21": {
    "titulo": "Planes de acompañamiento preventivo cumplidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Superados",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Incumplidos",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "En curso",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Acción vencida",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Terminados",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Cerrados por matrícula",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 8,
        "c2": 4,
        "c3": 2,
        "c4": 2,
        "c5": 0,
        "c6": 6,
        "c7": 66.7,
        "c8": 1
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 19,
        "c2": 9,
        "c3": 2,
        "c4": 8,
        "c5": 2,
        "c6": 11,
        "c7": 81.8,
        "c8": 1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 16,
        "c2": 8,
        "c3": 4,
        "c4": 4,
        "c5": 1,
        "c6": 12,
        "c7": 66.7,
        "c8": 0
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 43,
      "c2": 21,
      "c3": 8,
      "c4": 14,
      "c5": 3,
      "c6": 29,
      "c7": 72.4,
      "c8": 2
    }
  },
  "IND.22": {
    "titulo": "Estudiantes por profesional de orientación",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Profesional de orientación",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c2",
        "rotulo": "Estudiantes a cargo",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Laura Ortiz",
        "c1": "Sede Principal · Mañana",
        "c2": 29
      },
      {
        "grupo": "Marta Ruiz",
        "c1": "Sede Principal · Tarde",
        "c2": 14
      },
      {
        "grupo": "Carlos Mejía",
        "c1": "Sede Principal · Mañana",
        "c2": 5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": "",
      "c2": 48
    }
  },
  "IND.23": {
    "titulo": "Cumplimiento del registro de asistencia",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Registradas a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Esperadas",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 985,
        "c2": 1042,
        "c3": 94.5
      },
      {
        "grupo": "IE Sur",
        "c1": 754,
        "c2": 797,
        "c3": 94.6
      },
      {
        "grupo": "IE San José",
        "c1": 1106,
        "c2": 1171,
        "c3": 94.4
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 2845,
      "c2": 3010,
      "c3": 94.5
    }
  },
  "IND.24": {
    "titulo": "Alertas de inasistencia",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Valoradas",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Generadas",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c4",
        "rotulo": "Sin valorar",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 61,
        "c2": 69,
        "c3": 88.4,
        "c4": 8
      },
      {
        "grupo": "IE Sur",
        "c1": 57,
        "c2": 64,
        "c3": 89.1,
        "c4": 7
      },
      {
        "grupo": "IE San José",
        "c1": 94,
        "c2": 107,
        "c3": 87.9,
        "c4": 13
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 212,
      "c2": 240,
      "c3": 88.3,
      "c4": 28
    }
  },
  "IND.25": {
    "titulo": "Cumplimiento del registro de asistencia",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Registradas a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Esperadas",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 527,
        "c2": 553,
        "c3": 95.3
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 346,
        "c2": 364,
        "c3": 95.1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 317,
        "c2": 333,
        "c3": 95.2
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 1190,
      "c2": 1250,
      "c3": 95.2
    }
  },
  "IND.26": {
    "titulo": "Alertas de inasistencia",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Valoradas",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Generadas",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c4",
        "rotulo": "Sin valorar",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 43,
        "c2": 46,
        "c3": 93.5,
        "c4": 3
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 24,
        "c2": 27,
        "c3": 88.9,
        "c4": 3
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 29,
        "c2": 32,
        "c3": 90.6,
        "c4": 3
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 96,
      "c2": 105,
      "c3": 91.4,
      "c4": 9
    }
  },
  "IND.27": {
    "titulo": "Eficiencia docente por establecimiento",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Deben cumplir",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Cumplen",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 6976,
        "c2": 5895,
        "c3": 84.5
      },
      {
        "grupo": "IE Sur",
        "c1": 6157,
        "c2": 4864,
        "c3": 79
      },
      {
        "grupo": "IE San José",
        "c1": 6367,
        "c2": 5231,
        "c3": 82.2
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 19500,
      "c2": 15990,
      "c3": 82
    }
  },
  "IND.28": {
    "titulo": "Convivencia por tipo de situación",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiantes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Involucrados",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "% involucrados",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c4",
        "rotulo": "Tipo I",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Tipo II",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Tipo III",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 1917,
        "c2": 123,
        "c3": 6.4,
        "c4": 89,
        "c5": 28,
        "c6": 6
      },
      {
        "grupo": "IE Sur",
        "c1": 2246,
        "c2": 140,
        "c3": 6.2,
        "c4": 119,
        "c5": 16,
        "c6": 5
      },
      {
        "grupo": "IE San José",
        "c1": 2637,
        "c2": "—",
        "c3": "—",
        "c4": 132,
        "c5": 14,
        "c6": "menos de 5"
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 6800,
      "c2": 412,
      "c3": 6.1,
      "c4": 340,
      "c5": 58,
      "c6": "—"
    }
  },
  "IND.29": {
    "titulo": "Convivencia por tipo de situación",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiantes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Involucrados",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "% involucrados",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c4",
        "rotulo": "Tipo I",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Tipo II",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Tipo III",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 427,
        "c2": 29,
        "c3": 6.8,
        "c4": 20,
        "c5": 6,
        "c6": 3
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 320,
        "c2": 23,
        "c3": 7.2,
        "c4": 13,
        "c5": 8,
        "c6": 2
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 503,
        "c2": 22,
        "c3": 4.4,
        "c4": 13,
        "c5": 7,
        "c6": 2
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 1250,
      "c2": 74,
      "c3": 5.9,
      "c4": 46,
      "c5": 21,
      "c6": 7
    }
  },
  "IND.2a": {
    "titulo": "Riesgo de extraedad intervenido antes de materializarse",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Intervenidos a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Intervenidos tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin intervención",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 35,
        "c2": 21,
        "c3": 7,
        "c4": 3,
        "c5": 4,
        "c6": 31,
        "c7": 90.3,
        "c8": 67.7
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 41,
        "c2": 24,
        "c3": 10,
        "c4": 5,
        "c5": 2,
        "c6": 39,
        "c7": 87.2,
        "c8": 61.5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 76,
      "c2": 45,
      "c3": 17,
      "c4": 8,
      "c5": 6,
      "c6": 70,
      "c7": 88.6,
      "c8": 64.3
    }
  },
  "IND.3": {
    "titulo": "Cupo contratado con ingreso confirmado",
    "nota": "Faltan por matricular · Fundación Educativa del Caribe · 58 estudiantes · corte 30/04/2027",
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Documento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiante",
        "tipo": "TEXTO"
      },
      {
        "id": "c2",
        "rotulo": "Sede y grado",
        "tipo": "TEXTO"
      },
      {
        "id": "c3",
        "rotulo": "Estado de la reserva",
        "tipo": "TEXTO"
      },
      {
        "id": "c4",
        "rotulo": "Días desde la asignación",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "1098765432",
        "c1": "Ana Sofía Pérez Gómez",
        "c2": "Sede 2 · 6°",
        "c3": "Reservada",
        "c4": 34
      },
      {
        "grupo": "1101234567",
        "c1": "Valentina Mora Quintero",
        "c2": "Sede 2 · 7°",
        "c3": "Reservada",
        "c4": 21
      },
      {
        "grupo": "1098765510",
        "c1": "Laura Gil Santos",
        "c2": "Sede principal · 6°",
        "c3": "Reservada",
        "c4": 18
      }
    ],
    "total": null
  },
  "IND.30": {
    "titulo": "Avance de la evaluación de desempeño",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Evaluaciones del ciclo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "En seguimiento",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Valorada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Notificada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "En recurso",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "En firme",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Avance",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Excluidas",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Norte",
        "c1": 33,
        "c2": 7,
        "c3": 6,
        "c4": 4,
        "c5": 2,
        "c6": 14,
        "c7": 42.4,
        "c8": 2
      },
      {
        "grupo": "IE Sur",
        "c1": 33,
        "c2": 6,
        "c3": 5,
        "c4": 3,
        "c5": 1,
        "c6": 18,
        "c7": 54.5,
        "c8": 1
      },
      {
        "grupo": "IE San José",
        "c1": 33,
        "c2": 5,
        "c3": 4,
        "c4": 3,
        "c5": 1,
        "c6": 20,
        "c7": 60.6,
        "c8": 2
      },
      {
        "grupo": "IE Los Almendros",
        "c1": 34,
        "c2": 4,
        "c3": 4,
        "c4": 2,
        "c5": 1,
        "c6": 23,
        "c7": 67.6,
        "c8": 1
      },
      {
        "grupo": "IE Central",
        "c1": 34,
        "c2": 4,
        "c3": 3,
        "c4": 1,
        "c5": 1,
        "c6": 25,
        "c7": 73.5,
        "c8": 1
      },
      {
        "grupo": "IE Los Pinos",
        "c1": 34,
        "c2": 3,
        "c3": 2,
        "c4": 1,
        "c5": 0,
        "c6": 28,
        "c7": 82.4,
        "c8": 2
      },
      {
        "grupo": "IE El Prado",
        "c1": 34,
        "c2": 2,
        "c3": 2,
        "c4": 0,
        "c5": 0,
        "c6": 30,
        "c7": 88.2,
        "c8": 1
      },
      {
        "grupo": "IE Santa Rita",
        "c1": 33,
        "c2": 1,
        "c3": 1,
        "c4": 0,
        "c5": 0,
        "c6": 31,
        "c7": 93.9,
        "c8": 1
      },
      {
        "grupo": "IE Bolívar",
        "c1": 34,
        "c2": 1,
        "c3": 0,
        "c4": 0,
        "c5": 0,
        "c6": 33,
        "c7": 97.1,
        "c8": 1
      },
      {
        "grupo": "IE Mirador",
        "c1": 33,
        "c2": 1,
        "c3": 0,
        "c4": 0,
        "c5": 0,
        "c6": 32,
        "c7": 97,
        "c8": 1
      },
      {
        "grupo": "IE La Esperanza",
        "c1": 4,
        "c2": 1,
        "c3": 0,
        "c4": 0,
        "c5": 0,
        "c6": 3,
        "c7": 75,
        "c8": 0
      },
      {
        "grupo": "IE Villa Nueva",
        "c1": 3,
        "c2": 1,
        "c3": 0,
        "c4": 0,
        "c5": 0,
        "c6": 2,
        "c7": 66.7,
        "c8": 1
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 342,
      "c2": 36,
      "c3": 27,
      "c4": 14,
      "c5": 6,
      "c6": 259,
      "c7": 75.7,
      "c8": 14
    }
  },
  "IND.31": {
    "titulo": "Avance de la evaluación de desempeño",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Sede y Jornada",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Evaluaciones del ciclo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "En seguimiento",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Valorada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Notificada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "En recurso",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "En firme",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Avance",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Excluidas",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Sede Principal · Mañana",
        "c1": 45,
        "c2": 5,
        "c3": 4,
        "c4": 2,
        "c5": 1,
        "c6": 33,
        "c7": 73.3,
        "c8": 1
      },
      {
        "grupo": "Sede Principal · Tarde",
        "c1": 30,
        "c2": 4,
        "c3": 3,
        "c4": 1,
        "c5": 1,
        "c6": 21,
        "c7": 70,
        "c8": 1
      },
      {
        "grupo": "Sede Norte · Mañana",
        "c1": 25,
        "c2": 2,
        "c3": 2,
        "c4": 1,
        "c5": 0,
        "c6": 20,
        "c7": 80,
        "c8": 1
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 100,
      "c2": 11,
      "c3": 9,
      "c4": 4,
      "c5": 2,
      "c6": 74,
      "c7": 74,
      "c8": 3
    }
  },
  "IND.32": {
    "titulo": "Avance de la evaluación de desempeño de rectores",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estado de la evaluación",
        "tipo": "TEXTO"
      },
      {
        "id": "c2",
        "rotulo": "Excluidas",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Norte",
        "c1": "En seguimiento",
        "c2": 0
      },
      {
        "grupo": "IE Sur",
        "c1": "Valorada",
        "c2": 0
      },
      {
        "grupo": "IE San José",
        "c1": "Notificada",
        "c2": 0
      },
      {
        "grupo": "IE Los Almendros",
        "c1": "En firme",
        "c2": 0
      },
      {
        "grupo": "IE Central",
        "c1": "En firme",
        "c2": 0
      },
      {
        "grupo": "IE Los Pinos",
        "c1": "En firme",
        "c2": 0
      },
      {
        "grupo": "IE La Esperanza",
        "c1": "En firme",
        "c2": 0
      },
      {
        "grupo": "IE El Prado",
        "c1": "En firme",
        "c2": 0
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": "En seguimiento 1 · Valorada 1 · Notificada 1 · En recurso 0 · En firme 5 · Avance 62,5 %",
      "c2": 0
    }
  },
  "IND.4": {
    "titulo": "Matrícula duplicada",
    "nota": "14 estudiantes · hoy",
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Documento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiante",
        "tipo": "TEXTO"
      },
      {
        "id": "c2",
        "rotulo": "Oferente (cupo contratado)",
        "tipo": "TEXTO"
      },
      {
        "id": "c3",
        "rotulo": "Dónde está la otra matrícula",
        "tipo": "TEXTO"
      },
      {
        "id": "c4",
        "rotulo": "Condición",
        "tipo": "TEXTO"
      },
      {
        "id": "c5",
        "rotulo": "Solicitud de retiro",
        "tipo": "TEXTO"
      }
    ],
    "filas": [
      {
        "grupo": "1098765432",
        "c1": "Ana Sofía Pérez Gómez",
        "c2": "Fundación Educativa del Caribe",
        "c3": "IE Central (oficial)",
        "c4": "Circuito oficial",
        "c5": "Sin solicitud"
      },
      {
        "grupo": "1101234567",
        "c1": "Valentina Mora Quintero",
        "c2": "Colegio Nuevo Horizonte",
        "c3": "Instituto San Judas",
        "c4": "Otro oferente",
        "c5": "Pendiente"
      },
      {
        "grupo": "1098765510",
        "c1": "Laura Gil Santos",
        "c2": "Instituto San Judas",
        "c3": "Dos filas en el SIMAT",
        "c4": "Duplicado en el SIMAT",
        "c5": "Sin solicitud"
      }
    ],
    "total": null
  },
  "IND.5": {
    "titulo": "Concordancia matrícula contratada",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Oferente",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Concuerdan",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Discordantes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c4",
        "rotulo": "Solo en el SIMAT",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Solo en la plataforma",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Colegio Nuevo Horizonte",
        "c1": 207,
        "c2": 12,
        "c3": 94.5,
        "c4": 7,
        "c5": 4
      },
      {
        "grupo": "Fundación Educativa del Caribe",
        "c1": 116,
        "c2": 7,
        "c3": 94.3,
        "c4": 4,
        "c5": 2
      },
      {
        "grupo": "Instituto San Judas",
        "c1": 145,
        "c2": 10,
        "c3": 93.5,
        "c4": 6,
        "c5": 4
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 468,
      "c2": 29,
      "c3": 94.2,
      "c4": 17,
      "c5": 10
    }
  },
  "IND.6": {
    "titulo": "Cupos contratados confirmados verificados",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Oferente",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Cumplen",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Con sesiones vencidas",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c4",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "Colegio Nuevo Horizonte",
        "c1": 117,
        "c2": 126,
        "c3": 92.9,
        "c4": 10
      },
      {
        "grupo": "Fundación Educativa del Caribe",
        "c1": 134,
        "c2": 146,
        "c3": 91.8,
        "c4": 14
      },
      {
        "grupo": "Instituto San Judas",
        "c1": 180,
        "c2": 196,
        "c3": 91.8,
        "c4": 12
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 431,
      "c2": 468,
      "c3": 92.1,
      "c4": 36
    }
  },
  "IND.7": {
    "titulo": "Alertas de extraedad valoradas con plan de acción",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Valorados a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Valorados tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin valorar",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 43,
        "c2": 26,
        "c3": 10,
        "c4": 4,
        "c5": 3,
        "c6": 40,
        "c7": 90,
        "c8": 65
      },
      {
        "grupo": "IE Sur",
        "c1": 34,
        "c2": 21,
        "c3": 9,
        "c4": 3,
        "c5": 1,
        "c6": 33,
        "c7": 90.9,
        "c8": 63.6
      },
      {
        "grupo": "IE San José",
        "c1": 27,
        "c2": 15,
        "c3": 7,
        "c4": 2,
        "c5": 3,
        "c6": 24,
        "c7": 91.7,
        "c8": 62.5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 104,
      "c2": 62,
      "c3": 26,
      "c4": 9,
      "c5": 7,
      "c6": 97,
      "c7": 90.7,
      "c8": 63.9
    }
  },
  "IND.8": {
    "titulo": "Alternativas educativas efectivamente iniciadas",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Iniciaron a tiempo",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Iniciaron tarde",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Sin iniciar",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Pendientes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Exigibles",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c7",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      },
      {
        "id": "c8",
        "rotulo": "Resultado a tiempo",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 23,
        "c2": 11,
        "c3": 4,
        "c4": 5,
        "c5": 3,
        "c6": 20,
        "c7": 75,
        "c8": 55
      },
      {
        "grupo": "IE Sur",
        "c1": 16,
        "c2": 8,
        "c3": 3,
        "c4": 4,
        "c5": 1,
        "c6": 15,
        "c7": 73.3,
        "c8": 53.3
      },
      {
        "grupo": "IE San José",
        "c1": 15,
        "c2": 6,
        "c3": 2,
        "c4": 3,
        "c5": 4,
        "c6": 11,
        "c7": 72.7,
        "c8": 54.5
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 54,
      "c2": 25,
      "c3": 9,
      "c4": 12,
      "c5": 8,
      "c6": 46,
      "c7": 73.9,
      "c8": 54.3
    }
  },
  "IND.8a": {
    "titulo": "Alternativas educativas efectivamente iniciadas › Excluidos",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Estudiante retirado",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Alternativa cancelada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Total excluidos",
        "tipo": "CANTIDAD"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 1,
        "c2": 1,
        "c3": 2
      },
      {
        "grupo": "IE Sur",
        "c1": 1,
        "c2": 1,
        "c3": 2
      },
      {
        "grupo": "IE San José",
        "c1": 1,
        "c2": 1,
        "c3": 2
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 3,
      "c2": 3,
      "c3": 6
    }
  },
  "IND.9": {
    "titulo": "Historias escolares completas y actualizadas",
    "nota": null,
    "columnas": [
      {
        "id": "grupo",
        "rotulo": "Establecimiento",
        "tipo": "TEXTO"
      },
      {
        "id": "c1",
        "rotulo": "Total",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c2",
        "rotulo": "Cumplen",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c3",
        "rotulo": "Sin historia",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c4",
        "rotulo": "Con faltantes",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c5",
        "rotulo": "Desactualizada",
        "tipo": "CANTIDAD"
      },
      {
        "id": "c6",
        "rotulo": "Resultado",
        "tipo": "PORCENTAJE"
      }
    ],
    "filas": [
      {
        "grupo": "IE Central",
        "c1": 40,
        "c2": 27,
        "c3": 5,
        "c4": 6,
        "c5": 2,
        "c6": 67.5
      },
      {
        "grupo": "IE Sur",
        "c1": 45,
        "c2": 33,
        "c3": 4,
        "c4": 6,
        "c5": 2,
        "c6": 73.3
      },
      {
        "grupo": "IE San José",
        "c1": 43,
        "c2": 36,
        "c3": 3,
        "c4": 3,
        "c5": 1,
        "c6": 83.7
      }
    ],
    "total": {
      "grupo": "Total",
      "c1": 128,
      "c2": 96,
      "c3": 12,
      "c4": 15,
      "c5": 5,
      "c6": 75
    }
  }
}
