---
paths:
  - "src/lib/forms/**"
  - "src/features/**/components/**/dialog*.tsx"
  - "src/features/**/components/**/form*.tsx"
  - "src/features/**/components/forms/**"
  - "src/features/**/pages/**/*form*.tsx"
---

# Patrones de formularios (antes CLAUDE.md §7)

- **Preferido**: `useAppForm` de `@/lib/forms` + schema zod en `validators: { onChange/onSubmit: schema }` + **campos registrados** dentro de `<form.AppField>`. No reimplementes `Field`/`FieldLabel`/`FieldError`/`aria-invalid` a mano:
  ```tsx
  const form = useAppForm({ defaultValues, validators: { onSubmit: schema }, onSubmit: ({ value }) => save(value) })
  <form.AppField name="nombre">{(f) => <f.TextField label="Nombre" required maxLength={130} />}</form.AppField>
  <form.AppField name="peso">{(f) => <f.NumberField label="Peso (%)" valueAs="number" suffix="%" />}</form.AppField>
  <form.AppField name="estadoId">{(f) => <f.SelectField label="Estado" options={opts} emptyValue={0} clearable />}</form.AppField>
  <form.AppField name="inicio" validators={{ onChange: fn }}>{(f) => <f.DateField label="Inicio" minDate={min} />}</form.AppField>
  <FormDisabledProvider disabled={soloLectura}>…sección…</FormDisabledProvider>
  ```
  - Props comunes: `label`, `required` (agrega `*`), `description` (se oculta mientras hay error; string → `FieldDescription`, nodo → tal cual), `variant` (default `outlined`), `disabled`, `id` (default el nombre del campo). `placeholder` default "Agregar" en inputs.
  - **Todo campo lleva el recuadro estándar (`outlined`)**, también en celdas de tabla y filtros. Fuera de un `<Field variant="outlined">`, `Input`, `SelectTrigger` y `SelectOpciones` salen subrayados: poné `variant="outlined"`; en `Textarea`, `TEXTAREA_OUTLINED`.
  - `NumberField`: siempre `type="text"` + `toDigitsOnly`. `valueAs="string"` (default, VARCHAR numérico) o `"number"` (vacío → `NaN`, lo rechaza `z.number()`); `maxDigits`, `max`, `suffix`.
  - `SelectField`: recibe `SelectOption[]` (`value`/`label`), resuelve `toSelectItemsMap` y el centinela `__none__` adentro y devuelve el `value` original (number o string). `emptyValue` (default `""`), `clearable`, `placeholder` (default "Seleccione"), `renderValue` (p. ej. un `Badge`).
  - `DateField`: `mode="date"` usa `date-value` (vacío → `""`); `nullable` usa el `formatDateValue` de `date-time-value` (vacío → `null`); `mode="datetime"` usa `date-time-value`. Pasa `minDate`/`maxDate`/`disabledRanges`/`enabledDaysOfWeek`.
  - `TextareaField` muestra `CharacterCounter` si hay `maxLength`. `TextField` acepta `transform` (sanitizadores de `text-input.ts`).
  - Estado inválido: `isFieldInvalid(field, submissionAttempts)` (`isTouched || submissionAttempts > 0`, y con errores). Usalo también en campos propios (combobox, radio) montados con `useFieldContext`.
  - `FormDisabledProvider` deshabilita los campos registrados de toda la sección (Base UI ignora `<fieldset disabled>`); los providers anidados se suman.
  - Mensajes: `@/lib/forms/messages` — `required("El código")`, `required("La fecha", { femenino: true })`, `maxLength(130, "El nombre")`, `minLength`, `range`, `invalidEmail`, `invalidUrl`, `invalidDate`, `fileTooLarge`, `invalidFileType`, `REQUIRED`, `INCOMPLETE_FORM`. No escribas otra vez "El nombre es obligatorio" a mano.
  - No vuelvas a `parse`/`safeParse` el schema en `onSubmit`: solo corre si el validador pasó.
- Botón de submit externo con `form={FORM_ID}`. Create y edit comparten componente.
- Referencia: `establishment/academic-period/components/dialogs/dialog-create-evaluation-period.tsx` (piloto: texto, número con sufijo, fechas con validadores por campo, select con badge). Los demás forms de `academic-period` todavía usan `useForm` + `<form.Field>` a mano: migralos cuando los toques.
- **No copies** los forms `useState` + `safeParse` manual de campuses/employees/institution/curricular-references (salvo que edites ahí mismo).
- Diálogo con form: `NoticeBanner` local para errores mientras está abierto; éxito con `notify()` de página y cerrar; `ConfirmDiscardDialog` al cerrar sucio; no cerrar mientras hay save pendiente.
- Inputs numéricos que son VARCHAR: `toDigitsOnly`, no `type="number"`.

