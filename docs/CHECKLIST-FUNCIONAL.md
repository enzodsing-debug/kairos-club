# Cobertura funcional de Kairos Club

Este documento convierte el checklist de producto en entregas verificables. «Completo» significa que el flujo funciona con base de datos, permisos, estados vacíos y pruebas; una pantalla o un botón por sí solos no cuentan.

## Estado actual

| Área | Función | Estado | Criterio de cierre |
| --- | --- | --- | --- |
| Acceso | Registro, inicio, recuperación y perfil | Parcial | SMTP real, textos legales aprobados y prueba del correo de extremo a extremo. |
| Acceso | PWA | Parcial | Instalación comprobada en Android, iPhone y escritorio. |
| Acceso | Barbero favorito | Implementado localmente | Elección entre profesionales activos de la sucursal, persistida en el perfil. Falta prueba de extremo a extremo con datos reales. |
| Acceso | QR de socio | Pendiente | QR firmado o identificador opaco, sin datos personales. |
| Barbería | Catálogo, ficha, precios y promociones por sucursal | Parcial | Carga y aprobación de contenido comercial real desde administración. |
| Barbería | Pacheco 1, Pacheco 2 y Los Troncos | Parcial | Direcciones, horarios, teléfonos y enlaces oficiales confirmados y publicados. |
| Barbería | Perfiles de barberos | Implementado localmente | Alta administrativa, publicación por sucursal y galería. Faltan fotos y datos reales. |
| Barbería | Disponibilidad y reservas | Pendiente | Agenda persistente sin doble reserva, confirmación administrativa, cancelación e historial. |
| Fidelización | Visitas, puntos, niveles, premios y canjes | Pendiente | Visita verificada por personal, libro de movimientos inmutable, reglas versionadas y canje de un uso. |
| Fidelización | Cumpleaños y referidos | Pendiente | Elegibilidad configurable y acreditación solo tras un evento verificado. |
| Comunidad | Sorteos | Pendiente | Bases legales aprobadas, entrada gratuita, cierre y selección auditables. |
| Comunidad | Opiniones, contenido y redes | Pendiente | Consentimiento, moderación, enlaces oficiales y reseñas voluntarias sin incentivo condicionado. |
| Comunidad | Notificaciones | Pendiente | Preferencias y consentimiento por canal, reintentos e historial de entrega. |
| Academia | Cursos, comisiones y consultas | Pendiente | Capacidad de hasta cinco por grupo configurable, lista de espera y gestión administrativa. |
| Administración | Catálogo y auditoría básica | Parcial | Roles granulares, métricas y módulos restantes. |
| Integraciones | n8n y API para Kairos Control | Pendiente | Eventos autenticados, idempotencia, contratos versionados y pruebas sin dependencia operativa. |
| Entrega | GitHub independiente | Bloqueado | Crear o vincular repositorio privado propio de Kairos Club; verificar remoto antes de subir. |

## Orden de implementación

1. **Base operativa.** Reproducir instalación, migraciones y datos de demostración; CI y pruebas. Completar configuración de SMTP y textos legales antes de habilitar registro real.
2. **Agenda.** Barberos por sucursal, servicios que realizan, horarios y excepciones. Solicitud de turno con disponibilidad comprobada en transacción, confirmación por personal, cancelación e historial. No mostrar una reserva como confirmada antes de que el negocio la valide.
3. **Membresía.** Credencial de socio con QR opaco. Registrar visita atendida desde un turno o comprobante validado. Puntos mediante asientos de acreditación, canje y reversión; no editar saldo directamente. Niveles y beneficios configurables con fecha de vigencia.
4. **Participación.** Sorteos gratuitos con bases aprobadas y registro auditable, referidos, opiniones posteriores a visitas verificadas y notificaciones según preferencias.
5. **Academia y contenido.** Cursos y comisiones con cupos transaccionales, espera y consultas. Noticias, galería moderada, autorizaciones para imágenes y enlaces oficiales.
6. **Integraciones.** Bandeja de eventos para n8n con firma y reintentos; API versionada para Kairos Control con autenticación de máquina, permisos e idempotencia. Reservas y puntos siguen operativos sin esas integraciones.

## Datos que debe aportar Kairos

- Identidad visual oficial, fotos con derechos de uso y enlaces oficiales.
- Direcciones, horarios, contactos y enlaces de Maps de las tres sucursales.
- Barberos, especialidades, fotos y horarios reales.
- Lista de servicios, duración, precios y promociones por sucursal.
- Reglas de puntos, niveles, beneficios, cumpleaños y referidos, con vigencias y responsables.
- Bases legales de sorteos, términos, privacidad y política de contenido de clientes.
- Proveedor SMTP, dominio, hosting y credenciales de producción. Nunca guardar secretos en Git.

Hasta contar con esos datos, las pantallas deben mostrar estados vacíos claros y las reglas deben permanecer configurables. Los datos de demostración no se publican como información comercial real.

## Puertas de salida

Cada etapa requiere migración reversible o estrategia de recuperación, validación de permisos en servidor, pruebas de caminos felices y fallos, accesibilidad móvil, actualización de `docs/PROGRESS.md` y un commit propio. No se marca un punto como completo antes de probarlo en un entorno equivalente al de producción.
