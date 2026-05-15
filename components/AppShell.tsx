'use client';

import { useState, useCallback, useEffect } from 'react';
import Sidebar from './Sidebar';
import ChatCard from './ChatCard';
import NamePrompt from './NamePrompt';
import { Message, AttachedFile, HistoryItem } from '@/types/chat';
import { useIsMobile } from '@/hooks/useMediaQuery';

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';

const MOCK_HISTORY: HistoryItem[] = [
  { id: 'h1', label: 'RAG pipeline overview', color: '#6366f1', initial: 'R' },
  { id: 'h2', label: 'Node.js debugging guide', color: '#f97316', initial: 'N' },
  { id: 'h3', label: 'Data analyst workflow', color: '#64748b', initial: 'D' },
];

let msgCounter = 10;
const nextId = () => String(++msgCounter);

export default function AppShell() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasStartedChat, setHasStartedChat] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [nameReady, setNameReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('aura.userName') : null;
    setUserName(stored);
    setNameReady(true);
  }, []);

  const handleNameSubmit = useCallback((name: string) => {
    localStorage.setItem('aura.userName', name);
    setUserName(name);
  }, []);

  const handleSend = useCallback(async (content: string, files: AttachedFile[]) => {
    if (!content.trim() && files.length === 0) return;

    const realFiles = files.filter(f => !f.pastedContent);
    const pastedTexts = files.filter(f => f.pastedContent);
    const pastedContext = pastedTexts.map(p => p.pastedContent).join('\n\n');

    // 1. Show the user message immediately with the file pills visible
    const userMsg: Message = {
      id: nextId(),
      role: 'user',
      content: content || (realFiles.length > 0 ? `Uploaded ${realFiles.length} file${realFiles.length > 1 ? 's' : ''}` : 'Pasted content'),
      timestamp: new Date(),
      files: files.length > 0 ? files : undefined,
    };
    setMessages(prev => [...prev, userMsg]);
    setHasStartedChat(true);

    // 2. Show an animated status pill that we'll mutate in place
    const statusId = nextId();
    const initialStatus: 'reading' | 'thinking' = realFiles.length > 0 ? 'reading' : 'thinking';
    setMessages(prev => [...prev, {
      id: statusId,
      role: 'ai',
      content: '',
      timestamp: new Date(),
      status: initialStatus,
    }]);

    // 3. Upload any real files (this is the slow part — chunking, embedding, indexing)
    if (realFiles.length > 0) {
      for (const af of realFiles) {
        if (!af.file) continue;
        const form = new FormData();
        form.append('file', af.file);
        try {
          const res = await fetch(`${BACKEND}/upload`, { method: 'POST', body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.detail ?? 'Upload failed');
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Upload error';
          // Replace the status pill with an error message
          setMessages(prev => prev.map(m => m.id === statusId
            ? { ...m, status: undefined, content: `Upload failed: ${msg}` }
            : m
          ));
          return;
        }
      }
      // Transition status: reading → thinking
      setMessages(prev => prev.map(m => m.id === statusId ? { ...m, status: 'thinking' } : m));

      // If the user only uploaded without asking, drop the status pill and stop
      if (!content.trim() && pastedTexts.length === 0) {
        setMessages(prev => prev.map(m => m.id === statusId
          ? { ...m, status: undefined, content: 'Document indexed. Ask me anything about it.' }
          : m
        ));
        return;
      }
    }

    // 4. Call /chat
    try {
      const res = await fetch(`${BACKEND}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          pasted_context: pastedContext || undefined,
        }),
      });
      const data = await res.json();
      const crag = data.source ? {
        relevant_count: data.relevant_count ?? 0,
        partial_count: data.partial_count ?? 0,
        irrelevant_count: data.irrelevant_count ?? 0,
        rewritten_query: data.rewritten_query ?? null,
        web_search_used: data.web_search_used ?? false,
        source: data.source as 'document' | 'web' | 'none',
      } : undefined;
      setMessages(prev => prev.map(m => m.id === statusId
        ? { ...m, status: undefined, content: data.reply ?? 'No response from server.', crag }
        : m
      ));
    } catch {
      setMessages(prev => prev.map(m => m.id === statusId
        ? { ...m, status: undefined, content: 'Could not reach the backend.' }
        : m
      ));
    }
  }, []);

  const handleNewChat = useCallback(async () => {
    setMessages([]);
    setHasStartedChat(false);
    await fetch(`${BACKEND}/reset`, { method: 'POST' }).catch(() => null);
  }, []);

  return (
    <>
      {nameReady && !userName && <NamePrompt onSubmit={handleNameSubmit} />}
      <div style={{ display: 'flex', flexDirection: 'row', height: '100%', overflow: 'hidden', position: 'relative' }}>
        <Sidebar
          onNewChat={handleNewChat}
          history={MOCK_HISTORY}
          userName={userName ?? 'Guest'}
          isMobile={isMobile}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <ChatCard
          messages={messages}
          hasStartedChat={hasStartedChat}
          onSend={handleSend}
          onNewChat={handleNewChat}
          isMobile={isMobile}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
      </div>
    </>
  );
}
