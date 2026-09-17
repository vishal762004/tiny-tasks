import { createContext, useContext, useReducer } from 'react';

// Context gives the task data to any component without passing it through props.
const TodoContext = createContext(null);

// Keep only shared server data here; page-specific UI state stays inside Home.
const initialState = {
  todos: [],
  stats: null,
  recentTodos: [],
};

// Reducer keeps state updates predictable by handling one action at a time.
function todoReducer(state, action) {
  switch (action.type) {
    case 'SET_TODOS':
      return { ...state, todos: action.todos };
    case 'SET_STATS':
      return { ...state, stats: action.stats };
    case 'SET_RECENT':
      return { ...state, recentTodos: action.todos };
    default:
      return state;
  }
}

// Provider owns the shared task state for the whole application.
export function TodoProvider({ children }) {
  const [state, dispatch] = useReducer(todoReducer, initialState);

  return (
    <TodoContext.Provider value={{ state, dispatch }}>
      {children}
    </TodoContext.Provider>
  );
}

// Custom hook gives consumers a clear and safe way to access the context.
export function useTodos() {
  const context = useContext(TodoContext);
  if (!context) throw new Error('useTodos must be used inside TodoProvider.');
  return context;
}
