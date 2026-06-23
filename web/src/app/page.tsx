'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { Task } from '../lib/types';

export default function HomePage() {
  const [stats, setStats] = useState<any>(null);
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    apiFetch<any>('/public/stats').then(setStats).catch(() => {});
    apiFetch<any>('/public/tasks').then(d => setTasks(d.tasks || [])).catch(() => {});
  }, []);

  return (
    <main className="container">
      <div className="nav">
        <div className="logo">Sha<span>khi</span></div>
        <Link className="btn" href="/login">Login</Link>
      </div>
      <section className="hero">
        <div className="card">
          <h1 className="h1">ভালোবাসার Task, একসাথে Success</h1>
          <p className="muted">Husband আর Wife দুইজনের জন্য private task, public task, chat, profile, medical report আর love dashboard.</p>
          <div className="actions"><Link className="btn" href="/login">Start Now</Link></div>
        </div>
        <div className="card">
          <h2>Love %</h2>
          <div className="percentRow">
            <div className="percentBox"><div className="percentNum">{stats?.love?.husband ?? 0}%</div><b>Sabbir</b></div>
            <div className="percentBox"><div className="percentNum">{stats?.love?.wife ?? 0}%</div><b>Suraiya</b></div>
          </div>
          <h2>Success %</h2>
          <div className="percentBox"><div className="percentNum">{stats?.success_percent ?? 0}%</div><span>Total completed / total task</span></div>
        </div>
      </section>
      <section className="card">
        <h2>Public Task</h2>
        <div className="taskList">
          {tasks.length ? tasks.map(t => <div className="task" key={t.id}><span className="pill">{t.status}</span><h3>{t.title}</h3><p>{t.description}</p></div>) : <p className="muted">এখনো public task নাই।</p>}
        </div>
      </section>
    </main>
  );
}
