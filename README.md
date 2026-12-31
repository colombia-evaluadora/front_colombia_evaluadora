<div align="center">

<img src="src/assets/logo.svg" alt="" width="340">

# Colombia Evaluadora

Aplicación web para gestionar establecimientos educativos: matrícula, planeación docente, convivencia, comunicaciones y evaluación del desempeño.

[![CI](https://github.com/colombia-evaluadora/front_colombia_evaluadora/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/colombia-evaluadora/front_colombia_evaluadora/actions/workflows/ci.yml?query=branch%3Adev)

[Demo](https://devv2.colombiaevaluadora.com) · [Empezar](#empezar) · [Cómo funciona](#cómo-funciona) · [Documentación](#documentación) · [Contribuir](#contribuir)

</div>

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagenes/inicio-oscuro.webp">
  <img src="docs/imagenes/inicio-claro.webp" alt="Pantalla de Inicio con el menú lateral, los filtros y las tarjetas de lo que requiere atención">
</picture>
</p>

Este repositorio es el **front**. El back (cuentas, permisos, datos y reportes) vive en un repositorio aparte, `SSO`. No lo necesita para probar la aplicación: funciona completa con datos de prueba.

## Qué incluye

| Módulo | Para qué sirve |
|---|---|
| Inicio | Lo que requiere atención, indicadores y avisos, según el rol |
| Cobertura educativa | Inscripciones, matrícula, promoción e informes |
| Establecimiento educativo | Datos del establecimiento, sedes, funcionarios y períodos académicos |
| Gestión académica | Referentes curriculares, planeador, asistencia, seguimiento e informes |
| Gestión estudiantil | Convivencia, observador, citaciones, prevención, reintegración e inclusión |
| Comunicaciones | Comunicados, mensajería interna y procesos de elección |
| Evaluación del desempeño | Ciclos, evaluaciones, recursos y consolidado |
| Configuración de reportes | Documentos y plantillas |
| Administración | Roles y menús, listas de valores, registro de actividad y licencia |
| Portal | Vista de acudientes y estudiantes |

El menú de cada persona lo decide el back según sus roles.

## Empezar

Necesita [Node 24](https://nodejs.org) y [pnpm](https://pnpm.io/installation) 11 o superior.

```bash
git clone https://github.com/colombia-evaluadora/front_colombia_evaluadora.git
cd front_colombia_evaluadora
git switch dev
pnpm install
cp .env.example .env
```

En `.env`, encienda los datos de prueba:

```ini
VITE_APP_ENABLE_API_MOCKING=active
```

```bash
pnpm dev
```

Abra <http://localhost:5173> y entre con `docente@example.com` (escríbalo en «Número de documento») y la contraseña `password`. La primera vez tarda unos segundos más, mientras Vite prepara la aplicación.

<details>
<summary><b>Más usuarios de prueba</b></summary>

Todos usan la contraseña `password`. Solo existen en los datos de prueba.

| Correo | Rol |
|---|---|
| `admin@example.com` | Administrador |
| `rector@example.com` | Administrador del establecimiento |
| `coordinador@example.com` | Coordinador |
| `docente@example.com` | Docente |
| `director-docente@example.com` | Docente y director de grupo |
| `estudiante@example.com` | Estudiante |
| `acudiente@example.com` | Acudiente |
| `territorial@example.com` | Administrador territorial |
| `supervisor@example.com` | Supervisor territorial |

La lista completa está en [`src/mocks/db/auth.ts`](src/mocks/db/auth.ts).

</details>

### Usar un back real

Deje `VITE_APP_ENABLE_API_MOCKING=inactive` y ponga en `VITE_APP_API_PROXY_TARGET` la dirección del gateway; con el SSO en su equipo es `http://localhost:8080`. Las demás variables están explicadas en [`.env.example`](.env.example).

> [!WARNING]
> Todo lo que empieza por `VITE_APP_` queda visible en el navegador. No ponga ahí claves ni contraseñas.

## Cómo funciona

```mermaid
flowchart LR
    N["Navegador<br/>React"] -->|"/api"| W["Cloudflare Worker<br/>sirve la web y reenvía /api"]
    W --> G["Gateway del SSO"]
    G --> A["Cuentas y permisos"]
    G --> Q["Datos académicos"]
    G --> O["Archivos, reportes,<br/>mensajes e IA"]
    N -.->|"con datos de prueba"| M["MSW<br/>simula el back en el navegador"]
```

- **Un solo origen.** El navegador siempre llama a `/api`. En desarrollo lo reenvía Vite; publicado, el [Worker](worker/index.js).
- **Sin conexión.** Se puede instalar y consultar lo guardado sin internet. Ver el [plan](docs/offline/PLAN-offline.md) y cómo [apagarlo](docs/offline/KILL-SWITCH.md).
- **Hecho con** React 19, TypeScript, Vite, TanStack (Router, Query, Form y Table), Base UI y Tailwind CSS 4.

```
src/
  router.tsx     todas las rutas
  config/        rutas, variables de entorno y migas
  features/      una carpeta por módulo: api, componentes, hooks y páginas
  components/    piezas compartidas; components/ui es el sistema de diseño
  lib/           clientes HTTP, sesión, permisos y modo sin conexión
  mocks/         datos de prueba
worker/          Worker de Cloudflare
```

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Abre la aplicación en desarrollo |
| `pnpm typecheck` | Revisa los tipos |
| `pnpm lint` | Revisa el estilo del código |
| `pnpm test` | Corre todas las pruebas unitarias |
| `pnpm test:changed` | Corre solo las pruebas de lo que cambió |
| `pnpm build` | Compila para publicar |
| `pnpm storybook` | Abre el sistema de diseño en el puerto 6006 |
| `pnpm fe help` | Ayudas del repositorio: buscar, crear pantallas y copias de trabajo |

## Ambientes

| Ambiente | Rama | Datos | Cuándo se publica |
|---|---|---|---|
| [Demo](https://devv2.colombiaevaluadora.com) | `dev` | De prueba | Al pasar el CI en `dev` |
| Test | `test` | Back de test | Al promover `dev` a `test` |
| Producción | `main` | Reales | Con una etiqueta `v*` y aprobación |

Detalle, secretos y cómo devolver una versión: [ci-cd.md](.claude/rules/ci-cd.md).

## Documentación

| Quiero… | Leer |
|---|---|
| Entender las convenciones antes de tocar código | [CLAUDE.md](CLAUDE.md) |
| Conectar una pantalla con el back | [patrones-api.md](.claude/rules/patrones-api.md) |
| Hacer un formulario o una lista | [patrones-formularios.md](.claude/rules/patrones-formularios.md) y [patrones-listas.md](.claude/rules/patrones-listas.md) |
| Agregar datos de prueba | [mocks-y-contrato.md](.claude/rules/mocks-y-contrato.md) |
| Escribir y correr pruebas | [tests.md](.claude/rules/tests.md) |
| Ver contratos y planes por módulo | [docs/](docs) |

`CLAUDE.md` y `.claude/rules/` sirven igual a personas y a asistentes de código.

## Contribuir

1. Cree su rama desde `dev`: `git switch -c feat/lo-que-hace origin/dev`.
2. Antes de subir: `pnpm typecheck && pnpm lint && pnpm test:changed`.
3. Escriba los commits como `tipo(módulo): qué cambia`, por ejemplo `fix(matricula): guarda el grado elegido`.
4. Abra el PR hacia `dev` y complete la plantilla. Se une con el CI en verde.

`test` y `main` solo reciben promociones. Si su cambio altera algo de esta página, actualícela en el mismo PR.

¿Encontró un error o tiene una duda? Abra un [issue](https://github.com/colombia-evaluadora/front_colombia_evaluadora/issues).

## Licencia

El código es visible, pero no tiene licencia de código abierto. Para usarlo fuera del proyecto, pida permiso al equipo.
