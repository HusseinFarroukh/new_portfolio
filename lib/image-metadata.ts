export type ImageKind = "project" | "certification";

export const MAX_IMAGE_SIZE_BYTES = 50 * 1024 * 1024;
export const MAX_PROJECT_IMAGES = 10;
export const ALLOWED_IMAGE_TYPES = [
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export function encodeImageName(name: string) {
  let binary = "";
  for (const byte of new TextEncoder().encode(name)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function createImagePath(
  kind: ImageKind,
  id: string,
  imageId: string,
  order: number,
  name: string,
  pinned = false,
) {
  const prefix = pinned ? "portfolio/pinned" : "portfolio";
  const imageKey = `${String(order).padStart(2, "0")}-${imageId}`;
  return `${prefix}/${kind}/${id}/${imageKey}/${encodeImageName(name)}`;
}

export function parseImagePath(pathname: string) {
  const parts = pathname.split("/");
  const pinned = parts[1] === "pinned";
  const normalized = pinned ? [parts[0], ...parts.slice(2)] : parts;
  const [root, kind, id, imageKey, encodedName, ...extra] = normalized;
  const legacy = normalized.length === 4;
  let imageId = id;
  let order = 0;
  let imageName = imageKey;
  if (!legacy) {
    const match = imageKey?.match(/^(0[0-9])-([0-9a-f-]{36})$/i);
    if (!match) return null;
    order = Number(match[1]);
    imageId = match[2];
    imageName = encodedName;
  }

  if (
    root !== "portfolio" ||
    (kind !== "project" && kind !== "certification") ||
    !/^[0-9a-f-]{36}$/i.test(id ?? "") ||
    !/^[0-9a-f-]{36}$/i.test(imageId ?? "") ||
    !imageName ||
    extra.length
  ) {
    return null;
  }

  try {
    const base64 = imageName.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const name = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!name.trim() || name.length > 80) return null;
    return { id, imageId, order, kind, name, pinned } satisfies {
      id: string;
      imageId: string;
      order: number;
      kind: ImageKind;
      name: string;
      pinned: boolean;
    };
  } catch {
    return null;
  }
}
