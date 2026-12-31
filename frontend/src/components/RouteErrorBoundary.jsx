import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const title = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText || 'Request error'}`
    : 'Something went wrong';
  const detail = import.meta.env.DEV
    ? (error instanceof Error ? error.message : String(error || 'Unknown route error'))
    : '';

  return (
    <main className="grid min-h-screen place-items-center bg-[hsl(var(--background))] px-5 py-12 text-[hsl(var(--foreground))]">
      <section className="w-full max-w-lg rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-8 text-center shadow-sm" role="alert">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Tiny Tasks</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-[hsl(var(--muted-foreground))]">This screen could not be displayed. Your saved tasks have not been intentionally changed. Return home or reload the page to try again.</p>
        {detail && <pre className="mt-5 max-h-40 overflow-auto rounded-xl bg-[hsl(var(--muted))] p-3 text-left text-xs">{detail}</pre>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/" className="rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]">Return home</Link>
          <button type="button" onClick={() => window.location.reload()} className="rounded-xl border border-[hsl(var(--border))] px-4 py-2.5 text-sm font-semibold">Reload page</button>
        </div>
      </section>
    </main>
  );
}
