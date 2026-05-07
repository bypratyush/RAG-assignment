'use client';

import { useState, useRef, useCallback } from 'react';

interface UseSpeechInputReturn {
  isRecording: boolean;
  transcript: string;
  toggle: () => void;
  isSupported: boolean;
}

export function useSpeechInput(onTranscript?: (text: string) => void): UseSpeechInputReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const toggle = useCallback(() => {
    if (!isSupported) {
      setIsRecording(v => !v);
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (e: any) => {
      const text = Array.from(e.results)
        .map((r: any) => r[0].transcript)
        .join('');
      setTranscript(text);
      if (e.results[0].isFinal) {
        onTranscript?.(text);
        setTranscript('');
      }
    };

    recognition.onend = () => setIsRecording(false);
    recognition.onerror = () => setIsRecording(false);

    recognition.start();
    recognitionRef.current = recognition;
    setIsRecording(true);
  }, [isRecording, isSupported, onTranscript]);

  return { isRecording, transcript, toggle, isSupported };
}
