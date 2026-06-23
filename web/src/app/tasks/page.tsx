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
  ['all', 'All'],
  ['completed', 'Complete'],
  ['uncomplete', 'Uncomplete'],
  ['cancelled', 'Cancel'],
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('filter');
    if (q) setFilter(q);
  }, []);
  useEffect(() => { load().catch(() => (window.location.href = '/login')); }, [filter]);

  function selectFilter(id: string) {
    setFilter(id);
    window.history.replaceState(null, '', `/tasks?filter=${id}`);
  }

  return (
    <main className="container phoneContainer">
      <Nav />
      <div className="titleRow"><h1>Tasks</h1><button className="btn" onClick={() => setShowAdd(true)}>+ Add Task</button></div>
      <div className="filterTabs">{filters.map(([id, label]) => <button key={id} className={filter === id ? 'btn small' : 'btn secondary small'} onClick={() => selectFilter(id)}>{label}</button>)}</div>
      <section className="card animateUp" style={{ marginTop: 16 }}>
        <p className="muted">Count: {tasks.length}</p>
        <div className="taskList">{tasks.length ? tasks.map(t => <TaskCard key={t.id} task={t} onChange={() => load()} />) : <p className="emptyText">এখনো task নাই</p>}</div>
      </section>
      {showAdd ? <AddTaskModal onClose={() => setShowAdd(false)} onDone={() => load()} /> : null}
    </main>
  );
}
