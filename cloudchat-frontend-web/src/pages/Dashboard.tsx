import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Menu,
  MessagesSquare,
  MessageCircle,
  CalendarDays,
  PanelLeftOpen,
} from 'lucide-react';

import VerticalRail from '../components/VerticalRail';
import MessageStream from '../components/MessageStream';
import ChatFooter from '../components/ChatFooter';
import EditMessageModal from '../components/EditMessageModal';

import { useAuthStore } from '../state/useAuthStore';
import { useSettingsStore } from '../state/useSettingsStore';
import { useThreadStore } from '../state/useThreadStore';
import { useMessageStore } from '../state/useMessageStore';

import { chatApi } from '../hooks/chatApi';

import {
  onAccessTokenRefreshed,
  startAutoTokenRefresh,
  stopAutoTokenRefresh,
} from '../hooks/api';

import { wsService } from '../hooks/websocketService';

import type { MessageDTO } from '../dtos/message.dto';

// ==========================================
// Empty Room State
// ==========================================

interface EmptyRoomStateProps {
  onOpenSidebar: () => void;
}

const EmptyRoomState: React.FC<EmptyRoomStateProps> = ({
  onOpenSidebar,
}) => {
  return (
    <div
      className="
        flex-1 min-h-0
        flex flex-col items-center justify-center
        px-6 py-8
        text-center
      "
    >
      {/* Brand illustration */}
      <div
        className="
          relative flex items-center justify-center
          w-20 h-20 sm:w-24 sm:h-24
          rounded-[28px]
          bg-[var(--oy-surface-elevated)]
          border border-[var(--oy-border)]
          shadow-lg
        "
      >
        <MessagesSquare
          size={38}
          strokeWidth={1.5}
          className="text-[var(--oy-accent)]"
        />

        <span
          className="
            absolute -bottom-1 -right-1
            w-5 h-5 rounded-full
            bg-[var(--oy-accent)]
            border-4 border-[var(--oy-bg)]
          "
        />
      </div>

      <h2
        className="
          mt-6
          text-xl sm:text-2xl
          font-semibold tracking-tight
          text-[var(--oy-text)]
        "
      >
        Welcome to OnlyYou
      </h2>

      <p
        className="
          mt-2 max-w-sm
          text-sm sm:text-base leading-relaxed
          text-[var(--oy-text-muted)]
        "
      >
        Your private space for meaningful conversations.
        Select a thread to get started.
      </p>

      <button
        type="button"
        onClick={onOpenSidebar}
        className="
          mt-6
          inline-flex items-center justify-center gap-2
          px-5 py-2.5 rounded-full
          bg-[var(--oy-accent)]
          text-[var(--oy-accent-contrast)]
          font-medium text-sm
          hover:opacity-90
          active:scale-[0.98]
          transition-all duration-200
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-[var(--oy-accent)]
          focus-visible:ring-offset-2
        "
      >
        <PanelLeftOpen size={18} />
        Browse conversations
      </button>
    </div>
  );
};

// ==========================================
// Dashboard
// ==========================================

