import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import './index.css';
import App from './App';
import Home from './routes/Home';
import PublicHome from './routes/PublicHome';
import AuthPage from './routes/AuthPage';
import VerifyEmail from './routes/VerifyEmail';
import ResetPassword from './routes/ResetPassword';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { TodoProvider } from './store/TodoContext';
import RouteErrorBoundary from './components/RouteErrorBoundary';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch((error) => {
      console.error('Unable to register the Tiny Tasks offline app shell:', error);
    });
  }, { once: true });
}

function ProtectedHome() {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center">Loading your workspace…</div>;
  return user ? <Home /> : <Navigate to="/" replace />;
}

const router = createBrowserRouter([
  {
    element: <Outlet />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', element: <PublicHome /> },
      { path: '/login', element: <AuthPage /> },
      { path: '/verify-email', element: <VerifyEmail /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/app', element: <App />, children: [{ index: true, element: <ProtectedHome /> }] },
      { path: '*', element: <Navigate to='/' replace /> },
    ],
  },
]);

function UserScopedApplication() {
  const { user } = useAuth();
  // A distinct provider instance per account prevents one user's in-memory tasks
  // from appearing during logout, account switching, or a failed data refresh.
  return <TodoProvider key={user?.id || 'signed-out'}><RouterProvider router={router} /></TodoProvider>;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><AuthProvider><UserScopedApplication /></AuthProvider></React.StrictMode>,
);
