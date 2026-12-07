export type ImageKind = "project" | "certification";

export const MAX_IMAGE_SIZE_BYTES = 50 * 1024 * 1024;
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

export function createImagePath(kind: ImageKind, id: string, name: string, pinned = false) {
  const prefix = pinned ? "portfolio/pinned" : "portfolio";
  return `${prefix}/${kind}/${id}/${encodeImageName(name)}`;
}

export function parseImagePath(pathname: string) {
  const parts = pathname.split("/");
  const pinned = parts[1] === "pinned";
  const [root, kind, id, encodedName, ...extra] = pinned
    ? [parts[0], parts[2], parts[3], parts[4], ...parts.slice(5)]
    : parts;
  if (
    root !== "portfolio" ||
    (kind !== "project" && kind !== "certification") ||
    !/^[0-9a-f-]{36}$/i.test(id ?? "") ||
    !encodedName ||
    extra.length
  ) {
    return null;
  }

  try {
    const base64 = encodedName.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const name = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!name.trim() || name.length > 80) return null;
    return { id, kind, name, pinned } satisfies {
      id: string;
      kind: ImageKind;
      name: string;
      pinned: boolean;
    };
  } catch {
    return null;
  }
}
