'use client';

import { useEffect, useRef, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch, getSavedUser, privateBlobUrl, uploadFile } from '../../lib/api';
import type { ChatMessage, User } from '../../lib/types';

function ChatImage({ id }: { id: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let alive = true;
    privateBlobUrl(`/files/chat/${id}`).then(u => alive && setUrl(u)).catch(() => {});
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return url ? <img className="chatImg" src={url} alt="chat image" /> : <div className="miniSkeleton">Image loading...</div>;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const user = getSavedUser<User>();
  const boxRef = useRef<HTMLDivElement>(null);

  async function load() {
    const data = await apiFetch<any>('/chat');
    setMessages(data.messages || []);
    setTimeout(() => boxRef.current?.scrollTo(0, boxRef.current.scrollHeight), 50);
  }

  async function send() {
    if (!text.trim()) return;
    setSending(true);
    try {
      await apiFetch('/chat', { method: 'POST', body: JSON.stringify({ message: text }) });
      setText('');
      await load();
    } catch (e: any) { alert(e.message); } finally { setSending(false); }
  }

  async function sendImage(file: File) {
    setSending(true);
    try {
      const form = new FormData();
      form.append('file', file);
      await uploadFile('/files/chat-image', form);
      await load();
    } catch (e: any) { alert(e.message); } finally { setSending(false); }
  }

  useEffect(() => {
    load().catch(() => (window.location.href = '/login'));
    const timer = setInterval(() => load().catch(() => {}), 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className="container phoneContainer">
      <Nav />
      <section className="chatShell animateUp">
        <div className="chatHeader"><h1>Shakhi Chat</h1><p className="muted">Private 2-person chat. Image pathano jabe.</p></div>
        <div className="chatBox modernChat" ref={boxRef}>
          {messages.map(m => {
            const mine = m.sender_id === user?.id;
            return <div key={m.id} className={mine ? 'msgRow me' : 'msgRow'}>
              <div className={mine ? 'bubble me' : 'bubble'}>
                <small>{mine ? 'You' : m.sender_name}</small>
                {m.has_file ? <ChatImage id={m.id} /> : <p>{m.message}</p>}
                <em>{m.created_at}</em>
              </div>
            </div>;
          })}
        </div>
        <div className="chatInputBar">
          <label className="iconBtn">📷<input hidden type="file" accept="image/*" onChange={e => e.target.files?.[0] && sendImage(e.target.files[0])} /></label>
          <input className="input" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="Message lekho..." />
          <button className="btn" disabled={sending} onClick={send}>{sending ? '...' : 'Send'}</button>
        </div>
      </section>
    </main>
  );
}
