import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Panel from '../components/AuthPanel';
import {
  applyOnlyYouTheme,
  useSettingsStore,
} from '../state/useSettingsStore';

const LoginPage: React.FC = () => {
  const { themeId, customPalette } = useSettingsStore();

  useEffect(() => {
    applyOnlyYouTheme(themeId, customPalette);
  }, [themeId, customPalette]);

  return (
    <div
      className="
        relative isolate flex min-h-dvh flex-col
        overflow-hidden
        bg-[var(--oy-bg)]
        text-[var(--oy-text)]
        font-['DM_Sans',sans-serif]
        antialiased
      "
    >
      {/* Subtle background atmosphere */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-0 -z-10
          bg-[radial-gradient(ellipse_at_15%_15%,var(--oy-glow-a),transparent_45%),radial-gradient(ellipse_at_85%_85%,var(--oy-glow-b),transparent_45%)]
        "
      />

      {/* Navigation */}
      <header
        className="
          mx-auto flex w-full max-w-7xl
          items-center justify-between
          px-5 py-5 sm:px-10
        "
      >
        <Link
          to="/"
          aria-label="OnlyYou home"
          className="
            inline-flex items-center gap-2.5
            text-xl font-bold tracking-tight
          "
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
            className="text-[var(--oy-accent)]"
          >
            <path
              d="M20 4C11.2 4 4 10.7 4 19
                 c0 5.1 2.8 9.6 7.2 12.3
                 L9 37l8.4-3.7
                 c.9.2 1.7.3 2.6.3
                 8.8 0 16-6.7 16-15S28.8 4 20 4Z"
              fill="currentColor"
            />

            <path
              d="M14 19.5l4 4 8-9"
              stroke="var(--oy-accent-contrast)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          OnlyYou
        </Link>

        <Link
          to="/"
          className="
            inline-flex items-center gap-2
            text-sm font-medium
            text-[var(--oy-text-muted)]
            transition-colors
            hover:text-[var(--oy-text)]
          "
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m12 19-7-7 7-7" />
            <path d="M5 12h14" />
          </svg>

          Back to home
        </Link>
      </header>

      {/* Authentication */}
      <main
        className="
          flex flex-1 items-center justify-center
          px-5 py-10 sm:py-16
        "
      >
        <div className="w-full max-w-[400px]">
          <Panel />
        </div>
      </main>

      {/* Footer */}
      <footer
        className="
          mx-auto flex w-full max-w-7xl
          flex-wrap items-center justify-between
          gap-2 px-5 py-5 sm:px-10
          text-xs text-[var(--oy-text-muted)]
        "
      >
        <span>
          © {new Date().getFullYear()} OnlyYou
        </span>

        <span>Made for meaningful conversations.</span>
      </footer>
    </div>
  );
};

export default LoginPage;