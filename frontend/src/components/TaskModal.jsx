import { useEffect, useState } from 'react';
import { formatDateOnly, getLocalDateString } from '../utils/dateOnly';
import { TASK_PRIORITY_LABELS } from '../utils/taskPriority';
import CloseButton from './CloseButton';
import SelectMenu from './SelectMenu';
import { formatTaskTime } from '../utils/taskTime';

// Shared create/edit form. New due dates cannot be set in the past.
function TaskModal({ open, editingTodo, detail, busy, error, onClose, onSubmit, readOnly = false }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [dateChanged, setDateChanged] = useState(false);
  const today = getLocalDateString();

  useEffect(() => {
    if (!open) return undefined;

    // Keep the page behind the dialog stationary while the form scrolls.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, busy, onClose]);

  useEffect(() => {
    if (open) {
      setTitle(editingTodo?.title ?? '');
      setDescription(editingTodo?.description ?? '');
      setPriority(editingTodo?.priority ?? 'medium');
      setDueDate(editingTodo?.dueDate ?? '');
      setDueTime(editingTodo?.dueTime ?? '');
      setDateChanged(false);
    }
  }, [editingTodo, open]);

  if (!open) return null;

  if (readOnly && editingTodo) {
    const task = detail || editingTodo;
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[hsl(163_24%_18%_/_0.38)] p-2 backdrop-blur-[2px] sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="task-modal-title" data-testid="dialog-task-details">
        <section className="relative my-auto w-full max-w-xl rounded-[1.5rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5 shadow-[0_24px_70px_hsl(163_24%_18%_/_0.2)] sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div><p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Task details</p><h2 id="task-modal-title" className="font-serif text-3xl font-semibold tracking-[-0.04em]">{task.title}</h2></div>
            <CloseButton onClose={onClose} label="Close task details" disabled={false} />
          </div>
          {task.description && <p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-[hsl(var(--muted-foreground))]">{task.description}</p>}
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-[hsl(var(--muted))] px-3 py-1.5">{TASK_PRIORITY_LABELS[task.priority] || 'Worth doing'}</span>
            {task.dueDate && <span className="rounded-full bg-[hsl(var(--muted))] px-3 py-1.5">Due {formatDateOnly(task.dueDate)}</span>}
            {task.dueTime && <span className="rounded-full bg-[hsl(var(--muted))] px-3 py-1.5">{formatTaskTime(task.dueTime)}</span>}
            {task.completed && <span className="rounded-full bg-[hsl(var(--primary)/.1)] px-3 py-1.5 text-[hsl(var(--primary))]">Completed</span>}
          </div>
          <div className="mt-7 flex justify-end"><button type="button" onClick={onClose} className="rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]">Close</button></div>
        </section>
      </div>
    );
  }

  const isEditing = Boolean(editingTodo);
  const existingPastDueDate = Boolean(
    isEditing && editingTodo?.dueDate && editingTodo.dueDate < today && !dateChanged,
  );
  const dateInputValue = existingPastDueDate ? '' : dueDate;
  const submittedDueDate = existingPastDueDate ? editingTodo.dueDate : (dueDate || null);
  const canSubmit = title.trim().length > 0 && title.trim().length <= 160;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto overscroll-contain bg-[hsl(163_24%_18%_/_0.38)] p-2 backdrop-blur-[2px] sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="task-modal-title" data-testid="dialog-task">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close task dialog" onClick={onClose} data-testid="button-close-task-overlay" />
      <form
        className="relative my-auto max-h-[calc(100dvh-1rem)] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-[1.5rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5 shadow-[0_24px_70px_hsl(163_24%_18%_/_0.2)] sm:max-h-[calc(100dvh-2.5rem)] sm:rounded-[1.5rem] sm:p-7"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit || busy) return;
          onSubmit({
            title: title.trim(),
            description: description.trim() || null,
            priority,
            dueDate: submittedDueDate,
            dueTime: dueTime || null,
          });
        }}
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">{isEditing ? 'Refine the note' : 'A small step'}</p>
            <h2 id="task-modal-title" className="font-serif text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--foreground))]">{isEditing ? 'Edit task' : 'New task'}</h2>
            {isEditing && detail && <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">Last touched {new Date(detail.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>}
          </div>
          <CloseButton onClose={onClose} label="Close task dialog" disabled={busy} data-testid="button-close-task" />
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
            <SelectMenu
              label="Priority"
              value={priority}
              onChange={setPriority}
              testId="select-task-priority"
              options={[
                { value: 'low', label: 'Low lift', description: 'An easy place to begin' },
                { value: 'medium', label: 'Worth doing', description: 'Steady, everyday progress' },
                { value: 'high', label: 'Important', description: 'Give this extra attention' },
                { value: 'very-important', label: 'Very Important', description: 'Eligible for your task email reminder' },
              ]}
            />

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[hsl(var(--foreground))]">Due date <span className="font-normal text-[hsl(var(--muted-foreground))]">(optional)</span></span>
              <input
                type="date"
                value={dateInputValue}
                min={today}
                onChange={(event) => {
                  setDateChanged(true);
                  setDueDate(event.target.value);
                }}
                className="h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 text-sm text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.1)]"
                data-testid="input-task-due-date"
              />
              {existingPastDueDate ? (
                <span className="mt-1.5 block text-xs text-[hsl(var(--muted-foreground))]">
                  Existing due date: {formatDateOnly(editingTodo.dueDate)}. Choose today or later to reschedule, or leave unchanged to keep it.
                  <button type="button" onClick={() => { setDateChanged(true); setDueDate(''); }} className="ml-1 font-semibold text-[hsl(var(--primary))]">Remove date</button>
                </span>
              ) : (
                <span className="mt-1.5 block text-xs text-[hsl(var(--muted-foreground))]">Choose today or a future date. Past dates are disabled.</span>
              )}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectMenu
              label="Time of day"
              value={dueTime}
              onChange={setDueTime}
              testId="select-task-time"
              placeholder="No specific time"
              displayValue={(value) => `Exact time · ${formatTaskTime(value)}`}
              options={[
                { value: '', label: 'No specific time', description: 'Leave the task flexible' },
                { value: '08:00', label: 'Morning · 8:00 AM', description: 'Start with a fresh mind' },
                { value: '13:00', label: 'Afternoon · 1:00 PM', description: 'After the morning rush' },
                { value: '18:00', label: 'Evening · 6:00 PM', description: 'A gentle end-of-day nudge' },
                { value: '20:00', label: 'Night · 8:00 PM', description: 'Wrap up before the day ends' },
              ]}
            />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[hsl(var(--foreground))]">Or choose an exact time</span>
              <input type="time" value={dueTime} onChange={(event) => setDueTime(event.target.value)} className="h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 text-sm text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.1)]" data-testid="input-task-time" />
              <span className="mt-1.5 block text-xs text-[hsl(var(--muted-foreground))]">For example, 8:00 AM or 7:30 PM.</span>
            </label>
          </div>

          {error && <p className="rounded-lg bg-[hsl(var(--destructive)/.1)] px-3 py-2 text-sm text-[hsl(var(--destructive))]" role="alert" data-testid="status-task-mutation-error">{error}</p>}
        </div>

        <div className="mt-7 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]" data-testid="button-cancel-task">Cancel</button>
          <button type="submit" disabled={!canSubmit || busy} className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50" data-testid="button-save-task">
            {busy ? 'Saving...' : isEditing ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default TaskModal;
