export type MessageRole = 'user' | 'ai';

export interface AttachedFile {
  name: string;
  size: number;
  type: string;
  file?: File;
  pastedContent?: string; // set when this attachment represents pasted text, not a file
}

export interface CragMeta {
  relevant_count: number;
  partial_count: number;
  irrelevant_count: number;
  rewritten_query: string | null;
  web_search_used: boolean;
  source: 'document' | 'web' | 'none';
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  files?: AttachedFile[];
  status?: 'reading' | 'thinking' | 'refining' | 'web_search';
  crag?: CragMeta;
}

export interface HistoryItem {
  id: string;
  label: string;
  color: string;
  initial: string;
}
