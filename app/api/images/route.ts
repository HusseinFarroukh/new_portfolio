import { NextResponse } from "next/server";
import { list, put } from "@vercel/blob";
import { randomUUID } from "crypto";
import {
  ALLOWED_IMAGE_TYPES,
  createImagePath,
  MAX_IMAGE_SIZE_BYTES,
  parseImagePath,
  type ImageKind,
} from "@/lib/image-metadata";

export const runtime = "nodejs";

export async function GET() {
  const blobs = [];
  let cursor: string | undefined;
  while (true) {
    const page = await list({ prefix: "portfolio/", cursor, limit: 1000 });
    blobs.push(...page.blobs);
    if (!page.hasMore) break;
    if (!page.cursor) throw new Error("Blob listing has more results but no pagination cursor.");
    cursor = page.cursor;
  }

  const items = blobs.flatMap((blob) => {
    const metadata = parseImagePath(blob.pathname);
    return metadata ? [{ ...metadata, url: blob.url, uploadedAt: blob.uploadedAt }] : [];
  });
  const grouped = new Map<string, {
    id: string;
    kind: ImageKind;
    name: string;
    pinned: boolean;
    uploadedAt: Date;
    images: Array<{ id: string; url: string; order: number; uploadedAt: Date }>;
  }>();

  for (const image of items) {
    let project = grouped.get(image.id);
    if (!project) {
      project = {
        id: image.id,
        kind: image.kind,
        name: image.name,
        pinned: image.pinned,
        uploadedAt: image.uploadedAt,
        images: [],
      };
      grouped.set(image.id, project);
    } else {
      project.pinned = project.pinned && image.pinned;
      if (image.uploadedAt.getTime() > project.uploadedAt.getTime()) {
        project.uploadedAt = image.uploadedAt;
      }
    }
    project.images.push({
      id: image.imageId,
      url: image.url,
      order: image.order,
      uploadedAt: image.uploadedAt,
    });
  }

  const projects = Array.from(grouped.values());
  for (const project of projects) {
    project.images.sort((a, b) => a.order - b.order ||
      a.uploadedAt.getTime() - b.uploadedAt.getTime());
  }
  projects.sort((a, b) => Number(b.pinned) - Number(a.pinned) ||
    b.uploadedAt.getTime() - a.uploadedAt.getTime());
  return NextResponse.json(projects.map(({ id, kind, name, pinned, images }) => ({
    id,
    kind,
    name,
    pinned,
    images: images.map(({ id: imageId, url }) => ({ id: imageId, url })),
  })));
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  const name = String(form.get("name") ?? "").trim();
  const kindValue = String(form.get("kind") ?? "");

  if (!(file instanceof File) || !name || name.length > 80 ||
      (kindValue !== "project" && kindValue !== "certification") ||
      !ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_SIZE_BYTES) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const kind: ImageKind = kindValue;
  const projectId = randomUUID();
  const imageId = randomUUID();
  const pathname = createImagePath(kind, projectId, imageId, 0, name);
  await put(pathname, file, {
    access: "public",
    addRandomSuffix: false,
    contentType: file.type,
  });
  return NextResponse.json({ id: projectId }, { status: 201 });
}
