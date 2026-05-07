'use client';

import { useState, useEffect, useRef } from 'react';

interface UseTypewriterReturn {
  text: string;
  isDone: boolean;
  isCursorVisible: boolean;
}

export function useTypewriter(
  strings: string[],
  charDelay = 38,
  pauseAfterComplete = 2800
): UseTypewriterReturn {
  const [displayText, setDisplayText] = useState('');
  const [isDone, setIsDone] = useState(false);
  const [isCursorVisible, setIsCursorVisible] = useState(true);
  const [isPausing, setIsPausing] = useState(false);

  const stringIndexRef = useRef(0);
  const charIndexRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cursorIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    cursorIntervalRef.current = setInterval(() => {
      setIsCursorVisible(v => !v);
    }, 530);
    return () => {
      if (cursorIntervalRef.current) clearInterval(cursorIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    const currentString = strings[stringIndexRef.current % strings.length];

    const typeNext = () => {
      if (charIndexRef.current < currentString.length) {
        setDisplayText(currentString.slice(0, charIndexRef.current + 1));
        charIndexRef.current += 1;
        timeoutRef.current = setTimeout(typeNext, charDelay);
      } else {
        // Typing complete — freeze cursor during pause
        setIsPausing(true);
        setIsCursorVisible(true);
        if (cursorIntervalRef.current) clearInterval(cursorIntervalRef.current);

        timeoutRef.current = setTimeout(() => {
          setIsPausing(false);
          // Resume cursor blinking
          cursorIntervalRef.current = setInterval(() => {
            setIsCursorVisible(v => !v);
          }, 530);
          // Move to next string
          stringIndexRef.current += 1;
          charIndexRef.current = 0;
          setDisplayText('');
          timeoutRef.current = setTimeout(typeNext, charDelay);
        }, pauseAfterComplete);
      }
    };

    timeoutRef.current = setTimeout(typeNext, charDelay);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { text: displayText, isDone, isCursorVisible };
}
