import { useState, useRef, useEffect } from 'react';
import type { MessageDTO } from '../dtos/message.dto';

interface PopupMenuProps {
  message: MessageDTO;
  onEdit?: (message: MessageDTO) => void;
  onDuplicate?: (message: MessageDTO) => void;
  onDelete?: (message: MessageDTO) => void;
  onPinToggle?: (message: MessageDTO) => void;
}

function PopupMenu({
  message,
  onEdit,
  onDuplicate,
  onDelete,
  onPinToggle,
}: PopupMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const select = (action?: (message: MessageDTO) => void) => {
    setIsOpen(false);
    action?.(message);
  };

  const itemClass = `
    flex w-full items-center rounded-lg px-3 py-2
    text-left text-sm text-[var(--oy-text)]
    transition-colors hover:bg-[var(--oy-surface)]
  `;

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label="Message actions"
        onClick={() => setIsOpen((prev) => !prev)}
        className="
          flex h-8 w-8 items-center justify-center
          rounded-lg text-[var(--oy-text-muted)]
          hover:bg-[var(--oy-surface-elevated)]
          hover:text-[var(--oy-text)]
          focus-visible:ring-2 focus-visible:ring-[var(--oy-accent)]
        "
      >
        ⋮
      </button>

      {isOpen && (
        <div className="
          absolute right-0 top-full z-40 mt-1
          w-36 rounded-xl border border-[var(--oy-border)]
          bg-[var(--oy-surface-elevated)]
          p-1 shadow-xl
        ">
          {onPinToggle && (
            <button
              className={itemClass}
              onClick={() => select(onPinToggle)}
            >
              {message.isPinned ? 'Unpin' : 'Pin'}
            </button>
          )}

          {onEdit && (
            <button
              className={itemClass}
              onClick={() => select(onEdit)}
            >
              Edit
            </button>
          )}

          {onDuplicate && (
            <button
              className={itemClass}
              onClick={() => select(onDuplicate)}
            >
              Copy text
            </button>
          )}

          {onDelete && (
            <>
              <div className="my-1 border-t border-[var(--oy-border)]" />

              <button
                className="
                  flex w-full rounded-lg px-3 py-2
                  text-left text-sm text-red-500
                  hover:bg-red-500/10
                "
                onClick={() => select(onDelete)}
              >
                Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default PopupMenu;