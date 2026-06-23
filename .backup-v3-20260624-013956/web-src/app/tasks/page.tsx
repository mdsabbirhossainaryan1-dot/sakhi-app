"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AddTaskModal from "../../components/AddTaskModal";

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
  status: "pending" | "requested" | "completed" | "cancelled";
  creatorEmail: string;
  creatorName: string;
  assignedEmail: string;
  assignedName: string;
  createdAt: string;
  completedAt?: string;
  imageData?: string;
};

function loadUser(): User | null {
  try {
    return JSON.parse(localStorage.getItem("shakhi_user") || "null");
  } catch {
    return null;
  }
}

function loadTasks(): Task[] {
  try {
    return JSON.parse(localStorage.getItem("shakhi_tasks") || "[]");
  } catch {
    return [];
  }
}

function saveTasks(tasks: Task[]) {
  localStorage.setItem("shakhi_tasks", JSON.stringify(tasks));
}

export default function TasksPage() {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [scope, setScope] = useState<"assigned" | "my">("assigned");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);

  function refresh() {
    setTasks(loadTasks());
  }

  useEffect(() => {
    const u = loadUser();
    setUser(u);

    const params = new URLSearchParams(window.location.search);
    const urlScope = params.get("scope");
    const urlFilter = params.get("filter");

    if (urlScope === "my" || urlScope === "assigned") setScope(urlScope);
    if (urlFilter) setFilter(urlFilter);

    refresh();
  }, []);

  const shownTasks = useMemo(() => {
    if (!user) return [];

    let list = tasks.filter((t) => (scope === "assigned" ? t.assignedEmail === user.email : t.creatorEmail === user.email));
    const now = new Date();

    if (filter === "completed") list = list.filter((t) => t.status === "completed");
    if (filter === "cancelled") list = list.filter((t) => t.status === "cancelled");
    if (filter === "incomplete") list = list.filter((t) => t.status !== "completed" && t.status !== "cancelled");
    if (filter === "month") {
      list = list.filter((t) => {
        const d = new Date(t.createdAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    }
    if (filter === "month-completed") {
      list = list.filter((t) => {
        const d = new Date(t.createdAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && t.status === "completed";
      });
    }

    return list;
  }, [tasks, user, scope, filter]);

  function updateStatus(id: string, status: Task["status"]) {
    const updated = tasks.map((t) => {
      if (t.id !== id) return t;
      return {
        ...t,
        status,
        completedAt: status === "completed" ? new Date().toISOString() : t.completedAt,
      };
    });

    saveTasks(updated);
    setTasks(updated);
  }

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

  return (
    <main className="app-shell">
      <header className="page-head">
        <div>
          <p>Task List</p>
          <h1>{scope === "assigned" ? "Amar jonno task" : "Amar dewa task"}</h1>
        </div>
        <button className="mini-add" onClick={() => setOpen(true)}>＋</button>
      </header>

      <div className="tab-row">
        <button className={scope === "assigned" ? "tab active" : "tab"} onClick={() => setScope("assigned")}>Partner Task</button>
        <button className={scope === "my" ? "tab active" : "tab"} onClick={() => setScope("my")}>My Task</button>
      </div>

      <div className="filter-row">
        {[
          ["all", "All"],
          ["completed", "Complete"],
          ["incomplete", "Uncomplete"],
          ["cancelled", "Cancel"],
          ["month", "This Month"],
          ["month-completed", "Month Done"],
        ].map(([id, name]) => (
          <button key={id} className={filter === id ? "chip active" : "chip"} onClick={() => setFilter(id)}>
            {name}
          </button>
        ))}
      </div>

      <section className="task-list">
        {shownTasks.map((task) => (
          <article className="task-item" key={task.id}>
            {task.imageData ? <img src={task.imageData} alt={task.title} /> : null}

            <div className="task-body">
              <div className="task-top">
                <b>{task.title}</b>
                <span className={`status ${task.status}`}>{task.status}</span>
              </div>

              {task.description ? <p>{task.description}</p> : null}

              <small>{task.creatorName} → {task.assignedName} • {task.visibility}</small>

              <div className="task-actions">
                {scope === "assigned" && task.status !== "completed" ? (
                  <button onClick={() => updateStatus(task.id, "requested")}>Complete Request</button>
                ) : null}

                {scope === "my" && task.status === "requested" ? (
                  <button onClick={() => updateStatus(task.id, "completed")}>Accept Complete</button>
                ) : null}

                {task.status !== "completed" ? (
                  <button className="danger" onClick={() => updateStatus(task.id, "cancelled")}>Cancel</button>
                ) : null}

                {task.status === "cancelled" && scope === "my" ? (
                  <button onClick={() => updateStatus(task.id, "pending")}>Re Task</button>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </section>

      {open ? <AddTaskModal user={user} onClose={() => setOpen(false)} onSaved={refresh} /> : null}
    </main>
  );
}
