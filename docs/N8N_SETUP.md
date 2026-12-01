# Automatizaciones n8n

n8n aún no es necesario para ejecutar la app. En Fase 5 se implementará un outbox PostgreSQL escrito junto con la transacción de negocio, entregas autenticadas por HMAC sobre el cuerpo y timestamp, protección de reenvío, IDs de deduplicación, reintentos y trazas de fallos. Los workflows serán importables y se probarán contra un entorno separado.

Eventos candidatos: `customer.created`, `booking.requested`, `booking.confirmed`, `visit.verified` y `loyalty.points_earned`. Las operaciones transaccionales permanecen en el backend de Kairos Club. La verificación de email y recuperación de contraseña de esta fase usan SMTP opcional.
