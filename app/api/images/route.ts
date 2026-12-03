import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { readItems, writeItems, uploadPath, type ImageItem } from "@/lib/images";

export const runtime = "nodejs";

export async function GET() {
  const items = await readItems();
  return NextResponse.json(items.map(({ id, kind, name }) => ({ id, kind, name })));
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  const name = String(form.get("name") ?? "").trim();
  const kind = String(form.get("kind") ?? "");

  if (!(file instanceof File) || !name || name.length > 80 ||
      !["project", "certification"].includes(kind) ||
      !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const items = await readItems();
  const id = items.length ? Math.max(...items.map((item) => item.id)) + 1 : 1;
  const extension = path.extname(file.name) || ".img";
  const fileName = `${id}-${Date.now()}${extension}`;
  await fs.writeFile(uploadPath(fileName), Buffer.from(await file.arrayBuffer()));
  const item: ImageItem = { id, kind: kind as ImageItem["kind"], name, mimeType: file.type, fileName };
  await writeItems([item, ...items]);
  return NextResponse.json({ id }, { status: 201 });
}
