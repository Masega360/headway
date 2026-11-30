import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './styles.css';
import { Layout, SessionProvider, useSession } from './components/Layout';
import { ToastProvider } from './components/ui';
import { applyTheme, getTheme } from './components/theme';
import { Login } from './pages/Login';
import { Onboarding } from './pages/Onboarding';
import { MyWork } from './pages/MyWork';
import { TicketDetail } from './pages/TicketDetail';
import { Sprint } from './pages/Sprint';
import { PullRequests } from './pages/PullRequests';
import { PullRequestReview } from './pages/PullRequestReview';
import { Tree } from './pages/Tree';
import { Connectors } from './pages/Connectors';

function RequireAuth({ children }: { children: ReactNode }) {
  const { session } = useSession();
  if (!session?.loggedIn) return <Navigate to="/login" replace />;
  if (!session.onboarded) return <Navigate to="/onboarding" replace />;
  return children;
}

applyTheme(getTheme());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route path="/mi-trabajo" element={<MyWork />} />
              <Route path="/tickets/:id" element={<TicketDetail />} />
              <Route path="/sprint" element={<Sprint />} />
              <Route path="/pull-requests" element={<PullRequests />} />
              <Route path="/pull-requests/:id" element={<PullRequestReview />} />
              <Route path="/arbol" element={<Tree />} />
              <Route path="/conectores" element={<Connectors />} />
            </Route>
            <Route path="*" element={<Navigate to="/mi-trabajo" replace />} />
          </Routes>
        </ToastProvider>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
);
