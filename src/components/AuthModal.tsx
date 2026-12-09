import React, { useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { PublicUser } from '../types/bookloop';

interface AuthModalProps {
  initialMode?: 'login' | 'register' | 'reset';
  onClose: () => void;
  onSuccess: (token: string, user: PublicUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode = 'login',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onSuccess(res.token, res.user);
      } else if (mode === 'register') {
        const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, location, bio }),
        });
        onSuccess(res.token, res.user);
      } else if (resetStep === 'request') {
        const res = await apiRequest<{ message: string; previewResetCode?: string }>(
          '/api/auth/reset-request',
          {
            method: 'POST',
            body: JSON.stringify({ email }),
          }
        );
        setNotice(res.message);
        if (res.previewResetCode) {
          setPreviewCode(res.previewResetCode);
        }
        setResetStep('confirm');
      } else {
        const res = await apiRequest<{ message: string }>('/api/auth/reset-confirm', {
          method: 'POST',
          body: JSON.stringify({ email, code: resetCode, newPassword: password }),
        });
        setNotice(res.message);
        setMode('login');
        setResetStep('request');
        setPassword('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoReader(userId: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: PublicUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ userId }),
      });
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign into demo account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1B241E]">
              {mode === 'login'
                ? 'Welcome back to BOOKLOOP'
                : mode === 'register'
                  ? 'Join the community shelf'
                  : 'Reset your password'}
            </h2>
            <p className="mt-1 text-sm text-[#556158]">
              {mode === 'login'
                ? 'Sign in to propose swaps, buy books, and message readers.'
                : mode === 'register'
                  ? 'Create a reader profile to list books and track exchanges.'
                  : 'Enter your email to generate a 6-digit password reset code.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-2 rounded-lg text-[#556158] hover:bg-[#EFE9DD] hover:text-[#1B241E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-1 p-1 bg-[#EFE9DD] rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'login' ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs' : 'text-[#556158]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'register' ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs' : 'text-[#556158]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('reset');
              setError('');
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'reset' ? 'bg-[#FAF7F2] text-[#1B241E] shadow-xs' : 'text-[#556158]'
            }`}
          >
            Reset Password
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[#C25E38]/40 bg-[#F7EAE4] px-3.5 py-2.5 text-xs text-[#7D351B]">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-4 rounded-lg border border-[#1B4332]/30 bg-[#E6EFEA] px-3.5 py-2.5 text-xs text-[#1B4332]">
            {notice}
            {previewCode && (
              <span className="block mt-1 font-mono font-medium">
                Verification code: {previewCode}
              </span>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#1B241E] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Nora Alvarez"
                  className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1B241E] mb-1">City / Location</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Seattle, WA"
                  className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1B241E] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reader@example.com"
              className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          {mode === 'reset' && resetStep === 'confirm' && (
            <div>
              <label className="block text-xs font-medium text-[#1B241E] mb-1">6-Digit Code</label>
              <input
                type="text"
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm font-mono focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          )}

          {(mode !== 'reset' || resetStep === 'confirm') && (
            <div>
              <label className="block text-xs font-medium text-[#1B241E] mb-1">
                {mode === 'reset' ? 'New Password (8+ characters)' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#1B241E] mb-1">
                Short Reader Bio (optional)
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your favourite genres or reading habits..."
                className="w-full rounded-lg border border-[#DED6C8] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#2D6A4F] transition-colors disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Reader Account'
                  : resetStep === 'request'
                    ? 'Send Reset Code'
                    : 'Update Password'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#DED6C8]">
          <p className="text-xs text-[#556158] mb-2.5">
            Instant community preview accounts (Maya &amp; Hannah have active swaps &amp; shelves):
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoReader('usr_maya')}
              className="rounded-lg border border-[#DED6C8] bg-[#F4EFE6] px-3 py-2 text-xs font-medium text-[#1B241E] hover:border-[#1B4332] transition-colors"
            >
              Demo: Maya Lin
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoReader('usr_hannah')}
              className="rounded-lg border border-[#DED6C8] bg-[#F4EFE6] px-3 py-2 text-xs font-medium text-[#1B241E] hover:border-[#1B4332] transition-colors"
            >
              Demo: Hannah Okafor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
