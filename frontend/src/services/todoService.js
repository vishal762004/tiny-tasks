import {
  collection,
  doc,
  getDoc,
  getDocs,
  getCountFromServer,
  limit as firestoreLimit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
  writeBatch,
} from 'firebase/firestore';
import { firebaseAuth, firestoreDb } from '../lib/firebase';
import { getLocalDateString, isValidDateOnly } from '../utils/dateOnly';
import { getLocalTimeString, isTaskOverdue, isValidTaskTime } from '../utils/taskTime';
import { isValidTaskPriority } from '../utils/taskPriority';
import { filterTaskPage } from '../utils/taskFilters';
import { mergeCompletedActivities } from '../utils/activity';

const PAGE_SIZE_DEFAULT = 30;
const PAGE_SIZE_MAX = 50;
const CLEAR_BATCH_SIZE = 200;

function requireCurrentUid() {
  const uid = firebaseAuth.currentUser?.uid;
  if (!uid || !firebaseAuth.currentUser.emailVerified) {
    throw new Error('Please sign in with a verified email address to access your tasks.');
  }
  return uid;
}

function userCollection(uid, name) {
  return collection(firestoreDb, 'users', uid, name);
}

function requireTaskId(id) {
  const taskId = String(id ?? '').trim();
  if (!taskId || taskId.length > 150 || taskId.includes('/')) {
    throw new Error('This task could not be found. Refresh the page and try again.');
  }
  return taskId;
}

function toIso(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return value;
}

function mapTask(snapshot) {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    ...data,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    completedAt: toIso(data.completedAt),
  };
}

function mapActivity(snapshot) {
  const data = snapshot.data();
  return { id: snapshot.id, ...data, createdAt: toIso(data.createdAt) };
}

function validateTaskInput(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Enter valid task details and try again.');
  }

  const output = {};
  if (!partial || Object.hasOwn(input, 'title')) {
    const title = String(input.title || '').trim();
    if (!title || title.length > 160) throw new Error('Task title must contain between 1 and 160 characters.');
    output.title = title;
  }
  if (!partial || Object.hasOwn(input, 'description')) {
    const description = input.description == null ? null : String(input.description).trim();
    if (description && description.length > 300) throw new Error('Task description cannot exceed 300 characters.');
    output.description = description || null;
  }
  if (!partial || Object.hasOwn(input, 'priority')) {
    const priority = input.priority || 'medium';
    if (!isValidTaskPriority(priority)) throw new Error('Choose a valid task priority.');
    output.priority = priority;
  }
  if (!partial || Object.hasOwn(input, 'dueDate')) {
    const dueDate = input.dueDate || null;
    if (dueDate !== null && !isValidDateOnly(dueDate)) throw new Error('Choose a valid calendar date.');
    output.dueDate = dueDate;
  }
  if (!partial || Object.hasOwn(input, 'dueTime')) {
    const dueTime = input.dueTime || null;
    if (!isValidTaskTime(dueTime)) {
      throw new Error('Choose a valid task time.');
    }
    output.dueTime = dueTime;
  }
  if (partial && Object.hasOwn(input, 'completed')) {
    if (typeof input.completed !== 'boolean') throw new Error('Task completion must be true or false.');
    output.completed = input.completed;
  }
  return output;
}

function addActivityToBatch(batch, uid, taskId, action, title) {
  const activityRef = doc(userCollection(uid, 'activity'));
  batch.set(activityRef, {
    taskId,
    action,
    title: String(title || '').slice(0, 160),
    createdAt: serverTimestamp(),
  });
}

