# Avance

## Agenda Los Troncos (25 de noviembre de 2026)

- Se cargaron dirección, teléfono y horario oficial de Los Troncos y las fotos entregadas de Lucas, Agustín, Brian, Gonza y Santi.
- La agenda usa, por ahora, el horario común de la sucursal. Los turnos duran 30 minutos y se ofrecen en una ventana de 14 días. Este intervalo necesita validación comercial antes de publicación.
- Se añadieron selección de sucursal y barbero, calendario de disponibilidad, confirmación, cancelación, historial y vista administrativa `/admin/turnos`.
- PostgreSQL impide dos reservas confirmadas del mismo barbero, día y horario mediante un índice único parcial. Se registran confirmaciones y cancelaciones en auditoría.
- Se guardaron los identificadores de sucursal y barberos observados en Kairos Caja. Kairos Club ya intenta enviar altas y cancelaciones mediante una API protegida, mantiene el estado pendiente/sincronizado y permite reintentar desde administración. El código receptor y la vista de turnos están preparados en el checkout independiente de Kairos Caja; todavía no están publicados y los turnos sólo se guardan en Kairos Club hasta verificar y desplegar ese Site.
- El registro de Kairos Membresía existente usa DNI, fecha de nacimiento e institución; se pidió confirmar si Kairos Club debe compartir ese padrón o manejar socios propios antes de conectarlos.
- El repositorio de Kairos Club sigue separado de Los Hermanos y aún no tiene remoto GitHub configurado.

## Checklist integral (25 de noviembre de 2026)

El alcance completo de acceso, agenda, fidelización, comunidad, Academia, administración e integraciones se desglosó en [CHECKLIST-FUNCIONAL.md](CHECKLIST-FUNCIONAL.md). La autorización para las fases 2 a 7 ya fue recibida. Comenzó la Fase 2 con el modelo de barberos, la gestión administrativa, el directorio público y la preferencia de profesional en el perfil. La agenda y las fases posteriores siguen pendientes. Antes de publicar información comercial se necesitan los datos oficiales de Kairos.

## Fase 0

Archivos principales: `package.json`, `compose.yaml`, `prisma/schema.prisma`, migración inicial, `.github/workflows/ci.yml` y `docs/`. Se creó un repositorio local independiente y la migración inicial se aplicó correctamente a PostgreSQL local.

## Fase 1

Archivos principales: `src/app/`, `src/lib/`, `src/components/`, `public/`, seeds y `tests/`. Portada, catálogo y ficha, directorio de sucursales, registro, login, perfil, dashboard, administración del catálogo y fallback offline. Los turnos, QR personal, puntos, sorteos, comunidad e integraciones se abordarán en sus fases correspondientes.

La verificación y recuperación requieren SMTP. El registro en producción requiere el texto legal aprobado. Quedan pendientes las pruebas manuales de instalación en dispositivos reales y la configuración de información comercial.

## Validación

- Migración y datos de demostración aplicados desde cero sobre PostgreSQL local.
- ESLint, TypeScript, build de producción y cinco pruebas unitarias aprobados.
- Tres pruebas Playwright aprobadas en Chrome, con registro, acceso, edición de perfil, control de roles, publicación de catálogo, diseño móvil de 375 px y fallback offline.
- La auditoría de npm reportó cero vulnerabilidades con el lockfile de esta entrega. Se fijó temporalmente `effect` a una versión corregida bajo `@prisma/config`. Revisá si el override sigue siendo necesario al actualizar Prisma.
- La entrega de correo con un proveedor SMTP y la instalación en iPhone/Android requieren comprobaciones propias antes de salir a producción.

El siguiente hito propuesto es Fase 2: perfiles de barberos, disponibilidad y solicitudes de turno confirmadas por personal autorizado.

## Verificación de la Fase 2 en curso

- Migración `202611250001_barbers` aplicada a PostgreSQL local.
- Cliente Prisma 7.10.1 regenerado; `/barberos` responde con estado vacío correcto.
- La compilación de administración y perfil se comprobó con rutas protegidas; sus formularios requieren una sesión de prueba para verificar el flujo completo.
- La comprobación TypeScript sigue pendiente por una lectura anormalmente lenta de dependencias en el entorno local.
