import { useContext } from 'react';
import { TradeChatContext } from '../contexts/tradeChatContext';

export const useTradeChat = () => {
  const context = useContext(TradeChatContext);
  if (!context) {
    throw new Error('useTradeChat must be used within TradeChatProvider');
  }
  return context;
};
