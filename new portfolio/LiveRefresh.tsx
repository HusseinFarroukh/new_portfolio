"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Re-runs the server components every few seconds so new images show up without a reload.
export default function LiveRefresh({ everyMs = 10000 }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(t);
  }, [router, everyMs]);
  return null;
}
