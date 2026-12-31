import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import BackButton from '../components/BackButton';
import CloseButton from '../components/CloseButton';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const completed = params.get('completed') === '1';

  async function checkVerification() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await verifyEmail();
      if (result.user) {
        navigate('/app', { replace: true });
        return;
      }
      setNotice(result.message || 'Your email has been verified. Sign in to continue.');
    } catch (verificationError) {
      setError(verificationError.message || 'We could not confirm your email yet.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[hsl(var(--background))] px-4 py-10 text-[hsl(var(--foreground))]">
      <section className="w-full max-w-md rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-8 text-center shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <BackButton fallback="/login" />
          <CloseButton label="Close verification page" />
        </div>
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]">
          {completed ? <CheckCircle2 className="size-7" /> : <MailCheck className="size-7" />}
        </div>
        <h1 className="mt-5 font-serif text-3xl font-semibold">{completed ? 'Email verification complete' : 'Verify your email'}</h1>
        <p className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">
          {completed
            ? 'Firebase has accepted your email verification link. If you opened the email on this same browser, refresh your account status below. If you used another device, return to sign in.'
            : 'Open the newest verification email sent by Tiny Tasks. The secure link will bring you back here after verification.'}
        </p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-5 rounded-xl border border-[hsl(var(--primary)/.2)] bg-[hsl(var(--primary)/.06)] p-3 text-sm">{notice}</p>}
        {completed && (
          <button type="button" disabled={busy} onClick={checkVerification} className="mt-6 h-11 w-full rounded-xl bg-[hsl(var(--primary))] font-semibold text-[hsl(var(--primary-foreground))] disabled:opacity-60">
            {busy ? 'Checking…' : 'Refresh account status'}
          </button>
        )}
        <Link to="/" className="mt-5 inline-block text-sm font-semibold text-[hsl(var(--primary))]">Return to sign in</Link>
      </section>
    </main>
  );
}
