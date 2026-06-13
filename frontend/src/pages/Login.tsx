import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { AlertCircle, Coins, LogIn, PlayCircle } from 'lucide-react';

export default function Login() {
  const queryClient = useQueryClient();
  const [oauthError, setOauthError] = useState('');
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const googleRedirectUri =
    (import.meta.env.VITE_GOOGLE_REDIRECT_URI as string | undefined) ||
    `${window.location.origin}/login`;
  const googleScopes = (
    (import.meta.env.VITE_GOOGLE_SCOPES as string | undefined) ||
    'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email'
  ).split(/\s+/);

  const formatOAuthError = (error: string, description?: string | null) => {
    const normalized = error.toLowerCase();
    if (normalized === 'access_denied') {
      return 'Google blocked the sign-in because this account is not added as a test user, or the consent screen is still in testing mode.';
    }
    if (normalized === 'redirect_uri_mismatch') {
      return 'The redirect URI in Google Cloud Console does not exactly match the app callback URL.';
    }
    if (normalized === 'invalid_request') {
      return 'Google rejected the request payload. Check the client ID, redirect URI, and consent screen configuration.';
    }
    return description || error;
  };

  const loginMutation = useMutation({
    mutationFn: api.loginGoogle,
    onSuccess: () => {
      queryClient.invalidateQueries();
      window.location.href = '/dashboard';
    },
    onError: (err) => alert('Login failed: ' + err.message),
  });

  const demoMutation = useMutation({
    mutationFn: api.connectCalendar,
    onSuccess: () => {
      queryClient.invalidateQueries();
      window.location.href = '/dashboard';
    },
    onError: (err) => alert('Demo sign-in failed: ' + err.message),
  });

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');
      const error = params.get('error');
      const errorDescription = params.get('error_description');
      if (error) {
        setOauthError(formatOAuthError(error, errorDescription));
        window.history.replaceState(null, '', window.location.pathname);
        return;
      }
      if (accessToken) {
        localStorage.setItem('google_access_token', accessToken);
        window.history.replaceState(null, '', window.location.pathname);
        loginMutation.mutate(accessToken);
      }
    }
  }, [loginMutation]);

  const handleGoogleLogin = () => {
    if (!googleClientId) {
      setOauthError('Google OAuth client ID is not configured. Add VITE_GOOGLE_CLIENT_ID to frontend/.env.local, then restart Vite.');
      return;
    }
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${googleClientId}&redirect_uri=${encodeURIComponent(googleRedirectUri)}&response_type=token&scope=${encodeURIComponent(googleScopes.join(' '))}&prompt=consent`;
    window.location.href = authUrl;
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f1419] p-4">
      <div className="card w-full max-w-md p-8 text-center">
        <div className="mb-6 flex justify-center">
          <div className="rounded-xl bg-blue-500/15 p-3">
            <Coins className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        <h1 className="mb-2 text-2xl font-semibold text-white">CostIntel</h1>
        <p className="mb-8 text-sm text-slate-400">
          AI-powered calendar-to-cost attribution platform
        </p>

        <div className="mb-6 space-y-3">
          {oauthError && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-800/50 bg-amber-900/20 p-3 text-left text-xs text-amber-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{oauthError}</span>
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loginMutation.isPending}
            className="btn-primary flex w-full items-center justify-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {loginMutation.isPending ? 'Connecting...' : 'Sign in with Google'}
          </button>

          <button
            onClick={() => demoMutation.mutate()}
            disabled={demoMutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-6 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
          >
            <PlayCircle className="h-4 w-4" />
            {demoMutation.isPending ? 'Opening demo...' : 'Continue with demo calendar'}
          </button>
        </div>

        <p className="text-xs text-slate-600">
          Google sign-in requires an authorized OAuth client for this local URL.
        </p>
      </div>
    </div>
  );
}
