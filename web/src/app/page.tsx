'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { Task } from '../lib/types';

type PublicStats = {
  love?: {
    husband?: number;
    wife?: number;
    husband_completed_30_days?: number;
    wife_completed_30_days?: number;
  };
  success?: {
    husband?: number;
    wife?: number;
    husband_total?: number;
    wife_total?: number;
    husband_completed?: number;
    wife_completed?: number;
  };
  success_percent?: number;
  total_tasks?: number;
  completed_tasks?: number;
};

export default function HomePage() {
  const [stats, setStats] = useState<PublicStats>({});
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    apiFetch<PublicStats>('/public/stats').then(setStats).catch(() => setStats({}));
    apiFetch<{ tasks: Task[] }>('/public/tasks').then(d => setTasks(d.tasks || [])).catch(() => setTasks([]));
  }, []);

  const sabbirLove = stats?.love?.husband ?? 0;
  const suraiyaLove = stats?.love?.wife ?? 0;
  const sabbirSuccess = stats?.success?.husband ?? 0;
  const suraiyaSuccess = stats?.success?.wife ?? 0;

  return (
    <main className="container publicPage">
      <div className="nav publicNav">
        <Link className="logo" href="/">Sha<span>khi</span></Link>
        <div className="actions navActions">
          <Link className="btn secondary small" href="/dashboard">Dashboard Preview</Link>
          <Link className="btn small" href="/login">Login</Link>
        </div>
      </div>

      <section className="hero landingHero">
        <div className="card heroCard colorfulCard">
          <div className="heartBadge">💞 Shakhi Couple Task</div>
          <h1 className="h1">ভালোবাসার Task, একসাথে Success</h1>
          <p className="muted bigText">
            Husband আর Wife দুইজনের জন্য private task, public task, chat, profile, medical report আর love dashboard.
          </p>
          <div className="miniGrid">
            <div><b>Private Task</b><span>শুধু তোমরা দুইজন</span></div>
            <div><b>Public Task</b><span>Website visitor দেখতে পারবে</span></div>
            <div><b>Live Chat</b><span>Polling chat update</span></div>
            <div><b>Medical Profile</b><span>Partner profile থেকে দেখা যাবে</span></div>
          </div>
        </div>

        <div className="card scoreCard">
          <h2 className="sectionTitle">Love %</h2>
          <div className="percentRow">
            <Score name="Sabbir" value={sabbirLove} note={`${stats?.love?.husband_completed_30_days ?? 0} completed / 30 days`} />
            <Score name="Suraiya" value={suraiyaLove} note={`${stats?.love?.wife_completed_30_days ?? 0} completed / 30 days`} />
          </div>

          <h2 className="sectionTitle successTitle">Success Rate</h2>
          <div className="percentRow">
            <Score name="Sabbir" value={sabbirSuccess} note={`${stats?.success?.husband_completed ?? 0}/${stats?.success?.husband_total ?? 0} task`} color="green" />
            <Score name="Suraiya" value={suraiyaSuccess} note={`${stats?.success?.wife_completed ?? 0}/${stats?.success?.wife_total ?? 0} task`} color="green" />
          </div>
        </div>
      </section>

      <section className="card publicTasksCard">
        <div className="titleRow compactTitle">
          <div>
            <h2>Public Task</h2>
            <p className="muted">Public করা task গুলো এখানে দেখা যাবে।</p>
          </div>
          <Link className="btn secondary small" href="/login">Login</Link>
        </div>
        <div className="taskList">
          {tasks.length ? tasks.map(t => (
            <div className="task publicTask" key={t.id}>
              <span className="pill">{t.status}</span>
              <h3>{t.title}</h3>
              <p>{t.description}</p>
              <small>From {t.creator_name} → {t.assigned_name}</small>
            </div>
          )) : <p className="muted">এখনো public task নাই। Backend deploy হলে real task এখানে আসবে।</p>}
        </div>
      </section>
    </main>
  );
}

function Score({ name, value, note, color = 'pink' }: { name: string; value: number; note: string; color?: 'pink' | 'green' }) {
  return (
    <div className={`percentBox ${color === 'green' ? 'successBox' : ''}`}>
      <div className="percentTop"><b>{name}</b><span>{value}%</span></div>
      <div className="bar"><i style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>
      <small>{note}</small>
    </div>
  );
}
