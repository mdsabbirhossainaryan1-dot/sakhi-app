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
  const go = (filter: string) => { window.location.href = `/tasks?filter=${filter}`; };

  return (
    <main className="container phoneContainer">
      <Nav />
      <div className="titleRow"><div><h1>Dashboard</h1><p className="muted">Welcome {user?.name}</p></div><button className="btn" onClick={() => setShowAdd(true)}>+ Add Task</button></div>
      <section className="grid smartGrid">
        <div className="card chatWide animateUp"><div><h2>Chat</h2><p className="muted">Private polling chat with image support.</p></div><a className="btn" href="/chat">Open Chat</a></div>
        <button className="stat blue" onClick={() => go('assigned')}>My Task<b>{stats?.total_task ?? 0}</b></button>
        <button className="stat green" onClick={() => go('completed')}>Complete<b>{stats?.total_complete ?? 0}</b></button>
        <button className="stat yellow" onClick={() => go('uncomplete')}>Uncomplete<b>{stats?.total_uncomplete ?? 0}</b></button>
        <button className="stat red" onClick={() => go('cancelled')}>Cancel<b>{stats?.total_cancel_task ?? 0}</b></button>
        <button className="stat blue" onClick={() => go('assigned')}>This Month<b>{stats?.this_month_task ?? 0}</b></button>
        <button className="stat green" onClick={() => go('completed')}>Month Complete<b>{stats?.this_month_complete ?? 0}</b></button>
        <div className="stat purple">My Success<b>{stats?.my_success ?? 0}%</b></div>
        <div className="stat pink">Partner Success<b>{stats?.partner_success ?? 0}%</b></div>
      </section>
      <section className="card animateUp" style={{ marginTop: 18 }}>
        <h2>Latest Task</h2>
        <div className="taskList">{tasks.length ? tasks.map(t => <TaskCard key={t.id} task={t} onChange={load} />) : <p className="emptyText">এখনো task নাই</p>}</div>
      </section>
      {showAdd ? <AddTaskModal onClose={() => setShowAdd(false)} onDone={load} /> : null}
    </main>
  );
}
