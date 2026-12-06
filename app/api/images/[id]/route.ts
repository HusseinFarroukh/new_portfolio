import { NextResponse } from "next/server";
import { del, list } from "@vercel/blob";
import { parseImagePath } from "@/lib/image-metadata";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: Context) {
  const { id } = await context.params;
  const item = await findBlob(id);
  if (!item) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(item.url);
}

export async function DELETE(_: Request, context: Context) {
  const { id } = await context.params;
  const item = await findBlob(id);
  if (!item) return new NextResponse("Not found", { status: 404 });
  await del(item.url);
  return new NextResponse(null, { status: 204 });
}

async function findBlob(id: string) {
  let cursor: string | undefined;
  while (true) {
    const page = await list({ prefix: "portfolio/", cursor, limit: 1000 });
    const blob = page.blobs.find((entry) => parseImagePath(entry.pathname)?.id === id);
    if (blob) return blob;
    if (!page.hasMore) return null;
    if (!page.cursor) throw new Error("Blob listing has more results but no pagination cursor.");
    cursor = page.cursor;
  }
}