/** Load one bounded page of the signed-in user's tasks. Filtering is applied to that page. */
export async function getTodos({ search = '', status = 'active', limit = PAGE_SIZE_DEFAULT, cursor = null, signal } = {}) {
  const uid = requireCurrentUid();
  const pageSize = Math.min(Math.max(Number(limit) || PAGE_SIZE_DEFAULT, 1), PAGE_SIZE_MAX);
  if (signal?.aborted) throw new DOMException('The request was cancelled.', 'AbortError');

  const constraints = [orderBy('createdAt', 'desc')];
  if (cursor) constraints.push(startAfter(cursor));
  constraints.push(firestoreLimit(pageSize + 1));
  const snapshot = await getDocs(query(userCollection(uid, 'tasks'), ...constraints));
  if (signal?.aborted) throw new DOMException('The request was cancelled.', 'AbortError');

  const hasMore = snapshot.docs.length > pageSize;
  const pageDocs = snapshot.docs.slice(0, pageSize);
  const todos = filterTaskPage(pageDocs.map(mapTask), { search, status });

  return {
    todos,
    nextCursor: hasMore ? pageDocs[pageDocs.length - 1] : null,
  };
}

/** Read one task after validating the Firestore document ID. */
export async function getTodo(id) {
  const uid = requireCurrentUid();
  const snapshot = await getDoc(doc(userCollection(uid, 'tasks'), requireTaskId(id)));
  if (!snapshot.exists()) throw new Error('This task no longer exists.');
  return { todo: mapTask(snapshot) };
}

/** Load dashboard totals with server-side count aggregations. */
export async function getStats() {
  const uid = requireCurrentUid();
  const tasksRef = userCollection(uid, 'tasks');
  const now = new Date();
  const today = getLocalDateString(now);
  const currentTime = getLocalTimeString(now);
  const [totalSnapshot, completedSnapshot, pastDueSnapshot, todayDueSnapshot] = await Promise.all([
    getCountFromServer(tasksRef),
    getCountFromServer(query(tasksRef, where('completed', '==', true))),
    getCountFromServer(query(
      tasksRef,
      where('completed', '==', false),
      where('dueDate', '<', today),
    )),
    // Reuse the existing completed + dueDate composite index. Explicit due
    // times for today's tasks are checked locally against the same clock.
    getDocs(query(
      tasksRef,
      where('completed', '==', false),
      where('dueDate', '==', today),
    )),
  ]);
  const total = totalSnapshot.data().count;
  const completed = completedSnapshot.data().count;
  const overdueBeforeToday = pastDueSnapshot.data().count;
  const overdueToday = todayDueSnapshot.docs.reduce((count, snapshot) => (
    isTaskOverdue(snapshot.data(), now) ? count + 1 : count
  ), 0);
  const overdue = overdueBeforeToday + overdueToday;
  const active = Math.max(0, total - completed);

  return {
    stats: {
      total,
      active,
      completed,
      overdue,
      completionRate: total ? (completed / total) * 100 : 0,
    },
  };
}

/** Load only the newest completion events needed by the dashboard. */
export async function getActivity(maxItems = 6) {
  const uid = requireCurrentUid();
  const count = Math.min(Math.max(Number(maxItems) || 6, 1), 50);
  const activityRef = userCollection(uid, 'activity');
  const tasksRef = userCollection(uid, 'tasks');
  // Keep both reads bounded and use single-field ordering only. This avoids
  // requiring a newly deployed composite index just to render dashboard history.
  // Filtering happens locally after each bounded read so legacy activity records
  // and task documents can both contribute to the most recent completion list.
  const [activityResult, completedResult] = await Promise.allSettled([
    getDocs(query(activityRef, orderBy('createdAt', 'desc'), firestoreLimit(100))),
    getDocs(query(tasksRef, orderBy('completedAt', 'desc'), firestoreLimit(100))),
  ]);

  if (activityResult.status === 'rejected' && completedResult.status === 'rejected') {
    throw activityResult.reason || completedResult.reason;
  }

  const activityRecords = activityResult.status === 'fulfilled'
    ? activityResult.value.docs.map(mapActivity).filter((item) => item.action === 'completed')
    : [];
  const completedTasks = completedResult.status === 'fulfilled'
    ? completedResult.value.docs.map(mapTask).filter((task) => task.completed === true)
    : [];

  return { activities: mergeCompletedActivities(activityRecords, completedTasks, count) };
}

