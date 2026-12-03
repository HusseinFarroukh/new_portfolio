"use client";

import { useState } from "react";
import type { FormEvent } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const result = await response.json();
        setMessage(result.error || "Could not sign in.");
        return;
      }

      window.location.assign("/dashboard");
    } catch {
      setMessage("Could not reach the server. Check that the local app is running.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: "10vh auto", padding: "2rem 1.25rem", fontFamily: "Arial, sans-serif" }}>
      <h1>Dashboard login</h1>
      <p>Enter your dashboard password to continue.</p>
      <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          autoFocus
          style={{ padding: 10 }}
        />
        <button type="submit" disabled={isSubmitting} style={{ padding: 12, fontWeight: 700 }}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <p role="status" aria-live="polite">{message}</p>
    </main>
  );
}
