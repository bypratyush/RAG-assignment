'use client';

import { motion } from 'framer-motion';
import { AttachedFile } from '@/types/chat';
import { useIsMobile } from '@/hooks/useMediaQuery';

interface GreetingScreenProps {
  onSend: (content: string, files: AttachedFile[]) => void;
}

const quickTasks = [
  'Summarize this document',
  'Extract key findings',
  'List all action items',
];

const quickActions = [
  { label: 'Upload PDF', icon: '📄' },
  { label: 'Summarize', icon: '📝' },
  { label: 'Find key points', icon: '🎯' },
  { label: 'Compare sections', icon: '⚖️' },
];

const cardBase: React.CSSProperties = {
  borderRadius: 16,
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  backdropFilter: 'blur(32px)',
  WebkitBackdropFilter: 'blur(32px)',
};

export default function GreetingScreen({ onSend }: GreetingScreenProps) {
  const isMobile = useIsMobile();
  return (
    <div style={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: isMobile ? '24px 16px' : '32px 40px',
      overflowY: 'auto',
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: isMobile ? 22 : 28, width: '100%', maxWidth: 640 }}>

        {/* Orb */}
        <motion.div
          style={{
            width: isMobile ? 60 : 76, height: isMobile ? 60 : 76, borderRadius: '50%', flexShrink: 0,
            background: 'radial-gradient(circle at 28% 26%, #c4b5fd, #6366f1 50%, #1e1b4b)',
            boxShadow: '0 0 56px rgba(99,102,241,0.55), 0 0 120px rgba(99,102,241,0.18)',
          }}
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Greeting text */}
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: isMobile ? 22 : 28, fontWeight: 600, color: 'rgba(255,255,255,0.94)', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.2 }}>
            Hi, there 👋
          </h2>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.48)', marginTop: 8, lineHeight: 1.6, marginBottom: 0 }}>
            Upload a document and I&apos;ll answer any question grounded in its content.
          </p>
        </div>

        {/* Cards — 3 columns on desktop, 1 column on mobile */}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 12, width: '100%' }}>

          {/* Card 1 — dark glass */}
          <div style={{
            ...cardBase,
            background: 'rgba(10,9,28,0.70)',
            border: '1px solid rgba(255,255,255,0.11)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.09), 0 8px 32px rgba(0,0,0,0.40)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.78)' }}>Document Agent</span>
              <span style={{
                fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 6,
                background: 'rgba(99,102,241,0.22)', border: '1px solid rgba(99,102,241,0.30)', color: '#c4b5fd',
              }}>RAG</span>
            </div>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.48)', lineHeight: 1.6, margin: 0 }}>
              Upload any PDF or text file. I&apos;ll index it and answer questions using only its contents.
            </p>
          </div>

          {/* Card 2 — tasks */}
          <div style={{
            ...cardBase,
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 8px 32px rgba(0,0,0,0.24)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.78)' }}>Quick Tasks</span>
              <button style={{ fontSize: 11, color: '#a5b4fc', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}>
                View All
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {quickTasks.map(task => (
                <button
                  key={task}
                  onClick={() => onSend(task, [])}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left',
                    fontSize: 12, color: 'rgba(255,255,255,0.55)', background: 'none',
                    border: 'none', cursor: 'pointer', padding: 0,
                  }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.85)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.55)'}
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.4 }}>
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                  {task}
                </button>
              ))}
            </div>
          </div>

          {/* Card 3 — suggested prompt */}
          <button
            onClick={() => onSend('What are the key benefits described in this document that I should highlight?', [])}
            style={{
              ...cardBase,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 8px 32px rgba(0,0,0,0.24)',
              cursor: 'pointer', textAlign: 'left', gap: 10,
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.22)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)'}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', lineHeight: 1.6, margin: 0 }}>
                &ldquo;What are the key benefits described in this document that I should highlight?&rdquo;
              </p>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
                <path d="M7 17L17 7M7 7h10v10" />
              </svg>
            </div>
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.28)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Suggested prompt
            </span>
          </button>
        </div>

        {/* Quick action pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {quickActions.map(action => (
            <button
              key={action.label}
              onClick={() => action.label !== 'Upload PDF' ? onSend(action.label, []) : undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.55)',
                background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.11)',
                borderRadius: 12, padding: '8px 14px', cursor: 'pointer',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
              }}
              onMouseEnter={e => {
                Object.assign((e.currentTarget as HTMLElement).style, {
                  background: 'rgba(255,255,255,0.09)',
                  color: 'rgba(255,255,255,0.82)',
                  borderColor: 'rgba(255,255,255,0.18)',
                });
              }}
              onMouseLeave={e => {
                Object.assign((e.currentTarget as HTMLElement).style, {
                  background: 'rgba(255,255,255,0.05)',
                  color: 'rgba(255,255,255,0.55)',
                  borderColor: 'rgba(255,255,255,0.11)',
                });
              }}
            >
              <span>{action.icon}</span>
              {action.label}
            </button>
          ))}
        </div>

      </div>
    </div>
  );
}
