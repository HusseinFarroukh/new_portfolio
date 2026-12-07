import { NextResponse } from "next/server";
import { del, head, list, rename } from "@vercel/blob";
import { createImagePath, parseImagePath } from "@/lib/image-metadata";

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

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  const item = await findBlob(id);
  if (!item) return new NextResponse("Not found", { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const pinned =
    typeof body === "object" && body !== null && "pinned" in body ? body.pinned : undefined;
  if (typeof pinned !== "boolean") {
    return NextResponse.json({ error: "A pinned boolean is required." }, { status: 400 });
  }

  const metadata = parseImagePath(item.pathname);
  if (!metadata) return new NextResponse("Not found", { status: 404 });
  if (metadata.pinned === pinned) return NextResponse.json({ id, pinned });

  const blob = await head(item.url);
  await rename(
    item.url,
    createImagePath(metadata.kind, metadata.id, metadata.name, pinned),
    { access: "public", contentType: blob.contentType },
  );
  return NextResponse.json({ id, pinned });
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
