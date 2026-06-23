'use client';

import Link from 'next/link';
import { useState } from 'react';
import { apiFetch, saveToken, saveUser } from '../../lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function login() {
    if (!email.trim() || !password.trim()) {
      alert('Email and password din');
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password })
      });
      saveToken(data.token);
      saveUser(data.user);
      window.location.href = '/dashboard';
    } catch (e: any) {
      alert(e.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container loginPage">
      <div className="nav publicNav">
        <Link className="logo" href="/">Sha<span>khi</span></Link>
        <Link className="btn secondary small" href="/dashboard">Dashboard Preview</Link>
      </div>
      <section className="hero loginHero">
        <div className="card heroCard colorfulCard">
          <div className="heartBadge">🔐 Private Login</div>
          <h1 className="h1">Login</h1>
          <p className="muted bigText">Sabbir আর Suraiya ছাড়া অন্য কেউ ভিতরের task, chat, profile আর medical report দেখতে পারবে না।</p>
          <div className="loginNote">Password change করার option profile page-এ থাকবে।</div>
        </div>

        <form className="card form loginForm" autoComplete="off" onSubmit={(e) => { e.preventDefault(); login(); }}>
          <label>
            <span>Email</span>
            <input
              className="input"
              name="shakhi-login-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Your email"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>
          <label>
            <span>Password</span>
            <input
              className="input"
              name="shakhi-login-password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Your password"
              autoComplete="new-password"
            />
          </label>
          <button className="btn loginBtn" disabled={loading} type="submit">
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </section>
    </main>
  );
}
