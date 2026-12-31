import React, { useCallback, useEffect, useRef, useState } from 'react';
import VerticalRail from '../components/VerticalRail';
import MessageStream from '../components/MessageStream';
import ChatFooter from '../components/ChatFooter';
import { useAuthStore } from '../state/useAuthStore';
import { useSettingsStore } from '../state/useSettingsStore';
import { useThreadStore } from '../state/useThreadStore';
import { useMessageStore } from '../state/useMessageStore';
import { chatApi } from '../hooks/chatApi';
import { onAccessTokenRefreshed, startAutoTokenRefresh, stopAutoTokenRefresh } from '../hooks/api';
import { wsService } from '../hooks/websocketService';
import type { MessageDTO } from '../dtos/message.dto';
import EditMessageModal from '../components/EditMessageModal';

const Dashboard: React.FC = () => {
  const { username, user, token, isAuthenticated } = useAuthStore();
  const { isClassicLayout } = useSettingsStore();
  const { activeThreadId, setActiveThreadId, fetchThreads, threads } = useThreadStore();
  const { messagesByThread, loadThreadHistory } = useMessageStore();
  const updateMessage = useMessageStore((s) => s.updateMessage);

  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState<MessageDTO | null>(null);

  const selectionSeqRef = useRef(0);

  // Connect WebSocket, load threads once, and start 10-minute proactive refresh.
  useEffect(() => {
    if (!isAuthenticated || !token) {
      stopAutoTokenRefresh();
      wsService.disconnect();
      return;
    }

    wsService.connect();
    void fetchThreads();
    const stopRefresh = startAutoTokenRefresh();
    const unsubscribeRefresh = onAccessTokenRefreshed(() => {
      wsService.disconnect();
      wsService.connect();
      if (activeThreadId) {
        wsService.subscribeToThread(activeThreadId);
      }
      if (useAuthStore.getState().username) {
        wsService.subscribeForNewThreads();
      }
    });

    return () => {
      unsubscribeRefresh();
      stopRefresh();
      wsService.disconnect();
    };
  }, [isAuthenticated, token, fetchThreads]);

  useEffect(() => {
    if (activeThreadId) {
      wsService.subscribeToThread(activeThreadId);
    }
  }, [activeThreadId, username]);

  const handleOpenEditModal = (message: MessageDTO) => {
    setEditingMessage(message);
  };

  const handleSaveEditedMessage = async (updatedMessage: MessageDTO) => {
    const targetThreadId = updatedMessage.threadId ?? activeThreadId;
    if (!targetThreadId) return;

    updateMessage(targetThreadId, { ...updatedMessage, isEdited: true });

    try {
      await chatApi.editMessage(
        {
          threadId: targetThreadId,
          content: updatedMessage.content,
        },
        updatedMessage.id
      );
    } catch (error) {
      console.error('Failed to edit message:', error);
    }
  };

  const handleSelectThread = useCallback(
    async (threadId: number) => {
      const seq = ++selectionSeqRef.current;
      setActiveThreadId(threadId);
      setIsLoadingMessages(true);
      try {
        await loadThreadHistory(threadId);
      } finally {
        if (selectionSeqRef.current === seq) {
          setIsLoadingMessages(false);
        }
      }
    },
    [setActiveThreadId, loadThreadHistory]
  );

  useEffect(() => {
    if (activeThreadId) {
      void handleSelectThread(activeThreadId);
    }
  }, [activeThreadId, handleSelectThread]);

  const handleSendMessage = async (text: string) => {
    if (!activeThreadId) return;

    try {
      await chatApi.sendMessage({
        threadId: activeThreadId,
        content: text,
      });
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const currentMessages = (activeThreadId && messagesByThread[activeThreadId]) || [];

  const activeThread = threads.find((t) => t.id === activeThreadId);
  const activeThreadName = activeThread
    ? activeThread.name
    : activeThreadId
      ? `Thread #${activeThreadId}`
      : 'Select a conversation';

  return (
    <div className="h-dvh w-full flex overflow-hidden bg-gray-950 relative">
      {isClassicLayout && (
        <VerticalRail
          activeThreadId={activeThreadId}
          onSelectThread={handleSelectThread}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/20 via-gray-950 to-purple-950/10 -z-10" />

      <main className="flex-1 h-full flex flex-col relative overflow-hidden">
        <header className="h-16 min-w-0 border-b border-white/10 bg-white/5 backdrop-blur-md flex items-center px-3 sm:px-4 md:px-6 justify-between gap-3 z-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition"
              aria-label="Open Navigation"
            >
              ☰
            </button>
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <h2 className="min-w-0 truncate text-white font-semibold text-sm tracking-wide">
              {activeThreadName}
            </h2>
          </div>
          <div className="hidden sm:block shrink-0 px-3 py-1 rounded-full bg-white/10 text-xs text-gray-300 backdrop-blur-sm border border-white/10">
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </header>

        <MessageStream
          messages={currentMessages}
          isLoading={isLoadingMessages}
          isClassic={isClassicLayout}
          currentUsername={username || user?.username}
          handleEdit={handleOpenEditModal}
        />

        {editingMessage !== null ? (
          <EditMessageModal
            message={editingMessage}
            onClose={() => setEditingMessage(null)}
            onSave={handleSaveEditedMessage}
          />
        ) : (
          <ChatFooter onSendMessage={handleSendMessage} />
        )}
      </main>

      {!isClassicLayout && (
        <VerticalRail
          activeThreadId={activeThreadId}
          onSelectThread={handleSelectThread}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Dashboard;