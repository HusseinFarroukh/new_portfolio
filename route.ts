import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
export const runtime = "nodejs";

export async function GET() {
  const { rows } = await pool.query(
    "SELECT id, kind, name, created_at FROM images ORDER BY created_at DESC"
  );
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  const name = String(form.get("name") ?? "").trim();
  const kind = String(form.get("kind") ?? "");
  if (
    !(file instanceof File) || !name || name.length > 80 ||
    !["project", "certification"].includes(kind) ||
    !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024
  ) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const data = Buffer.from(await file.arrayBuffer());
  const { rows } = await pool.query(
    "INSERT INTO images (kind, name, mime_type, data) VALUES ($1, $2, $3, $4) RETURNING id",
    [kind, name, file.type, data]
  );
  return NextResponse.json({ id: rows[0].id }, { status: 201 });
}
