import React from 'react';
import type { MessageDTO } from '../dtos/message.dto';
import { useSettingsStore } from '../state/useSettingsStore';
import PopupMenu from './PopUpMenuMessage';

interface MessageProps {
  message: MessageDTO;
  onEditMessage?: (message: MessageDTO) => void;
  onDeleteMessage?: (message: MessageDTO) => void;
  onPinToggle?: (message: MessageDTO) => void;
}

const formatTime = (timestamp: MessageDTO['timestamp']) =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

export const MyMessage: React.FC<MessageProps> = ({
  message,
  onEditMessage,
  onDeleteMessage,
  onPinToggle,
}) => {
  const isClassic = useSettingsStore(
    (state) => state.isClassicLayout
  );

  const isRead = Boolean(message.isRead);

  const handleCopy = (msg: MessageDTO) => {
    navigator.clipboard?.writeText(msg.content).catch(() => {});
  };

  const receipt = (
    <span
      title={isRead ? 'Read' : 'Sent'}
      aria-label={isRead ? 'Read' : 'Sent'}
      className={`
        inline-flex items-center font-semibold
        ${isRead ? 'opacity-100' : 'opacity-60'}
      `}
    >
      {isRead ? '✓✓' : '✓'}
    </span>
  );

  const bubble = (
    <div
      className="
        min-w-0 rounded-2xl
        bg-[var(--oy-accent)]
        px-4 py-3
        text-[var(--oy-accent-contrast)]
        shadow-sm
      "
    >
      <p
        onDoubleClick={() => onEditMessage?.(message)}
        className="whitespace-pre-wrap break-words text-sm leading-relaxed"
      >
        {message.content}
      </p>

      <div className="
        mt-1.5 flex items-center justify-end
        gap-1.5 text-[10px] opacity-80
      ">
        {message.isPinned && <span title="Pinned">📌</span>}
        {message.isEdited && <span>edited</span>}
        <span>{formatTime(message.timestamp)}</span>
        {receipt}
      </div>
    </div>
  );

  const menu = (
    <PopupMenu
      message={message}
      onEdit={onEditMessage}
      onDuplicate={handleCopy}
      onDelete={onDeleteMessage}
      onPinToggle={onPinToggle}
    />
  );

  if (isClassic) {
    return (
      <div className="group flex w-full justify-end px-1 sm:px-3">
        <div className="
          flex max-w-[90%] items-center gap-1
          sm:max-w-[75%] lg:max-w-[65%]
        ">
          {menu}
          {bubble}
        </div>
      </div>
    );
  }

  return (
    <div className="
      flex h-full w-[min(18rem,80vw)] shrink-0
      flex-col justify-end gap-2 py-6
    ">
      <div className="
        flex items-center justify-end gap-2
        text-xs text-[var(--oy-text-muted)]
      ">
        <span className="font-medium">You</span>
        {menu}
      </div>

      {bubble}
    </div>
  );
};

export const TheirMessage: React.FC<MessageProps> = ({
  message,
}) => {
  const isClassic = useSettingsStore(
    (state) => state.isClassicLayout
  );

  const isSystem = message.sender_username === 'System';

  const bubble = (
    <div className={`
      min-w-0 rounded-2xl
      border border-[var(--oy-border)]
      bg-[var(--oy-surface-elevated)]
      px-4 py-3 text-[var(--oy-text)]
      shadow-sm
      ${isSystem ? 'text-center' : ''}
    `}>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
        {message.content}
      </p>

      <div className="
        mt-1.5 flex items-center gap-1.5
        text-[10px] text-[var(--oy-text-muted)]
      ">
        {message.isPinned && <span title="Pinned">📌</span>}
        {message.isEdited && <span>edited</span>}
        <span>{formatTime(message.timestamp)}</span>
      </div>
    </div>
  );

  if (isClassic) {
    return (
      <div className={`
        flex w-full flex-col px-1 sm:px-3
        ${isSystem ? 'items-center' : 'items-start'}
      `}>
        {!isSystem && (
          <span className="
            mb-1 px-1 text-xs font-medium
            text-[var(--oy-text-muted)]
          ">
            {message.sender_username}
          </span>
        )}

        <div className="max-w-[90%] sm:max-w-[75%] lg:max-w-[65%]">
          {bubble}
        </div>
      </div>
    );
  }

  return (
    <div className="
      flex h-full w-[min(18rem,80vw)] shrink-0
      flex-col justify-start gap-2 py-6
    ">
      {bubble}

      <span className="
        px-1 text-xs font-medium
        text-[var(--oy-text-muted)]
      ">
        {message.sender_username}
      </span>
    </div>
  );
};