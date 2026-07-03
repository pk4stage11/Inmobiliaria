# Arquitectura — InteresArte (Inmobiliaria, Lima)

Fuente de verdad para el proyecto. Cualquier agente que trabaje aquí (diseño, arquitectura, desarrollo) debe leer este documento antes de tomar decisiones o escribir código.

## Restricciones fijas del cliente/proyecto

- Alcance: sistema a medida **solo para InteresArte**, no un producto multi-tenant. No sobre-diseñar para reutilización.
- Infraestructura: Hostinger **Cloud Hosting / VPS** ya contratado (permite Node.js persistente, cron jobs, procesos en background).
- Minimizar costos de servicios externos de pago — preferir self-hosted en el mismo VPS.
- Automatización de redes sociales (Fase 3) queda **pospuesta**: solo se deja el gancho de modelo de datos, sin diseño técnico todavía.

## 1. Stack tecnológico

**Next.js 14+ (App Router), TypeScript, Tailwind CSS** — un solo runtime Node.js para frontend (SSR/SSG) y backend (API routes).

Por qué:
- SSR/SSG necesario para SEO de fichas de propiedad (metadata dinámica, indexación).
- Un solo lenguaje (TypeScript) en todo el stack: web, admin, scripts de reportes, futura integración social.
- Corre con PM2 (`next start` standalone) detrás de Nginx en el VPS — sin depender de Vercel ni serverless de pago.

Descartados: Astro (mejor SEO puro pero el admin necesita interactividad nativa), Laravel/PHP (viable en Hostinger pero fragmenta el stack en dos lenguajes para un solo mantenedor).

Piezas del stack:
- ORM: **Prisma**
- Validación: **Zod**
- Auth admin: **NextAuth (credentials)** o `iron-session` + bcrypt — un solo rol admin, sin sobre-ingeniería de permisos.
- Producción: **PM2** + **Nginx** (reverse proxy + SSL vía Let's Encrypt/Certbot, gratis).
- Email: **Nodemailer** vía SMTP incluido en Hostinger (costo cero).

## 2. Base de datos

**PostgreSQL self-hosted en el mismo VPS.**

- vs MySQL: mejor soporte de JSONB en Prisma para atributos flexibles de propiedades, estándar actual del ecosistema Next.js/Prisma.
- vs SQLite: a este volumen SQLite alcanzaría, pero Postgres da más margen de crecimiento, mejores backups (`pg_dump`) y mejores consultas agregadas para los reportes semanales.
- Backups: cron diario con `pg_dump`, rotación 7-14 días.

## 3. Modelo de datos (alto nivel)

- **Property**: título, descripción, tipo (venta/alquiler), tipo de inmueble, precio, moneda, ubicación (distrito, dirección, lat/lng), estado, atributos (m², habitaciones, baños + JSONB para extras), slug, timestamps.
- **PropertyImage**: N a 1 con Property, URL, orden, flag "principal".
- **Lead**: nombre, teléfono, email, mensaje, propiedad relacionada (opcional), origen (`form` / `whatsapp_click` / futuro `social`), estado, timestamp.
- **AdminUser**: email, password hash, rol.
- **PageView**: propiedad vista, timestamp, referrer — tracking propio complementario a GA4.
- **WeeklyReport**: rango de fechas, métricas agregadas (JSON), fecha de envío, destinatarios.
- **(Fase 3, no implementar aún) SocialPost**: propiedad, plataforma, estado (pendiente/programado/publicado), contenido, fecha programada — solo reservado en el diagrama.

Relaciones: `Property 1—N PropertyImage`, `Property 1—N Lead` (opcional), `Property 1—N PageView`.

## 4. Panel de administración

Panel propio en `/admin` dentro del mismo Next.js (no CMS headless de terceros — innecesario para las necesidades de un solo cliente).

- Login simple, protegido por middleware.
- CRUD de propiedades con subida múltiple de imágenes.
- Optimización automática de imágenes al subir con **sharp** (resize/compresión).
- Almacenamiento de imágenes: local en el VPS (`public/uploads`), servidas por Nginx — sin S3/Cloudinary de pago.
- Listado de leads con filtro por estado.
- Historial de reportes semanales + botón de reenvío manual.
- Dashboard simple: propiedades activas, leads de la semana, último reporte.

## 5. WhatsApp

**Click-to-chat (`wa.me`)**, no WhatsApp Business API.

Razón: WhatsApp Business API tiene costos por conversación y complejidad de aprobación/infraestructura injustificados para este volumen. El link con mensaje prellenado (incluye título/URL de la propiedad) cubre el caso de uso completo. Cada clic se registra como `Lead` con origen `whatsapp_click`.

## 6. SEO local (Lima)

- Metadata dinámica por propiedad (`generateMetadata`), patrón `{Tipo} en {Distrito}, Lima | InteresArte`.
- JSON-LD `RealEstateListing` por ficha + `RealEstateAgent`/`LocalBusiness` en home.
- `app/sitemap.ts` dinámico (propiedades activas + páginas estáticas) y `robots.txt`.
- Slugs amigables (`/propiedades/casa-en-surco-3-dormitorios`).
- Secciones por distrito si el volumen lo justifica (long-tail SEO).
- `next/image` para Core Web Vitals, ISR en fichas de propiedad.
- Google Search Console + GA4 instalados desde el día 1.

## 7. Reportes automáticos semanales

Fuentes: **GA4 Data API** (sesiones, tráfico) + **Postgres propio** (propiedades más vistas vía `PageView`, leads de la semana).

Flujo: cron del VPS (ej. lunes 8am) → `scripts/generate-weekly-report.ts` → agrega métricas → renderiza template con **react-email** → guarda `WeeklyReport` → envía por Nodemailer/SMTP Hostinger (embebido en el email, no adjunto).

Redes sociales en este reporte: placeholder/omitido hasta que exista integración (Fase 3).

## 8. Estructura de carpetas

```
interesarte/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx
│   │   │   ├── propiedades/{page.tsx,[slug]/page.tsx}
│   │   │   ├── contacto/page.tsx
│   │   │   └── layout.tsx
│   │   ├── admin/
│   │   │   ├── login/page.tsx
│   │   │   ├── propiedades/ | leads/ | reportes/
│   │   │   └── layout.tsx
│   │   ├── api/
│   │   │   ├── leads/route.ts
│   │   │   ├── properties/route.ts
│   │   │   ├── upload/route.ts
│   │   │   └── auth/[...nextauth]/route.ts
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   └── layout.tsx
│   ├── components/{public,admin,email}/
│   ├── lib/{db.ts,auth.ts,ga4.ts,mailer.ts,validations/}
│   ├── scripts/generate-weekly-report.ts
│   └── middleware.ts
├── public/uploads/
├── docs/deploy.md
├── .env.example
├── ecosystem.config.js
├── next.config.js
├── package.json
└── tsconfig.json
```

## 9. Fases de implementación

1. **Fase 1 — Sitio + admin (MVP)**: modelo de datos, sitio público, WhatsApp click-to-chat, SEO técnico completo, panel admin con CRUD de propiedades y leads, despliegue en VPS (Postgres + Nginx + PM2 + SSL).
2. **Fase 2 — Reportes automáticos**: tracking `PageView`, integración GA4, template react-email, cron + script, historial `WeeklyReport`.
3. **Fase 3 — Redes sociales (futuro, sin diseñar aún)**: Meta Graph API (Facebook/Instagram), cola de aprobación, tracking de leads por publicación. Solo existe el gancho `SocialPost` en el modelo y una carpeta vacía `src/lib/social/`.
