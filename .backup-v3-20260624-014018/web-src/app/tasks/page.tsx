"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AddTaskModal from "../../components/AddTaskModal";
import { apiFetch, getSavedUser } from "../../lib/api";
import type { Task, User } from "../../lib/types";

const filters = [
  ["assigned", "Partner Task"],
  ["created", "My Task"],
  ["completed", "Complete"],
  ["uncomplete", "Uncomplete"],
  ["this_month", "This Month"],
  ["month_completed", "Month Done"],
  ["cancelled", "Partner Cancel"],
  ["my_cancelled", "My Cancel"],
  ["public", "Public"],
];

export default function TasksPage() {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState("assigned");
  const [open, setOpen] = useState(false);

  async function load(nextFilter = filter) {
    const u = getSavedUser<User>();
    if (!u) {
      window.location.href = "/login";
      return;
    }
    setUser(u);
    const data = await apiFetch<{ tasks: Task[] }>(`/tasks?filter=${encodeURIComponent(nextFilter)}`);
    setTasks(data.tasks || []);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const f = params.get("filter") || "assigned";
    setFilter(f);
    load(f).catch(() => (window.location.href = "/login"));
  }, []);

  async function changeStatus(task: Task, action: "request-complete" | "accept" | "cancel" | "retask") {
    await apiFetch(`/tasks/${task.id}/${action}`, { method: "POST", body: JSON.stringify({}) });
    await load();
  }

  if (!user) return <main className="app-shell"><div className="empty-card"><h1>Loading...</h1></div></main>;

  return (
    <main className="app-shell">
      <header className="page-head">
        <div><p>Task List</p><h1>{filters.find((x) => x[0] === filter)?.[1] || "Tasks"}</h1></div>
        <button className="mini-add" onClick={() => setOpen(true)}>＋</button>
      </header>

      <div className="filter-row">
        {filters.map(([id, name]) => (
          <button key={id} className={filter === id ? "chip active" : "chip"} onClick={() => { setFilter(id); load(id); }}>{name}</button>
        ))}
      </div>

      <section className="task-list">
        {tasks.map((task) => (
          <article className="task-item" key={task.id}>
            {task.image_url ? <img src={task.image_url} alt={task.title} /> : null}
            <div className="task-body">
              <div className="task-top"><b>{task.title}</b><span className={`status ${task.status}`}>{task.status}</span></div>
              {task.description ? <p>{task.description}</p> : null}
              <small>{task.creator_name} → {task.assigned_name} • {task.visibility}</small>
              <div className="task-actions">
                {task.assigned_to === user.id && task.status !== "completed" && task.status !== "cancelled" ? <button onClick={() => changeStatus(task, "request-complete")}>Complete Request</button> : null}
                {task.creator_id === user.id && task.status === "completion_requested" ? <button onClick={() => changeStatus(task, "accept")}>Accept Complete</button> : null}
                {task.assigned_to === user.id && task.status !== "completed" && task.status !== "cancelled" ? <button className="danger" onClick={() => changeStatus(task, "cancel")}>Cancel</button> : null}
                {task.creator_id === user.id && task.status === "cancelled" ? <button onClick={() => changeStatus(task, "retask")}>Re Task</button> : null}
              </div>
            </div>
          </article>
        ))}
        {!tasks.length ? <div className="empty-card"><h2>Task nai</h2></div> : null}
      </section>

      {open ? <AddTaskModal user={user} onClose={() => setOpen(false)} onSaved={() => load()} /> : null}
    </main>
  );
}
