import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { post } from '../api';
import { GithubIcon, GoogleIcon, Logo, useSession, type Session } from '../components/Layout';
import { ThemeSwitcher } from '../components/theme';

export function Login() {
  const { setSession } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function enter() {
    setLoading(true);
    const s = await post<Session>('/login');
    setSession(s);
    navigate(s.onboarded ? '/mi-trabajo' : '/onboarding');
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/\S+@\S+\.\S+/.test(email)) return setError('Ingresá un email válido.');
    if (!password) return setError('Ingresá tu contraseña.');
    setError(null);
    void enter();
  }

  return (
    <div className="auth">
      <ThemeSwitcher floating />
      <form className="auth__card" onSubmit={onSubmit} noValidate>
        <div className="auth__logo">
          <Logo />
        </div>
        <p className="auth__center muted">Iniciá sesión con tu cuenta</p>
        <div className="oauth">
          <button type="button" className="btn btn--secondary btn--lg" onClick={enter} disabled={loading}>
            <GoogleIcon /> Google
          </button>
          <button type="button" className="btn btn--secondary btn--lg" onClick={enter} disabled={loading}>
            <GithubIcon size={16} /> GitHub
          </button>
        </div>
        <div className="or">o con tu email</div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className={`input${error && !email ? ' input--error' : ''}`}
            placeholder="martin@headway.app"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            className="input"
            placeholder="Ingresá tu contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        <div className="row">
          <label className="check">
            <input type="checkbox" defaultChecked /> Recordar este dispositivo
          </label>
          <span className="spacer" />
          <a className="small link" href="#" onClick={(e) => e.preventDefault()}>
            ¿Olvidaste tu contraseña?
          </a>
        </div>
        {error && (
          <p role="alert" className="small error-text">
            {error}
          </p>
        )}
        <button className="btn btn--primary btn--lg btn--block" disabled={loading}>
          {loading ? 'Entrando…' : 'Iniciar sesión'}
        </button>
        <p className="small faint auth__center">Demo: cualquier email y contraseña funcionan.</p>
      </form>
    </div>
  );
}
