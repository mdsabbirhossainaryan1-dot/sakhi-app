'use client';

import { useState } from 'react';
import { apiFetch, saveToken, saveUser } from '../../lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('Sabbir@sabbirsuraiya.xyz');
  const [password, setPassword] = useState('19122918');
  const [loading, setLoading] = useState(false);

  async function login() {
    setLoading(true);
    try {
      const data = await apiFetch<any>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      saveToken(data.token);
      saveUser(data.user);
      window.location.href = '/dashboard';
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container">
      <div className="nav"><div className="logo">Sha<span>khi</span></div></div>
      <section className="hero">
        <div className="card">
          <h1 className="h1">Login</h1>
          <p className="muted">Default password: 19122918. Login kore profile theke password change koro.</p>
        </div>
        <div className="card form">
          <input className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" />
          <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
          <button className="btn" disabled={loading} onClick={login}>{loading ? 'Logging in...' : 'Login'}</button>
          <button className="btn secondary" onClick={() => setEmail('Suraiya@sabbirsuraiya.xyz')}>Suraiya email বসাও</button>
        </div>
      </section>
    </main>
  );
}
