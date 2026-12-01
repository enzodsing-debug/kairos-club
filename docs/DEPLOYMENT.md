# Despliegue

1. Provisioná PostgreSQL y un host compatible con Node.js 24, con dominios, certificados y backups propios.
2. Configurá `DATABASE_URL` como secreto y `APP_URL` con el origen HTTPS real. Ejecutá `npm ci`, `npm run db:generate`, `npm run db:migrate`, `npm run build` y `npm start`.
3. Creá el primer administrador con `npm run db:admin` inyectando `KAIROS_ADMIN_EMAIL` y `KAIROS_ADMIN_PASSWORD` desde el gestor de secretos. Retirá esos valores al terminar.
4. Para habilitar el registro público, configurá `LEGAL_VERSION`, `TERMS_URL` y `PRIVACY_URL` con las URLs HTTPS aprobadas. Configurá `SMTP_URL` y `MAIL_FROM` para verificación y recuperación y verificá la entrega en staging.
5. Publicá sucursales, servicios, horarios, enlaces, imágenes y precios validados desde el panel. No cargues semillas de demo; mantené `NEXT_PUBLIC_KAIROS_DEMO` desactivado y no configures `KAIROS_LOCAL_PREVIEW` en producción.
6. Probá restauración, registro, accesos, cierre de sesión, disponibilidad por sucursal e instalación en Android/iPhone antes del lanzamiento.

El proyecto no incluye un proveedor de alojamiento concreto. El manifiesto usa rutas del mismo origen; la app se sirve desde la raíz del dominio.
