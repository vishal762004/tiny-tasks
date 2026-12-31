import { createContext, useContext, useReducer } from 'react';

const TodoContext = createContext(null);
const initialState = { todos: [], stats: null, recentTodos: [], activities: [] };

function todoReducer(state, action) {
  switch (action.type) {
    case 'SET_TODOS': return { ...state, todos: action.todos };
    case 'PATCH_TODO': return { ...state, todos: state.todos.map((todo) => todo.id === action.todoId ? { ...todo, ...action.patch } : todo) };
    case 'APPEND_TODOS': return { ...state, todos: [...state.todos, ...action.todos] };
    case 'SET_STATS': return { ...state, stats: action.stats };
    case 'SET_RECENT': return { ...state, recentTodos: action.todos };
    case 'SET_ACTIVITY': return { ...state, activities: action.activities };
    case 'RESET': return initialState;
    default: return state;
  }
}

export function TodoProvider({ children }) {
  const [state, dispatch] = useReducer(todoReducer, initialState);
  return <TodoContext.Provider value={{ state, dispatch }}>{children}</TodoContext.Provider>;
}

export function useTodos() {
  const context = useContext(TodoContext);
  if (!context) throw new Error('useTodos must be used inside TodoProvider.');
  return context;
}
