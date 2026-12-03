import { promises as fs } from "fs";
import path from "path";

export type ImageKind = "project" | "certification";
export type ImageItem = { id: number; kind: ImageKind; name: string; mimeType: string; fileName: string };

const dataDir = path.join(process.cwd(), "data");
const uploadDir = path.join(process.cwd(), "public", "uploads");
const dataFile = path.join(dataDir, "images.json");

async function ensureStorage() {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(uploadDir, { recursive: true });
  try { await fs.access(dataFile); } catch { await fs.writeFile(dataFile, "[]", "utf8"); }
}

export async function readItems(): Promise<ImageItem[]> {
  await ensureStorage();
  return JSON.parse(await fs.readFile(dataFile, "utf8"));
}

export async function writeItems(items: ImageItem[]) {
  await ensureStorage();
  await fs.writeFile(dataFile, JSON.stringify(items, null, 2), "utf8");
}

export function uploadPath(fileName: string) {
  return path.join(uploadDir, fileName);
}
