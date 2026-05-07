'use client';

import { useState, useCallback } from 'react';
import Sidebar from './Sidebar';
import ChatCard from './ChatCard';
import { Message, AttachedFile, HistoryItem } from '@/types/chat';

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
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = useCallback(async (content: string, files: AttachedFile[]) => {
    if (!content.trim() && files.length === 0) return;

    // Separate real files from pasted-text attachments
    const realFiles = files.filter(f => !f.pastedContent);
    const pastedTexts = files.filter(f => f.pastedContent);

    // Append pasted text blocks to the message content
    let fullContent = content;
    for (const pt of pastedTexts) {
      fullContent += (fullContent ? '\n\n' : '') + pt.pastedContent;
    }

    // If files were attached, upload them first
    if (realFiles.length > 0) {
      for (const af of realFiles) {
        if (!af.file) continue;
        const form = new FormData();
        form.append('file', af.file);
        try {
          const res = await fetch(`${BACKEND}/upload`, { method: 'POST', body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.detail ?? 'Upload failed');
          // Show upload confirmation as a system message
          setMessages(prev => [...prev, {
            id: nextId(), role: 'ai',
            content: `Document ready: ${data.message}`,
            timestamp: new Date(),
          }]);
          setHasStartedChat(true);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Upload error';
          setMessages(prev => [...prev, {
            id: nextId(), role: 'ai',
            content: `Upload failed: ${msg}`,
            timestamp: new Date(),
          }]);
          setHasStartedChat(true);
        }
      }
      // If no text was typed alongside the files, we're done
      if (!content.trim() && pastedTexts.length === 0) return;
    }

    if (!fullContent.trim() && realFiles.length === 0) return;

    // Append user message to the chat
    const userMsg: Message = {
      id: nextId(),
      role: 'user',
      content: content || `Attached ${realFiles.length} file${realFiles.length > 1 ? 's' : ''}`,
      timestamp: new Date(),
      files: files.length > 0 ? files : undefined,
    };
    setMessages(prev => [...prev, userMsg]);
    setHasStartedChat(true);
    setIsTyping(true);

    // Call /chat — send pasted context separately so the backend can route correctly
    const pastedContext = pastedTexts.map(p => p.pastedContent).join('\n\n');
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
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: nextId(), role: 'ai',
        content: data.reply ?? 'No response from server.',
        timestamp: new Date(),
      }]);
    } catch {
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: nextId(), role: 'ai',
        content: 'Could not reach the backend. Make sure the Python server is running on port 8000.',
        timestamp: new Date(),
      }]);
    }
  }, []);

  const handleNewChat = useCallback(async () => {
    setMessages([]);
    setHasStartedChat(false);
    setIsTyping(false);
    // Clear the indexed document so the new session starts fresh
    await fetch(`${BACKEND}/reset`, { method: 'POST' }).catch(() => null);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'row', height: '100%', overflow: 'hidden' }}>
      <Sidebar onNewChat={handleNewChat} history={MOCK_HISTORY} />
      <ChatCard
        messages={messages}
        hasStartedChat={hasStartedChat}
        isTyping={isTyping}
        onSend={handleSend}
        onNewChat={handleNewChat}
      />
    </div>
  );
}
