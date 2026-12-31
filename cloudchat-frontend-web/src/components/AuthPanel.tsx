import { useState } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { registerUser, loginUser } from '../hooks/useAuth';
import { useAuthStore } from '../state/useAuthStore';
import { useNavigate } from 'react-router-dom';

interface AuthFormValues {
  username: string;
  password: string;
  email?: string;
}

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
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const toggleMode = () => {
    setReg((prev) => !prev);
    setServerError(null);
    setStatusMessage(null);
    clearErrors();
    resetField('email');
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
        const regResponse = await registerUser({ email, username, password });
        const hasToken = Boolean(regResponse.data?.accessToken);

        if (hasToken) {
          setAuth(regResponse.data, { email, username });
          navigate('/dashboard');
          return;
        }

        // Backend /api/auth/register returns 201 Created without a TokenDTO body;
        // attempt immediate login so the user still lands on /dashboard seamlessly.
        try {
          const loginResponse = await loginUser({ username, password });
          setAuth(loginResponse.data, { email, username });
          navigate('/dashboard');
        } catch {
          setReg(false);
          setStatusMessage('Account created. Please sign in with your credentials.');
        }
      } else {
        const response = await loginUser({ username, password });
        if (!response.data?.accessToken) {
          setServerError('Authentication succeeded without an access token.');
          return;
        }
        setAuth(response.data, { username });
        navigate('/dashboard');
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const msg =
          (error.response?.data as { message?: string } | undefined)?.message ||
          error.message ||
          'Authentication request failed.';
        setServerError(msg);
      } else {
        setServerError('Unexpected error while authenticating.');
      }
    } finally {
      setLoading(false);
    }
  };

  return !isLoading ? (
    <div className="flex flex-col items-center bg-transparent">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5 w-full max-w-64 p-4 sm:p-8"
      >
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/40 bg-red-950/70 px-3 py-2 text-xs text-red-200"
          >
            {serverError}
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-950/70 px-3 py-2 text-xs text-emerald-200"
          >
            {statusMessage}
          </div>
        )}

        <div>
          <input
            placeholder="username"
            autoComplete="username"
            {...register('username', {
              required: 'Username is required',
              minLength: { value: 3, message: 'Min length is 3' },
              maxLength: { value: 10, message: 'Max length is 10' },
              setValueAs: (v: string) => v?.trim() ?? '',
            })}
            type="text"
            className="border p-2.5 rounded-2xl bg-amber-50 w-full text-gray-900"
          />
          {errors.username && (
            <p className="text-red-400 mt-1 text-xs font-medium tracking-wide">
              {errors.username.message}
            </p>
          )}
        </div>

        <div>
          <input
            placeholder="password"
            autoComplete={isReg ? 'new-password' : 'current-password'}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Min length is 8' },
              maxLength: { value: 15, message: 'Max length is 15' },
            })}
            type="password"
            className="border p-2.5 rounded-2xl bg-amber-50 w-full text-gray-900"
          />
          {errors.password && (
            <p className="text-red-400 mt-1 text-xs font-medium tracking-wide">
              {errors.password.message}
            </p>
          )}
        </div>

        {isReg && (
          <div>
            <input
              placeholder="email"
              autoComplete="email"
              {...register('email', {
                required: isReg ? 'Email is required' : false,
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
                setValueAs: (v: string) => v?.trim() ?? '',
              })}
              type="email"
              className="border p-2.5 rounded-2xl bg-amber-50 w-full text-gray-900"
            />
            {errors.email && (
              <p className="text-red-400 mt-1 text-xs font-medium tracking-wide">
                {errors.email.message}
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          className="bg-blue-600 rounded-full text-white p-2 cursor-pointer font-medium hover:bg-blue-800 transition"
        >
          {isReg ? 'Create Account' : 'Sign In'}
        </button>
      </form>

      <div className="flex justify-end items-center mt-2">
        <button
          type="button"
          onClick={toggleMode}
          className="text-sm text-white underline cursor-pointer"
        >
          {isReg ? 'Already Registered? Login' : 'Not Registered? Register'}
        </button>
      </div>
    </div>
  ) : (
    <div className="text-white font-medium">Loading...</div>
  );
};

export default Panel;