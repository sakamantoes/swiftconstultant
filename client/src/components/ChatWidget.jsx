import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { apiRequest, getStoredCustomer } from '../lib/api.js';

const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState('');
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const messageEndRef = useRef(null);

  function connectToConversation(id, initialMessages = []) {
    setConversationId(id);
    setMessages(initialMessages);
    const customerAccessToken = sessionStorage.getItem('swiftlux.customerAccessToken');
    const socket = io(apiBase || undefined, { auth: { conversationId: id, ...(customerAccessToken ? { customerAccessToken } : {}) }, reconnection: true });
    socketRef.current?.disconnect();
    socketRef.current = socket;
    socket.on('connect', () => { setConnected(true); setError(''); });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => { setConnected(false); setError('We could not connect to chat. Please try again shortly.'); });
    socket.on('chat:message', (message) => setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]));
  }

  async function resumeCustomerChat(id) {
    try {
      const result = await apiRequest(`/customer-portal/chats/${id}`, { auth: 'customer' });
      connectToConversation(result.data.id, result.data.messages || []);
      setOpen(true);
    } catch (problem) {
      setError(problem.message || 'This conversation is unavailable.');
    }
  }

  useEffect(() => {
    const onResume = (event) => resumeCustomerChat(event.detail);
    window.addEventListener('swiftlux:resume-chat', onResume);
    return () => window.removeEventListener('swiftlux:resume-chat', onResume);
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => () => socketRef.current?.disconnect(), []);

  async function startConversation(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setStarting(true);
    setError('');
    try {
      const result = await apiRequest('/chat/conversations', {
        method: 'POST',
        auth: getStoredCustomer() ? 'customer' : false,
        body: {
          visitorName: String(values.get('visitorName') || '').trim() || undefined,
          visitorEmail: String(values.get('visitorEmail') || '').trim() || undefined,
        },
      });
      connectToConversation(result.data.id);
      form.reset();
    } catch (chatError) {
      setError(chatError.message || 'Chat is unavailable right now. Please try again.');
    } finally {
      setStarting(false);
    }
  }

  function sendMessage(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = new FormData(form).get('message');
    const message = String(input || '').trim();
    if (!message || !socketRef.current?.connected) return;
    setError('');
    socketRef.current.emit('chat:message', { message }, (result) => {
      if (result?.error) setError(result.error);
      if (result?.data) setMessages((current) => current.some((item) => item.id === result.data.id) ? current : [...current, result.data]);
      if (!result?.error) form.reset();
    });
  }

  return <>
    {open && <section aria-label="SwiftLux live chat" className="fixed bottom-24 right-4 z-50 flex h-[min(560px,calc(100dvh-8rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-2xl sm:bottom-24 sm:right-6">
      <header className="flex items-center justify-between bg-navy px-5 py-4 text-white"><div><p className="display text-sm font-bold">Chat with SwiftLux</p><p className="mt-1 flex items-center gap-2 text-[10px] text-white/70"><span className={`size-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-gold'}`} />{connected ? 'Connected to support' : conversationId ? 'Connecting...' : 'Start a conversation'}</p></div><button type="button" className="grid size-9 place-items-center rounded-full bg-white/10 text-xl hover:bg-white/20" aria-label="Close chat" onClick={() => setOpen(false)}>×</button></header>
      {!conversationId ? <form onSubmit={startConversation} className="flex flex-1 flex-col justify-center gap-4 p-5"><div><h2 className="display text-lg font-bold text-navy">How can we help?</h2><p className="mt-1 text-xs leading-5 text-navy/55">Start a chat with our team. Name and email are optional.</p></div><label className="text-xs font-semibold text-navy">Name <span className="font-normal text-navy/45">(optional)</span><input name="visitorName" autoComplete="name" className="mt-2 w-full rounded-xl border border-navy/15 px-3 py-3 text-sm outline-none focus:border-gold" placeholder="Your name" /></label><label className="text-xs font-semibold text-navy">Email <span className="font-normal text-navy/45">(optional)</span><input type="email" name="visitorEmail" autoComplete="email" className="mt-2 w-full rounded-xl border border-navy/15 px-3 py-3 text-sm outline-none focus:border-gold" placeholder="you@example.com" /></label><button disabled={starting} className="rounded-full bg-gold px-5 py-3 text-sm font-bold text-navy disabled:opacity-60" type="submit">{starting ? 'Starting chat...' : 'Start chat'}</button>{error && <p role="alert" className="text-xs text-red-700">{error}</p>}</form> : <><div className="flex-1 space-y-3 overflow-y-auto bg-paper p-4" aria-live="polite">{messages.length === 0 && <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white p-3 text-xs leading-5 text-navy/70 shadow-sm">Welcome to SwiftLux. Send us a message and a team member will respond when available.</div>}{messages.map((item) => <div key={item.id} className={`max-w-[85%] rounded-2xl p-3 text-xs leading-5 ${item.senderType === 'VISITOR' ? 'ml-auto rounded-tr-sm bg-navy text-white' : 'rounded-tl-sm bg-white text-navy shadow-sm'}`}>{item.message}</div>)}<div ref={messageEndRef} /></div><div className="border-t border-navy/10 p-3">{error && <p role="alert" className="mb-2 text-xs text-red-700">{error}</p>}<form onSubmit={sendMessage} className="flex items-center gap-2"><label className="sr-only" htmlFor="swiftlux-chat-message">Your message</label><input id="swiftlux-chat-message" name="message" maxLength={2000} disabled={!connected} className="min-w-0 flex-1 rounded-full border border-navy/15 px-4 py-3 text-sm outline-none focus:border-gold disabled:bg-paper" placeholder={connected ? 'Write a message...' : 'Connecting to chat...'} /><button disabled={!connected} type="submit" className="grid size-11 shrink-0 place-items-center rounded-full bg-gold text-lg font-bold text-navy disabled:opacity-50" aria-label="Send message">↑</button></form><p className="mt-2 text-center text-[9px] text-navy/45">Please avoid sending payment details or sensitive documents in chat.</p></div></>}
    </section>}
    <button type="button" onClick={() => setOpen((value) => !value)} className="fixed bottom-5 right-4 z-50 flex items-center gap-3 rounded-full bg-gold px-5 py-4 text-sm font-bold text-navy shadow-xl shadow-navy/25 transition hover:-translate-y-1 hover:bg-gold-light sm:bottom-6 sm:right-6" aria-expanded={open} aria-label={open ? 'Close SwiftLux chat' : 'Open SwiftLux chat'}><span aria-hidden="true">{open ? '×' : '☏'}</span><span>{open ? 'Close chat' : 'Chat with us'}</span></button>
  </>;
}
