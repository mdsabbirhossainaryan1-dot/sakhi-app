"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, saveToken, saveUser } from "../../lib/api";
import type { User } from "../../lib/types";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch<{ ok: boolean; token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      saveToken(data.token);
      saveUser(data.user);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card-clean">
        <div className="login-logo">💞</div>
        <h1>Shakhi Login</h1>
        <form onSubmit={login} autoComplete="off" className="login-form-clean">
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
              name="shakhi_email_no_suggest"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              name="shakhi_password_no_suggest"
              required
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <button className="primary-wide" type="submit" disabled={loading}>{loading ? "Login hocche..." : "Login"}</button>
        </form>
      </section>
    </main>
  );
}
