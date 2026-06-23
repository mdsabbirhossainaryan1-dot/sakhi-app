'use client';

import Link from 'next/link';
import { logout } from '../lib/api';

export default function Nav() {
  return (
    <div className="nav">
      <Link className="logo" href="/dashboard">Sha<span>khi</span></Link>
      <div className="actions">
        <Link className="btn secondary small" href="/dashboard">Dashboard</Link>
        <Link className="btn secondary small" href="/tasks">Task</Link>
        <Link className="btn secondary small" href="/chat">Chat</Link>
        <Link className="btn secondary small" href="/profile">Profile</Link>
        <Link className="btn secondary small" href="/notifications">Notification</Link>
        <button className="btn danger small" onClick={logout}>Logout</button>
      </div>
    </div>
  );
}
