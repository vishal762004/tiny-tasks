import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArchiveX,
  CheckCircle2,
  Circle,
  CircleHelp,
  Inbox,
  ListFilter,
  LogOut,
  Plus,
  UserRound,
  Search,
  Sprout,
} from 'lucide-react';
import { latestCompletedActivities } from '../utils/activity';
import ProgressRing from '../components/ProgressRing';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import TaskSkeleton from '../components/TaskSkeleton';
import DailyQuote from '../components/DailyQuote';
import PwaInstallButton from '../components/PwaInstallButton';
import ProfileEditor from '../components/ProfileEditor';
import * as todoService from '../services/todoService';
import { useTodos } from '../store/TodoContext';
import { useAuth } from '../auth/AuthContext';
import { getEmailRemindersEnabled, setEmailRemindersEnabled } from '../services/reminderSettings';

const SAFE_TASK_ERROR_PREFIXES = [
  'Task title must ',
  'Task description cannot ',
  'Choose a valid ',
  'Task completion must ',
  'A new task due date ',
  'A changed due date ',
  'This task no longer exists.',
  'This task could not be found.',
  'Please sign in with a verified email address ',
  'Enter valid task details ',
];

const SERVICE_ERROR_MESSAGES = {
  'permission-denied': 'You do not have permission to make that change.',
  unauthenticated: 'Please sign in again to continue.',
  unavailable: 'Tiny Tasks could not reach the server. Check your connection and try again.',
  'resource-exhausted': 'The service is temporarily busy. Please wait and try again.',
  'auth/network-request-failed': 'Tiny Tasks could not reach the server. Check your connection and try again.',
};

function getAvatarInitials(user) {
  const emailName = String(user?.email || '').split('@')[0].trim();
  const source = emailName || String(user?.name || 'T').trim();
  if (/^\d/.test(source)) return source.slice(0, 2).toUpperCase();
  return Array.from(source)[0]?.toUpperCase() || 'T';
}

function errorCopy(error) {
  const code = String(error?.code || '');
  if (SERVICE_ERROR_MESSAGES[code]) return SERVICE_ERROR_MESSAGES[code];

  const message = String(error?.message || '');
  if (SAFE_TASK_ERROR_PREFIXES.some((prefix) => message.startsWith(prefix))) {
    return message;
  }

  return 'Something went wrong. Please try again.';
}

function Home() {
  const navigate = useNavigate();
  const { state, dispatch } = useTodos();
  const { user, logout, saveProfile } = useAuth();
  const listRequestId = useRef(0);
  const taskListRef = useRef(null);
  const [status, setStatus] = useState('active');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [viewingTodo, setViewingTodo] = useState(false);
  const [detail, setDetail] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [listError, setListError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [statsError, setStatsError] = useState(null);
  const [recentError, setRecentError] = useState(null);
  const [activityError, setActivityError] = useState(null);
  const [recentLoading, setRecentLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [flashId, setFlashId] = useState(null);
  const [togglingIds, setTogglingIds] = useState(() => new Set());
  const [emailRemindersEnabled, setEmailRemindersEnabledState] = useState(false);
  const [reminderPreferenceLoading, setReminderPreferenceLoading] = useState(true);
  const [reminderPreferenceBusy, setReminderPreferenceBusy] = useState(false);
  const [reminderPreferenceError, setReminderPreferenceError] = useState('');

  function selectStatus(nextStatus) {
    setStatus(nextStatus);
    window.requestAnimationFrame(() => {
      taskListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  async function handleLogout() {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setLogoutError('');
    try {
      await logout();
    } catch (error) {
      setLogoutError(errorCopy(error));
    } finally {
      setLogoutBusy(false);
    }
  }

  async function loadList(signal, cursor = null, append = false, requestId = listRequestId.current) {
    try {
      setListError(null);
      const data = await todoService.getTodos({ search, status, cursor, signal });
      if (signal?.aborted || requestId !== listRequestId.current) return;
      dispatch({ type: append ? 'APPEND_TODOS' : 'SET_TODOS', todos: data.todos });
      setNextCursor(data.nextCursor || null);
    } catch (error) {
      if (!signal?.aborted && requestId === listRequestId.current && error.name !== 'AbortError') {
        setListError(error);
      }
    }
  }

  async function loadStats() {
    try {
      setStatsLoading(true);
      setStatsError(null);
      const data = await todoService.getStats();
      dispatch({ type: 'SET_STATS', stats: data.stats });
    } catch (error) {
      console.error('Unable to load dashboard statistics:', error);
      setStatsError(error);
    } finally {
      setStatsLoading(false);
    }
  }


  async function loadRecent() {
    try {
      setRecentLoading(true);
      setRecentError(null);
      const data = await todoService.getRecentTodos(4);
      dispatch({ type: 'SET_RECENT', todos: data.todos });
    } catch (error) {
      setRecentError(error);
    } finally {
      setRecentLoading(false);
    }
  }

  async function loadActivity() {
    try {
      setActivityLoading(true);
      setActivityError(null);
      const data = await todoService.getActivity(6);
      dispatch({ type: 'SET_ACTIVITY', activities: latestCompletedActivities(data.activities, 6) });
    } catch (error) {
      console.error('Unable to load completed task history:', error);
      setActivityError(error);
    } finally {
      setActivityLoading(false);
    }
  }

  // Refresh all dashboard data after a task mutation.
  // allSettled prevents one failed request from hiding the other successful results.
  async function refresh(signal) {
    setLoading(true);
    try {
      await Promise.allSettled([loadList(signal), loadStats(), loadRecent(), loadActivity()]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const requestId = ++listRequestId.current;
    const controller = new AbortController();
    setNextCursor(null);
    setLoading(true);
    setLoadingMore(false);
    const timer = window.setTimeout(async () => {
      await loadList(controller.signal, null, false, requestId);
      if (!controller.signal.aborted && requestId === listRequestId.current) setLoading(false);
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
      if (requestId === listRequestId.current) listRequestId.current += 1;
    };
  }, [status, search]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([loadStats(), loadRecent(), loadActivity()]);
    getEmailRemindersEnabled()
      .then((enabled) => {
        if (active) setEmailRemindersEnabledState(enabled);
      })
      .catch((error) => {
        console.error('Unable to load email reminder preference:', error);
        if (active) {
          setEmailRemindersEnabledState(false);
          setReminderPreferenceError('Could not load this setting. It remains off until you choose to enable it.');
        }
      })
      .finally(() => {
        if (active) setReminderPreferenceLoading(false);
      });
    return () => { active = false; };
  }, []);

  // Email reminder links open the requested task after the user signs in.
  useEffect(() => {
    const requestedTaskId = new URLSearchParams(window.location.search).get('task');
    if (!requestedTaskId) return undefined;
    let active = true;
    todoService.getTodo(requestedTaskId).then(({ todo }) => {
      if (!active) return;
      setEditingTodo(todo);
      setViewingTodo(false);
      setDetail(todo);
      setModalOpen(true);
      window.history.replaceState({}, '', '/app');
    }).catch((error) => {
      if (active) setListError(error);
    });
    return () => { active = false; };
  }, []);


  async function changeEmailReminderPreference(enabled) {
    setReminderPreferenceBusy(true);
    setReminderPreferenceError('');
    try {
      await setEmailRemindersEnabled(enabled);
      setEmailRemindersEnabledState(enabled);
    } catch (error) {
      setReminderPreferenceError(errorCopy(error));
    } finally {
      setReminderPreferenceBusy(false);
    }
  }

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    const requestId = listRequestId.current;
    setLoadingMore(true);
    try {
      await loadList(undefined, nextCursor, true, requestId);
    } finally {
      if (requestId === listRequestId.current) setLoadingMore(false);
    }
  }

  async function openEdit(todo) {
    if (todo.completed) return;
    setViewingTodo(false);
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

  async function openView(todo) {
    setViewingTodo(true);
    setEditingTodo(todo);
    setMutationError(null);
    setDetail(todo);
    setModalOpen(true);
    try {
      const data = await todoService.getTodo(todo.id);
      setDetail(data.todo);
    } catch {
      // The list item remains useful as a read-only snapshot if refresh fails.
    }
  }

  function openCreate() {
    setViewingTodo(false);
    setEditingTodo(null);
    setDetail(null);
    setMutationError(null);
    setModalOpen(true);
  }

  function closeModal(force = false) {
    if (busy && !force) return;
    setModalOpen(false);
    setViewingTodo(false);
    setEditingTodo(null);
    setDetail(null);
    setMutationError(null);
  }

  async function saveTask(value) {
    setMutationError(null);
    setBusy(true);
    try {
      if (editingTodo) {
        await todoService.updateTodo(editingTodo.id, value);
      } else {
        await todoService.createTodo(value);
      }
      closeModal(true);
      await refresh();
    } catch (error) {
      setMutationError(errorCopy(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggleTask(todo) {
    if (togglingIds.has(todo.id)) return;

    const nextCompleted = !todo.completed;
    const previous = { completed: todo.completed, completedAt: todo.completedAt ?? null };
    setTogglingIds((current) => new Set(current).add(todo.id));
    setFlashId(todo.id);
    window.setTimeout(() => setFlashId((current) => current === todo.id ? null : current), 420);

    // Reflect the action immediately, then restore the previous state if Firestore rejects it.
    dispatch({
      type: 'PATCH_TODO',
      todoId: todo.id,
      patch: { completed: nextCompleted, completedAt: nextCompleted ? new Date().toISOString() : null },
    });

    try {
      await todoService.updateTodo(todo.id, { completed: nextCompleted });
      await Promise.allSettled([loadList(), loadStats(), loadRecent(), loadActivity()]);
    } catch (error) {
      dispatch({ type: 'PATCH_TODO', todoId: todo.id, patch: previous });
      setListError(error);
    } finally {
      setTogglingIds((current) => {
        const next = new Set(current);
        next.delete(todo.id);
        return next;
      });
    }
  }

  async function removeTask(todo) {
    if (!window.confirm(`Delete "${todo.title}"?`)) return;
    try {
      await todoService.deleteTodo(todo.id);
      await refresh();
    } catch (error) {
      setListError(error);
    }
  }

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
  const activities = state.activities;
  const hasTasks = Number(stats?.total ?? 0) > 0;
  const greeting = statsLoading
    ? 'A little room to begin.'
    : statsError
      ? 'Your space is here.'
      : !hasTasks
        ? 'A fresh page, full of possibility.'
        : stats.active === 0
          ? 'Look what you have finished.'
          : stats.completed > 0
            ? 'A little progress counts.'
            : 'One small thing at a time.';
  const overviewDescription = statsError
    ? 'Your overview is temporarily unavailable. Your task list is still available.'
    : statsLoading
      ? 'Getting your workspace ready.'
      : !hasTasks
        ? 'Welcome to Tiny Tasks. Start with one small intention and build from there. There is no perfect way to begin.'
        : stats.active > 0
          ? `${stats.active} ${stats.active === 1 ? 'task' : 'tasks'} waiting for your attention.`
          : 'You have finished everything on your list. Take a breath, or add a new intention whenever you are ready.';
  const isFirstTaskState = !statsLoading && !statsError && !hasTasks;
  const taskListHeading = status === 'active'
    ? 'On your plate'
    : status === 'completed'
      ? 'Small victories'
      : status === 'overdue'
        ? 'Past their due time'
        : 'All your tasks';
  const emptyTaskHeading = search
    ? (nextCursor ? 'No match on this page yet.' : 'Nothing matched that.')
    : status === 'completed'
      ? (nextCursor ? 'No finished tasks on this page.' : isFirstTaskState ? 'Your first win is waiting to begin.' : 'Your next win is still ahead.')
      : status === 'overdue'
        ? (nextCursor ? 'No overdue tasks on this page.' : 'No overdue tasks right now.')
        : (nextCursor ? 'No open tasks on this page.' : isFirstTaskState ? 'Your first small win starts here.' : 'Everything is checked off.');
  const emptyTaskDescription = nextCursor
    ? 'There are older tasks to check. Load the next page to continue.'
    : search
      ? 'Try a shorter phrase, or give the task a different name.'
      : status === 'overdue'
        ? 'Tasks appear here after their due date or their specified due time has passed.'
        : isFirstTaskState
          ? 'This space is yours. Add one thing you would like to make time for today. Small steps count.'
          : status === 'completed'
            ? 'Your next win is still ahead. Keep making progress at your own pace.'
            : stats?.completed
              ? 'You have finished everything on your plate. Enjoy the breathing room, then add another task whenever you are ready.'
              : 'Add one small thing you would feel good about moving forward.';

  return (
    <div className="min-h-[100dvh] bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <div className="mx-auto flex min-h-[100dvh] max-w-[1500px]">
        <aside className="workspace-sidebar sticky top-0 hidden h-[100dvh] max-h-[100dvh] w-[220px] shrink-0 self-start flex-col overflow-hidden bg-[linear-gradient(165deg,hsl(var(--sidebar)),hsl(164_23%_15%))] px-3 py-5 lg:w-[250px] lg:px-4 lg:py-6 xl:w-[270px] xl:px-5 xl:py-7 text-[hsl(var(--sidebar-foreground))] md:flex" data-testid="workspace-sidebar">
          <div className="pointer-events-none absolute -right-20 top-[36%] size-56 rounded-full border border-[hsl(var(--sidebar-foreground)/.07)]" />
          <div className="relative z-10 flex h-full min-h-0 flex-col">
          <div className="workspace-brand flex shrink-0 items-center gap-3 px-2" data-testid="workspace-brand">
            <div className="grid size-9 place-items-center rounded-xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"><Sprout className="size-5" /></div>
            <div><p className="font-serif text-xl font-semibold tracking-[-0.04em]">tiny tasks</p><p className="text-[10px] uppercase tracking-[0.18em] text-[hsl(var(--sidebar-foreground)/.55)]">a quieter list</p></div>
          </div>
          <div className="mt-8">
            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--sidebar-foreground)/.45)]">Your desk</p>
            <nav className="mt-3 space-y-1" aria-label="Task views">
              {['active', 'overdue', 'all', 'completed'].map((item) => (
                <button key={item} type="button" onClick={() => selectStatus(item)} aria-pressed={status === item} className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${status === item ? 'bg-[hsl(var(--sidebar-accent))] font-semibold text-[hsl(var(--sidebar-accent-foreground))]' : 'text-[hsl(var(--sidebar-foreground)/.68)] hover:bg-[hsl(var(--sidebar-accent)/.6)] hover:text-[hsl(var(--sidebar-foreground))]'}`} data-testid={`button-filter-${item}`}>
                  <span className="flex items-center gap-3">{item === 'active' ? <Circle className="size-4" /> : item === 'overdue' ? <AlertCircle className="size-4" /> : item === 'completed' ? <CheckCircle2 className="size-4" /> : <Inbox className="size-4" />}<span>{item === 'active' ? 'To do' : item === 'overdue' ? 'Overdue' : item === 'completed' ? 'Finished' : 'Everything'}</span></span>
                  {stats && <span className="text-xs tabular-nums text-[hsl(var(--sidebar-foreground)/.48)]">{item === 'active' ? stats.active : item === 'overdue' ? stats.overdue : item === 'completed' ? stats.completed : stats.total}</span>}
                </button>
              ))}
            </nav>
          </div>
          <DailyQuote userId={user?.id} variant="sidebar" />
          </div>
        </aside>

        <main className="paper-lines min-w-0 flex-1">
          <header className="workspace-header sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[hsl(var(--border)/.75)] bg-[hsl(var(--background)/.88)] px-4 py-4 backdrop-blur-xl sm:px-8 lg:px-12">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-sm md:hidden"><Sprout className="size-5" /></div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[hsl(var(--muted-foreground))]">Workspace</p>
                <h1 className="mt-0.5 truncate font-serif text-lg font-semibold tracking-[-0.035em] sm:text-xl">Your tasks</h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button type="button" onClick={() => setProfileOpen(true)} aria-label="Edit profile" title="Edit profile" className="hidden items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card)/.75)] py-1 pl-1 pr-3 text-left sm:flex">
                <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-[hsl(var(--accent)/.55)] text-xs font-bold text-[hsl(var(--foreground))]">{user?.photoURL ? <img src={user.photoURL} alt="" className="size-full object-cover" /> : getAvatarInitials(user)}</span>
                <span className="max-w-36 truncate text-xs font-semibold text-[hsl(var(--muted-foreground))]">{user?.name || 'Your workspace'}</span>
              </button>
              <button type="button" onClick={() => setProfileOpen(true)} aria-label="Edit profile" title="Edit profile" className="inline-flex size-10 items-center justify-center rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.7)] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--card))] sm:hidden"><UserRound className="size-4" /></button>
              <button type="button" onClick={() => navigate('/#help-contact')} aria-label="Help and contact" title="Help & Contact" className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.7)] text-[hsl(var(--primary))] transition-colors hover:border-[hsl(var(--primary)/.4)] hover:bg-[hsl(var(--accent)/.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]" data-testid="button-help-contact"><CircleHelp className="size-[18px]" aria-hidden="true" /></button>
              <PwaInstallButton />
              <button type="button" onClick={handleLogout} disabled={logoutBusy} aria-label="Sign out" title="Sign out" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.7)] px-3 text-sm font-semibold text-[hsl(var(--foreground))] transition-colors hover:border-[hsl(var(--primary)/.4)] hover:bg-[hsl(var(--card))]"><LogOut className="size-4" /><span className="hidden sm:inline">{logoutBusy ? 'Signing out…' : 'Sign out'}</span></button>
              <button type="button" onClick={openCreate} aria-label="Add a task" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-3 text-sm font-semibold text-[hsl(var(--primary-foreground))] shadow-[0_5px_0_hsl(164_30%_18%_/_0.12)] transition-all hover:-translate-y-0.5 hover:shadow-[0_7px_0_hsl(164_30%_18%_/_0.12)] active:translate-y-0 sm:px-4" data-testid="button-new-task"><Plus className="size-4" /><span className="hidden sm:inline">New task</span></button>
            </div>
          </header>

          <div className="mx-auto max-w-5xl px-4 pb-12 sm:px-8 lg:px-12">
            {logoutError && <p className="mt-4 rounded-xl border border-[hsl(var(--destructive)/.25)] bg-[hsl(var(--destructive)/.06)] px-4 py-3 text-sm text-[hsl(var(--destructive))]" role="alert">{logoutError}</p>}
            <section className="rise-in relative overflow-hidden rounded-[1.5rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.82)] p-6 shadow-[0_18px_40px_hsl(163_24%_18%_/_0.08)] sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full border-[24px] border-[hsl(var(--accent)/.18)]" />
              <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium text-[hsl(var(--primary))]"><span className="grid size-8 place-items-center rounded-xl bg-[hsl(var(--accent)/.42)]"><Sprout className="size-4" /></span> Overview</div>
                  <h1 className="mt-4 max-w-xl font-serif text-[2.25rem] font-semibold leading-[1.04] tracking-[-0.055em] sm:text-[3rem]">{greeting}</h1>
                  <p className="mt-4 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{overviewDescription}</p>
                  {statsError && <button type="button" onClick={loadStats} disabled={statsLoading} className="mt-3 inline-flex items-center rounded-lg border border-[hsl(var(--border))] px-3 py-2 text-xs font-semibold text-[hsl(var(--primary))] transition-colors hover:bg-[hsl(var(--background))] disabled:cursor-wait disabled:opacity-60" data-testid="button-retry-stats">{statsLoading ? 'Refreshing overview…' : 'Try loading overview again'}</button>}
                  <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-[hsl(var(--background))] px-3 py-2 text-[hsl(var(--primary))]">{statsLoading ? 'Open …' : `${stats?.active ?? 0} open`}</span>
                    <span className="rounded-full bg-[hsl(var(--background))] px-3 py-2 text-[hsl(87_24%_42%)]">{statsLoading ? 'Done …' : `${stats?.completed ?? 0} finished`}</span>
                    <span className="rounded-full bg-[hsl(var(--background))] px-3 py-2 text-[hsl(var(--destructive))]">{statsLoading ? 'Due …' : `${stats?.overdue ?? 0} overdue`}</span>
                  </div>
                </div>
                <div className="flex min-h-[176px] items-center justify-center rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background)/.72)] p-4 lg:min-w-[210px] lg:flex-col lg:items-center lg:justify-center" data-testid="dashboard-progress-panel">
                  {statsLoading || statsError ? (
                    <div className="text-center">
                      <div className="mx-auto grid size-[76px] place-items-center rounded-full border border-[hsl(var(--border))] text-xs text-[hsl(var(--muted-foreground))]">{statsLoading ? 'Loading' : '—'}</div>
                      <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Progress</p>
                      <p className="mt-1 font-serif text-lg font-semibold">{statsLoading ? 'Preparing your space' : 'Temporarily unavailable'}</p>
                    </div>
                  ) : !hasTasks ? (
                    <div className="max-w-[190px] text-center" data-testid="first-task-progress-state">
                      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[hsl(var(--accent)/.36)] text-[hsl(var(--primary))]"><Sprout className="size-6" aria-hidden="true" /></span>
                      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Your first step</p>
                      <p className="mt-1 font-serif text-lg font-semibold leading-tight">Progress starts small.</p>
                      <p className="mt-2 text-xs leading-5 text-[hsl(var(--muted-foreground))]">Add one task. Your progress will grow as you complete it.</p>
                    </div>
                  ) : (
                    <>
                      <ProgressRing rate={Math.round(stats?.completionRate ?? 0)} />
                      <div className="lg:text-center">
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Progress</p>
                        <p className="mt-1 font-serif text-xl font-semibold">{Math.round(stats?.completionRate ?? 0)}% complete</p>
                        {stats.completed === 0 && <p className="mt-2 max-w-[170px] text-xs leading-5 text-[hsl(var(--muted-foreground))]">Your first completed task will be your first milestone.</p>}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>

            <p className="mt-5 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--muted-foreground))] md:hidden">Your desk</p>
            <nav className="mt-2 grid grid-cols-4 gap-2 md:hidden" aria-label="Task views">
              {['active', 'overdue', 'all', 'completed'].map((item) => (
                <button key={item} type="button" onClick={() => selectStatus(item)} aria-pressed={status === item} className={`flex min-h-11 items-center justify-center gap-1 rounded-xl border px-1.5 text-xs font-semibold transition-colors ${status === item ? 'border-[hsl(var(--primary)/.3)] bg-[hsl(var(--primary)/.08)] text-[hsl(var(--primary))]' : 'border-[hsl(var(--border))] bg-[hsl(var(--card)/.65)] text-[hsl(var(--muted-foreground))]'}`}>
                  <span>{item === 'active' ? 'To do' : item === 'overdue' ? 'Overdue' : item === 'completed' ? 'Finished' : 'Everything'}</span>
                  {stats && <span className="tabular-nums">{item === 'active' ? stats.active : item === 'overdue' ? stats.overdue : item === 'completed' ? stats.completed : stats.total}</span>}
                </button>
              ))}
            </nav>

            <div className="mt-5 md:hidden">
              <DailyQuote userId={user?.id} variant="mobile" />
            </div>

            <section className="mt-8 grid gap-3 sm:grid-cols-3">
              {[{ label: 'Open', value: statsLoading ? '…' : statsError ? '—' : stats?.active ?? 0, color: 'text-[hsl(var(--primary))]', status: 'active' }, { label: 'Finished', value: statsLoading ? '…' : statsError ? '—' : stats?.completed ?? 0, color: 'text-[hsl(87_24%_42%)]', status: 'completed' }, { label: 'Overdue', value: statsLoading ? '…' : statsError ? '—' : stats?.overdue ?? 0, color: 'text-[hsl(var(--destructive))]', status: 'overdue' }].map((item) => <button key={item.label} type="button" onClick={() => selectStatus(item.status)} aria-label={`Show ${item.label.toLowerCase()} tasks`} className="rounded-[1.1rem] border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.7)] px-4 py-4 text-left transition-colors hover:border-[hsl(var(--primary)/.35)] hover:bg-[hsl(var(--card))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]" data-testid={`stat-${item.label.toLowerCase()}`}><div className="flex items-end justify-between gap-3"><span className="text-sm font-medium text-[hsl(var(--muted-foreground))]">{item.label}</span><span className={`font-serif text-3xl font-semibold tracking-[-0.05em] ${item.color}`}>{item.value}</span></div></button>)}
            </section>

            <section ref={taskListRef} className="mt-8 scroll-mt-24" data-testid="task-list-section">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><h2 className="font-serif text-2xl font-semibold tracking-[-0.04em]" data-testid="heading-task-list">{taskListHeading}</h2><span className="rounded-full bg-[hsl(var(--muted))] px-2 py-0.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]" data-testid="text-task-count">{tasks.length}</span></div><p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{search ? `Results for “${search}”` : ''}</p></div><div className="flex items-center gap-2"><label className="relative block flex-1 sm:w-52" aria-label="Search tasks"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks" className="h-10 w-full rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--card)/.65)] pl-9 pr-3 text-sm outline-none placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--ring)/.08)]" data-testid="input-search-tasks" /></label><button type="button" onClick={() => setStatus(status === 'active' ? 'all' : 'active')} className="grid size-10 shrink-0 place-items-center rounded-xl border border-[hsl(var(--input))] bg-[hsl(var(--card)/.65)] text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]" aria-label="Toggle task filter" data-testid="button-toggle-filter"><ListFilter className="size-4" /></button></div></div>
              <div className="mt-5">{loading ? <TaskSkeleton /> : listError ? <div className="rounded-[1.2rem] border border-[hsl(var(--destructive)/.25)] bg-[hsl(var(--destructive)/.06)] p-8 text-center" role="alert" data-testid="status-task-error"><p className="font-serif text-xl font-semibold">The list took a breather.</p><p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">{errorCopy(listError)}</p><button type="button" onClick={() => loadList()} className="mt-4 rounded-lg bg-[hsl(var(--primary))] px-3 py-2 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="button-retry-tasks">Try again</button></div> : tasks.length === 0 ? <div className="rounded-[1.2rem] border border-dashed border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.55)] px-6 py-14 text-center" data-testid="empty-task-state"><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[hsl(var(--accent)/.22)] text-[hsl(var(--primary))]"><Inbox className="size-6" /></div><h3 className="mt-5 font-serif text-2xl font-semibold tracking-[-0.04em]">{emptyTaskHeading}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[hsl(var(--muted-foreground))]">{emptyTaskDescription}</p>{nextCursor && <button type="button" onClick={loadMore} disabled={loadingMore} className="mt-5 rounded-xl border border-[hsl(var(--border))] px-4 py-2.5 text-sm font-semibold disabled:opacity-60" data-testid="button-empty-load-more">{loadingMore ? 'Loading more…' : 'Load older tasks'}</button>}{!nextCursor && !search && status !== 'completed' && status !== 'overdue' && <button type="button" onClick={openCreate} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="button-empty-new-task"><Plus className="size-4" /> {isFirstTaskState ? 'Create your first task' : 'Add another task'}</button>}</div> : <div className="space-y-3">{tasks.map((todo, index) => <div key={todo.id} className={`rise-in ${flashId === todo.id ? 'check-pop' : ''}`} style={{ animationDelay: `${index * 45}ms` }}><TaskCard todo={todo} onToggle={toggleTask} onEdit={openEdit} onDelete={removeTask} isToggling={togglingIds.has(todo.id)} /></div>)}{nextCursor && <div className="pt-4 text-center"><button type="button" onClick={loadMore} disabled={loadingMore} className="rounded-xl border border-[hsl(var(--border))] px-4 py-2.5 text-sm font-semibold disabled:opacity-60">{loadingMore ? 'Loading more…' : 'Load more tasks'}</button></div>}</div>}</div>
            </section>

            <section className="mt-12 grid gap-8 border-t border-[hsl(var(--border))] pt-8 lg:grid-cols-[1fr_auto]" data-testid="recent-intentions-section">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Recently planted</p>
                    <h2 className="mt-1 font-serif text-xl font-semibold tracking-[-0.035em]">Your latest intentions</h2>
                  </div>
                  <Sprout className="size-5 shrink-0 text-[hsl(var(--accent-foreground))]" />
                </div>
                {recentLoading ? (
                  <div className="mt-4 space-y-2"><div className="skeleton h-12 rounded-xl" /><div className="skeleton h-12 rounded-xl" /></div>
                ) : recentTasks.length === 0 ? (
                  <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]" data-testid="empty-recent-tasks">{recentError ? 'Recent tasks could not be loaded. Please refresh.' : 'New tasks will settle here.'}</p>
                ) : (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {recentTasks.map((todo) => (
                      <button type="button" onClick={() => openView(todo)} key={todo.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.55)] px-3 py-3 text-left hover:bg-[hsl(var(--card))]" data-testid={`button-recent-task-${todo.id}`}>
                        <span className={`size-2 shrink-0 rounded-full ${todo.completed ? 'bg-[hsl(var(--primary))]' : 'bg-[hsl(var(--accent))]'}`} />
                        <span className="truncate text-sm font-medium">{todo.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="lg:min-w-48 lg:text-right">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Maintenance</p>
                <button type="button" disabled={statsLoading || Boolean(statsError) || !stats?.completed || clearBusy} title={stats?.completed ? `Permanently remove ${stats.completed} finished task${stats.completed === 1 ? '' : 's'}` : 'There are no finished tasks to clear'} onClick={clearDone} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.72)] px-3 py-2 text-sm font-semibold text-[hsl(var(--muted-foreground))] transition-colors hover:border-[hsl(var(--destructive)/.4)] hover:bg-[hsl(var(--destructive)/.05)] hover:text-[hsl(var(--destructive))] disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-clear-completed">
                  <ArchiveX className="size-4" />{clearBusy ? 'Clearing…' : statsLoading ? 'Checking…' : statsError ? 'Unavailable' : stats?.completed ? `Clear completed · ${stats.completed}` : 'Nothing to clear'}
                </button>
              </div>
            </section>

            <section className="mt-10 rounded-2xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.65)] p-5" aria-labelledby="email-reminder-heading" data-testid="notifications-section">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Notifications</p>
                  <h2 id="email-reminder-heading" className="mt-1 font-serif text-xl font-semibold">Very Important task emails</h2>
                  <p className="mt-1 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">Optional email reminders for Very Important tasks. They stay off until you turn them on.</p>
                </div>
                <label className="inline-flex min-h-10 shrink-0 items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={emailRemindersEnabled} disabled={reminderPreferenceLoading || reminderPreferenceBusy} onChange={(event) => changeEmailReminderPreference(event.target.checked)} className="size-4 accent-[hsl(var(--primary))]" />
                  {reminderPreferenceLoading ? 'Loading…' : reminderPreferenceBusy ? 'Saving…' : emailRemindersEnabled ? 'Email reminders on' : 'Email reminders off'}
                </label>
              </div>
              {reminderPreferenceError && <p className="mt-2 text-xs text-[hsl(var(--destructive))]" role="alert">{reminderPreferenceError}</p>}
            </section>

            <section className="mt-10 border-t border-[hsl(var(--border))] pt-8"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Your history</p><h2 className="mt-1 font-serif text-xl font-semibold tracking-[-0.035em]">Recently completed</h2></div><span className="shrink-0 text-xs text-[hsl(var(--muted-foreground))]">Your last 6 wins</span></div>{activityLoading ? <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">Loading activity…</p> : activityError ? <div className="mt-4 flex flex-wrap items-center gap-3"><p className="text-sm text-[hsl(var(--destructive))]" role="alert">Could not load completed tasks.</p><button type="button" onClick={loadActivity} disabled={activityLoading} className="rounded-lg border border-[hsl(var(--border))] px-3 py-1.5 text-xs font-semibold disabled:opacity-60">{activityLoading ? 'Loading…' : 'Try again'}</button></div> : activities.length === 0 ? <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">Your six most recent completed tasks will appear here.</p> : <ol className="mt-4 grid gap-2 sm:grid-cols-2">{activities.map((item) => <li key={item.id} className="rounded-xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.55)] px-3 py-3"><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs font-medium text-[hsl(var(--primary))]">Completed</p><time className="mt-1 block text-xs text-[hsl(var(--muted-foreground))]" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time></li>)}</ol>}</section>
          </div>
        </main>
      </div>

      {profileOpen && <ProfileEditor user={user} initials={getAvatarInitials(user)} onClose={() => setProfileOpen(false)} onSave={saveProfile} />}
      <TaskModal open={modalOpen} editingTodo={editingTodo} detail={detail} busy={busy} error={mutationError} onClose={closeModal} onSubmit={saveTask} readOnly={viewingTodo} />
    </div>
  );
}

export default Home;
