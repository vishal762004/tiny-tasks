import { CalendarDays, Check, Circle, Clock3, LoaderCircle, Pencil, Trash2 } from 'lucide-react';
import { formatTaskTime, isTaskOverdue } from '../utils/taskTime';
import { TASK_PRIORITY_LABELS } from '../utils/taskPriority';

function dateLabel(date) {
  if (!date) return 'No date';
  const value = new Date(`${date}T12:00:00`);
  if (Number.isNaN(value.getTime())) return date;
  return value.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function TaskCard({ todo, onToggle, onEdit, onDelete, isToggling = false }) {
  const overdue = isTaskOverdue(todo);

  return (
    <article
      className={`group flex items-start gap-3 rounded-2xl border bg-[hsl(var(--card)/.92)] p-4 shadow-[0_4px_18px_hsl(163_24%_18%_/.035)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[hsl(var(--primary)/.24)] hover:shadow-[0_14px_32px_hsl(163_24%_18%_/.08)] sm:gap-4 sm:p-5 ${todo.completed ? 'border-[hsl(var(--primary)/.2)] bg-[hsl(var(--primary)/.035)]' : 'border-[hsl(var(--card-border))]'}`}
      data-testid={`card-task-${todo.id}`}
    >
      <button
        type="button"
        onClick={() => onToggle(todo)}
        disabled={isToggling}
        className={`mt-0.5 inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] disabled:cursor-wait disabled:opacity-65 ${todo.completed
          ? 'border-[hsl(var(--primary)/.22)] bg-[hsl(var(--primary)/.1)] text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary)/.15)]'
          : 'border-[hsl(var(--primary)/.22)] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-sm hover:-translate-y-0.5 hover:shadow-md'}`}
        aria-label={isToggling ? `Saving ${todo.title}` : todo.completed ? `Reopen ${todo.title}` : `Mark ${todo.title} complete`}
        aria-pressed={todo.completed}
        data-testid={`button-toggle-task-${todo.id}`}
      >
        {isToggling ? <LoaderCircle className="size-4 animate-spin" /> : todo.completed ? <Check className="size-4 stroke-[3]" /> : <Circle className="size-4" />}
        <span>{isToggling ? 'Saving' : todo.completed ? 'Reopen' : 'Complete'}</span>
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <h3 className={`min-w-0 flex-1 font-semibold leading-6 tracking-[-0.015em] ${todo.completed ? 'text-[hsl(var(--muted-foreground))] line-through decoration-[hsl(var(--primary)/.45)]' : 'text-[hsl(var(--foreground))]'}`} data-testid={`text-task-title-${todo.id}`}>
            {todo.title}
          </h3>
          <div className="flex shrink-0 items-center gap-1 sm:opacity-50 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            {!todo.completed && <button type="button" onClick={() => onEdit(todo)} className="grid size-8 place-items-center rounded-lg text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]" aria-label={`Edit ${todo.title}`} data-testid={`button-edit-task-${todo.id}`}>
              <Pencil className="size-4" />
            </button>}
            <button type="button" onClick={() => onDelete(todo)} className="grid size-8 place-items-center rounded-lg text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--destructive)/.1)] hover:text-[hsl(var(--destructive))]" aria-label={`Delete ${todo.title}`} data-testid={`button-delete-task-${todo.id}`}>
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>

        {todo.description && <p className="mt-1 max-w-2xl text-sm leading-5 text-[hsl(var(--muted-foreground))]" data-testid={`text-task-description-${todo.id}`}>{todo.description}</p>}

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${todo.priority === 'very-important' ? 'bg-[hsl(var(--destructive)/.09)] text-[hsl(var(--destructive))]' : todo.priority === 'high' ? 'bg-[hsl(25_69%_50%/.1)] text-[hsl(25_69%_43%)]' : todo.priority === 'medium' ? 'bg-[hsl(var(--accent)/.25)] text-[hsl(var(--foreground))]' : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'}`} data-testid={`status-task-priority-${todo.id}`}>
            {TASK_PRIORITY_LABELS[todo.priority] || 'Worth doing'}
          </span>
          {todo.dueDate && (
            <span className={`inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--muted)/.7)] px-2.5 py-1 ${overdue ? 'text-[hsl(var(--destructive))]' : 'text-[hsl(var(--muted-foreground))]'}`} data-testid={`status-task-due-${todo.id}`}>
              <CalendarDays className="size-3.5" />
              {overdue ? 'Overdue' : dateLabel(todo.dueDate)}
            </span>
          )}
          {todo.dueTime && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--muted)/.7)] px-2.5 py-1 text-[hsl(var(--muted-foreground))]" data-testid={`status-task-time-${todo.id}`}>
              <Clock3 className="size-3.5" />
              {formatTaskTime(todo.dueTime)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default TaskCard;
