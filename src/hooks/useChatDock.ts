import { useContext } from 'react';
import { ChatDockContext } from '../contexts/chatDockContext';

export const useChatDock = () => {
  const context = useContext(ChatDockContext);
  if (!context) {
    throw new Error('useChatDock must be used within ChatDockProvider');
  }
  return context;
};
