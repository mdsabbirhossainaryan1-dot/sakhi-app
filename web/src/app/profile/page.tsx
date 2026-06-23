'use client';

import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch, downloadPrivateFile, downloadPrivatePath, getSavedUser, privateBlobUrl, uploadFile } from '../../lib/api';
import type { Profile, ProfileFile, ProfileItem, User } from '../../lib/types';

const emptyProfile: Profile = { user_id: '', full_name: '', phone: '', address: '', date_of_birth: '', education: '', skills: '', work_experience: '', emergency_contact: '', blood_group: '', medical_note: '', photo_url: '', updated_at: '' };

function PrivateImage({ path }: { path: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let alive = true;
    privateBlobUrl(path).then(u => alive && setUrl(u)).catch(() => {});
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [path]);
  return url ? <img className="privateImg" src={url} alt="private upload" /> : <div className="miniSkeleton">Image loading...</div>;
}

export default function ProfilePage() {
  const user = getSavedUser<User>();
  const [mine, setMine] = useState<Profile>(emptyProfile);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [items, setItems] = useState<ProfileItem[]>([]);
  const [partnerItems, setPartnerItems] = useState<ProfileItem[]>([]);
  const [files, setFiles] = useState<ProfileFile[]>([]);
  const [partnerFiles, setPartnerFiles] = useState<ProfileFile[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [editPassword, setEditPassword] = useState('');
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [title, setTitle] = useState('');
  const [type, setType] = useState<'text' | 'image' | 'medical'>('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    const me = await apiFetch<any>('/profile/me');
    const pa = await apiFetch<any>('/profile/partner');
    setMine(me.profile || emptyProfile);
    setItems(me.items || []);
    setFiles(me.files || []);
    setPartner(pa.profile || null);
    setPartnerItems(pa.items || []);
    setPartnerFiles(pa.files || []);
  }

  useEffect(() => { load().catch(() => (window.location.href = '/login')); }, []);

  function openEdit() {
    setEditName(mine.full_name || user?.name || '');
    setEditPhone(mine.phone || '');
    setEditPassword('');
    setEditOpen(true);
  }

  async function saveBasic() {
    setLoading(true);
    try {
      await apiFetch('/profile/basic', { method: 'POST', body: JSON.stringify({ old_password: editPassword, full_name: editName, phone: editPhone }) });
      setEditOpen(false);
      await load();
      alert('Name/number update hoyeche');
    } catch (e: any) { alert(e.message); } finally { setLoading(false); }
  }

  async function changePassword() {
    if (!oldPassword || !newPassword || !confirmPassword) return alert('Old, new and confirm password lagbe');
    if (newPassword !== confirmPassword) return alert('New password duita same na');
    setLoading(true);
    try {
      await apiFetch('/auth/change-password', { method: 'POST', body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }) });
      setOldPassword(''); setNewPassword(''); setConfirmPassword(''); setPwOpen(false);
      alert('Password change hoyeche');
    } catch (e: any) { alert(e.message); } finally { setLoading(false); }
  }

  async function addInfo() {
    if (!title.trim()) return alert('Title lagbe');
    setLoading(true);
    try {
      if (type === 'text') {
        if (!text.trim()) throw new Error('Text lagbe');
        await apiFetch('/profile/items', { method: 'POST', body: JSON.stringify({ title, item_type: 'text', text_value: text }) });
      } else if (type === 'image') {
        if (!file) throw new Error('Image lagbe');
        const form = new FormData();
        form.append('title', title); form.append('item_type', 'image'); form.append('file', file);
        await uploadFile('/files/profile-item', form);
      } else {
        if (!file) throw new Error('Medical file lagbe');
        const form = new FormData();
        form.append('file_type', 'medical'); form.append('file', file);
        await uploadFile('/files/profile', form);
      }
      setAddOpen(false); setTitle(''); setText(''); setFile(null); setType('text');
      await load();
    } catch (e: any) { alert(e.message); } finally { setLoading(false); }
  }

  const allMedical = [...files.map(f => ({...f, owner: 'My'})), ...partnerFiles.map(f => ({...f, owner: 'Partner'}))].sort((a, b) => b.created_at.localeCompare(a.created_at));

  function itemCard(item: ProfileItem, partnerView = false) {
    return <div className="infoCard" key={item.id}>
      <div className="infoTop"><b>{item.title}</b><small>{item.created_at}</small></div>
      {item.item_type === 'text' ? <p>{item.text_value}</p> : null}
      {item.item_type === 'image' ? <PrivateImage path={`/files/profile-item/${item.id}`} /> : null}
      {item.item_type !== 'text' ? <button className="btn secondary small" onClick={() => downloadPrivatePath(`/files/profile-item/${item.id}`, item.file_name || item.title)}>Download</button> : null}
    </div>;
  }

  return (
    <main className="container phoneContainer">
      <Nav />
      <section className="profileHero animateUp">
        <div>
          <p className="eyebrow">Private Profile</p>
          <h1>{mine.full_name || user?.name || 'Shakhi User'}</h1>
          <p className="muted">Name আর number সবসময় উপরে থাকবে। Edit করতে password লাগবে।</p>
        </div>
        <div className="profileActions">
          {mine.phone ? <a className="btn callBtn" href={`tel:${mine.phone}`}>Call: {mine.phone}</a> : <button className="btn secondary" onClick={openEdit}>Add Number</button>}
          <button className="btn secondary" onClick={openEdit}>🔒 Edit Name/Number</button>
        </div>
      </section>

      <div className="profileMiniGrid">
        <section className="card animateUp">
          <div className="titleRow"><h2>My Added Info</h2><button className="roundBtn" onClick={() => setAddOpen(true)}>+</button></div>
          {items.length === 0 ? <p className="emptyText">এখনো কিছু add করা হয়নি</p> : <div className="infoList">{items.map(i => itemCard(i))}</div>}
        </section>
        <section className="card animateUp">
          <h2>Partner</h2>
          <div className="partnerBox"><b>{partner?.full_name || 'Partner'}</b>{partner?.phone ? <a className="btn small" href={`tel:${partner.phone}`}>Call Partner</a> : null}</div>
          <h3>Partner Added Info</h3>
          {partnerItems.length === 0 ? <p className="emptyText">এখনো কিছু add করা হয়নি</p> : <div className="infoList">{partnerItems.map(i => itemCard(i, true))}</div>}
        </section>
      </div>

      <section className="card animateUp" style={{ marginTop: 16 }}>
        <div className="titleRow"><h2>Old Medical Files</h2><button className="btn secondary small" onClick={() => { setType('medical'); setAddOpen(true); }}>+ Add Medical</button></div>
        {allMedical.length === 0 ? <p className="emptyText">এখনো কিছু add করা হয়নি</p> : <div className="fileList">{allMedical.map(f => <div className="fileRow" key={f.id}><span><b>{f.owner}</b> — {f.file_name}<small>{f.created_at}</small></span><button className="btn secondary small" onClick={() => downloadPrivateFile(f.id, f.file_name)}>Open</button></div>)}</div>}
      </section>

      <section className="card animateUp" style={{ marginTop: 16 }}>
        <div className="titleRow"><h2>Password Change</h2><button className="btn secondary small" onClick={() => setPwOpen(true)}>Change</button></div>
        <p className="muted">Password database-e raw text হিসেবে থাকবে না, শুধু hash থাকবে।</p>
      </section>

      {addOpen ? <div className="modalBack"><div className="modal softModal">
        <div className="titleRow"><h2>Add Information</h2><button className="btn secondary small" onClick={() => setAddOpen(false)}>Close</button></div>
        <div className="form">
          <input className="input" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
          <select value={type} onChange={e => setType(e.target.value as any)}><option value="text">Text</option><option value="image">Image</option><option value="medical">Medical/File</option></select>
          {type === 'text' ? <textarea placeholder="Information lekho" value={text} onChange={e => setText(e.target.value)} /> : <input className="input" type="file" accept={type === 'image' ? 'image/*' : undefined} onChange={e => setFile(e.target.files?.[0] || null)} />}
          <button className="btn" disabled={loading} onClick={addInfo}>{loading ? 'Saving...' : 'Save'}</button>
        </div>
      </div></div> : null}

      {editOpen ? <div className="modalBack"><div className="modal softModal">
        <div className="titleRow"><h2>Edit Name/Number</h2><button className="btn secondary small" onClick={() => setEditOpen(false)}>Close</button></div>
        <div className="form">
          <input className="input" value={editName} onChange={e => setEditName(e.target.value)} placeholder="Name" />
          <input className="input" value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="Phone number" />
          <input className="input" type="password" value={editPassword} onChange={e => setEditPassword(e.target.value)} placeholder="Password required" />
          <button className="btn" disabled={loading} onClick={saveBasic}>{loading ? 'Saving...' : 'Save with Password'}</button>
        </div>
      </div></div> : null}

      {pwOpen ? <div className="modalBack"><div className="modal softModal">
        <div className="titleRow"><h2>Password Change</h2><button className="btn secondary small" onClick={() => setPwOpen(false)}>Close</button></div>
        <div className="form">
          <input className="input" type="password" placeholder="Old password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} />
          <input className="input" type="password" placeholder="New password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          <input className="input" type="password" placeholder="Confirm new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
          <button className="btn" disabled={loading} onClick={changePassword}>Change Password</button>
        </div>
      </div></div> : null}
    </main>
  );
}
