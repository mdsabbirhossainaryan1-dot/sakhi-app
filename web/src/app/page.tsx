"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type TaskStatus = "pending" | "requested" | "completed" | "cancelled";
type TaskVisibility = "private" | "public";

type Task = {
  id: string;
  title: string;
  description: string;
  visibility: TaskVisibility;
  status: TaskStatus;
  creatorEmail: string;
  creatorName: string;
  assignedEmail: string;
  assignedName: string;
  createdAt: string;
  completedAt?: string;
  imageData?: string;
};

const SABBIR_EMAIL = "Sabbir@sabbirsuraiya.xyz";
const SURAIYA_EMAIL = "Suraiya@sabbirsuraiya.xyz";

function getTasks(): Task[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("shakhi_tasks") || "[]");
  } catch {
    return [];
  }
}

function ceilPercent(value: number) {
  return Math.min(100, Math.ceil(value));
}

export default function HomePage() {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    setTasks(getTasks());
  }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    const last30 = tasks.filter((t) => now - new Date(t.completedAt || t.createdAt).getTime() <= 30 * 24 * 60 * 60 * 1000);

    const sabbirCompleted30 = last30.filter((t) => t.assignedEmail === SABBIR_EMAIL && t.status === "completed").length;
    const suraiyaCompleted30 = last30.filter((t) => t.assignedEmail === SURAIYA_EMAIL && t.status === "completed").length;

    const highest = Math.max(sabbirCompleted30, suraiyaCompleted30);
    const divider = highest + 1 || 1;
    const perPoint = 100 / divider;

    const sabbirTotal = tasks.filter((t) => t.assignedEmail === SABBIR_EMAIL).length;
    const suraiyaTotal = tasks.filter((t) => t.assignedEmail === SURAIYA_EMAIL).length;
    const sabbirDone = tasks.filter((t) => t.assignedEmail === SABBIR_EMAIL && t.status === "completed").length;
    const suraiyaDone = tasks.filter((t) => t.assignedEmail === SURAIYA_EMAIL && t.status === "completed").length;

    return {
      sabbirLove: ceilPercent(sabbirCompleted30 * perPoint),
      suraiyaLove: ceilPercent(suraiyaCompleted30 * perPoint),
      sabbirSuccess: sabbirTotal ? ceilPercent((sabbirDone / sabbirTotal) * 100) : 0,
      suraiyaSuccess: suraiyaTotal ? ceilPercent((suraiyaDone / suraiyaTotal) * 100) : 0,
    };
  }, [tasks]);

  const publicTasks = tasks.filter((t) => t.visibility === "public").slice(0, 12);

  return (
    <main className="public-shell">
      <header className="public-header">
        <div>
          <p className="brand-kicker">💞 Shakhi</p>
          <h1 className="public-title">Sabbir & Suraiya</h1>
        </div>
        <Link href="/login" className="soft-btn">Login</Link>
      </header>

      <section className="couple-score">
        <div className="score-card sabbir-card">
          <span>Sabbir</span>
          <strong>{stats.sabbirLove}%</strong>
          <small>Love Score</small>
          <div className="progress"><i style={{ width: `${stats.sabbirLove}%` }} /></div>
          <p>Success Rate: {stats.sabbirSuccess}%</p>
        </div>

        <div className="score-heart">❤</div>

        <div className="score-card suraiya-card">
          <span>Suraiya</span>
          <strong>{stats.suraiyaLove}%</strong>
          <small>Love Score</small>
          <div className="progress"><i style={{ width: `${stats.suraiyaLove}%` }} /></div>
          <p>Success Rate: {stats.suraiyaSuccess}%</p>
        </div>
      </section>

      <section className="public-task-grid">
        {publicTasks.map((task) => (
          <article className="public-task-card" key={task.id}>
            {task.imageData ? <img src={task.imageData} alt={task.title} /> : null}
            <div>
              <b>{task.title}</b>
              {task.description ? <p>{task.description}</p> : null}
              <small>{task.creatorName} → {task.assignedName}</small>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
