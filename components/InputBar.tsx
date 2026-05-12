'use client';

import { useRef, useState, useCallback, KeyboardEvent, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AttachedFile } from '@/types/chat';
import { useSpeechInput } from '@/hooks/useSpeechInput';
import { useIsMobile } from '@/hooks/useMediaQuery';

interface InputBarProps {
  onSend: (content: string, files: AttachedFile[]) => void;
  externalFiles?: AttachedFile[];
  onExternalFilesConsumed?: () => void;
}

function Waveform() {
  const heights = [7, 12, 8, 14, 9, 12, 7];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginRight: 4 }}>
      {heights.map((h, i) => (
        <motion.span
          key={i}
          style={{ width: 2, height: h, borderRadius: 9999, background: 'rgba(248,113,113,0.80)', display: 'block' }}
          animate={{ height: [h * 0.5, h, h * 0.6, h, h * 0.5] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.09, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

const pillStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.07)',
  border: '1px solid rgba(255,255,255,0.13)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.09)',
};

export default function InputBar({ onSend, externalFiles, onExternalFilesConsumed }: InputBarProps) {
  const isMobile = useIsMobile();
  const [text, setText] = useState('');
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState('All sources');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (externalFiles && externalFiles.length > 0) {
      setFiles(prev => [...prev, ...externalFiles]);
      onExternalFilesConsumed?.();
    }
  }, [externalFiles, onExternalFilesConsumed]);

  const handleTranscript = useCallback((t: string) => {
    setText(prev => prev ? prev + ' ' + t : t);
    adjustHeight();
  }, []);

  const { isRecording, toggle: toggleMic } = useSpeechInput(handleTranscript);

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed && files.length === 0) return;
    onSend(trimmed, files);
    setText('');
    setFiles([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (pasted.length <= 50) return; // short pastes go into the textarea normally
    e.preventDefault();
    const lineCount = pasted.split('\n').length;
    const attachment: AttachedFile = {
      name: `Pasted text (${lineCount} line${lineCount > 1 ? 's' : ''})`,
      size: pasted.length,
      type: 'text/plain',
      pastedContent: pasted,
    };
    setFiles(prev => [...prev, attachment]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []).map(f => ({ name: f.name, size: f.size, type: f.type, file: f }));
    setFiles(prev => [...prev, ...selected]);
    e.target.value = '';
  };

  const removeFile = (i: number) => setFiles(prev => prev.filter((_, idx) => idx !== i));
  const canSend = text.trim().length > 0 || files.length > 0;
  const sources = ['All sources', 'Uploaded PDF', 'Text files', 'URLs'];

  return (
    <div style={{ padding: isMobile ? '10px 12px 14px' : '12px 24px 20px', flexShrink: 0, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
      {/* Glass input container */}
      <div
        style={{
          borderRadius: 16,
          background: 'rgba(255,255,255,0.07)',
          border: '1px solid rgba(255,255,255,0.14)',
          backdropFilter: 'blur(32px)',
          WebkitBackdropFilter: 'blur(32px)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 8px 32px rgba(0,0,0,0.24)',
        }}
      >
        {/* File pills */}
        <AnimatePresence>
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '12px 16px 0' }}
            >
              {files.map((f, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, fontSize: 11,
                    color: f.pastedContent ? 'rgba(196,181,253,0.90)' : 'rgba(255,255,255,0.65)',
                    borderRadius: 8, padding: '4px 10px',
                    background: f.pastedContent ? 'rgba(99,102,241,0.14)' : 'rgba(255,255,255,0.09)',
                    border: f.pastedContent ? '1px solid rgba(99,102,241,0.28)' : '1px solid rgba(255,255,255,0.13)',
                  }}
                >
                  {f.pastedContent ? (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                    </svg>
                  ) : (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                    </svg>
                  )}
                  <span>{f.name}</span>
                  <button onClick={() => removeFile(i)} style={{ color: 'rgba(255,255,255,0.40)', background: 'none', border: 'none', cursor: 'pointer', marginLeft: 2 }}>×</button>
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Textarea */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px 4px' }}>
          <AnimatePresence>
            {isRecording && (
              <motion.div initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }} exit={{ opacity: 0, width: 0 }}>
                <Waveform />
              </motion.div>
            )}
          </AnimatePresence>
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => { setText(e.target.value); adjustHeight(); }}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={isRecording ? 'Listening…' : 'Ask me anything…'}
            rows={1}
            style={{
              flex: 1, background: 'transparent', fontSize: 14, color: 'rgba(255,255,255,0.88)',
              resize: 'none', outline: 'none', lineHeight: '24px', border: 'none',
              minHeight: '24px', maxHeight: '120px', overflowY: 'auto',
            }}
          />
        </div>

        {/* Bottom action row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 12px 12px' }}>
          {/* Source selector */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setSourceOpen(v => !v)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500,
                color: 'rgba(255,255,255,0.58)', borderRadius: 12, padding: '6px 12px', cursor: 'pointer',
                ...pillStyle,
              }}
            >
              <span>{selectedSource}</span>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <AnimatePresence>
              {sourceOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: 'absolute', bottom: '100%', marginBottom: 8, left: 0,
                    borderRadius: 12, overflow: 'hidden', zIndex: 20,
                    background: 'rgba(14,13,30,0.96)',
                    border: '1px solid rgba(255,255,255,0.13)',
                    backdropFilter: 'blur(32px)',
                    minWidth: '148px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.40)',
                  }}
                >
                  {sources.map(s => (
                    <button
                      key={s}
                      onClick={() => { setSelectedSource(s); setSourceOpen(false); }}
                      style={{
                        width: '100%', textAlign: 'left', padding: '10px 14px', fontSize: 12, fontWeight: 500,
                        cursor: 'pointer', border: 'none', background: 'transparent',
                        color: s === selectedSource ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.48)',
                      }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                    >
                      {s}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Attach + Voice + Send */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500,
                color: 'rgba(255,255,255,0.55)', borderRadius: 12, padding: '6px 12px', cursor: 'pointer',
                ...pillStyle,
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
              <span>Attach</span>
            </button>
            <input ref={fileInputRef} type="file" multiple accept=".pdf,.txt,.png,.jpg,.jpeg,.webp,.gif,image/*" style={{ display: 'none' }} onChange={handleFileChange} />

            <div style={{ position: 'relative' }}>
              {isRecording && (
                <motion.span
                  style={{ position: 'absolute', inset: 0, borderRadius: 12, border: '1px solid rgba(248,113,113,0.50)' }}
                  animate={{ scale: [1, 1.35, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                />
              )}
              <button
                onClick={toggleMic}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500,
                  borderRadius: 12, padding: '6px 12px', cursor: 'pointer',
                  color: isRecording ? 'rgba(248,113,113,0.92)' : 'rgba(255,255,255,0.55)',
                  background: isRecording ? 'rgba(248,113,113,0.10)' : 'rgba(255,255,255,0.07)',
                  border: isRecording ? '1px solid rgba(248,113,113,0.25)' : '1px solid rgba(255,255,255,0.13)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.09)',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
                </svg>
                <span>{isRecording ? 'Stop' : 'Voice'}</span>
              </button>
            </div>

            <motion.button
              onClick={handleSend}
              disabled={!canSend}
              whileTap={canSend ? { scale: 0.93 } : {}}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600,
                borderRadius: 12, padding: '6px 14px',
                background: canSend
                  ? 'linear-gradient(135deg, rgba(99,102,241,0.88) 0%, rgba(124,58,237,0.88) 100%)'
                  : 'rgba(255,255,255,0.07)',
                color: canSend ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.25)',
                cursor: canSend ? 'pointer' : 'not-allowed',
                border: canSend ? '1px solid rgba(139,92,246,0.38)' : '1px solid rgba(255,255,255,0.08)',
                boxShadow: canSend ? 'inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(99,102,241,0.28)' : 'none',
              }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" />
              </svg>
              <span>Send</span>
            </motion.button>
          </div>
        </div>
      </div>

      <p style={{ textAlign: 'center', fontSize: 10, color: 'rgba(255,255,255,0.25)', marginTop: 10, marginBottom: 0 }}>
        Aura may make mistakes. Answers are grounded in your uploaded document.
      </p>
    </div>
  );
}
