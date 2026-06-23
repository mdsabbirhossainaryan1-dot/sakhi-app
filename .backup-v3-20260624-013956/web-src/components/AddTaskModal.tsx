"use client";

import { useState } from "react";

type User = {
  email: string;
  name: string;
  partnerEmail: string;
  partnerName: string;
};

type Props = {
  user: User;
  onClose: () => void;
  onSaved: () => void;
};

export default function AddTaskModal({ user, onClose, onSaved }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [imageData, setImageData] = useState<string>("");

  const privateText =
    user.email.toLowerCase().startsWith("suraiya")
      ? "Private — শুধু your husband Md Sabbir দেখবে"
      : "Private — শুধু your partner Suraiya দেখবে";

  function readImage(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageData(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  function saveTask(e: React.FormEvent) {
    e.preventDefault();

    const oldTasks = JSON.parse(localStorage.getItem("shakhi_tasks") || "[]");

    const newTask = {
      id: crypto.randomUUID(),
      title,
      description,
      visibility,
      status: "pending",
      creatorEmail: user.email,
      creatorName: user.name,
      assignedEmail: user.partnerEmail,
      assignedName: user.partnerName,
      createdAt: new Date().toISOString(),
      imageData,
    };

    localStorage.setItem("shakhi_tasks", JSON.stringify([newTask, ...oldTasks]));
    onSaved();
    onClose();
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
          <button
            type="button"
            className={visibility === "private" ? "choice active" : "choice"}
            onClick={() => setVisibility("private")}
          >
            {privateText}
          </button>

          <button
            type="button"
            className={visibility === "public" ? "choice active" : "choice"}
            onClick={() => setVisibility("public")}
          >
            Public — সবাই দেখতে পারবে
          </button>
        </div>

        <label>
          Task image
          <input type="file" accept="image/*" onChange={(e) => readImage(e.target.files?.[0])} />
        </label>

        {imageData ? <img className="image-preview" src={imageData} alt="Task preview" /> : null}

        <button className="primary-wide" type="submit">Add Task</button>
      </form>
    </div>
  );
}
