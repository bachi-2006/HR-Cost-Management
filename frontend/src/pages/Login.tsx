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
      queryClient.invalidateQueries(); // Refresh auth queries
      window.location.href = '/dashboard';
    },
    onError: (err) => {
      alert('Login failed: ' + err.message);
    }
  });

  const demoMutation = useMutation({
    mutationFn: api.connectCalendar,
    onSuccess: () => {
      queryClient.invalidateQueries();
      window.location.href = '/dashboard';
    },
    onError: (err) => {
      alert('Demo sign-in failed: ' + err.message);
    }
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
        // Clean URL hash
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
    <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center p-4">
      {/* Decorative gradient glowing spheres */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md glass-panel p-8 rounded-3xl text-center relative z-10">
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-indigo-600/20 border border-indigo-500/30 rounded-2xl">
            <Coins className="w-10 h-10 text-indigo-400" />
          </div>
        </div>

        <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">CostIntel</h1>
        <p className="text-slate-400 text-sm mb-8 font-medium">
          AI-Powered Calendar-to-Cost Attribution & Workforce Intelligence Platform
        </p>

        <div className="space-y-4 mb-6">
          {oauthError && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3 text-left text-xs text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{oauthError}</span>
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loginMutation.isPending}
            className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold rounded-2xl transition-all duration-200 cursor-pointer shadow-lg shadow-indigo-600/20"
          >
            <LogIn className="w-5 h-5" />
            {loginMutation.isPending ? 'Connecting...' : 'Sign In with Google'}
          </button>

          <button
            onClick={() => demoMutation.mutate()}
            disabled={demoMutation.isPending}
            className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-white/5 hover:bg-white/10 disabled:opacity-50 text-slate-200 font-semibold rounded-2xl transition-all duration-200 cursor-pointer border border-white/10"
          >
            <PlayCircle className="w-5 h-5" />
            {demoMutation.isPending ? 'Opening Demo...' : 'Continue with Demo Calendar'}
          </button>
        </div>

        <div className="text-xs text-slate-500">
          Google sign-in requires an authorized OAuth client for this local URL.
        </div>
      </div>
    </div>
  );
}
