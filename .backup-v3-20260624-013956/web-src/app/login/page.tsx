"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const USERS = [
  {
    email: "Sabbir@sabbirsuraiya.xyz",
    name: "Md Sabbir",
    partnerEmail: "Suraiya@sabbirsuraiya.xyz",
    partnerName: "Suraiya",
  },
  {
    email: "Suraiya@sabbirsuraiya.xyz",
    name: "Suraiya",
    partnerEmail: "Sabbir@sabbirsuraiya.xyz",
    partnerName: "Md Sabbir",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function login(e: React.FormEvent) {
    e.preventDefault();
    const found = USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!found || password !== "19122918") {
      setError("Email অথবা Password ভুল হয়েছে");
      return;
    }

    localStorage.setItem("shakhi_user", JSON.stringify(found));
    router.push("/dashboard");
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
              name="shakhi_email"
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
              name="shakhi_password"
              required
            />
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button className="primary-wide" type="submit">Login</button>
        </form>
      </section>
    </main>
  );
}
