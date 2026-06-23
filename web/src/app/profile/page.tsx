"use client";

import { useEffect, useState } from "react";
import { apiFetch, authenticatedBlobUrl, downloadPrivateFile, uploadFile } from "../../lib/api";
import type { Profile, ProfileEntry, ProfileFile } from "../../lib/types";

const emptyProfile: Profile = {
  user_id: "",
  full_name: "",
  phone: "",
  address: "",
  date_of_birth: "",
  education: "",
  skills: "",
  work_experience: "",
  emergency_contact: "",
  blood_group: "",
  medical_note: "",
  photo_url: "",
  updated_at: "",
};

function SecureImage({ entry }: { entry: ProfileEntry }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    authenticatedBlobUrl(`/files/profile-entry/${entry.id}`).then((url) => live && setSrc(url)).catch(() => {});
    return () => { live = false; if (src) URL.revokeObjectURL(src); };
  }, [entry.id]);
  return src ? <img className="entry-image" src={src} alt={entry.title} /> : <div className="image-loading">Image loading...</div>;
}

function EntryList({ title, entries }: { title: string; entries: ProfileEntry[] }) {
  return (
    <section className="entry-section">
      <h2>{title}</h2>
      <div className="entry-list">
        {entries.map((entry) => (
          <article className="entry-card" key={entry.id}>
            <div className="entry-head"><b>{entry.title}</b><small>{entry.created_at}</small></div>
            {entry.entry_type === "text" ? <p>{entry.text_content}</p> : <SecureImage entry={entry} />}
          </article>
        ))}
        {!entries.length ? <p className="muted-center">এখনো কিছু add করা হয়নি</p> : null}
      </div>
    </section>
  );
}

function AddEntryModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [entryType, setEntryType] = useState<"text" | "image">("text");
  const [textContent, setTextContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);

  function choose(file?: File) {
    if (!file) return;
    setFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const form = new FormData();
      form.append("title", title);
      form.append("entry_type", entryType);
      form.append("text_content", textContent);
      if (file) form.append("file", file);
      await uploadFile("/profile/entries", form);
      onSaved();
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Entry save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <form className="task-modal" onSubmit={save}>
        <div className="modal-head"><h2>Profile Add</h2><button type="button" onClick={onClose}>✕</button></div>
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Education / Medical Report / Skill / Note" required /></label>
        <div className="visibility-grid">
          <button type="button" className={entryType === "text" ? "choice active" : "choice"} onClick={() => setEntryType("text")}>Text add করবো</button>
          <button type="button" className={entryType === "image" ? "choice active" : "choice"} onClick={() => setEntryType("image")}>Image add করবো</button>
        </div>
        {entryType === "text" ? <label>Text<textarea rows={5} value={textContent} onChange={(e) => setTextContent(e.target.value)} required /></label> : null}
        {entryType === "image" ? <label>Image<input type="file" accept="image/*" onChange={(e) => choose(e.target.files?.[0])} required /></label> : null}
        {preview ? <img className="image-preview" src={preview} alt="Preview" /> : null}
        <button className="primary-wide" disabled={loading}>{loading ? "Saving..." : "Add Profile Info"}</button>
      </form>
    </div>
  );
}

export default function ProfilePage() {
  const [mine, setMine] = useState<Profile>(emptyProfile);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [entries, setEntries] = useState<ProfileEntry[]>([]);
  const [partnerEntries, setPartnerEntries] = useState<ProfileEntry[]>([]);
  const [files, setFiles] = useState<ProfileFile[]>([]);
  const [partnerFiles, setPartnerFiles] = useState<ProfileFile[]>([]);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [open, setOpen] = useState(false);

  async function load() {
    const me = await apiFetch<{ profile: Profile; files: ProfileFile[]; entries: ProfileEntry[] }>("/profile/me");
    const pa = await apiFetch<{ profile: Profile; files: ProfileFile[]; entries: ProfileEntry[] }>("/profile/partner");
    setMine(me.profile || emptyProfile);
    setFiles(me.files || []);
    setEntries(me.entries || []);
    setPartner(pa.profile || null);
    setPartnerFiles(pa.files || []);
    setPartnerEntries(pa.entries || []);
  }

  async function saveProfile() {
    await apiFetch("/profile", { method: "POST", body: JSON.stringify(mine) });
    alert("Profile save hoyeche");
    await load();
  }

  async function changePassword() {
    if (!oldPassword || !newPassword) return alert("Old password and new password duita lagbe");
    await apiFetch("/auth/change-password", { method: "POST", body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }) });
    setOldPassword("");
    setNewPassword("");
    alert("Password change hoyeche");
  }

  useEffect(() => { load().catch(() => (window.location.href = "/login")); }, []);

  function field(key: keyof Profile, label: string, area = false) {
    const value = String(mine[key] || "");
    return <label>{label}{area ? <textarea value={value} onChange={(e) => setMine({ ...mine, [key]: e.target.value })} /> : <input value={value} onChange={(e) => setMine({ ...mine, [key]: e.target.value })} />}</label>;
  }

  return (
    <main className="app-shell">
      <header className="page-head">
        <div><p>Profile</p><h1>Medical & CV Info</h1></div>
        <button className="mini-add" onClick={() => setOpen(true)}>＋</button>
      </header>

      <section className="profile-mobile-grid">
        <div className="profile-card form task-modal profile-form-card">
          <h2>My Basic Info</h2>
          {field("full_name", "Full Name")}
          {field("phone", "Phone")}
          {field("address", "Address", true)}
          {field("date_of_birth", "Date of Birth")}
          {field("education", "Education", true)}
          {field("skills", "Skills", true)}
          {field("work_experience", "Work Experience", true)}
          {field("emergency_contact", "Emergency Contact")}
          {field("blood_group", "Blood Group")}
          {field("medical_note", "Medical Note", true)}
          <button className="primary-wide" onClick={saveProfile}>Save Basic Info</button>
        </div>

        <div className="profile-card password-card">
          <h2>Password Change</h2>
          <input type="password" placeholder="Old password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
          <input type="password" placeholder="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <button className="primary-wide" onClick={changePassword}>Change Password</button>
        </div>

        <div className="profile-card partner-card">
          <h2>Partner Profile</h2>
          {partner ? <>
            <h3>{partner.full_name || "Partner"}</h3>
            {partner.phone ? <a className="primary-wide call-btn" href={`tel:${partner.phone}`}>📞 Partner Call</a> : null}
            <p><b>Phone:</b> {partner.phone}</p>
            <p><b>Address:</b> {partner.address}</p>
            <p><b>Education:</b> {partner.education}</p>
            <p><b>Medical:</b> {partner.medical_note}</p>
          </> : <p>Partner profile nai</p>}
        </div>
      </section>

      <EntryList title="My Added Info" entries={entries} />
      <EntryList title="Partner Added Info" entries={partnerEntries} />

      <section className="entry-section">
        <h2>Old Medical Files</h2>
        {[...files, ...partnerFiles].map((f) => (
          <article className="entry-card" key={f.id}>
            <b>{f.file_name}</b>
            <button className="soft-action" onClick={() => downloadPrivateFile(`/files/profile/${f.id}`, f.file_name)}>Download</button>
          </article>
        ))}
      </section>

      {open ? <AddEntryModal onClose={() => setOpen(false)} onSaved={load} /> : null}
    </main>
  );
}
