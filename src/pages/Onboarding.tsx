import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { post } from '../api';
import { GithubIcon, LinearIcon, Logo, useSession } from '../components/Layout';
import { ThemeSwitcher } from '../components/theme';

type Step = 'off' | 'loading' | 'on';

export function Onboarding() {
  const { session, setSession } = useSession();
  const navigate = useNavigate();
  const [state, setState] = useState<Record<'linear' | 'github', Step>>({ linear: 'off', github: 'off' });

  if (!session?.loggedIn) return <Navigate to="/login" replace />;

  const connect = (id: 'linear' | 'github') => {
    setState((s) => ({ ...s, [id]: 'loading' }));
    setTimeout(() => setState((s) => ({ ...s, [id]: 'on' })), 700);
  };
  const ready = state.linear === 'on' && state.github === 'on';

  const tools = [
    { id: 'linear' as const, name: 'Linear', detail: 'Tickets, estados y criterios de aceptación del sprint', icon: <LinearIcon size={18} /> },
    { id: 'github' as const, name: 'GitHub', detail: 'Ramas, PRs, diffs y archivos en edición', icon: <GithubIcon size={18} /> },
  ];

  return (
    <div className="auth">
      <ThemeSwitcher floating />
      <div className="auth__card auth__card--wide">
        <div className="auth__logo">
          <Logo />
        </div>
        <div className="auth__center stack" style={{ gap: 6 }}>
          <h1 style={{ fontSize: 24 }}>Conectá tus herramientas</h1>
          <p className="muted">
            Headway usa Linear y GitHub para mostrarte en vivo quién está tocando qué y avisarte de los choques de rama.
          </p>
        </div>
        {tools.map((t) => (
          <div key={t.id} className="connect-card">
            <div className="connect-card__icon">{t.icon}</div>
            <div>
              <div className="strong">{t.name}</div>
              <div className="small muted">{t.detail}</div>
            </div>
            <span className="spacer" />
            {state[t.id] === 'on' ? (
              <span className="pill pill--cumple">
                <Check size={13} strokeWidth={3} /> Conectado
              </span>
            ) : (
              <button className="btn btn--secondary" onClick={() => connect(t.id)} disabled={state[t.id] === 'loading'}>
                {state[t.id] === 'loading' ? <Loader2 size={14} className="spin" /> : null}
                {state[t.id] === 'loading' ? 'Conectando…' : 'Conectar'}
              </button>
            )}
          </div>
        ))}
        <button
          className="btn btn--primary btn--lg btn--block"
          disabled={!ready}
          onClick={async () => {
            await post('/onboarding/done');
            setSession({ ...session, onboarded: true });
            navigate('/mi-trabajo');
          }}
        >
          {ready ? 'Ir a Mi trabajo' : 'Conectá las dos para continuar'}
        </button>
        <p className="small faint auth__center">Podés cambiar esto cuando quieras desde Administrar conectores.</p>
      </div>
    </div>
  );
}
