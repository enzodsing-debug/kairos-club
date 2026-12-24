## Puntos visibles y sincronizados con Kairos Caja (17 de diciembre de 2026)

- El endpoint autenticado que ya recibe las ventas de Kairos Caja también expone, por GET, los puntos vigentes para los nombres de servicios y productos consultados.
- La resolución usa exactamente las mismas reglas y alias que acreditan los puntos en Kairos Club. Un producto o servicio sin regla activa devuelve 0 puntos, sin inventar valores en Caja.
- La respuesta no se cachea; de este modo los cambios administrativos de puntos quedan disponibles para Caja sin mantener un catálogo duplicado.
- Verificación: lint, TypeScript, pruebas unitarias, compilación y la prueba adaptable vigente. Los dos recorridos E2E antiguos de registro y catálogo siguen aislados porque esperan pantallas anteriores; no cubren esta API.

## Puntos y ranking vinculados a ventas de Caja (9 de diciembre de 2026)

- El ranking toma únicamente las líneas de ventas confirmadas que Kairos Club recibió por su endpoint autenticado de Caja. La consulta GET de verificación que respondía 401 deja de vaciar la tabla pública.
- Cada servicio y producto de barbería suma puntos por cantidad; una venta con tres cortes acredita tres unidades al socio pagador. El ID de venta y línea impide duplicar eventos reenviados. Las correcciones de cantidad actualizan el movimiento existente y las cancelaciones lo retiran.
- Los registros de prueba no generan historial ni puntos. Bebidas y alimentos quedan fuera de las reglas de productos. El alta de una cuenta sin venta no aparece en el ranking.
- La conciliación administrativa no interpreta 404 como cero ventas y muestra un fallo cuando Caja no puede verificarse. No se hizo una limpieza masiva de datos ni se modificó Kairos Control.
- Verificaciones: lint, TypeScript, pruebas unitarias y compilación pasaron; las pruebas de navegador existentes fallan por expectativas antiguas de registro y portada.
- Verificación posterior a la publicación: reaparecieron 9 cortes de Tomás pese a que no se encontró ninguna venta asociada a su ID de socio en Caja entre el 1/11 y el 9/12. Se añadió una marca de procedencia a los eventos nuevos y una lista autorizada de huellas de 282 líneas históricas confirmadas de Kairos Club en Caja; el ranking y los saldos solo aceptan esas líneas o nuevos eventos autenticados. Las huellas no publican datos identificatorios en claro. En la web publicada Tomás ya no aparece; Francisco Matheu figura con 2 cortes y 40 puntos, coincidiendo con la venta de dos unidades observada en Caja.

# Avance

## Catálogo público de servicios (3 de diciembre de 2026)

- Se incorporó el catálogo completo de 14 servicios, agrupado en Barba, Cabello, Colores y Combos, con los nombres y precios base de KAIROS Caja.
- La vista pública de `/servicios` muestra el precio en local y el precio de reserva web, calculado como precio base más $5.000 de adicional por reserva.
- Se agregó un fallback comercial para que el catálogo público no quede vacío mientras la base de producción no tenga servicios cargados. El seed local también quedó alineado con las 14 prestaciones y sus precios.

## Fotos de sucursales (2 de diciembre de 2026)

- Se prepararon las tres fotos reales entregadas por el cliente para web, conservando fachadas y carteles originales. Se descartó una edición generativa de Los Troncos porque alteraba detalles del local.
- `/sucursales` muestra Los Troncos, Pacheco 1 y Pacheco 2 con sus direcciones indicadas y una entrada por desvanecimiento en secuencia. Se quitó la consulta a la base de datos de esta página informativa porque impedía cargarla cuando la conexión fallaba.
- Verificado en la web pública: cargan las tres fotos, aparecen en secuencia y se muestran los nombres y las direcciones correctas.

## Imagen del tercer premio (2 de diciembre de 2026)

