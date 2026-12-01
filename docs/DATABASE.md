# Base de datos

`User` tiene email único, rol y estado. `Profile` incluye aceptación de términos, consentimiento promocional opcional y sucursal preferida. `Session` y `AuthToken` guardan hashes, caducidad y referencias. `RateLimit` usa contadores temporales aplicados de forma atómica. `AuditLog` registra actor, acción, entidad y hora.

`Category` agrupa `Service`. `BranchService` usa una clave compuesta para disponibilidades, duración, importes en centavos de ARS y vigencia de promociones en cada sucursal. Los horarios promocionales se cargan en hora de Buenos Aires y se guardan como UTC por Prisma. `CatalogSettings` guarda el texto de precio no configurado.

Aplicá migraciones versionadas con `npm run db:migrate`. Para datos demo usá una base separada, descartable desde las herramientas de tu PostgreSQL. En producción, habilitá backups cifrados y restauración puntual en tu proveedor. Verificá una restauración en una base aislada antes del lanzamiento; restringí su acceso y conservá una política de retención.
