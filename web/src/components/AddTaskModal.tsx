'use client';

import { useState } from 'react';
import { apiFetch } from '../lib/api';

export default function AddTaskModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    try {
      await apiFetch('/tasks', { method: 'POST', body: JSON.stringify({ title, description, visibility }) });
      onDone();
      onClose();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modalBack">
      <div className="modal">
        <div className="titleRow">
          <h2>নতুন Task Add</h2>
          <button className="btn secondary small" onClick={onClose}>Close</button>
        </div>
        <div className="form">
          <input className="input" placeholder="Task title" value={title} onChange={e => setTitle(e.target.value)} />
          <textarea placeholder="Task details" value={description} onChange={e => setDescription(e.target.value)} />
          <select value={visibility} onChange={e => setVisibility(e.target.value as any)}>
            <option value="private">Private - শুধু Husband/Wife দেখবে</option>
            <option value="public">Public - website landing page-এ দেখাবে</option>
          </select>
          <button className="btn" disabled={loading} onClick={submit}>{loading ? 'Saving...' : 'Task Save'}</button>
        </div>
      </div>
    </div>
  );
}
