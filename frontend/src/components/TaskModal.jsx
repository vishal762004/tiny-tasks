import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

// Shared create/edit form. The parent decides whether the form creates or updates a task.
function TaskModal({ open, editingTodo, detail, busy, error, onClose, onSubmit }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');

  // When the selected task changes, copy its values into the editable form.
  useEffect(() => {
    if (open) {
      setTitle(editingTodo?.title ?? '');
      setDescription(editingTodo?.description ?? '');
      setPriority(editingTodo?.priority ?? 'medium');
      setDueDate(editingTodo?.dueDate ?? '');
    }
  }, [editingTodo, open]);

  if (!open) return null;

  const isEditing = Boolean(editingTodo);
  // The UI blocks invalid titles before making a network request.
  const canSubmit = title.trim().length > 0 && title.trim().length <= 160;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[hsl(163_24%_18%_/_0.38)] p-0 backdrop-blur-[2px] sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="task-modal-title" data-testid="dialog-task">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close task dialog" onClick={onClose} data-testid="button-close-task-overlay" />
      <form
        className="relative w-full max-w-xl rounded-t-[1.5rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5 shadow-[0_24px_70px_hsl(163_24%_18%_/_0.2)] sm:rounded-[1.5rem] sm:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit || busy) return;
          onSubmit({ title: title.trim(), description: description.trim() || null, priority, dueDate: dueDate || null });
        }}
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">{isEditing ? 'Refine the note' : 'A small step'}</p>
            <h2 id="task-modal-title" className="font-serif text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--foreground))]">{isEditing ? 'Edit task' : 'New task'}</h2>
            {isEditing && detail && <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">Last touched {new Date(detail.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]" aria-label="Close task dialog" data-testid="button-close-task">
            <X className="size-5" />
          </button>
        </div>
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[hsl(var(--foreground))]">What needs doing?</span>
            <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="Make it easy to start" className="h-12 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-4 text-[hsl(var(--foreground))] outline-none transition-shadow placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.1)]" data-testid="input-task-title" />
            <span className="mt-1.5 block text-right text-[11px] text-[hsl(var(--muted-foreground))]">{title.length}/160</span>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[hsl(var(--foreground))]">A little context <span className="font-normal text-[hsl(var(--muted-foreground))]">(optional)</span></span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={300} rows={3} placeholder="A detail your future self will appreciate" className="w-full resize-none rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background))] p-4 text-sm leading-5 text-[hsl(var(--foreground))] outline-none transition-shadow placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.1)]" data-testid="input-task-description" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[hsl(var(--foreground))]">Energy</span>
              <select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 text-sm text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.1)]" data-testid="select-task-priority">
                <option value="low">Low lift</option>
                <option value="medium">Worth doing</option>
                <option value="high">Important</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[hsl(var(--foreground))]">Due date <span className="font-normal text-[hsl(var(--muted-foreground))]">(optional)</span></span>
              <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 text-sm text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.1)]" data-testid="input-task-due-date" />
            </label>
          </div>
          {error && <p className="rounded-lg bg-[hsl(var(--destructive)/.1)] px-3 py-2 text-sm text-[hsl(var(--destructive))]" role="alert" data-testid="status-task-mutation-error">{error}</p>}
        </div>
        <div className="mt-7 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]" data-testid="button-cancel-task">Not now</button>
          <button type="submit" disabled={!canSubmit || busy} className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50" data-testid="button-save-task">
            {busy ? 'Saving...' : isEditing ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default TaskModal;
