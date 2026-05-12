'use client';

import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Message, AttachedFile } from '@/types/chat';
import ChatHeader from './ChatHeader';
import GreetingScreen from './GreetingScreen';
import MessagesArea from './MessagesArea';
import InputBar from './InputBar';

const QUICK_ACTIONS = [
  {
    label: 'Summarize',
    icon: '📝',
    prompt: 'Provide a clear, structured summary of this content. Cover the main topic, key arguments or findings, and the most important conclusions. Keep it concise but complete.',
  },
  {
    label: 'Find key points',
    icon: '🎯',
    prompt: 'Extract and list the most important key points from this content. For each point, give a one-line explanation of why it matters. Prioritize insights that are non-obvious or particularly significant.',
  },
  {
    label: 'Compare sections',
    icon: '⚖️',
    prompt: 'Identify the distinct sections or themes in this content and compare them. Highlight what they have in common, where they differ, and how they relate to or build on each other.',
  },
  {
    label: 'Action items',
    icon: '✅',
    prompt: 'List all action items, tasks, recommendations, or next steps mentioned or implied in this content. Format each as a clear, actionable bullet point.',
  },
  {
    label: 'Explain simply',
    icon: '💡',
    prompt: 'Explain the main ideas in this content as simply as possible, as if explaining to someone unfamiliar with the topic. Avoid jargon and use plain language.',
  },
];

interface ChatCardProps {
  messages: Message[];
  hasStartedChat: boolean;
  onSend: (content: string, files: AttachedFile[]) => void;
  onNewChat: () => void;
  isMobile: boolean;
  onOpenSidebar: () => void;
}

export default function ChatCard({ messages, hasStartedChat, onSend, onNewChat, isMobile, onOpenSidebar }: ChatCardProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<AttachedFile[]>([]);
  const dragCounter = useRef(0);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current += 1;
    if (dragCounter.current === 1) setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setIsDragging(false);
  };
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files).map(f => ({ name: f.name, size: f.size, type: f.type, file: f }));
    if (dropped.length > 0) setPendingFiles(dropped);
  };

  return (
    <div
      style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', position: 'relative', overflow: 'hidden' }}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Drop overlay */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            key="drop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'absolute', inset: 0, zIndex: 50,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
              background: 'rgba(99,102,241,0.05)',
              backdropFilter: 'blur(6px)',
              border: '2px dashed rgba(165,180,252,0.22)',
            }}
          >
            <p style={{ color: 'rgba(255,255,255,0.60)', fontSize: 14 }}>Drop files to attach</p>
          </motion.div>
        )}
      </AnimatePresence>

      <ChatHeader onNewChat={onNewChat} isMobile={isMobile} onOpenSidebar={onOpenSidebar} />

      {/* Content — no AnimatePresence opacity tricks, just conditional render */}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        {!hasStartedChat ? (
          <GreetingScreen onSend={onSend} />
        ) : (
          <MessagesArea messages={messages} />
        )}
      </div>

      {/* Quick action chips — only visible once chat has started */}
      <AnimatePresence>
        {hasStartedChat && (
          <motion.div
            key="chips"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            style={{
              display: 'flex', gap: 8, padding: '0 24px 10px',
              flexShrink: 0, flexWrap: 'wrap',
            }}
          >
            {QUICK_ACTIONS.map(action => (
              <button
                key={action.label}
                onClick={() => onSend(action.prompt, [])}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  fontSize: 12, fontWeight: 500,
                  color: 'rgba(255,255,255,0.52)',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.10)',
                  borderRadius: 20, padding: '6px 14px',
                  cursor: 'pointer',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, {
                  color: 'rgba(196,181,253,0.90)',
                  background: 'rgba(99,102,241,0.12)',
                  borderColor: 'rgba(99,102,241,0.30)',
                })}
                onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, {
                  color: 'rgba(255,255,255,0.52)',
                  background: 'rgba(255,255,255,0.04)',
                  borderColor: 'rgba(255,255,255,0.10)',
                })}
              >
                <span style={{ fontSize: 13 }}>{action.icon}</span>
                {action.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <InputBar
        onSend={onSend}
        externalFiles={pendingFiles}
        onExternalFilesConsumed={() => setPendingFiles([])}
      />
    </div>
  );
}
