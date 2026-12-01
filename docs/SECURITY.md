# Seguridad y privacidad

- Scrypt con sal por usuario y verificación constante para hashes. Las sesiones usan tokens aleatorios y la base guarda únicamente su digest.
- Cookies HttpOnly y SameSite=Lax, Secure con prefijo __Host- en producción. La sesión expira y el cierre revoca el token del servidor.
- Server Actions verifican el origen mediante Next.js y cada mutación privada comprueba el rol. PostgreSQL aplica límites de intentos por cuenta y globalmente; el límite por IP requiere un encabezado inyectado por el proxy.
- Verificación y recuperación opcionales por SMTP. Los enlaces caducan, se consumen por POST y se invalidan tras el uso. Cambiar la contraseña revoca las sesiones. Protegé también los logs del proxy para que omitan query strings de recuperación.
- Para producción, definí expiración y limpieza periódica de filas vencidas de `Session`, `AuthToken` y `RateLimit`. Restringí base, SMTP, copias y logs a personal autorizado.
- Habilitá HTTPS, definí límites y monitoreo en el ingreso y acordá con asesoría legal el texto de privacidad, términos, retención y procedimiento de acceso, corrección, exportación y eliminación de datos. Las actividades promocionales se mantienen fuera de esta entrega.
