# Arquitectura

Next.js App Router en Node.js, React, TypeScript y estilos móviles con Tailwind y CSS. Prisma conecta el servidor a PostgreSQL. Las páginas públicas leen el catálogo en el servidor. El módulo cliente y el panel administrativo comprueban la sesión y el rol en el servidor. Las mutaciones usan Server Actions con esquemas Zod.

- `src/app` contiene rutas y acciones.
- `src/components` contiene navegación, formularios y componentes compartidos.
- `src/lib` concentra acceso a datos, sesiones, seguridad, catálogo y precios.
- `prisma` contiene esquema, migraciones y scripts separados de bootstrap y demostración.
- `public` contiene recursos gráficos, service worker y pantalla pública offline.
- `tests` cubre reglas y flujos en navegador.

PostgreSQL es la fuente de verdad. Las mutaciones de catálogo y su auditoría comparten una transacción. Las decisiones sobre precios se toman en el servidor; por sucursal, el precio queda vacío hasta aprobación. El sitio tiene manifest y service worker con fallback genérico, sin caché de páginas privadas, API, cookies o formularios.

La identidad de texto y el icono tipográfico son provisorios. La [fotografía editorial](../public/barberia.webp) es ilustrativa y se generó con ImageGen a partir del encargo de una escena de corte en barbería, en tonos carbón y ámbar, sin texto ni marca. No identifica un local ni a personal de Kairos.
