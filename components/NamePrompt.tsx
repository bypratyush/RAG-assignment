'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

interface NamePromptProps {
  onSubmit: (name: string) => void;
}

export default function NamePrompt({ onSubmit }: NamePromptProps) {
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(9,8,15,0.72)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        style={{
          width: '100%', maxWidth: 380, padding: 32,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
          borderRadius: 20,
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.12)',
          backdropFilter: 'blur(32px)',
          WebkitBackdropFilter: 'blur(32px)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.10), 0 16px 48px rgba(0,0,0,0.40)',
        }}
      >
        {/* Orb */}
        <motion.div
          style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'radial-gradient(circle at 28% 26%, #c4b5fd, #6366f1 50%, #1e1b4b)',
            boxShadow: '0 0 40px rgba(99,102,241,0.55), 0 0 80px rgba(99,102,241,0.18)',
          }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 20, fontWeight: 600, color: 'rgba(255,255,255,0.94)', margin: 0, letterSpacing: '-0.02em' }}>
            Welcome to Aura
          </h2>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', marginTop: 8, marginBottom: 0, lineHeight: 1.6 }}>
            What should I call you?
          </p>
        </div>

        <input
          ref={inputRef}
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          placeholder="Your name"
          style={{
            width: '100%', padding: '12px 16px',
            fontSize: 14, color: 'rgba(255,255,255,0.92)',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.14)',
            borderRadius: 12, outline: 'none',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
          onFocus={e => e.currentTarget.style.borderColor = 'rgba(165,180,252,0.40)'}
          onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)'}
        />

        <button
          onClick={handleSubmit}
          disabled={!name.trim()}
          style={{
            width: '100%', padding: '11px 0',
            fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.92)',
            background: name.trim()
              ? 'linear-gradient(135deg, rgba(99,102,241,0.90) 0%, rgba(124,58,237,0.90) 100%)'
              : 'rgba(255,255,255,0.06)',
            border: name.trim() ? '1px solid rgba(139,92,246,0.40)' : '1px solid rgba(255,255,255,0.10)',
            borderRadius: 12, cursor: name.trim() ? 'pointer' : 'not-allowed',
            boxShadow: name.trim() ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 4px 16px rgba(99,102,241,0.30)' : 'none',
            opacity: name.trim() ? 1 : 0.5,
            transition: 'all 0.15s',
          }}
        >
          Continue
        </button>
      </motion.div>
    </motion.div>
  );
}
