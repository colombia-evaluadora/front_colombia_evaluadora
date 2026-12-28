# Licencia — contrato con el back

Consumo del Servicio de Licencias, igual en Colombia Evaluadora y en PIGSE. Spec: Administración del Sistema, Sección 7.4 y 9.7. Mock: `src/mocks/handlers/licencia.ts`. El navegador no habla con el servicio: lo hace `sso-admin`, que guarda la última respuesta.

Sin las variables `LICENCIA_COLEVAL_*` en el SSO, la plataforma no exige licencia: se crean establecimientos sin cupo y se ven todos los módulos.

| Endpoint | Respuesta |
|---|---|
| `GET /eval-col/licencia` | `rows[0].resultado` con la forma de `licencia/api/types.ts`; 403 sin ver `LICENCIA`, 404 si no hay licencia configurada |
| `GET /eval-col/licencia/rutas-no-incluidas` | `rows[].path`: vistas de los módulos que la licencia no incluye; la abre cualquier rol y va vacía si no se exige licencia |
| `POST /sso-admin/licencia/COLOMBIA-EVALUADORA/reservas` | `{ exigida, id }`; 409 con el motivo (cupo completo, licencia no vigente), 503 sin conexión |
| `POST /sso-admin/licencia/COLOMBIA-EVALUADORA/reservas/:id/abandonar` | 204 |
| `POST /sso-admin/licencia/COLOMBIA-EVALUADORA/ampliaciones` (`CUPO_ADICIONAL`, `MOTIVO`) | 201; 400, 409 o 503 |

- Crear un establecimiento y convertir una sede apartan un cupo antes y lo devuelven si fallan (`src/lib/cupo-licencia.ts`). La base rechaza el alta sin reserva.
- El menú y los permisos llegan sin los módulos que la licencia no incluye.
- Solicita la ampliación el Superadministrador; el Administrador territorial solo consulta (Regla 56).
- Quien abre la dirección de un módulo no contratado ve *Módulo no disponible* (S.15.MOD.1); el guard de `/app` lo decide con `rutas-no-incluidas` cuando el menú no da la vista.
- Cada situación nueva (sin conexión por más de 24 horas, vencida, suspendida, cupo completo, no válida) llega a la campana del Administrador y del Administrador territorial como `LICENCIA_INSTALACION`, sin correo ni push. Inicio pone las vigentes al comienzo de Avisos, con la licencia que ya leyó (S.15.AVI.1, S.15.INI.1).

## Mock: cómo ver cada caso

El selector «Licencia (solo datos de prueba)» de Establecimientos (solo con mocks) guarda el escenario en `localStorage` (`licencia-mock-escenario`); vale para toda la app hasta cambiarlo.

| Pantalla | Usuario | Escenario | Qué hacer |
|---|---|---|---|
| E.1.LIS.2b | supervisor@example.com | cualquiera que bloquee | Abrir Establecimientos |
| E.1.EST.4 / 4e | supervisor@ / admin@example.com | Cupo completo | Nuevo establecimiento |
| E.1.EST.4a, 4b, 4c, 4d | supervisor@example.com | Vencida, Suspendida, Sin conexión, Alterada | Nuevo establecimiento |
| E.1.EST.4f / 4g | supervisor@ / admin@example.com | Entorno de respaldo | Nuevo establecimiento |
| E.1.EST.4h | admin@example.com | Entorno de prueba | Abrir Establecimientos (franja e «IE Piloto · De prueba») |
| E.2.MOV.2a | admin@example.com | Cupo completo | Sedes › Modificar «Sede 2» › Cambiar establecimiento › Convertir en establecimiento |
| S.15.MOD.1 | cualquiera | Módulo no incluido | Abrir la dirección de una vista del módulo que falta en el menú |

## Falta

- 2026-12-24 · Consulta previa al pulsar «Nuevo establecimiento» o «Convertir en establecimiento» (Establecimiento, Regla 119; E.1.EST.4 a 4g, E.2.MOV.2a): `GET /sso-admin/licencia/COLOMBIA-EVALUADORA/creacion` → `{ permitida, motivo: CUPO_COMPLETO|VENCIDA|SUSPENDIDA|SIN_CONEXION|NO_VALIDA|RESPALDO|null, cupoContratado, cupoUtilizado, fechaFin }`, sin apartar cupo; abierto a quien tenga crear en `ESTABLECIMIENTO` (el Supervisor territorial no ve `LICENCIA`); 404 = sin licencia configurada (deja seguir). El texto por rol lo arma el front (`institution/utils/bloqueo-creacion.ts`).
- 2026-12-24 · Finalidad del entorno (Servicio de Licencias, Regla 23; E.1.EST.4h): `GET /sso-admin/licencia/COLOMBIA-EVALUADORA/entorno` → `{ finalidad: PRODUCCION|PRUEBA|RESPALDO }`, para toda sesión (la franja va en todas las pantallas); 404 = producción. En prueba, `reservas` responde `{ exigida: false }`; en respaldo, 409.
- 2026-12-24 · Listado de establecimientos (`fn_est_listar_paginado`): columna `de_prueba` (boolean) para la marca «De prueba» bajo el nombre; el alta en un entorno de prueba la deja en true.
