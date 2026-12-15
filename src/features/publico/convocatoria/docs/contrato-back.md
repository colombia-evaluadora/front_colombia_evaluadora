Contrato con el SSO (comms-service y file-service), sin sesión:

- `GET /comms/convocatorias/:proceso` → `{ rows: ConvocatoriaPublica[] }` (`api/convocatoria.ts`), una fila por elección convocada. 404 si no existe o no está publicado.
- `GET /comms/convocatorias/:proceso/elecciones/:eleccion/acta` → PDF del acta publicada.
- `GET /files/convocatorias/:proceso/reglamento` → reglamento vigente.

No trae padrón, soportes, correos ni participación individual. `fotoUrl` llega solo con la autorización del acudiente. Mock: `src/mocks/handlers/convocatoria-publica.ts`.
