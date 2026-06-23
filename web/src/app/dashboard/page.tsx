"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AddTaskModal from "../../components/AddTaskModal";
import { apiFetch, getSavedUser } from "../../lib/api";
import type { DashboardStats, User } from "../../lib/types";

const emptyStats: DashboardStats = {
  total_task: 0,
  total_complete: 0,
  this_month_task: 0,
  this_month_complete: 0,
  total_cancel_task: 0,
  total_uncomplete: 0,
};

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<DashboardStats>(emptyStats);
  const [open, setOpen] = useState(false);

  async function load() {
    const u = getSavedUser<User>();
    if (!u) {
      window.location.href = "/login";
      return;
    }
    setUser(u);
    const data = await apiFetch<{ stats: DashboardStats }>("/dashboard");
    setStats(data.stats || emptyStats);
  }

  useEffect(() => { load().catch(() => (window.location.href = "/login")); }, []);

  if (!user) {
    return <main className="app-shell"><div className="empty-card"><h1>Loading...</h1></div></main>;
  }

  const cards = [
    ["Total Task", stats.total_task, "blue", "/tasks?filter=assigned"],
    ["Complete Task", stats.total_complete, "green", "/tasks?filter=completed"],
    ["This Month Task", stats.this_month_task, "purple", "/tasks?filter=this_month"],
    ["This Month Complete", stats.this_month_complete, "green", "/tasks?filter=month_completed"],
    ["Cancel Task", stats.total_cancel_task, "red", "/tasks?filter=cancelled"],
    ["Uncomplete Task", stats.total_uncomplete, "yellow", "/tasks?filter=uncomplete"],
  ];

  return (
    <main className="app-shell">
      <header className="dash-hero">
        <div>
          <p>Welcome back</p>
          <h1>{user.name}</h1>
          <small>{user.role === "husband" ? "Madam Wife Suraiya" : "Mr Husband Md Sabbir"}</small>
        </div>
        <div className="hero-actions">
          <Link href="/notifications" className="round-btn">🔔</Link>
          <Link href="/profile" className="round-btn">👤</Link>
        </div>
      </header>

      <Link href="/chat" className="chat-banner">
        <span>💬</span>
        <div><b>Chat</b><p>Partner-er sathe message korte ekhane click koro</p></div>
      </Link>

      <section className="dash-grid">
        {cards.map(([title, value, color, href]) => (
          <Link href={String(href)} className={`dash-card ${color}`} key={String(title)}>
            <span>{title}</span><strong>{value}</strong>
          </Link>
        ))}
      </section>

      <section className="quick-actions">
        <Link href="/tasks" className="soft-action">📋 All Tasks</Link>
        <Link href="/chat" className="soft-action">💬 Chat</Link>
        <Link href="/profile" className="soft-action">🩺 Profile</Link>
      </section>

      <button className="floating-add" onClick={() => setOpen(true)}>＋</button>
      {open ? <AddTaskModal user={user} onClose={() => setOpen(false)} onSaved={load} /> : null}
    </main>
  );
}
