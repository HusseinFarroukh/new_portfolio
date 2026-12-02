import { pool } from "@/lib/db";

// Use inside a page that has: export const dynamic = "force-dynamic";
export default async function Gallery({ kind }: { kind: "project" | "certification" }) {
  const { rows } = await pool.query(
    "SELECT id, name FROM images WHERE kind = $1 ORDER BY created_at DESC", [kind]
  );
  if (!rows.length) return <p className="text-slate-500">Nothing here yet.</p>;
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-6">
      {rows.map((r) => (
        <li key={r.id}>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/images/${r.id}`} alt={r.name} className="aspect-[4/3] w-full object-cover" />
            <figcaption className="mt-2 font-bold">{r.name}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
