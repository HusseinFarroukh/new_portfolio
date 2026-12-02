# Portfolio images in PostgreSQL (Next.js 15, App Router, Tailwind)

1. Create a database and run `psql "$DATABASE_URL" -f schema.sql`.
2. `npm i pg` and `npm i -D @types/pg`.
3. Copy these files into your project, keeping the paths.
4. Set `DATABASE_URL` and `DASHBOARD_PASSWORD` in `.env.local`.
5. On the portfolio page add `export const dynamic = "force-dynamic";`, then render
   `<Gallery kind="project" />`, `<Gallery kind="certification" />` and `<LiveRefresh />`.
6. Open `/dashboard` (browser asks for the password; any username works).

Images are stored as BYTEA in the `images` table and served from `/api/images/<id>`.
Only GET requests to `/api/images` are public; the dashboard and all writes need the password.
