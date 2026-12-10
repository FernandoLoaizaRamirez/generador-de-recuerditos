# Despliegue en Vercel (plan Hobby, uso personal)

`vite.config.ts` ya detecta `VERCEL` y sirve en la raíz (`/`); en GitHub Pages sigue usando `/generador-de-recuerditos/`. El router es de hash, así que no hacen falta reescrituras.

- Rama `main` → Production; PRs → Preview.
- Variables (opcionales, todos los entornos): `VITE_CENTRAL_URL` = URL de Supabase (`https://hmnecbgncnxozyleoeca.supabase.co` en dev) y `VITE_CENTRAL_KEY` = clave publishable.
- El workflow de GitHub Pages puede quedarse o desactivarse cuando Vercel sea la fuente única.
