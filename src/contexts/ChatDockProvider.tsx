import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { ChatDockContext, isSameTarget } from './chatDockContext';
import type { ChatDockContextValue, DockTab, DockTarget, DockWindow } from './chatDockContext';

const MAX_WINDOWS = 3;

export const ChatDockProvider = ({ children }: { children: ReactNode }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? (user?.userId ?? null) : null;

  const [windows, setWindows] = useState<DockWindow[]>([]);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [tab, setTab] = useState<DockTab>('messages');

  useEffect(
    () => () => {
      setWindows([]);
      setLauncherOpen(false);
      setTab('messages');
    },
    [userId],
  );

  const openWindow = useCallback((target: DockTarget) => {
    setWindows((prev) => {
      if (prev.some((w) => isSameTarget(w, target))) {
        return prev.map((w) => (isSameTarget(w, target) ? { ...w, minimized: false } : w));
      }
      return [...prev, { ...target, minimized: false }].slice(-MAX_WINDOWS);
    });
  }, []);

  const closeWindow = useCallback((target: DockTarget) => {
    setWindows((prev) => prev.filter((w) => !isSameTarget(w, target)));
  }, []);

  const toggleMinimize = useCallback((target: DockTarget) => {
    setWindows((prev) => prev.map((w) => (isSameTarget(w, target) ? { ...w, minimized: !w.minimized } : w)));
  }, []);

  const openLauncher = useCallback((nextTab?: DockTab) => {
    if (nextTab) setTab(nextTab);
    setLauncherOpen(true);
  }, []);
  const closeLauncher = useCallback(() => setLauncherOpen(false), []);
  const toggleLauncher = useCallback(() => setLauncherOpen((open) => !open), []);

  const value = useMemo<ChatDockContextValue>(
    () => ({
      windows,
      launcherOpen,
      tab,
      openWindow,
      closeWindow,
      toggleMinimize,
      openLauncher,
      closeLauncher,
      toggleLauncher,
      setTab,
    }),
    [windows, launcherOpen, tab, openWindow, closeWindow, toggleMinimize, openLauncher, closeLauncher, toggleLauncher],
  );

  return <ChatDockContext.Provider value={value}>{children}</ChatDockContext.Provider>;
};
