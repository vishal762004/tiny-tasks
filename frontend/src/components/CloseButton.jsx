import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function CloseButton({ onClose, to = '/', label = 'Close', disabled = false, className = '', 'data-testid': testId }) {
  const navigate = useNavigate();

  function handleClose() {
    if (disabled) return;
    if (onClose) {
      onClose();
      return;
    }
    navigate(to, { replace: true });
  }

  return (
    <button
      type="button"
      onClick={handleClose}
      disabled={disabled}
      aria-label={label}
      title={label}
      data-testid={testId}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <X className="size-5" />
    </button>
  );
}
