import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import BackButton from '../components/BackButton';
import CloseButton from '../components/CloseButton';

export default function AuthPage({ onClose, initialMode = 'login' } = {}) {
  const { user, loading, login, register, googleLogin, resendVerification, forgotPassword, emulatorMode } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);

  if (loading) return <div className={onClose ? 'fixed inset-0 z-50 grid place-items-center bg-black/40 px-4' : 'grid min-h-screen place-items-center'}>Loading your workspace…</div>;
  if (user) return <Navigate to="/app" replace />;

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);

    try {
      if (mode === 'register') {
        const result = await register({ name, email, password });
        setEmail(result.email || email.trim());
        setPassword('');
        setMode('login');
        setVerificationPending(true);
        setNotice(result.message);
      } else if (mode === 'forgot') {
        const result = await forgotPassword(email);
        setNotice(result.message);
      } else {
        await login({ email, password });
        navigate('/app', { replace: true });
      }
    } catch (submitError) {
      if (submitError.accountCreated) {
        setMode('login');
        setPassword('');
        setVerificationPending(true);
        setNotice('Your account was created, but the verification email could not be sent. Use Resend verification email below.');
      }
      if (submitError.code === 'auth/email-not-verified') setVerificationPending(true);
      setError(submitError.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleLogin() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await googleLogin();
      navigate('/app', { replace: true });
    } catch (googleError) {
      setError(googleError.message || 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResendVerification() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const result = await resendVerification(email);
      setNotice(result.message);
      setVerificationPending(true);
    } catch (resendError) {
      setError(resendError.message || 'Unable to resend the verification email.');
    } finally {
      setBusy(false);
    }
  }

  function closeAuth() {
    if (busy) return;
    if (onClose) {
      onClose();
    } else {
      navigate('/', { replace: true });
    }
  }

  const heading = mode === 'register' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back';
  const description = mode === 'register'
    ? (emulatorMode ? 'Create a local test account. The Auth Emulator prints a verification link in its terminal instead of sending email.' : 'Create your private workspace. We will email you a verification link before your first sign-in.')
    : mode === 'forgot'
      ? (emulatorMode ? 'Enter your local test account email. The Auth Emulator prints a password-reset link in its terminal.' : 'Enter your account email. We will send a secure password-reset link if an account exists.')
      : '';

  return (
    <main className={onClose ? 'fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[hsl(163_24%_18%_/.52)] px-4 py-6 backdrop-blur-sm' : 'grid min-h-screen place-items-center bg-[hsl(var(--background))] px-4 py-10 text-[hsl(var(--foreground))]'} onMouseDown={onClose ? (event) => { if (event.target === event.currentTarget) onClose(); } : undefined}>
      <section className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-7 shadow-xl sm:p-9">
        {!onClose && <BackButton fallback="/" className="mb-4" />}
        <CloseButton onClose={closeAuth} label="Close sign in" disabled={busy} className="absolute right-4 top-4" />
        <div className="mb-7 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"><Sprout className="size-6" /></span>
          <div>
            <p className="font-serif text-2xl font-semibold">tiny tasks</p>

          </div>
        </div>

        <h1 className="font-serif text-3xl font-semibold">{heading}</h1>
        {description && <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">{description}</p>}

        <form onSubmit={submit} className="mt-7 space-y-4">
          {mode === 'register' && (
            <label className="block text-sm font-medium">Name
              <input required maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-transparent px-3" />
            </label>
          )}

          <label className="block text-sm font-medium">Email
            <input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-transparent px-3" />
          </label>

          {mode !== 'forgot' && (
            <label className="block text-sm font-medium">Password
              <input required type="password" minLength={8} maxLength={128} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-transparent px-3" />
              <span className="mt-1 block text-xs text-[hsl(var(--muted-foreground))]">Use at least 8 characters.</span>
            </label>
          )}

          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl border border-[hsl(var(--primary)/.2)] bg-[hsl(var(--primary)/.06)] p-3 text-sm">{notice}</p>}

          <button disabled={busy} className="h-11 w-full rounded-xl bg-[hsl(var(--primary))] font-semibold text-[hsl(var(--primary-foreground))] disabled:opacity-60">
            {busy ? 'Please wait…' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <button type="button" disabled={busy} onClick={() => { setMode('forgot'); setError(''); setNotice(''); }} className="font-semibold text-[hsl(var(--primary))]">Forgot password?</button>
            {verificationPending && (
              <button type="button" disabled={busy || !email.trim()} onClick={handleResendVerification} className="font-semibold text-[hsl(var(--primary))]">Resend verification email</button>
            )}
          </div>
        )}

        {mode === 'login' && !emulatorMode && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-[hsl(var(--muted-foreground))]"><span className="h-px flex-1 bg-[hsl(var(--border))]" />OR<span className="h-px flex-1 bg-[hsl(var(--border))]" /></div>
            <button type="button" disabled={busy} onClick={handleGoogleLogin} className="h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-white font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">Continue with Google</button>
          </>
        )}

        <p className="mt-6 text-center text-sm text-[hsl(var(--muted-foreground))]">
          {mode === 'register' ? 'Already have an account?' : mode === 'forgot' ? 'Remembered your password?' : 'New to Tiny Tasks?'}{' '}
          <button type="button" disabled={busy} onClick={() => { setMode(mode === 'register' || mode === 'forgot' ? 'login' : 'register'); setError(''); setNotice(''); }} className="font-semibold text-[hsl(var(--primary))]">
            {mode === 'register' || mode === 'forgot' ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </section>
    </main>
  );
}
