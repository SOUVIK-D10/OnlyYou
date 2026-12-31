import React from 'react';

interface ViewToggleProps {
  isClassic: boolean;
  onToggle: () => void;
}

export const ViewToggle: React.FC<ViewToggleProps> = ({
  isClassic,
  onToggle,
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={isClassic}
    className="
      flex items-center gap-2 rounded-xl
      border border-[var(--oy-border)]
      bg-[var(--oy-surface)]
      px-3 py-2 text-xs font-medium
      text-[var(--oy-text)]
      transition-colors
      hover:bg-[var(--oy-surface-elevated)]
    "
  >
    <span className="
      h-2 w-2 rounded-full bg-[var(--oy-accent)]
    " />

    {isClassic ? 'Classic Vertical' : 'Horizontal Stream'}
  </button>
);

export default ViewToggle;