import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Palette, ChevronDown, X } from 'lucide-react';

import {
  applyOnlyYouTheme,
  useSettingsStore,
} from '../state/useSettingsStore';

import ThemeSettingsDropdown from '../components/ThemeSettingsDropdown';

// ==========================================
// Philosophy Principles
// ==========================================

const principles = [
  {
    number: '01',
    title: 'Presence',
    subtitle: 'Attention is a gift.',
    description:
      'Give the conversation your attention, not just your replies.',
  },
  {
    number: '02',
    title: 'Empathy',
    subtitle: 'Understand before responding.',
    description:
      'Create space for honest expression and thoughtful understanding.',
  },
  {
    number: '03',
    title: 'Connection',
    subtitle: 'Depth over frequency.',
    description:
      'Strengthen the bonds that matter with friends and family.',
  },
  {
    number: '04',
    title: 'Freedom',
    subtitle: 'No pressure to perform.',
    description:
      'Communicate at your own pace, without the noise of a public feed.',
  },
];

// ==========================================
// Landing Page
// ==========================================

const LandingPage: React.FC = () => {
  const { themeId, customPalette } = useSettingsStore();

  const [showThemeDropdown, setShowThemeDropdown] =
    useState(false);

  const themeDropdownRef = useRef<HTMLDivElement>(null);
  const themeButtonRef = useRef<HTMLButtonElement>(null);

  // ==========================================
  // Theme Synchronization
  // ==========================================

  useEffect(() => {
    applyOnlyYouTheme(themeId, customPalette);
  }, [themeId, customPalette]);

  // ==========================================
  // Outside Click & Escape
  // ==========================================

  useEffect(() => {
    if (!showThemeDropdown) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (
        themeDropdownRef.current &&
        !themeDropdownRef.current.contains(
          event.target as Node
        )
      ) {
        setShowThemeDropdown(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowThemeDropdown(false);
        themeButtonRef.current?.focus();
      }
    };

    document.addEventListener(
      'pointerdown',
      handleOutsideClick
    );

    document.addEventListener(
      'keydown',
      handleEscape
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsideClick
      );

      document.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, [showThemeDropdown]);

  return (
    <div
      className="
        relative isolate min-h-dvh w-full
        overflow-x-clip
        transition-colors duration-300
      "
      style={{
        background: 'var(--oy-bg)',
        color: 'var(--oy-text)',
      }}
    >
      {/* Atmospheric Background */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `
            radial-gradient(
              ellipse at 12% 8%,
              var(--oy-glow-a),
              transparent 40%
            ),
            radial-gradient(
              ellipse at 90% 28%,
              var(--oy-glow-b),
              transparent 38%
            ),
            radial-gradient(
              ellipse at 45% 90%,
              var(--oy-glow-a),
              transparent 45%
            )
          `,
        }}
      />

      <div
        className="
          mx-auto w-full max-w-7xl
          px-3 py-3
          sm:px-8 sm:py-5
          lg:px-12
        "
      >
        {/* ==========================================
            Navigation Header
        ========================================== */}

        <header
          className="
            relative z-50
            flex flex-wrap items-center justify-between
            gap-3 rounded-2xl border
            px-3 py-3
            sm:gap-4 sm:rounded-3xl sm:px-5 sm:py-4
          "
          style={{
            background: 'var(--oy-surface)',
            borderColor: 'var(--oy-border)',
          }}
        >
          {/* Brand */}

          <Link
            to="/"
            className="flex items-center gap-3"
            aria-label="OnlyYou home"
          >
            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl shadow-lg
                sm:h-11 sm:w-11 sm:rounded-2xl
              "
              style={{
                background: 'var(--oy-accent)',
                color: 'var(--oy-accent-contrast)',
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="
                    M16 4C9.4 4 4 8.8 4 15
                    c0 4.2 2.4 7.7 6.2 9.5
                    L9 29l6-3.1h1
                    c6.6 0 12-4.8 12-10.9
                    S22.6 4 16 4Z
                  "
                  stroke="currentColor"
                  strokeWidth="2"
                />

                <circle
                  cx="16"
                  cy="15"
                  r="4"
                  fill="currentColor"
                />
              </svg>
            </div>

            <div>
              <div className="text-xl font-semibold tracking-tight">
                OnlyYou
              </div>

              <div
                className="text-[11px] tracking-wide"
                style={{
                  color: 'var(--oy-text-muted)',
                }}
              >
                Empathy over speed
              </div>
            </div>
          </Link>

          {/* Navigation Actions */}

          <nav
            aria-label="Main navigation"
            className="
              flex w-full flex-wrap items-center
              justify-between gap-2
              sm:w-auto sm:justify-end
            "
          >
            {/* ==========================================
                Responsive Theme Popup
            ========================================== */}

            <div
              ref={themeDropdownRef}
              className="relative"
            >
              <button
                ref={themeButtonRef}
                type="button"
                onClick={() =>
                  setShowThemeDropdown((prev) => !prev)
                }
                aria-expanded={showThemeDropdown}
                aria-controls="landing-theme-dropdown"
                className="
                  flex items-center gap-2
                  rounded-full border
                  px-3 py-2
                  text-sm font-medium
                  transition hover:brightness-110
                  sm:px-4 sm:py-2.5
                "
                style={{
                  background: 'var(--oy-surface-elevated)',
                  borderColor: 'var(--oy-border)',
                  color: 'var(--oy-text)',
                }}
              >
                <Palette size={18} />

                <span>Theme</span>

                <ChevronDown
                  size={14}
                  className={`
                    transition-transform duration-200
                    ${
                      showThemeDropdown
                        ? 'rotate-180'
                        : ''
                    }
                  `}
                />
              </button>

              {showThemeDropdown && (
                <>
                  {/* Mobile Backdrop */}

                  <button
                    type="button"
                    aria-label="Close theme settings"
                    onClick={() =>
                      setShowThemeDropdown(false)
                    }
                    className="
                      fixed inset-0 z-[100]
                      bg-black/50 backdrop-blur-sm
                      sm:hidden
                    "
                  />

                  {/* Theme Popup */}

                  <div
                    id="landing-theme-dropdown"
                    role="dialog"
                    aria-label="Appearance settings"
                    className="
                      fixed left-1/2 top-1/2 z-[110]
                      flex w-[calc(100vw-2rem)]
                      max-w-sm
                      -translate-x-1/2 -translate-y-1/2
                      flex-col overflow-hidden
                      rounded-3xl border shadow-2xl

                      sm:absolute
                      sm:left-auto sm:right-0
                      sm:top-full sm:mt-3
                      sm:w-80 sm:max-w-none
                      sm:translate-x-0 sm:translate-y-0
                    "
                    style={{
                      background: 'var(--oy-surface)',
                      borderColor: 'var(--oy-border)',
                      color: 'var(--oy-text)',
                      maxHeight: 'min(80dvh, 680px)',
                    }}
                  >
                    {/* Popup Header */}

                    <div
                      className="
                        flex shrink-0 items-center
                        justify-between gap-3
                        border-b p-4
                      "
                      style={{
                        borderColor: 'var(--oy-border)',
                      }}
                    >
                      <div>
                        <h3 className="text-base font-semibold">
                          Appearance
                        </h3>

                        <p
                          className="mt-1 text-xs"
                          style={{
                            color: 'var(--oy-text-muted)',
                          }}
                        >
                          Choose or customize your theme.
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-label="Close theme settings"
                        onClick={() => {
                          setShowThemeDropdown(false);
                          themeButtonRef.current?.focus();
                        }}
                        className="
                          flex h-9 w-9 shrink-0
                          items-center justify-center
                          rounded-full border
                          transition hover:brightness-110
                        "
                        style={{
                          background:
                            'var(--oy-surface-elevated)',
                          borderColor: 'var(--oy-border)',
                        }}
                      >
                        <X size={18} />
                      </button>
                    </div>

                    {/* Scrollable Popup Content */}

                    <div
                      className="
                        min-h-0 overflow-y-auto
                        overscroll-contain p-4
                      "
                    >
                      <ThemeSettingsDropdown />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Sign In */}

            <Link
              to="/auth"
              className="
                rounded-full px-3 py-2
                text-sm font-medium
                transition hover:opacity-80
                sm:px-4 sm:py-2.5
              "
            >
              Sign in
            </Link>

            {/* Enter Room */}

            <Link
              to="/dashboard"
              className="
                rounded-full px-4 py-2
                text-sm font-semibold
                transition hover:brightness-110
                sm:px-5 sm:py-2.5
              "
              style={{
                background: 'var(--oy-accent)',
                color: 'var(--oy-accent-contrast)',
              }}
            >
              Enter room →
            </Link>
          </nav>
        </header>

        <main>
          {/* ==========================================
              Hero Section
          ========================================== */}

          <section
            className="
              grid min-w-0 items-center
              gap-8 py-12
              sm:gap-12 sm:py-24
              lg:grid-cols-12 lg:gap-10 lg:py-28
            "
          >
            <div className="min-w-0 space-y-6 lg:col-span-7">
              {/* Hero Badge */}

              <div
                className="
                  inline-flex items-center gap-2
                  rounded-full border px-3 py-2
                  text-[10px] font-semibold uppercase
                  tracking-[0.12em]
                  sm:px-4 sm:text-xs
                "
                style={{
                  borderColor: 'var(--oy-border)',
                  background: 'var(--oy-surface)',
                  color: 'var(--oy-accent)',
                }}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    background: 'var(--oy-accent)',
                  }}
                />

                Human connection, reimagined
              </div>

              {/* Main Heading */}

              <h1
                className="
                  text-4xl font-semibold
                  leading-[1.08] tracking-[-0.045em]
                  sm:text-6xl lg:text-7xl
                "
              >
                In a world of noise,

                <span
                  className="mt-1 block"
                  style={{
                    color: 'var(--oy-accent)',
                  }}
                >
                  be someone's silence.
                </span>
              </h1>

              {/* Hero Description */}

              <p
                className="
                  max-w-xl text-base
                  leading-relaxed sm:text-lg
                "
                style={{
                  color: 'var(--oy-text-muted)',
                }}
              >
                OnlyYou is a peaceful messaging space
                for friends, family, and the people who
                matter. Built for meaningful conversations,
                unhurried moments, and genuine human
                connection.
              </p>

              {/* Hero Actions */}

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/auth"
                  className="
                    rounded-full px-6 py-3
                    text-sm font-semibold shadow-lg
                    transition hover:-translate-y-0.5
                    sm:px-7 sm:py-3.5
                  "
                  style={{
                    background: 'var(--oy-accent)',
                    color: 'var(--oy-accent-contrast)',
                  }}
                >
                  Start connecting →
                </Link>

                <a
                  href="#philosophy"
                  className="
                    rounded-full border
                    px-6 py-3 text-sm font-medium
                    transition hover:opacity-80
                    sm:px-7 sm:py-3.5
                  "
                  style={{
                    background: 'var(--oy-surface)',
                    borderColor: 'var(--oy-border)',
                  }}
                >
                  Explore philosophy
                </a>
              </div>

              <p
                className="text-xs tracking-wide"
                style={{
                  color: 'var(--oy-text-muted)',
                }}
              >
                No rush. No pressure. Just presence.
              </p>
            </div>

            {/* ==========================================
                Conversation Preview
            ========================================== */}

            <div
              className="
                relative min-w-0 rounded-3xl border
                p-4 shadow-2xl
                sm:rounded-[2rem] sm:p-7
                lg:col-span-5
              "
              style={{
                background: 'var(--oy-surface)',
                borderColor: 'var(--oy-border)',
              }}
            >
              {/* Preview Header */}

              <div
                className="
                  flex items-center gap-3
                  border-b pb-4
                "
                style={{
                  borderColor: 'var(--oy-border)',
                }}
              >
                <div
                  className="
                    flex h-11 w-11 shrink-0
                    items-center justify-center
                    rounded-full
                  "
                  style={{
                    background: 'var(--oy-accent)',
                    color: 'var(--oy-accent-contrast)',
                  }}
                >
                  <svg
                    width="23"
                    height="23"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <path
                      d="
                        M20 11.5a8 8 0 0 1-8 8
                        9 9 0 0 1-4-.9L3 20l1.4-4.6
                        a8 8 0 1 1 15.6-3.9Z
                      "
                    />
                  </svg>
                </div>

                <div className="min-w-0">
                  <h2 className="font-semibold">
                    A quiet conversation
                  </h2>

                  <p
                    className="text-xs"
                    style={{
                      color: 'var(--oy-text-muted)',
                    }}
                  >
                    Conversation preview
                  </p>
                </div>
              </div>

              {/* Chat Bubbles */}

              <div className="space-y-4 py-6 text-sm leading-relaxed">
                <div
                  className="
                    max-w-[85%] rounded-2xl
                    rounded-tl-sm px-4 py-3
                  "
                  style={{
                    background: 'var(--oy-surface-elevated)',
                  }}
                >
                  It's been a difficult day.
                </div>

                <div
                  className="
                    ml-auto max-w-[85%]
                    rounded-2xl rounded-tr-sm
                    px-4 py-3
                  "
                  style={{
                    background: 'var(--oy-accent)',
                    color: 'var(--oy-accent-contrast)',
                  }}
                >
                  I'm here. Take your time and tell me
                  about it.
                </div>

                <div
                  className="
                    max-w-[85%] rounded-2xl
                    rounded-tl-sm px-4 py-3
                  "
                  style={{
                    background: 'var(--oy-surface-elevated)',
                  }}
                >
                  Thank you for listening.
                </div>
              </div>

              <div
                className="border-t pt-4 text-xs italic"
                style={{
                  borderColor: 'var(--oy-border)',
                  color: 'var(--oy-text-muted)',
                }}
              >
                Sometimes, being there is enough.
              </div>
            </div>
          </section>

          {/* ==========================================
              Philosophy Section
          ========================================== */}

          <section
            id="philosophy"
            className="scroll-mt-8 py-10 sm:py-20"
          >
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <p
                className="
                  text-xs font-semibold uppercase
                  tracking-[0.25em]
                "
                style={{
                  color: 'var(--oy-accent)',
                }}
              >
                Our philosophy
              </p>

              <h2
                className="
                  text-3xl font-semibold tracking-tight
                  sm:text-5xl
                "
              >
                Built for people, not attention.
              </h2>

              <p
                className="leading-relaxed"
                style={{
                  color: 'var(--oy-text-muted)',
                }}
              >
                In an age of fragmented attention and
                fleeting interactions, we believe
                meaningful relationships deserve a
                space of their own.
              </p>
            </div>

            {/* Principles Grid */}

            <div
              className="
                mt-10 grid grid-cols-1 gap-4
                sm:grid-cols-2 lg:grid-cols-4
              "
            >
              {principles.map((p) => (
                <article
                  key={p.number}
                  className="
                    min-w-0 rounded-3xl border p-6
                    transition hover:-translate-y-1
                  "
                  style={{
                    background: 'var(--oy-surface)',
                    borderColor: 'var(--oy-border)',
                  }}
                >
                  <span
                    className="
                      text-xs font-semibold
                      tracking-widest
                    "
                    style={{
                      color: 'var(--oy-accent)',
                    }}
                  >
                    {p.number}
                  </span>

                  <h3 className="mt-4 text-xl font-semibold">
                    {p.title}
                  </h3>

                  <p className="mt-2 text-sm font-medium">
                    {p.subtitle}
                  </p>

                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{
                      color: 'var(--oy-text-muted)',
                    }}
                  >
                    {p.description}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* ==========================================
              Brand Manifesto
          ========================================== */}

          <section
            className="
              my-8 rounded-3xl border
              px-5 py-10 text-center
              sm:my-10 sm:rounded-[2rem]
              sm:px-12 sm:py-16
            "
            style={{
              background: 'var(--oy-surface)',
              borderColor: 'var(--oy-border)',
            }}
          >
            <div className="mx-auto max-w-3xl">
              <span
                className="text-5xl"
                style={{
                  color: 'var(--oy-accent)',
                }}
                aria-hidden="true"
              >
                “
              </span>

              <blockquote
                className="
                  text-2xl font-medium
                  leading-snug tracking-tight
                  sm:text-4xl
                "
              >
                The most meaningful conversations are
                not the fastest ones, but the ones in
                which we are truly present.
              </blockquote>

              <p
                className="
                  mt-5 text-xs font-semibold uppercase
                  tracking-[0.2em]
                "
                style={{
                  color: 'var(--oy-text-muted)',
                }}
              >
                The OnlyYou philosophy
              </p>

              <Link
                to="/auth"
                className="
                  mt-7 inline-flex rounded-full
                  px-6 py-3 text-sm font-semibold
                  transition hover:brightness-110
                "
                style={{
                  background: 'var(--oy-accent)',
                  color: 'var(--oy-accent-contrast)',
                }}
              >
                Find your space →
              </Link>
            </div>
          </section>
        </main>

        {/* ==========================================
            Footer
        ========================================== */}

        <footer
          className="
            flex flex-wrap items-center justify-between
            gap-3 border-t py-6 text-xs
          "
          style={{
            borderColor: 'var(--oy-border)',
            color: 'var(--oy-text-muted)',
          }}
        >
          <span>
            OnlyYou — Less noise. More connection.
          </span>

          <span>
            © {new Date().getFullYear()} OnlyYou
          </span>
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;