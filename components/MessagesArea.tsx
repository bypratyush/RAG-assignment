'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message } from '@/types/chat';
import { useIsMobile } from '@/hooks/useMediaQuery';

interface MessagesAreaProps {
  messages: Message[];
}

const STATUS_LABELS: Record<NonNullable<Message['status']>, string> = {
  reading: 'Reading document',
  thinking: 'Analyzing',
  refining: 'Refining search',
  web_search: 'Searching the web',
};

function StatusPill({ status }: { status: NonNullable<Message['status']> }) {
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 10,
      padding: '10px 16px', borderRadius: 999,
      background: 'rgba(99,102,241,0.10)',
      border: '1px solid rgba(99,102,241,0.22)',
    }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {[0, 1, 2].map(i => (
          <motion.span
            key={i}
            style={{ width: 5, height: 5, borderRadius: '50%', background: '#c4b5fd', display: 'block' }}
            animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
          />
        ))}
      </span>
      <motion.span
        key={status}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ fontSize: 13, color: 'rgba(196,181,253,0.92)', fontWeight: 500 }}
      >
        {STATUS_LABELS[status]}
      </motion.span>
    </div>
  );
}


function UserMessage({ message }: { message: Message }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}
    >
      {message.files && message.files.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end', maxWidth: '72%' }}>
          {message.files.map((f, i) => (
            <span
              key={i}
              style={{
                fontSize: 11, color: 'rgba(255,255,255,0.50)', borderRadius: 8, padding: '4px 8px',
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.10)',
              }}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
              </svg>
              {f.name.length > 22 ? f.name.slice(0, 22) + '…' : f.name}
            </span>
          ))}
        </div>
      )}
      <div style={{
        maxWidth: '72%', borderRadius: '16px 16px 4px 16px', padding: '10px 16px',
        fontSize: 14, color: 'rgba(255,255,255,0.88)', lineHeight: 1.6,
        background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.10)',
      }}>
        {message.content}
      </div>
    </motion.div>
  );
}

function AiMessage({ message }: { message: Message }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}
    >
      {/* Orb avatar */}
      <div style={{
        width: 32, height: 32, borderRadius: '50%', flexShrink: 0, marginTop: 4,
        background: 'radial-gradient(circle at 32% 28%, #c4b5fd 0%, #6366f1 45%, #1e1b4b 100%)',
        boxShadow: '0 0 14px rgba(99,102,241,0.50), 0 0 32px rgba(99,102,241,0.18)',
      }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 0 }}>
      {message.status ? (
        <StatusPill status={message.status} />
      ) : (
      <div style={{
        maxWidth: '100%',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.09)',
        borderRadius: 16,
        padding: '16px 20px',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
      }}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <div style={{ fontSize: 16, fontWeight: 700, color: 'rgba(255,255,255,0.92)', marginBottom: 12, marginTop: 4, letterSpacing: '-0.01em' }}>{children}</div>
            ),
            h2: ({ children }) => (
              <div style={{ fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.88)', marginBottom: 10, marginTop: 16, letterSpacing: '-0.01em' }}>{children}</div>
            ),
            h3: ({ children }) => (
              <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(196,181,253,0.90)', marginBottom: 8, marginTop: 14 }}>{children}</div>
            ),
            p: ({ children }) => (
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', lineHeight: 1.7, margin: '0 0 10px 0' }}>{children}</p>
            ),
            strong: ({ children }) => (
              <strong style={{ color: 'rgba(255,255,255,0.88)', fontWeight: 600 }}>{children}</strong>
            ),
            ul: ({ children }) => (
              <ul style={{ margin: '8px 0', paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</ul>
            ),
            ol: ({ children }) => (
              <ol style={{ margin: '8px 0', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</ol>
            ),
            li: ({ children }) => (
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 14, color: 'rgba(255,255,255,0.68)', lineHeight: 1.6 }}>
                <span style={{ color: '#a5b4fc', fontSize: 16, lineHeight: 1.4, flexShrink: 0 }}>›</span>
                <span>{children}</span>
              </li>
            ),
            code: ({ children }) => (
              <code style={{
                fontSize: 12, fontFamily: 'monospace', color: '#c4b5fd',
                background: 'rgba(99,102,241,0.15)', borderRadius: 4, padding: '2px 6px',
              }}>{children}</code>
            ),
            blockquote: ({ children }) => (
              <div style={{
                borderLeft: '3px solid rgba(165,180,252,0.40)', paddingLeft: 12, margin: '10px 0',
                color: 'rgba(255,255,255,0.50)', fontStyle: 'italic',
              }}>{children}</div>
            ),
            hr: () => (
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', margin: '12px 0' }} />
            ),
          }}
        >
          {message.content}
        </ReactMarkdown>
      </div>
      )}
      {message.crag && !message.status && <CragStrip meta={message.crag} />}
      </div>
    </motion.div>
  );
}

function CragStrip({ meta }: { meta: NonNullable<Message['crag']> }) {
  const total = meta.relevant_count + meta.partial_count + meta.irrelevant_count;
  if (total === 0 && !meta.web_search_used && !meta.rewritten_query) return null;

  const chip = (label: string, value: string | number, color: string, bg: string) => (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      fontSize: 10, fontWeight: 500, color,
      background: bg, padding: '3px 8px', borderRadius: 999,
      border: `1px solid ${bg.replace(/[\d.]+\)$/, '0.30)')}`,
    }}>
      <span style={{ opacity: 0.7 }}>{label}</span>
      <span>{value}</span>
    </span>
  );

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, paddingLeft: 4 }}>
      {meta.web_search_used && chip('🌐', 'web search', 'rgba(165,180,252,0.95)', 'rgba(99,102,241,0.16)')}
      {meta.rewritten_query && chip('↻', 'query refined', 'rgba(196,181,253,0.95)', 'rgba(139,92,246,0.14)')}
      {meta.source === 'document' && total > 0 && (
        <>
          {meta.relevant_count > 0 && chip('●', `${meta.relevant_count} relevant`, 'rgba(110,231,183,0.95)', 'rgba(16,185,129,0.13)')}
          {meta.partial_count > 0 && chip('●', `${meta.partial_count} partial`, 'rgba(252,211,77,0.95)', 'rgba(245,158,11,0.13)')}
          {meta.irrelevant_count > 0 && chip('●', `${meta.irrelevant_count} skipped`, 'rgba(255,255,255,0.45)', 'rgba(255,255,255,0.04)')}
        </>
      )}
    </div>
  );
}

export default function MessagesArea({ messages }: MessagesAreaProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: isMobile ? '16px 14px' : '24px 32px', display: 'flex', flexDirection: 'column', gap: isMobile ? 16 : 20 }}>
      <AnimatePresence initial={false}>
        {messages.map(msg =>
          msg.role === 'user' ? (
            <UserMessage key={msg.id} message={msg} />
          ) : (
            <AiMessage key={msg.id} message={msg} />
          )
        )}
      </AnimatePresence>
      <div ref={bottomRef} />
    </div>
  );
}
