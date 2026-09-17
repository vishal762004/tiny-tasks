/** Display task completion as a circular progress indicator. */
function ProgressRing({ rate }) {
  return (
    <div
      className="relative grid size-[92px] shrink-0 place-items-center rounded-full"
      style={{ background: `conic-gradient(hsl(var(--accent)) ${rate}%, hsl(var(--muted)) 0)` }}
      data-testid="progress-ring"
      aria-label={`${rate}% complete`}
    >
      <div className="grid size-[72px] place-items-center rounded-full bg-[hsl(var(--card))]">
        <span className="font-serif text-[1.55rem] font-semibold tracking-[-0.04em] text-[hsl(var(--foreground))]">
          {rate}%
        </span>
      </div>
    </div>
  );
}

export default ProgressRing;
