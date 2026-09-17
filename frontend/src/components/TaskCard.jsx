import { CalendarDays, Check, Flag, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

// Keep display labels in one place so the database values stay simple.
const priorityCopy = {
  low: 'Low lift',
  medium: 'Worth doing',
  high: 'Important',
};

// Convert the API date string into a short, human-readable label.
function dateLabel(date) {
  if (!date) return 'No date';
  const value = new Date(`${date}T12:00:00`);
  if (Number.isNaN(value.getTime())) return date;
  return value.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Compare date-only values at local midnight to avoid timezone surprises.
function isOverdue(todo) {
  if (!todo.dueDate || todo.completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${todo.dueDate}T23:59:59`).getTime() < today.getTime();
}

// Present one task and expose the actions supplied by the parent.
function TaskCard({ todo, onToggle, onEdit, onDelete }) {
  const overdue = isOverdue(todo);
  return (
    <article
      className={`group flex items-start gap-3.5 rounded-[1.15rem] border bg-[hsl(var(--card))] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_hsl(163_24%_18%_/_0.07)] sm:gap-4 sm:p-5 ${todo.completed ? 'border-[hsl(var(--card-border))] opacity-65' : 'border-[hsl(var(--card-border))]'}`}
      data-testid={`card-task-${todo.id}`}
    >
      <button
        type="button"
        onClick={() => onToggle(todo)}
        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] ${todo.completed ? 'check-pop border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]' : 'border-[hsl(var(--input))] bg-transparent text-transparent hover:border-[hsl(var(--primary))]'}`}
        aria-label={todo.completed ? `Mark ${todo.title} active` : `Complete ${todo.title}`}
        data-testid={`button-toggle-task-${todo.id}`}
      >
        <Check className="size-3.5 stroke-[3]" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <h3 className={`font-medium leading-6 tracking-[-0.01em] ${todo.completed ? 'text-[hsl(var(--muted-foreground))] line-through' : 'text-[hsl(var(--foreground))]'}`} data-testid={`text-task-title-${todo.id}`}>
            {todo.title}
          </h3>
          <div className="flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
            <button type="button" onClick={() => onEdit(todo)} className="rounded-md p-1.5 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]" aria-label={`Edit ${todo.title}`} data-testid={`button-edit-task-${todo.id}`}>
              <Pencil className="size-3.5" />
            </button>
            <button type="button" onClick={() => onDelete(todo)} className="rounded-md p-1.5 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--destructive)/.1)] hover:text-[hsl(var(--destructive))]" aria-label={`Delete ${todo.title}`} data-testid={`button-delete-task-${todo.id}`}>
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
        {todo.description && <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-5 text-[hsl(var(--muted-foreground))]" data-testid={`text-task-description-${todo.id}`}>{todo.description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-[hsl(var(--muted-foreground))]">
          <span className={`inline-flex items-center gap-1.5 ${todo.priority === 'high' ? 'text-[hsl(var(--destructive))]' : todo.priority === 'medium' ? 'text-[hsl(25_69%_50%)]' : ''}`} data-testid={`status-task-priority-${todo.id}`}>
            <Flag className="size-3" />
            {priorityCopy[todo.priority]}
          </span>
          {todo.dueDate && (
            <span className={`inline-flex items-center gap-1.5 ${overdue ? 'text-[hsl(var(--destructive))]' : ''}`} data-testid={`status-task-due-${todo.id}`}>
              <CalendarDays className="size-3" />
              {overdue ? 'Overdue' : dateLabel(todo.dueDate)}
            </span>
          )}
        </div>
      </div>
      <button type="button" onClick={() => onEdit(todo)} className="mt-0.5 rounded-md p-1 text-[hsl(var(--muted-foreground))] opacity-100 transition-colors hover:bg-[hsl(var(--muted))] sm:opacity-0 sm:group-hover:opacity-100" aria-label={`More options for ${todo.title}`} data-testid={`button-more-task-${todo.id}`}>
        <MoreHorizontal className="size-5" />
      </button>
    </article>
  );
}

export default TaskCard;