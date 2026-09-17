import { useEffect, useState } from 'react';
import {
  ArchiveX,
  CheckCircle2,
  Circle,
  Inbox,
  ListFilter,
  Plus,
  Search,
  Sprout,
} from 'lucide-react';
import ProgressRing from '../components/ProgressRing';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import TaskSkeleton from '../components/TaskSkeleton';
import * as todoService from '../services/todoService';
import { useTodos } from '../store/TodoContext';

// Format a database date for the UI without shifting it to another timezone.
function dateLabel(date) {
  if (!date) return 'No date';
  const value = new Date(`${date}T12:00:00`);
  if (Number.isNaN(value.getTime())) return date;
  return value.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Keep technical errors out of the UI and show a useful fallback message instead.
function errorCopy(error) {
  return error?.message || 'Something got tangled. Please try again.';
}

function Home() {
  const { state, dispatch } = useTodos();
  const [status, setStatus] = useState('active');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [detail, setDetail] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [listError, setListError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentLoading, setRecentLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);
  const [flashId, setFlashId] = useState(null);

  // The context stores shared server data; local state controls this page's UI.

  // Load the list using the currently selected status and search text.
  async function loadList() {
    try {
      setListError(null);
      const data = await todoService.getTodos({ search, status });
      dispatch({ type: 'SET_TODOS', todos: data.todos });
    } catch (error) {
      setListError(error);
    }
  }

  // Statistics are loaded separately so the dashboard can keep its own loading state.
  async function loadStats() {
    try {
      setStatsLoading(true);
      const data = await todoService.getStats();
      dispatch({ type: 'SET_STATS', stats: data.stats });
    } finally {
      setStatsLoading(false);
    }
  }

  // The recent section is independent from the main filtered task list.
  async function loadRecent() {
    try {
      setRecentLoading(true);
      const data = await todoService.getRecentTodos(4);
      dispatch({ type: 'SET_RECENT', todos: data.todos });
    } finally {
      setRecentLoading(false);
    }
  }

  // Refresh all dashboard data after a task mutation.
  // allSettled prevents one failed request from hiding the other successful results.
  async function refresh() {
    setLoading(true);
    try {
      await Promise.allSettled([loadList(), loadStats(), loadRecent()]);
    } finally {
      setLoading(false);
    }
  }

  // Reload the list when the user changes the filter or search text.
  useEffect(() => {
    refresh();
  }, [status, search]);

  // Open the editor immediately, then fetch the latest version from the server.
  async function openEdit(todo) {
    setEditingTodo(todo);
    setMutationError(null);
    setDetail(null);
    setModalOpen(true);
    try {
      const data = await todoService.getTodo(todo.id);
      setDetail(data.todo);
    } catch {
      setDetail(todo);
    }
  }

  // Start with a clean form when the user wants to create a new task.
  function openCreate() {
    setEditingTodo(null);
    setDetail(null);
    setMutationError(null);
    setModalOpen(true);
  }

  // Clear modal state so old task data cannot appear in the next form.
  function closeModal() {
    if (busy) return;
    setModalOpen(false);
    setEditingTodo(null);
    setDetail(null);
    setMutationError(null);
  }

  // Create or update a task, then refresh the dashboard from the database.
  async function saveTask(value) {
    setMutationError(null);
    setBusy(true);
    try {
      if (editingTodo) {
        await todoService.updateTodo(editingTodo.id, value);
      } else {
        await todoService.createTodo(value);
      }
      closeModal();
      await refresh();
    } catch (error) {
      setMutationError(errorCopy(error));
    } finally {
      setBusy(false);
    }
  }

  // Toggle completion on the server instead of only changing the local UI.
  async function toggleTask(todo) {
    setFlashId(todo.id);
    window.setTimeout(() => setFlashId(null), 420);
    try {
      await todoService.updateTodo(todo.id, { completed: !todo.completed });
      await refresh();
    } catch (error) {
      setListError(error);
    }
  }

  // Ask for confirmation because deletion cannot be undone from this UI.
  async function removeTask(todo) {
    if (!window.confirm(`Delete "${todo.title}"?`)) return;
    try {
      await todoService.deleteTodo(todo.id);
      await refresh();
    } catch (error) {
      setListError(error);
    }
  }

  // Permanently remove every completed task after user confirmation.
  async function clearDone() {
    if (!window.confirm('Clear all completed tasks?')) return;
    setClearBusy(true);
    try {
      await todoService.clearCompletedTodos();
      await refresh();
    } catch (error) {
      setListError(error);
    } finally {
      setClearBusy(false);
    }
  }

  const tasks = state.todos;
  const stats = state.stats;
  const recentTasks = state.recentTodos;
  const greeting = stats?.active === 0 ? 'You made room.' : stats?.completed ? 'A little progress counts.' : 'One small thing at a time.';

  return (
    <div className="min-h-[100dvh] bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <div className="mx-auto flex min-h-[100dvh] max-w-[1500px]">
        <aside className="hidden w-[250px] shrink-0 flex-col bg-[hsl(var(--sidebar))] px-5 py-7 text-[hsl(var(--sidebar-foreground))] md:flex">
          <div className="flex items-center gap-3 px-2">
            <div className="grid size-9 place-items-center rounded-xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"><Sprout className="size-5" /></div>
            <div><p className="font-serif text-xl font-semibold tracking-[-0.04em]">tiny tasks</p><p className="text-[10px] uppercase tracking-[0.18em] text-[hsl(var(--sidebar-foreground)/.55)]">a quieter list</p></div>
          </div>
          <div className="mt-12">
            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--sidebar-foreground)/.45)]">Your desk</p>
            <nav className="mt-3 space-y-1" aria-label="Task views">
              {['active', 'all', 'completed'].map((item) => (
                <button key={item} type="button" onClick={() => setStatus(item)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${status === item ? 'bg-[hsl(var(--sidebar-accent))] font-semibold text-[hsl(var(--sidebar-accent-foreground))]' : 'text-[hsl(var(--sidebar-foreground)/.68)] hover:bg-[hsl(var(--sidebar-accent)/.6)] hover:text-[hsl(var(--sidebar-foreground))]'}`} data-testid={`button-filter-${item}`}>
                  <span className="flex items-center gap-3">{item === 'active' ? <Circle className="size-4" /> : item === 'completed' ? <CheckCircle2 className="size-4" /> : <Inbox className="size-4" />}<span>{item === 'active' ? 'To do' : item === 'completed' ? 'Finished' : 'Everything'}</span></span>
                  {stats && <span className="text-xs tabular-nums text-[hsl(var(--sidebar-foreground)/.48)]">{item === 'active' ? stats.active : item === 'completed' ? stats.completed : stats.total}</span>}
                </button>
              ))}
            </nav>
          </div>
          <div className="mt-auto rounded-2xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-accent)/.55)] p-4">
            <p className="font-serif text-lg leading-6 text-[hsl(var(--sidebar-foreground))]">“Done is a place you can visit.”</p>
            <p className="mt-3 text-xs leading-5 text-[hsl(var(--sidebar-foreground)/.55)]">Keep the list light enough to come back to tomorrow.</p>
          </div>
        </aside>

        <main className="paper-lines min-w-0 flex-1">
          <header className="flex items-center justify-between px-5 py-6 sm:px-8 lg:px-12 lg:py-8">
            <div className="flex items-center gap-3 md:hidden"><div className="grid size-9 place-items-center rounded-xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"><Sprout className="size-5" /></div><span className="font-serif text-xl font-semibold tracking-[-0.04em]">tiny tasks</span></div>
            <div className="hidden md:block"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--muted-foreground))]">Personal workspace</p><p className="mt-1 font-serif text-xl font-semibold tracking-[-0.035em]">Keep the day kind.</p></div>
            <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))] shadow-[0_5px_0_hsl(164_30%_18%_/_0.12)] transition-all hover:-translate-y-0.5 hover:shadow-[0_7px_0_hsl(164_30%_18%_/_0.12)] active:translate-y-0" data-testid="button-new-task"><Plus className="size-4" /> <span className="hidden sm:inline">New task</span><span className="sm:hidden">Add</span></button>
          </header>

          <div className="mx-auto max-w-5xl px-5 pb-12 sm:px-8 lg:px-12">
            <section className="rise-in relative overflow-hidden rounded-[1.5rem] bg-[hsl(var(--primary))] p-6 text-[hsl(var(--primary-foreground))] shadow-[0_18px_40px_hsl(164_30%_18%_/_0.11)] sm:p-8">
              <div className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full border-[26px] border-[hsl(var(--accent)/.15)]" /><div className="pointer-events-none absolute -bottom-24 right-32 size-44 rounded-full border-[18px] border-[hsl(var(--accent)/.1)]" />
              <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium text-[hsl(var(--primary-foreground)/.66)]">Good to see you, quietly.</p><h1 className="mt-2 max-w-md font-serif text-[2.35rem] font-semibold leading-[1.02] tracking-[-0.055em] sm:text-[3.15rem]">{greeting}</h1><p className="mt-4 max-w-sm text-sm leading-6 text-[hsl(var(--primary-foreground)/.66)]">{stats?.active ? `${stats.active} ${stats.active === 1 ? 'task' : 'tasks'} waiting for your attention.` : 'Nothing urgent is waiting. Enjoy the cleared space.'}</p></div>{statsLoading ? <div className="skeleton size-[92px] rounded-full bg-[hsl(var(--primary-foreground)/.15)]" /> : <ProgressRing rate={Math.round(stats?.completionRate ?? 0)} />}</div>
            </section>

            <section className="mt-8 grid gap-3 sm:grid-cols-3">
              {[{ label: 'Open', value: stats?.active ?? 0, note: 'in your orbit', color: 'text-[hsl(var(--primary))]' }, { label: 'Finished', value: stats?.completed ?? 0, note: 'quiet wins', color: 'text-[hsl(87_24%_42%)]' }, { label: 'Overdue', value: stats?.overdue ?? 0, note: 'can wait or change', color: 'text-[hsl(var(--destructive))]' }].map((item) => <div key={item.label} className="rounded-[1.1rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.7)] px-4 py-4" data-testid={`stat-${item.label.toLowerCase()}`}><div className="flex items-end justify-between gap-3"><span className="text-sm font-medium text-[hsl(var(--muted-foreground))]">{item.label}</span><span className={`font-serif text-3xl font-semibold tracking-[-0.05em] ${item.color}`}>{item.value}</span></div><p className="mt-1 text-xs text-[hsl(var(--muted-foreground)/.8)]">{item.note}</p></div>)}
            </section>

            <section className="mt-10">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><h2 className="font-serif text-2xl font-semibold tracking-[-0.04em]" data-testid="heading-task-list">{status === 'active' ? 'On your plate' : status === 'completed' ? 'Small victories' : 'All your tasks'}</h2><span className="rounded-full bg-[hsl(var(--muted))] px-2 py-0.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]" data-testid="text-task-count">{tasks.length}</span></div><p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{search ? `Looking for “${search}”` : 'A list that leaves room for life.'}</p></div><div className="flex items-center gap-2"><label className="relative block flex-1 sm:w-52" aria-label="Search tasks"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks" className="h-10 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--card)/.65)] pl-9 pr-3 text-sm outline-none placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.08)]" data-testid="input-search-tasks" /></label><button type="button" onClick={() => setStatus(status === 'active' ? 'all' : 'active')} className="grid size-10 shrink-0 place-items-center rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--card)/.65)] text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]" aria-label="Toggle task filter" data-testid="button-toggle-filter"><ListFilter className="size-4" /></button></div></div>
              <div className="mt-5">{loading ? <TaskSkeleton /> : listError ? <div className="rounded-[1.2rem] border border-[hsl(var(--destructive)/.25)] bg-[hsl(var(--destructive)/.06)] p-8 text-center" role="alert" data-testid="status-task-error"><p className="font-serif text-xl font-semibold">The list took a breather.</p><p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{errorCopy(listError)}</p><button type="button" onClick={loadList} className="mt-4 rounded-lg bg-[hsl(var(--primary))] px-3 py-2 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="button-retry-tasks">Try again</button></div> : tasks.length === 0 ? <div className="rounded-[1.2rem] border border-dashed border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.55)] px-6 py-14 text-center" data-testid="empty-task-state"><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[hsl(var(--accent)/.22)] text-[hsl(var(--primary))]"><Inbox className="size-6" /></div><h3 className="mt-5 font-serif text-2xl font-semibold tracking-[-0.04em]">{search ? 'Nothing matched that.' : status === 'completed' ? 'No finished tasks yet.' : 'Your plate is clear.'}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[hsl(var(--muted-foreground))]">{search ? 'Try a shorter phrase, or give the task a different name.' : 'Add one small thing you would feel good about moving forward.'}</p>{!search && status !== 'completed' && <button type="button" onClick={openCreate} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="button-empty-new-task"><Plus className="size-4" /> Add a task</button>}</div> : <div className="space-y-3">{tasks.map((todo, index) => <div key={todo.id} className={`rise-in ${flashId === todo.id ? 'check-pop' : ''}`} style={{ animationDelay: `${index * 45}ms` }}><TaskCard todo={todo} onToggle={toggleTask} onEdit={openEdit} onDelete={removeTask} /></div>)}</div>}</div>
            </section>

            <section className="mt-12 grid gap-8 border-t border-[hsl(var(--border))] pt-8 lg:grid-cols-[1fr_auto]"><div><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Recently planted</p><h2 className="mt-1 font-serif text-xl font-semibold tracking-[-0.035em]">Your latest intentions</h2></div><Sprout className="size-5 text-[hsl(var(--accent-foreground))]" /></div>{recentLoading ? <div className="mt-4 space-y-2"><div className="skeleton h-12 rounded-xl" /><div className="skeleton h-12 rounded-xl" /></div> : recentTasks.length === 0 ? <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]" data-testid="empty-recent-tasks">New tasks will settle here.</p> : <div className="mt-4 grid gap-2 sm:grid-cols-2">{recentTasks.map((todo) => <button type="button" onClick={() => openEdit(todo)} key={todo.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.55)] px-3 py-3 text-left hover:bg-[hsl(var(--card))]" data-testid={`button-recent-task-${todo.id}`}><span className={`size-2 shrink-0 rounded-full ${todo.completed ? 'bg-[hsl(var(--primary))]' : 'bg-[hsl(var(--accent))]'}`} /><span className="truncate text-sm font-medium">{todo.title}</span></button>)}</div>}</div><div className="lg:min-w-48 lg:text-right"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Maintenance</p><button type="button" disabled={!stats?.completed || clearBusy} onClick={clearDone} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[hsl(var(--border))] px-3 py-2 text-sm font-semibold text-[hsl(var(--muted-foreground))] transition-colors hover:border-[hsl(var(--destructive)/.4)] hover:text-[hsl(var(--destructive))] disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-clear-completed"><ArchiveX className="size-4" />{clearBusy ? 'Clearing...' : 'Clear completed'}</button></div></section>
          </div>
        </main>
      </div>

      <TaskModal open={modalOpen} editingTodo={editingTodo} detail={detail} busy={busy} error={mutationError} onClose={closeModal} onSubmit={saveTask} />
    </div>
  );
}

export default Home;
