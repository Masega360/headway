import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, GitBranch, GitPullRequest, Gauge, ListTodo, LogOut, Settings2 } from 'lucide-react';
import { api, post } from '../api';
import type { Connector, Person, PrSummary } from '../types';
import { Avatar } from './ui';
import { ThemeMenu } from './theme';

export interface Session {
  loggedIn: boolean;
  onboarded: boolean;
  user: Person;
  connectors: Connector[];
}

const SessionCtx = createContext<{ session: Session | null; setSession: (s: Session | null) => void }>({
  session: null,
  setSession: () => {},
});
export const useSession = () => useContext(SessionCtx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    api<Session>('/session')
      .then(setSession)
      .finally(() => setLoaded(true));
  }, []);
  if (!loaded) return null;
  return <SessionCtx.Provider value={{ session, setSession }}>{children}</SessionCtx.Provider>;
}

export function LogoMark({ className = 'logo__mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="10" fill="#6B7CFF" />
      <rect x="19" y="6" width="2" height="6" rx="1" fill="#fff" />
      <circle cx="20" cy="6" r="2.2" fill="#fff" />
      <rect x="8" y="12" width="24" height="15" rx="7" fill="#fff" />
      <circle cx="15" cy="19.5" r="2.6" fill="#080C1C" />
      <circle cx="25" cy="19.5" r="2.6" fill="#080C1C" />
      <circle cx="15.8" cy="18.6" r="0.8" fill="#fff" />
      <circle cx="25.8" cy="18.6" r="0.8" fill="#fff" />
      <path d="M11 31.5h18" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <circle cx="13" cy="31.5" r="2.2" fill="#fff" />
      <circle cx="27" cy="31.5" r="2.2" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <div className="logo">
      <LogoMark />
      <div>
        <div className="logo__name">
          Head<span>way</span>
        </div>
        <div className="logo__tag">git log --team --live</div>
      </div>
    </div>
  );
}

const NAV = [
  { to: '/mi-trabajo', label: 'Mi trabajo', icon: ListTodo },
  { to: '/sprint', label: 'Sprint', icon: Gauge },
  { to: '/pull-requests', label: 'Pull Requests', icon: GitPullRequest },
  { to: '/arbol', label: 'Árbol en vivo', icon: GitBranch },
];

export function Layout() {
  const { session, setSession } = useSession();
  const [open, setOpen] = useState(true);
  const [toReview, setToReview] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const load = () =>
      api<{ me: string; prs: PrSummary[] }>('/prs')
        .then(({ me, prs }) =>
          setToReview(prs.filter((p) => p.reviewerIds.includes(me as never) && p.status === 'esperando_review').length),
        )
        .catch(() => {});
    load();
    window.addEventListener('headway:prs-changed', load);
    return () => window.removeEventListener('headway:prs-changed', load);
  }, [location.pathname]);

  if (!session) return null;
  const connectors = session.connectors;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar__head">
          <Link to="/mi-trabajo" aria-label="Ir a Mi trabajo">
            <Logo />
          </Link>
          <ThemeMenu />
        </div>

        <button className="nav-group__toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronDown size={16} />
          Vista en vivo
        </button>
        {open && (
          <nav className="nav-list">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className="nav-link">
                <Icon size={17} />
                {label}
                {to === '/pull-requests' && toReview > 0 && (
                  <span className="nav-link__count" title={`${toReview} PRs esperan tu review`}>
                    {toReview}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="sidebar__section">
          <div className="sidebar__label">Conectado a</div>
          {connectors.map((c) => (
            <Link
              key={c.id}
              to="/conectores"
              className="conn-row"
              data-tip={c.connected ? `${c.name} conectado: ${c.detail.toLowerCase()}` : `${c.name} desconectado`}
            >
              {c.id === 'linear' ? <LinearIcon /> : <GithubIcon />}
              {c.name} · {c.workspace.replace('grupo6/', '')}
              <span className={`conn-row__dot${c.connected ? '' : ' off'}`} aria-label={c.connected ? 'conectado' : 'desconectado'} />
            </Link>
          ))}
          <Link to="/conectores" className="sidebar__manage">
            <Settings2 size={15} />
            Administrar conectores
          </Link>
        </div>

        <div className="sidebar__user">
          <Avatar person={session.user} />
          <div>
            <div className="sidebar__user-name">{session.user.name}</div>
            <div className="sidebar__user-role">{session.user.role}</div>
          </div>
          <button
            className="btn btn--ghost btn--sm"
            style={{ marginLeft: 'auto' }}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            onClick={async () => {
              await post('/logout');
              setSession({ ...session, loggedIn: false });
              navigate('/login');
            }}
          >
            <LogOut size={15} />
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

export function LinearIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M2.9 13.6l7.5 7.5c-3.8-.6-6.9-3.7-7.5-7.5zM2.7 10.8l10.5 10.5c.8-.1 1.6-.3 2.3-.6L3.3 8.5c-.3.7-.5 1.5-.6 2.3zM4.2 6.9l12.9 12.9c.6-.4 1.2-.9 1.7-1.4L5.6 5.2c-.5.5-1 1.1-1.4 1.7zM7 4.1C8.5 3.1 10.2 2.6 12 2.6c5.2 0 9.4 4.2 9.4 9.4 0 1.8-.5 3.5-1.5 5L7 4.1z"
      />
    </svg>
  );
}

export function GithubIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 2C6.5 2 2 6.6 2 12.2c0 4.5 2.9 8.3 6.8 9.7.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.4-3.4-1.4-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1.1 1.5 1.1.9 1.6 2.4 1.1 2.9.8.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5 4-1.4 6.8-5.2 6.8-9.7C22 6.6 17.5 2 12 2z"
      />
    </svg>
  );
}

export function GoogleIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1V17C3.9 20.6 7.6 23 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.8z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.6 1 3.9 3.4 2.1 7l3.7 2.8c.9-2.6 3.3-4.4 6.2-4.4z" />
    </svg>
  );
}
