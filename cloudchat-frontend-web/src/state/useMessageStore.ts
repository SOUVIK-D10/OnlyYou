import { create } from 'zustand';
import type { MessageDTO } from '../dtos/message.dto';
import { chatApi } from '../hooks/chatApi';

interface MessageState {
  messagesByThread: Record<number, MessageDTO[]>;
  sessionVersion: number;
  setMessages: (threadId: number, messages: MessageDTO[]) => void;
  addMessage: (threadId: number, message: MessageDTO) => void;
  updateMessage: (threadId: number, updatedMessage: MessageDTO) => void;
  removeMessage: (threadId: number, messageId: number) => void;
  togglePinMessage: (threadId: number, messageId: number) => void;
  markMessagesRead: (threadId: number, messageIds: number[]) => void;
  loadThreadHistory: (threadId: number | null) => Promise<void>;
  reset: () => void;
}

export const useMessageStore = create<MessageState>((set, get) => ({
  messagesByThread: {},
  sessionVersion: 0,

  setMessages: (threadId, messages) =>
    set((state) => ({
      messagesByThread: { ...state.messagesByThread, [threadId]: messages },
    })),

  addMessage: (threadId, message) => {
    const current = get().messagesByThread[threadId] || [];
    const exists = current.some((m) => m.id === message.id);

    if (exists) {
      get().updateMessage(threadId, message);
      return;
    }

    set((state) => ({
      messagesByThread: {
        ...state.messagesByThread,
        [threadId]: [...(state.messagesByThread[threadId] || []), message],
      },
    }));
  },

  // Overrides content and sets isEdited: true when an edit arrives
  updateMessage: (threadId, updatedMessage) =>
    set((state) => {
      const current = state.messagesByThread[threadId] || [];
      const newMessages = current.map((m) =>
        m.id === updatedMessage.id
          ? { ...m, ...updatedMessage, isEdited: updatedMessage.isEdited }
          : m
      );
      return {
        messagesByThread: {
          ...state.messagesByThread,
          [threadId]: newMessages,
        },
      };
    }),

  removeMessage: (threadId, messageId) =>
    set((state) => {
      const current = state.messagesByThread[threadId] || [];
      return {
        messagesByThread: {
          ...state.messagesByThread,
          [threadId]: current.filter((m) => m.id !== messageId),
        },
      };
    }),

  togglePinMessage: (threadId, messageId) =>
    set((state) => {
      const current = state.messagesByThread[threadId] || [];
      const newMessages = current.map((m) =>
        m.id === messageId ? { ...m, isPinned: !m.isPinned } : m
      );
      return {
        messagesByThread: {
          ...state.messagesByThread,
          [threadId]: newMessages,
        },
      };
    }),

  markMessagesRead: (threadId, messageIds) =>
    set((state) => {
      if (messageIds.length === 0) return state;

      const current = state.messagesByThread[threadId];
      if (!current || current.length === 0) return state;

      const targetIds = new Set(messageIds);
      let changed = false;

      const updatedMessages = current.map((m) => {
        if (!targetIds.has(m.id) || m.isRead) {
          return m;
        }
        changed = true;
        return { ...m, isRead: true };
      });

      if (!changed) return state;

      return {
        messagesByThread: {
          ...state.messagesByThread,
          [threadId]: updatedMessages,
        },
      };
    }),

  loadThreadHistory: async (threadId: number | null) => {
    if (threadId === null) return;
    const requestVersion = get().sessionVersion;

    try {
      const heavyDTO = await chatApi.getChatById(threadId);
      // Discard response if user logged out or switched accounts mid-request
      if (get().sessionVersion !== requestVersion) return;
      get().setMessages(threadId, heavyDTO.messages || []);
    } catch (error) {
      if (get().sessionVersion !== requestVersion) return;
      console.error(`Failed to load history for thread ${threadId}:`, error);
    }
  },

  reset: () =>
    set((state) => ({
      messagesByThread: {},
      sessionVersion: state.sessionVersion + 1,
    })),
}));