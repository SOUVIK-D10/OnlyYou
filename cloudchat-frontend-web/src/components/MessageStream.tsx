import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import {
  MessageCircle,
  MessagesSquare,
  ArrowDown,
  ArrowRight,
} from 'lucide-react';

import { MyMessage, TheirMessage } from './Message';
import type { MessageDTO } from '../dtos/message.dto';
import { chatApi } from '../hooks/chatApi';

interface MessageStreamProps {
  messages: MessageDTO[];
  isLoading: boolean;
  isClassic: boolean;
  currentUsername?: string;
  handleEdit?: (msg: MessageDTO) => void;
}

interface StreamContentProps extends MessageStreamProps {
  threadId?: number;
}

const READ_DELAY = 400;
const RETRY_DELAY = 3000;
const SCROLL_THRESHOLD = 120;

// ==========================================
// Loading Skeleton
// ==========================================

const MessageSkeleton: React.FC = () => {
  return (
    <div
      role="status"
      aria-label="Loading conversation"
      className="
        flex-1 min-h-0
        flex flex-col justify-end
        gap-5 p-4 sm:p-6
        overflow-hidden
      "
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          key={index}
          className={`
            flex flex-col gap-2 animate-pulse
            ${index % 2 === 0 ? 'items-start' : 'items-end'}
          `}
        >
          <div
            className="
              h-3 w-20 rounded-full
              bg-[var(--oy-border)]
            "
          />

          <div
            className={`
              h-16 rounded-2xl
              bg-[var(--oy-surface-elevated)]
              border border-[var(--oy-border)]
              ${index % 2 === 0
                ? 'w-2/3 sm:w-2/5'
                : 'w-1/2 sm:w-1/3'}
            `}
          />
        </div>
      ))}
    </div>
  );
};

// ==========================================
// Empty Conversation
// ==========================================

const EmptyConversation: React.FC = () => {
  return (
    <div
      className="
        flex-1 min-h-0
        flex items-center justify-center
        p-6
      "
    >
      <div
        className="
          flex flex-col items-center
          text-center max-w-sm
        "
      >
        <div
          className="
            relative flex items-center justify-center
            w-20 h-20 sm:w-24 sm:h-24
            rounded-[28px]
            bg-[var(--oy-surface-elevated)]
            border border-[var(--oy-border)]
            text-[var(--oy-accent)]
            shadow-sm
          "
        >
          <MessagesSquare
            size={38}
            strokeWidth={1.5}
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

        <h3
          className="
            mt-6 text-lg sm:text-xl
            font-semibold
            text-[var(--oy-text)]
          "
        >
          Start a conversation
        </h3>

        <p
          className="
            mt-2 text-sm leading-relaxed
            text-[var(--oy-text-muted)]
          "
        >
          This is the beginning of your conversation.
          Send a message to get started.
        </p>
      </div>
    </div>
  );
};

// ==========================================
// Observable Message Wrapper
// ==========================================

interface ObservableMessageProps {
  message: MessageDTO;
  horizontal: boolean;
  onRegister: (
    id: number,
    element: HTMLDivElement | null
  ) => void;
}

const ObservableMessage: React.FC<
  ObservableMessageProps
> = ({
  message,
  horizontal,
  onRegister,
}) => {
  const setRef = useCallback(
    (element: HTMLDivElement | null) => {
      onRegister(message.id, element);
    },
    [message.id, onRegister]
  );

  return (
    <div
      ref={setRef}
      className={
        horizontal
          ? `
            flex-shrink-0
            flex items-center
            max-w-[85vw] sm:max-w-md
          `
          : 'w-full min-w-0'
      }
    >
      <TheirMessage message={message} />
    </div>
  );
};

// ==========================================
// Main Stream Content
// ==========================================

