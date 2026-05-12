'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { HistoryItem } from '@/types/chat';

interface SidebarProps {
  onNewChat: () => void;
  history: HistoryItem[];
  userName: string;
  isMobile: boolean;
  isOpen: boolean;
  onClose: () => void;
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

export default function Sidebar({ onNewChat, history, userName, isMobile, isOpen, onClose }: SidebarProps) {
  const [isDark, setIsDark] = useState(true);
  const initial = userName.trim().charAt(0).toUpperCase() || '?';

  // On mobile: hidden by default, slides in as overlay when isOpen
  if (isMobile && !isOpen) return null;

  const handleNewChatMobile = () => {
    onNewChat();
    onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isMobile && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 40,
            background: 'rgba(9,8,15,0.60)',
            backdropFilter: 'blur(4px)',
          }}
        />
      )}
    <div
      style={{
        width: isMobile ? '78%' : 256,
        maxWidth: 300,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        background: isMobile ? 'rgba(15,12,32,0.92)' : 'rgba(255,255,255,0.04)',
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
        borderRight: '1px solid rgba(255,255,255,0.09)',
        boxShadow: 'inset -1px 0 0 rgba(255,255,255,0.03)',
        overflow: 'hidden',
        position: isMobile ? 'fixed' : 'relative',
        top: 0, left: 0, zIndex: 50,
      }}
    >
      {/* Profile */}
      <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              boxShadow: '0 0 16px rgba(99,102,241,0.40)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'rgba(255,255,255,0.92)', fontSize: 13, fontWeight: 600,
              position: 'relative',
            }}
          >
            {initial}
            <span style={{
              position: 'absolute', bottom: 0, right: 0,
              width: 10, height: 10, borderRadius: '50%',
              background: '#34d399', border: '2px solid #09080f',
            }} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: 'rgba(255,255,255,0.88)', fontSize: 13, fontWeight: 500, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {userName}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, lineHeight: 1.3, marginTop: 2 }}>
              Personal workspace
            </div>
          </div>
        </div>
      </div>

      {/* Chat header */}
      <div style={{ padding: '16px 16px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <span style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: 500 }}>Chat</span>
        <button style={{ color: 'rgba(255,255,255,0.32)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
          <SearchIcon />
        </button>
      </div>

      {/* New Chat button */}
      <div style={{ padding: '0 12px', marginBottom: 20, flexShrink: 0 }}>
        <motion.button
          onClick={isMobile ? handleNewChatMobile : onNewChat}
          whileTap={{ scale: 0.97 }}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 8, fontSize: 13, fontWeight: 500, borderRadius: 12, padding: '10px 0',
            background: 'rgba(255,255,255,0.09)', border: '1px solid rgba(255,255,255,0.15)',
            color: 'rgba(255,255,255,0.80)', cursor: 'pointer',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.10)',
          }}
          onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { background: 'rgba(255,255,255,0.13)', color: 'rgba(255,255,255,0.95)' })}
          onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { background: 'rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.80)' })}
        >
          <span style={{ fontSize: 16, lineHeight: 1, fontWeight: 300 }}>+</span>
          <span>New Chat</span>
          <span style={{ color: '#a5b4fc', fontSize: 11 }}>✦</span>
        </motion.button>
      </div>

      {/* Saved label */}
      <div style={{ padding: '0 16px', marginBottom: 6, flexShrink: 0 }}>
        <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.28)', display: 'flex', alignItems: 'center', gap: 5 }}>
          <span>★</span> Saved
        </span>
      </div>

      {/* History list — scrollable */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px' }}>
        {history.map(item => (
          <button
            key={item.id}
            style={{
              width: '100%', textAlign: 'left', padding: '10px 10px', borderRadius: 10,
              display: 'flex', alignItems: 'center', gap: 10, background: 'none',
              border: 'none', cursor: 'pointer', marginBottom: 2,
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}
          >
            <span style={{
              width: 22, height: 22, borderRadius: 6, flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 600,
              background: item.color + '28', color: item.color,
            }}>
              {item.initial}
            </span>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.58)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
              {item.label}
            </span>
          </button>
        ))}
      </div>

      {/* Theme toggle */}
      <div style={{ padding: '14px 16px', borderTop: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
        <button
          onClick={() => setIsDark(v => !v)}
          style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.40)' }}
        >
          {/* Toggle pill */}
          <span style={{
            width: 32, height: 18, borderRadius: 9, display: 'flex', alignItems: 'center',
            padding: '0 3px', background: isDark ? 'rgba(99,102,241,0.50)' : 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(255,255,255,0.10)', position: 'relative', transition: 'background 0.2s',
          }}>
            <motion.span
              animate={{ x: isDark ? 14 : 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              style={{ width: 12, height: 12, borderRadius: '50%', background: 'white', display: 'block' }}
            />
          </span>
          <SunIcon />
          <span style={{ fontSize: 12, fontWeight: 500 }}>Dark mode</span>
        </button>
      </div>
    </div>
    </>
  );
}
