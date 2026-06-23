'use client';

import { useEffect, useRef, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch, getSavedUser } from '../../lib/api';
import type { ChatMessage, User } from '../../lib/types';

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const user = getSavedUser<User>();
  const boxRef = useRef<HTMLDivElement>(null);

  async function load() {
    const data = await apiFetch<any>('/chat');
    setMessages(data.messages || []);
    setTimeout(() => boxRef.current?.scrollTo(0, boxRef.current.scrollHeight), 50);
  }

  async function send() {
    if (!text.trim()) return;
    await apiFetch('/chat', { method: 'POST', body: JSON.stringify({ message: text }) });
    setText('');
    await load();
  }

  useEffect(() => {
    load().catch(() => (window.location.href = '/login'));
    const timer = setInterval(() => load().catch(() => {}), 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className="container">
      <Nav />
      <section className="card">
        <h1>Chat</h1>
        <div className="chatBox" ref={boxRef}>{messages.map(m => <div key={m.id} className={m.sender_id === user?.id ? 'bubble me' : 'bubble'}><b>{m.sender_name}</b><br />{m.message}<br /><small>{m.created_at}</small></div>)}</div>
        <div className="actions" style={{ marginTop: 12 }}><input className="input" style={{ flex: 1 }} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="Message lekho" /><button className="btn" onClick={send}>Send</button></div>
      </section>
    </main>
  );
}
