import React, { useState, useEffect, useRef } from 'react';
import type { MessageDTO } from '../dtos/message.dto';

interface EditMessageModalProps {
  message: MessageDTO | null;
  onClose: () => void;
  onSave: (updatedMessage: MessageDTO) => Promise<void> | void;
}

export const EditMessageModal: React.FC<
  EditMessageModalProps
> = ({ message, onClose, onSave }) => {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (message) {
      setContent(message.content);
      inputRef.current?.focus();
    }
  }, [message]);

  useEffect(() => {
    if (!message) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [message, isSubmitting, onClose]);

  if (!message) return null;

  const trimmed = content.trim();

  const canSubmit =
    Boolean(trimmed) &&
    trimmed !== message.content.trim() &&
    !isSubmitting;

  const submitEdit = async () => {
    if (!canSubmit) return;

    setIsSubmitting(true);

    try {
      await onSave({
        ...message,
        content: trimmed,
        isEdited: true,
      });

      onClose();
    } catch (error) {
      console.error('Failed to save edited message:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="
        fixed inset-0 z-50 flex items-center justify-center
        bg-black/60 p-4 backdrop-blur-sm
      "
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-message-title"
        onClick={(e) => e.stopPropagation()}
        className="
          w-full max-w-md rounded-3xl
          border border-[var(--oy-border)]
          bg-[var(--oy-surface-elevated)]
          p-5 text-[var(--oy-text)] shadow-2xl
          sm:p-6
        "
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 id="edit-message-title" className="text-lg font-semibold">
            Edit message
          </h3>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="
              rounded-lg p-2 text-[var(--oy-text-muted)]
              hover:bg-[var(--oy-surface)]
              hover:text-[var(--oy-text)]
              disabled:opacity-50
            "
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitEdit();
          }}
          className="flex flex-col gap-4"
        >
          <textarea
            ref={inputRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            aria-label="Updated message"
            className="
              w-full resize-y rounded-xl
              border border-[var(--oy-border)]
              bg-[var(--oy-bg)]
              px-4 py-3 text-sm text-[var(--oy-text)]
              outline-none
              focus:border-[var(--oy-accent)]
            "
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="
                rounded-xl border border-[var(--oy-border)]
                px-4 py-2 text-sm text-[var(--oy-text-muted)]
                hover:bg-[var(--oy-surface)]
              "
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              className="
                rounded-xl bg-[var(--oy-accent)]
                px-4 py-2 text-sm font-semibold
                text-[var(--oy-accent-contrast)]
                transition hover:brightness-110
                disabled:cursor-not-allowed disabled:opacity-40
              "
            >
              {isSubmitting ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMessageModal;