import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import BackButton from '../components/BackButton';
import CloseButton from '../components/CloseButton';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const completed = params.get('completed') === '1';

  return (
    <main className="grid min-h-screen place-items-center bg-[hsl(var(--background))] px-4 py-10 text-[hsl(var(--foreground))]">
      <section className="w-full max-w-md rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-8 text-center shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <BackButton fallback="/login" />
          <CloseButton label="Close password reset page" />
        </div>
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]">
          {completed ? <CheckCircle2 className="size-7" /> : <KeyRound className="size-7" />}
        </div>
        {completed ? (
          <>
            <h1 className="mt-5 font-serif text-3xl font-semibold">Password updated</h1>
            <p className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">Your password has been changed successfully. Sign in with your new password.</p>
          </>
        ) : (
          <>
            <h1 className="mt-5 font-serif text-3xl font-semibold">Reset your password</h1>
            <p className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">Start from the sign-in page and choose “Forgot password?”. Open the email link to choose a new password securely.</p>
          </>
        )}
        <Link to="/" className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[hsl(var(--primary))] font-semibold text-[hsl(var(--primary-foreground))]">Return to sign in</Link>
      </section>
    </main>
  );
}
