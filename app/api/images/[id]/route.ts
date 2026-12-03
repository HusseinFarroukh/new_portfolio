import { NextResponse } from "next/server";
import { readItems, writeItems, uploadPath } from "@/lib/images";
import { promises as fs } from "fs";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: Context) {
  const { id } = await context.params;
  const item = (await readItems()).find((entry) => entry.id === Number(id));
  if (!item) return new NextResponse("Not found", { status: 404 });
  const data = await fs.readFile(uploadPath(item.fileName));
  return new NextResponse(data, { headers: { "Content-Type": item.mimeType, "Cache-Control": "no-cache" } });
}

export async function DELETE(_: Request, context: Context) {
  const { id } = await context.params;
  const items = await readItems();
  const item = items.find((entry) => entry.id === Number(id));
  if (!item) return new NextResponse("Not found", { status: 404 });
  await fs.unlink(uploadPath(item.fileName)).catch(() => undefined);
  await writeItems(items.filter((entry) => entry.id !== item.id));
  return new NextResponse(null, { status: 204 });
}
