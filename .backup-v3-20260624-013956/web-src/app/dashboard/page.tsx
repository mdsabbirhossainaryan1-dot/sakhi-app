"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AddTaskModal from "../../components/AddTaskModal";

type TaskStatus = "pending" | "requested" | "completed" | "cancelled";

type User = {
  email: string;
  name: string;
  partnerEmail: string;
  partnerName: string;
};

type Task = {
  id: string;
  title: string;
  description: string;
  visibility: "private" | "public";
  status: TaskStatus;
  creatorEmail: string;
  creatorName: string;
  assignedEmail: string;
  assignedName: string;
  createdAt: string;
  completedAt?: string;
  imageData?: string;
};

function loadUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem("shakhi_user") || "null");
  } catch {
    return null;
  }
}

function loadTasks(): Task[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("shakhi_tasks") || "[]");
  } catch {
    return [];
  }
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [open, setOpen] = useState(false);

  function refresh() {
    setTasks(loadTasks());
  }

  useEffect(() => {
    const u = loadUser();
    setUser(u);
    refresh();
  }, []);

  const count = useMemo(() => {
    if (!user) return { total: 0, complete: 0, month: 0, monthComplete: 0, cancel: 0, incomplete: 0 };

    const now = new Date();
    const assignedToMe = tasks.filter((t) => t.assignedEmail === user.email);
    const myGivenTasks = tasks.filter((t) => t.creatorEmail === user.email);
    const thisMonth = assignedToMe.filter((t) => {
      const d = new Date(t.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    return {
      total: assignedToMe.length,
      complete: assignedToMe.filter((t) => t.status === "completed").length,
      month: thisMonth.length,
      monthComplete: thisMonth.filter((t) => t.status === "completed").length,
      cancel: myGivenTasks.filter((t) => t.status === "cancelled").length,
      incomplete: assignedToMe.filter((t) => t.status !== "completed" && t.status !== "cancelled").length,
    };
  }, [tasks, user]);

  if (!user) {
    return (
      <main className="app-shell">
        <div className="empty-card">
          <h1>Login required</h1>
          <Link className="primary-wide" href="/login">Login</Link>
        </div>
      </main>
    );
  }

  const cards = [
    ["Total Task", count.total, "blue", "/tasks?filter=all&scope=assigned"],
    ["Complete Task", count.complete, "green", "/tasks?filter=completed&scope=assigned"],
    ["This Month Task", count.month, "purple", "/tasks?filter=month&scope=assigned"],
    ["This Month Complete", count.monthComplete, "green", "/tasks?filter=month-completed&scope=assigned"],
    ["Cancel Task", count.cancel, "red", "/tasks?filter=cancelled&scope=my"],
    ["Uncomplete Task", count.incomplete, "yellow", "/tasks?filter=incomplete&scope=assigned"],
  ];

  return (
    <main className="app-shell">
      <header className="dash-hero">
        <div>
          <p>Welcome back</p>
          <h1>{user.name}</h1>
          <small>Partner: {user.partnerName}</small>
        </div>
        <div className="hero-actions">
          <Link href="/notifications" className="round-btn">🔔</Link>
          <Link href="/profile" className="round-btn">👤</Link>
        </div>
      </header>

      <Link href="/chat" className="chat-banner">
        <span>💬</span>
        <div>
          <b>Chat</b>
          <p>Partner-er sathe message korte ekhane click koro</p>
        </div>
      </Link>

      <section className="dash-grid">
        {cards.map(([title, value, color, href]) => (
          <Link href={String(href)} className={`dash-card ${color}`} key={String(title)}>
            <span>{title}</span>
            <strong>{value}</strong>
          </Link>
        ))}
      </section>

      <section className="quick-actions">
        <Link href="/tasks" className="soft-action">📋 All Tasks</Link>
        <Link href="/chat" className="soft-action">💬 Chat</Link>
        <Link href="/profile" className="soft-action">🩺 Profile</Link>
      </section>

      <button className="floating-add" onClick={() => setOpen(true)}>＋</button>

      {open ? <AddTaskModal user={user} onClose={() => setOpen(false)} onSaved={refresh} /> : null}
    </main>
  );
}