const Dashboard: React.FC = () => {
  // ----------------------------------------
  // Authentication
  // ----------------------------------------

  const {
    username,
    user,
    token,
    isAuthenticated,
  } = useAuthStore();

  const currentUsername =
    username || user?.username || null;

  const sessionKey =
    isAuthenticated && token && currentUsername
      ? currentUsername
      : null;

  // ----------------------------------------
  // Settings
  // ----------------------------------------

  const { isClassicLayout } = useSettingsStore();

  // ----------------------------------------
  // Thread Store
  // ----------------------------------------

  const {
    activeThreadId,
    setActiveThreadId,
    fetchThreads,
    threads,
    reset: resetThreads,
  } = useThreadStore();

  // ----------------------------------------
  // Message Store
  // ----------------------------------------

  const {
    messagesByThread,
    loadThreadHistory,
    updateMessage,
    reset: resetMessages,
  } = useMessageStore();

  // ----------------------------------------
  // Local State
  // ----------------------------------------

  const [isLoadingMessages, setIsLoadingMessages] =
    useState(false);

  const [isSidebarOpen, setIsSidebarOpen] =
    useState(false);

  const [editingMessage, setEditingMessage] =
    useState<MessageDTO | null>(null);

  const selectionSeqRef = useRef(0);

  const lastSessionKeyRef =
    useRef<string | null>(null);

  // ========================================
  // Session Reset
  // ========================================

  useEffect(() => {
    if (lastSessionKeyRef.current === sessionKey) {
      return;
    }

    lastSessionKeyRef.current = sessionKey;

    // Invalidate outstanding history requests.
    selectionSeqRef.current += 1;

    resetThreads();
    resetMessages();

    setEditingMessage(null);
    setIsSidebarOpen(false);
    setIsLoadingMessages(false);
  }, [
    sessionKey,
    resetThreads,
    resetMessages,
  ]);

  // ========================================
  // WebSocket & Authentication Lifecycle
  // ========================================

  useEffect(() => {
    if (!isAuthenticated || !token || !sessionKey) {
      stopAutoTokenRefresh();
      wsService.disconnect();
      return;
    }

    wsService.connect();

    void fetchThreads();

    const stopRefresh = startAutoTokenRefresh();

    const unsubscribeRefresh =
      onAccessTokenRefreshed(() => {
        wsService.disconnect();
        wsService.connect();

        const latestThreadId =
          useThreadStore.getState().activeThreadId;

        if (latestThreadId !== null) {
          wsService.subscribeToThread(latestThreadId);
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
  }, [
    isAuthenticated,
    token,
    sessionKey,
    fetchThreads,
  ]);

  // ========================================
  // Active Thread Subscription
  // ========================================

  useEffect(() => {
    if (
      activeThreadId === null ||
      !isAuthenticated ||
      !token
    ) {
      return;
    }

    wsService.subscribeToThread(activeThreadId);
  }, [
    activeThreadId,
    isAuthenticated,
    token,
  ]);

  // ========================================
  // Thread History
  // ========================================

  useEffect(() => {
    if (
      activeThreadId === null ||
      !isAuthenticated ||
      !token
    ) {
      return;
    }

    const threadId = activeThreadId;
    const seq = ++selectionSeqRef.current;

    setIsLoadingMessages(true);

    const loadHistory = async () => {
      try {
        await loadThreadHistory(threadId);
      } catch (error) {
        console.error(
          'Failed to load thread history:',
          error
        );
      } finally {
        if (selectionSeqRef.current === seq) {
          setIsLoadingMessages(false);
        }
      }
    };

    void loadHistory();

    return () => {
      if (selectionSeqRef.current === seq) {
        selectionSeqRef.current += 1;
      }
    };
  }, [
    activeThreadId,
    isAuthenticated,
    token,
    loadThreadHistory,
  ]);

  // ========================================
  // Thread Selection
  // ========================================

  const handleSelectThread = useCallback(
    (threadId: number) => {
      setEditingMessage(null);
      setIsSidebarOpen(false);

      if (threadId !== activeThreadId) {
        setActiveThreadId(threadId);
      }
    },
    [
      activeThreadId,
      setActiveThreadId,
    ]
  );

  // ========================================
  // Sidebar Controls
  // ========================================

  const openSidebar = useCallback(() => {
    setIsSidebarOpen(true);
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  // ========================================
  // Message Editing
  // ========================================

  const handleOpenEditModal = useCallback(
    (message: MessageDTO) => {
      setEditingMessage(message);
    },
    []
  );

  const handleSaveEditedMessage = useCallback(
    async (updatedMessage: MessageDTO) => {
      const targetThreadId =
        updatedMessage.threadId ?? activeThreadId;

      if (targetThreadId === null) return;

      const previousMessage =
        useMessageStore
          .getState()
          .messagesByThread[targetThreadId]
          ?.find((message) => message.id === updatedMessage.id);

      // Optimistic UI update.
      updateMessage(targetThreadId, {
        ...updatedMessage,
        isEdited: true,
      });

      try {
        await chatApi.editMessage(
          {
            threadId: targetThreadId,
            content: updatedMessage.content,
          },
          updatedMessage.id
        );
      } catch (error) {
        console.error(
          'Failed to edit message:',
          error
        );

        // Restore the previous message on failure.
        if (previousMessage) {
          updateMessage(
            targetThreadId,
            previousMessage
          );
        }

        throw error;
      }
    },
    [
      activeThreadId,
      updateMessage,
    ]
  );

  // ========================================
  // Send Message
  // ========================================

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (activeThreadId === null) return;

      const content = text.trim();

      if (!content) return;

      try {
        await chatApi.sendMessage({
          threadId: activeThreadId,
          content,
        });
      } catch (error) {
        console.error(
          'Failed to send message:',
          error
        );

        throw error;
      }
    },
    [activeThreadId]
  );

  // ========================================
  // Active Conversation
  // ========================================

  const currentMessages =
    activeThreadId !== null
      ? messagesByThread[activeThreadId] ?? []
      : [];

  const activeThread = threads.find(
    (thread) => thread.id === activeThreadId
  );

  const activeThreadName =
    activeThread?.name ??
    (activeThreadId !== null
      ? `Thread #${activeThreadId}`
      : 'OnlyYou');

  const formattedDate = new Date().toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  );

  // ========================================
  // Dashboard UI
  // ========================================

  return (
    <div
      className="
        relative
        flex
        h-dvh w-full
        overflow-hidden
        bg-[var(--oy-bg)]
        text-[var(--oy-text)]
      "
    >
      {/* Classic navigation */}
      {isClassicLayout && (
        <VerticalRail
          activeThreadId={activeThreadId}
          onSelectThread={handleSelectThread}
          isOpen={isSidebarOpen}
          onClose={closeSidebar}
        />
      )}

      {/* Main conversation area */}
      <main
        className="
          relative
          flex flex-1 flex-col
          h-full min-h-0 min-w-0
          overflow-hidden
          bg-[var(--oy-bg)]
        "
      >
        {/* Conversation Header */}
        <header
          className="
            relative z-10
            flex shrink-0 items-center justify-between
            gap-3
            min-h-16
            px-3 sm:px-5 lg:px-6
            border-b border-[var(--oy-border)]
            bg-[var(--oy-surface)]
          "
        >
          <div
            className="
              flex items-center gap-3
              min-w-0
            "
          >
            {/* Mobile navigation */}
            <button
              type="button"
              onClick={openSidebar}
              aria-label="Open navigation"
              className="
                md:hidden
                flex items-center justify-center
                w-10 h-10 shrink-0
                rounded-xl
                bg-[var(--oy-surface-elevated)]
                border border-[var(--oy-border)]
                text-[var(--oy-text)]
                hover:text-[var(--oy-accent)]
                transition-colors
              "
            >
              <Menu size={20} />
            </button>

            {/* Conversation icon */}
            <div
              className="
                hidden sm:flex
                items-center justify-center
                w-10 h-10 shrink-0
                rounded-xl
                bg-[var(--oy-surface-elevated)]
                border border-[var(--oy-border)]
                text-[var(--oy-accent)]
              "
            >
              {activeThreadId !== null ? (
                <MessageCircle size={20} />
              ) : (
                <MessagesSquare size={20} />
              )}
            </div>

            {/* Conversation title */}
            <div className="min-w-0">
              <h1
                className="
                  truncate
                  text-base sm:text-lg
                  font-semibold tracking-tight
                  text-[var(--oy-text)]
                "
              >
                {activeThreadName}
              </h1>

              <p
                className="
                  hidden sm:block
                  text-xs
                  text-[var(--oy-text-muted)]
                "
              >
                {activeThreadId !== null
                  ? 'Private conversation'
                  : 'Your private workspace'}
              </p>
            </div>
          </div>

          {/* Date indicator */}
          <div
            className="
              hidden sm:flex
              items-center gap-2 shrink-0
              px-3 py-1.5 rounded-full
              border border-[var(--oy-border)]
              bg-[var(--oy-surface-elevated)]
              text-[var(--oy-text-muted)]
              text-xs font-medium
            "
          >
            <CalendarDays size={14} />

            <span>{formattedDate}</span>
          </div>
        </header>

        {/* Conversation Content */}
        {activeThreadId === null ? (
          <EmptyRoomState
            onOpenSidebar={openSidebar}
          />
        ) : (
          <>
            <MessageStream
              messages={currentMessages}
              isLoading={isLoadingMessages}
              isClassic={isClassicLayout}
              currentUsername={
                currentUsername ?? undefined
              }
              handleEdit={handleOpenEditModal}
            />

            {/* Composer */}
            <ChatFooter
              onSendMessage={handleSendMessage}
            />

            {/* Edit Modal */}
            {editingMessage !== null && (
              <EditMessageModal
                message={editingMessage}
                onClose={() => setEditingMessage(null)}
                onSave={handleSaveEditedMessage}
              />
            )}
          </>
        )}
      </main>

      {/* Horizontal navigation */}
      {!isClassicLayout && (
        <VerticalRail
          activeThreadId={activeThreadId}
          onSelectThread={handleSelectThread}
          isOpen={isSidebarOpen}
          onClose={closeSidebar}
        />
      )}
    </div>
  );
};

export default Dashboard;