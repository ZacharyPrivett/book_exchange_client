import { createContext } from 'react';
import type { Conversation, DirectMessage } from '../types/messages';
import type { ConnectionStatus } from './tradeChatContext';

export interface PartnerInfo {
  displayName: string;
  /** Null until the partner's profile has loaded. */
  canMessage: boolean | null;
  error: string;
}

export interface MessageChatContextValue {
  /** One entry per other user, newest first. */
  conversations: Conversation[];
  conversationsError: string;
  threads: Record<string, DirectMessage[]>;
  /** Users whose history failed to load. */
  historyFailed: Record<string, boolean>;
  partners: Record<string, PartnerInfo>;
  unread: Record<string, number>;
  totalUnread: number;
  connectionStatus: ConnectionStatus;
  /** Opens (or expands) the chat window for a user, loading the conversation as needed. */
  openConversation: (otherUserId: string) => void;
  closeConversation: (otherUserId: string) => void;
  toggleMinimize: (otherUserId: string) => void;
  sendMessage: (otherUserId: string, body: string) => Promise<void>;
}

export const MessageChatContext = createContext<MessageChatContextValue | undefined>(undefined);
