import { createContext } from 'react';

export type DockTarget = { kind: 'trade'; tradeId: number } | { kind: 'dm'; userId: string };
export type DockWindow = DockTarget & { minimized: boolean };
export type DockTab = 'messages' | 'trades';

export interface ChatDockContextValue {
  /** Open chat windows (trade chats and direct messages), oldest first. */
  windows: DockWindow[];
  launcherOpen: boolean;
  tab: DockTab;
  /** Opens (or expands) a window; the oldest window is dropped once the dock is full. */
  openWindow: (target: DockTarget) => void;
  closeWindow: (target: DockTarget) => void;
  toggleMinimize: (target: DockTarget) => void;
  openLauncher: (tab?: DockTab) => void;
  closeLauncher: () => void;
  toggleLauncher: () => void;
  setTab: (tab: DockTab) => void;
}

export const ChatDockContext = createContext<ChatDockContextValue | undefined>(undefined);

export const isSameTarget = (a: DockTarget, b: DockTarget): boolean =>
  a.kind === 'trade' ? b.kind === 'trade' && a.tradeId === b.tradeId : b.kind === 'dm' && a.userId === b.userId;
