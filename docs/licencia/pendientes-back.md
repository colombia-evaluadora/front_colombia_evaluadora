# Licencia — pendientes del back

Lo que usa el front (`src/features/administration/licencia`) y el SSO aún no tiene. Spec: Administración del Sistema, Sección 7.4 y 9.7. Mock: `src/mocks/handlers/licencia.ts`.

## Menú

- `TMENU` «Licencia», código `LICENCIA`, hijo de Administración del Sistema, ruta `/app/administracion/licencia`.
- Superadministrador: ver + crear (crear = Solicitar ampliación). Administrador territorial: solo ver (Regla 56).

## GET `/eval-col/licencia`

Respuesta `{ rows: [{ resultado }] }`, con `resultado`:

| Campo | Tipo | Nota |
|---|---|---|
| `estado` | `PENDIENTE_ACTIVACION` \| `PROGRAMADA` \| `VIGENTE` \| `VENCIDA` \| `SUSPENDIDA` \| `NO_VALIDA` | `NO_VALIDA` la pone Control Escolar si la firma no valida o la instalación no está autorizada |
| `cliente` | texto | |
| `modalidad` | `ADMINISTRADO_SOLINCES` \| `INFRAESTRUCTURA_CLIENTE` | |
| `fechaInicio`, `fechaFin` | `yyyy-MM-dd` | en la zona de la contratación |
| `zonaHoraria` | texto | se muestra tal cual, p. ej. «hora de Colombia» |
| `cupoContratado`, `cupoUtilizado`, `cupoEnTramite` | entero | disponibles y % los calcula el front |
| `ultimaComunicacion` | ISO con hora \| null | null = nunca se comunicó |
| `conectado` | boolean | false = la fecha se lee «Sin conexión desde» |
| `version` | entero | |
| `modulos` | `[{ codigo, nombre, submodulos: [{ codigo, nombre }] }]` | los habilitados (Regla 57) |

Nunca valores económicos, observaciones internas de SOLINCES, datos técnicos ni claves. Gate: ver `LICENCIA`.

## POST `/eval-col/licencia/solicitudes-ampliacion`

Cuerpo `{ CUPO_ADICIONAL: entero 1–99999, MOTIVO: texto 10–500 }`. Gate: crear `LICENCIA`.

Errores (el `message` se muestra en el modal):
- 400 «El cupo adicional debe ser un número entero mayor que cero.»
- 400 «El motivo debe tener entre 10 y 500 caracteres.»
- 503 «No hay conexión con el servicio de licencias. Intente enviar la solicitud cuando se restablezca.»

El cupo no cambia al enviar; cambia cuando SOLINCES emite la licencia actualizada.

## Fuera de esta pantalla (otra entrega)

- Bloqueo al crear establecimiento / convertir sede (Establecimiento, Regla 119).
- Avisos de campana e Inicio (S.15.AVI.1, S.15.INI.1).
- Página «Módulo no incluido en la licencia» (S.15.MOD.1) y franja de entorno de prueba.
