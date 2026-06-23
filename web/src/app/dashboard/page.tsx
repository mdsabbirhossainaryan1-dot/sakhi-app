'use client';

import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import AddTaskModal from '../../components/AddTaskModal';
import TaskCard from '../../components/TaskCard';
import { apiFetch, getSavedUser } from '../../lib/api';
import type { DashboardStats, Task, User } from '../../lib/types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const user = getSavedUser<User>();

  async function load() {
    const data = await apiFetch<any>('/dashboard');
    setStats(data.stats);
    setTasks(data.latest_tasks || []);
  }

  useEffect(() => { load().catch(() => (window.location.href = '/login')); }, []);

  return (
    <main className="container">
      <Nav />
      <div className="titleRow"><div><h1>Dashboard</h1><p className="muted">Welcome {user?.name}</p></div></div>
      <section className="grid">
        <div className="card chatWide"><div><h2>Chat</h2><p className="muted">Live polling chat: 2-3 second por por update.</p></div><a className="btn" href="/chat">Chat Button</a></div>
        <div className="stat blue">Total Task<b>{stats?.total_task ?? 0}</b></div>
        <div className="stat green">Complete Task<b>{stats?.total_complete ?? 0}</b></div>
        <div className="stat yellow">Uncomplete Task<b>{stats?.total_uncomplete ?? 0}</b></div>
        <div className="stat red">Cancel Task<b>{stats?.total_cancel_task ?? 0}</b></div>
        <div className="stat blue">This Month Task<b>{stats?.this_month_task ?? 0}</b></div>
        <div className="stat green">This Month Complete<b>{stats?.this_month_complete ?? 0}</b></div>
      </section>
      <section className="card" style={{ marginTop: 18 }}>
        <h2>Latest Task</h2>
        <div className="taskList">{tasks.map(t => <TaskCard key={t.id} task={t} onChange={load} />)}</div>
      </section>
      <button className="fab" onClick={() => setShowAdd(true)}>+</button>
      {showAdd ? <AddTaskModal onClose={() => setShowAdd(false)} onDone={load} /> : null}
    </main>
  );
}
