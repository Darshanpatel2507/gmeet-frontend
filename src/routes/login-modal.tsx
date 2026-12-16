import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';

interface LoginModalProps {
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onClose }) => {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle(rememberMe);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Google sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email, password, fullName, rememberMe);
      } else {
        await signInWithEmail(email, password, rememberMe);
      }
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address first to reset your password.');
      return;
    }
    try {
      await resetPassword(email);
      setInfoMsg('Password reset link sent to your email.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not send reset email.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1B32]/55 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-md glass-modal rounded-3xl p-8 overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="btn-glass-light absolute top-6 right-6 w-8 h-8 rounded-full flex items-center justify-center text-outline hover:text-navy-dark"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Ambient Glow in Card */}
        <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-secondary-fixed/40 blur-3xl"></div>
        <div className="pointer-events-none absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-primary-fixed/40 blur-3xl"></div>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-[#26415E] flex items-center justify-center text-white shadow-md mb-1">
            <span className="material-symbols-outlined text-[26px]">auto_awesome</span>
          </div>
          <h2 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">
            {isSignUp ? 'Create Notetaker Account' : 'Sign in to Notetaker'}
          </h2>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            Botless AI assistant for Google Meet & Calendar
          </p>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isSubmitting}
          className="w-full flex items-center justify-center gap-3 px-6 py-3.5 rounded-full btn-glass-light font-headline-md text-body-md mb-6 disabled:opacity-60"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span className="font-bold">Continue with Google</span>
        </button>

        {/* Divider */}
        <div className="relative flex items-center justify-center mb-6">
          <div className="w-full border-t border-outline-variant/30"></div>
          <span className="absolute bg-surface-card px-3 text-outline font-label-sm text-[12px] uppercase">
            or email
          </span>
        </div>

        {errorMsg && (
          <div className="mb-4 px-4 py-2.5 rounded-2xl bg-error-container/70 text-on-error-container text-[13px] font-medium">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="mb-4 px-4 py-2.5 rounded-2xl bg-emerald-100 text-emerald-900 text-[13px] font-medium">
            {infoMsg}
          </div>
        )}

        {/* Email & Password (Firebase Auth) */}
        <form onSubmit={handleEmailAuth} className="space-y-4 mb-6">
          {isSignUp && (
            <div>
              <label className="block font-label-md text-navy-dark text-[13px] mb-1.5">Full name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full bg-surface-container-low text-on-surface placeholder:text-outline text-body-md px-4 py-2.5 rounded-full border border-outline-variant/30 outline-none focus:ring-2 focus:ring-primary-container transition-all"
              />
            </div>
          )}

          <div>
            <label className="block font-label-md text-navy-dark text-[13px] mb-1.5">Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full bg-surface-container-low text-on-surface placeholder:text-outline text-body-md px-4 py-2.5 rounded-full border border-outline-variant/30 outline-none focus:ring-2 focus:ring-primary-container transition-all"
            />
          </div>

          <div>
            <label className="block font-label-md text-navy-dark text-[13px] mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-surface-container-low text-on-surface placeholder:text-outline text-body-md px-4 py-2.5 rounded-full border border-outline-variant/30 outline-none focus:ring-2 focus:ring-primary-container transition-all"
            />
          </div>

          <div className="flex items-center justify-between text-body-sm text-[13px] pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-on-surface-variant">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-primary focus:ring-primary-container"
              />
              <span>Remember device for 30 days</span>
            </label>
            <a href="#" onClick={handleForgotPassword} className="text-primary font-semibold hover:underline">
              Forgot?
            </a>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-full btn-glass-primary font-headline-md text-body-md disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in...' : isSignUp ? 'Create Account' : 'Sign In with Email'}
          </button>

          <p className="text-center text-[13px] text-on-surface-variant pt-1">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => {
                setIsSignUp((prev) => !prev);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="text-primary font-semibold hover:underline"
            >
              {isSignUp ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </form>

        {/* Trust Footer */}
        <div className="pt-4 border-t border-outline-variant/20 text-center">
          <div className="inline-flex items-center gap-1.5 text-outline font-body-sm text-[12px]">
            <span className="material-symbols-outlined text-[16px] text-primary">verified_user</span>
            <span>Firebase Auth • AWS RDS encrypted storage</span>
          </div>
        </div>
      </div>
    </div>
  );
};
