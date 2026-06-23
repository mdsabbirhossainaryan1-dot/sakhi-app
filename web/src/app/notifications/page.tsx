'use client';

import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch } from '../../lib/api';
import type { NotificationItem } from '../../lib/types';

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);

  async function load() {
    const data = await apiFetch<any>('/notifications');
    setItems(data.notifications || []);
  }

  async function accept(n: NotificationItem) {
    await apiFetch(`/tasks/${n.task_id}/accept`, { method: 'POST', body: JSON.stringify({}) });
    await apiFetch(`/notifications/${n.id}/hide`, { method: 'POST', body: JSON.stringify({}) });
    await load();
  }

  useEffect(() => { load().catch(() => (window.location.href = '/login')); }, []);

  return (
    <main className="container">
      <Nav />
      <section className="card">
        <h1>Notification</h1>
        <div className="taskList">{items.map(n => <div className="task" key={n.id}><h3>{n.title}</h3><p>{n.body}</p><p className="muted">{n.created_at}</p><button className="btn success small" onClick={() => accept(n)}>Accept</button></div>)}</div>
        {!items.length ? <p className="muted">Notification nai.</p> : null}
      </section>
    </main>
  );
}
