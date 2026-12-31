import { useEffect, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Circle, Clock3, Leaf, LockKeyhole, Plus, Sparkles, Sprout, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import AuthPage from './AuthPage';
import PwaInstallButton from '../components/PwaInstallButton';
import CloseButton from '../components/CloseButton';
import HelpContactSection from '../components/HelpContactSection';

const sampleTasks = [
  { title: 'Plan the week ahead', detail: 'Choose the three things that matter most.', tag: 'Important', done: false },
  { title: 'Take a proper lunch break', detail: 'Step away from the screen for a little while.', tag: 'Low lift', done: true },
  { title: 'Send the project update', detail: 'A quick note to keep everyone in the loop.', tag: 'Worth doing', done: false },
];

export default function PublicHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState(null);
  const [showWorkspacePreview, setShowWorkspacePreview] = useState(false);

  useEffect(() => {
    const sectionId = window.location.hash.slice(1);
    if (!sectionId) return undefined;
    const frameId = window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  function openAuth(mode = 'register') {
    if (user) {
      navigate('/app');
      return;
    }
    setAuthMode(mode);
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <header className="sticky top-0 z-50 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-[hsl(var(--border)/.75)] bg-[hsl(var(--background)/.94)] px-5 py-3 shadow-[0_4px_18px_hsl(163_24%_18%_/_0.04)] backdrop-blur-xl sm:px-8 lg:px-10">
        <a href="/" className="flex shrink-0 items-center gap-3" aria-label="Tiny Tasks home">
          <span className="grid size-10 place-items-center rounded-2xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"><Sprout className="size-6" /></span>
          <span><span className="block font-serif text-2xl font-semibold leading-none">tiny tasks</span><span className="mt-1 block text-[10px] tracking-[0.16em] text-[hsl(var(--muted-foreground))]">MAKE ROOM FOR WHAT MATTERS</span></span>
        </a>
        <nav className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:w-auto sm:flex-nowrap sm:justify-end" aria-label="Main navigation">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5 lg:gap-6">
            <a href="#how-it-works" className="whitespace-nowrap text-xs font-medium text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--foreground))] sm:text-sm">How it works</a>
            <a href="#about" className="whitespace-nowrap text-xs font-medium text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--foreground))] sm:text-sm">About</a>
            <a href="#help-contact" className="whitespace-nowrap text-xs font-medium text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--foreground))] sm:text-sm">Help &amp; Contact</a>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <PwaInstallButton />
            {user ? (
              <button type="button" onClick={() => navigate('/app')} className="whitespace-nowrap rounded-xl bg-[hsl(var(--primary))] px-3 py-2.5 text-xs font-semibold text-[hsl(var(--primary-foreground))] sm:px-4 sm:text-sm">Open workspace</button>
            ) : (
              <>
                <button type="button" onClick={() => openAuth('login')} className="whitespace-nowrap rounded-xl px-2 py-2 text-xs font-semibold hover:text-[hsl(var(--primary))] sm:text-sm">Sign in</button>
                <button type="button" onClick={() => openAuth('register')} className="whitespace-nowrap rounded-xl bg-[hsl(var(--primary))] px-3 py-2.5 text-xs font-semibold text-[hsl(var(--primary-foreground))] shadow-sm transition-transform hover:-translate-y-0.5 sm:px-4 sm:text-sm">Get started</button>
              </>
            )}
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.02fr_.98fr] lg:gap-16 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="pointer-events-none absolute -left-40 top-8 size-96 rounded-full bg-[hsl(var(--accent)/.28)] blur-3xl" />
        <div className="relative z-10 max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.7)] px-3.5 py-2 text-xs font-semibold text-[hsl(var(--primary))]"><Sparkles className="size-3.5" /> A little more calm, a little less clutter</div>
          <h1 className="font-serif text-5xl font-semibold leading-[1.06] tracking-[-0.055em] sm:text-6xl lg:text-7xl">Your day, <span className="italic text-[hsl(var(--primary))]">one small</span> thing at a time.</h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-[hsl(var(--muted-foreground))] sm:text-lg">A calmer way to keep track of what needs doing. See your day clearly, focus on what matters, and make steady progress without the noise.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setShowWorkspacePreview(true)} className="inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-5 py-3.5 text-sm font-semibold text-[hsl(var(--primary-foreground))] shadow-[0_6px_0_hsl(164_30%_18%_/_0.12)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_0_hsl(164_30%_18%_/_0.12)]">Explore the workspace <ArrowRight className="size-4" /></button>
            <a href="#how-it-works" className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.5)] px-5 py-3.5 text-sm font-semibold transition-colors hover:bg-[hsl(var(--card))]">Explore the features</a>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[hsl(var(--muted-foreground))]">
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-4 text-[hsl(var(--primary))]" /> Simple and focused</span>
            <span className="inline-flex items-center gap-2"><LockKeyhole className="size-4 text-[hsl(var(--primary))]" /> Private personal tasks</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
          <div className="absolute -right-8 -top-8 size-36 rounded-full bg-[hsl(var(--accent)/.4)] blur-2xl" />
          <div className="absolute -bottom-8 -left-8 size-40 rounded-full bg-[hsl(var(--primary)/.10)] blur-2xl" />
          <div id="try-it" className="relative rotate-[1deg] rounded-[2rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5 shadow-[0_28px_90px_hsl(163_24%_18%_/_0.12)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">A fresh start</p><h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.04em]">Today at a glance</h2><p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">A little progress adds up.</p></div>
              <span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.45)] text-[hsl(var(--primary))]"><Leaf className="size-5" /></span>
            </div>
            <div className="mt-7 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[hsl(var(--background))] p-3"><p className="text-2xl font-semibold tabular-nums">03</p><p className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">Example tasks</p></div>
              <div className="rounded-2xl bg-[hsl(var(--background))] p-3"><p className="text-2xl font-semibold tabular-nums">01</p><p className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">Completed</p></div>
              <div className="rounded-2xl bg-[hsl(var(--background))] p-3"><p className="text-2xl font-semibold tabular-nums">02</p><p className="mt-1 text-[11px] text-[hsl(var(--muted-foreground))]">In progress</p></div>
            </div>
            <div className="mt-6 flex items-center justify-between"><p className="text-sm font-semibold">A few small steps</p><span className="text-xs text-[hsl(var(--muted-foreground))]">Preview</span></div>
            <div className="mt-3 space-y-2.5">
              {sampleTasks.map((task) => <div key={task.title} className="flex items-start gap-3 rounded-2xl border border-[hsl(var(--card-border))] p-3.5"><span className="mt-0.5 text-[hsl(var(--primary))]">{task.done ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}</span><div className="min-w-0 flex-1"><p className={`text-sm font-semibold ${task.done ? 'text-[hsl(var(--muted-foreground))] line-through' : ''}`}>{task.title}</p><p className="mt-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{task.detail}</p></div><span className="hidden rounded-full bg-[hsl(var(--accent)/.35)] px-2.5 py-1 text-[10px] font-medium text-[hsl(var(--primary))] sm:inline">{task.tag}</span></div>)}
            </div>
            <button onClick={() => openAuth('register')} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[hsl(var(--primary)/.35)] bg-[hsl(var(--accent)/.15)] px-4 py-3 text-sm font-semibold text-[hsl(var(--primary))] transition-colors hover:bg-[hsl(var(--accent)/.3)]"><Plus className="size-4" /> Add a task</button>
            <p className="mt-3 text-center text-[10px] text-[hsl(var(--muted-foreground))]">Preview only · Create a free account when you are ready to add your own task</p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 border-y border-[hsl(var(--border))] bg-[hsl(var(--card)/.45)] px-5 py-16 sm:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary))]">Less overwhelm, more momentum</p><h2 className="mt-3 font-serif text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">Everything you need. Nothing you don't.</h2><p className="mt-4 text-sm leading-7 text-[hsl(var(--muted-foreground))]">A thoughtfully simple space to turn intentions into small, doable steps.</p></div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <article className="rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-6"><span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.4)] text-[hsl(var(--primary))]"><Target className="size-5" /></span><h3 className="mt-5 font-serif text-2xl font-semibold">Find your focus</h3><p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">Keep your tasks together, search your list, and focus on what's next.</p></article>
            <article className="rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-6"><span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.4)] text-[hsl(var(--primary))]"><Clock3 className="size-5" /></span><h3 className="mt-5 font-serif text-2xl font-semibold">Make time visible</h3><p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">Add due dates and priorities so important things don't get lost.</p></article>
            <article className="rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-6"><span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.4)] text-[hsl(var(--primary))]"><Check className="size-5" /></span><h3 className="mt-5 font-serif text-2xl font-semibold">Notice your progress</h3><p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">Mark tasks complete and see the little wins adding up.</p></article>
          </div>
          <div className="mt-12 text-center"><button onClick={() => openAuth('register')} className="inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-5 py-3.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]">Start with one small task <ArrowRight className="size-4" /></button></div>
        </div>
      </section>

      <section id="about" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:py-20" aria-labelledby="about-heading">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary))]">ABOUT TINY TASKS</p>
            <h2 id="about-heading" className="mt-3 font-serif text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">Make room for what matters.</h2>
            <p className="mt-5 text-sm leading-7 text-[hsl(var(--muted-foreground))] sm:text-base">Tiny Tasks is a thoughtful place to organise everyday responsibilities. Keep your tasks together, set due dates and priorities, and see completed work add up. The idea is simple: make planning feel calmer and more manageable, one small step at a time.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <article className="rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-6"><span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.4)] text-[hsl(var(--primary))]"><Target className="size-5" /></span><h3 className="mt-5 font-serif text-xl font-semibold">Keep your day together</h3><p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">Capture what needs doing in one clear, personal workspace.</p></article>
            <article className="rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-6"><span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.4)] text-[hsl(var(--primary))]"><Clock3 className="size-5" /></span><h3 className="mt-5 font-serif text-xl font-semibold">Give important things room</h3><p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">Use due dates and priorities to make the next step easier to see.</p></article>
            <article className="rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-6"><span className="grid size-11 place-items-center rounded-2xl bg-[hsl(var(--accent)/.4)] text-[hsl(var(--primary))]"><CheckCircle2 className="size-5" /></span><h3 className="mt-5 font-serif text-xl font-semibold">Notice your progress</h3><p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">Look back on finished tasks and recognise the small wins along the way.</p></article>
          </div>
        </div>
      </section>

      <HelpContactSection user={user} />

      <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-[hsl(var(--muted-foreground))] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <span className="font-serif text-lg font-semibold text-[hsl(var(--foreground))]">tiny tasks</span>
        <span>Make room for what matters.</span>
        <a href="https://sagius.app" target="_blank" rel="noreferrer" className="text-[10px] opacity-65 hover:opacity-100">Quote source: Sagius · CC BY 4.0</a>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer navigation">
          <a href="#about" className="hover:text-[hsl(var(--foreground))]">About</a>
          <a href="#help-contact" className="hover:text-[hsl(var(--foreground))]">Help & Contact</a>
          <a href={`mailto:tinytasks.notifications@gmail.com`} className="hover:text-[hsl(var(--foreground))]">Email Tiny Tasks</a>
        </nav>
      </footer>

      {showWorkspacePreview && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="workspace-preview-title" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowWorkspacePreview(false); }}>
          <section className="my-6 w-full max-w-2xl rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--primary))]">Interactive demo</p><h2 id="workspace-preview-title" className="mt-2 font-serif text-3xl font-semibold">Explore your workspace</h2><p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">This preview uses example tasks only. Nothing here is saved to an account.</p></div><CloseButton onClose={() => setShowWorkspacePreview(false)} label="Close workspace preview" className="border border-[hsl(var(--border))]" /></div>
            <div className="mt-6 grid grid-cols-3 gap-3"><div className="rounded-2xl bg-[hsl(var(--background))] p-3"><p className="text-2xl font-semibold">03</p><p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">Example tasks</p></div><div className="rounded-2xl bg-[hsl(var(--background))] p-3"><p className="text-2xl font-semibold">01</p><p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">Completed</p></div><div className="rounded-2xl bg-[hsl(var(--background))] p-3"><p className="text-2xl font-semibold">02</p><p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">In progress</p></div></div>
            <div className="mt-5 space-y-3">{sampleTasks.map((task) => <div key={task.title} className="flex items-start gap-3 rounded-2xl border border-[hsl(var(--card-border))] p-4"><span className="mt-0.5 text-[hsl(var(--primary))]">{task.done ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}</span><div className="min-w-0 flex-1"><p className={`text-sm font-semibold ${task.done ? 'line-through text-[hsl(var(--muted-foreground))]' : ''}`}>{task.title}</p><p className="mt-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{task.detail}</p></div><span className="rounded-full bg-[hsl(var(--accent)/.35)] px-2.5 py-1 text-[10px] font-medium text-[hsl(var(--primary))]">{task.tag}</span></div>)}</div>
            <button type="button" onClick={() => { setShowWorkspacePreview(false); openAuth('register'); }} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-3.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]"><Plus className="size-4" /> Create an account to add your own tasks</button><p className="mt-3 text-center text-xs text-[hsl(var(--muted-foreground))]">Demo only · Your own tasks stay private in your account.</p>
          </section>
        </div>
      )}
      {authMode && <AuthPage initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </main>
  );
}
