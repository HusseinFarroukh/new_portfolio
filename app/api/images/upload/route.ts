import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import {
  ALLOWED_IMAGE_TYPES,
  createImagePath,
  MAX_IMAGE_SIZE_BYTES,
  MAX_PROJECT_IMAGES,
  parseImagePath,
} from "@/lib/image-metadata";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!clientPayload) throw new Error("Missing image details.");

        let payload: {
          kind?: unknown;
          name?: unknown;
          mimeType?: unknown;
          projectId?: unknown;
          imageId?: unknown;
          order?: unknown;
        };
        try {
          payload = JSON.parse(clientPayload);
        } catch {
          throw new Error("Invalid image details.");
        }

        const metadata = parseImagePath(pathname);
        if (
          !metadata ||
          payload.kind !== metadata.kind ||
          payload.name !== metadata.name ||
          payload.projectId !== metadata.id ||
          payload.imageId !== metadata.imageId ||
          payload.order !== metadata.order ||
          metadata.pinned ||
          metadata.order >= MAX_PROJECT_IMAGES ||
          (metadata.kind === "certification" && metadata.order !== 0) ||
          typeof payload.mimeType !== "string" ||
          !ALLOWED_IMAGE_TYPES.includes(payload.mimeType) ||
          createImagePath(
            metadata.kind,
            metadata.id,
            metadata.imageId,
            metadata.order,
            metadata.name,
          ) !== pathname
        ) {
          throw new Error("Invalid image details.");
        }

        return {
          allowedContentTypes: ALLOWED_IMAGE_TYPES,
          maximumSizeInBytes: MAX_IMAGE_SIZE_BYTES,
          addRandomSuffix: false,
          allowOverwrite: false,
        };
      },
    });

    return NextResponse.json(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload authorization failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
