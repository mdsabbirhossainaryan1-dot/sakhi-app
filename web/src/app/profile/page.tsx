'use client';

import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch, uploadFile, downloadPrivateFile } from '../../lib/api';
import type { Profile, ProfileFile } from '../../lib/types';

const emptyProfile: Profile = { user_id: '', full_name: '', phone: '', address: '', date_of_birth: '', education: '', skills: '', work_experience: '', emergency_contact: '', blood_group: '', medical_note: '', photo_url: '', updated_at: '' };

export default function ProfilePage() {
  const [mine, setMine] = useState<Profile>(emptyProfile);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [files, setFiles] = useState<ProfileFile[]>([]);
  const [partnerFiles, setPartnerFiles] = useState<ProfileFile[]>([]);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  async function load() {
    const me = await apiFetch<any>('/profile/me');
    const pa = await apiFetch<any>('/profile/partner');
    setMine(me.profile || emptyProfile);
    setFiles(me.files || []);
    setPartner(pa.profile || null);
    setPartnerFiles(pa.files || []);
  }

  async function save() {
    await apiFetch('/profile', { method: 'POST', body: JSON.stringify(mine) });
    alert('Profile save hoyeche');
  }

  async function changePassword() {
    if (!oldPassword || !newPassword) {
      alert('Old password and new password duita lagbe');
      return;
    }
    await apiFetch('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ old_password: oldPassword, new_password: newPassword })
    });
    setOldPassword('');
    setNewPassword('');
    alert('Password change hoyeche');
  }

  async function upload(file: File, fileType: string) {
    const form = new FormData();
    form.append('file_type', fileType);
    form.append('file', file);
    await uploadFile('/files/profile', form);
    await load();
  }

  useEffect(() => { load().catch(() => (window.location.href = '/login')); }, []);

  function field(key: keyof Profile, label: string, area = false) {
    const value = mine[key] as string;
    return <label>{label}{area ? <textarea value={value} onChange={e => setMine({ ...mine, [key]: e.target.value })} /> : <input className="input" value={value} onChange={e => setMine({ ...mine, [key]: e.target.value })} />}</label>;
  }

  return (
    <main className="container">
      <Nav />
      <div className="profileGrid">
        <section className="card form">
          <h1>My Profile</h1>
          {field('full_name', 'Full Name')}
          {field('phone', 'Phone')}
          {field('address', 'Address', true)}
          {field('date_of_birth', 'Date of Birth')}
          {field('education', 'Education', true)}
          {field('skills', 'Skills', true)}
          {field('work_experience', 'Work Experience', true)}
          {field('emergency_contact', 'Emergency Contact')}
          {field('blood_group', 'Blood Group')}
          {field('medical_note', 'Medical Note', true)}
          <button className="btn" onClick={save}>Save Profile</button>

          <h3>Password Change</h3>
          <input className="input" type="password" placeholder="Old password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} />
          <input className="input" type="password" placeholder="New password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          <button className="btn secondary" onClick={changePassword}>Change Password</button>

          <label className="btn secondary">Medical Report Upload<input hidden type="file" onChange={e => e.target.files?.[0] && upload(e.target.files[0], 'medical')} /></label>
          <h3>My Files</h3>
          {files.map(f => <p key={f.id} className="muted">{f.file_name} — {f.created_at} <button className="btn secondary small" onClick={() => downloadPrivateFile(f.id, f.file_name)}>Download</button></p>)}
        </section>
        <section className="card">
          <h1>Partner Profile</h1>
          {partner ? <div>
            <h2>{partner.full_name}</h2>
            {partner.phone ? <a className="btn small" href={`tel:${partner.phone}`}>Partner Call</a> : null}
            <p><b>Phone:</b> {partner.phone}</p>
            <p><b>Address:</b> {partner.address}</p>
            <p><b>Date of Birth:</b> {partner.date_of_birth}</p>
            <p><b>Education:</b> {partner.education}</p>
            <p><b>Skills:</b> {partner.skills}</p>
            <p><b>Work Experience:</b> {partner.work_experience}</p>
            <p><b>Emergency Contact:</b> {partner.emergency_contact}</p>
            <p><b>Blood Group:</b> {partner.blood_group}</p>
            <p><b>Medical:</b> {partner.medical_note}</p>
            <h3>Partner Medical/File</h3>
            {partnerFiles.map(f => <p key={f.id} className="muted">{f.file_name} — {f.created_at} <button className="btn secondary small" onClick={() => downloadPrivateFile(f.id, f.file_name)}>Download</button></p>)}
          </div> : <p className="muted">Partner profile nai.</p>}
        </section>
      </div>
    </main>
  );
}