const StreamContent: React.FC<StreamContentProps> = ({
  messages,
  isLoading,
  isClassic,
  currentUsername,
  handleEdit,
  threadId,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const observerRef =
    useRef<IntersectionObserver | null>(null);

  const nodesRef =
    useRef<Map<number, HTMLDivElement>>(new Map());

  const pendingRef =
    useRef<Set<number>>(new Set());

  const inFlightRef =
    useRef<Set<number>>(new Set());

  const markedRef =
    useRef<Set<number>>(new Set());

  const timerRef = useRef<number | null>(null);

  const mountedRef = useRef(false);
  const nearEndRef = useRef(true);
  const previousLastIdRef = useRef<number | undefined>(
    undefined
  );

  const [showScrollButton, setShowScrollButton] =
    useState(false);

  // ========================================
  // Ownership
  // ========================================

  const isOwnMessage = useCallback(
    (message: MessageDTO) => {
      return (
        message.sender_username === 'You' ||
        (
          Boolean(currentUsername) &&
          message.sender_username === currentUsername
        )
      );
    },
    [currentUsername]
  );

  // ========================================
  // Read Receipt Queue
  // ========================================

  const flushReadQueue = useCallback(async () => {
    if (
      !mountedRef.current ||
      threadId == null ||
      document.visibilityState !== 'visible'
    ) {
      return;
    }

    const batch = Array.from(pendingRef.current).filter(
      (id) =>
        !inFlightRef.current.has(id) &&
        !markedRef.current.has(id)
    );

    pendingRef.current.clear();

    if (batch.length === 0) return;

    batch.forEach((id) => {
      inFlightRef.current.add(id);
    });

    let failed = false;

    try {
      await chatApi.markMessagesRead(threadId, batch);

      if (!mountedRef.current) return;

      batch.forEach((id) => {
        markedRef.current.add(id);

        const element = nodesRef.current.get(id);

        if (element) {
          observerRef.current?.unobserve(element);
          nodesRef.current.delete(id);
        }
      });
    } catch (error) {
      failed = true;

      console.error(
        'Failed to mark messages as read:',
        error
      );

      if (mountedRef.current) {
        batch.forEach((id) => {
          if (!markedRef.current.has(id)) {
            pendingRef.current.add(id);
          }
        });
      }
    } finally {
      batch.forEach((id) => {
        inFlightRef.current.delete(id);
      });

      if (
        mountedRef.current &&
        pendingRef.current.size > 0 &&
        timerRef.current === null &&
        document.visibilityState === 'visible'
      ) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          void flushReadQueue();
        }, failed ? RETRY_DELAY : READ_DELAY);
      }
    }
  }, [threadId]);

  const scheduleFlush = useCallback(() => {
    // Batch messages without indefinitely delaying the request.
    if (timerRef.current !== null) return;

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void flushReadQueue();
    }, READ_DELAY);
  }, [flushReadQueue]);

  // ========================================
  // Register / Unregister Message Elements
  // ========================================

  const registerMessage = useCallback(
    (id: number, element: HTMLDivElement | null) => {
      const existing = nodesRef.current.get(id);

      if (existing === element) return;

      if (existing) {
        observerRef.current?.unobserve(existing);
        nodesRef.current.delete(id);
      }

      if (!element || markedRef.current.has(id)) {
        return;
      }

      nodesRef.current.set(id, element);
      observerRef.current?.observe(element);
    },
    []
  );

  // ========================================
  // Observer Lifecycle
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    const root = scrollRef.current;

    if (
      !root ||
      isLoading ||
      threadId == null ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return () => {
        mountedRef.current = false;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (document.visibilityState !== 'visible') {
          return;
        }

        let queued = false;

        for (const entry of entries) {
          if (
            !entry.isIntersecting ||
            entry.intersectionRatio < 0.6
          ) {
            continue;
          }

          const element = entry.target as HTMLDivElement;

          let messageId: number | undefined;

          nodesRef.current.forEach((node, id) => {
            if (node === element) {
              messageId = id;
            }
          });

          if (
            messageId === undefined ||
            markedRef.current.has(messageId) ||
            inFlightRef.current.has(messageId)
          ) {
            continue;
          }

          pendingRef.current.add(messageId);
          queued = true;
        }

        if (queued) {
          scheduleFlush();
        }
      },
      {
        root,
        threshold: 0.6,
      }
    );

    observerRef.current = observer;

    nodesRef.current.forEach((element) => {
      observer.observe(element);
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        return;
      }

      // Recheck visible messages when the user returns.
      nodesRef.current.forEach((element) => {
        observer.unobserve(element);
        observer.observe(element);
      });

      if (pendingRef.current.size > 0) {
        scheduleFlush();
      }
    };

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    return () => {
      mountedRef.current = false;

      observer.disconnect();
      observerRef.current = null;

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    threadId,
    isLoading,
    isClassic,
    scheduleFlush,
  ]);

  // ========================================
  // Scroll Management
  // ========================================

  const scrollToEnd = useCallback(
    (behavior: ScrollBehavior = 'smooth') => {
      const container = scrollRef.current;

      if (!container) return;

      if (isClassic) {
        container.scrollTo({
          top: container.scrollHeight,
          behavior,
        });
      } else {
        container.scrollTo({
          left: container.scrollWidth,
          behavior,
        });
      }

      nearEndRef.current = true;
      setShowScrollButton(false);
    },
    [isClassic]
  );

  const handleScroll = useCallback(() => {
    const container = scrollRef.current;

    if (!container) return;

    const distance = isClassic
      ? container.scrollHeight -
        container.scrollTop -
        container.clientHeight
      : container.scrollWidth -
        container.scrollLeft -
        container.clientWidth;

    const nearEnd = distance <= SCROLL_THRESHOLD;

    nearEndRef.current = nearEnd;
    setShowScrollButton(!nearEnd);
  }, [isClassic]);

  // ========================================
  // Smart Auto Scroll
  // ========================================

  useLayoutEffect(() => {
    if (isLoading || messages.length === 0) {
      return;
    }

    const lastMessage = messages[messages.length - 1];
    const previousId = previousLastIdRef.current;

    const isInitialLoad = previousId === undefined;
    const isNewMessage = previousId !== lastMessage.id;

    if (isInitialLoad) {
      scrollToEnd('instant');
    } else if (isNewMessage) {
      if (
        nearEndRef.current ||
        isOwnMessage(lastMessage)
      ) {
        scrollToEnd('smooth');
      } else {
        setShowScrollButton(true);
      }
    }

    previousLastIdRef.current = lastMessage.id;
  }, [
    messages,
    isLoading,
    isOwnMessage,
    scrollToEnd,
  ]);

  // Reposition when switching layout modes.
  useLayoutEffect(() => {
    if (!isLoading && messages.length > 0) {
      scrollToEnd('instant');
    }
  }, [isClassic, isLoading, scrollToEnd]);

  // ========================================
  // Message Actions
  // ========================================

  const handleDelete = useCallback(
    async (message: MessageDTO) => {
      try {
        await chatApi.deleteMessage(
          message.threadId,
          message.id
        );
      } catch (error) {
        console.error(
          'Failed to delete message:',
          error
        );
      }
    },
    []
  );

  const handlePin = useCallback(
    async (message: MessageDTO) => {
      try {
        await chatApi.togglePin(
          message.threadId,
          message.id
        );
      } catch (error) {
        console.error(
          'Failed to toggle pin:',
          error
        );
      }
    },
    []
  );

  // ========================================
  // Loading / Empty States
  // ========================================

  if (isLoading) {
    return <MessageSkeleton />;
  }

  if (messages.length === 0) {
    return <EmptyConversation />;
  }

  // ========================================
  // Message Stream
  // ========================================

  return (
    <div
      className="
        relative flex-1 min-h-0 min-w-0
        flex flex-col
        bg-[var(--oy-bg)]
        text-[var(--oy-text)]
        overflow-hidden
      "
    >
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        role="log"
        aria-label="Conversation messages"
        className={
          isClassic
            ? `
              flex-1 min-h-0 min-w-0
              flex flex-col
              overflow-y-auto overflow-x-hidden
              overscroll-contain
              px-3 py-4
              sm:px-6 sm:py-5
              lg:px-8
              gap-3 sm:gap-4
              scroll-py-4
            `
            : `
              flex-1 min-h-0 min-w-0
              flex flex-row items-center
              overflow-x-auto overflow-y-hidden
              overscroll-x-contain
              px-4 py-5
              sm:px-8 sm:py-6
              gap-4 sm:gap-6
              snap-x snap-proximity
            `
        }
      >
        {messages.map((message) => {
          const isOwn = isOwnMessage(message);

          const messageContent = isOwn ? (
            <MyMessage
              message={message}
              onPinToggle={() => handlePin(message)}
              onEditMessage={handleEdit}
              onDeleteMessage={handleDelete}
            />
          ) : (
            <ObservableMessage
              message={message}
              horizontal={!isClassic}
              onRegister={registerMessage}
            />
          );

          return (
            <div
              key={message.id}
              className={
                isClassic
                  ? 'w-full min-w-0'
                  : `
                    flex-shrink-0
                    flex items-center
                    max-w-[85vw] sm:max-w-md
                    snap-start
                  `
              }
            >
              {messageContent}
            </div>
          );
        })}

        {/* End spacing */}
        <div
          aria-hidden="true"
          className={
            isClassic
              ? 'h-1 shrink-0'
              : 'w-1 shrink-0'
          }
        />
      </div>

      {/* Return to latest message */}
      {showScrollButton && (
        <button
          type="button"
          onClick={() => scrollToEnd('smooth')}
          aria-label="Jump to latest message"
          title="Jump to latest message"
          className="
            absolute bottom-4 right-4
            sm:bottom-5 sm:right-6
            z-10
            flex items-center justify-center
            w-11 h-11 rounded-full
            bg-[var(--oy-surface-elevated)]
            text-[var(--oy-text)]
            border border-[var(--oy-border)]
            shadow-lg
            hover:bg-[var(--oy-accent)]
            hover:text-[var(--oy-accent-contrast)]
            transition-all duration-200
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-[var(--oy-accent)]
          "
        >
          {isClassic ? (
            <ArrowDown size={20} />
          ) : (
            <ArrowRight size={20} />
          )}
        </button>
      )}
    </div>
  );
};

// ==========================================
// Exported Component
// ==========================================

export const MessageStream: React.FC<
  MessageStreamProps
> = (props) => {
  const threadId = props.messages[0]?.threadId;

  return (
    <StreamContent
      key={threadId ?? 'empty'}
      {...props}
      threadId={threadId}
    />
  );
};

export default MessageStream;