export async function getRecentTodos(maxItems = 4) {
  const uid = requireCurrentUid();
  const count = Math.min(Math.max(Number(maxItems) || 4, 1), 20);
  const snapshot = await getDocs(query(userCollection(uid, 'tasks'), orderBy('createdAt', 'desc'), firestoreLimit(count)));
  return { todos: snapshot.docs.map(mapTask) };
}

/** Create a task and its activity event in one atomic batch. */
export async function createTodo(input) {
  const uid = requireCurrentUid();
  const values = validateTaskInput(input);
  if (values.dueDate && values.dueDate < getLocalDateString()) {
    throw new Error('A new task due date must be today or a future date.');
  }
  const taskRef = doc(userCollection(uid, 'tasks'));
  const batch = writeBatch(firestoreDb);
  batch.set(taskRef, {
    ...values,
    completed: false,
    completedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  addActivityToBatch(batch, uid, taskRef.id, 'created', values.title);
  await batch.commit();
  return { todo: { id: taskRef.id, ...values, completed: false, completedAt: null } };
}

/** Update a task and append its corresponding activity event atomically. */
export async function updateTodo(id, input) {
  const uid = requireCurrentUid();
  const values = validateTaskInput(input, { partial: true });
  const taskId = requireTaskId(id);
  const taskRef = doc(userCollection(uid, 'tasks'), taskId);
  const activityRef = doc(userCollection(uid, 'activity'));

  await runTransaction(firestoreDb, async (transaction) => {
    const snapshot = await transaction.get(taskRef);
    if (!snapshot.exists()) throw new Error('This task no longer exists.');
    const current = snapshot.data();
    if (Object.hasOwn(values, 'dueDate') && values.dueDate && values.dueDate < getLocalDateString() && values.dueDate !== current.dueDate) {
      throw new Error('A changed due date must be today or a future date.');
    }
    const nextCompleted = Object.hasOwn(values, 'completed') ? values.completed : current.completed;
    const wasCompleted = current.completed === true;
    const title = values.title ?? current.title;
    let action = 'updated';
    if (!wasCompleted && nextCompleted) action = 'completed';
    if (wasCompleted && !nextCompleted) action = 'reopened';

    const patch = { ...values, updatedAt: serverTimestamp() };
    if (Object.hasOwn(values, 'completed')) {
      patch.completedAt = values.completed ? serverTimestamp() : null;
    }
    transaction.update(taskRef, patch);
    transaction.set(activityRef, {
      taskId,
      action,
      title: String(title).slice(0, 160),
      createdAt: serverTimestamp(),
    });
  });

  return getTodo(id);
}

/** Delete a task and preserve a user-visible deletion event. */
export async function deleteTodo(id) {
  const uid = requireCurrentUid();
  const taskId = requireTaskId(id);
  const taskRef = doc(userCollection(uid, 'tasks'), taskId);
  const activityRef = doc(userCollection(uid, 'activity'));
  await runTransaction(firestoreDb, async (transaction) => {
    const snapshot = await transaction.get(taskRef);
    if (!snapshot.exists()) return;
    const task = snapshot.data();
    transaction.delete(taskRef);
    transaction.set(activityRef, {
      taskId,
      action: 'deleted',
      title: String(task.title || '').slice(0, 160),
      createdAt: serverTimestamp(),
    });
  });
  return { deleted: true };
}

/** Remove completed tasks in bounded batches to stay below Firestore write limits. */
export async function clearCompletedTodos() {
  const uid = requireCurrentUid();
  const tasksRef = userCollection(uid, 'tasks');
  let deleted = 0;

  // Use small batches so task deletions plus activity records stay under 500 writes.
  while (true) {
    const snapshot = await getDocs(query(tasksRef, where('completed', '==', true), firestoreLimit(CLEAR_BATCH_SIZE)));
    if (snapshot.empty) break;

    const batch = writeBatch(firestoreDb);
    for (const taskSnapshot of snapshot.docs) {
      const task = taskSnapshot.data();
      batch.delete(taskSnapshot.ref);
      addActivityToBatch(batch, uid, taskSnapshot.id, 'deleted', task.title);
    }
    await batch.commit();
    deleted += snapshot.size;
  }

  return { deleted };
}
