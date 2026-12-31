import { useState } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { registerUser, loginUser } from '../hooks/useAuth';
import { useAuthStore } from '../state/useAuthStore';
import { useNavigate } from 'react-router-dom';
import TermsNotice from './TermsNotice';

interface AuthFormValues {
  username: string;
  password: string;
  email?: string;
}

const inputClass = `
  w-full rounded-lg border
  border-[var(--oy-border)]
  bg-[var(--oy-surface)]
  px-3.5 py-3
  text-sm text-[var(--oy-text)]
  placeholder:text-[var(--oy-text-muted)]
  outline-none transition
  focus:border-[var(--oy-accent)]
  focus:ring-2 focus:ring-[var(--oy-accent)]/20
  disabled:cursor-not-allowed disabled:opacity-60
`;

const labelClass = `
  mb-1.5 block text-sm font-medium
  text-[var(--oy-text)]
`;

const errorClass = `
  mt-1.5 text-xs text-red-500
`;

const Panel = () => {
  const {
    register,
    handleSubmit,
    clearErrors,
    resetField,
    formState: { errors },
  } = useForm<AuthFormValues>({
    defaultValues: {
      username: '',
      password: '',
      email: '',
    },
  });

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const [isReg, setReg] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [serverError, setServerError] =
    useState<string | null>(null);

  const [statusMessage, setStatusMessage] =
    useState<string | null>(null);

  const toggleMode = () => {
    if (isLoading) return;

    setReg((prev) => !prev);
    setServerError(null);
    setStatusMessage(null);
    setShowPassword(false);

    clearErrors();
    resetField('email');
    resetField('password');
  };

  const onSubmit = async (data: AuthFormValues) => {
    setLoading(true);
    setServerError(null);
    setStatusMessage(null);

    const username = data.username.trim();
    const password = data.password;
    const email = data.email?.trim() ?? '';

    try {
      if (isReg) {
        const regResponse = await registerUser({
          email,
          username,
          password,
        });

        if (regResponse.data?.accessToken) {
          setAuth(regResponse.data, {
            email,
            username,
          });

          navigate('/dashboard', { replace: true });
          return;
        }

        // Automatically sign in after registration.
        try {
          const loginResponse = await loginUser({
            username,
            password,
          });

          if (!loginResponse.data?.accessToken) {
            setReg(false);
            setStatusMessage(
              'Account created. Please sign in.'
            );
            return;
          }

          setAuth(loginResponse.data, {
            email,
            username,
          });

          navigate('/dashboard', { replace: true });
        } catch {
          setReg(false);
          setStatusMessage(
            'Account created. Please sign in.'
          );
        }
      } else {
        const response = await loginUser({
          username,
          password,
        });

        if (!response.data?.accessToken) {
          setServerError(
            'Unable to establish your session. Please try again.'
          );
          return;
        }

        setAuth(response.data, { username });

        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message ||
          'Unable to connect. Please try again.';

        setServerError(message);
      } else {
        setServerError(
          'Something went wrong. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full">
      {/* Heading */}
      <div className="mb-7">
        <h1
          className="
            text-3xl font-semibold
            tracking-[-0.04em]
            text-[var(--oy-text)]
            sm:text-4xl
          "
        >
          {isReg ? 'Create an account' : 'Welcome back'}
        </h1>

        <p
          className="
            mt-2 text-sm leading-relaxed
            text-[var(--oy-text-muted)]
          "
        >
          {isReg
            ? 'Your space for meaningful conversations starts here.'
            : 'Sign in to continue to your conversations.'}
        </p>
      </div>

      {/* Error message */}
      {serverError && (
        <div
          role="alert"
          className="
            mb-5 rounded-lg
            border border-red-500/25
            bg-red-500/10
            px-4 py-3 text-sm text-red-500
          "
        >
          {serverError}
        </div>
      )}

      {/* Success message */}
      {statusMessage && (
        <div
          role="status"
          className="
            mb-5 rounded-lg
            border border-emerald-500/25
            bg-emerald-500/10
            px-4 py-3 text-sm text-emerald-500
          "
        >
          {statusMessage}
        </div>
      )}

      {/* Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4"
      >
        {/* Username */}
        <div>
          <label
            htmlFor="auth-username"
            className={labelClass}
          >
            Username
          </label>

          <input
            id="auth-username"
            type="text"
            autoComplete="username"
            placeholder="Enter your username"
            disabled={isLoading}
            aria-invalid={Boolean(errors.username)}
            aria-describedby={
              errors.username ? 'username-error' : undefined
            }
            {...register('username', {
              required: 'Username is required.',
              minLength: {
                value: 3,
                message: 'Use at least 3 characters.',
              },
              maxLength: {
                value: 10,
                message: 'Use no more than 10 characters.',
              },
              setValueAs: (v: string) => v?.trim() ?? '',
            })}
            className={inputClass}
          />

          {errors.username && (
            <p
              id="username-error"
              className={errorClass}
            >
              {errors.username.message}
            </p>
          )}
        </div>

        {/* Email */}
        {isReg && (
          <div>
            <label
              htmlFor="auth-email"
              className={labelClass}
            >
              Email address
            </label>

            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              disabled={isLoading}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? 'email-error' : undefined
              }
              {...register('email', {
                required: 'Email is required.',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address.',
                },
                setValueAs: (v: string) => v?.trim() ?? '',
              })}
              className={inputClass}
            />

            {errors.email && (
              <p
                id="email-error"
                className={errorClass}
              >
                {errors.email.message}
              </p>
            )}
          </div>
        )}

        {/* Password */}
        <div>
          <label
            htmlFor="auth-password"
            className={labelClass}
          >
            Password
          </label>

          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={
                isReg ? 'new-password' : 'current-password'
              }
              placeholder="Enter your password"
              disabled={isLoading}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password
                  ? 'password-error'
                  : isReg
                    ? 'password-hint'
                    : undefined
              }
              {...register('password', {
                required: 'Password is required.',
                minLength: {
                  value: 8,
                  message: 'Use at least 8 characters.',
                },
                maxLength: {
                  value: 15,
                  message: 'Use no more than 15 characters.',
                },
              })}
              className={`${inputClass} pr-12`}
            />

            {/* Show / hide password */}
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isLoading}
              aria-label={
                showPassword ? 'Hide password' : 'Show password'
              }
              aria-pressed={showPassword}
              className="
                absolute right-3 top-1/2
                -translate-y-1/2
                rounded-md p-1
                text-[var(--oy-text-muted)]
                transition-colors
                hover:text-[var(--oy-text)]
                focus-visible:outline-2
                focus-visible:outline-[var(--oy-accent)]
              "
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />

                {showPassword && (
                  <path d="M3 3l18 18" />
                )}
              </svg>
            </button>
          </div>

          {errors.password ? (
            <p
              id="password-error"
              className={errorClass}
            >
              {errors.password.message}
            </p>
          ) : (
            isReg && (
              <p
                id="password-hint"
                className="
                  mt-1.5 text-xs
                  text-[var(--oy-text-muted)]
                "
              >
                Use 8–15 characters.
              </p>
            )
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="
            mt-2 inline-flex w-full
            items-center justify-center gap-2
            rounded-lg
            bg-[var(--oy-accent)]
            px-4 py-3
            text-sm font-semibold
            text-[var(--oy-accent-contrast)]
            transition
            hover:brightness-105
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[var(--oy-accent)]
            disabled:cursor-not-allowed
            disabled:opacity-65
          "
        >
          {isLoading ? (
            <>
              <span
                aria-hidden="true"
                className="
                  h-4 w-4 animate-spin rounded-full
                  border-2 border-current
                  border-t-transparent
                  motion-reduce:animate-none
                "
              />

              {isReg ? 'Creating account...' : 'Signing in...'}
            </>
          ) : (
            isReg ? 'Create account' : 'Sign in'
          )}
        </button>
      </form>

      {/* Switch authentication mode */}
      <div
        className="
          mt-6 text-center text-sm
          text-[var(--oy-text-muted)]
        "
      >
        {isReg
          ? 'Already have an account?'
          : 'New to OnlyYou?'}

        {' '}

        <button
          type="button"
          onClick={toggleMode}
          disabled={isLoading}
          className="
            font-semibold
            text-[var(--oy-accent)]
            underline-offset-4
            hover:underline
            disabled:opacity-50
          "
        >
          {isReg ? 'Sign in' : 'Create an account'}
        </button>
      </div>

      {/* Always visible preview notice */}
      <TermsNotice />
    </section>
  );
};

export default Panel;