'use client';

import { useState } from 'react';
import { apiFetch, getSavedUser, uploadFile } from '../lib/api';
import type { Task, User } from '../lib/types';

export default function TaskCard({ task, onChange }: { task: Task; onChange: () => void }) {
  const user = getSavedUser<User>();
  const [busy, setBusy] = useState(false);

  async function action(path: string) {
    setBusy(true);
    try {
      await apiFetch(path, { method: 'POST', body: JSON.stringify({}) });
      onChange();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function imageUpload(file: File) {
    const form = new FormData();
    form.append('task_id', task.id);
    form.append('file', file);
    try {
      await uploadFile('/files/task-image', form);
      onChange();
    } catch (e: any) {
      alert(e.message);
    }
  }

  const mineToDo = user?.id === task.assigned_to;
  const createdByMe = user?.id === task.creator_id;

  return (
    <div className="task">
      <div className="taskTop">
        <div>
          <span className="pill">{task.status}</span> <span className="pill">{task.visibility}</span>
          <h3>{task.title}</h3>
          <p className="muted">From: {task.creator_name} → To: {task.assigned_name}</p>
        </div>
        <small className="muted">{task.created_at}</small>
      </div>
      <p>{task.description}</p>
      {task.image_url ? <img src={task.image_url} alt="task image" /> : null}
      <div className="actions">
        {mineToDo && task.status !== 'completed' && task.status !== 'cancelled' ? <button disabled={busy} className="btn success small" onClick={() => action(`/tasks/${task.id}/request-complete`)}>Complete Request</button> : null}
        {createdByMe && task.status === 'completion_requested' ? <button disabled={busy} className="btn success small" onClick={() => action(`/tasks/${task.id}/accept`)}>Accept Complete</button> : null}
        {mineToDo && (task.status === 'pending' || task.status === 'completion_requested') ? <button disabled={busy} className="btn danger small" onClick={() => action(`/tasks/${task.id}/cancel`)}>Cancel</button> : null}
        {createdByMe && task.status === 'cancelled' ? <button disabled={busy} className="btn warn small" onClick={() => action(`/tasks/${task.id}/retask`)}>Re-Task</button> : null}
        <label className="btn secondary small">Image Share<input type="file" hidden onChange={e => e.target.files?.[0] && imageUpload(e.target.files[0])} /></label>
      </div>
    </div>
  );
}
