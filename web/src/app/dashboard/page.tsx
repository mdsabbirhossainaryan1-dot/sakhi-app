'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import AddTaskModal from '../../components/AddTaskModal';
import TaskCard from '../../components/TaskCard';
import { apiFetch, getSavedUser } from '../../lib/api';
import type { DashboardStats, Task, User } from '../../lib/types';

const demoStats: DashboardStats = {
  total_task: 10,
  total_complete: 6,
  this_month_task: 8,
  this_month_complete: 5,
  total_cancel_task: 1,
  total_uncomplete: 4
};

const demoTasks: Task[] = [
  {
    id: 'demo_1', creator_id: 'wife', creator_name: 'Suraiya', assigned_to: 'husband', assigned_name: 'Sabbir',
    title: 'বাজার থেকে প্রয়োজনীয় জিনিস আনা', description: 'আজকের মধ্যে grocery list অনুযায়ী জিনিসগুলো আনতে হবে।',
    visibility: 'private', status: 'pending', cancelled_by: '', created_at: 'Today', completed_at: '', cancelled_at: '', image_url: ''
  },
  {
    id: 'demo_2', creator_id: 'husband', creator_name: 'Sabbir', assigned_to: 'wife', assigned_name: 'Suraiya',
    title: 'Medical report upload করা', description: 'Profile থেকে latest medical report add করতে হবে।',
    visibility: 'private', status: 'completion_requested', cancelled_by: '', created_at: 'This month', completed_at: '', cancelled_at: '', image_url: ''
  }
];

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>(demoStats);
  const [tasks, setTasks] = useState<Task[]>(demoTasks);
  const [showAdd, setShowAdd] = useState(false);
  const [demoMode, setDemoMode] = useState(true);
  const user = getSavedUser<User>();

  async function load() {
    try {
      const data = await apiFetch<any>('/dashboard');
      setStats(data.stats);
      setTasks(data.latest_tasks || []);
      setDemoMode(false);
    } catch {
      setStats(demoStats);
      setTasks(demoTasks);
      setDemoMode(true);
    }
  }

  useEffect(() => { load(); }, []);

  const completeRate = stats.total_task ? Math.min(100, Math.ceil((stats.total_complete / stats.total_task) * 100)) : 0;

  return (
    <main className="container dashboardPage">
      <Nav />
      {demoMode ? <div className="demoBanner">Demo dashboard দেখানো হচ্ছে। Backend deploy + login হলে real data show করবে।</div> : null}

      <div className="dashboardHero card colorfulCard">
        <div>
          <div className="heartBadge">📱 Mobile Friendly Dashboard</div>
          <h1>Dashboard</h1>
          <p className="muted">{user?.name ? `Welcome ${user.name}` : 'Sabbir / Suraiya dashboard preview'}</p>
        </div>
        <div className="heroActions">
          <button className="btn" onClick={() => setShowAdd(true)}>+ New Task</button>
          <Link className="btn secondary" href="/notifications">🔔 Notification</Link>
        </div>
      </div>

      <section className="grid dashboardGrid">
        <Link className="card chatWide chatGradient" href="/chat">
          <div>
            <h2>💬 Chat</h2>
            <p>Message পাঠাও, 2-3 second পর পর auto update হবে।</p>
          </div>
          <span className="roundArrow">→</span>
        </Link>

        <Stat title="Total Task" value={stats.total_task} emoji="📌" tone="blue" />
        <Stat title="Complete Task" value={stats.total_complete} emoji="✅" tone="green" />
        <Stat title="Uncomplete" value={stats.total_uncomplete} emoji="⏳" tone="yellow" />
        <Stat title="Cancel Task" value={stats.total_cancel_task} emoji="❌" tone="red" />
        <Stat title="This Month Task" value={stats.this_month_task} emoji="🗓️" tone="purple" />
        <Stat title="This Month Complete" value={stats.this_month_complete} emoji="🏆" tone="green" />
      </section>

      <section className="card progressCard">
        <div className="titleRow compactTitle">
          <div>
            <h2>My Success Progress</h2>
            <p className="muted">Partner amar jonno je task dise, tar completed rate.</p>
          </div>
          <b className="bigPercent">{completeRate}%</b>
        </div>
        <div className="bar bigBar"><i style={{ width: `${completeRate}%` }} /></div>
      </section>

      <section className="card" style={{ marginTop: 18 }}>
        <div className="titleRow compactTitle">
          <div>
            <h2>Latest Task</h2>
            <p className="muted">Recent task gulo ekhane dekha jabe.</p>
          </div>
          <Link className="btn secondary small" href="/tasks">All Task</Link>
        </div>
        <div className="taskList">{tasks.map(t => <TaskCard key={t.id} task={t} onChange={load} />)}</div>
      </section>

      <button className="fab" onClick={() => setShowAdd(true)}>+</button>
      {showAdd ? <AddTaskModal onClose={() => setShowAdd(false)} onDone={load} /> : null}
    </main>
  );
}

function Stat({ title, value, emoji, tone }: { title: string; value: number; emoji: string; tone: string }) {
  return <div className={`stat ${tone}`}><span>{emoji}</span>{title}<b>{value}</b></div>;
}
