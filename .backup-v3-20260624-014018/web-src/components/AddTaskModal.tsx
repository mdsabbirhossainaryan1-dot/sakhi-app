"use client";

import { useState } from "react";
import { apiFetch, uploadFile } from "../lib/api";
import type { User } from "../lib/types";

type Props = {
  user: User;
  onClose: () => void;
  onSaved: () => void;
};

export default function AddTaskModal({ user, onClose, onSaved }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);

  const privateText =
    user.role === "wife"
      ? "Private — শুধু Mr Husband Md Sabbir দেখবে"
      : "Private — শুধু Madam Wife Suraiya দেখবে";

  function chooseImage(file?: File) {
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  async function saveTask(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const created = await apiFetch<{ ok: boolean; task_id: string }>("/tasks", {
        method: "POST",
        body: JSON.stringify({ title, description, visibility }),
      });

      if (image) {
        const form = new FormData();
        form.append("task_id", created.task_id);
        form.append("file", image);
        await uploadFile("/files/task-image", form);
      }

      onSaved();
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Task save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <form className="task-modal" onSubmit={saveTask}>
        <div className="modal-head">
          <h2>New Task</h2>
          <button type="button" onClick={onClose}>✕</button>
        </div>
        <label>
          Task title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Task details
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
        </label>
        <div className="visibility-grid">
          <button type="button" className={visibility === "private" ? "choice active" : "choice"} onClick={() => setVisibility("private")}>{privateText}</button>
          <button type="button" className={visibility === "public" ? "choice active" : "choice"} onClick={() => setVisibility("public")}>Public — All visitor দেখতে পারবে</button>
        </div>
        <label>
          Task image
          <input type="file" accept="image/*" onChange={(e) => chooseImage(e.target.files?.[0])} />
        </label>
        {preview ? <img className="image-preview" src={preview} alt="Task preview" /> : null}
        <button className="primary-wide" type="submit" disabled={loading}>{loading ? "Saving..." : "Add Task"}</button>
      </form>
    </div>
  );
}
