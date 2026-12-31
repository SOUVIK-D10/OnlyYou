import React from 'react';
import {
  Settings2,
  Palette,
  LayoutGrid,
  Rows3,
  Columns3,
  Check,
} from 'lucide-react';

import { useSettingsStore } from '../state/useSettingsStore';
import ThemeSettingsDropdown from './ThemeSettingsDropdown';

const SettingsSection: React.FC = () => {
  const { isClassicLayout, setLayout } = useSettingsStore();

  const layouts = [
    {
      classic: true,
      name: 'Classic',
      description: 'Traditional vertical conversation',
      icon: Rows3,
    },
    {
      classic: false,
      name: 'Horizontal',
      description: 'Horizontal timeline experience',
      icon: Columns3,
    },
  ];

  return (
    <section
      className="
        flex flex-col gap-6 p-4 sm:p-5
        text-[var(--oy-text)]
      "
    >
      {/* Settings Header */}
      <div className="flex items-center gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0 items-center justify-center
            rounded-2xl
            bg-[var(--oy-surface-elevated)]
            border border-[var(--oy-border)]
            text-[var(--oy-accent)]
          "
        >
          <Settings2 size={22} />
        </div>

        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Settings
          </h2>

          <p className="text-xs text-[var(--oy-text-muted)]">
            Personalize your OnlyYou experience
          </p>
        </div>
      </div>

      {/* Appearance */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Palette
            size={17}
            className="text-[var(--oy-accent)]"
          />

          <h3 className="text-sm font-semibold">
            Appearance
          </h3>
        </div>

        <p className="text-xs leading-relaxed text-[var(--oy-text-muted)]">
          Choose a theme or create your own custom color palette.
        </p>

        <ThemeSettingsDropdown />
      </div>

      <div className="border-t border-[var(--oy-border)]" />

      {/* Layout */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <LayoutGrid
            size={17}
            className="text-[var(--oy-accent)]"
          />

          <h3 className="text-sm font-semibold">
            Conversation layout
          </h3>
        </div>

        <div className="flex flex-col gap-2">
          {layouts.map(({ classic, name, description, icon: Icon }) => {
            const selected = isClassicLayout === classic;

            return (
              <button
                key={name}
                type="button"
                aria-pressed={selected}
                onClick={() => setLayout(classic)}
                className={`
                  flex w-full items-center gap-3
                  rounded-2xl border p-3 text-left
                  transition-all duration-200
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-[var(--oy-accent)]
                  ${
                    selected
                      ? 'border-[var(--oy-accent)] bg-[var(--oy-surface-elevated)]'
                      : 'border-[var(--oy-border)] bg-[var(--oy-surface)] hover:bg-[var(--oy-surface-elevated)]'
                  }
                `}
              >
                <div
                  className="
                    flex h-10 w-10 shrink-0
                    items-center justify-center rounded-xl
                    bg-[var(--oy-bg)]
                    text-[var(--oy-accent)]
                  "
                >
                  <Icon size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {name}
                  </p>

                  <p className="text-xs text-[var(--oy-text-muted)]">
                    {description}
                  </p>
                </div>

                {selected && (
                  <Check
                    size={18}
                    className="shrink-0 text-[var(--oy-accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SettingsSection;