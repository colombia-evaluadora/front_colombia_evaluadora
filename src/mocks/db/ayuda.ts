/** Manuales de ejemplo: misma forma que TMANUAL_AYUDA (archivo + markdown con encabezado). */
export const manualesAyudaMock: { archivo: string; contenido: string }[] = [
  {
    archivo: "00-primeros-pasos",
    contenido: `---
modulo: Primeros pasos
---

## Mi cuenta y seguridad

Cambie su contraseña desde el menú de su usuario.

## Lo que veo y puedo hacer

Si no ve una opción, su rol no tiene ese permiso en la sede.
`,
  },
  {
    archivo: "20-cobertura",
    contenido: `---
modulo: Cobertura Educativa
rutas: /app/cobertura
---

## ¿Qué hace el módulo?

Gestiona la matrícula de los estudiantes.

## La vista Matrícula
<!-- pantallas: /app/cobertura/matricula -->

Muestra los estudiantes matriculados de los períodos Abiertos.

### Exportar

Las columnas visibles, con los filtros aplicados.
`,
  },
  {
    archivo: "90-bitacora",
    contenido: "---\nmodulo: Bitácora\nrutas: /app/registro-de-actividad\nsinManual: true\n---\n",
  },
]

export const ayudaActualizadaMock = "2026-12-18"