- Se generó, a partir de la foto de referencia del cliente, un plano detalle vertical del corte y se optimizó como `public/premio-cortes-detalle.jpg`.
- El carrusel del inicio muestra esta imagen para el tercer premio. Se verificará el encuadre en la web publicada después del despliegue.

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

## Corte Santi Kairos: 30 puntos

- Se agregó la regla propia de Corte Santi Kairos: $30.000 y 30 puntos por unidad. Servicios y la selección de turnos leen la misma regla.
- El historial confirmado de Caja reconoce tanto el nombre explícito del servicio como Corte atendido por Santi Kairos; conserva la cantidad, la verificación de origen y la actualización idempotente del movimiento existente. Santi Paiva y los otros servicios conservan sus reglas.
- La consulta autenticada de puntos de Caja admite `barberName` para consultar Corte con contexto de profesional.
- Se comprueban las tres sucursales, la distinción entre ambos Santi, los productos y otros servicios.
- Verificación local: 4 pruebas de puntos aprobadas, TypeScript y lint sin errores. La compilación local está limitada por la firma del binario SWC del entorno; se verifica el despliegue de Vercel y el resultado público.

## Alta automática con Google (23 de diciembre de 2026)

- Ingreso y registro comparten la resolución de identidad de Google: una persona sin cuenta obtiene un usuario CUSTOMER con nombre, apellido, correo verificado y vínculo de Google, y recibe su sesión al terminar.
- Se eliminó la condición que rechazaba cuentas nuevas desde el botón Continuar con Google de ingreso. El inicio de OAuth usa un enlace normal, sin precarga del framework.
- Las cuentas existentes conservan su ID, datos y contraseña. Se verifican estado activo, rol y vínculo previo antes de modificar la cuenta; las altas simultáneas recuperan el mismo usuario. Un perfil faltante se completa para permitir acceso al dashboard.
- El aviso de creación de cuenta y los enlaces legales se muestran en ambos accesos. Se conservan los controles de OAuth, correo verificado y configuración legal.
- Verificación: 8 pruebas de alta, reingreso, vinculación, concurrencia, perfiles faltantes y rechazo de cuentas no elegibles aprobadas; TypeScript, lint y compilación de producción con Webpack aprobados. La aceptación personal en Google requiere una cuenta real elegida por su titular.

## Vincular Google desde el perfil existente (23 de diciembre de 2026)

- Editar perfil ofrece Vincular con Google o muestra que la cuenta ya está vinculada. El cliente conserva su ID, correo principal, contraseña, perfil, puntos, historial y reservas.
- La operación requiere una sesión de cliente activa; el estado de OAuth queda ligado a ese mismo usuario y el callback comprueba que la sesión no cambió. No crea usuarios ni cambia de sesión al vincular.
- Se permite elegir un Google con otro correo; no se marca el correo principal como verificado si difiere. Si el Google pertenece a otro socio, la operación se rechaza sin fusionar perfiles ni reemplazar identidades.
- Se prueban la vinculación, el ingreso posterior al socio original, los conflictos, la idempotencia y la comprobación del estado y de la sesión. La elección y autorización de una cuenta Google real queda a cargo de su titular.
- Verificación: 16 pruebas de Google aprobadas; TypeScript, lint y compilación de producción con Webpack aprobados.

## Encabezado móvil: menú izquierdo y logo centrado

- El encabezado móvil ubica el menú verde a la izquierda, el logo centrado respecto de la pantalla y el perfil con puntos a la derecha. La grilla mantiene el centro del logo aunque los laterales tengan anchos diferentes.
- El panel nace del borde izquierdo y conserva todas las secciones. Se cierra al navegar, al tocar fuera y con Escape. El menú pasa al encabezado para quedar visible desde el inicio.
- Se conservan la navegación y distribución de computadora. Los nombres largos del perfil se acortan visualmente para mantener los tres controles dentro de pantallas angostas.
- Verificación previa: TypeScript, lint y compilación de producción aprobados. Se revisa la disposición móvil y la apertura/cierre del panel en la web publicada.
