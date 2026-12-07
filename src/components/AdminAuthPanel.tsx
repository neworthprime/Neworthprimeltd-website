import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { ADMIN_USERNAME } from '../data/companyData';
import {
  AdminAuthStatus,
  AuthUser,
  bootstrapAdminAccount,
  confirmAdminPasswordReset,
  fetchAdminAuthStatus,
  loginAdminAccount,
  requestAdminPasswordReset,
} from '../services/siteContentService';

interface AdminAuthPanelProps {
  onAuthenticated: (user: AuthUser) => void;
  title?: string;
  subtitle?: string;
}

type AuthMode = 'login' | 'activate' | 'reset';

export function AdminAuthPanel({
  onAuthenticated,
  title = 'Administrator Sign-In',
  subtitle = 'Only the authorized Neworth Prime Limited Administrator (admin@neworthprimeltd.com) may manage website content, divisions, farm photos, and official staff accounts.',
}: AdminAuthPanelProps) {
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [mode, setMode] = useState<AuthMode>('login');

  // Login / Bootstrap fields
  const [username, setUsername] = useState(ADMIN_USERNAME);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Reset fields
  const [resetChannel, setResetChannel] = useState<'sms' | 'email'>('sms');
  const [recoveryTarget, setRecoveryTarget] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    fetchAdminAuthStatus()
      .then((res) => {
        if (!active) return;
        setStatus(res);
        setUsername(res.username || ADMIN_USERNAME);
        setMode(res.initialized ? 'login' : 'activate');
      })
      .catch(() => {
        if (!active) return;
        setMode('login');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleActivate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (username.trim().toLowerCase() !== ADMIN_USERNAME) {
      setError(`Administrator username must be ${ADMIN_USERNAME}.`);
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bootstrapAdminAccount(username.trim().toLowerCase(), password);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to activate administrator account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!username.trim() || !password) {
      setError('Enter your administrator username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginAdminAccount(username.trim().toLowerCase(), password);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestResetCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!recoveryTarget.trim()) {
      setError(
        resetChannel === 'sms'
          ? 'Enter your registered recovery phone number (+233...).'
          : 'Enter your registered recovery email address.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestAdminPasswordReset(resetChannel, recoveryTarget.trim());
      setOtpSent(true);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await confirmAdminPasswordReset(resetChannel, otpCode.trim(), newPassword);
      if (res.envOverrideWarning) {
        setNotice(res.envOverrideWarning);
        setOtpSent(false);
        setMode('login');
      } else if (res.user) {
        onAuthenticated(res.user);
      } else {
        setNotice('Password updated. You can now sign in with your new password.');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify reset code.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingStatus) {
    return (
      <div className="bg-white border border-stone-200 rounded-lg p-8 text-center text-xs text-stone-500">
        Checking administrator security status...
      </div>
    );
  }

  return (
    <div className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8 max-w-md mx-auto space-y-5">
      <div className="text-center space-y-2">
        <div className="w-11 h-11 rounded-lg bg-[#080D1B] text-[#D4AA54] mx-auto flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <p className="font-mono text-[11px] text-[#B58938] tracking-wider uppercase">
          RESTRICTED ADMINISTRATIVE CONSOLE
        </p>
        <h3 className="font-display text-3xl font-semibold text-[#080D1B]">
          {mode === 'activate'
            ? 'Activate Admin Access'
            : mode === 'reset'
              ? 'Reset Admin Password'
              : title}
        </h3>
        <p className="text-xs text-stone-600 leading-relaxed">{subtitle}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="px-3.5 py-2.5 text-xs text-red-900 bg-red-50 border border-red-200 rounded-md"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="px-3.5 py-2.5 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md flex items-start gap-2"
        >
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {mode === 'activate' && (
        <form onSubmit={handleActivate} className="space-y-4">
          <div className="px-3.5 py-2.5 text-xs bg-[#FAF9F6] border border-stone-200 rounded-md text-stone-700 leading-relaxed">
            First-time setup: confirm your administrator password for{' '}
            <span className="font-mono font-semibold text-[#080D1B]">{ADMIN_USERNAME}</span> to
            secure site editing access. Once activated, this setup closes permanently.
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Administrator Username
            </label>
            <input
              type="email"
              readOnly
              value={username}
              className="w-full px-3 py-2 text-sm font-mono bg-stone-100 border border-stone-300 rounded-md text-stone-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Set Administrator Password *
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your chosen admin password"
                className="w-full px-3 py-2 pr-10 text-sm bg-white border border-stone-300 rounded-md"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-[#080D1B] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Confirm Password *
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5 text-[#D4AA54]" />
            <span>{submitting ? 'Activating...' : 'Activate Administrator Access'}</span>
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setMode('reset');
              }}
              className="text-xs font-medium text-[#1B4332] hover:underline cursor-pointer"
            >
              Recover / Reset Password via SMS or Email
            </button>
          </div>
        </form>
      )}

      {mode === 'login' && (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Administrator Username
            </label>
            <input
              type="email"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={ADMIN_USERNAME}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Administrator Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="w-full px-3 py-2 pr-10 text-sm bg-white border border-stone-300 rounded-md"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-[#080D1B] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5 text-[#D4AA54]" />
            <span>{submitting ? 'Signing In...' : 'Sign In as Administrator'}</span>
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setOtpSent(false);
                setMode('reset');
              }}
              className="text-xs font-medium text-[#1B4332] hover:underline cursor-pointer"
            >
              Forgot Password? Reset via SMS or Email
            </button>
          </div>
        </form>
      )}

      {mode === 'reset' && (
        <div className="space-y-4">
          {/* Recovery Channel Selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setResetChannel('sms');
                setRecoveryTarget('');
                setOtpSent(false);
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
                resetChannel === 'sms'
                  ? 'bg-[#080D1B] text-white border-[#080D1B]'
                  : 'bg-[#FAF9F6] text-stone-700 border-stone-300'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>SMS Recovery</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setResetChannel('email');
                setRecoveryTarget('');
                setOtpSent(false);
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
                resetChannel === 'email'
                  ? 'bg-[#080D1B] text-white border-[#080D1B]'
                  : 'bg-[#FAF9F6] text-stone-700 border-stone-300'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email Recovery</span>
            </button>
          </div>

          {!otpSent ? (
            <form onSubmit={handleRequestResetCode} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {resetChannel === 'sms'
                    ? `Confirm Registered SMS Number (${status?.maskedPhone || '+233 ••• ••• 2250'})`
                    : `Confirm Registered Recovery Email (${status?.maskedEmail || 'ch••••••@live.com'})`}
                </label>
                <input
                  type={resetChannel === 'sms' ? 'tel' : 'email'}
                  required
                  value={recoveryTarget}
                  onChange={(e) => setRecoveryTarget(e.target.value)}
                  placeholder={resetChannel === 'sms' ? '+233243002250' : 'charles.entsuah@live.com'}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-md"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-md cursor-pointer disabled:opacity-50"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#D4AA54]" />
                <span>{submitting ? 'Sending Code...' : 'Send 6-Digit Reset Code'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmReset} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  6-Digit Verification Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-3 py-2 text-sm font-mono tracking-widest bg-white border border-stone-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  New Administrator Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#080D1B] hover:bg-[#162038] rounded-md cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5 text-[#D4AA54]" />
                <span>{submitting ? 'Resetting...' : 'Verify & Reset Password'}</span>
              </button>
            </form>
          )}

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setOtpSent(false);
                setMode(status?.initialized ? 'login' : 'activate');
              }}
              className="text-xs font-medium text-stone-600 hover:text-[#080D1B] underline cursor-pointer"
            >
              Back to Administrator {status?.initialized ? 'Sign In' : 'Activation'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
