"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Item = { id: number; kind: "project" | "certification"; name: string };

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
    setMessage("Uploading...");
    const response = await fetch("/api/images", { method: "POST", body: new FormData(form) });
    if (response.ok) {
      form.reset();
      setMessage("Published.");
      await load();
    } else {
      setMessage("Could not publish. Use an image smaller than 10 MB.");
    }
  }

  async function removeItem(id: number) {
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
        <input name="file" type="file" accept="image/*" required />
        <button type="submit" style={{ padding: 12, fontWeight: 700 }}>Add and publish</button>
      </form>
      <p role="status">{message}</p>
      <h2>Published items</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {items.map((item) => (
          <li key={item.id} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #ccc", padding: "10px 0" }}>
            <span>{item.kind === "project" ? "Project" : "Certification"}: {item.name}</span>
            <button type="button" onClick={() => removeItem(item.id)}>Remove</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
