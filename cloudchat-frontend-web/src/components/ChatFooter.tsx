import React, { useState } from 'react';

interface ChatFooterProps {
  onSendMessage: (text: string) => void;
}

export const ChatFooter: React.FC<ChatFooterProps> = ({
  onSendMessage,
}) => {
  const [inputText, setInputText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = inputText.trim();
    if (!trimmed) return;

    onSendMessage(trimmed);
    setInputText('');
  };

  const isInputEmpty = !inputText.trim();

  return (
    <footer className="
      shrink-0 border-t border-[var(--oy-border)]
      bg-[var(--oy-surface)]
      px-3 py-3 sm:px-5 sm:py-4
    ">
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex max-w-4xl items-center gap-2 sm:gap-3"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Write a message..."
          aria-label="Message"
          autoComplete="off"
          className="
            min-w-0 flex-1 rounded-2xl
            border border-[var(--oy-border)]
            bg-[var(--oy-bg)]
            px-4 py-3
            text-sm text-[var(--oy-text)]
            placeholder:text-[var(--oy-text-muted)]
            outline-none transition-colors
            focus:border-[var(--oy-accent)]
            focus:ring-2 focus:ring-[var(--oy-accent)]/20
          "
        />

        <button
          type="submit"
          disabled={isInputEmpty}
          aria-label="Send message"
          className="
            flex h-11 shrink-0 items-center justify-center
            gap-2 rounded-2xl px-4 sm:px-5
            bg-[var(--oy-accent)]
            text-[var(--oy-accent-contrast)]
            text-sm font-semibold
            transition-all duration-200
            enabled:hover:brightness-110
            enabled:active:scale-95
            disabled:cursor-not-allowed disabled:opacity-40
          "
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="m22 2-7 20-4-9-9-4Z" />
            <path d="M22 2 11 13" />
          </svg>

          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </footer>
  );
};

export default ChatFooter;