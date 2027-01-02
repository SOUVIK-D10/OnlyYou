import { useEffect, useRef, useState } from 'react';

const TermsNotice = () => {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (open && dialog && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog?.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <>
      {/* Visible preview notice */}
      <aside
        className="
          mt-7 border-t
          border-[var(--oy-border)]
          pt-4
        "
      >
        <div className="flex items-start gap-2.5">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="
              mt-0.5 shrink-0
              text-[var(--oy-text-muted)]
            "
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5" />
            <path d="M12 8h.01" />
          </svg>

          <div>
            <p
              className="
                text-xs leading-relaxed
                text-[var(--oy-text-muted)]
              "
            >
              OnlyYou is in early preview.
              Messages are not end-to-end encrypted.
              Avoid sharing sensitive information.
            </p>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="
                mt-1.5 text-xs font-semibold
                text-[var(--oy-accent)]
                underline underline-offset-4
                hover:opacity-80
              "
            >
              Terms &amp; Disclaimer
            </button>
          </div>
        </div>
      </aside>

      {/* Native accessible dialog */}
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-labelledby="terms-title"
        className="
          fixed inset-0 m-auto
          max-h-[85dvh]
          w-[calc(100%-2rem)] max-w-2xl
          overflow-hidden rounded-2xl
          border border-[var(--oy-border)]
          bg-[var(--oy-surface)]
          text-[var(--oy-text)]
          shadow-xl
          backdrop:bg-black/45
          backdrop:backdrop-blur-[2px]
        "
      >
        {/* Dialog header */}
        <div
          className="
            flex items-start justify-between gap-4
            border-b border-[var(--oy-border)]
            px-5 py-4 sm:px-7
          "
        >
          <div>
            <h2
              id="terms-title"
              className="
                text-xl font-semibold tracking-tight
              "
            >
              Terms &amp; Disclaimer
            </h2>

            <p
              className="
                mt-1 text-xs
                text-[var(--oy-text-muted)]
              "
            >
              OnlyYou · Early preview
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close disclaimer"
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-lg
              text-[var(--oy-text-muted)]
              transition-colors
              hover:bg-[var(--oy-surface-elevated)]
              hover:text-[var(--oy-text)]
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
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {/* Scrollable content */}
        <div
          className="
            max-h-[60dvh] overflow-y-auto
            px-5 py-5 sm:px-7
            text-sm leading-relaxed
            text-[var(--oy-text-muted)]
          "
        >
          <p className="mb-6">
            OnlyYou is currently in active development
            and is available as an early preview.
            Please read these notices before creating
            an account or using the platform.
          </p>

          {/* Security */}
          <section className="mb-6 space-y-3">
            <h3
              className="
                text-base font-semibold
                text-[var(--oy-text)]
              "
            >
              1. Security &amp; privacy
            </h3>

            <p>
              <strong className="text-[var(--oy-text)]">
                Sensitive information:
              </strong>{' '}
              Do not share passwords, financial details,
              government IDs, private medical information,
              or other highly confidential data.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                Encryption limitations:
              </strong>{' '}
              Messages are protected in transit through
              HTTPS and WSS, but are not end-to-end
              encrypted in the database. Treat rooms as
              casual, low-risk spaces.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                Account security:
              </strong>{' '}
              The following features are not yet available:
            </p>

            <ul className="list-disc space-y-1 pl-5">
              <li>Change password</li>
              <li>Forgot or reset password</li>
              <li>Two-factor authentication (2FA)</li>
            </ul>

            <p>
              Store your credentials safely. Automated
              account recovery is not currently available.
            </p>
          </section>

          {/* Technical */}
          <section className="mb-6 space-y-3">
            <h3
              className="
                text-base font-semibold
                text-[var(--oy-text)]
              "
            >
              2. Technical &amp; usage limitations
            </h3>

            <p>
              <strong className="text-[var(--oy-text)]">
                Password requirements:
              </strong>{' '}
              Passwords must be 8–15 characters long.
              Choose a unique password that you do not
              reuse on sensitive services.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                Browser cookies:
              </strong>{' '}
              Session refreshes rely on secure cross-site
              cookies (SameSite=None; Secure).
              Strict tracking protection, aggressive
              ad-blockers or private browsing modes may
              cause unexpected sign-outs.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                Service availability:
              </strong>{' '}
              Bugs, downtime and message synchronization
              delays may occur, particularly when mobile
              devices background the application.
              Services and message history are provided
              on an as-is basis without guarantees.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                Account deletion and export:
              </strong>{' '}
              Self-service account deletion and chat
              history export are not yet available.
              Contact support to request manual removal
              of your account or data.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                Local preferences:
              </strong>{' '}
              Layout modes and custom theme settings
              are stored in your browser's localStorage.
              Clearing browser data or switching devices
              will reset these preferences.
            </p>
          </section>

          {/* Conduct */}
          <section className="mb-6 space-y-3">
            <h3
              className="
                text-base font-semibold
                text-[var(--oy-text)]
              "
            >
              3. Rules of conduct
            </h3>

            <p>
              <strong className="text-[var(--oy-text)]">
                Respect the space:
              </strong>{' '}
              OnlyYou is designed for calm, undivided
              attention among close circles. Do not spam,
              harass, impersonate others or abuse
              real-time messaging rooms.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                No malicious activity:
              </strong>{' '}
              Do not attempt to exploit, reverse-engineer,
              disrupt or overload servers, WebSocket
              connections or other users' sessions.
            </p>

            <p>
              <strong className="text-[var(--oy-text)]">
                Lawful use:
              </strong>{' '}
              Do not use the platform to share illegal,
              harmful or unauthorized content.
              Accounts violating these rules may be
              restricted or removed without notice.
            </p>
          </section>

          {/* Contact */}
          <section className="space-y-2">
            <h3
              className="
                text-base font-semibold
                text-[var(--oy-text)]
              "
            >
              4. Support &amp; contact
            </h3>

            <p>
              For login issues, broken synchronization,
              bugs or manual data deletion requests,
              contact:
            </p>

            <a
              href="mailto:atherline01@gmail.com"
              className="
                font-medium text-[var(--oy-accent)]
                underline underline-offset-4
              "
            >
              souvikc286@gmail.com
            </a>
          </section>
        </div>

        {/* Dialog footer */}
        <div
          className="
            flex justify-end
            border-t border-[var(--oy-border)]
            px-5 py-3 sm:px-7
          "
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="
              rounded-lg
              bg-[var(--oy-accent)]
              px-5 py-2.5
              text-sm font-medium
              text-[var(--oy-accent-contrast)]
              transition hover:brightness-105
            "
          >
            Close
          </button>
        </div>
      </dialog>
    </>
  );
};

export default TermsNotice;
