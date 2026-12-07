"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  ALLOWED_IMAGE_TYPES,
  createImagePath,
  MAX_IMAGE_SIZE_BYTES,
  MAX_PROJECT_IMAGES,
  type ImageKind,
} from "@/lib/image-metadata";

type Item = {
  id: string;
  kind: ImageKind;
  name: string;
  pinned: boolean;
  images: Array<{ id: string; url: string }>;
};

export default function Dashboard() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState<ImageKind>("project");

  const load = useCallback(async () => {
    const response = await fetch("/api/images");
    if (response.ok) setItems(await response.json());
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const files = formData.getAll("file").filter(
      (value): value is File => value instanceof File && value.size > 0,
    );
    const name = String(formData.get("name") ?? "").trim();
    const selectedKind = String(formData.get("kind") ?? "");

    if (
      !name ||
      name.length > 80 ||
      (selectedKind !== "project" && selectedKind !== "certification") ||
      !files.length ||
      (selectedKind === "project" && files.length > MAX_PROJECT_IMAGES) ||
      (selectedKind === "certification" && files.length !== 1) ||
      files.some((file) =>
        !ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_SIZE_BYTES
      )
    ) {
      setMessage(
        `Enter a name and choose ${selectedKind === "project" ? `1–${MAX_PROJECT_IMAGES} supported images` : "one supported image"} no larger than 50 MB each.`,
      );
      return;
    }

    const selectedImageKind: ImageKind = selectedKind;
    const projectId = crypto.randomUUID();
    let uploadedAny = false;
    try {
      for (let order = 0; order < files.length; order++) {
        const file = files[order];
        const imageId = crypto.randomUUID();
        setMessage(`Uploading image ${order + 1} of ${files.length}...`);
        await upload(
          createImagePath(selectedImageKind, projectId, imageId, order, name),
          file,
          {
            access: "public",
            contentType: file.type,
            handleUploadUrl: "/api/images/upload",
            clientPayload: JSON.stringify({
              kind: selectedImageKind,
              name,
              mimeType: file.type,
              projectId,
              imageId,
              order,
            }),
            multipart: true,
          },
        );
        uploadedAny = true;
      }
      form.reset();
      setKind("project");
      setMessage("Published.");
      await load();
    } catch (error) {
      let cleanupIssue = "";
      if (uploadedAny) {
        try {
          const response = await fetch(`/api/images/${projectId}`, { method: "DELETE" });
          if (!response.ok) cleanupIssue = " Some uploaded files may need to be removed manually.";
        } catch {
          cleanupIssue = " Some uploaded files may need to be removed manually.";
        }
      }
      const message = error instanceof Error ? error.message : "Upload failed.";
      setMessage(`Could not publish: ${message}${cleanupIssue}`);
    }
  }

  async function removeItem(id: string) {
    if (!confirm("Remove this item and all its images?")) return;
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
        <select
          name="kind"
          value={kind}
          onChange={(event) => {
            if (event.target.value === "project" || event.target.value === "certification") {
              setKind(event.target.value);
            }
          }}
          style={{ padding: 10 }}
        >
          <option value="project">Project</option>
          <option value="certification">Certification</option>
        </select>
        <input name="name" required maxLength={80} placeholder="Name" style={{ padding: 10 }} />
        <input
          name="file"
          type="file"
          accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
          multiple={kind === "project"}
          required
        />
        <p style={{ margin: 0, color: "#52606D" }}>
          Projects: up to {MAX_PROJECT_IMAGES} images. Certifications: one image. Maximum 50 MB per image.
        </p>
        <button type="submit" style={{ padding: 12, fontWeight: 700 }}>Add and publish</button>
      </form>
      <p role="status">{message}</p>
      <h2>Published items</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {items.map((item) => (
          <li key={item.id} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #ccc", padding: "10px 0" }}>
            <span>
              {item.kind === "project" ? "Project" : "Certification"}: {item.name}
              {" "}({item.images.length} {item.images.length === 1 ? "image" : "images"})
            </span>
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
