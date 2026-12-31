import { useEffect, useState } from 'react';
import { Mail, MessageCircle, Phone, ShieldCheck } from 'lucide-react';

const SUPPORT_EMAIL = 'tinytasks.notifications@gmail.com';
const SUPPORT_PHONE_DISPLAY = '+91 76578 81959';
const SUPPORT_PHONE_LINK = '+917657881959';
const MAX_MESSAGE_LENGTH = 1800;

const SUPPORT_TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'problem', label: 'Report a problem' },
  { value: 'account', label: 'Account or sign-in help' },
  { value: 'suggestion', label: 'Suggest a feature' },
  { value: 'privacy', label: 'Privacy concern' },
];

const inputClassName = 'mt-2 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--card)/.75)] px-3.5 py-3 text-sm text-[hsl(var(--foreground))] outline-none transition focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.08)]';

export default function HelpContactSection({ user }) {
  const [form, setForm] = useState({
    name: '',
    email: user?.email || '',
    topic: 'general',
    message: '',
  });
  const [validationError, setValidationError] = useState('');
  const [preparedEmail, setPreparedEmail] = useState('');

  useEffect(() => {
    if (user?.email) {
      setForm((current) => ({
        ...current,
        email: current.email || user.email,
      }));
    }
  }, [user?.email]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setValidationError('');
    setPreparedEmail('');
  }

  function prepareSupportEmail(event) {
    event.preventDefault();

    const replyEmail = form.email.trim();
    const message = form.message.trim();
    const selectedTopic = SUPPORT_TOPICS.find((topic) => topic.value === form.topic);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyEmail)) {
      setValidationError('Enter a valid email address so we can reply.');
      return;
    }
    if (!selectedTopic) {
      setValidationError('Choose a support topic before continuing.');
      return;
    }
    if (message.length < 10) {
      setValidationError('Please add a little more detail (at least 10 characters).');
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      setValidationError(`Keep your message under ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    const emailBody = [
      'Tiny Tasks support request',
      `Topic: ${selectedTopic.label}`,
      `Name: ${form.name.trim() || 'Not provided'}`,
      `Reply email: ${replyEmail}`,
      '',
      message,
      '',
      'Sent from the Tiny Tasks Help & Contact page.',
    ].join('\n');

    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Tiny Tasks — ${selectedTopic.label}`)}&body=${encodeURIComponent(emailBody)}`;
    setPreparedEmail(mailto);
    setValidationError('');
  }

  return (
    <section id="help-contact" className="scroll-mt-24 border-t border-[hsl(var(--border))] bg-[hsl(var(--card)/.4)] px-5 py-16 sm:px-8 lg:py-20" aria-labelledby="help-contact-heading">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary))]">Here when you need us</p>
          <h2 id="help-contact-heading" className="mt-3 font-serif text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">Help & Contact</h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[hsl(var(--muted-foreground))]">Have a question, spotted a problem or thought of a way to make Tiny Tasks better? Choose a topic and send us a note. You can also contact the Tiny Tasks team directly.</p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <a href={`mailto:${SUPPORT_EMAIL}`} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-4 transition-colors hover:border-[hsl(var(--primary)/.35)]">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[hsl(var(--accent)/.35)] text-[hsl(var(--primary))]"><Mail className="size-5" /></span>
              <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Email</span><span className="mt-1 block break-all text-sm font-semibold">{SUPPORT_EMAIL}</span></span>
            </a>
            <a href={`tel:${SUPPORT_PHONE_LINK}`} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-4 transition-colors hover:border-[hsl(var(--primary)/.35)]">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[hsl(var(--accent)/.35)] text-[hsl(var(--primary))]"><Phone className="size-5" /></span>
              <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Phone</span><span className="mt-1 block text-sm font-semibold">{SUPPORT_PHONE_DISPLAY}</span></span>
            </a>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background)/.75)] p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[hsl(var(--primary))]" />
            <p className="text-xs leading-6 text-[hsl(var(--muted-foreground))]">Please do not include passwords, one-time codes, verification links or other sign-in secrets in a support message.</p>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5 shadow-[0_18px_50px_hsl(163_24%_18%_/_0.06)] sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.4)] text-[hsl(var(--primary))]"><MessageCircle className="size-5" /></span>
            <div><h3 className="font-serif text-2xl font-semibold">Send us a message</h3><p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">A few details will help us understand your request.</p></div>
          </div>

          <form className="mt-6 space-y-4" onSubmit={prepareSupportEmail} noValidate>
            <div>
              <label htmlFor="support-topic" className="text-sm font-semibold">What can we help with?</label>
              <select id="support-topic" value={form.topic} onChange={(event) => updateField('topic', event.target.value)} className={inputClassName}>
                {SUPPORT_TOPICS.map((topic) => <option key={topic.value} value={topic.value}>{topic.label}</option>)}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="support-name" className="text-sm font-semibold">Your name <span className="font-normal text-[hsl(var(--muted-foreground))]">(optional)</span></label>
                <input id="support-name" type="text" autoComplete="name" maxLength={80} value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="How should we address you?" className={inputClassName} />
              </div>
              <div>
                <label htmlFor="support-email" className="text-sm font-semibold">Reply email <span className="font-normal text-[hsl(var(--muted-foreground))]">(required)</span></label>
                <input id="support-email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={(event) => updateField('email', event.target.value)} placeholder="you@example.com" className={inputClassName} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-3"><label htmlFor="support-message" className="text-sm font-semibold">Your message <span className="font-normal text-[hsl(var(--muted-foreground))]">(required)</span></label><span className="text-xs tabular-nums text-[hsl(var(--muted-foreground))]">{form.message.length}/{MAX_MESSAGE_LENGTH}</span></div>
              <textarea id="support-message" required rows={5} maxLength={MAX_MESSAGE_LENGTH} value={form.message} onChange={(event) => updateField('message', event.target.value)} placeholder="Tell us what happened or what you would like to see…" className={`${inputClassName} resize-y`} />
            </div>

            {validationError && <p className="rounded-xl border border-[hsl(var(--destructive)/.25)] bg-[hsl(var(--destructive)/.06)] px-3.5 py-3 text-sm text-[hsl(var(--destructive))]" role="alert">{validationError}</p>}

            {preparedEmail ? (
              <div className="rounded-2xl border border-[hsl(var(--primary)/.25)] bg-[hsl(var(--accent)/.13)] p-4" role="status" aria-live="polite">
                <p className="text-sm font-semibold text-[hsl(var(--foreground))]">Your message is ready.</p>
                <p className="mt-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">Open your email app and press Send to submit it. Tiny Tasks has not received or stored this message yet.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={preparedEmail} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[hsl(var(--primary))] px-4 py-2 text-sm font-semibold text-[hsl(var(--primary-foreground))]">Open email app</a>
                  <button type="button" onClick={() => setPreparedEmail('')} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[hsl(var(--border))] px-4 py-2 text-sm font-semibold">Edit message</button>
                </div>
              </div>
            ) : (
              <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-5 py-3 text-sm font-semibold text-[hsl(var(--primary-foreground))] shadow-sm transition-transform hover:-translate-y-0.5">Prepare email <Mail className="size-4" /></button>
            )}
          </form>
          <p className="mt-4 text-xs leading-5 text-[hsl(var(--muted-foreground))]">Your message is prepared in your own email app. The form does not save your message or send it automatically.</p>
        </div>
      </div>
    </section>
  );
}
