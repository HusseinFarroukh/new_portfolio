"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  ALLOWED_IMAGE_TYPES,
  createImagePath,
  MAX_IMAGE_SIZE_BYTES,
  type ImageKind,
} from "@/lib/image-metadata";

type Item = { id: string; kind: ImageKind; name: string; pinned: boolean };

export default function Dashboard() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/images");
    if (response.ok) setItems(await response.json());
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("file");
    const name = String(formData.get("name") ?? "").trim();
    const kind = String(formData.get("kind") ?? "");

    if (
      !(file instanceof File) ||
      !name ||
      name.length > 80 ||
      (kind !== "project" && kind !== "certification") ||
      !ALLOWED_IMAGE_TYPES.includes(file.type) ||
      file.size > MAX_IMAGE_SIZE_BYTES
    ) {
      setMessage("Choose a supported image no larger than 50 MB and enter a name.");
      return;
    }

    setMessage("Uploading...");
    try {
      const id = crypto.randomUUID();
      await upload(createImagePath(kind, id, name), file, {
        access: "public",
        contentType: file.type,
        handleUploadUrl: "/api/images/upload",
        clientPayload: JSON.stringify({ kind, name, mimeType: file.type }),
        multipart: true,
      });
      form.reset();
      setMessage("Published.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? `Could not publish: ${error.message}` : "Could not publish.");
    }
  }

  async function removeItem(id: string) {
    if (!confirm("Remove this item?")) return;
    setMessage("Removing...");
    const response = await fetch(`/api/images/${id}`, { method: "DELETE" });
    if (response.ok) {
      setMessage("Removed.");
      await load();
    } else {
      setMessage("Could not remove the item.");
    }
  }

  async function setPinned(item: Item, pinned: boolean) {
    setMessage(pinned ? "Pinning item..." : "Unpinning item...");
    try {
      const response = await fetch(`/api/images/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned }),
      });
      if (!response.ok) {
        setMessage("Could not update the pinned status.");
        return;
      }
      setMessage(pinned ? "Pinned to the top." : "Unpinned.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? `Could not update pin: ${error.message}` : "Could not update the pinned status.");
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "2rem 1.25rem", fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>Dashboard</h1>
        <a href="/portfolio.html" style={{ color: "inherit" }}>View portfolio</a>
      </div>
      <form onSubmit={addItem} style={{ display: "grid", gap: 12, maxWidth: 480 }}>
        <select name="kind" style={{ padding: 10 }}>
          <option value="project">Project</option>
          <option value="certification">Certification</option>
        </select>
        <input name="name" required maxLength={80} placeholder="Name" style={{ padding: 10 }} />
        <input name="file" type="file" accept="image/avif,image/gif,image/jpeg,image/png,image/webp" required />
        <button type="submit" style={{ padding: 12, fontWeight: 700 }}>Add and publish</button>
      </form>
      <p role="status">{message}</p>
      <h2>Published items</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {items.map((item) => (
          <li key={item.id} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #ccc", padding: "10px 0" }}>
            <span>{item.kind === "project" ? "Project" : "Certification"}: {item.name}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" aria-pressed={item.pinned} onClick={() => setPinned(item, !item.pinned)}>
                {item.pinned ? "Unpin" : "Pin to top"}
              </button>
              <button type="button" onClick={() => removeItem(item.id)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