## Validaciones típicas de campos por módulo (medido en 2026-12; `pnpm fe validaciones <módulo>` lo recalcula)

Qué repite cada módulo en sus formularios (apariciones sobre ~2.600 ficheros de features):

| Módulo | Lo típico |
|---|---|
| `establishment` (806) | `.trim()`, `required(msg)`, `SelectField` con ids de catálogo, números, `.min(1)` |
| `coverage` (803) | `kind=` (65), `z.enum` (53), `SelectField`, opcionales, números |
| `administration` (487) | sanitizadores `toXxxInput` (33), `z.enum`, `.int()`, números de parámetros |
| `comunicaciones` (417) | `.trim()` + `.max(n)` (textos), `superRefine` entre campos (22: fechas y longitudes) |
| `gestion-estudiantil` (217) | `.trim()`, fechas (`DateField`, 38), `kind=`, números |
| `planeador` (169) | `.trim()`, `kind=`, `SelectField` |
| `academic-management` (165) | opcionales, números, `z.array` |

Totales del repo: `.trim()` 616 · `required()` 152 · `kind=` 143 (`texto-largo` 69, `nombre` 27, `texto` 17, `correo` 9) · `superRefine` 108
(sobre todo rangos de fechas: chat, `academic-period`, `employees`).

**Huecos que conviene cerrar:** los helpers de `messages.ts` casi no se usan donde existen (`invalidEmail` 7 veces, `range()` 4, `invalidUrl` 1)
y hay mensajes literales repetidos que no pasan por ellos («La descripción», «La abreviación», «El orden debe ser de 1 a 99», «El motivo debe
tener entre 10 y 500 caracteres»). Usa `required/maxLength/minLength/range/invalidEmail/invalidUrl/invalidDate`, `kind=` en vez de `transform` a mano,
y `toPageCount`/`range` en vez de reescribir el texto.

**Cómo componerlas (en vez de escribirlas a mano):**
- `pnpm fe campo "nombre:texto:80!" "correo:correo!" "inicio:fecha!=Fecha de inicio" "fin:fecha!=Fecha de fin" --rango "inicio<fin"` fusiona en un solo
  `z.object` las validaciones de todos los campos (trim, obligatorio, longitud, patrón, correo/URL/fecha/rango) más los campos del formulario y los valores
  iniciales. `pnpm fe campo --tipos` lista los 16 tipos (`texto`, `nombre`, `documento`, `telefono`, `correo`, `fecha`, `numero`, `porcentaje`, `select`, `enum`, `bool`…).
- `pnpm fe new schema <área/nombre> <Entidad> --campos "…" --write` escribe o reemplaza el `FormSchema` de `api/schema.ts` (fusiona imports);
  `new screen|feature|dialog|mock … --campos "…"` generan tipos, esquema, diálogo y datos de ejemplo con esos mismos campos.
- Sintaxis: `nombre:tipo[:parámetro][!][=Etiqueta]` (`!` obligatorio; parámetro = máximo, `min-max`, `A|B|C` o, en `select`/`multi`, la **categoría de `TLISTA_VALOR`**).
  **El origen de un `select`/`multi` es casi siempre una categoría** (`tipoId:select:TIPO_DOCUMENTO!=Tipo` genera `useCatalogo("TIPO_DOCUMENTO")` y el `SelectField` con esas opciones), pero
  puede ser **el select de una entidad**: `sedeId:select:@/sedes|pk_tsede|nombre!=Sede` genera un hook propio del feature (`api/query/use-sede-id-opciones-query.ts`, key `opciones`) que llama a
  `GET /eval-col/sedes` y mapea esas columnas (sin columnas, usa `pk_<campo>` y `nombre` con un `TODO(fe)` para confirmarlas); los campos que apuntan al mismo endpoint comparten hook y,
  con `--mock`, handler. `sedes:multi:SEDE_TIPO` genera el combobox múltiple con chips (`ChipsSeleccion`). Sin origen, la lista queda vacía con un `TODO(fe)` (las listas salen del endpoint, nunca fijas). El género sale solo en las palabras comunes (fecha, descripción,
  dirección…); `--fem campo` lo fuerza. Las validaciones generadas se comprobaron ejecutándolas con zod y `messages.ts` reales (25 casos: obligatorio, longitud, correo, URL, teléfono,
  documento, fechas y rango entre fechas, rango numérico, NaN en números opcionales, enum, select, multi).
