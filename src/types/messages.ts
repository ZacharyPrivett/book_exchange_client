// Matches BookExchange.Api.Messages.Dtos.DirectMessageDto
export interface DirectMessage {
  id: number;
  senderId: string;
  recipientId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

// Matches BookExchange.Api.Messages.Dtos.ConversationDto. One entry per other user, newest first.
export interface Conversation {
  otherUserId: string;
  displayName: string;
  avatarUrl: string | null;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}
