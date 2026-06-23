'use client';

import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import AddTaskModal from '../../components/AddTaskModal';
import TaskCard from '../../components/TaskCard';
import { apiFetch } from '../../lib/api';
import type { Task } from '../../lib/types';

const filters = [
  ['assigned', 'My Task'],
  ['created', 'Partner Task'],
  ['completed', 'Complete'],
  ['uncomplete', 'Uncomplete'],
  ['partner_cancelled', 'Partner Cancel'],
  ['my_cancelled', 'My Cancel'],
  ['public', 'Public']
];

export default function TasksPage() {
  const [filter, setFilter] = useState('assigned');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  async function load(nextFilter = filter) {
    const data = await apiFetch<any>(`/tasks?filter=${nextFilter}`);
    setTasks(data.tasks || []);
  }

  useEffect(() => { load().catch(() => (window.location.href = '/login')); }, [filter]);

  return (
    <main className="container">
      <Nav />
      <div className="titleRow"><h1>Task Filter</h1><button className="btn" onClick={() => setShowAdd(true)}>+ Add Task</button></div>
      <div className="actions">{filters.map(([id, label]) => <button key={id} className={filter === id ? 'btn small' : 'btn secondary small'} onClick={() => setFilter(id)}>{label}</button>)}</div>
      <section className="card" style={{ marginTop: 16 }}>
        <p className="muted">Count: {tasks.length}</p>
        <div className="taskList">{tasks.map(t => <TaskCard key={t.id} task={t} onChange={() => load()} />)}</div>
      </section>
      {showAdd ? <AddTaskModal onClose={() => setShowAdd(false)} onDone={() => load()} /> : null}
    </main>
  );
}
