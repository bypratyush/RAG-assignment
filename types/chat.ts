export type MessageRole = 'user' | 'ai';

export interface AttachedFile {
  name: string;
  size: number;
  type: string;
  file?: File;
  pastedContent?: string; // set when this attachment represents pasted text, not a file
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  files?: AttachedFile[];
}

export interface HistoryItem {
  id: string;
  label: string;
  color: string;
  initial: string;
}
