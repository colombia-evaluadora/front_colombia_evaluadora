---
name: integrando-endpoint-front
description: >-
  Pasos para conectar una pantalla del front de coleval con un endpoint del SSO sin tocar su UI:
  elegir cliente, leer el hook en modo mock antes del handler, mapear snake→camel, ids en vez de
  códigos, catálogos por TLISTA_VALOR, query keys con factory, y qué anotar en pendientes-back
  cuando el back no lo tiene. Usar al empalmar una vista con un endpoint nuevo o cambiado.
---

# Empalmar una vista con el backend

1. **Contrato primero.** Mira el endpoint vecino ya integrado y la colección/migración del back
   (`public.query.path_template`, firma de `fn_*`). Nombres UPPER_SNAKE exactos; no los inventes.
2. **Cliente:** `evalCol` (preferido para eval-col) · `api` (auth/sso-admin) · `files` ·
   `downloadReport`. Con mocks, `apiPath(mock, real)` (sin `/eval-col` dentro de `realPath`).
3. **Hook antes que handler:** en modo mock el path y la forma los dicta el hook; léelo antes de
   escribir el handler MSW (datos en `mocks/db/<dominio>`, handler en `mocks/handlers/<dominio>`,
   registrado en `index.ts`, rutas estáticas antes que `:id`).
4. **Query hook:** `ThingRow` snake → `toThing` camel; `pageCount` con `toPaginated` (no
   `Math.ceil` a mano); keys solo desde la factory `api/query-keys.ts`, cada nivel extiende el
   anterior; la invalidación va en el hook de mutación.
5. **Entrada:** manda ids/PK que el front ya tiene (no códigos), catálogos de
   `GET /eval-col/select/:CATEGORIA` (`PK_LISTA_VALOR`). Todo llega como string al back: no
   «arregles» tipos aquí.
6. **Lo que el back no tiene** (ruta, campo, validación): se pide o se anota en
   `docs/<módulo>/pendientes-back.md` (ruta, cuerpo, respuesta, errores, mock, regla); no se
   simula con lógica en el front.
7. **Sin tocar la UI.** Si el modelo cambia de forma (agregado → dos recursos), orquesta las
   llamadas detrás del mismo diálogo (crear padre → id → hijos). Solo se reestructura la UI si el
   usuario lo pide; ante la duda, preguntar antes de escribir componentes.
8. Cierra con la skill `verificando-front-rapido`.

Trampas que ya costaron tiempo: `useMenuPermission` deniega todo mientras carga · un `Select` sin
`toSelectItemsMap` no muestra la etiqueta · con `NoticeProvider` los errores de axios no salen
solos · `date-value` vs `date-time-value` tienen `formatDateValue` distinto · los PUT de reemplazo
total borran archivos no reenviados por `archivoId` · `fecha` de `/calificaciones` es el eco de
`?fecha=`.
