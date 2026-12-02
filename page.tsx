"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Item = { id: number; kind: "project" | "certification"; name: string };

export default function Dashboard() {
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const res = await fetch("/api/images");
    setItems(await res.json());
  }, []);
  useEffect(() => { load(); }, [load]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setMsg("Uploading…");
    const res = await fetch("/api/images", { method: "POST", body: new FormData(form) });
    setMsg(res.ok ? "Added." : "Could not add it. Check the name and that the file is an image under 10 MB.");
    if (res.ok) { form.reset(); load(); }
  }
  async function remove(id: number) {
    await fetch(`/api/images/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-3xl font-extrabold">Dashboard</h1>
      <form onSubmit={onSubmit} className="mt-6 grid gap-3">
        <select name="kind" className="border p-2"><option value="project">Project</option><option value="certification">Certification</option></select>
        <input name="name" required maxLength={80} placeholder="Name" className="border p-2" />
        <input name="file" type="file" accept="image/*" required className="border p-2" />
        <button className="bg-slate-900 p-3 font-bold text-white">Add</button>
      </form>
      <p role="status" className="mt-3 min-h-6 text-slate-600">{msg}</p>
      <ul className="mt-4 grid gap-2">
        {items.map((i) => (
          <li key={i.id} className="flex items-center justify-between border-t pt-2">
            <span>{i.kind === "project" ? "Project" : "Certification"}: {i.name}</span>
            <button onClick={() => remove(i.id)} className="border px-3 py-1">Remove</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
