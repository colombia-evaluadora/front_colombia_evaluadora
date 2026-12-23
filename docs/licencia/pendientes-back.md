# Licencia — contrato con el back

Consumo del Servicio de Licencias, igual en Colombia Evaluadora y en PIGSE. Spec: Administración del Sistema, Sección 7.4 y 9.7. Mock: `src/mocks/handlers/licencia.ts`. El navegador no habla con el servicio: lo hace `sso-admin`, que guarda la última respuesta.

Sin las variables `LICENCIA_COLEVAL_*` en el SSO, la plataforma no exige licencia: se crean establecimientos sin cupo y se ven todos los módulos.

| Endpoint | Respuesta |
|---|---|
| `GET /eval-col/licencia` | `rows[0].resultado` con la forma de `licencia/api/types.ts`; 403 sin ver `LICENCIA`, 404 si no hay licencia configurada |
| `POST /sso-admin/licencia/COLOMBIA-EVALUADORA/reservas` | `{ exigida, id }`; 409 con el motivo (cupo completo, licencia no vigente), 503 sin conexión |
| `POST /sso-admin/licencia/COLOMBIA-EVALUADORA/reservas/:id/abandonar` | 204 |
| `POST /sso-admin/licencia/COLOMBIA-EVALUADORA/ampliaciones` (`CUPO_ADICIONAL`, `MOTIVO`) | 201; 400, 409 o 503 |

- Crear un establecimiento y convertir una sede apartan un cupo antes y lo devuelven si fallan (`src/lib/cupo-licencia.ts`). La base rechaza el alta sin reserva.
- El menú y los permisos llegan sin los módulos que la licencia no incluye.
- Solicita la ampliación el Superadministrador; el Administrador territorial solo consulta (Regla 56).

## Falta

- Avisos de campana e Inicio (S.15.AVI.1, S.15.INI.1).
- Página «Módulo no incluido en la licencia» (S.15.MOD.1) y franja de entorno de prueba.
