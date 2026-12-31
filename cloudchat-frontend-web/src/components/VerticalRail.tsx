import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../state/useAuthStore';
import { useThreadStore } from '../state/useThreadStore';
import { wsService } from '../hooks/websocketService';
import { api, stopAutoTokenRefresh } from '../hooks/api';
import SettingsSection from './SettingsSection';

interface VerticalRailProps {
  activeThreadId: number | null;
  onSelectThread: (threadId: number) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

type NavigationTab = 'dm' | 'groups' | 'channels';

export const VerticalRail: React.FC<VerticalRailProps> = ({
  activeThreadId,
  onSelectThread,
  isOpen = false,
  onClose,
}) => {
  const { logout, user, username } = useAuthStore();

  const {
    threads,
    isLoadingThreads,
    connectThread,
  } = useThreadStore();

  const [activeTab, setActiveTab] =
    useState<NavigationTab>('dm');

  const [showSettings, setShowSettings] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [showConnectInput, setShowConnectInput] =
    useState(false);

  const [targetUsername, setTargetUsername] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');

  // --------------------------------------------------
  // WebSocket Subscription
  // --------------------------------------------------

  useEffect(() => {
    if (username) {
      wsService.subscribeForNewThreads();
    }
  }, [username]);

  // --------------------------------------------------
  // Logout
  // --------------------------------------------------

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await api.post('/auth/logout');
    } catch {
      // Continue local cleanup even if the token expired.
    } finally {
      stopAutoTokenRefresh();
      wsService.disconnect();
      logout();
      setIsLoggingOut(false);
    }
  };

  // --------------------------------------------------
  // Connect With User
  // --------------------------------------------------

  const handleConnectSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const trimmedUsername = targetUsername.trim();

    if (!trimmedUsername || isConnecting) return;

    setIsConnecting(true);
    setConnectError('');

    try {
      const threadId = await connectThread(trimmedUsername);

      onSelectThread(threadId);

      setTargetUsername('');
      setShowConnectInput(false);

      onClose?.();
    } catch {
      setConnectError(
        'Could not connect. Check the username and try again.'
      );
    } finally {
      setIsConnecting(false);
    }
  };

  // --------------------------------------------------
  // Navigation
  // --------------------------------------------------

  const handleTabChange = (tab: NavigationTab) => {
    setActiveTab(tab);
    setShowSettings(false);
    setConnectError('');
  };

  const handleSelectThread = (threadId: number) => {
    onSelectThread(threadId);
    onClose?.();
  };

  const displayName = username || user?.username || 'User';

  const avatarInitial =
    displayName.charAt(0).toUpperCase() || 'U';

  const navigationTabs: {
    id: NavigationTab;
    label: string;
  }[] = [
    { id: 'dm', label: 'DMs' },
    { id: 'groups', label: 'Groups' },
    { id: 'channels', label: 'Channels' },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="
            fixed inset-0 z-30
            bg-black/50 backdrop-blur-sm
            md:hidden
          "
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          md:relative md:inset-auto
          w-[min(18rem,calc(100vw-3rem))]
          md:w-72 md:shrink-0
          h-dvh md:h-full
          flex flex-col
          bg-[var(--oy-surface)]
          text-[var(--oy-text)]
          border-r border-[var(--oy-border)]
          shadow-2xl md:shadow-none
          transition-transform duration-300 ease-in-out
          ${isOpen
            ? 'translate-x-0'
            : '-translate-x-full md:translate-x-0'
          }
        `}
      >
        {/* ==========================================
            OnlyYou Brand Header
        ========================================== */}

        <div
          className="
            shrink-0 px-5 py-5
            border-b border-[var(--oy-border)]
            flex items-center justify-between
          "
        >
          <div className="flex items-center gap-3">
            {/* Brand Logo */}
            <div
              className="
                w-11 h-11 shrink-0
                rounded-2xl
                bg-[var(--oy-accent)]
                text-[var(--oy-accent-contrast)]
                flex items-center justify-center
                font-bold text-lg tracking-tight
                shadow-lg
              "
            >
              OY
            </div>

            {/* Brand Name */}
            <div className="min-w-0">
              <h1
                className="
                  text-lg font-bold tracking-tight
                  text-[var(--oy-text)]
                "
              >
                OnlyYou
              </h1>

              <p
                className="
                  text-[10px] font-medium
                  tracking-wide
                  text-[var(--oy-text-muted)]
                "
              >
                Your private space
              </p>
            </div>
          </div>

          {/* Mobile Close */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="
              md:hidden
              w-8 h-8 rounded-lg
              flex items-center justify-center
              text-[var(--oy-text-muted)]
              hover:text-[var(--oy-text)]
              hover:bg-[var(--oy-surface-elevated)]
              transition
            "
          >
            ✕
          </button>
        </div>

        {/* ==========================================
            Navigation Tabs
        ========================================== */}

        <div
          className="
            shrink-0 px-3 py-3
            border-b border-[var(--oy-border)]
            bg-[var(--oy-surface)]
          "
        >
          <div
            className="
              flex gap-1 p-1
              rounded-xl
              bg-[var(--oy-surface-elevated)]
              border border-[var(--oy-border)]
            "
          >
            {navigationTabs.map((tab) => {
              const isActive =
                activeTab === tab.id && !showSettings;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  aria-pressed={isActive}
                  className={`
                    flex-1 min-w-0
                    py-2 px-1
                    rounded-lg
                    text-xs font-semibold
                    transition-all duration-200
                    ${
                      isActive
                        ? `
                          bg-[var(--oy-accent)]
                          text-[var(--oy-accent-contrast)]
                          shadow-sm
                        `
                        : `
                          text-[var(--oy-text-muted)]
                          hover:text-[var(--oy-text)]
                          hover:bg-[var(--oy-bg)]
                        `
                    }
                  `}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ==========================================
            Scrollable Content
        ========================================== */}

        <div
          className="
            flex-1 min-h-0 overflow-y-auto
            overscroll-contain
            px-4 py-4
          "
        >
          {showSettings ? (
            /* Settings View */
            <div className="flex flex-col gap-4">
              <div
                className="
                  flex items-center justify-between
                  pb-3
                  border-b border-[var(--oy-border)]
                "
              >
                <h2
                  className="
                    text-sm font-semibold
                    text-[var(--oy-text)]
                  "
                >
                  Preferences
                </h2>

                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="
                    px-3 py-1.5
                    rounded-lg text-xs font-medium
                    bg-[var(--oy-surface-elevated)]
                    text-[var(--oy-text-muted)]
                    hover:text-[var(--oy-text)]
                    border border-[var(--oy-border)]
                    transition
                  "
                >
                  ← Back
                </button>
              </div>

              <SettingsSection />
            </div>
          ) : (
            <>
              {/* ==================================
                  Direct Messages
              ================================== */}

              {activeTab === 'dm' && (
                <div className="flex flex-col gap-2">
                  {/* Section Header */}
                  <div
                    className="
                      flex items-center justify-between
                      px-1 mb-2
                    "
                  >
                    <span
                      className="
                        text-[10px] uppercase
                        tracking-[0.15em] font-bold
                        text-[var(--oy-text-muted)]
                      "
                    >
                      Direct Messages
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setShowConnectInput(
                          !showConnectInput
                        );
                        setConnectError('');
                      }}
                      title="Connect with user"
                      aria-label="Connect with user"
                      aria-expanded={showConnectInput}
                      className="
                        w-7 h-7 rounded-lg
                        flex items-center justify-center
                        bg-[var(--oy-accent)]/15
                        text-[var(--oy-accent)]
                        border border-[var(--oy-border)]
                        hover:bg-[var(--oy-accent)]/25
                        font-bold text-lg
                        transition
                      "
                    >
                      {showConnectInput ? '✕' : '+'}
                    </button>
                  </div>

                  {/* Connect User Form */}
                  {showConnectInput && (
                    <form
                      onSubmit={handleConnectSubmit}
                      className="
                        p-3 mb-2
                        flex flex-col gap-3
                        rounded-2xl
                        bg-[var(--oy-surface-elevated)]
                        border border-[var(--oy-border)]
                      "
                    >
                      <label
                        htmlFor="connect-username"
                        className="
                          text-xs font-semibold
                          text-[var(--oy-text)]
                        "
                      >
                        New conversation
                      </label>

                      <input
                        id="connect-username"
                        type="text"
                        placeholder="Enter username..."
                        value={targetUsername}
                        onChange={(e) => {
                          setTargetUsername(e.target.value);
                          setConnectError('');
                        }}
                        disabled={isConnecting}
                        autoComplete="off"
                        autoFocus
                        className="
                          w-full px-3 py-2.5
                          rounded-xl
                          bg-[var(--oy-bg)]
                          border border-[var(--oy-border)]
                          text-[var(--oy-text)]
                          placeholder:text-[var(--oy-text-muted)]
                          text-xs
                          focus:outline-none
                          focus:border-[var(--oy-accent)]
                          focus:ring-1
                          focus:ring-[var(--oy-accent)]
                          transition
                        "
                      />

                      {connectError && (
                        <p
                          role="alert"
                          className="text-xs text-red-400"
                        >
                          {connectError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={
                          isConnecting ||
                          !targetUsername.trim()
                        }
                        className="
                          w-full py-2.5
                          rounded-xl
                          bg-[var(--oy-accent)]
                          text-[var(--oy-accent-contrast)]
                          text-xs font-semibold
                          hover:opacity-90
                          disabled:opacity-50
                          disabled:cursor-not-allowed
                          transition
                        "
                      >
                        {isConnecting
                          ? 'Connecting...'
                          : 'Start Conversation'}
                      </button>
                    </form>
                  )}

                  {/* Loading State */}
                  {isLoadingThreads ? (
                    <div
                      className="
                        px-2 py-4
                        text-xs
                        text-[var(--oy-text-muted)]
                      "
                    >
                      Loading conversations...
                    </div>
                  ) : threads.length === 0 ? (
                    /* Empty State */
                    <div
                      className="
                        py-8 px-3
                        flex flex-col items-center
                        text-center gap-2
                      "
                    >
                      <div
                        className="
                          w-12 h-12 rounded-2xl
                          bg-[var(--oy-surface-elevated)]
                          border border-[var(--oy-border)]
                          flex items-center justify-center
                          text-[var(--oy-accent)]
                        "
                      >
                        <svg
                          width="23"
                          height="23"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-4.1A8.5 8.5 0 1 1 21 11.5Z" />
                        </svg>
                      </div>

                      <p
                        className="
                          text-sm font-medium
                          text-[var(--oy-text)]
                        "
                      >
                        No conversations
                      </p>

                      <p
                        className="
                          text-xs leading-relaxed
                          text-[var(--oy-text-muted)]
                        "
                      >
                        Connect with someone using
                        their username.
                      </p>
                    </div>
                  ) : (
                    /* Conversation List */
                    <div className="flex flex-col gap-1.5">
                      {threads.map((thread) => {
                        const isActive =
                          activeThreadId === thread.id;

                        return (
                          <button
                            key={thread.id}
                            type="button"
                            onClick={() =>
                              handleSelectThread(thread.id)
                            }
                            aria-pressed={isActive}
                            className={`
                              w-full px-3 py-3
                              rounded-2xl
                              flex items-center
                              text-left
                              border
                              transition-all duration-200
                              ${
                                isActive
                                  ? `
                                    bg-[var(--oy-accent)]/15
                                    border-[var(--oy-accent)]/50
                                    shadow-sm
                                  `
                                  : `
                                    border-transparent
                                    hover:bg-[var(--oy-surface-elevated)]
                                    hover:border-[var(--oy-border)]
                                  `
                              }
                            `}
                          >
                            <div
                              className="
                                flex items-center gap-3
                                min-w-0 w-full
                              "
                            >
                              {/* Contact Avatar */}
                              <div
                                className={`
                                  w-10 h-10 shrink-0
                                  rounded-xl
                                  flex items-center
                                  justify-center
                                  font-bold text-sm
                                  border
                                  ${
                                    isActive
                                      ? `
                                        bg-[var(--oy-accent)]
                                        text-[var(--oy-accent-contrast)]
                                        border-[var(--oy-accent)]
                                      `
                                      : `
                                        bg-[var(--oy-surface-elevated)]
                                        text-[var(--oy-text)]
                                        border-[var(--oy-border)]
                                      `
                                  }
                                `}
                              >
                                {thread.name
                                  ?.charAt(0)
                                  .toUpperCase() || 'U'}
                              </div>

                              {/* Contact Details */}
                              <div className="min-w-0 flex-1">
                                <p
                                  className="
                                    text-sm font-semibold
                                    truncate
                                    text-[var(--oy-text)]
                                  "
                                >
                                  {thread.name}
                                </p>

                                <p
                                  className="
                                    text-[11px]
                                    text-[var(--oy-text-muted)]
                                  "
                                >
                                  Direct Message
                                </p>
                              </div>

                              {/* Selected Indicator */}
                              {isActive && (
                                <span
                                  className="
                                    w-2 h-2 shrink-0
                                    rounded-full
                                    bg-[var(--oy-accent)]
                                  "
                                />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ==================================
                  Groups
              ================================== */}

              {activeTab === 'groups' && (
                <div className="flex flex-col gap-3">
                  <div className="px-1">
                    <span
                      className="
                        text-[10px] uppercase
                        tracking-[0.15em] font-bold
                        text-[var(--oy-text-muted)]
                      "
                    >
                      Groups
                    </span>
                  </div>

                  <div
                    className="
                      p-5 rounded-2xl
                      bg-[var(--oy-surface-elevated)]
                      border border-[var(--oy-border)]
                      text-center
                    "
                  >
                    <p
                      className="
                        text-sm font-medium
                        text-[var(--oy-text)]
                      "
                    >
                      No groups joined
                    </p>

                    <p
                      className="
                        mt-1 text-xs
                        text-[var(--oy-text-muted)]
                      "
                    >
                      Your group conversations
                      will appear here.
                    </p>
                  </div>
                </div>
              )}

              {/* ==================================
                  Channels
              ================================== */}

              {activeTab === 'channels' && (
                <div className="flex flex-col gap-3">
                  <div className="px-1">
                    <span
                      className="
                        text-[10px] uppercase
                        tracking-[0.15em] font-bold
                        text-[var(--oy-text-muted)]
                      "
                    >
                      Channels
                    </span>
                  </div>

                  <div
                    className="
                      p-5 rounded-2xl
                      bg-[var(--oy-surface-elevated)]
                      border border-[var(--oy-border)]
                      text-center
                    "
                  >
                    <p
                      className="
                        text-sm font-medium
                        text-[var(--oy-text)]
                      "
                    >
                      No channels joined
                    </p>

                    <p
                      className="
                        mt-1 text-xs
                        text-[var(--oy-text-muted)]
                      "
                    >
                      Your channels will appear here.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ==========================================
            Bottom Profile & Controls
        ========================================== */}

        <div
          className="
            shrink-0 p-4
            border-t border-[var(--oy-border)]
            bg-[var(--oy-surface)]
            flex flex-col gap-3
          "
        >
          {/* User Profile */}
          <div
            className="
              flex items-center gap-3
              p-3 rounded-2xl
              bg-[var(--oy-surface-elevated)]
              border border-[var(--oy-border)]
            "
          >
            <div
              className="
                w-10 h-10 shrink-0
                rounded-xl
                bg-[var(--oy-accent)]
                text-[var(--oy-accent-contrast)]
                flex items-center justify-center
                font-bold text-sm
                shadow-sm
              "
            >
              {avatarInitial}
            </div>

            <div className="min-w-0 flex-1">
              <p
                className="
                  text-sm font-semibold truncate
                  text-[var(--oy-text)]
                "
              >
                {displayName}
              </p>

              <div className="flex items-center gap-1.5">
                <span
                  className="
                    w-2 h-2 rounded-full
                    bg-emerald-500
                  "
                />

                <span
                  className="
                    text-[10px] font-medium
                    text-[var(--oy-text-muted)]
                  "
                >
                  Online
                </span>
              </div>
            </div>
          </div>

          {/* Settings & Logout */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setShowSettings(!showSettings);
                setShowConnectInput(false);
                setConnectError('');
              }}
              aria-pressed={showSettings}
              className={`
                flex-1 py-2.5 px-3
                rounded-xl
                flex items-center justify-center gap-2
                text-xs font-semibold
                border transition
                ${
                  showSettings
                    ? `
                      bg-[var(--oy-accent)]
                      text-[var(--oy-accent-contrast)]
                      border-[var(--oy-accent)]
                    `
                    : `
                      bg-[var(--oy-surface-elevated)]
                      text-[var(--oy-text)]
                      border-[var(--oy-border)]
                      hover:bg-[var(--oy-bg)]
                    `
                }
              `}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06-1.8 3.12-.08-.02a1.65 1.65 0 0 0-1.74.62l-.05.07h-3.6l-.02-.09a1.65 1.65 0 0 0-1.42-1.2 1.65 1.65 0 0 0-1.5.7l-.05.07-3.12-1.8.02-.08a1.65 1.65 0 0 0-.62-1.74l-.07-.05v-3.6l.09-.02a1.65 1.65 0 0 0 1.2-1.42 1.65 1.65 0 0 0-.7-1.5l-.07-.05 1.8-3.12.08.02a1.65 1.65 0 0 0 1.74-.62l.05-.07h3.6l.02.09a1.65 1.65 0 0 0 1.42 1.2 1.65 1.65 0 0 0 1.5-.7l.05-.07 3.12 1.8-.02.08a1.65 1.65 0 0 0 .62 1.74l.07.05v3.6l-.09.02a1.65 1.65 0 0 0-1.2 1.42Z" />
              </svg>

              Settings
            </button>

            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => void handleLogout()}
              aria-label="Logout"
              title="Logout"
              className="
                px-3 py-2.5
                rounded-xl
                flex items-center justify-center
                bg-red-500/10
                hover:bg-red-500/20
                border border-red-500/25
                text-red-400
                disabled:opacity-50
                disabled:cursor-not-allowed
                transition
              "
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 17l5-5-5-5" />
                <path d="M15 12H3" />
                <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default VerticalRail;