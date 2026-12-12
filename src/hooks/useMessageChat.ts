import { useContext } from 'react';
import { MessageChatContext } from '../contexts/messageChatContext';

export const useMessageChat = () => {
  const context = useContext(MessageChatContext);
  if (!context) {
    throw new Error('useMessageChat must be used within MessageChatProvider');
  }
  return context;
};
