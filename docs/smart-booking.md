# Reservas inteligentes — Kairos Club

Esta rama incorpora la base de campañas especiales para el 24 y 31 de diciembre de 2026.

## Estado

- La agenda pública continúa desactivada mediante `bookingEnabled = false`.
- Las campañas se guardan con `publicEnabled = false`.
- La acción administrativa rechaza cualquier intento de publicación mientras no estén definidos el adicional, la seña y el mecanismo de pago/validación.
- No se modifican tablas, endpoints ni lógica de Kairos Control.

## Reglas configuradas

Por fecha: 82 turnos reservables y 3 cupos protegidos para atención espontánea.

- Pacheco 1: Carlos 9, Juanpi 9, Nico 9, Agustín 3 + 3 protegidos, Lauty 4.
- Pacheco 2: Joaquín 6, Román 6, Benjamín 6.
- Los Troncos: Braian 6, Lucas 6, Agustín 6, Gonza 6, Santi 6.

La asignación automática prioriza profesionales de alta prioridad, menor ocupación y rotación equilibrada. La selección explícita de un barbero conserva prioridad sobre la asignación automática.

## Pendiente antes de abrir

1. Confirmar el adicional de reserva.
2. Confirmar la seña y sus condiciones.
3. Definir proveedor o validación manual de pago.
4. Revisar retención, cancelación y no-show.
5. Aprobar una prueba controlada y luego publicar explícitamente.
