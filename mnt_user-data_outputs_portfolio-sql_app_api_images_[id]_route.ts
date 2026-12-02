import { pool } from "@/lib/db";
export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  const { rows } = await pool.query("SELECT mime_type, data FROM images WHERE id = $1", [Number(id)]);
  if (!rows[0]) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(rows[0].data), {
    headers: { "Content-Type": rows[0].mime_type, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  await pool.query("DELETE FROM images WHERE id = $1", [Number(id)]);
  return new Response(null, { status: 204 });
}
