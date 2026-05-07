'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useTypewriter } from '@/hooks/useTypewriter';

function getTimeGreetings(): string[] {
  const h = new Date().getHours();
  if (h >= 5 && h < 8)   return ["Rise and grind, early bird", "You're up before the sun. Respect."];
  if (h >= 8 && h < 12)  return ["Morning, morning-person", "Coffee in hand? Let's go."];
  if (h >= 12 && h < 17) return ["Hey, afternoon warrior", "Peak hours. Let's make them count."];
  if (h >= 17 && h < 21) return ["Evening, golden-hour thinker", "The day's not done yet."];
  if (h >= 21)           return ["Night owl spotted", "Best ideas happen after dark."];
  return ["Burning the midnight oil?", "The quietest hours, the loudest thoughts."];
}

const secondLines = [
  "What would you like to get started with?",
  "What's on your mind?",
  "Let's build something today.",
  "What can I help you think through?",
  "Where shall we begin?",
];

interface GreetingProps {
  hasStartedChat: boolean;
}

export default function Greeting({ hasStartedChat }: GreetingProps) {
  const greetings = getTimeGreetings();
  const { text: greetText, isCursorVisible: greetCursor } = useTypewriter(greetings, 38, 2800);
  const { text: subText, isCursorVisible: subCursor } = useTypewriter(secondLines, 38, 3200);

  return (
    <AnimatePresence>
      {!hasStartedChat && (
        <motion.div
          key="greeting"
          className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none select-none"
          initial={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.15 }}
        >
          <div className="flex flex-col items-center" style={{ gap: '12px' }}>
            <p className="text-3xl font-light tracking-tight text-white/90 text-center px-8">
              {greetText}
              <span
                className="ml-[1px]"
                style={{ opacity: greetCursor ? 1 : 0, transition: 'opacity 0.1s' }}
              >
                |
              </span>
            </p>
            <p className="text-base text-white/50 text-center px-8">
              {subText}
              <span
                className="ml-[1px]"
                style={{ opacity: subCursor ? 1 : 0, transition: 'opacity 0.1s' }}
              >
                |
              </span>
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
