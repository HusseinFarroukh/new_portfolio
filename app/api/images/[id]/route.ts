import { NextResponse } from "next/server";
import { del, head, list, rename } from "@vercel/blob";
import { createImagePath, parseImagePath } from "@/lib/image-metadata";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: Context) {
  const { id } = await context.params;
  const images = await findBlobs(id);
  if (!images.length) return new NextResponse("Not found", { status: 404 });
  images.sort((a, b) => a.metadata.order - b.metadata.order ||
    a.blob.uploadedAt.getTime() - b.blob.uploadedAt.getTime());
  return NextResponse.redirect(images[0].blob.url);
}

export async function DELETE(_: Request, context: Context) {
  const { id } = await context.params;
  const images = await findBlobs(id);
  if (!images.length) return new NextResponse("Not found", { status: 404 });
  await del(images.map(({ blob }) => blob.url));
  return new NextResponse(null, { status: 204 });
}

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  const images = await findBlobs(id);
  if (!images.length) return new NextResponse("Not found", { status: 404 });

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

  const allPinned = images.every(({ metadata }) => metadata.pinned);
  const allUnpinned = images.every(({ metadata }) => !metadata.pinned);
  if ((pinned && allPinned) || (!pinned && allUnpinned)) {
    return NextResponse.json({ id, pinned });
  }

  images.sort((a, b) => a.metadata.order - b.metadata.order);
  for (const { blob, metadata } of images) {
    if (metadata.pinned === pinned) continue;
    const details = await head(blob.url);
    await rename(
      blob.url,
      createImagePath(
        metadata.kind,
        metadata.id,
        metadata.imageId,
        metadata.order,
        metadata.name,
        pinned,
      ),
      { access: "public", contentType: details.contentType },
    );
  }
  return NextResponse.json({ id, pinned });
}

async function findBlobs(id: string) {
  const images = [];
  let cursor: string | undefined;
  while (true) {
    const page = await list({ prefix: "portfolio/", cursor, limit: 1000 });
    for (const blob of page.blobs) {
      const metadata = parseImagePath(blob.pathname);
      if (metadata?.id === id) images.push({ blob, metadata });
    }
    if (!page.hasMore) return images;
    if (!page.cursor) throw new Error("Blob listing has more results but no pagination cursor.");
    cursor = page.cursor;
  }
}
